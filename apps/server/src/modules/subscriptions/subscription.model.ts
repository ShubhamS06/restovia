import { Schema, model } from 'mongoose';

const changeSchema = new Schema({
  planKey: { type: String, required: true },
  status: { type: String, required: true },
  changedAt: { type: Date, default: Date.now },
  source: { type: String, enum: ['trial', 'owner', 'system'], required: true },
}, { _id: false });

const subscriptionSchema = new Schema({
  tenantId: { type: Schema.Types.ObjectId, ref: 'Tenant', required: true, unique: true },
  planId: { type: Schema.Types.ObjectId, ref: 'SubscriptionPlan', required: true },
  planKey: { type: String, required: true, index: true },
  pendingPlanId: { type: Schema.Types.ObjectId, ref: 'SubscriptionPlan', default: null },
  pendingPlanKey: { type: String, default: null },
  pendingPlanRequestedAt: { type: Date, default: null },
  status: { type: String, enum: ['trialing', 'active', 'past_due', 'canceled', 'expired'], required: true, index: true },
  trialEndsAt: { type: Date, default: null },
  currentPeriodStartsAt: { type: Date, required: true },
  currentPeriodEndsAt: { type: Date, required: true },
  cancelAtPeriodEnd: { type: Boolean, default: false },
  history: { type: [changeSchema], default: [] },
}, { timestamps: true, collection: 'subscriptions' });

subscriptionSchema.index({ tenantId: 1, status: 1 });
export const SubscriptionModel = model('Subscription', subscriptionSchema);
