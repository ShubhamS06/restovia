import { z } from 'zod';

export const changePlanSchema = z.object({ planKey: z.string().regex(/^[a-z0-9-]{2,40}$/) }).strict();
