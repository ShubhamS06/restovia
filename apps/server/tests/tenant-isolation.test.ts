import { describe, expect, it, vi } from 'vitest';
import { BranchModel } from '../src/modules/branches/branch.model.js';
import { branchScope } from '../src/modules/branches/branch.repository.js';
import { listBranches } from '../src/modules/branches/branch.service.js';
import type { AuthContext } from '../src/modules/auth/auth.types.js';

const scopedAuth: AuthContext = { userId: 'user-alpha', sessionId: 'session-alpha', tenantId: 'tenant-alpha', membershipId: 'member-alpha', roleId: 'role-alpha', branchIds: ['branch-alpha-1'], allBranches: false, permissions: ['branch.read'] };

describe('tenant and branch isolation', () => {
  it('always scopes branch repository filters to the authenticated tenant and assigned branches', () => {
    expect(branchScope(scopedAuth)).toEqual({ tenantId: 'tenant-alpha', deletedAt: null, _id: { $in: ['branch-alpha-1'] } });
  });

  it('keeps even all-branch owner queries inside their tenant', async () => {
    const find = vi.spyOn(BranchModel, 'find').mockReturnValue({ sort: vi.fn().mockReturnValue({ lean: vi.fn().mockResolvedValue([]) }) } as never);
    try {
      await listBranches({ ...scopedAuth, allBranches: true, branchIds: [] });
      expect(find).toHaveBeenCalledWith({ tenantId: 'tenant-alpha', deletedAt: null, status: 'active' });
    } finally {
      find.mockRestore();
    }
  });
});
