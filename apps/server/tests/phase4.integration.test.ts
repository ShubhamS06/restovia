import { createServer, type Server as HttpServer } from 'node:http';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import { io as connectSocket, type Socket } from 'socket.io-client';
import { app } from '../src/app.js';
import { attachRealtime } from '../src/realtime/socket.js';
import { ensurePlatformCatalog } from '../src/modules/auth/auth.service.js';

let connected = false;
let unavailable = '';
let httpServer: HttpServer | undefined;
let socketServer: ReturnType<typeof attachRealtime> | undefined;
let baseUrl = '';
const sockets: Socket[] = [];
const integration = (name: string, test: () => Promise<void>) => it(name, async (context) => {
  if (!connected) return context.skip(`MongoDB integration runtime unavailable: ${unavailable}`);
  await test();
});

async function signup() {
  const email = `phase4-${Date.now()}@example.test`;
  const registration = await request(app).post('/api/v1/auth/register').send({ name: 'Phase Four Owner', email, password: 'PhaseFour-Long-2026!', tenantName: 'Lifecycle Kitchen', tenantSlug: `phase4-${Date.now()}` });
  expect(registration.status).toBe(201);
  const token = new URL(registration.body.data.developmentVerificationUrl).searchParams.get('token');
  expect((await request(app).post('/api/v1/auth/verify-email').send({ token })).status).toBe(200);
  const login = await request(app).post('/api/v1/auth/login').send({ email, password: 'PhaseFour-Long-2026!' });
  expect(login.status).toBe(200);
  return { access: login.body.data.accessToken as string };
}

function socketEvent(socket: Socket, name: string, predicate: (value: Record<string, unknown>) => boolean) {
  return new Promise<Record<string, unknown>>((resolve, reject) => {
    const timeout = setTimeout(() => { socket.off(name, handler); reject(new Error(`Timed out waiting for ${name}`)); }, 5000);
    const handler = (payload: Record<string, unknown>) => { if (!predicate(payload)) return; clearTimeout(timeout); socket.off(name, handler); resolve(payload); };
    socket.on(name, handler);
  });
}

