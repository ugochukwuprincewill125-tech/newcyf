import { api, unwrapList } from "./api";
import type { AttendanceSession } from "../types";

export interface AttendanceHistoryItem {
  id: number;
  session: number;
  session_title: string;
  session_date: string;
  method: string;
  checked_in_at: string;
}
export interface AttendanceRecordItem {
  id: number;
  member_name: string;
  member_email?: string;
  family_name: string | null;
  method: string;
  checked_in_at: string;
}
export interface ServiceTypeItem {
  id: number;
  name: string;
}

export const attendanceService = {
  async listServiceTypes(): Promise<ServiceTypeItem[]> {
    const { data } = await api.get("/attendance/service-types/");
    return unwrapList<ServiceTypeItem>(data);
  },
  async listSessions(): Promise<AttendanceSession[]> {
    const { data } = await api.get("/attendance/sessions/");
    return unwrapList<AttendanceSession>(data);
  },
  async createSession(payload: {
    title: string;
    service_type_id: number;
    session_date: string;
    expires_in_minutes: number;
  }): Promise<AttendanceSession> {
    const { data } = await api.post("/attendance/sessions/", {
      ...payload,
      service_type: payload.service_type_id,
    });
    return data;
  },
  async regenerateQr(sessionId: number, expires_in_minutes = 60): Promise<AttendanceSession> {
    const { data } = await api.post(`/attendance/sessions/${sessionId}/regenerate-qr/`, {
      expires_in_minutes,
    });
    return data;
  },
  async closeSession(sessionId: number): Promise<AttendanceSession> {
    const { data } = await api.post(`/attendance/sessions/${sessionId}/close/`);
    return data;
  },
  async checkIn(code: string) {
    const { data } = await api.post("/attendance/sessions/check-in/", { code });
    return data;
  },
  async manualMark(sessionId: number, member_id: number) {
    const { data } = await api.post(`/attendance/sessions/${sessionId}/manual-mark/`, { member_id });
    return data;
  },
  async myHistory(): Promise<AttendanceHistoryItem[]> {
    const { data } = await api.get("/attendance/sessions/my-history/");
    return unwrapList<AttendanceHistoryItem>(data);
  },
  async sessionRecords(sessionId: number): Promise<AttendanceRecordItem[]> {
    const { data } = await api.get(`/attendance/sessions/${sessionId}/records/`);
    return unwrapList<AttendanceRecordItem>(data);
  },
  async deleteSession(sessionId: number): Promise<void> {
    await api.delete(`/attendance/sessions/${sessionId}/`);
  },
  async downloadSessionPdf(sessionId: number): Promise<{ blob: Blob; filename: string }> {
    const response = await api.get(`/attendance/sessions/${sessionId}/export-pdf/`, {
      responseType: 'blob',
    });
    const disposition = String(response.headers?.['content-disposition'] || '');
    const match = disposition.match(/filename="?([^";]+)"?/i);
    return {
      blob: response.data as Blob,
      filename: match?.[1] || `attendance-${sessionId}.pdf`,
    };
  },
};
