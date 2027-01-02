import axios from 'axios';

const baseURL = import.meta.env.VITE_API_BASE_URL || '/api/v1';

let inMemoryAccessToken: string | null = localStorage.getItem('cyf_access_token');
let inMemoryRefreshToken: string | null = localStorage.getItem('cyf_refresh_token');

export function setAccessToken(token: string | null) {
  inMemoryAccessToken = token;
  if (token) localStorage.setItem('cyf_access_token', token);
  else localStorage.removeItem('cyf_access_token');
}

export function getAccessToken(): string | null {
  return inMemoryAccessToken;
}

export function setRefreshToken(token: string | null) {
  inMemoryRefreshToken = token;
  if (token) localStorage.setItem('cyf_refresh_token', token);
  else localStorage.removeItem('cyf_refresh_token');
}

export function getRefreshToken(): string | null {
  return inMemoryRefreshToken;
}

export function clearAuthTokens() {
  setAccessToken(null);
  setRefreshToken(null);
}

export const api = axios.create({
  baseURL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token) {
    config.headers = config.headers || {};
    (config.headers as any).Authorization = 'Bearer ' + token;
  }
  if (typeof FormData !== 'undefined' && config.data instanceof FormData && config.headers) {
    delete (config.headers as any)['Content-Type'];
    delete (config.headers as any)['content-type'];
  }
  return config;
});

let refreshPromise: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
  if (!refreshPromise) {
    refreshPromise = (async () => {
      const refresh = getRefreshToken();
      if (!refresh) return null;
      try {
        const { data } = await axios.post(
          `${baseURL}/auth/refresh/`,
          { refresh },
          { withCredentials: true, headers: { 'Content-Type': 'application/json' } },
        );
        const newAccess = data?.access ?? null;
        if (newAccess) setAccessToken(newAccess);
        if (data?.refresh) setRefreshToken(data.refresh);
        return newAccess;
      } catch {
        clearAuthTokens();
        return null;
      } finally {
        refreshPromise = null;
      }
    })();
  }
  return refreshPromise;
}

function isTokenInvalidResponse(error: any): boolean {
  const data = error?.response?.data;
  const code = data?.code;
  const detail = typeof data?.detail === 'string' ? data.detail.toLowerCase() : '';
  const messages = Array.isArray(data?.messages) ? data.messages : [];
  return (
    code === 'token_not_valid' ||
    detail.includes('token not valid') ||
    detail.includes('not valid for any token type') ||
    messages.some((m: any) => m?.message?.toLowerCase?.().includes('token is invalid') || m?.message?.toLowerCase?.().includes('token is expired'))
  );
}

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error?.config as (typeof error.config & { _retry?: boolean }) | undefined;
    const status = error?.response?.status;
    if (status !== 401 || !original || original._retry) return Promise.reject(error);

    const url = String(original.url || '');
    const isAuthAttempt =
      url.includes('/auth/login/') ||
      url.includes('/auth/register/') ||
      url.includes('/auth/bootstrap-admin/') ||
      url.includes('/auth/password-reset/');
    const isRefreshCall = url.includes('/auth/refresh/');

    if (isRefreshCall) {
      clearAuthTokens();
      return Promise.reject(error);
    }

    original._retry = true;
    const hadAuthHeader = Boolean((original.headers as any)?.Authorization || getAccessToken() || getRefreshToken());
    const tokenInvalid = isTokenInvalidResponse(error);

    // Try refresh only when we actually have a refresh token.
    if (getRefreshToken()) {
      const newAccess = await refreshAccessToken();
      if (newAccess) {
        original.headers = original.headers || {};
        (original.headers as any).Authorization = 'Bearer ' + newAccess;
        return api(original);
      }
      // refresh failed: tokens cleared; fall through to retry without auth
    } else if (getAccessToken()) {
      // stale/bad access token with no refresh token
      clearAuthTokens();
    }

    // If the request carried bad/stale auth (or server says token invalid), retry once without auth.
    // This lets public endpoints and login/bootstrap work even when a stale token is present.
    if (hadAuthHeader || tokenInvalid || isAuthAttempt) {
      original.headers = original.headers || {};
      delete (original.headers as any).Authorization;
      return api(original);
    }

    return Promise.reject(error);
  },
);

export function unwrapList<T = unknown>(data: unknown): T[] {
  if (Array.isArray(data)) return data as T[];
  if (data && typeof data === 'object' && Array.isArray((data as { results?: unknown[] }).results)) {
    return (data as { results: T[] }).results;
  }
  return [];
}

export function extractApiError(err: unknown, fallback = 'Something went wrong. Please try again.'): string {
  if (axios.isAxiosError(err)) {
    if (!err.response) {
      const offline = typeof navigator !== 'undefined' && navigator.onLine === false;
      if (offline) return 'No internet connection. Please check your connection and try again.';
      if (err.code === 'ECONNABORTED' || err.code === 'ETIMEDOUT') {
        return 'The request timed out. Check your connection and try again.';
      }
      return 'Cannot reach the server. Check your internet connection and try again.';
    }
    const data = err.response.data as { detail?: string; message?: string; error?: string } | undefined;
    if (typeof data?.detail === 'string') return data.detail;
    if (typeof data?.message === 'string') return data.message;
    if (typeof data?.error === 'string') return data.error;
    if (data && typeof data === 'object') {
      const first = Object.values(data as Record<string, unknown>).flat().find((v) => typeof v === 'string');
      if (typeof first === 'string') return first;
    }
    if (err.response.status >= 500) return 'Something went wrong on the server. Please try again.';
  }
  return fallback;
}
