import { api } from './api';
import type {
  BibleReadingPlan,
  CurrentChaplain,
  DailyMannaItem,
  HistoricalLeader,
  MediaAlbum,
  NotificationItem,
  PastoralRecord,
  PrayerRequestItem,
  ResourceItem,
  SermonItem,
  TestimonyItem,
} from '../types';

export const contentService = {
  async getCurrentChaplain(): Promise<CurrentChaplain | null> {
    const { data } = await api.get('/leadership/current-chaplain/');
    return data;
  },
  async updateCurrentChaplain(payload: Partial<CurrentChaplain>) {
    const { data } = await api.put('/leadership/current-chaplain/', payload);
    return data;
  },
  async listLeadershipArchive(role?: string): Promise<HistoricalLeader[]> {
    const { data } = await api.get('/leadership/archive/', { params: role ? { role } : undefined });
    return data;
  },
  async addHistoricalLeader(payload: Record<string, unknown>) {
    const { data } = await api.post('/leadership/archive/', payload);
    return data;
  },
  async deleteHistoricalLeader(id: number) {
    await api.delete(`/leadership/archive/${id}/`);
  },
  async listGalleryAlbums(): Promise<MediaAlbum[]> {
    const { data } = await api.get('/gallery/albums/');
    return data;
  },
  async addGalleryItem(payload: { album_id: number; media_type: string; url: string; caption: string }) {
    const { data } = await api.post('/gallery/items/', payload);
    return data;
  },
  async listResources(): Promise<ResourceItem[]> {
    const { data } = await api.get('/resources/');
    return data;
  },
  async createResource(payload: Record<string, unknown>) {
    const { data } = await api.post('/resources/', payload);
    return data;
  },
  async recordResourceDownload(id: number) {
    const { data } = await api.post(`/resources/${id}/download/`);
    return data;
  },
  async listSermons(): Promise<SermonItem[]> {
    const { data } = await api.get('/sermons/');
    return data;
  },
  async createSermon(payload: Record<string, unknown>) {
    const { data } = await api.post('/sermons/', payload);
    return data;
  },
  async listDailyManna(): Promise<DailyMannaItem[]> {
    const { data } = await api.get('/spiritual/daily-manna/');
    return data;
  },
  async createDailyManna(payload: Record<string, unknown>) {
    const { data } = await api.post('/spiritual/daily-manna/', payload);
    return data;
  },
  async listReadingPlans(): Promise<BibleReadingPlan[]> {
    const { data } = await api.get('/spiritual/reading-plans/');
    return data;
  },
  async toggleReadingDay(reading_day_id: number) {
    const { data } = await api.post('/spiritual/reading-plans/toggle-day/', { reading_day_id });
    return data;
  },
  async listPrayers(): Promise<PrayerRequestItem[]> {
    const { data } = await api.get('/prayers/');
    return data;
  },
  async submitPrayer(payload: { category: string; title: string; request_text: string; is_private: boolean }) {
    const { data } = await api.post('/prayers/', payload);
    return data;
  },
  async updatePrayer(id: number, payload: { status?: string; admin_followup_note?: string }) {
    const { data } = await api.patch(`/prayers/${id}/`, payload);
    return data;
  },
  async listTestimonies(): Promise<TestimonyItem[]> {
    const { data } = await api.get('/testimonies/');
    return data;
  },
  async submitTestimony(payload: { title: string; story: string; is_public_submission: boolean }) {
    const { data } = await api.post('/testimonies/', payload);
    return data;
  },
  async moderateTestimony(id: number, status: 'approved' | 'rejected') {
    const { data } = await api.post(`/testimonies/${id}/moderate/`, { status });
    return data;
  },
  async listNotifications(): Promise<NotificationItem[]> {
    const { data } = await api.get('/notifications/');
    return data;
  },
  async markNotificationRead(id: number) {
    await api.post(`/notifications/${id}/mark-read/`);
  },
  async getNotificationPrefs() {
    const { data } = await api.get('/notifications/preferences/');
    return data;
  },
  async updateNotificationPrefs(payload: Record<string, boolean>) {
    const { data } = await api.patch('/notifications/preferences/', payload);
    return data;
  },
  async getMemberDashboard() {
    const { data } = await api.get('/dashboard/member/');
    return data;
  },
  async getAdminOverview() {
    const { data } = await api.get('/dashboard/admin-overview/');
    return data;
  },
  async getCelebrations(month?: number) {
    const { data } = await api.get('/dashboard/celebrations/', { params: month ? { month } : undefined });
    return data;
  },
  async listPastoralRecords(): Promise<PastoralRecord[]> {
    const { data } = await api.get('/pastoral/');
    return data;
  },
  async createPastoralRecord(payload: Record<string, unknown>) {
    const { data } = await api.post('/pastoral/', payload);
    return data;
  },
  async updatePastoralRecord(id: number, payload: Record<string, unknown>) {
    const { data } = await api.patch(`/pastoral/${id}/`, payload);
    return data;
  },
  async submitContact(payload: { name: string; email: string; subject: string; message: string }) {
    const { data } = await api.post('/contact/', payload);
    return data;
  },
};
