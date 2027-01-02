import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Image as ImageIcon, RefreshCw, RotateCcw, Upload } from 'lucide-react';
import { useSiteImages } from '../../context/SiteImagesContext';
import { useToast } from '../../context/ToastContext';
import { extractApiError } from '../../services/api';
import { LoadingSkeleton } from '../../components/ui/StateViews';
import { buildResponsiveSrcSet, resolveImageUrl } from '../../utils/media';
import type { SiteImageSlot } from '../../types';

export function AdminImagesPage() {
  const { slots, loading, refresh, upload, reset } = useSiteImages();
  const { showToast } = useToast();
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const inputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const groups = useMemo(() => {
    const map = new Map<string, SiteImageSlot[]>();
    slots.forEach((slot) => {
      const list = map.get(slot.group) || [];
      list.push(slot);
      map.set(slot.group, list);
    });
    return Array.from(map.entries());
  }, [slots]);

  const reload = () => void refresh();

  const handleFile = async (slot: SiteImageSlot, file: File | undefined) => {
    const input = inputRefs.current[slot.key];
    if (input) input.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('Choose an image file (JPG, PNG or WebP).', 'error');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      showToast('That image is larger than 10 MB.', 'error');
      return;
    }
    setBusyKey(slot.key);
    try {
      await upload(slot.key, file);
      showToast(`${slot.label} updated.`, 'success');
    } catch (err) {
      showToast(extractApiError(err, 'Could not upload that image.'), 'error');
    } finally {
      setBusyKey(null);
    }
  };

  const handleReset = async (slot: SiteImageSlot) => {
    setBusyKey(slot.key);
    try {
      await reset(slot.key);
      showToast(`${slot.label} removed.`, 'success');
    } catch (err) {
      showToast(extractApiError(err, 'Could not remove that image.'), 'error');
    } finally {
      setBusyKey(null);
    }
  };

  if (loading) return <LoadingSkeleton rows={4} />;

  const customCount = slots.filter((slot) => Boolean(slot.image_url)).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <p className="section-kicker">Admin Console</p>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0B102E] tracking-tight mt-0.5">Images</h1>
          <p className="text-sm text-slate-600 mt-1">
            Upload a new photo for any place on the website. {customCount} of {slots.length} use a custom image.
          </p>
        </div>
        <button
          type="button"
          onClick={reload}
          className="inline-flex items-center gap-2 rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2 text-xs font-semibold text-[#0B102E] hover:bg-[#ECEEFF] hover:text-[#0012D8] hover:border-[#0012D8]/30 transition-colors self-start"
        >
          <RefreshCw className="h-3.5 w-3.5" /> Refresh
        </button>
      </div>

      {groups.length === 0 && (
        <p className="text-sm text-slate-500">No image slots are available yet.</p>
      )}

      {groups.map(([group, groupSlots]) => (
        <section key={group} className="space-y-3">
          <h2 className="font-display text-xs font-bold uppercase tracking-[0.14em] text-slate-500">
            {group}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {groupSlots.map((slot) => {
              const preview = resolveImageUrl(slot.image_url, { width: 640 });
              const previewSrcSet = buildResponsiveSrcSet(slot.image_url, [360, 640, 960]);
              const busy = busyKey === slot.key;
              return (
                <article
                  key={slot.key}
                  className="rounded-2xl border border-[#E2E5F2] bg-white overflow-hidden flex flex-col shadow-[0_6px_20px_-14px_rgba(11,16,46,0.12)]"
                >
                  <div className="aspect-[16/9] bg-[#ECEEFF] relative">
                    {preview ? (
                      <img
                        src={preview}
                        srcSet={previewSrcSet}
                        sizes={previewSrcSet ? '(max-width: 767px) 100vw, 50vw' : undefined}
                        alt={slot.label}
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover object-top cyf-img-shimmer"
                        onError={(event) => {
                          (event.currentTarget as HTMLImageElement).style.display = 'none';
                        }}
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center text-[#0012D8]/60">
                        <ImageIcon className="h-6 w-6" />
                        <span className="text-xs font-medium mt-1.5 text-slate-500">No image uploaded</span>
                      </div>
                    )}
                    <span
                      className={`absolute top-2.5 left-2.5 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                        slot.image_url ? 'bg-[#0012D8] text-white' : 'bg-white/95 text-slate-600'
                      }`}
                    >
                      {slot.image_url ? 'Uploaded' : 'Empty'}
                    </span>
                  </div>

                  <div className="p-4 flex flex-col gap-3 flex-1">
                    <div>
                      <h3 className="font-semibold text-[#0B102E]">{slot.label}</h3>
                      <p className="text-xs text-slate-600 mt-1 leading-relaxed">{slot.description}</p>
                      {slot.updated_at && slot.image_url && (
                        <p className="text-[11px] text-slate-500 mt-1">
                          Updated {new Date(slot.updated_at).toLocaleString()}
                        </p>
                      )}
                    </div>

                    <div className="mt-auto flex flex-wrap items-center gap-2">
                      <input
                        ref={(element) => {
                          inputRefs.current[slot.key] = element;
                        }}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(event) => void handleFile(slot, event.target.files?.[0])}
                      />
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => inputRefs.current[slot.key]?.click()}
                        className="inline-flex items-center gap-2 rounded-xl bg-[#0012D8] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0106B7] disabled:opacity-60 transition-colors"
                      >
                        <Upload className="h-3.5 w-3.5" /> {busy ? 'Uploading...' : 'Upload image'}
                      </button>
                      {slot.image_url && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleReset(slot)}
                          className="inline-flex items-center gap-2 rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2 text-xs font-semibold text-[#0B102E] hover:bg-red-50 hover:text-red-700 hover:border-red-200 disabled:opacity-60 transition-colors"
                        >
                          <RotateCcw className="h-3.5 w-3.5" /> Remove image
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
