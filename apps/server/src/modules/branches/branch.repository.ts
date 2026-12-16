import type { AuthContext } from '../auth/auth.types.js';

export function branchScope(auth: AuthContext) {
  return { tenantId: auth.tenantId, deletedAt: null, ...(auth.allBranches ? {} : { _id: { $in: auth.branchIds } }) };
}
