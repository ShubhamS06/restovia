import mongoose from 'mongoose';
import { AppError } from '../../common/errors.js';
import { assertBranchAccess } from '../../common/branch-access.js';
import type { AuthContext } from '../auth/auth.types.js';
import { ProductModel } from '../catalog/models.js';
import { InvoiceModel, OrderModel } from '../orders/models.js';
import { BranchStockModel, AttendanceModel, CustomerModel, ExpenseModel, IngredientModel, LoyaltyMovementModel, RecipeModel, ShiftModel, StaffModel, StockMovementModel } from './models.js';
import { PlanModel } from '../subscriptions/plan.model.js';
import { SubscriptionModel } from '../subscriptions/subscription.model.js';

const validId = (id: string, label: string) => { if (!mongoose.isValidObjectId(id)) throw new AppError(400, 'INVALID_ID', `${label} is invalid.`); };
const ownedBranches = async (auth: AuthContext, branchId?: string) => branchId ? [(await assertBranchAccess(auth, branchId))._id] : auth.allBranches ? undefined : auth.branchIds;

export async function listInventory(auth: AuthContext, branchId?: string) {
  const branches = await ownedBranches(auth, branchId);
  return BranchStockModel.find({ tenantId: auth.tenantId, ...(branches ? { branchId: { $in: branches } } : {}) }).populate('ingredientId', 'name sku unit active').populate('branchId', 'name code').sort({ updatedAt: -1 }).lean();
}
export async function listIngredients(auth: AuthContext) { return IngredientModel.find({ tenantId: auth.tenantId, active: true }).sort({ name: 1 }).lean(); }
export async function configureBranchStock(auth: AuthContext, ingredientId: string, input: { branchId: string; initialQuantity: number; reorderLevel: number; unitCostPaise: number }) {
  const branch = await assertBranchAccess(auth, input.branchId); validId(ingredientId, 'Ingredient ID');
  const ingredient = await IngredientModel.findOne({ _id: ingredientId, tenantId: auth.tenantId, active: true });
  if (!ingredient) throw new AppError(404, 'INGREDIENT_NOT_FOUND', 'Inventory ingredient not found.');
  if (await BranchStockModel.exists({ tenantId: auth.tenantId, branchId: branch._id, ingredientId })) throw new AppError(409, 'STOCK_ALREADY_CONFIGURED', 'This ingredient already has a stock record at this branch.');
  const stock = await BranchStockModel.create({ tenantId: auth.tenantId, branchId: branch._id, ingredientId, quantity: input.initialQuantity, reorderLevel: input.reorderLevel, unitCostPaise: input.unitCostPaise });
  if (input.initialQuantity > 0) await StockMovementModel.create({ tenantId: auth.tenantId, branchId: branch._id, ingredientId, kind: 'opening', quantityDelta: input.initialQuantity, unitCostPaise: input.unitCostPaise, note: 'Branch opening inventory', createdBy: auth.userId });
  return stock;
}
export async function createIngredient(auth: AuthContext, input: { branchId: string; name: string; sku: string; unit: string; initialQuantity: number; reorderLevel: number; unitCostPaise: number }) {
  const branch = await assertBranchAccess(auth, input.branchId);
  const ingredient = await IngredientModel.create({ tenantId: auth.tenantId, name: input.name, sku: input.sku, unit: input.unit as 'g' | 'kg' | 'ml' | 'l' | 'each' });
  try {
    const stock = await BranchStockModel.create({ tenantId: auth.tenantId, branchId: branch._id, ingredientId: ingredient._id, quantity: input.initialQuantity, reorderLevel: input.reorderLevel, unitCostPaise: input.unitCostPaise });
    if (input.initialQuantity > 0) await StockMovementModel.create({ tenantId: auth.tenantId, branchId: branch._id, ingredientId: ingredient._id, kind: 'opening', quantityDelta: input.initialQuantity, unitCostPaise: input.unitCostPaise, note: 'Opening inventory', createdBy: auth.userId });
    return { ingredient, stock };
  } catch (error) { await IngredientModel.deleteOne({ _id: ingredient._id, tenantId: auth.tenantId }); throw error; }
}
export async function recordStockMovement(auth: AuthContext, input: { branchId: string; ingredientId: string; kind: 'purchase' | 'adjustment' | 'waste' | 'return'; quantity: number; unitCostPaise: number; note: string }) {
  const branch = await assertBranchAccess(auth, input.branchId); validId(input.ingredientId, 'Ingredient ID');
  const ingredient = await IngredientModel.findOne({ _id: input.ingredientId, tenantId: auth.tenantId, active: true });
  if (!ingredient) throw new AppError(404, 'INGREDIENT_NOT_FOUND', 'Inventory ingredient not found.');
  const delta = input.kind === 'waste' ? -input.quantity : input.quantity;
  const stock = await BranchStockModel.findOneAndUpdate({ tenantId: auth.tenantId, branchId: branch._id, ingredientId: ingredient._id, ...(delta < 0 ? { quantity: { $gte: -delta } } : {}) }, { $inc: { quantity: delta }, ...(input.unitCostPaise ? { $set: { unitCostPaise: input.unitCostPaise } } : {}) }, { new: true });
  if (!stock) throw new AppError(409, 'STOCK_INSUFFICIENT', 'Stock item is not configured for this branch or the movement exceeds available stock.');
  return StockMovementModel.create({ tenantId: auth.tenantId, branchId: branch._id, ingredientId: ingredient._id, kind: input.kind, quantityDelta: delta, unitCostPaise: input.unitCostPaise || stock.unitCostPaise, note: input.note, createdBy: auth.userId });
}
export async function listStockMovements(auth: AuthContext, branchId?: string) {
  const branches = await ownedBranches(auth, branchId);
  return StockMovementModel.find({ tenantId: auth.tenantId, ...(branches ? { branchId: { $in: branches } } : {}) }).populate('ingredientId', 'name sku unit').populate('branchId', 'name code').sort({ createdAt: -1 }).limit(300).lean();
}
export async function listRecipes(auth: AuthContext) { return RecipeModel.find({ tenantId: auth.tenantId }).populate('productId', 'name sku').populate('ingredients.ingredientId', 'name sku unit').sort({ updatedAt: -1 }).lean(); }
export async function saveRecipe(auth: AuthContext, input: { productId: string; ingredients: { ingredientId: string; quantity: number }[] }) {
  validId(input.productId, 'Product ID');
  if (!await ProductModel.exists({ _id: input.productId, tenantId: auth.tenantId })) throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Product not found in this workspace.');
  const ingredientIds = [...new Set(input.ingredients.map((item) => item.ingredientId))];
  if (ingredientIds.length !== input.ingredients.length || await IngredientModel.countDocuments({ _id: { $in: ingredientIds }, tenantId: auth.tenantId, active: true }) !== ingredientIds.length) throw new AppError(400, 'INVALID_RECIPE_INGREDIENTS', 'Recipe ingredients must be unique active items from this workspace.');
  return RecipeModel.findOneAndUpdate({ tenantId: auth.tenantId, productId: input.productId }, { $set: { ingredients: input.ingredients } }, { upsert: true, new: true, runValidators: true }).populate('productId', 'name sku').populate('ingredients.ingredientId', 'name sku unit');
}

