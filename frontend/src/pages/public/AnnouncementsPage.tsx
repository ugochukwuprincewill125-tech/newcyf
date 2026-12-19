import React, { useEffect, useState } from 'react';
import { PageTransition } from '../../components/common/MotionPrimitives';
import { Modal } from '../../components/ui/Modal';
import { EmptyState, ErrorState, LoadingSkeleton } from '../../components/ui/StateViews';
import { eventService } from '../../services/event.service';
import type { AnnouncementItem } from '../../types';

export function AnnouncementsPage() {
  const [items, setItems] = useState<AnnouncementItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<AnnouncementItem | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      setItems(await eventService.listAnnouncements());
    } catch {
      setError('Unable to load announcements.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  return (
    <PageTransition>
      <section className="pt-28 pb-12 bg-[#F5F8FC] border-b border-[#E3EAF3]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-semibold tracking-[0.16em] uppercase text-[#2456A4]">Fellowship Notices</p>
          <h1 className="font-display text-4xl sm:text-5xl font-extrabold text-[#17243A] mt-2">
            Announcements
          </h1>
          <p className="text-base text-[#526075] mt-3 max-w-2xl">
            Official schedules, service notices, and updates from CYF AVMCC leadership.
          </p>
        </div>
      </section>

      <section className="py-16 bg-white">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          {loading ? (
            <LoadingSkeleton rows={4} />
          ) : error ? (
            <ErrorState message={error} onRetry={load} />
          ) : items.length === 0 ? (
            <EmptyState title="No Announcements Yet" description="Check back soon for new fellowship updates." />
          ) : (
            <div className="divide-y divide-[#E3EAF3] border-y border-[#E3EAF3]">
              {items.map((item) => (
                <article key={item.id} className="py-7 space-y-2.5">
                  <div className="text-xs text-[#526075] flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-[#2456A4]">{item.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{new Date(item.publish_at).toLocaleDateString(undefined, { dateStyle: 'long' })}</span>
                    {item.target_family_name && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{item.target_family_name}</span>
                      </>
                    )}
                  </div>
                  <h2 className="font-display text-xl font-bold text-[#17243A]">{item.title}</h2>
                  <p className="text-sm text-[#526075] leading-relaxed">{item.summary}</p>
                  <button
                    type="button"
                    onClick={() => setSelected(item)}
                    className="text-sm font-semibold text-[#123B78] hover:text-[#2456A4] pt-1"
                  >
                    Read Full Notice
                  </button>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      <Modal open={Boolean(selected)} onClose={() => setSelected(null)} title={selected?.title || 'Announcement'}>
        {selected && (
          <div className="space-y-4">
            <div className="text-xs text-[#526075] flex items-center gap-2">
              <span className="font-semibold text-[#2456A4]">{selected.category}</span>
              <span aria-hidden="true">·</span>
              <span>{new Date(selected.publish_at).toLocaleDateString(undefined, { dateStyle: 'long' })}</span>
            </div>
            {selected.image_url && (
              <img src={selected.image_url} alt="" className="w-full max-h-64 rounded-lg object-cover" />
            )}
            <p className="text-sm text-[#17243A] leading-relaxed whitespace-pre-line">{selected.body}</p>
          </div>
        )}
      </Modal>
    </PageTransition>
  );
}
