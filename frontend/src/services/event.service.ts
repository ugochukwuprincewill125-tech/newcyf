import { api, unwrapList } from "./api";
import type { AnnouncementItem, EventItem } from "../types";

export const eventService = {
  async list(timeframe?: "upcoming" | "past"): Promise<EventItem[]> {
    const { data } = await api.get("/events/", { params: timeframe ? { timeframe } : undefined });
    return unwrapList<EventItem>(data);
  },
  async detail(slug: string): Promise<EventItem> {
    const { data } = await api.get(`/events/${slug}/`);
    return data;
  },
  async create(payload: Record<string, unknown> | FormData) {
    const cfg = payload instanceof FormData ? { headers: { 'Content-Type': 'multipart/form-data' } } : undefined;
    const { data } = await api.post("/events/", payload as any, cfg);
    return data;
  },
  async update(slug: string, payload: Record<string, unknown> | FormData) {
    const cfg = payload instanceof FormData ? { headers: { 'Content-Type': 'multipart/form-data' } } : undefined;
    const { data } = await api.patch(`/events/${slug}/`, payload as any, cfg);
    return data;
  },
  async remove(slug: string) {
    await api.delete(`/events/${slug}/`);
  },
  async register(slug: string, guest?: { guest_name: string; guest_email: string }) {
    const { data } = await api.post(`/events/${slug}/register/`, guest || {});
    return data;
  },
  async listAnnouncements(): Promise<AnnouncementItem[]> {
    const { data } = await api.get("/announcements/");
    return unwrapList<AnnouncementItem>(data);
  },
  async createAnnouncement(payload: Record<string, unknown> | FormData) {
    const { data } = await api.post("/announcements/", payload);
    return data;
  },
  async updateAnnouncement(id: number, payload: Record<string, unknown> | FormData) {
    const { data } = await api.patch(`/announcements/${id}/`, payload);
    return data;
  },
  async deleteAnnouncement(id: number) {
    await api.delete(`/announcements/${id}/`);
  },
};