describe('Phase 4 waiter, reservations, KOT routing, kitchen progression, and live updates', () => {
  beforeAll(async () => {
    try {
      if (!process.env.TEST_MONGODB_URI) throw new Error('Set TEST_MONGODB_URI to an isolated MongoDB test database.');
      await mongoose.connect(process.env.TEST_MONGODB_URI);
      connected = true;
      await ensurePlatformCatalog();
      httpServer = createServer(app);
      socketServer = attachRealtime(httpServer);
      await new Promise<void>((resolve) => httpServer!.listen(0, '127.0.0.1', resolve));
      const address = httpServer.address();
      if (!address || typeof address === 'string') throw new Error('Socket test server failed to start.');
      baseUrl = `http://127.0.0.1:${address.port}`;
    } catch (error) { unavailable = error instanceof Error ? error.message : String(error); console.warn(`Phase 4 integration tests skipped: ${unavailable}`); }
  });
  afterEach(async () => {
    for (const socket of sockets.splice(0)) socket.disconnect();
    if (connected) {
      await Promise.all(Object.values(mongoose.connection.collections).map((collection) => collection.deleteMany({})));
      await ensurePlatformCatalog();
    }
  });
  afterAll(async () => {
    if (socketServer) await new Promise<void>((resolve) => socketServer!.close(() => resolve()));
    if (connected) await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });

  integration('runs a reservation through waiter order, routed KOT, live sockets, kitchen service, invoice, and table release', async () => {
    const owner = await signup();
    const headers = { Authorization: `Bearer ${owner.access}` };
    const branches = await request(app).get('/api/v1/branches').set(headers);
    const branchId = branches.body.data[0]._id as string;
    await request(app).patch(`/api/v1/branches/${branchId}`).set(headers).send({ state: 'Karnataka' });
    const category = await request(app).post('/api/v1/categories').set(headers).send({ name: 'Hot dishes' });
    const product = await request(app).post('/api/v1/products').set(headers).send({ categoryId: category.body.data._id, name: 'Dosa', sku: 'DOSA-1', pricePaise: 12000, gstRateBps: 500 });
    const table = await request(app).post('/api/v1/tables').set(headers).send({ branchId, name: 'A-01', capacity: 4 });
    const station = await request(app).post('/api/v1/kitchen/stations').set(headers).send({ branchId, name: 'South kitchen', categoryIds: [category.body.data._id], isDefault: true });
    expect(station.status).toBe(201);

    const startsAt = new Date(Date.now() + 60 * 60_000);
    const endsAt = new Date(startsAt.getTime() + 90 * 60_000);
    const reservation = await request(app).post('/api/v1/reservations').set(headers).send({ branchId, tableId: table.body.data._id, guestName: 'Mira Guest', phone: '9876543210', guestCount: 3, startsAt: startsAt.toISOString(), endsAt: endsAt.toISOString() });
    expect(reservation.status).toBe(201);
    const overlap = await request(app).post('/api/v1/reservations').set(headers).send({ branchId, tableId: table.body.data._id, guestName: 'Other Guest', phone: '9876543211', guestCount: 2, startsAt: startsAt.toISOString(), endsAt: endsAt.toISOString() });
    expect(overlap.status).toBe(409);
    const seated = await request(app).post(`/api/v1/reservations/${reservation.body.data._id}/seat`).set(headers);
    expect(seated.status).toBe(200);

    const socket = connectSocket(baseUrl, { auth: { token: owner.access }, transports: ['websocket'], forceNew: true });
    sockets.push(socket);
    await new Promise<void>((resolve, reject) => { socket.once('connect', () => resolve()); socket.once('connect_error', reject); });
    await new Promise<void>((resolve) => socket.once('restovia:connected', () => resolve()));
    const liveKot = socketEvent(socket, 'kitchen:event', (event) => event.event === 'ticket.created');
    const liveOrder = socketEvent(socket, 'orders:event', (event) => event.event === 'order.created');
    const order = await request(app).post('/api/v1/orders').set(headers).send({ branchId, tableId: table.body.data._id, reservationId: reservation.body.data._id, orderType: 'dine-in', items: [{ productId: product.body.data._id, quantity: 2 }], discountPaise: 0, notes: 'No onion' });
    expect(order.status).toBe(201);
    expect(order.body.data.kitchenStatus).toBe('queued');
    expect((await liveKot).stationId).toBe(station.body.data._id);
    expect((await liveOrder).orderId).toBe(order.body.data._id);

    const tickets = await request(app).get(`/api/v1/kitchen/tickets?branchId=${branchId}`).set(headers);
    expect(tickets.status).toBe(200);
    expect(tickets.body.data).toHaveLength(1);
    expect(tickets.body.data[0].items[0].notes).toBe('No onion');
    const ticketId = tickets.body.data[0]._id as string;
    const preparingEvent = socketEvent(socket, 'kitchen:event', (event) => event.event === 'ticket.updated' && event.status === 'preparing');
    expect((await request(app).patch(`/api/v1/kitchen/tickets/${ticketId}/status`).set(headers).send({ status: 'preparing' })).status).toBe(200);
    await preparingEvent;
    expect((await request(app).get(`/api/v1/orders/${order.body.data._id}`).set(headers)).body.data.kitchenStatus).toBe('preparing');
    expect((await request(app).patch(`/api/v1/kitchen/tickets/${ticketId}/status`).set(headers).send({ status: 'served' })).status).toBe(409);
    expect((await request(app).patch(`/api/v1/kitchen/tickets/${ticketId}/status`).set(headers).send({ status: 'ready' })).status).toBe(200);
    expect((await request(app).get(`/api/v1/orders/${order.body.data._id}`).set(headers)).body.data.kitchenStatus).toBe('ready');
    expect((await request(app).patch(`/api/v1/kitchen/tickets/${ticketId}/status`).set(headers).send({ status: 'served' })).status).toBe(200);
    expect((await request(app).get(`/api/v1/orders/${order.body.data._id}`).set(headers)).body.data.kitchenStatus).toBe('served');

    const paid = await request(app).post(`/api/v1/orders/${order.body.data._id}/checkout`).set(headers).send({ payments: [{ method: 'cash', amountPaise: order.body.data.totalPaise }] });
    expect(paid.status).toBe(201);
    expect((await request(app).get(`/api/v1/orders/${order.body.data._id}`).set(headers)).body.data.status).toBe('paid');
    const tableState = await request(app).get(`/api/v1/tables?branchId=${branchId}`).set(headers);
    expect(tableState.body.data[0].state).toBe('available');
    const activeReservations = await request(app).get(`/api/v1/reservations?branchId=${branchId}`).set(headers);
    expect(activeReservations.body.data).toHaveLength(0);
    const invoice = await request(app).get(`/api/v1/invoices/${paid.body.data._id}`).set(headers);
    expect(invoice.status).toBe(200);
    expect(invoice.body.data.invoiceNumber).toContain('INV-');
  });
});
