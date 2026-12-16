import { Schema, model } from 'mongoose';

const roleSchema = new Schema({
  tenantId: { type: Schema.Types.ObjectId, ref: 'Tenant', required: true, index: true },
  key: { type: String, required: true, lowercase: true },
  name: { type: String, required: true, trim: true, maxlength: 60 },
  description: { type: String, default: '', maxlength: 240 },
  permissions: { type: [String], required: true, default: [] },
  allBranches: { type: Boolean, default: false },
  isSystem: { type: Boolean, default: false },
}, { timestamps: true, collection: 'roles' });

roleSchema.index({ tenantId: 1, key: 1 }, { unique: true });
roleSchema.index({ tenantId: 1, name: 1 }, { unique: true });
export const RoleModel = model('Role', roleSchema);
