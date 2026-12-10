import { api, unwrapList } from "./api";
import type { MemberDirectoryEntry } from "../types";

export const memberService = {
  async listDirectory(params: { search?: string; family?: string; status?: string; page?: number }) {
    const { data } = await api.get("/members/", { params });
    if (Array.isArray(data)) {
      return { count: data.length, page: 1, total_pages: 1, results: data as MemberDirectoryEntry[] };
    }
    if (data && Array.isArray((data as any).results)) return data as any;
    return { count: 0, page: 1, total_pages: 1, results: [] as MemberDirectoryEntry[] };
  },
  async getMyProfile() {
    const { data } = await api.get("/members/me/");
    return data;
  },
  async updateMyProfile(payload: Record<string, unknown>) {
    const { data } = await api.patch("/members/me/", payload);
    return data;
  },
};