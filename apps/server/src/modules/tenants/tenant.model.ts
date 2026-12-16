import { Schema, model } from 'mongoose';

const tenantSchema = new Schema({
  name: { type: String, required: true, trim: true, maxlength: 120 },
  slug: { type: String, required: true, lowercase: true, trim: true, unique: true, match: /^[a-z0-9]+(?:-[a-z0-9]+)*$/ },
  ownerId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  status: { type: String, enum: ['active', 'suspended', 'archived'], default: 'active', index: true },
  timeZone: { type: String, default: 'Asia/Kolkata' },
  currency: { type: String, default: 'INR', enum: ['INR'] },
}, { timestamps: true, collection: 'tenants' });

tenantSchema.index({ status: 1, createdAt: -1 });
export const TenantModel = model('Tenant', tenantSchema);
