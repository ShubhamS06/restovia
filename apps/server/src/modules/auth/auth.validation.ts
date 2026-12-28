import { z } from 'zod';

export const registerSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.email().transform((email) => email.toLowerCase()),
  password: z.string().min(12).max(128),
  tenantName: z.string().trim().min(2).max(120),
  tenantSlug: z.string().trim().min(2).max(60).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).optional(),
});
export const loginSchema = z.object({ email: z.email().transform((email) => email.toLowerCase()), password: z.string().min(1).max(128), tenantSlug: z.string().optional() });
export const tokenSchema = z.object({ token: z.string().min(32).max(256) });
export const forgotPasswordSchema = z.object({ email: z.email().transform((email) => email.toLowerCase()) });
export const resetPasswordSchema = tokenSchema.extend({ password: z.string().min(12).max(128) });
export const profilePatchSchema = z.object({ name: z.string().trim().min(2).max(100) }).strict();
export const tenantUpdateSchema = z.object({ name: z.string().trim().min(2).max(120).optional(), timeZone: z.string().trim().min(3).max(100).optional() }).strict().refine((data) => Object.keys(data).length > 0);

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
