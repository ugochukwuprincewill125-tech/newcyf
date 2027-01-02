import { api, unwrapList } from "./api";
import {
  dedupeRequest,
  invalidatePublicClientCache,
  PUBLIC_CACHE_KEYS,
  writePublicCache,
} from "../utils/publicCache";
import type { Family } from "../types";

export const familyService = {
  async list(): Promise<Family[]> {
    return dedupeRequest(PUBLIC_CACHE_KEYS.families, async () => {
      const { data } = await api.get("/families/");
      const list = unwrapList<Family>(data);
      writePublicCache(PUBLIC_CACHE_KEYS.families, list);
      return list;
    });
  },
  async leaderboard(): Promise<Family[]> {
    return dedupeRequest("families_leaderboard", async () => {
      const { data } = await api.get("/families/leaderboard/");
      return unwrapList<Family>(data);
    });
  },
  async detail(slug: string) {
    const { data } = await api.get(`/families/${slug}/`);
    return data;
  },
  async update(slug: string, payload: Partial<Family>) {
    const { data } = await api.patch(`/families/${slug}/`, payload);
    invalidatePublicClientCache([PUBLIC_CACHE_KEYS.landing, PUBLIC_CACHE_KEYS.families]);
    return data;
  },
  async updateWithFile(slug: string, payload: FormData) {
    const { data } = await api.patch(`/families/${slug}/`, payload);
    invalidatePublicClientCache([PUBLIC_CACHE_KEYS.landing, PUBLIC_CACHE_KEYS.families]);
    return data;
  },
  async transferMember(slug: string, member_id: number, reason?: string) {
    const { data } = await api.post(`/families/${slug}/transfer-member/`, { member_id, reason });
    invalidatePublicClientCache([PUBLIC_CACHE_KEYS.landing, PUBLIC_CACHE_KEYS.families]);
    return data;
  },
};