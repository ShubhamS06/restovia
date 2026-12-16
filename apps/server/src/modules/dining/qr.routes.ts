import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { asyncHandler } from '../../middleware/async-handler.js';
import { sendOk } from '../../common/response.js';
import { publicQrMenu, createPublicQrOrder } from './qr.service.js';
import { z } from 'zod';
const router = Router();
const publicLimiter = rateLimit({ windowMs: 60_000, limit: 30, standardHeaders: true, legacyHeaders: false });
const token = (request: import('express').Request) => { const value=request.params.token;return Array.isArray(value)?value[0]??'':value??''; };
router.get('/public/qr/:token', publicLimiter, asyncHandler(async (request, response) => sendOk(response, await publicQrMenu(token(request)))));
router.post('/public/qr/:token/orders', publicLimiter, asyncHandler(async (request, response) => {
  const input = z.object({ clientRequestId: z.uuid(), customerName: z.string().trim().min(2).max(120), customerPhone: z.string().trim().min(5).max(30), notes: z.string().max(500).default(''), items: z.array(z.object({ productId: z.string().regex(/^[a-f\d]{24}$/i), quantity: z.number().int().min(1).max(20) })).min(1).max(50) }).strict().parse(request.body);
  return sendOk(response, await createPublicQrOrder(token(request), input), 'Order sent to the restaurant.', 201);
}));
export default router;
