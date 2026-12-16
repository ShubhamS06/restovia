import mongoose from 'mongoose';
import { AppError } from '../../common/errors.js';
import { assertBranchAccess } from '../../common/branch-access.js';
import type { AuthContext } from '../auth/auth.types.js';
import { BranchModel } from '../branches/branch.model.js';
import { DiningTableModel } from '../dining/models.js';
import { MenuModel, ProductModel } from '../catalog/models.js';
import { isMenuAvailableNow } from '../catalog/service.js';
import { InvoiceModel, OrderCounterModel, OrderModel } from './models.js';
import type { InvoiceReceipt } from './thermal-printer.js';
import { encodeThermalReceipt } from './thermal-printer.js';
import { KitchenTicketModel } from '../kitchen/models.js';
import { cancelTickets, createKitchenTickets } from '../kitchen/service.js';
import { emitRealtimeEvent } from '../../realtime/socket.js';
import { releaseOrderTable } from '../dining/reservation.service.js';
import { ReservationModel } from '../dining/models.js';
import { awardCustomerForOrder, compensateCustomerAward, compensateOrderInventory, deductOrderInventory } from '../operations/service.js';

type RequestedLine = { productId: string; quantity: number };
type CalculatedLine = { productId: unknown; categoryId: unknown; name: string; sku: string; quantity: number; unitPricePaise: number; gstRateBps: number; subtotalPaise: number; cgstPaise: number; sgstPaise: number; igstPaise: number; totalPaise: number };

function validId(id: string, label: string) { if (!mongoose.isValidObjectId(id)) throw new AppError(400, 'INVALID_ID', `${label} is invalid.`); }
function stateKey(value: string) { return value.trim().toLocaleLowerCase('en-IN').replace(/\s+/g, ' '); }

async function calculateLines(auth: AuthContext, branchId: string, branchState: string, timeZone: string, supplyState: string, requested: RequestedLine[], discountPaise: number) {
  const quantities = new Map<string, number>();
  for (const line of requested) { validId(line.productId, 'Product ID'); quantities.set(line.productId, (quantities.get(line.productId) ?? 0) + line.quantity); }
  const ids = [...quantities.keys()];
  const menus = (await MenuModel.find({ tenantId: auth.tenantId, active: true, $or: [{ branchIds: { $size: 0 } }, { branchIds: branchId }] }).select('productIds startsAt endsAt').lean()).filter((menu) => isMenuAvailableNow(menu, timeZone));
  if (menus.length) {
    const allowed = new Set(menus.flatMap((menu) => menu.productIds.map(String)));
    if (ids.some((id) => !allowed.has(id))) throw new AppError(400, 'PRODUCT_NOT_ON_MENU', 'One or more products are not on an active menu for this branch.');
  }
  const products = await ProductModel.find({ tenantId: auth.tenantId, _id: { $in: ids }, available: true }).lean();
  if (products.length !== ids.length) throw new AppError(400, 'PRODUCT_UNAVAILABLE', 'One or more selected products are unavailable in this workspace.');
  const grossSubtotal = products.reduce((sum, product) => sum + product.pricePaise * quantities.get(product._id.toString())!, 0);
  if (discountPaise > grossSubtotal) throw new AppError(400, 'DISCOUNT_EXCEEDS_SUBTOTAL', 'Discount cannot exceed the order subtotal.');
  const interstate = stateKey(branchState) !== stateKey(supplyState);
  const netSubtotals = products.map((product) => {
    const base = product.pricePaise * quantities.get(product._id.toString())!;
    return base - Math.floor(discountPaise * base / grossSubtotal);
  });
  let allocatedDiscount = discountPaise - products.reduce((sum, product, index) => sum + product.pricePaise * quantities.get(product._id.toString())! - netSubtotals[index], 0);
  for (let index = 0; allocatedDiscount > 0; index = (index + 1) % netSubtotals.length) { netSubtotals[index] -= 1; allocatedDiscount -= 1; }
  const lines: CalculatedLine[] = products.map((product, index) => {
    const quantity = quantities.get(product._id.toString())!;
    const taxable = netSubtotals[index];
    const tax = Math.round(taxable * product.gstRateBps / 10000);
    const cgst = interstate ? 0 : Math.floor(tax / 2);
    const sgst = interstate ? 0 : tax - cgst;
    const igst = interstate ? tax : 0;
    return { productId: product._id, categoryId: product.categoryId, name: product.name, sku: product.sku, quantity, unitPricePaise: product.pricePaise, gstRateBps: product.gstRateBps, subtotalPaise: taxable, cgstPaise: cgst, sgstPaise: sgst, igstPaise: igst, totalPaise: taxable + tax };
  });
  const taxes = lines.reduce((sum, line) => ({ cgst: sum.cgst + line.cgstPaise, sgst: sum.sgst + line.sgstPaise, igst: sum.igst + line.igstPaise }), { cgst: 0, sgst: 0, igst: 0 });
  return { lines, subtotalPaise: grossSubtotal, discountPaise, cgstPaise: taxes.cgst, sgstPaise: taxes.sgst, igstPaise: taxes.igst, totalPaise: grossSubtotal - discountPaise + taxes.cgst + taxes.sgst + taxes.igst };
}

