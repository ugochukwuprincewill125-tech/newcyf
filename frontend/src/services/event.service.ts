import { api, unwrapList } from "./api";
import {
  dedupeRequest,
  invalidatePublicClientCache,
  PUBLIC_CACHE_KEYS,
  writePublicCache,
} from "../utils/publicCache";
import type { AnnouncementItem, EventItem } from "../types";

export const eventService = {
  async list(timeframe?: "upcoming" | "past"): Promise<EventItem[]> {
    const cacheKey = timeframe === "upcoming" ? PUBLIC_CACHE_KEYS.eventsUpcoming : `events:${timeframe || "all"}`;
    return dedupeRequest(cacheKey, async () => {
      const { data } = await api.get("/events/", { params: timeframe ? { timeframe } : undefined });
      const list = unwrapList<EventItem>(data);
      if (timeframe === "upcoming") writePublicCache(PUBLIC_CACHE_KEYS.eventsUpcoming, list);
      return list;
    });
  },
  async detail(slug: string): Promise<EventItem> {
    const { data } = await api.get(`/events/${slug}/`);
    return data;
  },
  async create(payload: Record<string, unknown> | FormData) {
    const cfg = payload instanceof FormData ? { headers: { 'Content-Type': 'multipart/form-data' } } : undefined;
    const { data } = await api.post("/events/", payload as any, cfg);
    invalidatePublicClientCache([PUBLIC_CACHE_KEYS.landing, PUBLIC_CACHE_KEYS.eventsUpcoming]);
    return data;
  },
  async update(slug: string, payload: Record<string, unknown> | FormData) {
    const cfg = payload instanceof FormData ? { headers: { 'Content-Type': 'multipart/form-data' } } : undefined;
    const { data } = await api.patch(`/events/${slug}/`, payload as any, cfg);
    invalidatePublicClientCache([PUBLIC_CACHE_KEYS.landing, PUBLIC_CACHE_KEYS.eventsUpcoming]);
    return data;
  },
  async remove(slug: string) {
    await api.delete(`/events/${slug}/`);
    invalidatePublicClientCache([PUBLIC_CACHE_KEYS.landing, PUBLIC_CACHE_KEYS.eventsUpcoming]);
  },
  async register(slug: string, guest?: { guest_name: string; guest_email: string }) {
    const { data } = await api.post(`/events/${slug}/register/`, guest || {});
    invalidatePublicClientCache([PUBLIC_CACHE_KEYS.landing, PUBLIC_CACHE_KEYS.eventsUpcoming]);
    return data;
  },
  async listAnnouncements(familySlug?: string): Promise<AnnouncementItem[]> {
    const cacheKey = familySlug
      ? `${PUBLIC_CACHE_KEYS.announcements}:${familySlug}`
      : PUBLIC_CACHE_KEYS.announcements;
    return dedupeRequest(cacheKey, async () => {
      const { data } = await api.get("/announcements/", {
        params: familySlug ? { target_family__slug: familySlug } : undefined,
      });
      const list = unwrapList<AnnouncementItem>(data);
      if (!familySlug) writePublicCache(PUBLIC_CACHE_KEYS.announcements, list);
      return list;
    });
  },
  async createAnnouncement(payload: Record<string, unknown> | FormData) {
    const { data } = await api.post("/announcements/", payload);
    invalidatePublicClientCache([
      PUBLIC_CACHE_KEYS.landing,
      PUBLIC_CACHE_KEYS.announcements,
      PUBLIC_CACHE_KEYS.families,
    ]);
    return data;
  },
  async updateAnnouncement(id: number, payload: Record<string, unknown> | FormData) {
    const { data } = await api.patch(`/announcements/${id}/`, payload);
    invalidatePublicClientCache([
      PUBLIC_CACHE_KEYS.landing,
      PUBLIC_CACHE_KEYS.announcements,
      PUBLIC_CACHE_KEYS.families,
    ]);
    return data;
  },
  async deleteAnnouncement(id: number) {
    await api.delete(`/announcements/${id}/`);
    invalidatePublicClientCache([
      PUBLIC_CACHE_KEYS.landing,
      PUBLIC_CACHE_KEYS.announcements,
      PUBLIC_CACHE_KEYS.families,
    ]);
  },
};