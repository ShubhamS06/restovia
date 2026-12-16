import { Schema, model } from 'mongoose';

const branchSchema = new Schema({
  tenantId: { type: Schema.Types.ObjectId, ref: 'Tenant', required: true, index: true },
  code: { type: String, required: true, trim: true, uppercase: true },
  name: { type: String, required: true, trim: true, maxlength: 100 },
  address: { type: String, default: '', maxlength: 500 },
  city: { type: String, default: '', maxlength: 100 },
  state: { type: String, default: '', maxlength: 100 },
  postalCode: { type: String, default: '', maxlength: 20 },
  phone: { type: String, default: '', maxlength: 30 },
  gstin: { type: String, default: '', uppercase: true, trim: true, match: /^$|^[0-9]{2}[A-Z0-9]{13}$/ },
  timeZone: { type: String, default: 'Asia/Kolkata' },
  status: { type: String, enum: ['active', 'archived'], default: 'active', index: true },
  deletedAt: { type: Date, default: null },
}, { timestamps: true, collection: 'branches' });

branchSchema.index({ tenantId: 1, code: 1 }, { unique: true });
branchSchema.index({ tenantId: 1, status: 1, createdAt: -1 });
export const BranchModel = model('Branch', branchSchema);
