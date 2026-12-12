import axios from 'axios';

const baseURL = import.meta.env.VITE_API_BASE_URL || '/api/v1';

let inMemoryAccessToken: string | null = localStorage.getItem('cyf_access_token');

export function setAccessToken(token: string | null) {
  inMemoryAccessToken = token;
  if (token) localStorage.setItem('cyf_access_token', token);
  else localStorage.removeItem('cyf_access_token');
}

export function getAccessToken(): string | null {
  return inMemoryAccessToken;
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
  return config;
});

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
      if (err.code === 'ECONNABORTED') return 'The request timed out. Check your connection and try again.';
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