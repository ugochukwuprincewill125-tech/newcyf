import React, { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { StaggerGroup, StaggerItem } from '../../components/common/MotionPrimitives';
import { ImageWithFallback } from '../../components/common/ImageWithFallback';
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
    <div className="bg-white text-[var(--color-ink)]">
      <section className="py-14 sm:py-16 bg-gradient-to-b from-[#ECEEFF] to-white border-b border-[var(--color-line-blue)]/70">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="section-kicker">Fellowship Notices</p>
          <h1 className="font-display text-4xl sm:text-5xl font-extrabold text-[var(--color-ink)] mt-2">
            Announcements
          </h1>
          <p className="text-base text-[var(--color-ink-muted)] mt-3 max-w-2xl leading-relaxed">
            Official schedules, service notices, and updates from CYF AVMCC leadership.
          </p>
        </div>
      </section>

      <section className="py-14 sm:py-18 bg-white">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          {loading ? (
            <LoadingSkeleton rows={4} />
          ) : error ? (
            <ErrorState message={error} onRetry={load} />
          ) : items.length === 0 ? (
            <EmptyState
              title="No Announcements Yet"
              description="Check back soon for new fellowship updates."
            />
          ) : (
            <StaggerGroup className="space-y-4">
              {items.map((item) => (
                <StaggerItem key={item.id}>
                  <article className="surface-card-interactive p-6 sm:p-7 space-y-2.5">
                    <div className="text-xs font-medium text-[var(--color-ink-muted)] flex flex-wrap items-center gap-2">
                      <span className="font-bold text-[var(--color-primary)]">{item.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {new Date(item.publish_at).toLocaleDateString(undefined, { dateStyle: 'long' })}
                      </span>
                      {item.target_family_name && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{item.target_family_name}</span>
                        </>
                      )}
                    </div>
                    <h2 className="font-display text-xl font-bold text-[var(--color-ink)]">{item.title}</h2>
                    <p className="text-sm text-[var(--color-ink-muted)] leading-relaxed">{item.summary}</p>
                    <button
                      type="button"
                      onClick={() => setSelected(item)}
                      className="inline-flex items-center gap-1.5 text-sm font-bold text-[var(--color-primary)] hover:text-[var(--color-primary-hover)] pt-1"
                    >
                      Read full notice
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </article>
                </StaggerItem>
              ))}
            </StaggerGroup>
          )}
        </div>
      </section>

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.title || 'Announcement'}
      >
        {selected && (
          <div className="space-y-4">
            <div className="text-xs font-medium text-[var(--color-ink-muted)] flex items-center gap-2">
              <span className="font-bold text-[var(--color-primary)]">{selected.category}</span>
              <span aria-hidden="true">·</span>
              <span>
                {new Date(selected.publish_at).toLocaleDateString(undefined, { dateStyle: 'long' })}
              </span>
            </div>
            {selected.image_url && (
              <ImageWithFallback
                src={selected.image_url}
                alt={selected.title}
                widths={[480, 768, 1024]}
                sizes="(max-width: 767px) 100vw, 640px"
                defaultWidth={768}
                className="w-full max-h-64 rounded-2xl object-cover"
              />
            )}
            <p className="text-sm text-[var(--color-ink)] leading-relaxed whitespace-pre-line">
              {selected.body}
            </p>
          </div>
        )}
      </Modal>
    </div>
  );
}
