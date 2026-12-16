import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import { app } from '../src/app.js';
import { ensurePlatformCatalog } from '../src/modules/auth/auth.service.js';

const adminToken = process.env.PLATFORM_ADMIN_TOKEN ?? 'phase7-test-platform-admin-token-0123456789';
let connected = false;
let unavailable = '';
describe('Phase 7 platform admin, themes and subscription enforcement', () => {
  beforeAll(async () => { try { if (!process.env.TEST_MONGODB_URI) throw new Error('Set TEST_MONGODB_URI to a dedicated test database.'); await mongoose.connect(process.env.TEST_MONGODB_URI); connected = true; await ensurePlatformCatalog(); } catch (error) { unavailable = error instanceof Error ? error.message : String(error); } });
  afterEach(async () => { if (connected) { await Promise.all(Object.values(mongoose.connection.collections).map((collection) => collection.deleteMany({}))); await ensurePlatformCatalog(); } });
  afterAll(async () => { if (connected) await mongoose.connection.dropDatabase(); await mongoose.disconnect(); });
  it('tenant-scopes saved themes, protects platform administration, and suspends a workspace', async (context) => {
    if (!connected) return context.skip(unavailable);
    const reg = await request(app).post('/api/v1/auth/register').send({ name: 'Phase Seven Owner', email: 'phase7@example.test', password: 'PhaseSeven-Long-2026!', tenantName: 'Phase Seven Kitchen', tenantSlug: 'phase-seven-kitchen' });
    expect(reg.status).toBe(201);
    const token = new URL(reg.body.data.developmentVerificationUrl).searchParams.get('token');
    await request(app).post('/api/v1/auth/verify-email').send({ token });
    const login = await request(app).post('/api/v1/auth/login').send({ email: 'phase7@example.test', password: 'PhaseSeven-Long-2026!' });
    const headers = { Authorization: `Bearer ${login.body.data.accessToken}` };
    expect((await request(app).get('/api/v1/settings/theme').set(headers)).body.data).toBeNull();
    const theme = { mode: 'dark', primary: '#123456', secondary: '#425d50', accent: '#e9a15f', destructive: '#c73f43', light: { background: '#f7f7f5', surface: '#ffffff', foreground: '#242522', muted: '#888a84', border: '#ededea', sidebarBackground: '#ffffff', sidebarForeground: '#242522' }, dark: { background: '#171916', surface: '#20231f', foreground: '#ecece8', muted: '#a0a39a', border: '#31342f', sidebarBackground: '#1c1e1b', sidebarForeground: '#ecece8' }, radius: 14, typography: 'modern', density: 'comfortable', buttonStyle: 'solid', sidebarStyle: 'solid' };
    expect((await request(app).put('/api/v1/settings/theme').set(headers).send(theme)).status).toBe(200);
    expect((await request(app).get('/api/v1/settings/theme').set(headers)).body.data.primary).toBe('#123456');
    expect((await request(app).get('/api/v1/platform-admin/tenants')).status).toBe(401);
    const list = await request(app).get('/api/v1/platform-admin/tenants').set('x-platform-admin-token', adminToken);
    expect(list.status).toBe(200);
    const tenantId = login.body.data.tenant.id;
    expect((await request(app).patch(`/api/v1/platform-admin/tenants/${tenantId}/status`).set('x-platform-admin-token', adminToken).send({ status: 'suspended' })).status).toBe(200);
    expect((await request(app).get('/api/v1/auth/me').set(headers)).status).toBe(403);
  });
});
