import { z } from 'zod';
const id = z.string().regex(/^[a-f\d]{24}$/i);
export const paymentSessionInput = z.object({ orderId: id }).strict();
export const razorpayConfirmInput = z.object({ providerOrderId: z.string().min(8).max(80), providerPaymentId: z.string().min(8).max(80), signature: z.string().regex(/^[a-f\d]{64}$/i) }).strict();
export const whatsappInput = z.object({ to: z.string().regex(/^\+?[1-9]\d{7,14}$/), name: z.string().regex(/^[a-z0-9_]{1,512}$/), language: z.string().min(2).max(20).default('en'), components: z.array(z.unknown()).max(10).optional() }).strict();
