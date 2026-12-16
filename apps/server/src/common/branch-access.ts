import mongoose from 'mongoose';
import { AppError } from './errors.js';
import type { AuthContext } from '../modules/auth/auth.types.js';
import { BranchModel } from '../modules/branches/branch.model.js';

export async function assertBranchAccess(auth: AuthContext, branchId: string) {
  if (!mongoose.isValidObjectId(branchId)) throw new AppError(400, 'INVALID_BRANCH_ID', 'Branch ID is invalid.');
  if (!auth.allBranches && !auth.branchIds.includes(branchId)) throw new AppError(404, 'BRANCH_NOT_FOUND', 'Branch not found.');
  const branch = await BranchModel.findOne({ _id: branchId, tenantId: auth.tenantId, status: 'active', deletedAt: null });
  if (!branch) throw new AppError(404, 'BRANCH_NOT_FOUND', 'Branch not found.');
  return branch;
}