export async function deductOrderInventory(auth: AuthContext, branchId: string, orderId: mongoose.Types.ObjectId, items: { productId: mongoose.Types.ObjectId; quantity: number }[]) {
  if (await StockMovementModel.exists({ tenantId: auth.tenantId, orderId, kind: 'sale' })) return;
  const productIds = [...new Set(items.map((item) => String(item.productId)))];
  const recipes = await RecipeModel.find({ tenantId: auth.tenantId, productId: { $in: productIds } }).lean();
  const required = new Map<string, number>();
  for (const line of items) for (const recipe of recipes.filter((entry) => String(entry.productId) === String(line.productId))) for (const ingredient of recipe.ingredients) required.set(String(ingredient.ingredientId), (required.get(String(ingredient.ingredientId)) ?? 0) + ingredient.quantity * line.quantity);
  if (!required.size) return;
  const ingredientIds = [...required.keys()];
  const stocks = await BranchStockModel.find({ tenantId: auth.tenantId, branchId, ingredientId: { $in: ingredientIds } });
  const byIngredient = new Map(stocks.map((stock) => [String(stock.ingredientId), stock]));
  const missing = ingredientIds.find((id) => !byIngredient.has(id) || byIngredient.get(id)!.quantity < required.get(id)!);
  if (missing) {
    const ingredient = await IngredientModel.findOne({ _id: missing, tenantId: auth.tenantId }).select('name');
    throw new AppError(409, 'INSUFFICIENT_INVENTORY', `Not enough ${ingredient?.name ?? 'ingredient'} in stock to complete this sale.`);
  }
  const applied: Array<{ id: string; amount: number; cost: number }> = [];
  try {
    for (const [ingredientId, amount] of required) {
      const stock = byIngredient.get(ingredientId)!;
      const changed = await BranchStockModel.updateOne({ _id: stock._id, tenantId: auth.tenantId, branchId, quantity: { $gte: amount } }, { $inc: { quantity: -amount } });
      if (changed.modifiedCount !== 1) throw new AppError(409, 'INSUFFICIENT_INVENTORY', 'Inventory changed while this payment was being completed. Retry after checking stock.');
      applied.push({ id: ingredientId, amount, cost: stock.unitCostPaise });
      await StockMovementModel.create({ tenantId: auth.tenantId, branchId, ingredientId, kind: 'sale', quantityDelta: -amount, unitCostPaise: stock.unitCostPaise, note: 'Recipe usage on paid order', orderId, createdBy: auth.userId });
    }
  } catch (error) {
    for (const item of applied) { await BranchStockModel.updateOne({ tenantId: auth.tenantId, branchId, ingredientId: item.id }, { $inc: { quantity: item.amount } }); }
    await StockMovementModel.deleteMany({ tenantId: auth.tenantId, orderId, kind: 'sale' });
    throw error;
  }
}

