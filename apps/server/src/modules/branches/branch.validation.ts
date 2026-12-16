import { z } from 'zod';

const branchFields = {
  code: z.string().trim().min(2).max(12).regex(/^[A-Za-z0-9-]+$/).transform((value) => value.toUpperCase()),
  name: z.string().trim().min(2).max(100),
  address: z.string().trim().max(500).optional(),
  city: z.string().trim().max(100).optional(),
  state: z.string().trim().max(100).optional(),
  postalCode: z.string().trim().max(20).optional(),
  phone: z.string().trim().max(30).optional(),
  gstin: z.string().trim().max(15).regex(/^$|^[0-9]{2}[A-Za-z0-9]{13}$/).optional(),
  timeZone: z.string().trim().min(3).max(100).optional(),
};
export const createBranchSchema = z.object(branchFields).strict();
export const updateBranchSchema = z.object({ ...branchFields, code: branchFields.code.optional(), name: branchFields.name.optional() }).strict().refine((value) => Object.keys(value).length > 0);
