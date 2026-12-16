import { z } from 'zod';

export const stationInput = z.object({ branchId: z.string().min(1), name: z.string().trim().min(1).max(80), categoryIds: z.array(z.string()).default([]), isDefault: z.boolean().default(false) });
export const stationPatch = z.object({ name: z.string().trim().min(1).max(80).optional(), categoryIds: z.array(z.string()).optional(), isDefault: z.boolean().optional(), active: z.boolean().optional() });
export const ticketStatusInput = z.object({ status: z.enum(['preparing', 'ready', 'served']) });
