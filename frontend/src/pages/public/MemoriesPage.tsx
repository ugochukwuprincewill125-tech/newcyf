import React, { useEffect, useState } from 'react';
import { Play, Search } from 'lucide-react';
import { EditorialReveal } from '../../components/common/MotionPrimitives';
import { ImageWithFallback } from '../../components/common/ImageWithFallback';
import { Modal } from '../../components/ui/Modal';
import { EmptyState, ErrorState, LoadingSkeleton } from '../../components/ui/StateViews';
import { contentService } from '../../services/content.service';
import type { MediaAlbum } from '../../types';
import { buildResponsiveSrcSet, getVideoPlayback, resolveImageUrl, RESPONSIVE_SIZES } from '../../utils/media';

export function MemoriesPage() {
  const [albums, setAlbums] = useState<MediaAlbum[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [category, setCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [lightbox, setLightbox] = useState<{ url: string; caption: string; album: string; video?: boolean } | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      setAlbums(await contentService.listGalleryAlbums());
    } catch {
      setError('Unable to load fellowship memories.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const categories = ['All', ...Array.from(new Set(albums.map((a) => a.category)))];
  const filteredAlbums = albums.filter((a) => {
    const matchCat = category === 'All' || a.category === category;
    const q = search.trim().toLowerCase();
    const matchQuery = !q || a.title.toLowerCase().includes(q) || a.description.toLowerCase().includes(q);
    return matchCat && matchQuery;
  });

  return (
    <div className="bg-white text-[var(--color-ink)]">
      <section className="py-14 sm:py-16 bg-gradient-to-b from-[#ECEEFF] to-white border-b border-[var(--color-line-blue)]/70">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="section-kicker">Media Archive</p>
          <h1 className="font-display text-4xl sm:text-5xl font-extrabold text-[var(--color-ink)] mt-2">
            Memories &amp; Gallery
          </h1>
          <p className="text-base text-[var(--color-ink-muted)] mt-3 max-w-2xl leading-relaxed">
            Moments of worship, retreats, conferences, Youth Week, and everyday fellowship across CYF AVMCC.
          </p>

          <div className="mt-8 flex flex-col sm:flex-row gap-4 sm:items-center justify-between">
            <div className="flex flex-wrap gap-2">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
                    category === cat
                      ? 'bg-[var(--color-primary)] text-white shadow-sm'
                      : 'bg-white border border-[var(--color-line)] text-[var(--color-ink-muted)] hover:border-[var(--color-line-blue)] hover:text-[var(--color-primary)]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
            <div className="relative w-full sm:w-72">
              <Search className="h-4 w-4 text-[var(--color-ink-subtle)] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search albums..."
                aria-label="Search media albums"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[var(--color-line)] bg-white text-sm text-[var(--color-ink)] focus:border-[var(--color-primary)] focus:outline-none"
              />
            </div>
          </div>
        </div>
      </section>

      <section className="py-14 sm:py-18 bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-16">
          {loading ? (
            <LoadingSkeleton rows={3} />
          ) : error ? (
            <ErrorState message={error} onRetry={load} />
          ) : filteredAlbums.length === 0 ? (
            <EmptyState title="No Matching Albums" description="Try another category or search term." />
          ) : (
            filteredAlbums.map((album) => (
              <EditorialReveal key={album.id} className="space-y-6">
                <div className="border-b border-[var(--color-line)] pb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-[var(--color-primary)]">
                      {album.category}
                    </p>
                    <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[var(--color-ink)] mt-1">
                      {album.title}
                    </h2>
                    {album.description && (
                      <p className="text-sm text-[var(--color-ink-muted)] mt-1.5">{album.description}</p>
                    )}
                  </div>
                  <span className="text-xs font-semibold text-[var(--color-ink-subtle)] tabular-nums shrink-0">
                    {album.items.length} media items
                  </span>
                </div>

                <div className="columns-1 sm:columns-2 lg:columns-3 gap-5 space-y-5">
                  {album.items.map((item, idx) => {
                    const isVideo = item.media_type === 'video';
                    const rawUrl = item.url || (item as { file?: string }).file || '';
                    const imgUrl = isVideo ? rawUrl : resolveImageUrl(rawUrl, { width: 640 });
                    const imgSrcSet = isVideo ? undefined : buildResponsiveSrcSet(rawUrl, [360, 640, 960]);
                    if (!imgUrl) return null;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() =>
                          setLightbox({
                            url: rawUrl,
                            caption: item.caption,
                            album: album.title,
                            video: isVideo,
                          })
                        }
                        className="text-left group relative block w-full break-inside-avoid rounded-2xl overflow-hidden border border-[var(--color-line)] bg-[var(--color-primary-tint)] shadow-sm cursor-zoom-in"
                      >
                        {isVideo ? (
                          <div className="aspect-[16/10] flex flex-col items-center justify-center bg-gradient-to-br from-[#0012D8] to-[#0106B7] text-white gap-2">
                            <span className="h-12 w-12 rounded-full bg-white/20 flex items-center justify-center">
                              <Play className="h-5 w-5 fill-white text-white ml-0.5" />
                            </span>
                            <span className="text-xs font-semibold">Play video</span>
                          </div>
                        ) : (
                          <img
                            src={imgUrl}
                            srcSet={imgSrcSet}
                            sizes={imgSrcSet ? RESPONSIVE_SIZES.gallery : undefined}
                            alt={item.caption || `${album.title} image`}
                            loading="lazy"
                            decoding="async"
                            referrerPolicy="no-referrer"
                            className={`w-full object-cover object-top cyf-img-shimmer transition-transform duration-500 group-hover:scale-105 ${
                              idx % 3 === 0 ? 'aspect-[4/5]' : idx % 3 === 1 ? 'aspect-[4/3]' : 'aspect-square'
                            }`}
                          />
                        )}
                        <div className="absolute inset-x-0 bottom-0 p-4 bg-gradient-to-t from-[#0B102E]/80 via-[#0B102E]/30 to-transparent opacity-95 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity duration-300">
                          <p className="text-xs font-semibold text-white truncate">
                            {item.caption || album.title}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </EditorialReveal>
            ))
          )}
        </div>
      </section>

      <Modal
        open={Boolean(lightbox)}
        onClose={() => setLightbox(null)}
        title={lightbox?.album || 'Photo View'}
        maxWidth="max-w-3xl"
      >
        {lightbox && (
          <div className="space-y-3">
            <div className="rounded-2xl overflow-hidden border border-[var(--color-line)] bg-[var(--color-primary-tint)]">
              {lightbox.video ? (
                (() => {
                  const playback = getVideoPlayback(lightbox.url);
                  if (playback?.kind === 'embed') {
                    return (
                      <div className="aspect-video bg-black">
                        <iframe
                          src={playback.src}
                          title={lightbox.caption || lightbox.album}
                          className="h-full w-full"
                          allow="encrypted-media; picture-in-picture"
                          allowFullScreen
                          loading="lazy"
                        />
                      </div>
                    );
                  }
                  if (playback?.kind === 'file' || (playback && lightbox.url.includes('/media/'))) {
                    return <video controls className="w-full max-h-[65vh]" src={lightbox.url} />;
                  }
                  return (
                    <a
                      href={lightbox.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block p-6 text-center text-sm font-semibold text-[var(--color-primary)] underline"
                    >
                      Open video
                    </a>
                  );
                })()
              ) : (
                <ImageWithFallback
                  src={lightbox.url}
                  alt={lightbox.caption || lightbox.album}
                  widths={[640, 1024, 1400]}
                  sizes="(max-width: 1023px) 100vw, 896px"
                  defaultWidth={1200}
                  className="w-full max-h-[65vh] object-contain"
                />
              )}
            </div>
            {lightbox.caption && (
              <p className="text-sm text-[var(--color-ink-muted)]">{lightbox.caption}</p>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
