import bcrypt from 'bcryptjs';
import { AppError } from '../../common/errors.js';
import { deliverSecurityLink } from '../../common/mailer.js';
import { env } from '../../config/env.js';
import type { AuthContext, RequestMetadata } from '../auth/auth.types.js';
import { issueSession } from '../auth/auth.service.js';
import { hashToken, newOpaqueToken } from '../auth/token.service.js';
import { UserModel } from '../auth/user.model.js';
import { BranchModel } from '../branches/branch.model.js';
import { PlanModel } from '../subscriptions/plan.model.js';
import { SubscriptionModel } from '../subscriptions/subscription.model.js';
import { RoleModel } from '../rbac/role.model.js';
import { TenantModel } from '../tenants/tenant.model.js';
import { InvitationModel } from './invitation.model.js';

export async function listMembers(auth: AuthContext) {
  const users = await UserModel.find({ status: 'active', memberships: { $elemMatch: { tenantId: auth.tenantId, status: 'active' } } }).select('name email emailVerifiedAt memberships').sort({ name: 1 }).lean();
  const memberRows = users.map((user) => ({ user, membership: user.memberships.find((membership) => membership.tenantId.toString() === auth.tenantId && membership.status === 'active') })).filter((row) => row.membership);
  const roleIds = memberRows.map(({ membership }) => membership!.roleId);
  const roleDocs = await RoleModel.find({ _id: { $in: roleIds }, tenantId: auth.tenantId }).select('name key').lean();
  return memberRows.map(({ user, membership }) => ({ id: user._id.toString(), name: user.name, email: user.email, emailVerified: Boolean(user.emailVerifiedAt), role: roleDocs.find((role) => role._id.toString() === membership!.roleId.toString())?.name ?? 'Unavailable', branchIds: membership!.branchIds.map(String) }));
}

export async function createInvitation(auth: AuthContext, input: { email: string; roleId: string; branchIds: string[] }) {
  const [role, existingUser, subscription] = await Promise.all([
    RoleModel.findOne({ _id: input.roleId, tenantId: auth.tenantId }),
    UserModel.findOne({ email: input.email, status: 'active' }).select('memberships'),
    SubscriptionModel.findOne({ tenantId: auth.tenantId, status: { $in: ['active', 'trialing'] } }).select('planId'),
  ]);
  if (!role) throw new AppError(404, 'ROLE_NOT_FOUND', 'Role not found in this workspace.');
  if (role.permissions.some((permission) => permission !== '*' && !auth.permissions.includes('*') && !auth.permissions.includes(permission))) throw new AppError(403, 'PERMISSION_ESCALATION', 'You cannot assign permissions you do not hold.');
  if (role.allBranches && !auth.allBranches) throw new AppError(403, 'BRANCH_SCOPE_ESCALATION', 'You cannot assign an all-branches role.');
  if (existingUser?.memberships.some((membership) => membership.tenantId.toString() === auth.tenantId && membership.status === 'active')) throw new AppError(409, 'USER_ALREADY_MEMBER', 'This person already belongs to the workspace.');
  const plan = subscription ? await PlanModel.findById(subscription.planId).select('limits.staff') : null;
  if (!plan?.limits) throw new AppError(403, 'SUBSCRIPTION_UNAVAILABLE', 'An active subscription is required to invite team members.');
  const activeMembers = await UserModel.countDocuments({ status: 'active', memberships: { $elemMatch: { tenantId: auth.tenantId, status: 'active' } } });
  const pendingInvites = await InvitationModel.countDocuments({ tenantId: auth.tenantId, acceptedAt: null, expiresAt: { $gt: new Date() } });
  if (activeMembers + pendingInvites >= plan.limits.staff) throw new AppError(403, 'PLAN_LIMIT_REACHED', `Your plan allows ${plan.limits.staff} team members.`);
  let branchIds = [...new Set(input.branchIds)];
  if (!role.allBranches) {
    if (!branchIds.length) throw new AppError(400, 'BRANCH_ASSIGNMENT_REQUIRED', 'Assign at least one authorized branch to this role.');
    if (!auth.allBranches && branchIds.some((branchId) => !auth.branchIds.includes(branchId))) throw new AppError(403, 'BRANCH_SCOPE_ESCALATION', 'You cannot assign a branch outside your own access.');
    const branchCount = await BranchModel.countDocuments({ _id: { $in: branchIds }, tenantId: auth.tenantId, status: 'active', deletedAt: null });
    if (branchCount !== new Set(branchIds).size) throw new AppError(400, 'INVALID_BRANCH_ASSIGNMENT', 'One or more branches are unavailable.');
  } else branchIds = [];
  await InvitationModel.deleteMany({ tenantId: auth.tenantId, email: input.email, acceptedAt: null, expiresAt: { $lte: new Date() } });
  const existingInvitation = await InvitationModel.findOne({ tenantId: auth.tenantId, email: input.email, acceptedAt: null, expiresAt: { $gt: new Date() } });
  if (existingInvitation) throw new AppError(409, 'INVITATION_EXISTS', 'An invitation is already pending for this email.');
  const rawToken = newOpaqueToken();
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  const invitation = await InvitationModel.create({ tenantId: auth.tenantId, email: input.email, roleId: role._id, branchIds, tokenHash: hashToken(rawToken), expiresAt, invitedBy: auth.userId });
  const tenant = await TenantModel.findById(auth.tenantId).select('name slug');
  const link = `${env.FRONTEND_URL}/accept-invitation?token=${encodeURIComponent(rawToken)}`;
  try {
    const developmentInvitationUrl = await deliverSecurityLink(input.email, `Join ${tenant?.name ?? 'Restovia'}`, link);
    return { id: invitation.id, email: invitation.email, role: role.name, expiresAt, ...(developmentInvitationUrl ? { developmentInvitationUrl } : {}) };
  } catch (error) {
    await invitation.deleteOne();
    throw error;
  }
}