async function nextOrderNumber(auth: AuthContext, branchId: string) {
  const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date()).replaceAll('-', '');
  const counter = await OrderCounterModel.findOneAndUpdate({ tenantId: auth.tenantId, branchId, day }, { $inc: { value: 1 }, $setOnInsert: { tenantId: auth.tenantId, branchId, day } }, { upsert: true, new: true });
  return `${day}-${String(counter.value).padStart(4, '0')}`;
}

export async function listOrders(auth: AuthContext, branchId?: string, status?: 'open' | 'paid' | 'cancelled') {
  const branches = branchId ? [(await assertBranchAccess(auth, branchId))._id] : auth.allBranches ? undefined : auth.branchIds;
  return OrderModel.find({ tenantId: auth.tenantId, ...(branches ? { branchId: { $in: branches } } : {}), ...(status ? { status } : {}) }).sort({ createdAt: -1 }).limit(200).lean();
}
export async function getOrder(auth: AuthContext, id: string) { validId(id, 'Order ID'); const order = await OrderModel.findOne({ _id: id, tenantId: auth.tenantId }); if (!order) throw new AppError(404, 'ORDER_NOT_FOUND', 'Order not found.'); await assertBranchAccess(auth, order.branchId.toString()); return order; }

export async function createOrder(auth: AuthContext, input: { branchId: string; tableId?: string; reservationId?: string; clientRequestId?: string; source?: 'pos' | 'qr' | 'offline'; allowOccupiedTable?: boolean; orderType: 'dine-in' | 'takeaway'; supplyState?: string; items: RequestedLine[]; discountPaise: number; notes: string; customerName: string; customerPhone: string; customerGstin: string }) {
  const branch = await assertBranchAccess(auth, input.branchId);
  if (input.clientRequestId) {
    const existing = await OrderModel.findOne({ tenantId: auth.tenantId, branchId: branch._id, clientRequestId: input.clientRequestId });
    if (existing) return existing;
  }
  const supplyState = input.supplyState?.trim() || branch.state.trim();
  if (!branch.state.trim() || !supplyState) throw new AppError(400, 'GST_STATE_REQUIRED', 'Set the branch state before creating a GST invoice.');
  if (input.orderType === 'dine-in' && !input.tableId) throw new AppError(400, 'TABLE_REQUIRED', 'Choose a table for dine-in orders.');
  let claimedTable: string | undefined;
  let initialTableState: 'available' | 'reserved' | undefined;
  let tableWasOccupied = false;
  let reservationId: string | undefined;
  if (input.tableId) {
    validId(input.tableId, 'Table ID');
    if (input.reservationId) {
      validId(input.reservationId, 'Reservation ID');
      const reservation = await ReservationModel.findOne({ _id: input.reservationId, tenantId: auth.tenantId, branchId: branch._id, tableId: input.tableId, status: 'seated' });
      if (!reservation) throw new AppError(409, 'RESERVATION_NOT_SEATED', 'Seat the reservation before opening its order.');
      reservationId = reservation.id;
      initialTableState = 'reserved';
    } else initialTableState = 'available';
    let table;
    if (input.allowOccupiedTable && initialTableState === 'available') {
      const current = await DiningTableModel.findOne({ _id: input.tableId, tenantId: auth.tenantId, branchId: branch._id, active: true, state: { $in: ['available', 'occupied'] } });
      tableWasOccupied = current?.state === 'occupied';
      table = tableWasOccupied ? current : await DiningTableModel.findOneAndUpdate({ _id: input.tableId, tenantId: auth.tenantId, branchId: branch._id, active: true, state: 'available' }, { $set: { state: 'occupied' } }, { new: true });
      if (!table && await DiningTableModel.exists({ _id: input.tableId, tenantId: auth.tenantId, branchId: branch._id, active: true, state: 'occupied' })) { tableWasOccupied = true; table = await DiningTableModel.findOne({ _id: input.tableId, tenantId: auth.tenantId, branchId: branch._id, active: true, state: 'occupied' }); }
    } else table = await DiningTableModel.findOneAndUpdate({ _id: input.tableId, tenantId: auth.tenantId, branchId: branch._id, active: true, state: initialTableState }, { $set: { state: 'occupied' } }, { new: true });
    if (!table) throw new AppError(409, 'TABLE_UNAVAILABLE', 'That table is unavailable or belongs to another branch.');
    claimedTable = table.id;
  }
  let createdOrderId: mongoose.Types.ObjectId | undefined;
  try {
    const price = await calculateLines(auth, branch.id, branch.state, branch.timeZone, supplyState, input.items, input.discountPaise);
    const orderNumber = await nextOrderNumber(auth, branch.id);
    const createdOrder = await OrderModel.create({ ...price, tenantId: auth.tenantId, branchId: branch._id, tableId: claimedTable ?? null, reservationId: reservationId ?? null, clientRequestId: input.clientRequestId ?? null, source: input.source ?? 'pos', orderNumber, orderType: input.orderType, supplyState, customerName: input.customerName, customerPhone: input.customerPhone, customerGstin: input.customerGstin, items: price.lines, notes: input.notes, createdBy: auth.userId });
    createdOrderId = createdOrder._id;
    await createKitchenTickets(auth, createdOrder);
    createdOrder.kitchenStatus = 'queued';
    await createdOrder.save();
    emitRealtimeEvent('orders', auth.tenantId, branch.id, 'order.created', { orderId: createdOrder.id, orderNumber, tableId: claimedTable ?? null, kitchenStatus: createdOrder.kitchenStatus });
    if (claimedTable) emitRealtimeEvent('tables', auth.tenantId, branch.id, 'table.updated', { tableId: claimedTable, state: 'occupied', orderId: createdOrder.id });
    return createdOrder;
  } catch (error) {
    if (createdOrderId) { await KitchenTicketModel.deleteMany({ tenantId: auth.tenantId, orderId: createdOrderId }); await OrderModel.deleteOne({ _id: createdOrderId, tenantId: auth.tenantId }); }
    if (claimedTable && !tableWasOccupied) await DiningTableModel.updateOne({ _id: claimedTable, tenantId: auth.tenantId, state: 'occupied' }, { $set: { state: initialTableState ?? 'available' } });
    throw error;
  }
}

