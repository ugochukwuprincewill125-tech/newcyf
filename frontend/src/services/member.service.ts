import { api } from './api';
import type { MemberDirectoryEntry } from '../types';

export const memberService = {
  async listDirectory(params: { search?: string; family?: string; status?: string; page?: number }) {
    const { data } = await api.get<{ count: number; page: number; total_pages: number; results: MemberDirectoryEntry[] }>('/members/', {
      params,
    });
    return data;
  },
  async getMyProfile() {
    const { data } = await api.get('/members/me/');
    return data;
  },
  async updateMyProfile(payload: Record<string, unknown>) {
    const { data } = await api.patch('/members/me/', payload);
    return data;
  },
};
