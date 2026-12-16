import { AppError } from '../../common/errors.js';
import { UserModel } from '../auth/user.model.js';
import type { AuthContext } from '../auth/auth.types.js';
import { PlanModel } from '../subscriptions/plan.model.js';
import { SubscriptionModel } from '../subscriptions/subscription.model.js';
import { BranchModel } from './branch.model.js';
import { branchScope } from './branch.repository.js';

export async function listBranches(auth: AuthContext) {
  return BranchModel.find({ ...branchScope(auth), status: 'active' }).sort({ name: 1 }).lean();
}

export async function getBranch(auth: AuthContext, branchId: string) {
  const branch = await BranchModel.findOne({ ...branchScope(auth), _id: branchId, status: 'active' }).lean();
  if (!branch) throw new AppError(404, 'BRANCH_NOT_FOUND', 'Branch not found.');
  return branch;
}

export async function createBranch(auth: AuthContext, input: Record<string, unknown>) {
  const subscription = await SubscriptionModel.findOne({ tenantId: auth.tenantId, status: { $in: ['active', 'trialing'] } }).select('planId');
  const plan = subscription ? await PlanModel.findOne({ _id: subscription.planId, active: true }).select('limits.branches') : null;
  if (!plan?.limits) throw new AppError(403, 'SUBSCRIPTION_UNAVAILABLE', 'An active plan is required to add a branch.');
  const branchCount = await BranchModel.countDocuments({ tenantId: auth.tenantId, status: 'active', deletedAt: null });
  if (branchCount >= plan.limits.branches) throw new AppError(403, 'PLAN_LIMIT_REACHED', `Your plan allows ${plan.limits.branches} active branch${plan.limits.branches === 1 ? '' : 'es'}. Choose a higher plan to add another.`);
  const branch = await BranchModel.create({ ...input, tenantId: auth.tenantId });
  if (!auth.allBranches) await UserModel.updateOne({ _id: auth.userId, 'memberships._id': auth.membershipId, 'memberships.tenantId': auth.tenantId }, { $addToSet: { 'memberships.$.branchIds': branch._id } });
  return branch;
}

export async function updateBranch(auth: AuthContext, branchId: string, input: Record<string, unknown>) {
  const branch = await BranchModel.findOneAndUpdate({ ...branchScope(auth), _id: branchId, status: 'active' }, { $set: input }, { new: true, runValidators: true });
  if (!branch) throw new AppError(404, 'BRANCH_NOT_FOUND', 'Branch not found.');
  return branch;
}

export async function archiveBranch(auth: AuthContext, branchId: string) {
  const activeCount = await BranchModel.countDocuments({ tenantId: auth.tenantId, status: 'active', deletedAt: null });
  if (activeCount <= 1) throw new AppError(409, 'LAST_BRANCH_REQUIRED', 'A restaurant must keep at least one active branch.');
  const branch = await BranchModel.findOneAndUpdate({ ...branchScope(auth), _id: branchId, status: 'active' }, { $set: { status: 'archived', deletedAt: new Date() } }, { new: true });
  if (!branch) throw new AppError(404, 'BRANCH_NOT_FOUND', 'Branch not found.');
  return { id: branch.id, status: branch.status };
}