export async function listCustomers(auth: AuthContext) { return CustomerModel.find({ tenantId: auth.tenantId }).sort({ name: 1 }).limit(500).lean(); }
export async function createCustomer(auth: AuthContext, input: { name: string; phone: string; email: string }) { return CustomerModel.create({ tenantId: auth.tenantId, ...input }); }
export async function updateCustomer(auth: AuthContext, id: string, input: Partial<{ name: string; phone: string; email: string }>) {
  validId(id, 'Customer ID'); const customer = await CustomerModel.findOneAndUpdate({ _id: id, tenantId: auth.tenantId }, { $set: input }, { new: true, runValidators: true });
  if (!customer) throw new AppError(404, 'CUSTOMER_NOT_FOUND', 'Customer not found.'); return customer;
}
export async function listLoyalty(auth: AuthContext, customerId: string) { validId(customerId, 'Customer ID'); if (!await CustomerModel.exists({ _id: customerId, tenantId: auth.tenantId })) throw new AppError(404, 'CUSTOMER_NOT_FOUND', 'Customer not found.'); return LoyaltyMovementModel.find({ tenantId: auth.tenantId, customerId }).sort({ createdAt: -1 }).limit(100).lean(); }
export async function redeemPoints(auth: AuthContext, customerId: string, points: number, note: string) {
  validId(customerId, 'Customer ID'); const customer = await CustomerModel.findOneAndUpdate({ _id: customerId, tenantId: auth.tenantId, points: { $gte: points } }, { $inc: { points: -points } }, { new: true });
  if (!customer) throw new AppError(409, 'LOYALTY_BALANCE_LOW', 'Customer does not have enough points.');
  await LoyaltyMovementModel.create({ tenantId: auth.tenantId, customerId, pointsDelta: -points, reason: 'redeemed', note, createdBy: auth.userId }); return customer;
}
export async function awardCustomerForOrder(auth: AuthContext, order: { _id: mongoose.Types.ObjectId; customerPhone: string; customerName: string; totalPaise: number }) {
  if (!order.customerPhone.trim()) return;
  const existing = await CustomerModel.findOne({ tenantId: auth.tenantId, phone: order.customerPhone });
  let customer = existing;
  if (!customer) customer = await CustomerModel.create({ tenantId: auth.tenantId, phone: order.customerPhone, name: order.customerName || 'Guest' });
  const points = Math.floor(order.totalPaise / 10000);
  try { await LoyaltyMovementModel.create({ tenantId: auth.tenantId, customerId: customer._id, orderId: order._id, pointsDelta: points, reason: 'earned', note: '1 point per ₹100 spend', createdBy: auth.userId }); }
  catch (error) { if (typeof error === 'object' && error !== null && 'code' in error && error.code === 11000) return; throw error; }
  const changed = await CustomerModel.updateOne({ _id: customer._id, tenantId: auth.tenantId }, { $inc: { points, lifetimeSpendPaise: order.totalPaise }, $set: { name: order.customerName || customer.name } });
  if (changed.modifiedCount !== 1) { await LoyaltyMovementModel.deleteOne({ tenantId: auth.tenantId, orderId: order._id, reason: 'earned' }); throw new AppError(409, 'CUSTOMER_CHANGED', 'Customer record changed while loyalty points were being awarded.'); }
}
export async function compensateOrderInventory(auth: AuthContext, branchId: string, orderId: mongoose.Types.ObjectId) {
  const movements = await StockMovementModel.find({ tenantId: auth.tenantId, branchId, orderId, kind: 'sale' });
  for (const movement of movements) await BranchStockModel.updateOne({ tenantId: auth.tenantId, branchId, ingredientId: movement.ingredientId }, { $inc: { quantity: -movement.quantityDelta } });
  await StockMovementModel.deleteMany({ tenantId: auth.tenantId, branchId, orderId, kind: 'sale' });
}
export async function compensateCustomerAward(auth: AuthContext, order: { _id: mongoose.Types.ObjectId; customerPhone: string; totalPaise: number }) {
  const award = await LoyaltyMovementModel.findOne({ tenantId: auth.tenantId, orderId: order._id, reason: 'earned' });
  if (!award) return;
  const removed = await LoyaltyMovementModel.deleteOne({ _id: award._id, tenantId: auth.tenantId });
  if (removed.deletedCount) await CustomerModel.updateOne({ _id: award.customerId, tenantId: auth.tenantId }, { $inc: { points: -award.pointsDelta, lifetimeSpendPaise: -order.totalPaise } });
}

