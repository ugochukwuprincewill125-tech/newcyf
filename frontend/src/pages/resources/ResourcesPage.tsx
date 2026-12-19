import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Download, Eye, FileText, Search } from 'lucide-react';
import { PageTransition } from '../../components/common/MotionPrimitives';
import { Modal } from '../../components/ui/Modal';
import { EmptyState, ErrorState, LoadingSkeleton } from '../../components/ui/StateViews';
import { contentService } from '../../services/content.service';
import type { ResourceItem } from '../../types';

export function ResourcesPage() {
  const [items, setItems] = useState<ResourceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [category, setCategory] = useState('all');
  const [search, setSearch] = useState('');
  const [previewItem, setPreviewItem] = useState<ResourceItem | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      setItems(await contentService.listResources());
    } catch {
      setError('Unable to load resources.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleDownload = async (item: ResourceItem) => {
    try {
      await contentService.recordResourceDownload(item.id);
      setItems((prev) => prev.map((x) => (x.id === item.id ? { ...x, download_count: (x.download_count || 0) + 1 } : x)));
    } catch {
      // ignore count failure
    }
    const fileUrl = (item as any).file_url || item.file;
    const extLink = (item as any).external_link;
    if (fileUrl) {
      window.open(String(fileUrl), '_blank', 'noopener,noreferrer');
      return;
    }
    if (extLink) {
      window.open(String(extLink), '_blank', 'noopener,noreferrer');
      return;
    }
    try {
      const { blob, filename } = await contentService.downloadResourceText(item.id);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch {
      alert('No downloadable copy is available for this resource.');
    }
  };

  const filtered = items.filter((item) => {
    const matchCat = category === 'all' || item.category === category;
    const q = search.trim().toLowerCase();
    const matchSearch = !q || item.title.toLowerCase().includes(q) || item.description.toLowerCase().includes(q);
    return matchCat && matchSearch;
  });

  return (
    <PageTransition>
      <section className="pt-28 pb-12 bg-[#F5F8FC] border-b border-[#E3EAF3]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold tracking-[0.16em] uppercase text-[#2456A4]">Study & Bulletins</p>
              <h1 className="font-display text-4xl sm:text-5xl font-extrabold text-[#17243A] mt-2">
                Resources & Bulletins
              </h1>
              <p className="text-base text-[#526075] mt-3 max-w-2xl">
                Preview and download weekly bulletins, discipleship study guides, and CYF handbooks.
              </p>
            </div>
            <Link to="/sermons" className="text-sm font-bold text-[#123B78] hover:underline whitespace-nowrap">
              Open Sermon Library
            </Link>
          </div>

          <div className="mt-8 flex flex-col sm:flex-row gap-4 sm:items-center justify-between">
            <div className="flex flex-wrap gap-2">
              {[
                { key: 'all', label: 'All Resources' },
                { key: 'bulletin', label: 'Bulletins' },
                { key: 'study', label: 'Study Materials' },
                { key: 'document', label: 'Documents' },
                { key: 'fellowship', label: 'Fellowship' },
              ].map((c) => (
                <button
                  key={c.key}
                  type="button"
                  onClick={() => setCategory(c.key)}
                  className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                    category === c.key
                      ? 'bg-[#123B78] text-white'
                      : 'bg-white border border-[#E3EAF3] text-[#526075] hover:text-[#123B78]'
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>
            <div className="relative w-full sm:w-72">
              <Search className="h-4 w-4 text-[#526075] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search resources..."
                aria-label="Search resources"
                className="w-full pl-9 pr-4 py-2 rounded-lg border border-[#E3EAF3] bg-white text-sm"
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
            <EmptyState title="No Resources Match" description="Try another category or keyword." />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filtered.map((item) => (
                <div key={item.id} className="rounded-xl border border-[#E3EAF3] bg-white p-6 flex flex-col justify-between space-y-5">
                  <div>
                    <div className="flex items-center justify-between text-xs text-[#526075]">
                      <span className="font-semibold text-[#2456A4] capitalize">{item.category}</span>
                      <span className="tabular-nums">{item.download_count} downloads</span>
                    </div>
                    <div className="mt-3 flex items-start gap-3">
                      <FileText className="h-5 w-5 text-[#123B78] shrink-0 mt-0.5" />
                      <h2 className="font-display text-lg font-bold text-[#17243A]">{item.title}</h2>
                    </div>
                    <p className="text-sm text-[#526075] mt-2 leading-relaxed">{item.description}</p>
                  </div>
                  <div className="pt-4 border-t border-[#E3EAF3] flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setPreviewItem(item)}
                      className="flex-1 inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-[#E3EAF3] text-xs font-semibold text-[#17243A] hover:bg-[#F5F8FC] transition-colors"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      View
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDownload(item)}
                      className="flex-1 inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-[#123B78] text-xs font-semibold text-white hover:bg-[#081D3A] transition-colors"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Download
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      <Modal open={Boolean(previewItem)} onClose={() => setPreviewItem(null)} title={previewItem?.title || 'Document Preview'} maxWidth="max-w-2xl">
        {previewItem && (
          <div className="space-y-4">
            <p className="text-sm text-[#526075]">{previewItem.description}</p>
            <div className="rounded-lg border border-[#E3EAF3] bg-[#F5F8FC] p-5 font-mono text-xs text-[#17243A] whitespace-pre-wrap leading-relaxed">
              {previewItem.preview_text || 'Preview text unavailable for this file.'}
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => handleDownload(previewItem)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#123B78] text-white text-xs font-semibold hover:bg-[#081D3A]"
              >
                <Download className="h-4 w-4" />
                Download Copy
              </button>
            </div>
          </div>
        )}
      </Modal>
    </PageTransition>
  );
}