export async function updateOrder(auth: AuthContext, id: string, input: { items?: RequestedLine[]; discountPaise?: number; notes?: string; customerName?: string; customerPhone?: string; customerGstin?: string }) {
  const order = await getOrder(auth, id);
  if (order.status !== 'open') throw new AppError(409, 'ORDER_NOT_OPEN', 'Only open orders can be edited.');
  if (input.items) {
    const tickets = await KitchenTicketModel.find({ tenantId: auth.tenantId, orderId: order._id }).select('status');
    if (tickets.some((ticket) => ticket.status !== 'queued')) throw new AppError(409, 'KITCHEN_ALREADY_STARTED', 'Items cannot be changed after kitchen preparation starts.');
  }
  if (input.items || input.discountPaise !== undefined) {
    const branch = await BranchModel.findOne({ _id: order.branchId, tenantId: auth.tenantId });
    if (!branch) throw new AppError(404, 'BRANCH_NOT_FOUND', 'Branch not found.');
    const price = await calculateLines(auth, branch.id, branch.state, branch.timeZone, order.supplyState, input.items ?? order.items.map((line) => ({ productId: line.productId.toString(), quantity: line.quantity })), input.discountPaise ?? order.discountPaise);
    Object.assign(order, price, { items: price.lines });
  }
  if (input.notes !== undefined) order.notes = input.notes;
  if (input.customerName !== undefined) order.customerName = input.customerName;
  if (input.customerPhone !== undefined) order.customerPhone = input.customerPhone;
  if (input.customerGstin !== undefined) order.customerGstin = input.customerGstin;
  await order.save();
  if (input.items) { await KitchenTicketModel.deleteMany({ tenantId: auth.tenantId, orderId: order._id }); await createKitchenTickets(auth, order); order.kitchenStatus = 'queued'; await order.save(); }
  else if (input.notes !== undefined) await KitchenTicketModel.updateMany({ tenantId: auth.tenantId, orderId: order._id, status: 'queued' }, { $set: { notes: input.notes, 'items.$[].notes': input.notes } });
  const branch = await BranchModel.findOne({ _id: order.branchId, tenantId: auth.tenantId }).select('_id');
  if (branch) emitRealtimeEvent('orders', auth.tenantId, branch.id, 'order.updated', { orderId: order.id, orderNumber: order.orderNumber, kitchenStatus: order.kitchenStatus });
  return order;
}