export async function listStaff(auth: AuthContext, branchId?: string) { const branches = await ownedBranches(auth, branchId); return StaffModel.find({ tenantId: auth.tenantId, ...(branches ? { branchId: { $in: branches } } : {}) }).populate('branchId', 'name code').sort({ name: 1 }).lean(); }
export async function createStaff(auth: AuthContext, input: { branchId: string; name: string; phone: string; email: string; jobTitle: string; hourlyRatePaise: number }) { const branch = await assertBranchAccess(auth, input.branchId); const subscription = await SubscriptionModel.findOne({ tenantId: auth.tenantId, status: { $in: ['active', 'trialing'] } }).select('planId'); const plan = subscription ? await PlanModel.findById(subscription.planId).select('limits.staff').lean() : null; if (!plan?.limits) throw new AppError(403, 'SUBSCRIPTION_UNAVAILABLE', 'An active plan is required to add staff.'); const count = await StaffModel.countDocuments({ tenantId: auth.tenantId, active: true }); if (count >= plan.limits.staff) throw new AppError(403, 'PLAN_LIMIT_REACHED', `Your plan allows ${plan.limits.staff} active staff members.`); return StaffModel.create({ tenantId: auth.tenantId, ...input, branchId: branch._id }); }
export async function updateStaff(auth: AuthContext, id: string, input: Partial<{ name: string; phone: string; email: string; jobTitle: string; hourlyRatePaise: number; active: boolean }>) { validId(id, 'Staff ID'); const staff = await StaffModel.findOne({ _id: id, tenantId: auth.tenantId }); if (!staff) throw new AppError(404, 'STAFF_NOT_FOUND', 'Staff member not found.'); await assertBranchAccess(auth, String(staff.branchId)); Object.assign(staff, input); return staff.save(); }
export async function listShifts(auth: AuthContext, branchId?: string) { const branches = await ownedBranches(auth, branchId); return ShiftModel.find({ tenantId: auth.tenantId, ...(branches ? { branchId: { $in: branches } } : {}) }).populate('staffId', 'name jobTitle').sort({ startsAt: 1 }).limit(500).lean(); }
export async function createShift(auth: AuthContext, input: { branchId: string; staffId: string; startsAt: string; endsAt: string; notes: string }) {
  const branch = await assertBranchAccess(auth, input.branchId); const staff = await StaffModel.findOne({ _id: input.staffId, tenantId: auth.tenantId, branchId: branch._id, active: true });
  if (!staff) throw new AppError(404, 'STAFF_NOT_FOUND', 'Active staff member not found at this branch.');
  const start = new Date(input.startsAt); const end = new Date(input.endsAt);
  if (await ShiftModel.exists({ tenantId: auth.tenantId, staffId: staff._id, status: 'scheduled', startsAt: { $lt: end }, endsAt: { $gt: start } })) throw new AppError(409, 'SHIFT_OVERLAP', 'This shift overlaps another scheduled shift for this staff member.');
  return ShiftModel.create({ tenantId: auth.tenantId, branchId: branch._id, staffId: staff._id, startsAt: start, endsAt: end, notes: input.notes });
}
export async function updateShiftStatus(auth: AuthContext, id: string, status: 'completed' | 'cancelled') { validId(id, 'Shift ID'); const shift = await ShiftModel.findOne({ _id: id, tenantId: auth.tenantId }); if (!shift) throw new AppError(404, 'SHIFT_NOT_FOUND', 'Shift not found.'); await assertBranchAccess(auth, String(shift.branchId)); if (shift.status !== 'scheduled') throw new AppError(409, 'SHIFT_ALREADY_CLOSED', 'Only scheduled shifts can be completed or cancelled.'); shift.status = status; return shift.save(); }
export async function listAttendance(auth: AuthContext, branchId?: string) { const branches = await ownedBranches(auth, branchId); return AttendanceModel.find({ tenantId: auth.tenantId, ...(branches ? { branchId: { $in: branches } } : {}) }).populate('staffId', 'name jobTitle').populate('shiftId', 'startsAt endsAt').sort({ clockInAt: -1 }).limit(500).lean(); }
export async function clockIn(auth: AuthContext, input: { branchId: string; staffId: string; shiftId?: string; note: string }) { const branch = await assertBranchAccess(auth, input.branchId); const staff = await StaffModel.findOne({ _id: input.staffId, tenantId: auth.tenantId, branchId: branch._id, active: true }); if (!staff) throw new AppError(404, 'STAFF_NOT_FOUND', 'Active staff member not found at this branch.'); if (input.shiftId && !await ShiftModel.exists({ _id: input.shiftId, tenantId: auth.tenantId, branchId: branch._id, staffId: staff._id })) throw new AppError(404, 'SHIFT_NOT_FOUND', 'Shift not found for this staff member.'); if (await AttendanceModel.exists({ tenantId: auth.tenantId, staffId: staff._id, clockOutAt: null })) throw new AppError(409, 'ALREADY_CLOCKED_IN', 'This staff member already has an open attendance record.'); return AttendanceModel.create({ tenantId: auth.tenantId, branchId: branch._id, staffId: staff._id, shiftId: input.shiftId ?? null, clockInAt: new Date(), note: input.note }); }
export async function clockOut(auth: AuthContext, id: string) { validId(id, 'Attendance ID'); const entry = await AttendanceModel.findOne({ _id: id, tenantId: auth.tenantId, clockOutAt: null }); if (!entry) throw new AppError(404, 'ATTENDANCE_NOT_FOUND', 'Open attendance record not found.'); await assertBranchAccess(auth, String(entry.branchId)); entry.clockOutAt = new Date(); return entry.save(); }

