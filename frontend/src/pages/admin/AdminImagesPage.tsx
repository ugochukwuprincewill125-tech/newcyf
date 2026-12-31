import React, { useMemo, useRef, useState } from 'react';
import { Image as ImageIcon, RefreshCw, RotateCcw, Upload } from 'lucide-react';
import { useSiteImages } from '../../context/SiteImagesContext';
import { useToast } from '../../context/ToastContext';
import { extractApiError } from '../../services/api';
import { LoadingSkeleton } from '../../components/ui/StateViews';
import { resolveImageUrl } from '../../utils/media';
import type { SiteImageSlot } from '../../types';

export function AdminImagesPage() {
  const { slots, loading, refresh, upload, reset } = useSiteImages();
  const { showToast } = useToast();
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const inputRefs = useRef<Record<string, HTMLInputElement | null>>({});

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
          <p className="text-xs font-semibold tracking-[0.14em] uppercase text-[#2456A4]">Admin</p>
          <h1 className="font-display text-2xl font-extrabold text-[#17243A]">Images</h1>
          <p className="text-sm text-[#526075] mt-1">
            Upload a new photo for any place on the website. {customCount} of {slots.length} use a custom image.
          </p>
        </div>
        <button
          type="button"
          onClick={reload}
          className="inline-flex items-center gap-2 rounded-lg border border-[#D7E3F3] bg-white px-3 py-2 text-xs font-semibold text-[#17243A] hover:bg-[#F5F8FC] self-start"
        >
          <RefreshCw className="h-3.5 w-3.5" /> Refresh
        </button>
      </div>

      {groups.length === 0 && (
        <p className="text-sm text-[#526075]">No image slots are available yet.</p>
      )}

      {groups.map(([group, groupSlots]) => (
        <section key={group} className="space-y-3">
          <h2 className="font-display text-sm font-bold uppercase tracking-[0.12em] text-[#526075]">
            {group}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {groupSlots.map((slot) => {
              const preview = resolveImageUrl(slot.image_url);
              const busy = busyKey === slot.key;
              return (
                <article key={slot.key} className="rounded-xl border border-[#E3EAF3] bg-white overflow-hidden flex flex-col">
                  <div className="aspect-[16/9] bg-[#EAF1FB] relative">
                    {preview ? (
                      <img
                        src={preview}
                        alt={slot.label}
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-cover"
                        onError={(event) => {
                          (event.currentTarget as HTMLImageElement).style.display = 'none';
                        }}
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center text-[#526075]">
                        <ImageIcon className="h-6 w-6 opacity-50" />
                        <span className="text-xs mt-1">No image uploaded</span>
                      </div>
                    )}
                    <span
                      className={`absolute top-2 left-2 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        slot.image_url ? 'bg-[#123B78] text-white' : 'bg-white/95 text-[#526075]'
                      }`}
                    >
                      {slot.image_url ? 'Uploaded' : 'Empty'}
                    </span>
                  </div>

                  <div className="p-4 flex flex-col gap-3 flex-1">
                    <div>
                      <h3 className="font-semibold text-[#17243A]">{slot.label}</h3>
                      <p className="text-xs text-[#526075] mt-1 leading-relaxed">{slot.description}</p>
                      {slot.updated_at && slot.image_url && (
                        <p className="text-[11px] text-[#526075] mt-1">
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
                        className="inline-flex items-center gap-2 rounded-lg bg-[#123B78] px-3 py-2 text-xs font-semibold text-white hover:bg-[#0E2E5E] disabled:opacity-60"
                      >
                        <Upload className="h-3.5 w-3.5" /> {busy ? 'Uploading...' : 'Upload image'}
                      </button>
                      {slot.image_url && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleReset(slot)}
                          className="inline-flex items-center gap-2 rounded-lg border border-[#D7E3F3] bg-white px-3 py-2 text-xs font-semibold text-[#17243A] hover:bg-[#F5F8FC] disabled:opacity-60"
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
