import React, { useEffect, useState } from 'react';
import { BookOpen, Clock, Search, Play } from 'lucide-react';
import { PageTransition } from '../../components/common/MotionPrimitives';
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
    <PageTransition>
      <section className="pt-28 pb-12 bg-[#081D3A] text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-semibold tracking-[0.16em] uppercase text-[#EAF1FB]/75">Word Ministry</p>
          <h1 className="font-display text-4xl sm:text-5xl font-extrabold mt-2">Sermon Library</h1>
          <p className="text-base text-[#EAF1FB]/80 mt-3 max-w-2xl">
            Listen, reflect, and revisit biblical teachings shared across CYF AVMCC gatherings.
          </p>
          <div className="mt-8 flex flex-col sm:flex-row gap-4 sm:items-center justify-between">
            <div className="flex flex-wrap gap-2">
              {speakers.map((sp) => (
                <button
                  key={sp}
                  type="button"
                  onClick={() => setSpeaker(sp)}
                  className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                    speaker === sp ? 'bg-white text-[#123B78]' : 'bg-white/10 text-white/85 hover:bg-white/20'
                  }`}
                >
                  {sp}
                </button>
              ))}
            </div>
            <div className="relative w-full sm:w-72">
              <Search className="h-4 w-4 text-white/60 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search title or Scripture..."
                aria-label="Search sermons"
                className="w-full pl-9 pr-4 py-2 rounded-lg border border-white/20 bg-white/10 text-sm text-white placeholder:text-white/60"
              />
            </div>
          </div>
        </div>
      </section>

      <section className="py-16 bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {loading ? (
            <LoadingSkeleton rows={3} />
          ) : error ? (
            <ErrorState message={error} onRetry={load} />
          ) : filtered.length === 0 ? (
            <EmptyState title="No Matching Sermons" description="Try another speaker filter or Scripture keyword." />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filtered.map((s) => (
                <article key={s.id} className="rounded-xl border border-[#E3EAF3] bg-[#F5F8FC] p-6 flex flex-col justify-between space-y-4">
                  <div className="space-y-2.5">
                    <div className="text-xs text-[#526075] flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-[#2456A4]">{s.series || 'Fellowship Word'}</span>
                      <span aria-hidden="true">·</span>
                      <span>{new Date(s.sermon_date).toLocaleDateString(undefined, { dateStyle: 'medium' })}</span>
                    </div>
                    <h2 className="font-display text-xl font-bold text-[#17243A]">{s.title}</h2>
                    <p className="text-xs font-medium text-[#123B78]">{s.speaker}</p>
                    <p className="text-sm text-[#526075] leading-relaxed">{s.description}</p>
                  </div>
                  <div className="pt-4 border-t border-[#E3EAF3] flex items-center justify-between gap-3">
                    <div className="text-xs text-[#526075] space-y-0.5">
                      <div className="flex items-center gap-1.5">
                        <BookOpen className="h-3.5 w-3.5 text-[#123B78]" />
                        <span>{s.scripture_references}</span>
                      </div>
                      <div className="flex items-center gap-1.5 tabular-nums">
                        <Clock className="h-3.5 w-3.5 text-[#123B78]" />
                        <span>{s.duration_minutes} mins</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActive(s)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#123B78] text-white text-xs font-semibold hover:bg-[#081D3A]"
                    >
                      <Play className="h-3.5 w-3.5" />
                      Study
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      <Modal open={Boolean(active)} onClose={() => setActive(null)} title={active?.title || 'Sermon Notes'}>
        {active && (
          <div className="space-y-4">
            <div className="text-xs text-[#526075] flex flex-wrap items-center gap-2">
              <span className="font-semibold text-[#123B78]">{active.speaker}</span>
              <span aria-hidden="true">·</span>
              <span>{active.scripture_references}</span>
              <span aria-hidden="true">·</span>
              <span>{active.duration_minutes} mins</span>
            </div>
            <p className="text-sm text-[#17243A] leading-relaxed">{active.description}</p>
            {active.audio_file || (active as any).audio_url ? (
              <div>
                <p className="text-xs font-semibold text-[#526075] mb-1">Audio</p>
                <audio controls className="w-full" src={String((active as any).audio_file || (active as any).audio_url)} />
              </div>
            ) : null}
            {active.image_url && (
              <img src={resolveImageUrl(active.image_url)} alt="" className="w-full max-h-56 rounded-lg object-cover" />
            )}
            {active.video_url ? (
              <div className="space-y-2">
                {getVideoPlayback(active.video_url)?.kind === 'embed' && (
                  <div className="aspect-video overflow-hidden rounded-lg bg-black">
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
                  <video controls className="w-full rounded-lg" src={active.video_url} />
                )}
                <a
                  href={active.video_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#123B78] text-white text-xs font-semibold"
                >
                  Open Sermon Video
                </a>
              </div>
            ) : (
              !active.audio_file && !(active as any).audio_url && (
                <p className="text-xs text-[#526075] bg-[#F5F8FC] border border-[#E3EAF3] rounded-lg p-3">
                  Audio/video recording link can be attached by an administrator in the Admin Console.
                </p>
              )
            )}
          </div>
        )}
      </Modal>
    </PageTransition>
  );
}
