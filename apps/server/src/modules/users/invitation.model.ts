import { Schema, model } from 'mongoose';

const invitationSchema = new Schema({
  tenantId: { type: Schema.Types.ObjectId, ref: 'Tenant', required: true },
  email: { type: String, required: true, lowercase: true, trim: true },
  roleId: { type: Schema.Types.ObjectId, ref: 'Role', required: true },
  branchIds: { type: [Schema.Types.ObjectId], ref: 'Branch', default: [] },
  tokenHash: { type: String, required: true, unique: true, select: false },
  expiresAt: { type: Date, required: true, index: { expires: 0 } },
  acceptedAt: { type: Date, default: null, index: true },
  invitedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true, collection: 'invitations' });

invitationSchema.index({ tenantId: 1, email: 1 }, { unique: true, partialFilterExpression: { acceptedAt: null } });
export const InvitationModel = model('Invitation', invitationSchema);
