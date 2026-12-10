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
  async create(payload: Record<string, unknown>) {
    const { data } = await api.post("/events/", payload);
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
  async createAnnouncement(payload: Record<string, unknown>) {
    const { data } = await api.post("/announcements/", payload);
    return data;
  },
  async deleteAnnouncement(id: number) {
    await api.delete(`/announcements/${id}/`);
  },
};