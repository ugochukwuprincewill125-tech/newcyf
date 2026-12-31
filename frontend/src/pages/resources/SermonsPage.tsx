import React, { useEffect, useState } from 'react';
import { BookOpen, Clock, Play, Search } from 'lucide-react';
import { StaggerGroup, StaggerItem } from '../../components/common/MotionPrimitives';
import { Modal } from '../../components/ui/Modal';
import { EmptyState, ErrorState, LoadingSkeleton } from '../../components/ui/StateViews';
import { contentService } from '../../services/content.service';
import type { SermonItem } from '../../types';
import { getVideoPlayback, resolveImageUrl } from '../../utils/media';

export function SermonsPage() {
  const [sermons, setSermons] = useState<SermonItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [speaker, setSpeaker] = useState('All');
  const [active, setActive] = useState<SermonItem | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      setSermons(await contentService.listSermons());
    } catch {
      setError('Unable to load sermon library.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const speakers = ['All', ...Array.from(new Set(sermons.map((s) => s.speaker)))];
  const filtered = sermons.filter((s) => {
    const matchSpeaker = speaker === 'All' || s.speaker === speaker;
    const q = search.trim().toLowerCase();
    const matchSearch =
      !q ||
      s.title.toLowerCase().includes(q) ||
      s.scripture_references.toLowerCase().includes(q) ||
      s.series.toLowerCase().includes(q);
    return matchSpeaker && matchSearch;
  });

  return (
    <div className="bg-white text-[var(--color-ink)]">
      <section className="py-14 sm:py-16 bg-gradient-to-b from-[#ECEEFF] to-white border-b border-[var(--color-line-blue)]/70">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="section-kicker">Word Ministry</p>
          <h1 className="font-display text-4xl sm:text-5xl font-extrabold text-[var(--color-ink)] mt-2">
            Sermon Library
          </h1>
          <p className="text-base text-[var(--color-ink-muted)] mt-3 max-w-2xl leading-relaxed">
            Listen, reflect, and revisit biblical teachings shared across CYF AVMCC gatherings.
          </p>
          <div className="mt-8 flex flex-col sm:flex-row gap-4 sm:items-center justify-between">
            <div className="flex flex-wrap gap-2">
              {speakers.map((sp) => (
                <button
                  key={sp}
                  type="button"
                  onClick={() => setSpeaker(sp)}
                  className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
                    speaker === sp
                      ? 'bg-[var(--color-primary)] text-white shadow-sm'
                      : 'bg-white border border-[var(--color-line)] text-[var(--color-ink-muted)] hover:border-[var(--color-line-blue)] hover:text-[var(--color-primary)]'
                  }`}
                >
                  {sp}
                </button>
              ))}
            </div>
            <div className="relative w-full sm:w-72">
              <Search className="h-4 w-4 text-[var(--color-ink-subtle)] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search title or Scripture..."
                aria-label="Search sermons"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[var(--color-line)] bg-white text-sm text-[var(--color-ink)] focus:border-[var(--color-primary)] focus:outline-none"
              />
            </div>
          </div>
        </div>
      </section>

      <section className="py-14 sm:py-18 bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {loading ? (
            <LoadingSkeleton rows={3} />
          ) : error ? (
            <ErrorState message={error} onRetry={load} />
          ) : filtered.length === 0 ? (
            <EmptyState
              title="No Matching Sermons"
              description="Try another speaker filter or Scripture keyword."
            />
          ) : (
            <StaggerGroup className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filtered.map((s) => (
                <StaggerItem key={s.id}>
                  <article className="surface-card-interactive h-full p-6 flex flex-col justify-between space-y-5">
                    <div className="space-y-2.5">
                      <div className="text-xs font-medium text-[var(--color-ink-muted)] flex flex-wrap items-center gap-2">
                        <span className="font-bold text-[var(--color-primary)]">
                          {s.series || 'Fellowship Word'}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {new Date(s.sermon_date).toLocaleDateString(undefined, { dateStyle: 'medium' })}
                        </span>
                      </div>
                      <h2 className="font-display text-xl font-bold text-[var(--color-ink)]">{s.title}</h2>
                      <p className="text-xs font-bold text-[var(--color-ink-muted)]">{s.speaker}</p>
                      <p className="text-sm text-[var(--color-ink-muted)] leading-relaxed">{s.description}</p>
                    </div>
                    <div className="pt-4 border-t border-[var(--color-line)] flex items-center justify-between gap-3">
                      <div className="text-xs text-[var(--color-ink-muted)] space-y-1">
                        <div className="flex items-center gap-1.5">
                          <BookOpen className="h-3.5 w-3.5 text-[var(--color-primary)] shrink-0" />
                          <span>{s.scripture_references}</span>
                        </div>
                        <div className="flex items-center gap-1.5 tabular-nums">
                          <Clock className="h-3.5 w-3.5 text-[var(--color-primary)] shrink-0" />
                          <span>{s.duration_minutes} mins</span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActive(s)}
                        className="btn-primary px-4 py-2 text-xs"
                      >
                        <Play className="h-3.5 w-3.5" />
                        Study
                      </button>
                    </div>
                  </article>
                </StaggerItem>
              ))}
            </StaggerGroup>
          )}
        </div>
      </section>

      <Modal open={Boolean(active)} onClose={() => setActive(null)} title={active?.title || 'Sermon Notes'}>
        {active && (
          <div className="space-y-4">
            <div className="text-xs font-medium text-[var(--color-ink-muted)] flex flex-wrap items-center gap-2">
              <span className="font-bold text-[var(--color-primary)]">{active.speaker}</span>
              <span aria-hidden="true">·</span>
              <span>{active.scripture_references}</span>
              <span aria-hidden="true">·</span>
              <span>{active.duration_minutes} mins</span>
            </div>
            <p className="text-sm text-[var(--color-ink)] leading-relaxed">{active.description}</p>
            {active.audio_file || (active as { audio_url?: string }).audio_url ? (
              <div>
                <p className="text-xs font-bold text-[var(--color-ink-muted)] mb-1.5">Audio</p>
                <audio
                  controls
                  className="w-full"
                  src={String(active.audio_file || (active as { audio_url?: string }).audio_url)}
                />
              </div>
            ) : null}
            {active.image_url && (
              <img
                src={resolveImageUrl(active.image_url)}
                alt={active.title}
                className="w-full max-h-56 rounded-2xl object-cover"
              />
            )}
            {active.video_url ? (
              <div className="space-y-2.5">
                {getVideoPlayback(active.video_url)?.kind === 'embed' && (
                  <div className="aspect-video overflow-hidden rounded-2xl bg-black">
                    <iframe
                      src={getVideoPlayback(active.video_url)!.src}
                      title={active.title}
                      className="h-full w-full"
                      allow="accelerometer; encrypted-media; picture-in-picture"
                      allowFullScreen
                      loading="lazy"
                    />
                  </div>
                )}
                {getVideoPlayback(active.video_url)?.kind === 'file' && (
                  <video controls className="w-full rounded-2xl" src={active.video_url} />
                )}
                <a
                  href={active.video_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-primary px-4 py-2 text-xs inline-flex"
                >
                  Open Sermon Video
                </a>
              </div>
            ) : (
              !active.audio_file &&
              !(active as { audio_url?: string }).audio_url && (
                <p className="text-xs text-[var(--color-ink-muted)] bg-[var(--color-primary-tint)]/60 border border-[var(--color-line-blue)] rounded-xl p-3.5">
                  Audio/video recording link can be attached by an administrator in the Admin Console.
                </p>
              )
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
