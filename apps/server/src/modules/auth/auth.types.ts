export type AuthContext = {
  userId: string;
  sessionId: string;
  tenantId: string;
  membershipId: string;
  roleId: string;
  branchIds: string[];
  allBranches: boolean;
  permissions: string[];
};

export type RequestMetadata = { userAgent?: string; ipAddress?: string };

declare global {
  namespace Express {
    interface Request {
      auth?: AuthContext;
    rawBody?: Buffer;
    }
  }
}
