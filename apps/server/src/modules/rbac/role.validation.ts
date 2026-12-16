import { z } from 'zod';

export const createRoleSchema = z.object({ name: z.string().trim().min(2).max(60), description: z.string().trim().max(240).optional(), permissions: z.array(z.string()).max(100), allBranches: z.boolean().default(false) }).strict();
export const updateRoleSchema = z.object({ name: z.string().trim().min(2).max(60).optional(), description: z.string().trim().max(240).optional(), permissions: z.array(z.string()).max(100).optional(), allBranches: z.boolean().optional() }).strict().refine((data) => Object.keys(data).length > 0);
