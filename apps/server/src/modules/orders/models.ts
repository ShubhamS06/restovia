import { Schema, model } from 'mongoose';

const orderItemSchema = new Schema({
  productId: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
  categoryId: { type: Schema.Types.ObjectId, ref: 'Category', default: null },
  name: { type: String, required: true },
  sku: { type: String, required: true },
  quantity: { type: Number, required: true, min: 1, max: 99 },
  unitPricePaise: { type: Number, required: true, min: 0 },
  gstRateBps: { type: Number, required: true },
  subtotalPaise: { type: Number, required: true },
  cgstPaise: { type: Number, required: true },
  sgstPaise: { type: Number, required: true },
  igstPaise: { type: Number, required: true },
  totalPaise: { type: Number, required: true },
}, { _id: false });

const orderSchema = new Schema({
  tenantId: { type: Schema.Types.ObjectId, ref: 'Tenant', required: true, index: true },
  branchId: { type: Schema.Types.ObjectId, ref: 'Branch', required: true, index: true },
  tableId: { type: Schema.Types.ObjectId, ref: 'DiningTable', default: null },
  reservationId: { type: Schema.Types.ObjectId, ref: 'TableReservation', default: null },
  orderNumber: { type: String, required: true },
  source: { type: String, enum: ['pos', 'qr', 'offline'], default: 'pos' },
  clientRequestId: { type: String, default: null },
  orderType: { type: String, enum: ['dine-in', 'takeaway'], required: true },
  status: { type: String, enum: ['open', 'paid', 'cancelled'], default: 'open', index: true },
  kitchenStatus: { type: String, enum: ['not_sent', 'queued', 'preparing', 'ready', 'served', 'cancelled'], default: 'not_sent', index: true },
  supplyState: { type: String, required: true },
  customerName: { type: String, default: '', maxlength: 120 },
  customerPhone: { type: String, default: '', maxlength: 30 },
  customerGstin: { type: String, default: '', uppercase: true, trim: true, match: /^$|^[0-9]{2}[A-Z0-9]{13}$/ },
  items: { type: [orderItemSchema], required: true },
  subtotalPaise: { type: Number, required: true },
  discountPaise: { type: Number, default: 0 },
  cgstPaise: { type: Number, required: true },
  sgstPaise: { type: Number, required: true },
  igstPaise: { type: Number, required: true },
  totalPaise: { type: Number, required: true },
  notes: { type: String, default: '', maxlength: 500 },
  createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  paidAt: { type: Date, default: null },
}, { timestamps: true, collection: 'orders' });
orderSchema.index({ tenantId: 1, branchId: 1, createdAt: -1 });
orderSchema.index({ tenantId: 1, branchId: 1, orderNumber: 1 }, { unique: true });
orderSchema.index({ tenantId: 1, clientRequestId: 1 }, { unique: true, partialFilterExpression: { clientRequestId: { $type: 'string' } } });

const invoiceSchema = new Schema({
  tenantId: { type: Schema.Types.ObjectId, ref: 'Tenant', required: true, index: true },
  branchId: { type: Schema.Types.ObjectId, ref: 'Branch', required: true, index: true },
  orderId: { type: Schema.Types.ObjectId, ref: 'Order', required: true },
  invoiceNumber: { type: String, required: true },
  issuedAt: { type: Date, required: true },
  seller: { name: { type: String, required: true }, gstin: { type: String, default: '' }, address: { type: String, default: '' }, state: { type: String, default: '' } },
  buyer: { name: { type: String, default: '' }, phone: { type: String, default: '' }, gstin: { type: String, default: '' }, supplyState: { type: String, default: '' } },
  items: { type: [orderItemSchema], required: true },
  subtotalPaise: { type: Number, required: true },
  discountPaise: { type: Number, default: 0 },
  cgstPaise: { type: Number, required: true },
  sgstPaise: { type: Number, required: true },
  igstPaise: { type: Number, required: true },
  totalPaise: { type: Number, required: true },
  payments: [{ method: { type: String, enum: ['cash', 'card', 'upi', 'other'], required: true }, amountPaise: { type: Number, required: true, min: 1 }, reference: { type: String, default: '', maxlength: 100 } }],
}, { timestamps: true, collection: 'invoices' });
invoiceSchema.index({ tenantId: 1, invoiceNumber: 1 }, { unique: true });
invoiceSchema.index({ tenantId: 1, orderId: 1 }, { unique: true });

const orderCounterSchema = new Schema({
  tenantId: { type: Schema.Types.ObjectId, ref: 'Tenant', required: true },
  branchId: { type: Schema.Types.ObjectId, ref: 'Branch', required: true },
  day: { type: String, required: true },
  value: { type: Number, default: 0 },
}, { collection: 'order_counters' });
orderCounterSchema.index({ tenantId: 1, branchId: 1, day: 1 }, { unique: true });

export const OrderModel = model('Order', orderSchema);
export const InvoiceModel = model('Invoice', invoiceSchema);
export const OrderCounterModel = model('OrderCounter', orderCounterSchema);
