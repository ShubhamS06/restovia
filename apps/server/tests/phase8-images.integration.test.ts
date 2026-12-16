import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { rm } from 'node:fs/promises';
import { resolve } from 'node:path';
import { app } from '../src/app.js';
import { ensurePlatformCatalog } from '../src/modules/auth/auth.service.js';

let mongo: MongoMemoryServer | undefined;
let connected = false;
let unavailable = '';
let uploadedPath = '';
const image = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/wZcAAAAASUVORK5CYII=', 'base64');

async function owner(email: string, tenantName: string, slug: string) {
  const registration = await request(app).post('/api/v1/auth/register').send({ name: 'Image test owner', email, password: 'PhaseEight-Long-2026!', tenantName, tenantSlug: slug });
  expect(registration.status).toBe(201);
  const token = new URL(registration.body.data.developmentVerificationUrl).searchParams.get('token');
  expect((await request(app).post('/api/v1/auth/verify-email').send({ token })).status).toBe(200);
  const login = await request(app).post('/api/v1/auth/login').send({ email, password: 'PhaseEight-Long-2026!' });
  expect(login.status).toBe(200);
  return { Authorization: `Bearer ${login.body.data.accessToken}` };
}

describe('Phase 8 product image API', () => {
  beforeAll(async () => {
    try {
      if (process.env.TEST_MONGODB_URI) await mongoose.connect(process.env.TEST_MONGODB_URI);
      else { mongo = await MongoMemoryServer.create(); await mongoose.connect(mongo.getUri()); }
      connected = true;
      await ensurePlatformCatalog();
    } catch (error) { unavailable = error instanceof Error ? error.message : String(error); console.warn(`Phase 8 image integration test skipped: ${unavailable}`); }
  });
  afterEach(async () => {
    if (uploadedPath) { await rm(uploadedPath, { force: true }); uploadedPath = ''; }
    if (!connected) return;
    await Promise.all(Object.values(mongoose.connection.collections).map((collection) => collection.deleteMany({})));
    await ensurePlatformCatalog();
  });
  afterAll(async () => { if (connected) await mongoose.connection.dropDatabase(); await mongoose.disconnect(); await mongo?.stop(); });

  it('uploads, replaces, serves and removes images within the owning tenant only', async (context) => {
    if (!connected) return context.skip(`MongoDB integration runtime unavailable: ${unavailable}`);
    const alpha = await owner('phase8-image-alpha@example.test', 'Image Kitchen Alpha', 'phase8-image-alpha');
    const beta = await owner('phase8-image-beta@example.test', 'Image Kitchen Beta', 'phase8-image-beta');
    const category = await request(app).post('/api/v1/categories').set(alpha).send({ name: 'Demo plates' });
    const product = await request(app).post('/api/v1/products').set(alpha).send({ categoryId: category.body.data._id, name: 'Paneer Tikka', sku: 'P8-IMAGE-1', pricePaise: 22000, gstRateBps: 500 });
    const url = `/api/v1/products/${product.body.data._id}/image`;
    const uploaded = await request(app).post(url).set(alpha).set('content-type', 'image/png').send(image);
    expect(uploaded.status, JSON.stringify(uploaded.body)).toBe(200);
    expect(uploaded.body.data.imageStorageProvider).toBe('local');
    expect(uploaded.body.data.imageUrl).toContain('/api/v1/catalog/images/');
    uploadedPath = resolve(process.cwd(), 'uploads', 'products', uploaded.body.data.imageStorageKey);
    const served = await request(app).get(uploaded.body.data.imageUrl);
    expect(served.status).toBe(200);
    expect(served.headers['content-type']).toContain('image/png');
    const firstImagePath = uploadedPath;
    const replaced = await request(app).post(url).set(alpha).set('content-type', 'image/png').send(image);
    expect(replaced.status).toBe(200);
    expect(replaced.body.data.imageStorageKey).not.toBe(uploaded.body.data.imageStorageKey);
    uploadedPath = resolve(process.cwd(), 'uploads', 'products', replaced.body.data.imageStorageKey);
    expect((await request(app).get(uploaded.body.data.imageUrl)).status).toBe(404);
    const forbidden = await request(app).post(url).set(beta).set('content-type', 'image/png').send(image);
    expect(forbidden.status).toBe(404);
    const invalid = await request(app).post(url).set(alpha).set('content-type', 'image/png').send(Buffer.from('not an image'));
    expect(invalid.status).toBe(415);
    const removed = await request(app).delete(url).set(alpha);
    expect(removed.status).toBe(200);
    expect(removed.body.data.imageUrl).toBe('');
    expect((await request(app).get(replaced.body.data.imageUrl)).status).toBe(404);
    await rm(firstImagePath, { force: true });
    uploadedPath = '';
  });
});
