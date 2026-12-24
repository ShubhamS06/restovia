import bcrypt from 'bcryptjs';
import { AppError } from '../../common/errors.js';
import { deliverSecurityLink } from '../../common/mailer.js';
import { env } from '../../config/env.js';
import { BranchModel } from '../branches/branch.model.js';
import { PermissionModel, permissionCatalog, permissionKeys } from '../rbac/permission.model.js';
import { RoleModel } from '../rbac/role.model.js';
import { PlanModel } from '../subscriptions/plan.model.js';
import { planCatalog } from '../subscriptions/catalog.js';
import { SubscriptionModel } from '../subscriptions/subscription.model.js';
import { TenantModel } from '../tenants/tenant.model.js';
import { SessionModel } from './session.model.js';
import { UserModel } from './user.model.js';
import { hashToken, newOpaqueToken, signAccessToken } from './token.service.js';
import type { RequestMetadata } from './auth.types.js';
import type { LoginInput, RegisterInput } from './auth.validation.js';

const genericAuthError = () => new AppError(401, 'INVALID_CREDENTIALS', 'Email or password is incorrect.');
const safeUser = (user: { id: string; name: string; email: string; emailVerifiedAt?: Date | null; profileImageUrl?: string }) => ({ id: user.id, name: user.name, email: user.email, emailVerifiedAt: user.emailVerifiedAt ?? null, profileImageUrl: user.profileImageUrl ?? '' });

export async function ensurePlatformCatalog() {
  const managerPhase5Permissions = ['inventory.read', 'inventory.manage', 'customer.read', 'customer.manage', 'staff.read', 'staff.manage', 'attendance.manage', 'expense.read', 'expense.manage', 'report.read', 'integration.manage'];
  await Promise.all([
    ...permissionCatalog.map(([key, resource, action, description]) => PermissionModel.updateOne({ key }, { $setOnInsert: { key, resource, action, description } }, { upsert: true })),
    ...planCatalog.map((plan) => PlanModel.updateOne({ key: plan.key }, { $set: plan }, { upsert: true })),
    RoleModel.updateMany({ key: 'manager', isSystem: true }, { $addToSet: { permissions: { $each: managerPhase5Permissions } } }),
  ]);
}

export async function issueSession(userId: string, tenantId: string, metadata: RequestMetadata) {
  const refreshToken = newOpaqueToken();
  const expiresAt = new Date(Date.now() + env.REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000);
  const session = await SessionModel.create({ userId, tenantId, refreshTokenHash: hashToken(refreshToken), expiresAt, ...metadata });
  const accessToken = await signAccessToken(userId, session.id, tenantId);
  return { accessToken, refreshToken, refreshExpiresAt: expiresAt };
}

function slugify(value: string) {
  return value.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);
}

