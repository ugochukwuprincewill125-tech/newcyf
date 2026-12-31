import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import QRCode from 'qrcode';
import {
  CheckCircle2,
  Clock,
  Copy,
  Download,
  Plus,
  QrCode,
  Radio,
  RefreshCw,
  StopCircle,
  Trash2,
  Users,
} from 'lucide-react';
import { PageTransition } from '../../components/common/MotionPrimitives';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { EmptyState, ErrorState, LoadingSkeleton } from '../../components/ui/StateViews';
import { useToast } from '../../context/ToastContext';
import { attendanceService, type AttendanceRecordItem, type ServiceTypeItem } from '../../services/attendance.service';
import { extractApiError } from '../../services/api';
import type { AttendanceSession } from '../../types';

const STATUS_STYLES: Record<string, string> = {
  open: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  closed: 'bg-slate-100 text-slate-700 border-slate-200',
  expired: 'bg-amber-50 text-amber-700 border-amber-200',
};

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

function formatRemaining(seconds: number) {
  if (seconds <= 0) return '00:00';
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  const mm = String(m).padStart(2, '0');
  const ss = String(s).padStart(2, '0');
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

export function AdminAttendancePage() {
  const { showToast } = useToast();

  const [sessions, setSessions] = useState<AttendanceSession[]>([]);
  const [serviceTypes, setServiceTypes] = useState<ServiceTypeItem[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [records, setRecords] = useState<AttendanceRecordItem[]>([]);
  const [recordsUpdatedAt, setRecordsUpdatedAt] = useState<Date | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AttendanceSession | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [regenMinutes, setRegenMinutes] = useState('60');
  const [, setTick] = useState(0);
  const expiredRef = useRef<number | null>(null);

  const [form, setForm] = useState({
    title: '',
    service_type_id: '',
    session_date: todayIso(),
    expires_in_minutes: '60',
  });

  const selected = useMemo(
    () => sessions.find((s) => s.id === selectedId) || null,
    [sessions, selectedId],
  );

  const remaining = selected
    ? Math.max(0, Math.floor((new Date(selected.qr_expires_at).getTime() - Date.now()) / 1000))
    : 0;

  const load = useCallback(async (preferredId?: number) => {
    setError(null);
    try {
      const [sessionList, types] = await Promise.all([
        attendanceService.listSessions(),
        attendanceService.listServiceTypes(),
      ]);
      setSessions(sessionList);
      setServiceTypes(types);
      setSelectedId((prev) => {
        const next = preferredId ?? prev ?? sessionList.find((s) => s.is_open)?.id ?? sessionList[0]?.id ?? null;
        return next;
      });
      setForm((prev) =>
        prev.service_type_id || types.length === 0
          ? prev
          : { ...prev, service_type_id: String(types[0].id) },
      );
    } catch (err) {
      setError(extractApiError(err, 'Unable to load attendance sessions.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    const timer = window.setInterval(() => setTick((v) => v + 1), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!selected?.check_in_code) {
      setQrDataUrl('');
      return;
    }
    let cancelled = false;
    QRCode.toDataURL(`CYF-${selected.check_in_code}`, {
      width: 512,
      margin: 1,
      color: { dark: '#0012D8', light: '#FFFFFF' },
    })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl('');
      });
    return () => {
      cancelled = true;
    };
  }, [selected?.check_in_code]);

  // Load the attendee list, then refresh it every 5 seconds while check-in is open.
  useEffect(() => {
    if (!selectedId) {
      setRecords([]);
      return;
    }
    let active = true;
    const fetchRecords = async () => {
      try {
        const rows = await attendanceService.sessionRecords(selectedId);
        if (active) {
          setRecords(rows);
          setRecordsUpdatedAt(new Date());
        }
      } catch {
        // Keep the last good list when a poll fails.
      }
    };
    fetchRecords();
    const timer = window.setInterval(() => {
      if (selected?.is_open) fetchRecords();
    }, 5000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [selectedId, selected?.is_open]);

  // Refresh status once when the countdown reaches zero.
  useEffect(() => {
    if (!selected) return;
    if (remaining <= 0 && selected.is_open && expiredRef.current !== selected.id) {
      expiredRef.current = selected.id;
      load(selected.id);
    }
  }, [remaining, selected, load]);

  const handleCreate = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!form.title.trim()) {
      showToast('Enter a name for the service.', 'error');
      return;
    }
    if (!form.service_type_id) {
      showToast('Select a service type.', 'error');
      return;
    }
    const minutes = Number(form.expires_in_minutes);
    if (!Number.isFinite(minutes) || minutes < 5 || minutes > 720) {
      showToast('Duration must be between 5 and 720 minutes.', 'error');
      return;
    }
    setBusy('create');
    try {
      const session = await attendanceService.createSession({
        title: form.title.trim(),
        service_type_id: Number(form.service_type_id),
        session_date: form.session_date,
        expires_in_minutes: minutes,
      });
      setSessions((prev) => [session, ...prev.filter((item) => item.id !== session.id)]);
      setSelectedId(session.id);
      expiredRef.current = null;
      setForm((prev) => ({ ...prev, title: '' }));
      showToast('Service created. Share the QR code or check-in code now.', 'success');
      void load(session.id);
    } catch (err) {
      showToast(extractApiError(err, 'Unable to create the attendance session.'), 'error');
    } finally {
      setBusy(null);
    }
  };

  const handleRegenerate = async () => {
    if (!selected) return;
    const minutes = Number(regenMinutes);
    if (!Number.isFinite(minutes) || minutes < 5 || minutes > 720) {
      showToast('Duration must be between 5 and 720 minutes.', 'error');
      return;
    }
    setBusy('regenerate');
    try {
      const updated = await attendanceService.regenerateQr(selected.id, minutes);
      setSessions((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
      showToast('New QR code and check-in code generated.', 'success');
      expiredRef.current = null;
      void load(selected.id);
    } catch (err) {
      showToast(extractApiError(err, 'Unable to generate a new code.'), 'error');
    } finally {
      setBusy(null);
    }
  };

  const handleClose = async () => {
    if (!selected) return;
    if (!window.confirm('Close check-in for this service? Members cannot mark attendance after this.')) return;
    setBusy('close');
    try {
      const updated = await attendanceService.closeSession(selected.id);
      setSessions((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
      showToast('Check-in closed for this service.', 'success');
      void load(selected.id);
    } catch (err) {
      showToast(extractApiError(err, 'Unable to close check-in.'), 'error');
    } finally {
      setBusy(null);
    }
  };

  const downloadPdf = async () => {
    if (!selected) return;
    setBusy('pdf');
    try {
      const { blob, filename } = await attendanceService.downloadSessionPdf(selected.id);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      showToast('Attendance PDF downloaded.', 'success');
    } catch (err) {
      showToast(extractApiError(err, 'Could not download the attendance PDF.'), 'error');
    } finally {
      setBusy(null);
    }
  };

  const confirmDeleteSession = async () => {
    if (!deleteTarget) return;
    setDeleteBusy(true);
    try {
      await attendanceService.deleteSession(deleteTarget.id);
      const remaining = sessions.filter((item) => item.id !== deleteTarget.id);
      const next = remaining.find((item) => item.is_open) ?? remaining[0] ?? null;
      setSessions(remaining);
      setSelectedId(next?.id ?? null);
      setRecords([]);
      setRecordsUpdatedAt(null);
      setDeleteTarget(null);
      showToast('Attendance service deleted.', 'success');
      void load(next?.id);
    } catch (err) {
      showToast(extractApiError(err, 'Could not delete the attendance service.'), 'error');
    } finally {
      setDeleteBusy(false);
    }
  };

  const copyCode = async () => {
    if (!selected?.check_in_code) return;
    try {
      await navigator.clipboard.writeText(selected.check_in_code);
      showToast('Check-in code copied.', 'success');
    } catch {
      showToast('Could not copy. Select the code and copy it manually.', 'error');
    }
  };

  const downloadQr = () => {
    if (!qrDataUrl || !selected?.check_in_code) return;
    const link = document.createElement('a');
    link.href = qrDataUrl;
    link.download = `attendance-${selected.check_in_code}.png`;
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  if (loading) return <LoadingSkeleton rows={4} />;
  if (error) return <ErrorState message={error} onRetry={() => load()} />;

  return (
    <PageTransition>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
          <div>
            <p className="text-xs font-semibold tracking-[0.14em] uppercase text-[#0012D8]">Admin Tools</p>
            <h1 className="font-display text-2xl font-extrabold text-[#0B102E]">Attendance & QR</h1>
            <p className="text-sm text-[#475569] mt-1">
              Create a service, share its QR or code, and watch members arrive in real time.
            </p>
          </div>
          <a href="/dashboard/admin" className="text-sm font-semibold text-[#0012D8] hover:underline">
            Admin overview
          </a>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          <div className="xl:col-span-5 space-y-6">
            <section className="rounded-2xl border border-[#E2E5F2] bg-white p-5">
              <h2 className="font-display text-lg font-bold text-[#0B102E]">Create a service</h2>
              <form onSubmit={handleCreate} className="mt-4 space-y-3">
                <div>
                  <label htmlFor="session-title" className="block text-xs font-semibold text-[#0B102E] mb-1">
                    Service name
                  </label>
                  <input
                    id="session-title"
                    type="text"
                    required
                    maxLength={180}
                    placeholder="e.g. Sunday Celebration Service"
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#0012D8]/30"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="session-type" className="block text-xs font-semibold text-[#0B102E] mb-1">
                      Service type
                    </label>
                    <select
                      id="session-type"
                      required
                      value={form.service_type_id}
                      onChange={(e) => setForm({ ...form, service_type_id: e.target.value })}
                      className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm bg-white"
                    >
                      <option value="">Select type</option>
                      {serviceTypes.map((type) => (
                        <option key={type.id} value={type.id}>
                          {type.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="session-date" className="block text-xs font-semibold text-[#0B102E] mb-1">
                      Service date
                    </label>
                    <input
                      id="session-date"
                      type="date"
                      required
                      value={form.session_date}
                      onChange={(e) => setForm({ ...form, session_date: e.target.value })}
                      className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm"
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="session-duration" className="block text-xs font-semibold text-[#0B102E] mb-1">
                    Check-in duration (minutes)
                  </label>
                  <input
                    id="session-duration"
                    type="number"
                    min={5}
                    max={720}
                    required
                    value={form.expires_in_minutes}
                    onChange={(e) => setForm({ ...form, expires_in_minutes: e.target.value })}
                    className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm"
                  />
                  <p className="text-[11px] text-[#475569] mt-1">Between 5 and 720 minutes. Check-in stops when time runs out.</p>
                </div>
                <button
                  type="submit"
                  disabled={busy === 'create'}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#0012D8] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0B102E] disabled:opacity-60"
                >
                  <Plus className="h-4 w-4" />
                  {busy === 'create' ? 'Creating...' : 'Create service & QR'}
                </button>
              </form>
            </section>

            <section className="rounded-2xl border border-[#E2E5F2] bg-white p-5">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold text-[#0B102E]">Services</h2>
                <button
                  type="button"
                  onClick={() => load(selectedId ?? undefined)}
                  className="text-xs font-semibold text-[#0012D8] hover:underline"
                >
                  Refresh
                </button>
              </div>
              {sessions.length === 0 ? (
                <div className="mt-4">
                  <EmptyState title="No services yet" description="Create a service to generate its QR code." />
                </div>
              ) : (
                <ul className="mt-3 space-y-2 max-h-80 overflow-y-auto pr-1">
                  {sessions.map((session) => (
                    <li key={session.id}>
                      <button
                        type="button"
                        onClick={() => setSelectedId(session.id)}
                        className={`w-full text-left rounded-lg border px-3 py-2.5 transition-colors ${
                          session.id === selectedId
                            ? 'border-[#0012D8] bg-[#ECEEFF]'
                            : 'border-[#E2E5F2] bg-white hover:bg-[#F6F7FF]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-[#0B102E] truncate">{session.title}</span>
                          <span className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold capitalize ${STATUS_STYLES[session.status] || STATUS_STYLES.closed}`}>
                            {session.status}
                          </span>
                        </div>
                        <div className="mt-1 flex items-center justify-between gap-2 text-[11px] text-[#475569]">
                          <span className="truncate">
                            {session.service_type_name} · {session.session_date}
                          </span>
                          <span className="tabular-nums shrink-0">{session.total_present} present</span>
                        </div>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          <div className="xl:col-span-7 space-y-6">
            {!selected ? (
              <EmptyState
                title="Select or create a service"
                description="The QR code, check-in code and live attendee list appear here."
              />
            ) : (
              <>
                <section className="rounded-2xl border border-[#E2E5F2] bg-white p-5 space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <h2 className="font-display text-xl font-bold text-[#0B102E]">{selected.title}</h2>
                        <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold capitalize ${STATUS_STYLES[selected.status] || STATUS_STYLES.closed}`}>
                          {selected.status}
                        </span>
                      </div>
                      <p className="text-xs text-[#475569] mt-1">
                        {selected.service_type_name} · {selected.session_date}
                      </p>
                    </div>
                    {selected.status === 'open' && (
                      <div className="flex items-center gap-2 rounded-lg bg-emerald-50 px-3 py-2 text-emerald-800">
                        <Clock className="h-4 w-4" />
                        <div>
                          <p className="text-[10px] font-semibold uppercase tracking-wide">Closes in</p>
                          <p className="text-sm font-extrabold tabular-nums">{formatRemaining(remaining)}</p>
                        </div>
                      </div>
                    )}
                  </div>

                  {selected.status !== 'open' && (
                    <div className="rounded-lg border border-[#F3D9A4] bg-[#FFF8E8] px-4 py-3 text-sm text-[#6B4E12]">
                      Check-in is {selected.status}. Generate a new code below to open it again.
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div className="rounded-xl border border-[#E2E5F2] bg-[#F6F7FF] p-4 flex flex-col items-center justify-center min-h-[220px]">
                      {selected.check_in_code && qrDataUrl ? (
                        <>
                          <img
                            src={qrDataUrl}
                            alt={`QR code for ${selected.title}`}
                            className="h-44 w-44 rounded-lg border border-[#E2E5F2] bg-white p-2"
                          />
                          <p className="mt-2 text-[11px] text-[#475569] text-center">Members scan this with the in-app scanner.</p>
                          <button
                            type="button"
                            onClick={downloadQr}
                            className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[#0012D8] hover:underline"
                          >
                            <Download className="h-3.5 w-3.5" /> Download QR
                          </button>
                        </>
                      ) : (
                        <div className="text-center text-sm text-[#475569]">
                          <QrCode className="h-8 w-8 mx-auto mb-2 text-[#0012D8]" />
                          No check-in code available.
                        </div>
                      )}
                    </div>

                    <div className="space-y-3">
                      <div className="rounded-2xl border border-[#E2E5F2] bg-white p-4">
                        <p className="text-[11px] font-semibold uppercase tracking-wide text-[#475569]">Check-in code</p>
                        {selected.check_in_code ? (
                          <>
                            <p className="font-mono text-3xl font-extrabold tracking-[0.2em] text-[#0012D8] mt-1">
                              {selected.check_in_code}
                            </p>
                            <div className="mt-2 flex flex-wrap gap-2">
                              <button
                                type="button"
                                onClick={copyCode}
                                className="inline-flex items-center gap-1.5 rounded-md border border-[#CBD5E1] px-3 py-1.5 text-xs font-semibold text-[#0B102E] hover:bg-[#F6F7FF]"
                              >
                                <Copy className="h-3.5 w-3.5" /> Copy code
                              </button>
                            </div>
                            <p className="text-[11px] text-[#475569] mt-2">
                              Members without a camera can type this on their Attendance & QR page.
                            </p>
                          </>
                        ) : (
                          <p className="text-sm text-[#475569] mt-1">No code yet.</p>
                        )}
                      </div>

                      <div className="rounded-2xl border border-[#E2E5F2] bg-white p-4 space-y-2">
                        <label htmlFor="regen-minutes" className="block text-[11px] font-semibold uppercase tracking-wide text-[#475569]">
                          New code duration (minutes)
                        </label>
                        <div className="flex gap-2">
                          <input
                            id="regen-minutes"
                            type="number"
                            min={5}
                            max={720}
                            value={regenMinutes}
                            onChange={(e) => setRegenMinutes(e.target.value)}
                            className="w-24 rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm"
                          />
                          <button
                            type="button"
                            onClick={handleRegenerate}
                            disabled={busy === 'regenerate'}
                            className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs font-semibold text-[#0B102E] hover:bg-[#F6F7FF] disabled:opacity-60"
                          >
                            <RefreshCw className="h-3.5 w-3.5" />
                            {busy === 'regenerate' ? 'Generating...' : 'New code'}
                          </button>
                        </div>
                        {selected.status === 'open' && (
                          <button
                            type="button"
                            onClick={handleClose}
                            disabled={busy === 'close'}
                            className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#9F1239] px-3 py-2 text-xs font-semibold text-white hover:bg-[#7F0F2E] disabled:opacity-60"
                          >
                            <StopCircle className="h-3.5 w-3.5" />
                            {busy === 'close' ? 'Closing...' : 'Close check-in now'}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(selected)}
                          disabled={deleteBusy}
                          className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#E6B8C4] bg-white px-3 py-2 text-xs font-semibold text-[#9F1239] hover:bg-[#FCECEC] disabled:opacity-60"
                        >
                          <Trash2 className="h-3.5 w-3.5" /> Delete service
                        </button>
                      </div>
                    </div>
                  </div>
                </section>

                <section className="rounded-2xl border border-[#E2E5F2] bg-white p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Users className="h-4 w-4 text-[#0012D8]" />
                      <h2 className="font-display text-lg font-bold text-[#0B102E]">Present members</h2>
                      <span className="rounded-full bg-[#0012D8] px-2 py-0.5 text-[11px] font-bold text-white tabular-nums">
                        {records.length}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={downloadPdf}
                        disabled={busy === 'pdf'}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-semibold text-[#0012D8] hover:bg-[#F6F7FF] disabled:opacity-60"
                      >
                        <Download className="h-3.5 w-3.5" />
                        {busy === 'pdf' ? 'Preparing PDF...' : 'Download PDF'}
                      </button>
                      <div className="flex items-center gap-2 text-[11px] text-[#475569]">
                        {selected.is_open ? (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 font-semibold text-emerald-700">
                            <Radio className="h-3 w-3 animate-pulse" />
                            Live · updates every 5s
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 font-semibold text-slate-600">
                            <CheckCircle2 className="h-3 w-3" /> Final list
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  {recordsUpdatedAt && (
                    <p className="text-[11px] text-[#475569] mt-1">
                      Last updated {recordsUpdatedAt.toLocaleTimeString()}
                    </p>
                  )}

                  {records.length === 0 ? (
                    <div className="mt-4">
                      <EmptyState
                        title="No one has checked in yet"
                        description="New names appear here automatically as members scan the QR or enter the code."
                      />
                    </div>
                  ) : (
                    <div className="mt-4 overflow-x-auto">
                      <table className="w-full text-left text-sm min-w-[520px]">
                        <thead className="border-b border-[#E2E5F2] text-[11px] uppercase text-[#475569]">
                          <tr>
                            <th className="py-2 pr-3">Member</th>
                            <th className="py-2 pr-3">Family</th>
                            <th className="py-2 pr-3">Method</th>
                            <th className="py-2">Time</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#ECEEF8]">
                          {records.map((record) => (
                            <tr key={record.id}>
                              <td className="py-2.5 pr-3 font-medium text-[#0B102E]">
                                {record.member_name}
                                {record.member_email && (
                                  <span className="block text-[11px] font-normal text-[#475569]">{record.member_email}</span>
                                )}
                              </td>
                              <td className="py-2.5 pr-3 text-[#475569]">{record.family_name || '-'}</td>
                              <td className="py-2.5 pr-3 text-xs capitalize text-[#475569]">
                                {record.method.replace('_', ' ')}
                              </td>
                              <td className="py-2.5 text-xs tabular-nums text-[#475569]">
                                {new Date(record.checked_in_at).toLocaleTimeString()}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>
              </>
            )}
          </div>
        </div>

        <ConfirmDialog
          open={Boolean(deleteTarget)}
          title="Delete attendance service?"
          message={
            <>
              This permanently deletes <strong>{deleteTarget?.title}</strong> and its attendance records
              {deleteTarget ? ` (${deleteTarget.total_present})` : ''}. This action cannot be undone.
            </>
          }
          confirmLabel="Delete service"
          busy={deleteBusy}
          onConfirm={confirmDeleteSession}
          onClose={() => {
            if (!deleteBusy) setDeleteTarget(null);
          }}
        />
      </div>
    </PageTransition>
  );
}
