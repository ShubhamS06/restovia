import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { app } from '../src/app.js';
import { ensurePlatformCatalog } from '../src/modules/auth/auth.service.js';

let mongo: MongoMemoryServer | undefined;
let mongoUnavailable = '';
let connected = false;
const integration = (name: string, test: () => Promise<void>) => it(name, async (context) => {
  if (!connected) return context.skip(`MongoDB integration runtime unavailable: ${mongoUnavailable}`);
  await test();
});

async function signup(email: string, tenantName: string, slug: string) {
  const registration = await request(app).post('/api/v1/auth/register').send({ name: 'Phase Three Owner', email, password: 'PhaseThree-Long-2026!', tenantName, tenantSlug: slug });
  expect(registration.status).toBe(201);
  const token = new URL(registration.body.data.developmentVerificationUrl).searchParams.get('token');
  expect((await request(app).post('/api/v1/auth/verify-email').send({ token })).status).toBe(200);
  const login = await request(app).post('/api/v1/auth/login').send({ email, password: 'PhaseThree-Long-2026!' });
  expect(login.status).toBe(200);
  return { access: login.body.data.accessToken as string, tenant: login.body.data.tenant as { id: string; slug: string } };
}

describe('Phase 3 menu, table, POS, tax invoice, and printer flows', () => {
  beforeAll(async () => {
    try {
      if (process.env.TEST_MONGODB_URI) await mongoose.connect(process.env.TEST_MONGODB_URI);
      else { mongo = await MongoMemoryServer.create(); await mongoose.connect(mongo.getUri()); }
      connected = true;
      await ensurePlatformCatalog();
    } catch (error) { mongoUnavailable = error instanceof Error ? error.message : String(error); console.warn(`Phase 3 MongoDB integration tests skipped: ${mongoUnavailable}`); }
  });
  afterEach(async () => {
    if (!connected) return;
    await Promise.all(Object.values(mongoose.connection.collections).map((collection) => collection.deleteMany({})));
    await ensurePlatformCatalog();
  });
  afterAll(async () => { if (connected) await mongoose.connection.dropDatabase(); await mongoose.disconnect(); await mongo?.stop(); });

  integration('isolates catalog, tables, orders, and invoices by tenant and assigned branch', async () => {
    const alpha = await signup('phase3-alpha@example.test', 'Alpha Dining', 'phase3-alpha');
    const beta = await signup('phase3-beta@example.test', 'Beta Dining', 'phase3-beta');
    const headersA = { Authorization: `Bearer ${alpha.access}` };
    const headersB = { Authorization: `Bearer ${beta.access}` };
    const category = await request(app).post('/api/v1/categories').set(headersB).send({ name: 'Beta products' });
    expect(category.status).toBe(201);
    const listA = await request(app).get('/api/v1/categories').set(headersA);
    expect(listA.status).toBe(200);
    expect(listA.body.data).toHaveLength(0);
    const crossTenantWrite = await request(app).post('/api/v1/products').set(headersA).send({ categoryId: category.body.data._id, name: 'Foreign item', sku: 'FOREIGN', pricePaise: 10000, gstRateBps: 500 });
    expect(crossTenantWrite.status).toBe(400);
    const betaBranch = await request(app).get('/api/v1/branches').set(headersB);
    const branchId = betaBranch.body.data[0]._id as string;
    await request(app).patch(`/api/v1/branches/${branchId}`).set(headersB).send({ state: 'Karnataka' });
    const foreignTable = await request(app).post('/api/v1/tables').set(headersB).send({ branchId, name: 'B-01', capacity: 4 });
    expect(foreignTable.status).toBe(201);
    const alphaOrder = await request(app).post('/api/v1/orders').set(headersA).send({ branchId, orderType: 'dine-in', tableId: foreignTable.body.data._id, items: [{ productId: new mongoose.Types.ObjectId().toString(), quantity: 1 }] });
    expect(alphaOrder.status).toBe(404);
    expect((await request(app).get('/api/v1/invoices').set(headersA)).body.data).toHaveLength(0);
  });

  integration('calculates intra-state GST, collects split tenders, issues an immutable invoice, and formats thermal data', async () => {
    const owner = await signup('phase3-pos@example.test', 'Tax Kitchen', 'phase3-tax-kitchen');
    const headers = { Authorization: `Bearer ${owner.access}` };
    const branchResponse = await request(app).get('/api/v1/branches').set(headers);
    const branchId = branchResponse.body.data[0]._id as string;
    await request(app).patch(`/api/v1/branches/${branchId}`).set(headers).send({ state: 'Karnataka', gstin: '29ABCDE1234F1Z5', address: '1 Market Road', city: 'Bengaluru' });
    const category = await request(app).post('/api/v1/categories').set(headers).send({ name: 'Meals' });
    const product = await request(app).post('/api/v1/products').set(headers).send({ categoryId: category.body.data._id, name: 'Thali', sku: 'THALI-01', pricePaise: 10000, gstRateBps: 500 });
    const table = await request(app).post('/api/v1/tables').set(headers).send({ branchId, name: 'T-01', capacity: 2 });
    expect(table.status).toBe(201);
    const menu = await request(app).post('/api/v1/menus').set(headers).send({ name: 'All day', branchIds: [branchId], productIds: [product.body.data._id] });
    expect(menu.status).toBe(201);
    const listedMenus = await request(app).get(`/api/v1/menus?branchId=${branchId}`).set(headers);
    expect(listedMenus.body.data).toHaveLength(1);
    const hiddenProduct = await request(app).post('/api/v1/products').set(headers).send({ categoryId: category.body.data._id, name: 'Not on menu', sku: 'HIDDEN-1', pricePaise: 1000, gstRateBps: 0 });
    const excluded = await request(app).post('/api/v1/orders').set(headers).send({ branchId, tableId: table.body.data._id, orderType: 'dine-in', items: [{ productId: hiddenProduct.body.data._id, quantity: 1 }] });
    expect(excluded.status).toBe(400);
    const order = await request(app).post('/api/v1/orders').set(headers).send({ branchId, tableId: table.body.data._id, orderType: 'dine-in', items: [{ productId: product.body.data._id, quantity: 2 }], discountPaise: 1000, customerName: 'Aarav Customer', customerPhone: '9876543210', customerGstin: '29ABCDE1234F1Z5' });
    expect(order.status).toBe(201);
    expect(order.body.data.subtotalPaise).toBe(20000);
    expect(order.body.data.cgstPaise).toBe(475);
    expect(order.body.data.sgstPaise).toBe(475);
    expect(order.body.data.igstPaise).toBe(0);
    expect(order.body.data.totalPaise).toBe(19950);
    const unavailableTable = await request(app).get(`/api/v1/tables?branchId=${branchId}`).set(headers);
    expect(unavailableTable.body.data[0].state).toBe('occupied');
    const underpaid = await request(app).post(`/api/v1/orders/${order.body.data._id}/checkout`).set(headers).send({ payments: [{ method: 'cash', amountPaise: 10000 }] });
    expect(underpaid.status).toBe(400);
    const checkout = await request(app).post(`/api/v1/orders/${order.body.data._id}/checkout`).set(headers).send({ payments: [{ method: 'cash', amountPaise: 10000 }, { method: 'upi', amountPaise: 9950, reference: 'UTR-1' }] });
    expect(checkout.status).toBe(201);
    expect(checkout.body.data.invoiceNumber).toContain('INV-');
    expect(checkout.body.data.buyer.name).toBe('Aarav Customer');
    expect(checkout.body.data.buyer.gstin).toBe('29ABCDE1234F1Z5');
    expect(checkout.body.data.payments).toHaveLength(2);
    const invoice = await request(app).get(`/api/v1/invoices/${checkout.body.data._id}`).set(headers);
    expect(invoice.status).toBe(200);
    expect(invoice.body.data.totalPaise).toBe(19950);
    const receipt = await request(app).get(`/api/v1/orders/${order.body.data._id}/receipt`).set(headers);
    expect(receipt.status).toBe(200);
    expect(receipt.body.data.contentType).toBe('application/vnd.restovia.escpos');
    expect(Buffer.from(receipt.body.data.data, 'base64').toString()).toContain(checkout.body.data.invoiceNumber);
    const releasedTable = await request(app).get(`/api/v1/tables?branchId=${branchId}`).set(headers);
    expect(releasedTable.body.data[0].state).toBe('available');
    const secondCheckout = await request(app).post(`/api/v1/orders/${order.body.data._id}/checkout`).set(headers).send({ payments: [{ method: 'cash', amountPaise: 19950 }] });
    expect(secondCheckout.status).toBe(200);
    expect(secondCheckout.body.data._id).toBe(checkout.body.data._id);
  });

  integration('calculates inter-state IGST and releases a table when an order is cancelled', async () => {
    const owner = await signup('phase3-igst@example.test', 'Interstate Kitchen', 'phase3-interstate');
    const headers = { Authorization: `Bearer ${owner.access}` };
    const branches = await request(app).get('/api/v1/branches').set(headers);
    const branchId = branches.body.data[0]._id as string;
    await request(app).patch(`/api/v1/branches/${branchId}`).set(headers).send({ state: 'Maharashtra' });
    const category = await request(app).post('/api/v1/categories').set(headers).send({ name: 'Snacks' });
    const product = await request(app).post('/api/v1/products').set(headers).send({ categoryId: category.body.data._id, name: 'Snack', sku: 'SNACK-1', pricePaise: 5000, gstRateBps: 1200 });
    const table = await request(app).post('/api/v1/tables').set(headers).send({ branchId, name: 'C-01', capacity: 4 });
    const order = await request(app).post('/api/v1/orders').set(headers).send({ branchId, tableId: table.body.data._id, orderType: 'dine-in', supplyState: 'Goa', items: [{ productId: product.body.data._id, quantity: 1 }] });
    expect(order.status).toBe(201);
    expect(order.body.data.igstPaise).toBe(600);
    expect(order.body.data.cgstPaise).toBe(0);
    const cancelled = await request(app).post(`/api/v1/orders/${order.body.data._id}/cancel`).set(headers);
    expect(cancelled.status).toBe(200);
    const tables = await request(app).get(`/api/v1/tables?branchId=${branchId}`).set(headers);
    expect(tables.body.data[0].state).toBe('available');
  });

  integration('serves a scoped table QR menu, accepts idempotent customer orders, and settles a development payment once', async () => {
    const owner = await signup('phase3-qr-payment@example.test', 'QR Kitchen', 'phase3-qr-payment');
    const headers = { Authorization: `Bearer ${owner.access}` };
    const branchId = (await request(app).get('/api/v1/branches').set(headers)).body.data[0]._id as string;
    await request(app).patch(`/api/v1/branches/${branchId}`).set(headers).send({ state: 'Karnataka' });
    const category = await request(app).post('/api/v1/categories').set(headers).send({ name: 'QR Meals' });
    const product = await request(app).post('/api/v1/products').set(headers).send({ categoryId: category.body.data._id, name: 'QR Thali', sku: 'QR-THALI', pricePaise: 10000, gstRateBps: 500 });
    const table = await request(app).post('/api/v1/tables').set(headers).send({ branchId, name: 'QR-01', capacity: 2 });
    const link = await request(app).post(`/api/v1/tables/${table.body.data._id}/qr-link`).set(headers);
    expect(link.status).toBe(200);
    const token = new URL(link.body.data.url).pathname.split('/').at(-1)!;
    const menu = await request(app).get(`/api/v1/public/qr/${token}`);
    expect(menu.status).toBe(200);
    expect(menu.body.data.products.map((item: { name: string }) => item.name)).toContain('QR Thali');
    expect(menu.body.data.products[0]).not.toHaveProperty('tenantId');
    const clientRequestId = '9fb1a8c7-73b2-4fbb-935d-310c2a8f6270';
    const orderPayload = { clientRequestId, customerName: 'Guest', customerPhone: '9000000003', notes: '', items: [{ productId: product.body.data._id, quantity: 1 }] };
    const placed = await request(app).post(`/api/v1/public/qr/${token}/orders`).send(orderPayload);
    expect(placed.status, JSON.stringify(placed.body)).toBe(201);
    expect(placed.body.data.source).toBe('qr');
    const repeated = await request(app).post(`/api/v1/public/qr/${token}/orders`).send(orderPayload);
    expect(repeated.status).toBe(201);
    expect(repeated.body.data._id).toBe(placed.body.data._id);
    const session = await request(app).post('/api/v1/payments/session').set(headers).send({ orderId: placed.body.data._id });
    expect(session.status).toBe(201);
    expect(session.body.data.adapter).toBe('development');
    const confirmation = await request(app).post(`/api/v1/payments/development/${session.body.data.attemptId}/confirm`).set(headers);
    expect(confirmation.status).toBe(200);
    expect(confirmation.body.data.invoice.invoiceNumber).toContain('INV-');
    const duplicate = await request(app).post(`/api/v1/payments/development/${session.body.data.attemptId}/confirm`).set(headers);
    expect(duplicate.status).toBe(200);
    expect(duplicate.body.data.alreadyProcessed).toBe(true);
  });
});