export async function register(input: RegisterInput) {
  await ensurePlatformCatalog();
  if (await UserModel.exists({ email: input.email })) throw new AppError(409, 'EMAIL_IN_USE', 'An account with this email already exists.');
  const tenantSlug = input.tenantSlug ?? slugify(input.tenantName);
  if (!tenantSlug) throw new AppError(400, 'INVALID_TENANT_SLUG', 'Enter a restaurant name that can form a valid workspace URL.');
  if (await TenantModel.exists({ slug: tenantSlug })) throw new AppError(409, 'TENANT_SLUG_IN_USE', 'That workspace URL is already in use.');

  const user = await UserModel.create({ name: input.name, email: input.email, passwordHash: await bcrypt.hash(input.password, 12) });
  let tenantId: string | undefined;
  try {
    const tenant = await TenantModel.create({ name: input.tenantName, slug: tenantSlug, ownerId: user.id });
    tenantId = tenant.id;
    const ownerRole = await RoleModel.create({ tenantId, key: 'owner', name: 'Owner', description: 'Full access to this restaurant workspace.', permissions: ['*'], allBranches: true, isSystem: true });
    await RoleModel.create({ tenantId, key: 'manager', name: 'Manager', description: 'Operational access across assigned branches.', permissions: ['tenant.read', 'branch.read', 'branch.update', 'role.read', 'subscription.read', 'user.read', 'catalog.read', 'table.read', 'table.reserve', 'table.seat', 'order.read', 'order.create', 'order.manage', 'integration.manage', 'kitchen.read', 'kitchen.manage', 'inventory.read', 'inventory.manage', 'customer.read', 'customer.manage', 'staff.read', 'staff.manage', 'attendance.manage', 'expense.read', 'expense.manage', 'report.read'], allBranches: false, isSystem: true });
    const branch = await BranchModel.create({ tenantId, code: 'MAIN', name: 'Main branch' });
    user.memberships.push({ tenantId, roleId: ownerRole.id, branchIds: [branch.id], status: 'active' });
    let rawVerificationToken: string | undefined;
    if (env.SKIP_REGISTRATION_EMAIL_VERIFICATION) {
      // Temporary onboarding bypass requested while the transactional email provider is being configured.
      user.emailVerifiedAt = new Date();
      user.verificationTokenHash = undefined;
      user.verificationExpiresAt = undefined;
    } else {
      rawVerificationToken = newOpaqueToken();
      user.verificationTokenHash = hashToken(rawVerificationToken);
      user.verificationExpiresAt = new Date(Date.now() + env.EMAIL_TOKEN_TTL_HOURS * 60 * 60 * 1000);
    }
    await user.save();
    const plan = await PlanModel.findOne({ key: 'solo-lite', active: true });
    if (!plan) throw new AppError(500, 'PLAN_CATALOG_MISSING', 'The subscription plan catalog is unavailable.');
    const now = new Date();
    const trialEndsAt = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000);
    await SubscriptionModel.create({ tenantId, planId: plan.id, planKey: plan.key, status: 'trialing', trialEndsAt, currentPeriodStartsAt: now, currentPeriodEndsAt: trialEndsAt, history: [{ planKey: plan.key, status: 'trialing', source: 'trial' }] });
    const developmentUrl = rawVerificationToken ? await deliverSecurityLink(input.email, 'Verify your Restovia account', `${env.FRONTEND_URL}/verify-email?token=${encodeURIComponent(rawVerificationToken)}`) : undefined;
    return { user: safeUser(user), tenant: { id: tenant.id, name: tenant.name, slug: tenant.slug }, verificationRequired: !env.SKIP_REGISTRATION_EMAIL_VERIFICATION, ...(developmentUrl ? { developmentVerificationUrl: developmentUrl } : {}) };
  } catch (error) {
    if (tenantId) await Promise.all([TenantModel.deleteOne({ _id: tenantId }), RoleModel.deleteMany({ tenantId }), BranchModel.deleteMany({ tenantId }), SubscriptionModel.deleteOne({ tenantId })]);
    await UserModel.deleteOne({ _id: user.id });
    throw error;
  }
}

export async function verifyEmail(token: string) {
  const user = await UserModel.findOne({ verificationTokenHash: hashToken(token), verificationExpiresAt: { $gt: new Date() }, emailVerifiedAt: null }).select('+verificationTokenHash +verificationExpiresAt');
  if (!user) throw new AppError(400, 'INVALID_VERIFICATION_TOKEN', 'This verification link is invalid or expired.');
  user.emailVerifiedAt = new Date();
  user.verificationTokenHash = undefined;
  user.verificationExpiresAt = undefined;
  await user.save();
  return safeUser(user);
}

export async function resendVerification(email: string) {
  const user = await UserModel.findOne({ email, status: 'active', emailVerifiedAt: null }).select('+verificationTokenHash +verificationExpiresAt');
  if (!user) return {};
  const token = newOpaqueToken();
  user.verificationTokenHash = hashToken(token);
  user.verificationExpiresAt = new Date(Date.now() + env.EMAIL_TOKEN_TTL_HOURS * 60 * 60 * 1000);
  await user.save();
  const link = `${env.FRONTEND_URL}/verify-email?token=${encodeURIComponent(token)}`;
  const developmentUrl = await deliverSecurityLink(email, 'Verify your Restovia account', link);
  return developmentUrl ? { developmentVerificationUrl: developmentUrl } : {};
}

