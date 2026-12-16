import type { RequestHandler } from 'express';
import { jwtVerify } from 'jose';
import { AppError } from '../common/errors.js';
import { asyncHandler } from './async-handler.js';
import { accessKey } from '../modules/auth/token.service.js';
import { UserModel } from '../modules/auth/user.model.js';
import { SessionModel } from '../modules/auth/session.model.js';
import { TenantModel } from '../modules/tenants/tenant.model.js';
import { RoleModel } from '../modules/rbac/role.model.js';

export const authenticate: RequestHandler = asyncHandler(async (request, _response, next) => {
  const authorization = request.get('authorization');
  if (!authorization?.startsWith('Bearer ')) throw new AppError(401, 'AUTHENTICATION_REQUIRED', 'Sign in to continue.');
  const token = authorization.slice(7);
  let payload;
  try {
    ({ payload } = await jwtVerify(token, accessKey, { issuer: 'restovia-api', audience: 'restovia-web' }));
  } catch {
    throw new AppError(401, 'INVALID_ACCESS_TOKEN', 'Your session has expired. Sign in again.');
  }
  const userId = payload.sub;
  const sessionId = payload.sid;
  const tenantId = payload.tid;
  if (typeof userId !== 'string' || typeof sessionId !== 'string' || typeof tenantId !== 'string') throw new AppError(401, 'INVALID_ACCESS_TOKEN', 'Your session is invalid.');

  const session = await SessionModel.findOne({ _id: sessionId, userId, tenantId, revokedAt: null, expiresAt: { $gt: new Date() } }).select('_id');
  if (!session) throw new AppError(401, 'SESSION_REVOKED', 'Your session has expired. Sign in again.');
  const user = await UserModel.findOne({ _id: userId, status: 'active', emailVerifiedAt: { $ne: null } }).select('memberships');
  if (!user) throw new AppError(401, 'ACCOUNT_UNAVAILABLE', 'This account is unavailable.');
  const membership = user.memberships.find((item) => item.tenantId.toString() === tenantId && item.status === 'active');
  if (!membership) throw new AppError(403, 'TENANT_ACCESS_DENIED', 'You do not have access to this workspace.');
  const [tenant, role] = await Promise.all([
    TenantModel.findOne({ _id: tenantId, status: 'active' }).select('_id'),
    RoleModel.findOne({ _id: membership.roleId, tenantId }).select('permissions allBranches'),
  ]);
  if (!tenant) throw new AppError(403, 'TENANT_UNAVAILABLE', 'This restaurant workspace is unavailable.');
  if (!role) throw new AppError(403, 'ROLE_UNAVAILABLE', 'Your workspace role is unavailable.');
  request.auth = { userId, sessionId, tenantId, membershipId: membership._id.toString(), roleId: membership.roleId.toString(), branchIds: membership.branchIds.map(String), allBranches: role.allBranches, permissions: role.permissions };
  next();
});

export function requirePermission(permission: string): RequestHandler {
  return (request, _response, next) => {
    if (!request.auth) return next(new AppError(401, 'AUTHENTICATION_REQUIRED', 'Sign in to continue.'));
    if (!request.auth.permissions.includes('*') && !request.auth.permissions.includes(permission)) return next(new AppError(403, 'PERMISSION_DENIED', 'You do not have permission to perform this action.'));
    next();
  };
}
