import { api } from './api';
import type { AttendanceSession } from '../types';

export const attendanceService = {
  async listServiceTypes() {
    const { data } = await api.get('/attendance/service-types/');
    return data;
  },
  async listSessions(): Promise<AttendanceSession[]> {
    const { data } = await api.get('/attendance/sessions/');
    return data;
  },
  async createSession(payload: { title: string; service_type_id: number; session_date: string; expires_in_minutes: number }) {
    const { data } = await api.post('/attendance/sessions/', payload);
    return data;
  },
  async regenerateQr(sessionId: number, expires_in_minutes = 60) {
    const { data } = await api.post(`/attendance/sessions/${sessionId}/regenerate-qr/`, { expires_in_minutes });
    return data;
  },
  async checkIn(qr_token: string) {
    const { data } = await api.post('/attendance/check-in/', { qr_token });
    return data;
  },
  async manualMark(sessionId: number, member_id: number) {
    const { data } = await api.post(`/attendance/sessions/${sessionId}/manual-mark/`, { member_id });
    return data;
  },
  async myHistory() {
    const { data } = await api.get('/attendance/my-history/');
    return data;
  },
  async sessionRecords(sessionId: number) {
    const { data } = await api.get(`/attendance/sessions/${sessionId}/records/`);
    return data;
  },
};
