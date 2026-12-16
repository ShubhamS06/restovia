import { AppError } from '../../common/errors.js';
import { SessionModel } from '../auth/session.model.js';
import { UserModel } from '../auth/user.model.js';
import { signAccessToken } from '../auth/token.service.js';
import { TenantModel } from './tenant.model.js';

export async function listMine(userId: string) {
  const user = await UserModel.findOne({ _id: userId, status: 'active' }).select('memberships');
  if (!user) throw new AppError(401, 'ACCOUNT_UNAVAILABLE', 'This account is unavailable.');
  const tenantIds = user.memberships.filter((membership) => membership.status === 'active').map((membership) => membership.tenantId);
  return TenantModel.find({ _id: { $in: tenantIds }, status: 'active' }).select('name slug status timeZone currency createdAt').sort({ name: 1 }).lean();
}

export async function getCurrent(tenantId: string) {
  const tenant = await TenantModel.findOne({ _id: tenantId, status: 'active' }).select('name slug status timeZone currency createdAt updatedAt').lean();
  if (!tenant) throw new AppError(404, 'TENANT_NOT_FOUND', 'Restaurant workspace not found.');
  return tenant;
}

export async function updateCurrent(tenantId: string, updates: { name?: string; timeZone?: string }) {
  const tenant = await TenantModel.findOneAndUpdate({ _id: tenantId, status: 'active' }, { $set: updates }, { new: true, runValidators: true }).select('name slug status timeZone currency updatedAt');
  if (!tenant) throw new AppError(404, 'TENANT_NOT_FOUND', 'Restaurant workspace not found.');
  return tenant;
}

export async function switchWorkspace(userId: string, sessionId: string, tenantId: string) {
  const [user, tenant, session] = await Promise.all([
    UserModel.findOne({ _id: userId, status: 'active', emailVerifiedAt: { $ne: null }, memberships: { $elemMatch: { tenantId, status: 'active' } } }),
    TenantModel.findOne({ _id: tenantId, status: 'active' }),
    SessionModel.findOne({ _id: sessionId, userId, revokedAt: null, expiresAt: { $gt: new Date() } }),
  ]);
  if (!user || !tenant || !session) throw new AppError(403, 'TENANT_ACCESS_DENIED', 'You do not have access to this workspace.');
  session.tenantId = tenant._id;
  await session.save();
  return { accessToken: await signAccessToken(userId, sessionId, tenant.id), tenant: { id: tenant.id, name: tenant.name, slug: tenant.slug } };
}
