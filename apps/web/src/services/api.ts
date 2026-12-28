export const apiBase = import.meta.env.VITE_API_URL ?? '/api/v1';
export const apiOrigin = /^https?:\/\//i.test(apiBase) ? new URL(apiBase).origin : undefined;
let accessToken: string | null = null;
let refreshPromise: Promise<string> | null = null;

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
    this.name = 'ApiError';
  }
}

type ApiEnvelope<T> = { success: boolean; data: T; error?: { code?: string; message?: string } };
export const setAccessToken = (token: string | null) => { accessToken = token; if (token) setOfflineTenant(tenantIdFromAccessToken(token)); };
export const setOfflineTenantScope = setOfflineTenant;
export const getAccessToken = () => accessToken;

export function getAccessTokenExpiresAt() {
  if (!accessToken) return null;
  try {
    const encoded = accessToken.split('.')[1];
    if (!encoded) return null;
    const normalized = encoded.replaceAll('-', '+').replaceAll('_', '/');
    const payload = JSON.parse(atob(normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '='))) as { exp?: unknown };
    return typeof payload.exp === 'number' ? payload.exp * 1000 : null;
  } catch { return null; }
}

export const isAccessTokenNearExpiry = (withinMs = 120_000) => {
  const expiresAt = getAccessTokenExpiresAt();
  return expiresAt !== null && expiresAt - Date.now() <= withinMs;
};

/** Serialize refresh-token rotation so parallel 401 responses never reuse a rotated cookie. */
export function refreshAccessToken(): Promise<string> {
  if (refreshPromise) return refreshPromise;
  const rotate = async () => {
    let response: Response;
    try { response = await fetch(`${apiBase}/auth/refresh`, { method: 'POST', credentials: 'include' }); }
    catch (error) { throw error; }
    const envelope = await response.json().catch(() => ({})) as ApiEnvelope<{ accessToken?: string }>;
    const token = envelope.data?.accessToken;
    if (!response.ok || !token) {
      if (response.status === 401 || response.status === 403) accessToken = null;
      throw new ApiError(response.status, envelope.error?.code ?? 'SESSION_REFRESH_FAILED', envelope.error?.message ?? 'Your session could not be refreshed.');
    }
    accessToken = token;
    setOfflineTenant(tenantIdFromAccessToken(token));
    return token;
  };
  // Serialize rotation across tabs too: the refresh cookie is shared by the browser.
  const rotation = typeof navigator !== 'undefined' && navigator.locks
    ? navigator.locks.request('restovia-refresh-token', rotate)
    : rotate();
  refreshPromise = rotation.finally(() => { refreshPromise = null; });
  return refreshPromise;
}

async function fetchEnvelope<T>(path: string, init: RequestInit, retry: boolean): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body && !headers.has('content-type')) headers.set('content-type', 'application/json');
  if (accessToken) headers.set('authorization', `Bearer ${accessToken}`);
  let response: Response;
  try { response = await fetch(`${apiBase}${path}`, { ...init, headers, credentials: 'include' }); }
  catch (error) {
    if (!init.method || init.method === 'GET') { const tenantId = tenantIdFromAccessToken(accessToken) ?? getOfflineTenant(); if (tenantId) { const cached = await readApiCache<T>(tenantId, path).catch(() => undefined); if (cached !== undefined) return cached; } }
    throw error;
  }
  if (response.status === 401 && retry && (!path.startsWith('/auth/') || path.startsWith('/auth/me'))) {
    try {
      await refreshAccessToken();
      return fetchEnvelope<T>(path, init, false);
    } catch {
      // Keep transient network/rate-limit failures from clearing a still-valid access token.
    }
  }
  const envelope = await response.json().catch(() => ({})) as ApiEnvelope<T>;
  if (!response.ok || envelope.success === false) {
    const fallback = [502, 503, 504].includes(response.status)
      ? 'The API server is unavailable. Check that the backend is running, then try again.'
      : 'The request could not be completed.';
    throw new ApiError(response.status, envelope.error?.code ?? 'REQUEST_FAILED', envelope.error?.message ?? fallback);
  }
  if ((!init.method || init.method === 'GET') && envelope.data !== undefined) { const tenantId = tenantIdFromAccessToken(accessToken) ?? getOfflineTenant(); if (tenantId) await writeApiCache(tenantId, path, envelope.data).catch(() => undefined); }
  return envelope.data;
}

export function apiRequest<T>(path: string, init: RequestInit = {}) {
  return fetchEnvelope<T>(path, init, true);
}

export const apiGet = <T>(path: string) => apiRequest<T>(path);
export const apiPost = async <T>(path: string, body?: unknown): Promise<T> => {
  if (path === '/orders' && body && typeof body === 'object') {
    const payload = { ...(body as Record<string, unknown>), clientRequestId: (body as Record<string, unknown>).clientRequestId ?? crypto.randomUUID() };
    try { const order = await apiRequest<T>(path, { method: 'POST', body: JSON.stringify(payload) }); await rememberServerOrder(payload as never, order as Record<string, unknown>).catch(() => undefined); return order; }
    catch (error) { if (!isNetworkError(error)) throw error; return await createOfflineOrder(payload as never) as T; }
  }
  const offlineCheckout = /^\/orders\/(offline_[^/]+)\/checkout$/.exec(path);
  if (offlineCheckout && body && typeof body === 'object' && 'payments' in body) return await queueOfflinePayment(offlineCheckout[1], (body as { payments: Array<{ method: string; amountPaise: number; reference: string }> }).payments) as T;
  const orderCheckout = /^\/orders\/([^/]+)\/checkout$/.exec(path);
  if (orderCheckout && body && typeof body === 'object' && 'payments' in body) {
    try { const result = await apiRequest<T>(path, { method: 'POST', body: JSON.stringify(body) }); await deleteQueuedOrder(orderCheckout[1]).catch(() => undefined); return result; }
    catch (error) { if (!isNetworkError(error)) throw error; return await queueOfflinePayment(orderCheckout[1], (body as { payments: Array<{ method: string; amountPaise: number; reference: string }> }).payments) as T; }
  }
  return apiRequest<T>(path, { method: 'POST', ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
};
export const apiPatch = <T>(path: string, body: unknown) => apiRequest<T>(path, { method: 'PATCH', body: JSON.stringify(body) });
export const apiPut = <T>(path: string, body: unknown) => apiRequest<T>(path, { method: 'PUT', body: JSON.stringify(body) });
export const apiDelete = <T>(path: string) => apiRequest<T>(path, { method: 'DELETE' });
import { cacheAuthProfile, clearCachedAuthProfile, createOfflineOrder, deleteQueuedOrder, getCachedAuthProfile, getOfflineTenant, isNetworkError, offlineQueueCount, queueOfflinePayment, readApiCache, rememberServerOrder, setOfflineTenant, syncOfflineOrders as syncQueue, tenantIdFromAccessToken, writeApiCache } from './offline-pos';
export const persistAuthProfile = cacheAuthProfile;
export const readOfflineAuthProfile = getCachedAuthProfile;
export const clearOfflineAuthProfile = clearCachedAuthProfile;
export const getPendingOfflineOrderCount = offlineQueueCount;
export async function syncPendingOfflineOrders() { return syncQueue(async (path, body) => apiRequest<Record<string, unknown>>(path, { method: 'POST', body: JSON.stringify(body) })); }
