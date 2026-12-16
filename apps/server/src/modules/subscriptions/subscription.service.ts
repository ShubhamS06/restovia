import { AppError } from '../../common/errors.js';
import type { AuthContext } from '../auth/auth.types.js';
import { PlanModel } from './plan.model.js';
import { SubscriptionModel } from './subscription.model.js';

export async function listPlans() {
  return PlanModel.find({ active: true }).select('key name description monthlyPricePaise annualPricePaise limits features').sort({ monthlyPricePaise: 1 }).lean();
}

export async function currentSubscription(tenantId: string) {
  const subscription = await SubscriptionModel.findOne({ tenantId }).lean();
  if (!subscription) throw new AppError(404, 'SUBSCRIPTION_NOT_FOUND', 'No subscription was found for this workspace.');
  const [plan, pendingPlan] = await Promise.all([
    PlanModel.findById(subscription.planId).select('key name monthlyPricePaise annualPricePaise limits features').lean(),
    subscription.pendingPlanId ? PlanModel.findById(subscription.pendingPlanId).select('key name monthlyPricePaise annualPricePaise').lean() : null,
  ]);
  return { ...subscription, plan, pendingPlan };
}

export async function changePlan(auth: AuthContext, planKey: string) {
  const [subscription, nextPlan] = await Promise.all([
    SubscriptionModel.findOne({ tenantId: auth.tenantId }),
    PlanModel.findOne({ key: planKey, active: true }),
  ]);
  if (!subscription) throw new AppError(404, 'SUBSCRIPTION_NOT_FOUND', 'No subscription was found for this workspace.');
  if (!nextPlan) throw new AppError(404, 'PLAN_NOT_FOUND', 'Subscription plan not found.');
  if (subscription.planKey === nextPlan.key && !subscription.pendingPlanId) return { status: subscription.status, planKey: subscription.planKey, changed: false };
  if (nextPlan.monthlyPricePaise > 0) {
    subscription.pendingPlanId = nextPlan._id;
    subscription.pendingPlanKey = nextPlan.key;
    subscription.pendingPlanRequestedAt = new Date();
    await subscription.save();
    return { status: 'payment_required', planKey: subscription.planKey, pendingPlanKey: nextPlan.key, checkoutRequired: true, message: 'Plan is pending payment confirmation. No charge has been made.' };
  }
  const now = new Date();
  subscription.planId = nextPlan._id;
  subscription.planKey = nextPlan.key;
  subscription.pendingPlanId = null;
  subscription.pendingPlanKey = null;
  subscription.pendingPlanRequestedAt = null;
  subscription.status = 'active';
  subscription.history.push({ planKey: nextPlan.key, status: 'active', source: 'owner', changedAt: now });
  await subscription.save();
  return { status: subscription.status, planKey: subscription.planKey, changed: true };
}

export async function cancelAtPeriodEnd(tenantId: string) {
  const subscription = await SubscriptionModel.findOneAndUpdate({ tenantId, status: { $in: ['trialing', 'active', 'past_due'] } }, { $set: { cancelAtPeriodEnd: true } }, { new: true }).select('status planKey cancelAtPeriodEnd currentPeriodEndsAt');
  if (!subscription) throw new AppError(404, 'SUBSCRIPTION_NOT_FOUND', 'No active subscription was found.');
  return subscription;
}
