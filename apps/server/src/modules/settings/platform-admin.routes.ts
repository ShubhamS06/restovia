import { createHash, timingSafeEqual } from 'node:crypto';
import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import { AppError } from '../../common/errors.js';
import { sendOk } from '../../common/response.js';
import { asyncHandler } from '../../middleware/async-handler.js';
import { env } from '../../config/env.js';
import { TenantModel } from '../tenants/tenant.model.js';
import { SubscriptionModel } from '../subscriptions/subscription.model.js';
import { SecurityAuditModel } from './security-audit.model.js';

const router = Router();
router.use(rateLimit({ windowMs: 60_000, limit: 10, standardHeaders: true, legacyHeaders: false }));
const guard = (request: import('express').Request, _response: import('express').Response, next: import('express').NextFunction) => {
  const supplied = request.get('x-platform-admin-token') ?? '';
  const expected = env.PLATFORM_ADMIN_TOKEN ?? '';
  const a = createHash('sha256').update(supplied).digest(); const b = createHash('sha256').update(expected).digest();
  if (!expected || !timingSafeEqual(a, b)) return next(new AppError(401, 'PLATFORM_ADMIN_REQUIRED', 'A valid platform administrator token is required.'));
  next();
};
router.use(guard);
router.get('/tenants', asyncHandler(async (request, response) => {
  const page = Math.max(1, Math.min(10000, Number(request.query.page) || 1)); const limit = Math.max(1, Math.min(100, Number(request.query.limit) || 25));
  const requested = String(request.query.status ?? '');
  const status: 'active' | 'suspended' | 'archived' | undefined = ['active','suspended','archived'].includes(requested) ? requested as 'active' | 'suspended' | 'archived' : undefined;
  const [items, total] = await Promise.all([TenantModel.find(status ? { status } : {}).select('name slug status ownerId createdAt').sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(), TenantModel.countDocuments(status ? { status } : {})]);
  const subscriptions = await SubscriptionModel.find({ tenantId: { $in: items.map((item) => item._id) } }).select('tenantId planKey status currentPeriodEndsAt').lean();
  const byTenant = new Map(subscriptions.map((item) => [String(item.tenantId), item]));
  return sendOk(response, { items: items.map((item) => ({ ...item, subscription: byTenant.get(String(item._id)) ?? null })), page, limit, total });
}));
router.patch('/tenants/:tenantId/status', asyncHandler(async (request, response) => {
  const input = z.object({ status: z.enum(['active','suspended','archived']) }).strict().parse(request.body);
  const tenant = await TenantModel.findByIdAndUpdate(request.params.tenantId, { $set: { status: input.status } }, { new: true, runValidators: true }).select('name slug status');
  if (!tenant) throw new AppError(404, 'TENANT_NOT_FOUND', 'Workspace was not found.');
  await SecurityAuditModel.create({ actor: 'platform-admin-token', action: 'tenant.status.changed', targetId: tenant.id, tenantId: tenant._id, metadata: { status: input.status }, ip: request.ip });
  return sendOk(response, tenant);
}));
export default router;
