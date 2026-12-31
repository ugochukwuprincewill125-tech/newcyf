import React, { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { PageTransition } from '../../components/common/MotionPrimitives';
import { ImageWithFallback } from '../../components/common/ImageWithFallback';
import { Modal } from '../../components/ui/Modal';
import { EmptyState, ErrorState, LoadingSkeleton } from '../../components/ui/StateViews';
import { contentService } from '../../services/content.service';
import type { MediaAlbum } from '../../types';
import { getVideoPlayback, resolveImageUrl } from '../../utils/media';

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
    <PageTransition>
      <section className="pt-28 pb-12 bg-[#F5F8FC] border-b border-[#E3EAF3]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-semibold tracking-[0.16em] uppercase text-[#2456A4]">Media Archive</p>
          <h1 className="font-display text-4xl sm:text-5xl font-extrabold text-[#17243A] mt-2">
            Memories & Gallery
          </h1>
          <p className="text-base text-[#526075] mt-3 max-w-2xl">
            Moments of worship, retreats, conferences, Youth Week, and everyday fellowship across CYF AVMCC.
          </p>

          <div className="mt-8 flex flex-col sm:flex-row gap-4 sm:items-center justify-between">
            <div className="flex flex-wrap gap-2">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                    category === cat
                      ? 'bg-[#123B78] text-white'
                      : 'bg-white border border-[#E3EAF3] text-[#526075] hover:text-[#123B78]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
            <div className="relative w-full sm:w-72">
              <Search className="h-4 w-4 text-[#526075] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search albums..."
                aria-label="Search media albums"
                className="w-full pl-9 pr-4 py-2 rounded-lg border border-[#E3EAF3] bg-white text-sm"
              />
            </div>
          </div>
        </div>
      </section>

      <section className="py-16 bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-16">
          {loading ? (
            <LoadingSkeleton rows={3} />
          ) : error ? (
            <ErrorState message={error} onRetry={load} />
          ) : filteredAlbums.length === 0 ? (
            <EmptyState title="No Matching Albums" description="Try another category or search term." />
          ) : (
            filteredAlbums.map((album) => (
              <div key={album.id} className="space-y-5">
                <div className="border-b border-[#E3EAF3] pb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold text-[#2456A4]">{album.category}</p>
                    <h2 className="font-display text-2xl font-bold text-[#17243A] mt-1">{album.title}</h2>
                    <p className="text-sm text-[#526075] mt-1">{album.description}</p>
                  </div>
                  <span className="text-xs text-[#526075] tabular-nums">{album.items.length} media items</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-5">
                  {album.items.map((item, idx) => {
                    const isVideo = item.media_type === 'video';
                    const imgUrl = isVideo
                      ? (item.url || (item as any).file || '')
                      : resolveImageUrl(item.url || (item as any).file || '');
                    if (!imgUrl) return null;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setLightbox({ url: imgUrl, caption: item.caption, album: album.title, video: isVideo })}
                        className={`text-left group relative rounded-xl overflow-hidden border border-[#E3EAF3] bg-[#F5F8FC] ${
                          idx === 0 ? 'lg:col-span-7 aspect-[16/10]' : 'lg:col-span-5 aspect-[4/3]'
                        }`}
                      >
                        {isVideo ? (
                          <div className="flex h-full w-full items-center justify-center bg-[#0B1E3F] text-white">
                            <span className="rounded-full border border-white/40 px-4 py-2 text-sm font-semibold">▶ Play video</span>
                          </div>
                        ) : (
                          <img
                            src={imgUrl}
                            alt={item.caption || `${album.title} image`}
                            loading="lazy"
                            decoding="async"
                            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                        )}
                        <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-black/70 to-transparent">
                          <p className="text-xs text-white truncate">{item.caption || album.title}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      <Modal open={Boolean(lightbox)} onClose={() => setLightbox(null)} title={lightbox?.album || 'Photo View'} maxWidth="max-w-3xl">
        {lightbox && (
          <div className="space-y-3">
            <div className="rounded-lg overflow-hidden border border-[#E3EAF3] bg-[#F5F8FC]">
              {lightbox.video ? (
                (() => {
                  const playback = getVideoPlayback(lightbox.url);
                  if (playback?.kind === 'embed') {
                    return <div className="aspect-video bg-black"><iframe src={playback.src} title={lightbox.caption || lightbox.album} className="h-full w-full" allow="encrypted-media; picture-in-picture" allowFullScreen loading="lazy" /></div>;
                  }
                  if (playback?.kind === 'file' || (playback && lightbox.url.includes('/media/'))) {
                    return <video controls className="w-full max-h-[65vh]" src={lightbox.url} />;
                  }
                  return <a href={lightbox.url} target="_blank" rel="noopener noreferrer" className="block p-6 text-center text-sm font-semibold text-[#123B78] underline">Open video</a>;
                })()
              ) : (
                <ImageWithFallback src={lightbox.url} alt={lightbox.caption} className="w-full max-h-[65vh] object-contain" />
              )}
            </div>
            <p className="text-sm text-[#526075]">{lightbox.caption}</p>
          </div>
        )}
      </Modal>
    </PageTransition>
  );
}
