import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import { app } from '../src/app.js';
import { ensurePlatformCatalog } from '../src/modules/auth/auth.service.js';

let connected = false;
let unavailable = '';
const integration = (name: string, test: () => Promise<void>) => it(name, async (context) => {
  if (!connected) return context.skip(`MongoDB integration runtime unavailable: ${unavailable}`);
  await test();
});

async function signup() {
  const suffix = `${Date.now()}-${Math.floor(Math.random() * 100000)}`;
  const email = `phase5-${suffix}@example.test`;
  const password = 'PhaseFive-Long-2026!';
  const registration = await request(app).post('/api/v1/auth/register').send({ name: 'Phase Five Owner', email, password, tenantName: 'Operations Lifecycle', tenantSlug: `phase5-${suffix}` });
  expect(registration.status).toBe(201);
  const token = new URL(registration.body.data.developmentVerificationUrl).searchParams.get('token');
  expect((await request(app).post('/api/v1/auth/verify-email').send({ token })).status).toBe(200);
  const login = await request(app).post('/api/v1/auth/login').send({ email, password });
  expect(login.status).toBe(200);
  return { headers: { Authorization: `Bearer ${login.body.data.accessToken}` } };
}

describe('Phase 5 inventory, CRM, staff operations, expenses and reporting', () => {
  beforeAll(async () => {
    try {
      if (!process.env.TEST_MONGODB_URI) throw new Error('Set TEST_MONGODB_URI to a dedicated MongoDB test database.');
      await mongoose.connect(process.env.TEST_MONGODB_URI);
      connected = true;
      await ensurePlatformCatalog();
    } catch (error) { unavailable = error instanceof Error ? error.message : String(error); console.warn(`Phase 5 integration tests skipped: ${unavailable}`); }
  });
  afterEach(async () => { if (connected) { await Promise.all(Object.values(mongoose.connection.collections).map((collection) => collection.deleteMany({}))); await ensurePlatformCatalog(); } });
  afterAll(async () => { if (connected) await mongoose.connection.dropDatabase(); await mongoose.disconnect(); });

  integration('deducts recipe quantities exactly once and calculates inventory, expense, loyalty and sales reports', async () => {
    const { headers } = await signup();
    const branch = (await request(app).get('/api/v1/branches').set(headers)).body.data[0];
    await request(app).patch(`/api/v1/branches/${branch._id}`).set(headers).send({ state: 'Karnataka' });
    const category = await request(app).post('/api/v1/categories').set(headers).send({ name: 'Mains' });
    const product = await request(app).post('/api/v1/products').set(headers).send({ categoryId: category.body.data._id, name: 'Test dosa', sku: 'P5-DOSA', pricePaise: 10000, gstRateBps: 500 });
    expect(product.status).toBe(201);
    const ingredient = await request(app).post('/api/v1/inventory/items').set(headers).send({ branchId: branch._id, name: 'Rice batter', sku: 'P5-BATTER', unit: 'g', initialQuantity: 10, reorderLevel: 2, unitCostPaise: 50 });
    expect(ingredient.status).toBe(201);
    const ingredientId = ingredient.body.data.ingredient._id as string;
    expect((await request(app).put('/api/v1/inventory/recipes').set(headers).send({ productId: product.body.data._id, ingredients: [{ ingredientId, quantity: 2 }] })).status).toBe(201);

    const customer = await request(app).post('/api/v1/customers').set(headers).send({ name: 'Loyal Guest', phone: '9000000001', email: '' });
    expect(customer.status).toBe(201);
    const staff = await request(app).post('/api/v1/staff').set(headers).send({ branchId: branch._id, name: 'Test Waiter', phone: '9000000002', email: '', jobTitle: 'Waiter', hourlyRatePaise: 0 });
    expect(staff.status).toBe(201);
    const startsAt = new Date(Date.now() + 60 * 60_000); const endsAt = new Date(startsAt.getTime() + 4 * 60 * 60_000);
    expect((await request(app).post('/api/v1/shifts').set(headers).send({ branchId: branch._id, staffId: staff.body.data._id, startsAt: startsAt.toISOString(), endsAt: endsAt.toISOString(), notes: '' })).status).toBe(201);
    const overlap = await request(app).post('/api/v1/shifts').set(headers).send({ branchId: branch._id, staffId: staff.body.data._id, startsAt: new Date(startsAt.getTime() + 1000).toISOString(), endsAt: endsAt.toISOString(), notes: '' });
    expect(overlap.status).toBe(409);
    const attendance = await request(app).post('/api/v1/attendance/clock-in').set(headers).send({ branchId: branch._id, staffId: staff.body.data._id, note: '' });
    expect(attendance.status).toBe(201);
    expect((await request(app).post(`/api/v1/attendance/${attendance.body.data._id}/clock-out`).set(headers)).status).toBe(200);

    const expense = await request(app).post('/api/v1/expenses').set(headers).send({ branchId: branch._id, category: 'Supplies', amountPaise: 2500, spentAt: new Date().toISOString(), vendor: 'Local vendor', description: 'Paper stock' });
    expect(expense.status).toBe(201);
    const order = await request(app).post('/api/v1/orders').set(headers).send({ branchId: branch._id, orderType: 'takeaway', items: [{ productId: product.body.data._id, quantity: 2 }], customerName: 'Loyal Guest', customerPhone: '9000000001', discountPaise: 0, notes: '' });
    expect(order.status).toBe(201);
    expect(order.body.data.totalPaise).toBe(21000);
    const checkout = await request(app).post(`/api/v1/orders/${order.body.data._id}/checkout`).set(headers).send({ payments: [{ method: 'cash', amountPaise: 21000, reference: '' }] });
    expect(checkout.status).toBe(201);
    const repeatedCheckout = await request(app).post(`/api/v1/orders/${order.body.data._id}/checkout`).set(headers).send({ payments: [{ method: 'cash', amountPaise: 21000, reference: '' }] });
    expect(repeatedCheckout.status).toBe(200);

    const stocks = await request(app).get(`/api/v1/inventory/items?branchId=${branch._id}`).set(headers);
    expect(stocks.body.data[0].quantity).toBe(6);
    const stockMovements = await request(app).get(`/api/v1/inventory/movements?branchId=${branch._id}`).set(headers);
    expect(stockMovements.body.data.filter((movement: { kind: string }) => movement.kind === 'sale')).toHaveLength(1);
    expect(stockMovements.body.data.find((movement: { kind: string }) => movement.kind === 'sale').quantityDelta).toBe(-4);
    const customers = await request(app).get('/api/v1/customers').set(headers);
    expect(customers.body.data[0].points).toBe(2);
    expect(customers.body.data[0].lifetimeSpendPaise).toBe(21000);

    const from = new Date(Date.now() - 60_000).toISOString(); const to = new Date(Date.now() + 60_000).toISOString();
    const report = await request(app).get(`/api/v1/reports/operations?branchId=${branch._id}&from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`).set(headers);
    expect(report.status).toBe(200);
    expect(report.body.data).toMatchObject({ orderCount: 1, revenuePaise: 20000, grossCollectedPaise: 21000, discountPaise: 0, taxPaise: 1000, cogsPaise: 200, expensePaise: 2500, inventoryValuePaise: 300, stockUsed: 4 });
    expect(report.body.data.operatingProfitPaise).toBe(17300);
    expect(report.body.data.topItems).toEqual([{ name: 'Test dosa', quantity: 2, revenuePaise: 20000 }]);
  });
});