export async function cancelOrder(auth: AuthContext, id: string) {
  const order = await getOrder(auth, id);
  if (order.status !== 'open') throw new AppError(409, 'ORDER_NOT_OPEN', 'Only open orders can be cancelled.');
  order.status = 'cancelled'; order.kitchenStatus = 'cancelled'; await order.save();
  await cancelTickets(auth, order.id, order.branchId.toString());
  await releaseOrderTable(auth, order);
  emitRealtimeEvent('orders', auth.tenantId, order.branchId.toString(), 'order.cancelled', { orderId: order.id, orderNumber: order.orderNumber });
  return order;
}

export async function checkoutOrder(auth: AuthContext, id: string, payments: { method: 'cash' | 'card' | 'upi' | 'other'; amountPaise: number; reference: string }[]) {
  const order = await getOrder(auth, id);
  if (order.status === 'paid') {
    const priorInvoice = await InvoiceModel.findOne({ tenantId: auth.tenantId, orderId: order._id });
    if (priorInvoice) return { invoice: priorInvoice, alreadyIssued: true };
    throw new AppError(409, 'INVOICE_PENDING_REPAIR', 'This order is marked paid but its invoice is unavailable. Contact support before retrying payment.');
  }
  if (order.status !== 'open') throw new AppError(409, 'ORDER_NOT_OPEN', 'This order has already been cancelled.');
  if (payments.reduce((sum, payment) => sum + payment.amountPaise, 0) !== order.totalPaise) throw new AppError(400, 'PAYMENT_TOTAL_MISMATCH', 'Split payment amounts must add up exactly to the amount due.');
  const paidAt = new Date();
  const claimed = await OrderModel.findOneAndUpdate({ _id: order._id, tenantId: auth.tenantId, branchId: order.branchId, status: 'open' }, { $set: { status: 'paid', paidAt } }, { new: true });
  if (!claimed) throw new AppError(409, 'ORDER_ALREADY_CLOSED', 'This order has already been closed.');
  const branch = await BranchModel.findOne({ _id: order.branchId, tenantId: auth.tenantId });
  if (!branch) { await OrderModel.updateOne({ _id: order._id, status: 'paid', paidAt }, { $set: { status: 'open', paidAt: null } }); throw new AppError(404, 'BRANCH_NOT_FOUND', 'Branch not found.'); }
  let issuedInvoiceId: mongoose.Types.ObjectId | undefined;
  try {
    const invoice = await InvoiceModel.create({ tenantId: auth.tenantId, branchId: order.branchId, orderId: order._id, invoiceNumber: `INV-${branch.code}-${order.orderNumber}`, issuedAt: paidAt, seller: { name: branch.name, gstin: branch.gstin, address: [branch.address, branch.city, branch.state, branch.postalCode].filter(Boolean).join(', '), state: branch.state }, buyer: { name: order.customerName, phone: order.customerPhone, gstin: order.customerGstin, supplyState: order.supplyState }, items: order.items, subtotalPaise: order.subtotalPaise, discountPaise: order.discountPaise, cgstPaise: order.cgstPaise, sgstPaise: order.sgstPaise, igstPaise: order.igstPaise, totalPaise: order.totalPaise, payments });
    issuedInvoiceId = invoice._id;
    await deductOrderInventory(auth, String(order.branchId), order._id, order.items.map((item) => ({ productId: item.productId, quantity: item.quantity })));
    await awardCustomerForOrder(auth, { _id: order._id, customerPhone: order.customerPhone, customerName: order.customerName, totalPaise: order.totalPaise });
    await releaseOrderTable(auth, order);
    emitRealtimeEvent('orders', auth.tenantId, order.branchId.toString(), 'order.paid', { orderId: order.id, orderNumber: order.orderNumber, invoiceId: invoice.id, totalPaise: invoice.totalPaise });
    return { invoice, alreadyIssued: false };
  } catch (error) {
    await compensateOrderInventory(auth, String(order.branchId), order._id);
    await compensateCustomerAward(auth, { _id: order._id, customerPhone: order.customerPhone, totalPaise: order.totalPaise });
    if (issuedInvoiceId) await InvoiceModel.deleteOne({ _id: issuedInvoiceId, tenantId: auth.tenantId, orderId: order._id });
    await OrderModel.updateOne({ _id: order._id, status: 'paid', paidAt }, { $set: { status: 'open', paidAt: null } });
    throw error;
  }
}