export async function listExpenses(auth: AuthContext, branchId?: string) { const branches = await ownedBranches(auth, branchId); return ExpenseModel.find({ tenantId: auth.tenantId, ...(branches ? { branchId: { $in: branches } } : {}) }).sort({ spentAt: -1 }).limit(500).lean(); }
export async function createExpense(auth: AuthContext, input: { branchId: string; category: string; amountPaise: number; spentAt: string; vendor: string; description: string }) { const branch = await assertBranchAccess(auth, input.branchId); return ExpenseModel.create({ tenantId: auth.tenantId, ...input, branchId: branch._id, spentAt: new Date(input.spentAt), createdBy: auth.userId }); }

export async function operationsReport(auth: AuthContext, branchId: string | undefined, from: string, to: string) {
  const branches = await ownedBranches(auth, branchId); const start = new Date(from); const end = new Date(to);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || start >= end) throw new AppError(400, 'INVALID_REPORT_RANGE', 'Report start and end dates are invalid.');
  const scope = { tenantId: auth.tenantId, ...(branches ? { branchId: { $in: branches } } : {}) };
  const [invoices, expenses, movements, stock, attendance, staff] = await Promise.all([
    InvoiceModel.find({ ...scope, issuedAt: { $gte: start, $lt: end } }).select('totalPaise subtotalPaise discountPaise cgstPaise sgstPaise igstPaise items issuedAt payments branchId').lean(),
    ExpenseModel.find({ ...scope, spentAt: { $gte: start, $lt: end } }).select('amountPaise category').lean(),
    StockMovementModel.find({ ...scope, kind: 'sale', createdAt: { $gte: start, $lt: end } }).select('quantityDelta unitCostPaise').lean(),
    BranchStockModel.find(scope).select('quantity unitCostPaise reorderLevel').lean(),
    AttendanceModel.find({ ...scope, clockInAt: { $lt: end }, $or: [{ clockOutAt: null }, { clockOutAt: { $gte: start } }] }).select('staffId clockInAt clockOutAt').lean(),
    StaffModel.find(scope).select('_id hourlyRatePaise').lean(),
  ]);
  const grossCollectedPaise = invoices.reduce((sum, invoice) => sum + invoice.totalPaise, 0);
  const revenuePaise = invoices.reduce((sum, invoice) => sum + invoice.subtotalPaise - invoice.discountPaise, 0);
  const cogsPaise = Math.round(movements.reduce((sum, movement) => sum + Math.abs(movement.quantityDelta) * movement.unitCostPaise, 0));
  const expensePaise = expenses.reduce((sum, expense) => sum + expense.amountPaise, 0);
  const hoursByStaff = new Map<string, number>();
  for (const item of attendance) { const left = Math.max(start.getTime(), item.clockInAt.getTime()); const right = Math.min(end.getTime(), (item.clockOutAt ?? new Date()).getTime()); if (right > left) hoursByStaff.set(String(item.staffId), (hoursByStaff.get(String(item.staffId)) ?? 0) + (right - left) / 3600000); }
  const rates = new Map(staff.map((person) => [String(person._id), person.hourlyRatePaise]));
  const laborCostPaise = Math.round([...hoursByStaff].reduce((sum, [id, hours]) => sum + hours * (rates.get(id) ?? 0), 0));
  const topItems = new Map<string, { name: string; quantity: number; revenuePaise: number }>();
  for (const invoice of invoices) for (const line of invoice.items) { const item = topItems.get(line.name) ?? { name: line.name, quantity: 0, revenuePaise: 0 }; item.quantity += line.quantity; item.revenuePaise += line.subtotalPaise; topItems.set(line.name, item); }
  const expenseByCategory = new Map<string, number>(); for (const expense of expenses) expenseByCategory.set(expense.category, (expenseByCategory.get(expense.category) ?? 0) + expense.amountPaise);
  const salesByDay = new Map<string, { date: string; orders: number; revenuePaise: number; taxPaise: number }>();
  const paymentsByMethod = new Map<string, number>();
  const branchSales = new Map<string, number>();
  for (const invoice of invoices) {
    const date = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(invoice.issuedAt);
    const daily = salesByDay.get(date) ?? { date, orders: 0, revenuePaise: 0, taxPaise: 0 };
    daily.orders += 1; daily.revenuePaise += invoice.subtotalPaise - invoice.discountPaise; daily.taxPaise += invoice.cgstPaise + invoice.sgstPaise + invoice.igstPaise; salesByDay.set(date, daily);
    for (const payment of invoice.payments ?? []) paymentsByMethod.set(payment.method, (paymentsByMethod.get(payment.method) ?? 0) + payment.amountPaise);
    const branch = String(invoice.branchId); branchSales.set(branch, (branchSales.get(branch) ?? 0) + invoice.totalPaise);
  }
  return { from: start, to: end, orderCount: invoices.length, revenuePaise, grossCollectedPaise, discountPaise: invoices.reduce((sum, invoice) => sum + invoice.discountPaise, 0), taxPaise: invoices.reduce((sum, invoice) => sum + invoice.cgstPaise + invoice.sgstPaise + invoice.igstPaise, 0), averageOrderPaise: invoices.length ? Math.round(grossCollectedPaise / invoices.length) : 0, cogsPaise, expensePaise, laborCostPaise, operatingProfitPaise: revenuePaise - cogsPaise - expensePaise - laborCostPaise, inventoryValuePaise: Math.round(stock.reduce((sum, item) => sum + item.quantity * item.unitCostPaise, 0)), lowStockCount: stock.filter((item) => item.quantity <= item.reorderLevel).length, stockUsed: movements.reduce((sum, movement) => sum + Math.abs(movement.quantityDelta), 0), topItems: [...topItems.values()].sort((a, b) => b.quantity - a.quantity).slice(0, 10), expensesByCategory: [...expenseByCategory].map(([category, amountPaise]) => ({ category, amountPaise })).sort((a, b) => b.amountPaise - a.amountPaise), analytics: { salesByDay: [...salesByDay.values()].sort((a, b) => a.date.localeCompare(b.date)), paymentsByMethod: [...paymentsByMethod].map(([method, amountPaise]) => ({ method, amountPaise })).sort((a, b) => b.amountPaise - a.amountPaise), branchSales: [...branchSales].map(([branchId, amountPaise]) => ({ branchId, amountPaise })).sort((a, b) => b.amountPaise - a.amountPaise) } };
}
