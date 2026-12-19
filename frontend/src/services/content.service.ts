import { api, unwrapList } from "./api";
import type {
  AchievementItem, BibleReadingDayItem, BibleReadingPlan, PrayerPointItem, ContactMessageItem, CurrentChaplain, DailyMannaItem, HistoricalLeader, MediaAlbum, NotificationItem,
  PastoralRecord, PrayerRequestItem, ResourceItem, SermonItem, SiteImageSlot, SiteSettings, TestimonyItem,
} from "../types";

export const contentService = {
  async getCurrentChaplain(): Promise<CurrentChaplain | null> {
    const { data } = await api.get("/leadership/current-chaplain/");
    return data;
  },
  async updateCurrentChaplain(payload: Partial<CurrentChaplain> | FormData) {
    const cfg = payload instanceof FormData ? { headers: { 'Content-Type': 'multipart/form-data' } } : undefined;
    const { data } = await api.put("/leadership/current-chaplain/", payload as any, cfg);
    return data;
  },
  async listPrayerPoints(): Promise<PrayerPointItem[]> {
    const { data } = await api.get('/prayer-points/');
    return unwrapList<PrayerPointItem>(data);
  },
  async savePrayerPoint(payload: Partial<PrayerPointItem>, id?: number) {
    const { data } = id ? await api.patch(`/prayer-points/${id}/`, payload) : await api.post('/prayer-points/', payload);
    return data as PrayerPointItem;
  },
  async deletePrayerPoint(id: number) {
    await api.delete(`/prayer-points/${id}/`);
  },
  async listAchievements(): Promise<AchievementItem[]> {
    const { data } = await api.get('/games/achievements/');
    return unwrapList<AchievementItem>(data);
  },
  async saveAchievement(payload: { name: string; description: string; points_threshold: number }, id?: number) {
    const { data } = id ? await api.patch(`/games/achievements/${id}/`, payload) : await api.post('/games/achievements/', payload);
    return data as AchievementItem;
  },
  async deleteAchievement(id: number) {
    await api.delete(`/games/achievements/${id}/`);
  },
  async retireCurrentChaplain() {
    const { data } = await api.post('/leadership/current-chaplain/retire/');
    return data;
  },
  async listLeadershipArchive(role?: string, isCurrent?: boolean): Promise<HistoricalLeader[]> {
    const params: Record<string, unknown> = {};
    if (role) params.role = role;
    if (isCurrent !== undefined) params.is_current = isCurrent;
    const { data } = await api.get("/leadership/archive/", { params });
    return unwrapList<HistoricalLeader>(data);
  },
  async addHistoricalLeader(payload: Record<string, unknown> | FormData) {
    const cfg = payload instanceof FormData ? { headers: { 'Content-Type': 'multipart/form-data' } } : undefined;
    const { data } = await api.post("/leadership/archive/", payload as any, cfg);
    return data;
  },
  async updateHistoricalLeader(id: number, payload: Record<string, unknown> | FormData) {
    const cfg = payload instanceof FormData ? { headers: { 'Content-Type': 'multipart/form-data' } } : undefined;
    const { data } = await api.patch(`/leadership/archive/${id}/`, payload as any, cfg);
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

  async getSiteSettings(): Promise<SiteSettings> {
    const { data } = await api.get("/site-settings/");
    return data;
  },
  async updateSiteSettings(payload: Partial<SiteSettings>) {
    const { data } = await api.patch("/site-settings/", payload);
    return data;
  },

  async listGalleryAlbums(): Promise<MediaAlbum[]> {
    const { data } = await api.get("/gallery/albums/");
    return unwrapList<MediaAlbum>(data);
  },
  async createGalleryAlbum(payload: Record<string, unknown> | FormData) {
    const cfg = payload instanceof FormData ? { headers: { 'Content-Type': 'multipart/form-data' } } : undefined;
    const { data } = await api.post("/gallery/albums/", payload as any, cfg);
    return data;
  },
  async updateGalleryAlbum(id: number, payload: Record<string, unknown> | FormData) {
    const cfg = payload instanceof FormData ? { headers: { 'Content-Type': 'multipart/form-data' } } : undefined;
    const { data } = await api.patch(`/gallery/albums/${id}/`, payload as any, cfg);
    return data;
  },
  async deleteGalleryAlbum(id: number) { await api.delete(`/gallery/albums/${id}/`); },
  async addGalleryItem(payload: Record<string, unknown> | FormData) {
    const cfg = payload instanceof FormData ? { headers: { 'Content-Type': 'multipart/form-data' } } : undefined;
    const { data } = await api.post("/gallery/items/", payload as any, cfg);
    return data;
  },
  async updateGalleryItem(id: number, payload: Record<string, unknown> | FormData) {
    const cfg = payload instanceof FormData ? { headers: { 'Content-Type': 'multipart/form-data' } } : undefined;
    const { data } = await api.patch(`/gallery/items/${id}/`, payload as any, cfg);
    return data;
  },
  async deleteGalleryItem(id: number) { await api.delete(`/gallery/items/${id}/`); },

  async listResources(): Promise<ResourceItem[]> { const { data } = await api.get("/resources/"); return unwrapList<ResourceItem>(data); },
  async createResource(payload: Record<string, unknown> | FormData) {
    const cfg = payload instanceof FormData ? { headers: { 'Content-Type': 'multipart/form-data' } } : undefined;
    const { data } = await api.post("/resources/", payload as any, cfg);
    return data;
  },
  async updateResource(id: number, payload: Record<string, unknown> | FormData) {
    const cfg = payload instanceof FormData ? { headers: { 'Content-Type': 'multipart/form-data' } } : undefined;
    const { data } = await api.patch(`/resources/${id}/`, payload as any, cfg);
    return data;
  },
  async deleteResource(id: number) { await api.delete(`/resources/${id}/`); },
  async recordResourceDownload(id: number) { const { data } = await api.post(`/resources/${id}/record_download/`); return data; },
  async downloadResourceText(id: number): Promise<{ blob: Blob; filename: string }> {
    const response = await api.get(`/resources/${id}/download-text/`, { responseType: 'blob' });
    const disposition = String(response.headers?.['content-disposition'] || '');
    const match = disposition.match(/filename="?([^";]+)"?/i);
    return { blob: response.data as Blob, filename: match?.[1] || `cyf-resource-${id}.txt` };
  },

  async listSermons(): Promise<SermonItem[]> { const { data } = await api.get("/sermons/"); return unwrapList<SermonItem>(data); },
  async createSermon(payload: Record<string, unknown> | FormData) {
    const cfg = payload instanceof FormData ? { headers: { 'Content-Type': 'multipart/form-data' } } : undefined;
    const { data } = await api.post("/sermons/", payload as any, cfg);
    return data;
  },
  async updateSermon(id: number, payload: Record<string, unknown> | FormData) {
    const cfg = payload instanceof FormData ? { headers: { 'Content-Type': 'multipart/form-data' } } : undefined;
    const { data } = await api.patch(`/sermons/${id}/`, payload as any, cfg);
    return data;
  },
  async deleteSermon(id: number) { await api.delete(`/sermons/${id}/`); },

  async listDailyManna(): Promise<DailyMannaItem[]> { const { data } = await api.get("/spiritual/daily-manna/"); return unwrapList<DailyMannaItem>(data); },
  async createDailyManna(payload: Record<string, unknown> | FormData) { const { data } = await api.post("/spiritual/daily-manna/", payload); return data; },
  async updateDailyManna(id: number, payload: Record<string, unknown> | FormData) { const { data } = await api.patch(`/spiritual/daily-manna/${id}/`, payload); return data; },
  async deleteDailyManna(id: number) { await api.delete(`/spiritual/daily-manna/${id}/`); },

  async listReadingPlans(): Promise<BibleReadingPlan[]> { const { data } = await api.get("/spiritual/reading-plans/"); return unwrapList<BibleReadingPlan>(data); },
  async createReadingPlan(payload: Record<string, unknown>) { const { data } = await api.post("/spiritual/reading-plans/", payload); return data; },
  async updateReadingPlan(id: number, payload: Record<string, unknown>) { const { data } = await api.patch(`/spiritual/reading-plans/${id}/`, payload); return data; },
  async deleteReadingPlan(id: number) { await api.delete(`/spiritual/reading-plans/${id}/`); },
  async listReadingDays(): Promise<BibleReadingDayItem[]> { const { data } = await api.get("/spiritual/reading-days/"); return unwrapList<BibleReadingDayItem>(data); },
  async createReadingDay(payload: Record<string, unknown>) { const { data } = await api.post("/spiritual/reading-days/", payload); return data; },
  async updateReadingDay(id: number, payload: Record<string, unknown>) { const { data } = await api.patch(`/spiritual/reading-days/${id}/`, payload); return data; },
  async deleteReadingDay(id: number) { await api.delete(`/spiritual/reading-days/${id}/`); },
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
  async sendNotification(payload: Record<string, unknown>) { const { data } = await api.post("/notifications/admin-send/", payload); return data; },
  async getNotificationPrefs() { const { data } = await api.get("/notifications/preferences/"); return data; },
  async updateNotificationPrefs(payload: Record<string, boolean>) { const { data } = await api.patch("/notifications/preferences/", payload); return data; },

  async getMemberDashboard() { const { data } = await api.get("/dashboard/member/"); return data; },
  async getAdminOverview() { const { data } = await api.get("/dashboard/admin-overview/"); return data; },
  async getAdminAttention(): Promise<{ pending_testimonies: number; pending_prayers: number; unread_contact_messages?: number }> {
    const { data } = await api.get("/dashboard/admin-attention/");
    return data;
  },
  async getCelebrations(month?: number) { const { data } = await api.get("/dashboard/celebrations/", { params: month ? { month } : undefined }); return data; },

  async listPastoralRecords(): Promise<PastoralRecord[]> { const { data } = await api.get("/pastoral/"); return unwrapList<PastoralRecord>(data); },
  async createPastoralRecord(payload: Record<string, unknown>) { const { data } = await api.post("/pastoral/", payload); return data; },
  async updatePastoralRecord(id: number, payload: Record<string, unknown>) { const { data } = await api.patch(`/pastoral/${id}/`, payload); return data; },

  async listContactMessages(): Promise<ContactMessageItem[]> {
    const { data } = await api.get("/contact-messages/");
    return unwrapList<ContactMessageItem>(data);
  },
  async markContactMessageRead(id: number) {
    const { data } = await api.post(`/contact-messages/${id}/mark-read/`);
    return data;
  },
  async archiveContactMessage(id: number) {
    const { data } = await api.post(`/contact-messages/${id}/archive/`);
    return data;
  },
  async unarchiveContactMessage(id: number) {
    const { data } = await api.post(`/contact-messages/${id}/unarchive/`);
    return data;
  },
  async deleteContactMessage(id: number) {
    await api.delete(`/contact-messages/${id}/`);
  },
  async submitContact(payload: { name: string; email: string; subject: string; message: string; website?: string }) {
    const { data } = await api.post("/contact-messages/", payload);
    return data;
  },
};