import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Download, Eye, FileText, Search } from 'lucide-react';
import { StaggerGroup, StaggerItem } from '../../components/common/MotionPrimitives';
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
      setItems((prev) =>
        prev.map((x) => (x.id === item.id ? { ...x, download_count: (x.download_count || 0) + 1 } : x))
      );
    } catch {
      // ignore count failure
    }
    const fileUrl = (item as { file_url?: string }).file_url || item.file;
    const extLink = (item as { external_link?: string }).external_link;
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
    const matchSearch =
      !q || item.title.toLowerCase().includes(q) || item.description.toLowerCase().includes(q);
    return matchCat && matchSearch;
  });

  return (
    <div className="bg-white text-[var(--color-ink)]">
      <section className="py-14 sm:py-16 bg-gradient-to-b from-[#ECEEFF] to-white border-b border-[var(--color-line-blue)]/70">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <p className="section-kicker">Study &amp; Bulletins</p>
              <h1 className="font-display text-4xl sm:text-5xl font-extrabold text-[var(--color-ink)] mt-2">
                Resources &amp; Bulletins
              </h1>
              <p className="text-base text-[var(--color-ink-muted)] mt-3 max-w-2xl leading-relaxed">
                Preview and download weekly bulletins, discipleship study guides, and CYF handbooks.
              </p>
            </div>
            <Link
              to="/sermons"
              className="inline-flex items-center gap-1.5 text-sm font-bold text-[var(--color-primary)] hover:text-[var(--color-primary-hover)] whitespace-nowrap"
            >
              Open Sermon Library
              <ArrowRight className="h-4 w-4" />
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
                  className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
                    category === c.key
                      ? 'bg-[var(--color-primary)] text-white shadow-sm'
                      : 'bg-white border border-[var(--color-line)] text-[var(--color-ink-muted)] hover:border-[var(--color-line-blue)] hover:text-[var(--color-primary)]'
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>
            <div className="relative w-full sm:w-72">
              <Search className="h-4 w-4 text-[var(--color-ink-subtle)] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search resources..."
                aria-label="Search resources"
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
            <EmptyState title="No Resources Match" description="Try another category or keyword." />
          ) : (
            <StaggerGroup className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filtered.map((item) => (
                <StaggerItem key={item.id}>
                  <div className="surface-card-interactive h-full p-6 flex flex-col justify-between space-y-5">
                    <div>
                      <div className="flex items-center justify-between text-xs text-[var(--color-ink-muted)]">
                        <span className="font-bold text-[var(--color-primary)] capitalize">{item.category}</span>
                        <span className="tabular-nums">{item.download_count} downloads</span>
                      </div>
                      <div className="mt-4 flex items-start gap-3">
                        <div className="h-10 w-10 rounded-xl bg-[var(--color-primary-tint)] text-[var(--color-primary)] flex items-center justify-center shrink-0">
                          <FileText className="h-5 w-5" />
                        </div>
                        <h2 className="font-display text-lg font-bold text-[var(--color-ink)] pt-1">
                          {item.title}
                        </h2>
                      </div>
                      <p className="text-sm text-[var(--color-ink-muted)] mt-3 leading-relaxed">
                        {item.description}
                      </p>
                    </div>
                    <div className="pt-4 border-t border-[var(--color-line)] flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => setPreviewItem(item)}
                        className="btn-outline flex-1 px-3 py-2.5 text-xs"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        View
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDownload(item)}
                        className="btn-primary flex-1 px-3 py-2.5 text-xs"
                      >
                        <Download className="h-3.5 w-3.5" />
                        Download
                      </button>
                    </div>
                  </div>
                </StaggerItem>
              ))}
            </StaggerGroup>
          )}
        </div>
      </section>

      <Modal
        open={Boolean(previewItem)}
        onClose={() => setPreviewItem(null)}
        title={previewItem?.title || 'Document Preview'}
        maxWidth="max-w-2xl"
      >
        {previewItem && (
          <div className="space-y-4">
            <p className="text-sm text-[var(--color-ink-muted)]">{previewItem.description}</p>
            <div className="rounded-2xl border border-[var(--color-line-blue)] bg-[var(--color-primary-tint)]/55 p-5 font-mono text-xs text-[var(--color-ink)] whitespace-pre-wrap leading-relaxed">
              {previewItem.preview_text || 'Preview text unavailable for this file.'}
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => handleDownload(previewItem)}
                className="btn-primary px-5 py-2.5 text-xs"
              >
                <Download className="h-4 w-4" />
                Download Copy
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
