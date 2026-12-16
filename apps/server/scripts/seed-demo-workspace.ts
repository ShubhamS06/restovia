import 'dotenv/config';
import mongoose, { Types } from 'mongoose';
import { TenantModel } from '../src/modules/tenants/tenant.model.js';
import { BranchModel } from '../src/modules/branches/branch.model.js';
import { UserModel } from '../src/modules/auth/user.model.js';
import { CategoryModel, MenuModel, ProductModel } from '../src/modules/catalog/models.js';
import { DiningTableModel } from '../src/modules/dining/models.js';
import { ReservationModel } from '../src/modules/dining/models.js';
import { IngredientModel, BranchStockModel, RecipeModel, CustomerModel, StaffModel, ShiftModel, ExpenseModel, StockMovementModel, AttendanceModel } from '../src/modules/operations/models.js';
import { KitchenStationModel } from '../src/modules/kitchen/models.js';
import { createOrder, checkoutOrder } from '../src/modules/orders/service.js';
import * as operations from '../src/modules/operations/service.js';
import { createReservation } from '../src/modules/dining/reservation.service.js';
import { rotateTableQr } from '../src/modules/dining/qr.service.js';
import { ensurePlatformCatalog } from '../src/modules/auth/auth.service.js';

const seedKey = 'restovia-demo-workspace-v1';
const tId = new Types.ObjectId('6b216a809d3de4f5e077b421');
const bId = new Types.ObjectId('6b216a809d3de4f5e077b424');

