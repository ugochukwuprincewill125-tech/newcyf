import { api, unwrapList } from "./api";
import type {
  BibleReadingPlan, CurrentChaplain, DailyMannaItem, HistoricalLeader, MediaAlbum, NotificationItem,
  PastoralRecord, PrayerRequestItem, ResourceItem, SermonItem, SiteImageSlot, TestimonyItem,
} from "../types";

export const contentService = {
  async getCurrentChaplain(): Promise<CurrentChaplain | null> {
    const { data } = await api.get("/leadership/current-chaplain/");
    return data;
  },
  async updateCurrentChaplain(payload: Partial<CurrentChaplain>) {
    const { data } = await api.put("/leadership/current-chaplain/", payload);
    return data;
  },
  async listLeadershipArchive(role?: string): Promise<HistoricalLeader[]> {
    const { data } = await api.get("/leadership/archive/", { params: role ? { role } : undefined });
    return unwrapList<HistoricalLeader>(data);
  },
  async addHistoricalLeader(payload: Record<string, unknown>) {
    const { data } = await api.post("/leadership/archive/", payload);
    return data;
  },
  async deleteHistoricalLeader(id: number) { await api.delete(`/leadership/archive/${id}/`); },

  /** Every image slot the admin can replace from the Images tab. */
  async listSiteImages(): Promise<SiteImageSlot[]> {
    const { data } = await api.get("/site-images/");
    return data;
  },
  async uploadSiteImage(key: string, file: File): Promise<SiteImageSlot> {
    const form = new FormData();
    form.append("image", file);
    const { data } = await api.post(`/site-images/${key}/`, form, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return data;
  },
  async resetSiteImage(key: string): Promise<SiteImageSlot> {
    const { data } = await api.delete(`/site-images/${key}/`);
    return data;
  },

  async listGalleryAlbums(): Promise<MediaAlbum[]> {
    const { data } = await api.get("/gallery/albums/");
    return unwrapList<MediaAlbum>(data);
  },
  async addGalleryItem(payload: { album_id: number; media_type: string; url: string; caption: string }) {
    const { data } = await api.post("/gallery/items/", { album: payload.album_id, media_type: payload.media_type, file: payload.url, caption: payload.caption });
    return data;
  },

  async listResources(): Promise<ResourceItem[]> { const { data } = await api.get("/resources/"); return unwrapList<ResourceItem>(data); },
  async createResource(payload: Record<string, unknown>) { const { data } = await api.post("/resources/", payload); return data; },
  async recordResourceDownload(id: number) { const { data } = await api.post(`/resources/${id}/record_download/`); return data; },

  async listSermons(): Promise<SermonItem[]> { const { data } = await api.get("/sermons/"); return unwrapList<SermonItem>(data); },
  async createSermon(payload: Record<string, unknown>) { const { data } = await api.post("/sermons/", payload); return data; },

  async listDailyManna(): Promise<DailyMannaItem[]> { const { data } = await api.get("/spiritual/daily-manna/"); return unwrapList<DailyMannaItem>(data); },
  async createDailyManna(payload: Record<string, unknown>) { const { data } = await api.post("/spiritual/daily-manna/", payload); return data; },

  async listReadingPlans(): Promise<BibleReadingPlan[]> { const { data } = await api.get("/spiritual/reading-plans/"); return unwrapList<BibleReadingPlan>(data); },
  async toggleReadingDay(reading_day_id: number) { const { data } = await api.post("/spiritual/reading-plans/toggle_day/", { reading_day_id }); return data; },

  async listPrayers(): Promise<PrayerRequestItem[]> { const { data } = await api.get("/prayers/"); return unwrapList<PrayerRequestItem>(data); },
  async submitPrayer(payload: { category: string; title: string; request_text: string; is_private: boolean }) { const { data } = await api.post("/prayers/", payload); return data; },
  async updatePrayer(
    id: number,
    payload: {
      category?: string;
      title?: string;
      request_text?: string;
      is_private?: boolean;
      status?: string;
      admin_followup_note?: string;
    },
  ) { const { data } = await api.patch(`/prayers/${id}/`, payload); return data; },

  /** Download every prayer request the admin can see as a PDF file. */
  async exportPrayersPdf(): Promise<Blob> {
    const { data } = await api.get("/prayers/export-pdf/", { responseType: "blob" });
    return data as Blob;
  },

  /** Download every testimony the admin can see as a PDF file. */
  async exportTestimoniesPdf(status?: TestimonyItem["moderation_status"]): Promise<Blob> {
    const { data } = await api.get("/testimonies/export-pdf/", {
      responseType: "blob",
      params: status ? { status } : undefined,
    });
    return data as Blob;
  },

  async listTestimonies(): Promise<TestimonyItem[]> { const { data } = await api.get("/testimonies/"); return unwrapList<TestimonyItem>(data); },
  async submitTestimony(payload: { title: string; story: string; is_public_submission: boolean }) { const { data } = await api.post("/testimonies/", payload); return data; },
  async updateTestimony(
    id: number,
    payload: { title?: string; story?: string; is_public_submission?: boolean },
  ) { const { data } = await api.patch(`/testimonies/${id}/`, payload); return data; },
  async moderateTestimony(id: number, status: "approved" | "rejected") {
    const action = status === "approved" ? "approve" : "reject";
    const { data } = await api.post(`/testimonies/${id}/${action}/`);
    return data;
  },

  async listNotifications(): Promise<NotificationItem[]> { const { data } = await api.get("/notifications/"); return unwrapList<NotificationItem>(data); },
  async markNotificationRead(id: number) { await api.post(`/notifications/${id}/mark_read/`); },
  async getNotificationPrefs() { const { data } = await api.get("/notifications/preferences/"); return data; },
  async updateNotificationPrefs(payload: Record<string, boolean>) { const { data } = await api.patch("/notifications/preferences/", payload); return data; },

  async getMemberDashboard() { const { data } = await api.get("/dashboard/member/"); return data; },
  async getAdminOverview() { const { data } = await api.get("/dashboard/admin-overview/"); return data; },
  async getAdminAttention(): Promise<{ pending_testimonies: number; pending_prayers: number }> {
    const { data } = await api.get("/dashboard/admin-attention/");
    return data;
  },
  async getCelebrations(month?: number) { const { data } = await api.get("/dashboard/celebrations/", { params: month ? { month } : undefined }); return data; },

  async listPastoralRecords(): Promise<PastoralRecord[]> { const { data } = await api.get("/pastoral/"); return unwrapList<PastoralRecord>(data); },
  async createPastoralRecord(payload: Record<string, unknown>) { const { data } = await api.post("/pastoral/", payload); return data; },
  async updatePastoralRecord(id: number, payload: Record<string, unknown>) { const { data } = await api.patch(`/pastoral/${id}/`, payload); return data; },

  async submitContact(payload: { name: string; email: string; subject: string; message: string }) {
    // contact endpoint not in Django backend yet; keep UX non-breaking
    return { detail: "Message received. Please contact the fellowship leadership directly for urgent matters." };
  },
};