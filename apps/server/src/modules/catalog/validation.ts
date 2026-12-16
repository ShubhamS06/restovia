import { z } from 'zod';

export const categoryInput = z.object({ name: z.string().trim().min(1).max(80), description: z.string().max(300).default(''), sortOrder: z.number().int().min(0).max(10000).default(0), active: z.boolean().default(true) });
export const categoryPatch = categoryInput.partial();
export const productInput = z.object({ categoryId: z.string().min(1), name: z.string().trim().min(1).max(120), sku: z.string().trim().min(1).max(40), description: z.string().max(500).default(''), pricePaise: z.number().int().min(0).max(100000000), gstRateBps: z.union([z.literal(0), z.literal(500), z.literal(1200), z.literal(1800), z.literal(2800)]).default(500), foodType: z.enum(['veg', 'non-veg', 'egg']).default('veg'), available: z.boolean().default(true), isBestseller: z.boolean().default(false), imageUrl: z.string().url().or(z.literal('')).default('') });
export const productPatch = productInput.partial();
export const menuInput = z.object({ name: z.string().trim().min(1).max(100), branchIds: z.array(z.string()).default([]), productIds: z.array(z.string()).default([]), active: z.boolean().default(true), startsAt: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).default('00:00'), endsAt: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).default('23:59') });
export const menuPatch = menuInput.partial();