export async function login(input: LoginInput, metadata: RequestMetadata) {
  const user = await UserModel.findOne({ email: input.email, status: 'active' }).select('+passwordHash');
  if (!user || !(await bcrypt.compare(input.password, user.passwordHash))) throw genericAuthError();
  if (!user.emailVerifiedAt) throw new AppError(403, 'EMAIL_NOT_VERIFIED', 'Verify your email before signing in.');
  const candidates = user.memberships.filter((membership) => membership.status === 'active');
  let selected: (typeof candidates)[number] | undefined = candidates[0];
  if (input.tenantSlug) {
    const tenant = await TenantModel.findOne({ slug: input.tenantSlug, status: 'active' }).select('_id');
    selected = candidates.find((membership) => tenant && membership.tenantId.toString() === tenant.id);
  }
  if (!selected) throw genericAuthError();
  const tenant = await TenantModel.findOne({ _id: selected.tenantId, status: 'active' });
  if (!tenant) throw new AppError(403, 'TENANT_UNAVAILABLE', 'This restaurant workspace is unavailable.');
  const tokens = await issueSession(user.id, tenant.id, metadata);
  return { ...tokens, user: safeUser(user), tenant: { id: tenant.id, name: tenant.name, slug: tenant.slug } };
}

export async function rotateRefreshToken(rawRefreshToken: string, metadata: RequestMetadata) {
  const oldSession = await SessionModel.findOne({ refreshTokenHash: hashToken(rawRefreshToken) }).select('+refreshTokenHash');
  if (!oldSession) throw new AppError(401, 'INVALID_SESSION', 'Your session has expired. Sign in again.');
  if (oldSession.revokedAt || oldSession.expiresAt <= new Date()) {
    if (oldSession.revokedAt) await SessionModel.updateMany({ userId: oldSession.userId, revokedAt: null }, { $set: { revokedAt: new Date() } });
    throw new AppError(401, 'INVALID_SESSION', 'Your session has expired. Sign in again.');
  }
  const revokedAt = new Date();
  const consumed = await SessionModel.findOneAndUpdate({ _id: oldSession.id, revokedAt: null, expiresAt: { $gt: revokedAt } }, { $set: { revokedAt } }, { new: false });
  if (!consumed) throw new AppError(401, 'INVALID_SESSION', 'Your session has already been rotated.');
  const user = await UserModel.findOne({ _id: oldSession.userId, status: 'active', emailVerifiedAt: { $ne: null }, 'memberships.tenantId': oldSession.tenantId, 'memberships.status': 'active' });
  const tenant = await TenantModel.findOne({ _id: oldSession.tenantId, status: 'active' });
  if (!user || !tenant) throw new AppError(401, 'INVALID_SESSION', 'Your session is no longer available.');
  const tokens = await issueSession(user.id, tenant.id, metadata);
  const replacement = await SessionModel.findOne({ refreshTokenHash: hashToken(tokens.refreshToken) }).select('_id');
  oldSession.revokedAt = revokedAt;
  oldSession.replacedBySessionId = replacement?._id ?? null;
  await oldSession.save();
  return { ...tokens, user: safeUser(user), tenant: { id: tenant.id, name: tenant.name, slug: tenant.slug } };
}

export async function requestPasswordReset(email: string) {
  const user = await UserModel.findOne({ email, status: 'active' }).select('+passwordResetTokenHash +passwordResetExpiresAt');
  if (!user) return {};
  const token = newOpaqueToken();
  user.passwordResetTokenHash = hashToken(token);
  user.passwordResetExpiresAt = new Date(Date.now() + 60 * 60 * 1000);
  await user.save();
  const link = `${env.FRONTEND_URL}/reset-password?token=${encodeURIComponent(token)}`;
  const developmentUrl = await deliverSecurityLink(email, 'Reset your Restovia password', link);
  return developmentUrl ? { developmentResetUrl: developmentUrl } : {};
}

