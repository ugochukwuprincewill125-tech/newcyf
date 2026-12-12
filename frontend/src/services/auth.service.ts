import { api, clearAuthTokens, setAccessToken, setRefreshToken } from './api';
import type { AuthUser } from '../types';

export const authService = {
  async bootstrapStatus(): Promise<{ has_admin: boolean; passcode_configured: boolean }> {
    const { data } = await api.get('/auth/bootstrap-status/');
    return data;
  },
  async bootstrapAdmin(payload: {
    email: string;
    first_name: string;
    last_name: string;
    password: string;
    passcode?: string;
  }): Promise<{ access: string; user: AuthUser }> {
    const { data } = await api.post('/auth/bootstrap-admin/', payload);
    setAccessToken(data.access);
    if (data.refresh) setRefreshToken(data.refresh);
    return data;
  },
  async register(payload: {
    email: string;
    first_name: string;
    last_name: string;
    password: string;
    family_slug?: string;
    phone?: string;
  }): Promise<{ access: string; user: AuthUser }> {
    const { data } = await api.post('/auth/register/', payload);
    setAccessToken(data.access);
    if (data.refresh) setRefreshToken(data.refresh);
    return data;
  },
  async login(payload: { email: string; password: string }): Promise<{ access: string; user: AuthUser }> {
    const { data } = await api.post('/auth/login/', payload);
    setAccessToken(data.access);
    if (data.refresh) setRefreshToken(data.refresh);
    return data;
  },
  async logout(): Promise<void> {
    try {
      await api.post('/auth/logout/');
    } finally {
      clearAuthTokens();
    }
  },
  async me(): Promise<AuthUser> {
    const { data } = await api.get('/auth/me/');
    return data;
  },
  async requestPasswordReset(email: string): Promise<{ detail: string }> {
    const { data } = await api.post('/auth/password-reset/', { email });
    return data;
  },
  async confirmPasswordReset(payload: {
    token: string;
    new_password: string;
    confirm_password: string;
  }): Promise<{ detail: string }> {
    const { data } = await api.post('/auth/password-reset/confirm/', payload);
    return data;
  },
  async listUsers() {
    const { data } = await api.get('/auth/users/');
    return data;
  },
  async assignRole(userId: number, role: string) {
    const { data } = await api.post(`/auth/users/${userId}/assign-role/`, { role });
    return data;
  },
  async setApproval(userId: number, is_approved: boolean) {
    const { data } = await api.post(`/auth/users/${userId}/set-approval/`, { is_approved });
    return data;
  },
  async getAuditLogs() {
    const { data } = await api.get('/auth/audit-logs/');
    return data;
  },
};
