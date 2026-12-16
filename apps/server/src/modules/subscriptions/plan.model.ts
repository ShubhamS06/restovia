import { Schema, model } from 'mongoose';

const planSchema = new Schema({
  key: { type: String, required: true, unique: true, lowercase: true },
  name: { type: String, required: true },
  description: { type: String, default: '' },
  monthlyPricePaise: { type: Number, required: true, min: 0 },
  annualPricePaise: { type: Number, required: true, min: 0 },
  limits: {
    branches: { type: Number, required: true, min: 1 },
    staff: { type: Number, required: true, min: 1 },
    tables: { type: Number, required: true, min: 1 },
  },
  features: { type: [String], default: [] },
  active: { type: Boolean, default: true, index: true },
}, { timestamps: true, collection: 'subscription_plans' });

export const PlanModel = model('SubscriptionPlan', planSchema);
