import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, Check } from 'lucide-react';
import { PageTransition } from '../../components/common/MotionPrimitives';
import { EmptyState, ErrorState, LoadingSkeleton } from '../../components/ui/StateViews';
import { useToast } from '../../context/ToastContext';
import { contentService } from '../../services/content.service';
import { extractApiError } from '../../services/api';
import type { NotificationItem } from '../../types';

export function NotificationsPage() {
  const { showToast } = useToast();
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [prefs, setPrefs] = useState({
    email_events: true,
    email_announcements: true,
    email_celebrations: true,
    email_games: false,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const [notifs, p] = await Promise.all([
        contentService.listNotifications(),
        contentService.getNotificationPrefs(),
      ]);
      setItems(notifs);
      setPrefs({
        email_events: Boolean(p.email_events),
        email_announcements: Boolean(p.email_announcements),
        email_celebrations: Boolean(p.email_celebrations),
        email_games: Boolean(p.email_games),
      });
    } catch (err) {
      setError(extractApiError(err, 'Unable to load notifications.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const markRead = async (id: number) => {
    try {
      await contentService.markNotificationRead(id);
      setItems((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: 1 } : n)));
    } catch (err) {
      showToast(extractApiError(err, 'Could not mark this notification as read.'), 'error');
    }
  };

  const togglePref = async (key: keyof typeof prefs) => {
    const previous = prefs;
    const next = { ...prefs, [key]: !prefs[key] };
    setPrefs(next);
    try {
      await contentService.updateNotificationPrefs(next);
      showToast('Notification preferences updated.', 'success');
    } catch (err) {
      setPrefs(previous);
      showToast(extractApiError(err, 'Could not update notification preferences.'), 'error');
    }
  };

  if (loading) return <LoadingSkeleton rows={3} />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <PageTransition>
      <div className="space-y-6">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0B102E] tracking-tight">Notifications & Preferences</h1>
          <p className="text-sm text-slate-600 mt-1">Stay updated on events, family updates, attendance, and celebrations.</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 space-y-3">
            {items.length === 0 ? (
              <EmptyState title="All Caught Up" description="New fellowship notifications will appear here." />
            ) : (
              items.map((n) => (
                <div
                  key={n.id}
                  className={`rounded-xl border p-5 flex items-start justify-between gap-4 ${
                    n.is_read ? 'border-[#E3EAF3] bg-white' : 'border-[var(--family-color,#0012D8)]/30 bg-[var(--family-soft,#ECEEFF)]/40'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-xs text-[#526075]">
                      <Bell className="h-3.5 w-3.5 text-[var(--family-muted,#0012D8)]" />
                      <span className="capitalize font-semibold text-[#0012D8]">{n.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{new Date(n.created_at).toLocaleDateString()}</span>
                    </div>
                    <h3 className="font-semibold text-sm text-[#17243A]">{n.title}</h3>
                    <p className="text-sm text-[#526075]">{n.message}</p>
                    {n.action_url && (
                      <Link to={n.action_url} className="text-xs font-semibold text-[var(--family-muted,#0012D8)] hover:underline inline-block pt-1">
                        Open link
                      </Link>
                    )}
                  </div>
                  {!n.is_read && (
                    <button
                      type="button"
                      onClick={() => markRead(n.id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#E3EAF3] bg-white text-xs font-semibold text-[var(--family-muted,#0012D8)] shrink-0"
                    >
                      <Check className="h-3.5 w-3.5" />
                      Mark Read
                    </button>
                  )}
                </div>
              ))
            )}
          </div>

          <div className="lg:col-span-4 rounded-2xl border border-[#E2E5F2] bg-white p-6 space-y-4 self-start shadow-[0_6px_20px_-14px_rgba(11,16,46,0.12)]">
            <h2 className="font-display text-lg font-bold text-[#0B102E]">Email Preferences</h2>
            <div className="space-y-3 text-sm">
              {[
                { key: 'email_events' as const, label: 'Event reminders' },
                { key: 'email_announcements' as const, label: 'Fellowship announcements' },
                { key: 'email_celebrations' as const, label: 'Birthday & anniversary reminders' },
                { key: 'email_games' as const, label: 'Weekly Bible game challenges' },
              ].map((item) => (
                <label key={item.key} className="flex items-center justify-between gap-3 py-1.5">
                  <span className="text-[#17243A]">{item.label}</span>
                  <input
                    type="checkbox"
                    checked={prefs[item.key]}
                    onChange={() => togglePref(item.key)}
                    className="h-4 w-4 accent-[#0012D8]"
                  />
                </label>
              ))}
            </div>
          </div>
        </div>
      </div>
    </PageTransition>
  );
}

