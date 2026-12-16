import { z } from 'zod';

export const inviteUserSchema = z.object({ email: z.email().transform((email) => email.toLowerCase()), roleId: z.string().regex(/^[a-f\d]{24}$/i), branchIds: z.array(z.string().regex(/^[a-f\d]{24}$/i)).max(100).default([]) }).strict();
export const acceptInvitationSchema = z.object({ token: z.string().min(32).max(256), name: z.string().trim().min(2).max(100), password: z.string().min(12).max(128) }).strict();
