import { Schema, model } from 'mongoose';

const sessionSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  tenantId: { type: Schema.Types.ObjectId, ref: 'Tenant', required: true, index: true },
  refreshTokenHash: { type: String, required: true, unique: true, select: false },
  expiresAt: { type: Date, required: true, index: { expires: 0 } },
  revokedAt: { type: Date, default: null, index: true },
  replacedBySessionId: { type: Schema.Types.ObjectId, ref: 'Session', default: null },
  userAgent: { type: String, maxlength: 400 },
  ipAddress: { type: String, maxlength: 80 },
}, { timestamps: true, collection: 'sessions' });

sessionSchema.index({ userId: 1, tenantId: 1, revokedAt: 1 });
export const SessionModel = model('Session', sessionSchema);
