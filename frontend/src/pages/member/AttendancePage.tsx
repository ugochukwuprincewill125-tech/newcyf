import React, { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { Camera, CheckCircle2, Download, QrCode, RefreshCw } from 'lucide-react';
import { PageTransition } from '../../components/common/MotionPrimitives';
import { EmptyState, ErrorState, LoadingSkeleton } from '../../components/ui/StateViews';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { attendanceService } from '../../services/attendance.service';
import { extractApiError } from '../../services/api';
import type { AttendanceSession } from '../../types';

export function AttendancePage() {
  const { isLeader } = useAuth();
  const { showToast } = useToast();

  const [sessions, setSessions] = useState<AttendanceSession[]>([]);
  const [history, setHistory] = useState<Array<{ id: number; session_title: string; session_date: string; method: string; checked_in_at: string }>>([]);
  const [qrTokenInput, setQrTokenInput] = useState('');
  const [qrPreviewMap, setQrPreviewMap] = useState<Record<number, string>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [cameraActive, setCameraActive] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const [sessList, hist] = await Promise.all([
        attendanceService.listSessions(),
        attendanceService.myHistory(),
      ]);
      setSessions(sessList);
      setHistory(hist as any);
      const previews: Record<number, string> = {};
      for (const s of sessList.slice(0, 4)) {
        previews[s.id] = await QRCode.toDataURL(s.qr_token, { width: 180, margin: 1, color: { dark: '#123B78', light: '#FFFFFF' } });
      }
      setQrPreviewMap(previews);
    } catch {
      setError('Unable to load attendance information.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const stopCamera = () => {
    if (videoRef.current?.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach((t) => t.stop());
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    return () => stopCamera();
  }, []);

  const startCameraScan = async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      showToast('Camera scanning is unavailable on this browser. Enter the service QR code token below.', 'error');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      setCameraActive(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      }, 50);

      // Use native BarcodeDetector if available
      const win = window as unknown as { BarcodeDetector?: new (opts: { formats: string[] }) => { detect: (v: HTMLVideoElement) => Promise<Array<{ rawValue: string }>> } };
      if (win.BarcodeDetector) {
        const detector = new win.BarcodeDetector({ formats: ['qr_code'] });
        const interval = setInterval(async () => {
          if (!videoRef.current || !videoRef.current.srcObject) {
            clearInterval(interval);
            return;
          }
          try {
            const codes = await detector.detect(videoRef.current);
            if (codes.length > 0 && codes[0].rawValue) {
              clearInterval(interval);
              stopCamera();
              setQrTokenInput(codes[0].rawValue);
              await submitCheckIn(codes[0].rawValue);
            }
          } catch {
            // ignore frame detection miss
          }
        }, 600);
      }
    } catch {
      showToast('Camera permission denied or unavailable. Enter the QR code token manually.', 'error');
    }
  };

  const submitCheckIn = async (tokenValue: string) => {
    setSubmitting(true);
    try {
      const res = await attendanceService.checkIn(tokenValue);
      showToast(res.detail, 'success');
      setQrTokenInput('');
      await load();
    } catch (err) {
      showToast(extractApiError(err), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleFormCheckIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!qrTokenInput.trim()) return;
    await submitCheckIn(qrTokenInput.trim());
  };

  const handleRegenerate = async (sessionId: number) => {
    try {
      await attendanceService.regenerateQr(sessionId, 60);
      showToast('Service QR code refreshed for 60 minutes.', 'success');
      await load();
    } catch (err) {
      showToast(extractApiError(err), 'error');
    }
  };

  const exportCsv = async (session: AttendanceSession) => {
    try {
      const rows = (await attendanceService.sessionRecords(session.id)) as Array<{ member_name: string; family_name: string | null; method: string; checked_in_at: string; }>;
      const csv = [
        'Member,Family,Method,Checked In At',
        ...rows.map((r) =>
          `"${r.member_name}","${r.family_name || ''}","${r.method}","${r.checked_in_at}"`
        ),
      ].join('\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `attendance-${session.session_date}-${session.id}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      showToast(extractApiError(err), 'error');
    }
  };

  if (loading) return <LoadingSkeleton rows={3} />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <PageTransition>
      <div className="space-y-8">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-[#17243A]">Attendance & QR Check-In</h1>
          <p className="text-sm text-[#526075] mt-1">
            Scan the active service QR code or enter the service check-in code validated by the server.
          </p>
        </div>

        {/* Member Check-In Panel */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 rounded-xl border border-[#E3EAF3] bg-white p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[#17243A]">Service Check-In</h2>
              <button
                type="button"
                onClick={cameraActive ? stopCamera : startCameraScan}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-[#E3EAF3] text-xs font-semibold text-[var(--family-muted,#123B78)] hover:bg-[var(--family-soft,#EAF1FB)]"
              >
                <Camera className="h-4 w-4" />
                {cameraActive ? 'Stop Camera' : 'Scan with Camera'}
              </button>
            </div>

            {cameraActive && (
              <div className="rounded-lg overflow-hidden border border-[#E3EAF3] bg-[#081D3A]">
                <video ref={videoRef} className="w-full h-56 object-cover" muted playsInline />
              </div>
            )}

            <form onSubmit={handleFormCheckIn} className="space-y-3">
              <label htmlFor="qr-token" className="block text-xs font-semibold text-[#17243A]">
                Service QR Code Token
              </label>
              <div className="flex gap-2">
                <input
                  id="qr-token"
                  type="text"
                  required
                  placeholder="e.g., CYF-..."
                  value={qrTokenInput}
                  onChange={(e) => setQrTokenInput(e.target.value)}
                  className="flex-1 rounded-lg border border-[#E3EAF3] px-3.5 py-2.5 text-sm font-mono"
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 rounded-lg text-[var(--family-contrast,#FFFFFF)] bg-[var(--family-color,#123B78)] text-sm font-semibold hover:brightness-95 disabled:opacity-60 whitespace-nowrap"
                >
                  {submitting ? 'Verifying...' : 'Check In'}
                </button>
              </div>
            </form>
          </div>

          {/* Active Service QR Display */}
          <div className="lg:col-span-6 rounded-xl border border-[#E3EAF3] bg-white p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-[#17243A]">Active Service Sessions</h2>
            {sessions.length === 0 ? (
              <EmptyState title="No Active Sessions" description="Service attendance sessions will appear here when opened by leadership." />
            ) : (
              <div className="space-y-4">
                {sessions.slice(0, 2).map((s) => (
                  <div key={s.id} className="rounded-lg border border-[#E3EAF3] bg-[var(--family-soft,#F5F8FC)] p-4 flex flex-col sm:flex-row items-start sm:items-center gap-4">
                    {qrPreviewMap[s.id] && (
                      <img
                        src={qrPreviewMap[s.id]}
                        alt={`QR code for ${s.title}`}
                        className="h-24 w-24 rounded-md border border-[#E3EAF3] bg-white p-1 shrink-0"
                      />
                    )}
                    <div className="flex-1 min-w-0 space-y-1">
                      <p className="font-semibold text-sm text-[#17243A]">{s.title}</p>
                      <p className="text-xs text-[#526075]">
                        {s.service_type_name} · {s.session_date} · <span className="tabular-nums">{s.total_present} present</span>
                      </p>
                      <p className="text-xs font-mono text-[var(--family-muted,#123B78)] break-all">
                        Token: {s.qr_token} {s.is_qr_expired ? '(Expired)' : ''}
                      </p>
                      <div className="pt-2 flex flex-wrap gap-2">
                        {!s.is_qr_expired && (
                          <button
                            type="button"
                            onClick={() => submitCheckIn(s.qr_token)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-[var(--family-contrast,#FFFFFF)] bg-[var(--family-color,#123B78)] text-xs font-semibold"
                          >
                            <QrCode className="h-3.5 w-3.5" />
                            Check In Now
                          </button>
                        )}
                        {isLeader && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleRegenerate(s.id)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[#E3EAF3] bg-white text-xs font-semibold text-[#17243A]"
                            >
                              <RefreshCw className="h-3.5 w-3.5" />
                              Refresh QR
                            </button>
                            <button
                              type="button"
                              onClick={() => exportCsv(s)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[#E3EAF3] bg-white text-xs font-semibold text-[#17243A]"
                            >
                              <Download className="h-3.5 w-3.5" />
                              Export CSV
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* My Attendance History */}
        <div className="rounded-xl border border-[#E3EAF3] bg-white p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-[#17243A]">My Attendance History</h2>
          {history.length === 0 ? (
            <EmptyState title="No Attendance Records Yet" description="Check in during Sunday or Midweek fellowship to record your attendance." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#E3EAF3] text-xs uppercase text-[#526075]">
                  <tr>
                    <th className="py-2.5 pr-4">Service</th>
                    <th className="py-2.5 pr-4">Date</th>
                    <th className="py-2.5 pr-4">Method</th>
                    <th className="py-2.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E3EAF3]">
                  {history.map((h) => (
                    <tr key={h.id}>
                      <td className="py-3 pr-4 font-medium text-[#17243A]">{h.session_title}</td>
                      <td className="py-3 pr-4 font-mono tabular-nums text-xs text-[#526075]">{h.session_date}</td>
                      <td className="py-3 pr-4 text-xs text-[#526075] capitalize">{h.method.replace('_', ' ')}</td>
                      <td className="py-3 text-xs font-semibold text-emerald-700 inline-flex items-center gap-1.5">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Present
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </PageTransition>
  );
}


