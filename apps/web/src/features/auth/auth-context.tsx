import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { apiGet, apiPost, clearOfflineAuthProfile, persistAuthProfile, readOfflineAuthProfile, setAccessToken, setOfflineTenantScope } from '@/services/api';

export type WorkspaceSummary = { id: string; name: string; slug: string };
export type AuthUser = {
  id: string;
  name: string;
  email: string;
  emailVerifiedAt: string | null;
  currentTenant: WorkspaceSummary;
  memberships: { tenantId: string; tenant: WorkspaceSummary | null; role?: string }[];
  permissions: string[];
  branchIds: string[];
  allBranches: boolean;
};
export type SignupResult = { user: { name: string; email: string }; tenant: WorkspaceSummary; verificationRequired: boolean; developmentVerificationUrl?: string };

type AuthValue = {
  user: AuthUser | null;
  loading: boolean;
  login: (email: string, password: string, tenantSlug?: string) => Promise<void>;
  register: (input: { name: string; email: string; password: string; tenantName: string; tenantSlug?: string }) => Promise<SignupResult>;
  logout: () => Promise<void>;
  switchWorkspace: (tenantId: string) => Promise<void>;
  acceptInvitation: (input: { token: string; name: string; password: string }) => Promise<void>;
  reloadProfile: () => Promise<void>;
};
const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  const reloadProfile = async () => { const profile=await apiGet<AuthUser>('/auth/me');setUser(profile);await persistAuthProfile(profile);setOfflineTenantScope(profile.currentTenant.id); };

  useEffect(() => {
    let active = true;
    apiPost<{ accessToken: string }>('/auth/refresh').then(async (result) => {
      setAccessToken(result.accessToken);
      const profile = await apiGet<AuthUser>('/auth/me');
      if (active) { setUser(profile);await persistAuthProfile(profile);setOfflineTenantScope(profile.currentTenant.id); }
    }).catch(async (error) => {
      setAccessToken(null);
      const cached=await readOfflineAuthProfile<AuthUser>().catch(()=>undefined);
      if (active&&cached&&(typeof navigator==='undefined'||!navigator.onLine||error instanceof TypeError)) { setUser(cached);setOfflineTenantScope(cached.currentTenant.id); }
      else if (active) setUser(null);
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const login = async (email: string, password: string, tenantSlug?: string) => {
    const result = await apiPost<{ accessToken: string }>('/auth/login', { email, password, ...(tenantSlug ? { tenantSlug } : {}) });
    setAccessToken(result.accessToken);
    await reloadProfile();
  };
  const register = (input: { name: string; email: string; password: string; tenantName: string; tenantSlug?: string }) => apiPost<SignupResult>('/auth/register', input);
  const logout = async () => {
    try { await apiPost('/auth/logout'); } finally { setAccessToken(null);setOfflineTenantScope(null);await clearOfflineAuthProfile().catch(()=>undefined);setUser(null); }
  };
  const switchWorkspace = async (tenantId: string) => {
    const result = await apiPost<{ accessToken: string }>(`/tenants/${tenantId}/switch`);
    setAccessToken(result.accessToken);
    await reloadProfile();
  };
  const acceptInvitation = async (input: { token: string; name: string; password: string }) => {
    const result = await apiPost<{ accessToken: string }>('/users/invitations/accept', input);
    setAccessToken(result.accessToken);
    await reloadProfile();
  };

  const value = useMemo(() => ({ user, loading, login, register, logout, switchWorkspace, acceptInvitation, reloadProfile }), [user, loading]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}
