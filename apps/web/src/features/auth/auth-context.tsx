import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { apiGet, apiPatch, apiPost, clearOfflineAuthProfile, isAccessTokenNearExpiry, persistAuthProfile, readOfflineAuthProfile, refreshAccessToken, setAccessToken, setOfflineTenantScope, ApiError } from '@/services/api';

export type WorkspaceSummary = { id: string; name: string; slug: string };
export type AuthUser = {
  id: string;
  name: string;
  email: string;
  profileImageUrl?: string;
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
  updateProfile: (name: string) => Promise<void>;
};
const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  const reloadProfile = async () => { const profile=await apiGet<AuthUser>('/auth/me');setUser(profile);await persistAuthProfile(profile);setOfflineTenantScope(profile.currentTenant.id); };
  const updateProfile = async (name: string) => { await apiPatch('/auth/me', { name }); await reloadProfile(); };

  useEffect(() => {
    let active = true;
    refreshAccessToken().then(async (token) => {
      setAccessToken(token);
      const profile = await apiGet<AuthUser>('/auth/me');
      if (active) { setUser(profile);await persistAuthProfile(profile);setOfflineTenantScope(profile.currentTenant.id); }
    }).catch(async (error) => {
      if (error instanceof ApiError && (error.status === 401 || error.status === 403)) setAccessToken(null);
      const cached=await readOfflineAuthProfile<AuthUser>().catch(()=>undefined);
      const recoverable = error instanceof TypeError || (error instanceof ApiError && (error.status === 429 || error.status >= 500));
      if (active&&cached&&(typeof navigator==='undefined'||!navigator.onLine||recoverable)) { setUser(cached);setOfflineTenantScope(cached.currentTenant.id); }
      else if (active && error instanceof ApiError && (error.status === 401 || error.status === 403)) setUser(null);
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!user) return;
    const checkRefresh = () => {
      if (!isAccessTokenNearExpiry(120_000)) return;
      void refreshAccessToken().catch((error) => {
        if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
          setAccessToken(null);
          setUser(null);
        }
      });
    };
    const interval = window.setInterval(checkRefresh, 30_000);
    document.addEventListener('visibilitychange', checkRefresh);
    checkRefresh();
    return () => { window.clearInterval(interval); document.removeEventListener('visibilitychange', checkRefresh); };
  }, [user]);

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

  const value = useMemo(() => ({ user, loading, login, register, logout, switchWorkspace, acceptInvitation, reloadProfile, updateProfile }), [user, loading]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}
