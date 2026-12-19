import { api, unwrapList } from "./api";
import type { Family } from "../types";

export const familyService = {
  async list(): Promise<Family[]> {
    const { data } = await api.get("/families/");
    return unwrapList<Family>(data);
  },
  async leaderboard(): Promise<Family[]> {
    const { data } = await api.get("/families/leaderboard/");
    return unwrapList<Family>(data);
  },
  async detail(slug: string) {
    const { data } = await api.get(`/families/${slug}/`);
    return data;
  },
  async update(slug: string, payload: Partial<Family>) {
    const { data } = await api.patch(`/families/${slug}/`, payload);
    return data;
  },
  async updateWithFile(slug: string, payload: FormData) {
    const { data } = await api.patch(`/families/${slug}/`, payload);
    return data;
  },
  async transferMember(slug: string, member_id: number, reason?: string) {
    const { data } = await api.post(`/families/${slug}/transfer-member/`, { member_id, reason });
    return data;
  },
};