export async function previewInvitation(token: string) {
  const invitation = await InvitationModel.findOne({ tokenHash: hashToken(token), acceptedAt: null, expiresAt: { $gt: new Date() } });
  if (!invitation) throw new AppError(404, 'INVITATION_NOT_FOUND', 'This invitation is invalid or expired.');
  const [tenant, role] = await Promise.all([TenantModel.findOne({ _id: invitation.tenantId, status: 'active' }).select('name slug'), RoleModel.findOne({ _id: invitation.roleId, tenantId: invitation.tenantId }).select('name')]);
  if (!tenant || !role) throw new AppError(404, 'INVITATION_NOT_FOUND', 'This invitation is no longer available.');
  return { email: invitation.email, tenant: { name: tenant.name, slug: tenant.slug }, role: role.name, expiresAt: invitation.expiresAt };
}

export async function acceptInvitation(token: string, name: string, password: string, metadata: RequestMetadata) {
  const invitation = await InvitationModel.findOne({ tokenHash: hashToken(token), acceptedAt: null, expiresAt: { $gt: new Date() } });
  if (!invitation) throw new AppError(404, 'INVITATION_NOT_FOUND', 'This invitation is invalid or expired.');
  const role = await RoleModel.findOne({ _id: invitation.roleId, tenantId: invitation.tenantId });
  const tenant = await TenantModel.findOne({ _id: invitation.tenantId, status: 'active' });
  if (!role || !tenant) throw new AppError(404, 'INVITATION_NOT_FOUND', 'This invitation is no longer available.');
  let user = await UserModel.findOne({ email: invitation.email }).select('+passwordHash');
  if (user) {
    if (user.status !== 'active' || !(await bcrypt.compare(password, user.passwordHash))) throw new AppError(409, 'ACCOUNT_EXISTS', 'This email already has an account. Sign in to join the workspace.');
    if (user.memberships.some((membership) => membership.tenantId.toString() === tenant.id && membership.status === 'active')) throw new AppError(409, 'USER_ALREADY_MEMBER', 'This account already belongs to the workspace.');
  }
  const consumed = await InvitationModel.findOneAndUpdate({ _id: invitation._id, acceptedAt: null, expiresAt: { $gt: new Date() } }, { $set: { acceptedAt: new Date() } }, { new: true });
  if (!consumed) throw new AppError(409, 'INVITATION_ALREADY_USED', 'This invitation has already been accepted.');
  if (!user) user = await UserModel.create({ name, email: invitation.email, passwordHash: await bcrypt.hash(password, 12), emailVerifiedAt: new Date() });
  user.memberships.push({ tenantId: tenant._id, roleId: role._id, branchIds: invitation.branchIds, status: 'active' });
  if (!user.emailVerifiedAt) user.emailVerifiedAt = new Date();
  await user.save();
  const tokens = await issueSession(user.id, tenant.id, metadata);
  return { ...tokens, user: { id: user.id, name: user.name, email: user.email, emailVerifiedAt: user.emailVerifiedAt }, tenant: { id: tenant.id, name: tenant.name, slug: tenant.slug } };
}