async function run() {
  await mongoose.connect(process.env.MONGODB_URI!);
  await ensurePlatformCatalog();
  const tenant = await TenantModel.findOne({ _id: tId, slug: 'restovia-demo', name: 'Restovia Demo Restaurant' });
  const branch = await BranchModel.findOne({ _id: bId, tenantId: tId, status: 'active' });
  if (!tenant || !branch) throw new Error('Expected the empty Restovia Demo Restaurant / Main branch fixture; refusing to seed another workspace.');
  if (await mongoose.connection.collection('demo_seed_runs').findOne({ tenantId: tId, key: seedKey })) {
    console.log('Demo records already seeded; no changes made.'); return;
  }
  const owner = await UserModel.findById(tenant.ownerId).select('memberships');
  const membership = owner?.memberships.find((m) => m.tenantId.toString() === tId.toString() && m.status === 'active');
  if (!owner || !membership) throw new Error('Demo workspace owner membership was not found.');
  const auth = { userId: owner.id, sessionId: 'demo-seed-script', tenantId: tId.toString(), membershipId: membership._id.toString(), roleId: membership.roleId.toString(), branchIds: [bId.toString()], allBranches: true, permissions: ['*'] };
  if (!branch.state) { branch.state = 'Karnataka'; await branch.save(); }
  const categoriesData = [
    ['Starters', 'Demo appetisers and small plates'], ['Main Course', 'Demo mains'], ['Beverages', 'Demo hot and cold drinks'], ['Desserts', 'Demo sweets'], ['Breads', 'Demo breads'],
  ];
  const categories = new Map<string, Types.ObjectId>();
  for (const [name, description] of categoriesData) {
    const doc = await CategoryModel.findOneAndUpdate({ tenantId: tId, name }, { $setOnInsert: { tenantId: tId, name, description } }, { upsert: true, new: true }); categories.set(name, doc._id);
  }
  const productData = [
    ['Paneer Tikka', 'Starters', 22000, 500, 'veg'], ['Veg Biryani', 'Main Course', 18000, 500, 'veg'], ['Masala Dosa', 'Main Course', 12000, 500, 'veg'], ['Cold Coffee', 'Beverages', 9000, 500, 'veg'],
    ['Butter Naan', 'Breads', 4500, 500, 'veg'], ['Dal Makhani', 'Main Course', 19000, 500, 'veg'], ['Gulab Jamun', 'Desserts', 6000, 500, 'veg'], ['Fresh Lime Soda', 'Beverages', 7000, 1200, 'veg'],
  ] as const;
  const products = new Map<string, Types.ObjectId>();
  for (const [name, category, pricePaise, gstRateBps, foodType] of productData) {
    const sku = `DEMO-${name.toUpperCase().replace(/[^A-Z0-9]+/g, '-')}`;
    const doc = await ProductModel.findOneAndUpdate({ tenantId: tId, sku }, { $setOnInsert: { tenantId: tId, categoryId: categories.get(category), name, sku, pricePaise, gstRateBps, foodType, available: true, description: 'Sample data for demonstration; not a live menu item.' } }, { upsert: true, new: true }); products.set(name, doc._id);
  }
  await MenuModel.findOneAndUpdate({ tenantId: tId, name: 'Demo All Day Menu' }, { $setOnInsert: { tenantId: tId, name: 'Demo All Day Menu', branchIds: [bId], productIds: [...products.values()], active: true, startsAt: '00:00', endsAt: '23:59' } }, { upsert: true });
  const tableDocs = [];
  for (const [name, capacity, section] of [['D-01', 4, 'Demo Dining'], ['D-02', 2, 'Demo Dining'], ['D-03', 4, 'Demo Patio'], ['D-04', 6, 'Demo Patio']] as const) {
    const table = await DiningTableModel.findOneAndUpdate({ tenantId: tId, branchId: bId, name }, { $setOnInsert: { tenantId: tId, branchId: bId, name, capacity, section, active: true, state: 'available' } }, { upsert: true, new: true }); tableDocs.push(table);
  }
  const station = await KitchenStationModel.findOneAndUpdate({ tenantId: tId, branchId: bId, name: 'Demo Kitchen' }, { $setOnInsert: { tenantId: tId, branchId: bId, name: 'Demo Kitchen', categoryIds: [...categories.values()], isDefault: true, active: true } }, { upsert: true, new: true });
  await KitchenStationModel.updateMany({ tenantId: tId, branchId: bId, _id: { $ne: station._id }, isDefault: true }, { $set: { isDefault: false } });
  const ingredientsData = [['Paneer', 'kg', 15000], ['Basmati Rice', 'kg', 7000], ['Lentils', 'kg', 5500], ['Coffee Beans', 'kg', 21000], ['Wheat Flour', 'kg', 4500]] as const;
  const ingredients = new Map<string, Types.ObjectId>();
  for (const [name, unit, cost] of ingredientsData) {
    const sku = `DEMO-${name.toUpperCase().replace(/\s+/g, '-')}`;
    let ingredient = await IngredientModel.findOne({ tenantId: tId, sku });
    if (!ingredient) ingredient = await IngredientModel.create({ tenantId: tId, name, sku, unit, active: true });
    ingredients.set(name, ingredient._id);
    const existingStock = await BranchStockModel.findOne({ tenantId: tId, branchId: bId, ingredientId: ingredient._id });
    if (!existingStock) {
      await BranchStockModel.create({ tenantId: tId, branchId: bId, ingredientId: ingredient._id, quantity: 100, reorderLevel: 15, unitCostPaise: cost });
      await StockMovementModel.create({ tenantId: tId, branchId: bId, ingredientId: ingredient._id, kind: 'opening', quantityDelta: 100, unitCostPaise: cost, note: 'Demo opening inventory', createdBy: tenant.ownerId });
    }
  }
  const recipes = [['Paneer Tikka', [['Paneer', 0.25]]], ['Veg Biryani', [['Basmati Rice', 0.3]]], ['Dal Makhani', [['Lentils', 0.25]]], ['Masala Dosa', [['Basmati Rice', 0.15]]], ['Butter Naan', [['Wheat Flour', 0.12]]], ['Cold Coffee', [['Coffee Beans', 0.025]]]] as const;
  for (const [productName, parts] of recipes) await RecipeModel.findOneAndUpdate({ tenantId: tId, productId: products.get(productName) }, { $setOnInsert: { tenantId: tId, productId: products.get(productName), ingredients: parts.map(([name, quantity]) => ({ ingredientId: ingredients.get(name), quantity })) } }, { upsert: true });
  const phone = '+919000000101';
  let customer = await CustomerModel.findOne({ tenantId: tId, phone });
  if (!customer) customer = await CustomerModel.create({ tenantId: tId, name: 'Demo Guest Asha', phone, email: 'asha.demo@example.test', points: 0, lifetimeSpendPaise: 0 });
  let staff = await StaffModel.findOne({ tenantId: tId, branchId: bId, name: 'Demo Staff Ravi' });
  if (!staff) staff = await StaffModel.create({ tenantId: tId, branchId: bId, name: 'Demo Staff Ravi', phone: '+919000000102', email: 'ravi.demo@example.test', jobTitle: 'Waiter', hourlyRatePaise: 12000, active: true });
  const start = new Date(Date.now() + 24 * 60 * 60 * 1000); start.setHours(11, 0, 0, 0); const end = new Date(start.getTime() + 8 * 60 * 60 * 1000);
  let shift = await ShiftModel.findOne({ tenantId: tId, branchId: bId, staffId: staff._id, startsAt: start });
  if (!shift) shift = await ShiftModel.create({ tenantId: tId, branchId: bId, staffId: staff._id, startsAt: start, endsAt: end, status: 'scheduled', notes: 'Demo shift' });
  if (!await AttendanceModel.exists({ tenantId: tId, staffId: staff._id })) await operations.clockIn(auth, { branchId: bId.toString(), staffId: staff.id, note: 'Demo attendance sample' });
  if (!await ExpenseModel.exists({ tenantId: tId, branchId: bId, description: 'Demo sample expense' })) await ExpenseModel.create({ tenantId: tId, branchId: bId, category: 'Supplies', amountPaise: 125000, spentAt: new Date(), vendor: 'Demo Supplier', description: 'Demo sample expense', createdBy: owner._id });
  const reservationTable = tableDocs[3]!;
  if (!await ReservationModel.exists({ tenantId: tId, branchId: bId, guestName: 'Demo Reservation Mira' })) await createReservation(auth, { branchId: bId.toString(), tableId: reservationTable.id, guestName: 'Demo Reservation Mira', phone: '+919000000103', guestCount: 3, startsAt: new Date(Date.now() + 2 * 60 * 60 * 1000), endsAt: new Date(Date.now() + 4 * 60 * 60 * 1000), notes: 'Demo reservation' });

  const menuItem = products.get('Paneer Tikka')!;
  let openOrder = await mongoose.connection.collection('orders').findOne({ tenantId: tId, notes: 'Demo open dine-in order' });
  if (!openOrder) openOrder = await createOrder(auth, { branchId: bId.toString(), tableId: tableDocs[0]!.id, orderType: 'dine-in', items: [{ productId: menuItem.toString(), quantity: 2 }], discountPaise: 0, notes: 'Demo open dine-in order', customerName: customer.name, customerPhone: customer.phone, customerGstin: '' });
  let paidOrder = await mongoose.connection.collection('orders').findOne({ tenantId: tId, notes: 'Demo paid takeaway order' });
  if (!paidOrder) {
    paidOrder = await createOrder(auth, { branchId: bId.toString(), orderType: 'takeaway', items: [{ productId: products.get('Veg Biryani')!.toString(), quantity: 2 }, { productId: products.get('Gulab Jamun')!.toString(), quantity: 1 }], discountPaise: 1000, notes: 'Demo paid takeaway order', customerName: customer.name, customerPhone: customer.phone, customerGstin: '' });
    await checkoutOrder(auth, paidOrder.id, [{ method: 'cash', amountPaise: paidOrder.totalPaise, reference: 'DEMO-CASH' }]);
  }
  const tableQr = await rotateTableQr(auth, tableDocs[1]!.id);
  await mongoose.connection.collection('demo_seed_runs').insertOne({ tenantId: tId, branchId: bId, key: seedKey, createdAt: new Date(), productCount: productData.length, notes: 'All created records are demo fixtures.' });
  console.log(JSON.stringify({ message: 'Demo sample data added to Restovia Demo Restaurant only.', branch: branch.name, categories: categories.size, products: products.size, tables: tableDocs.map((t) => t.name), openOrder: openOrder.orderNumber, paidOrder: paidOrder.orderNumber, reservation: 'Demo Reservation Mira', customer: customer.name, staff: staff.name, demoQrUrl: tableQr.url }, null, 2));
}

run().catch((error) => { console.error(error); process.exitCode = 1; }).finally(async () => { await mongoose.disconnect(); });
