import { Schema, model } from 'mongoose';
const auditSchema = new Schema({ tenantId: { type: Schema.Types.ObjectId, ref: 'Tenant', default: null, index: true }, actor: { type: String, required: true }, action: { type: String, required: true, index: true }, targetId: { type: String, default: '' }, metadata: { type: Schema.Types.Mixed, default: {} }, ip: { type: String, default: '' } }, { timestamps: true, collection: 'security_audit_events' });
auditSchema.index({ createdAt: -1 });
export const SecurityAuditModel = model('SecurityAudit', auditSchema);