export async function resetPassword(token: string, password: string) {
  const user = await UserModel.findOne({ passwordResetTokenHash: hashToken(token), passwordResetExpiresAt: { $gt: new Date() }, status: 'active' }).select('+passwordResetTokenHash +passwordResetExpiresAt');
  if (!user) throw new AppError(400, 'INVALID_RESET_TOKEN', 'This password reset link is invalid or expired.');
  user.passwordHash = await bcrypt.hash(password, 12);
  user.passwordResetTokenHash = undefined;
  user.passwordResetExpiresAt = undefined;
  await user.save();
  await SessionModel.updateMany({ userId: user.id, revokedAt: null }, { $set: { revokedAt: new Date() } });
}

export async function revokeSession(sessionId: string, userId: string) {
  await SessionModel.updateOne({ _id: sessionId, userId, revokedAt: null }, { $set: { revokedAt: new Date() } });
}

export async function revokeRefreshToken(rawRefreshToken?: string) {
  if (!rawRefreshToken) return;
  await SessionModel.updateOne({ refreshTokenHash: hashToken(rawRefreshToken), revokedAt: null }, { $set: { revokedAt: new Date() } });
}

export async function revokeAllSessions(userId: string) {
  await SessionModel.updateMany({ userId, revokedAt: null }, { $set: { revokedAt: new Date() } });
}

export async function listSessions(userId: string) {
  return SessionModel.find({ userId, revokedAt: null, expiresAt: { $gt: new Date() } }).select('tenantId createdAt expiresAt userAgent ipAddress').sort({ createdAt: -1 }).lean();
}

export async function currentProfile(userId: string, tenantId: string) {
  const user = await UserModel.findOne({ _id: userId, status: 'active' });
  if (!user) throw new AppError(401, 'ACCOUNT_UNAVAILABLE', 'This account is unavailable.');
  const memberships = user.memberships.filter((membership) => membership.status === 'active');
  const tenants = await TenantModel.find({ _id: { $in: memberships.map((membership) => membership.tenantId) }, status: 'active' }).select('name slug status').lean();
  const currentMembership = memberships.find((membership) => membership.tenantId.toString() === tenantId);
  const currentTenant = tenants.find((tenant) => tenant._id.toString() === tenantId);
  if (!currentMembership || !currentTenant) throw new AppError(403, 'TENANT_ACCESS_DENIED', 'You do not have access to this workspace.');
  const role = await RoleModel.findOne({ _id: currentMembership.roleId, tenantId }).select('name key permissions allBranches').lean();
  return { ...safeUser(user), currentTenant: { id: currentTenant._id.toString(), name: currentTenant.name, slug: currentTenant.slug }, memberships: memberships.map((membership) => { const tenant = tenants.find((item) => item._id.toString() === membership.tenantId.toString()); return { tenantId: membership.tenantId.toString(), tenant: tenant ? { id: tenant._id.toString(), name: tenant.name, slug: tenant.slug } : null, role: membership.tenantId.toString() === tenantId ? role?.name : undefined }; }), permissions: role?.permissions ?? [], branchIds: currentMembership.branchIds.map(String), allBranches: role?.allBranches ?? false };
}

export async function switchTenant(userId: string, sessionId: string, tenantId: string) {
  const membership = await UserModel.findOne({ _id: userId, status: 'active', memberships: { $elemMatch: { tenantId, status: 'active' } } });
  const tenant = await TenantModel.findOne({ _id: tenantId, status: 'active' });
  if (!membership || !tenant) throw new AppError(403, 'TENANT_ACCESS_DENIED', 'You do not have access to this workspace.');
  await SessionModel.updateOne({ _id: sessionId, userId, revokedAt: null }, { $set: { tenantId } });
  return { accessToken: await signAccessToken(userId, sessionId, tenant.id), tenant: { id: tenant.id, name: tenant.name, slug: tenant.slug } };
}

export async function updateTenant(tenantId: string, updates: { name?: string; timeZone?: string }) {
  const tenant = await TenantModel.findOneAndUpdate({ _id: tenantId, status: 'active' }, { $set: updates }, { new: true, runValidators: true }).select('name slug status timeZone currency');
  if (!tenant) throw new AppError(404, 'TENANT_NOT_FOUND', 'Restaurant workspace not found.');
  return tenant;
}

export function knownPermission(permission: string) {
  return permission === '*' || new Set<string>(permissionKeys).has(permission);
}
