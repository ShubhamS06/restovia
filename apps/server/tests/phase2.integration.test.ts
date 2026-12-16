import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { app } from '../src/app.js';
import { ensurePlatformCatalog } from '../src/modules/auth/auth.service.js';

let mongo: MongoMemoryServer | undefined;
let mongoUnavailable = '';
let connected = false;
const itMongo = (name: string, test: () => Promise<void>) => it(name, async (context) => {
  if (!connected) return context.skip(`MongoDB integration runtime unavailable: ${mongoUnavailable}`);
  await test();
});

async function signupAndVerify(email: string, tenantName: string, tenantSlug: string) {
  const signup = await request(app).post('/api/v1/auth/register').send({ name: 'Workspace Owner', email, password: 'Passphrase-Long-2026!', tenantName, tenantSlug });
  expect(signup.status).toBe(201);
  const verificationUrl = signup.body.data.developmentVerificationUrl as string;
  const token = new URL(verificationUrl).searchParams.get('token');
  expect(token).toBeTruthy();
  const verification = await request(app).post('/api/v1/auth/verify-email').send({ token });
  expect(verification.status).toBe(200);
  const login = await request(app).post('/api/v1/auth/login').send({ email, password: 'Passphrase-Long-2026!' });
  expect(login.status).toBe(200);
  return { accessToken: login.body.data.accessToken as string, cookie: (login.headers['set-cookie'] as string[])[0].split(';')[0], tenant: login.body.data.tenant as { id: string; slug: string } };
}

describe('Phase 2 identity, tenancy, and authorization', () => {
  beforeAll(async () => {
    try {
      if (process.env.TEST_MONGODB_URI) await mongoose.connect(process.env.TEST_MONGODB_URI);
      else { mongo = await MongoMemoryServer.create(); await mongoose.connect(mongo.getUri()); }
      connected = true;
      await ensurePlatformCatalog();
    } catch (error) {
      mongoUnavailable = error instanceof Error ? error.message : String(error);
      console.warn(`MongoDB integration tests skipped: ${mongoUnavailable}`);
    }
  });

  afterEach(async () => {
    if (!connected) return;
    await Promise.all(Object.values(mongoose.connection.collections).map((collection) => collection.deleteMany({})));
    await ensurePlatformCatalog();
  });

  afterAll(async () => {
    await mongoose.disconnect();
    await mongo?.stop();
  });

  itMongo('rotates refresh tokens and revokes sessions when a rotated token is reused', async () => {
    const owner = await signupAndVerify('rotate@example.test', 'Rotate Kitchen', 'rotate-kitchen');
    const rotated = await request(app).post('/api/v1/auth/refresh').set('Cookie', owner.cookie);
    expect(rotated.status).toBe(200);
    const replacementCookie = (rotated.headers['set-cookie'] as string[])[0].split(';')[0];
    expect(replacementCookie).not.toBe(owner.cookie);
    const replay = await request(app).post('/api/v1/auth/refresh').set('Cookie', owner.cookie);
    expect(replay.status).toBe(401);
    const accessAfterReplay = await request(app).get('/api/v1/auth/me').set('Authorization', `Bearer ${rotated.body.data.accessToken}`);
    expect(accessAfterReplay.status).toBe(401);
  });

  itMongo('keeps branch reads and writes inside the authenticated tenant', async () => {
    const ownerA = await signupAndVerify('a@example.test', 'Alpha Dining', 'alpha-dining');
    const ownerB = await signupAndVerify('b@example.test', 'Beta Dining', 'beta-dining');
    const foreignBranches = await request(app).get('/api/v1/branches').set('Authorization', `Bearer ${ownerB.accessToken}`);
    expect(foreignBranches.status).toBe(200);
    expect(foreignBranches.body.data.length).toBeGreaterThan(0);
    const foreignId = foreignBranches.body.data[0]._id as string;
    const read = await request(app).get(`/api/v1/branches/${foreignId}`).set('Authorization', `Bearer ${ownerA.accessToken}`);
    expect(read.status).toBe(404);
    const update = await request(app).patch(`/api/v1/branches/${foreignId}`).set('Authorization', `Bearer ${ownerA.accessToken}`).send({ name: 'Stolen branch' });
    expect(update.status).toBe(404);
    const tenantList = await request(app).get('/api/v1/tenants/mine').set('Authorization', `Bearer ${ownerA.accessToken}`);
    expect(tenantList.body.data.map((tenant: { slug: string }) => tenant.slug)).toEqual(['alpha-dining']);
  });

  itMongo('enforces role permissions and branch assignment for an invited member', async () => {
    const owner = await signupAndVerify('owner@example.test', 'Access Kitchen', 'access-kitchen');
    const branches = await request(app).get('/api/v1/branches').set('Authorization', `Bearer ${owner.accessToken}`);
    const mainBranchId = branches.body.data[0]._id as string;
    const permissions = await request(app).get('/api/v1/rbac/permissions').set('Authorization', `Bearer ${owner.accessToken}`);
    expect(permissions.body.data.some((permission: { key: string }) => permission.key === 'branch.read')).toBe(true);
    const role = await request(app).post('/api/v1/rbac/roles').set('Authorization', `Bearer ${owner.accessToken}`).send({ name: 'Floor Observer', permissions: ['branch.read'], allBranches: false });
    expect(role.status).toBe(201);
    const invite = await request(app).post('/api/v1/users/invitations').set('Authorization', `Bearer ${owner.accessToken}`).send({ email: 'observer@example.test', roleId: role.body.data._id, branchIds: [mainBranchId] });
    expect(invite.status).toBe(201);
    const inviteToken = new URL(invite.body.data.developmentInvitationUrl).searchParams.get('token');
    const acceptance = await request(app).post('/api/v1/users/invitations/accept').send({ token: inviteToken, name: 'Branch Observer', password: 'Observer-Passphrase-2026!' });
    expect(acceptance.status).toBe(201);
    const observerAccess = acceptance.body.data.accessToken as string;
    const branchList = await request(app).get('/api/v1/branches').set('Authorization', `Bearer ${observerAccess}`);
    expect(branchList.status).toBe(200);
    expect(branchList.body.data).toHaveLength(1);
    const denied = await request(app).post('/api/v1/branches').set('Authorization', `Bearer ${observerAccess}`).send({ code: 'EXTRA', name: 'Unauthorized Branch' });
    expect(denied.status).toBe(403);
  });

  itMongo('keeps paid plan changes pending until payment confirmation', async () => {
    const owner = await signupAndVerify('plan@example.test', 'Plan Kitchen', 'plan-kitchen');
    const change = await request(app).post('/api/v1/subscriptions/change-plan').set('Authorization', `Bearer ${owner.accessToken}`).send({ planKey: 'growth' });
    expect(change.status).toBe(202);
    expect(change.body.data.checkoutRequired).toBe(true);
    const current = await request(app).get('/api/v1/subscriptions/current').set('Authorization', `Bearer ${owner.accessToken}`);
    expect(current.body.data.planKey).toBe('solo-lite');
    expect(current.body.data.pendingPlanKey).toBe('growth');
  });
});
