import { Schema, model } from 'mongoose';

const membershipSchema = new Schema({
  tenantId: { type: Schema.Types.ObjectId, ref: 'Tenant', required: true },
  roleId: { type: Schema.Types.ObjectId, ref: 'Role', required: true },
  branchIds: { type: [Schema.Types.ObjectId], ref: 'Branch', default: [] },
  status: { type: String, enum: ['active', 'suspended'], default: 'active' },
}, { _id: true });

const userSchema = new Schema({
  name: { type: String, required: true, trim: true, maxlength: 100 },
  profileImageUrl: { type: String, default: '', maxlength: 1000 },
  profileImageStorageProvider: { type: String, enum: ['local', 'imagekit', 'url'], default: 'url' },
  profileImageStorageKey: { type: String, default: '' },
  email: { type: String, required: true, lowercase: true, trim: true, unique: true, index: true },
  passwordHash: { type: String, required: true, select: false },
  status: { type: String, enum: ['active', 'disabled'], default: 'active', index: true },
  emailVerifiedAt: { type: Date, default: null },
  verificationTokenHash: { type: String, select: false },
  verificationExpiresAt: { type: Date, select: false },
  passwordResetTokenHash: { type: String, select: false },
  passwordResetExpiresAt: { type: Date, select: false },
  memberships: { type: [membershipSchema], default: [] },
}, { timestamps: true, collection: 'users' });

userSchema.index({ 'memberships.tenantId': 1, status: 1 });
export const UserModel = model('User', userSchema);
