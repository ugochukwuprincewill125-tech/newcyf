import React, { useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import { Camera, CheckCircle2, Clock, QrCode } from 'lucide-react';
import { PageTransition } from '../../components/common/MotionPrimitives';
import { EmptyState, ErrorState, LoadingSkeleton } from '../../components/ui/StateViews';
import { useToast } from '../../context/ToastContext';
import { attendanceService, type AttendanceHistoryItem } from '../../services/attendance.service';
import { extractApiError } from '../../services/api';
import type { AttendanceSession } from '../../types';

export function AttendancePage() {
  const { showToast } = useToast();

  const [sessions, setSessions] = useState<AttendanceSession[]>([]);
  const [history, setHistory] = useState<AttendanceHistoryItem[]>([]);
  const [codeInput, setCodeInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [lastMarked, setLastMarked] = useState<string | null>(null);

  const [cameraActive, setCameraActive] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const scanTimerRef = useRef<number | null>(null);
  const submittingRef = useRef(false);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const [sessionList, historyList] = await Promise.all([
        attendanceService.listSessions(),
        attendanceService.myHistory(),
      ]);
      setSessions(sessionList);
      setHistory(historyList);
    } catch (err) {
      setError(extractApiError(err, 'Unable to load attendance information.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const stopCamera = () => {
    if (scanTimerRef.current) {
      window.clearInterval(scanTimerRef.current);
      scanTimerRef.current = null;
    }
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setCameraActive(false);
  };

  useEffect(() => () => stopCamera(), []);

  const submitCheckIn = async (rawCode: string) => {
    const code = rawCode.trim();
    if (!code) {
      setFormError('Enter the code shown by your leader.');
      return;
    }
    if (submittingRef.current) return;
    submittingRef.current = true;
    setSubmitting(true);
    setFormError(null);
    try {
      const response = await attendanceService.checkIn(code);
      const title = response?.record?.session_title || 'this service';
      setLastMarked(title);
      setCodeInput('');
      showToast(response?.detail || 'Attendance marked successfully.', 'success');
      await load();
    } catch (err) {
      const message = extractApiError(err, 'Unable to mark attendance. Please try again.');
      setFormError(message);
      showToast(message, 'error');
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  const startCameraScan = async () => {
    type BarcodeDetectorLike = {
      detect: (video: HTMLVideoElement) => Promise<Array<{ rawValue: string }>>;
    };
    // Chrome on Android, macOS and ChromeOS can decode QR codes natively.
    // Other browsers (Windows Chrome, Safari, Firefox) use the jsQR decoder below.
    const BarcodeDetectorCtor = (window as unknown as {
      BarcodeDetector?: new (options: { formats: string[] }) => BarcodeDetectorLike;
    }).BarcodeDetector;

    if (!navigator.mediaDevices?.getUserMedia) {
      showToast('This browser cannot open the camera. Type the code instead.', 'error');
      return;
    }
    if (!window.isSecureContext) {
      showToast('The camera needs a secure page. Open the site with https or on localhost.', 'error');
      return;
    }

    let detector: BarcodeDetectorLike | null = null;
    if (BarcodeDetectorCtor) {
      try {
        detector = new BarcodeDetectorCtor({ formats: ['qr_code'] });
      } catch {
        detector = null;
      }
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } },
      });
      streamRef.current = stream;
      setCameraActive(true);
      window.setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      }, 50);

      const canvas = document.createElement('canvas');
      const context = canvas.getContext('2d', { willReadFrequently: true });

      const readFrame = async (video: HTMLVideoElement): Promise<string> => {
        if (detector) {
          const codes = await detector.detect(video);
          return codes[0]?.rawValue || '';
        }
        if (!context || !video.videoWidth || !video.videoHeight) return '';
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        context.drawImage(video, 0, 0, canvas.width, canvas.height);
        const image = context.getImageData(0, 0, canvas.width, canvas.height);
        const result = jsQR(image.data, image.width, image.height, { inversionAttempts: 'attemptBoth' });
        return result?.data || '';
      };

      let reading = false;
      scanTimerRef.current = window.setInterval(async () => {
        const video = videoRef.current;
        if (!video || !video.srcObject || reading || submittingRef.current) return;
        reading = true;
        try {
          const value = await readFrame(video);
          if (value) {
            stopCamera();
            setCodeInput(value);
            await submitCheckIn(value);
          }
        } catch {
          // Ignore frames the decoder cannot read and keep scanning.
        } finally {
          reading = false;
        }
      }, 400);
    } catch (err) {
      const denied = err instanceof DOMException && (err.name === 'NotAllowedError' || err.name === 'SecurityError');
      showToast(
        denied
          ? 'Camera permission was denied. Allow camera access or type the code instead.'
          : 'Could not start the camera. Type the code instead.',
        'error',
      );
      stopCamera();
    }
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    await submitCheckIn(codeInput);
  };

  if (loading) return <LoadingSkeleton rows={3} />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  const checkedInSessionIds = new Set(history.map((item) => item.session));

  return (
    <PageTransition>
      <div className="space-y-8">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0B102E] tracking-tight">Attendance & QR Check-In</h1>
          <p className="text-sm text-slate-600 mt-1">
            Scan the service QR code or type the check-in code. Each service accepts one mark per member.
          </p>
        </div>

        {lastMarked && (
          <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
            <CheckCircle2 className="h-5 w-5 shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="font-semibold">You are marked present.</p>
              <p>Attendance recorded for {lastMarked}.</p>
            </div>
            <button
              type="button"
              onClick={() => setLastMarked(null)}
              className="text-xs font-semibold underline"
            >
              Dismiss
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 rounded-2xl border border-[#E2E5F2] bg-white p-6 space-y-4 shadow-[0_6px_20px_-14px_rgba(11,16,46,0.12)]">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-lg font-bold text-[#0B102E]">Mark attendance</h2>
              <button
                type="button"
                onClick={cameraActive ? stopCamera : startCameraScan}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-[#CBD5E1] text-xs font-semibold text-[#0012D8] hover:bg-[#ECEEFF] transition-colors"
              >
                <Camera className="h-4 w-4" />
                {cameraActive ? 'Stop camera' : 'Scan QR'}
              </button>
            </div>

            {cameraActive && (
              <div className="rounded-xl overflow-hidden border border-[#E2E5F2] bg-[#0B102E]">
                <video ref={videoRef} className="w-full h-56 object-cover" autoPlay muted playsInline />
                <p className="px-3 py-2 text-[11px] text-white/85">Point the camera at the QR code on the screen.</p>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3">
              <label htmlFor="check-in-code" className="block text-xs font-semibold text-[#0B102E]">
                Check-in code
              </label>
              <div className="flex gap-2">
                <input
                  id="check-in-code"
                  type="text"
                  inputMode="text"
                  autoCapitalize="characters"
                  autoComplete="off"
                  spellCheck={false}
                  maxLength={12}
                  placeholder="e.g. ABC123"
                  value={codeInput}
                  onChange={(e) => {
                    setCodeInput(e.target.value.toUpperCase());
                    setFormError(null);
                  }}
                  className="flex-1 rounded-xl border border-[#CBD5E1] px-3.5 py-2.5 text-lg font-mono tracking-widest uppercase focus:border-[#0012D8] focus:outline-none focus:ring-2 focus:ring-[#0012D8]/15"
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-primary px-5 py-2.5 disabled:opacity-60 whitespace-nowrap"
                >
                  {submitting ? 'Checking...' : 'Check in'}
                </button>
              </div>
              {formError && (
                <p role="alert" className="text-xs font-medium text-red-700">
                  {formError}
                </p>
              )}
              <p className="text-[11px] text-[#526075]">
                The code is 6 characters. It is shown by the admin or family leader for the current service.
              </p>
            </form>
          </div>

          <div className="lg:col-span-6 rounded-2xl border border-[#E2E5F2] bg-white p-6 space-y-4 shadow-[0_6px_20px_-14px_rgba(11,16,46,0.12)]">
            <div className="flex items-center gap-2">
              <QrCode className="h-4 w-4 text-[#0012D8]" />
              <h2 className="font-display text-lg font-bold text-[#0B102E]">Services open now</h2>
            </div>
            {sessions.length === 0 ? (
              <EmptyState
                title="No check-in is open"
                description="When a leader opens attendance for a service, it will appear here."
              />
            ) : (
              <ul className="space-y-3">
                {sessions.map((session) => {
                  const alreadyIn = checkedInSessionIds.has(session.id);
                  return (
                    <li
                      key={session.id}
                      className="rounded-xl border border-[#E2E5F2] bg-[#ECEEFF]/55 p-4 flex items-start justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-sm text-[#0B102E]">{session.title}</p>
                        <p className="text-xs text-slate-600 mt-0.5">
                          {session.service_type_name} · {session.session_date}
                        </p>
                        <p className="text-[11px] text-slate-500 mt-1 inline-flex items-center gap-1.5">
                          <Clock className="h-3 w-3" />
                          Check-in open · {session.total_present} present
                        </p>
                      </div>
                      {alreadyIn ? (
                        <span className="shrink-0 inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
                          <CheckCircle2 className="h-3 w-3" /> You are in
                        </span>
                      ) : (
                        <span className="shrink-0 rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-[#0012D8] border border-[#D7DCFF]">
                          Open
                        </span>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
            <p className="text-[11px] text-[#526075]">
              Ask your leader for the code if the QR code is not clear.
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-[#E2E5F2] bg-white p-6 space-y-4 shadow-[0_6px_20px_-14px_rgba(11,16,46,0.12)]">
          <h2 className="font-display text-lg font-bold text-[#0B102E]">My attendance history</h2>
          {history.length === 0 ? (
            <EmptyState
              title="No attendance records yet"
              description="Check in during a service to record your attendance."
            />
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
                  {history.map((item) => (
                    <tr key={item.id}>
                      <td className="py-3 pr-4 font-medium text-[#17243A]">{item.session_title}</td>
                      <td className="py-3 pr-4 font-mono tabular-nums text-xs text-[#526075]">{item.session_date}</td>
                      <td className="py-3 pr-4 text-xs text-[#526075] capitalize">{item.method.replace('_', ' ')}</td>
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