export async function listInvoices(auth: AuthContext, branchId?: string) {
  const branches = branchId ? [(await assertBranchAccess(auth, branchId))._id] : auth.allBranches ? undefined : auth.branchIds;
  return InvoiceModel.find({ tenantId: auth.tenantId, ...(branches ? { branchId: { $in: branches } } : {}) }).sort({ issuedAt: -1 }).limit(200).lean();
}
export async function getInvoice(auth: AuthContext, id: string) { validId(id, 'Invoice ID'); const invoice = await InvoiceModel.findOne({ _id: id, tenantId: auth.tenantId }); if (!invoice) throw new AppError(404, 'INVOICE_NOT_FOUND', 'Invoice not found.'); await assertBranchAccess(auth, invoice.branchId.toString()); return invoice; }
export async function receiptForOrder(auth: AuthContext, id: string) { const order = await getOrder(auth, id); const invoice = await InvoiceModel.findOne({ tenantId: auth.tenantId, orderId: order._id }); if (!invoice) throw new AppError(409, 'INVOICE_NOT_READY', 'Collect payment before printing a receipt.'); const receipt: InvoiceReceipt = { seller: invoice.seller!, buyer: invoice.buyer!, invoiceNumber: invoice.invoiceNumber, issuedAt: invoice.issuedAt, items: invoice.items, subtotalPaise: invoice.subtotalPaise, discountPaise: invoice.discountPaise, cgstPaise: invoice.cgstPaise, sgstPaise: invoice.sgstPaise, igstPaise: invoice.igstPaise, totalPaise: invoice.totalPaise, payments: invoice.payments }; return { encoding: 'base64', contentType: 'application/vnd.restovia.escpos', data: Buffer.from(encodeThermalReceipt(receipt)).toString('base64') }; }
