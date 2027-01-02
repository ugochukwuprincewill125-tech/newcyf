import React, { useEffect, useRef, useState } from 'react';
import { Image as ImageIcon } from 'lucide-react';
import { buildResponsiveSrcSet, resolveImageUrl } from '../../utils/media';

interface ImageWithFallbackProps {
  src?: string | null;
  alt: string;
  className?: string;
  fallbackLabel?: string;
  loading?: 'eager' | 'lazy';
  fetchPriority?: 'high' | 'low' | 'auto';
  emptyVariant?: 'placeholder' | 'blank';
  /** Responsive widths generated via Cloudinary (ignored for non-Cloudinary URLs). */
  widths?: readonly number[];
  /** CSS `sizes` attribute matching the rendered image slot width. */
  sizes?: string;
  /** Default fallback width cap when requesting a single Cloudinary image URL. */
  defaultWidth?: number;
}

export function ImageWithFallback({
  src,
  alt,
  className = '',
  fallbackLabel,
  loading = 'lazy',
  fetchPriority,
  emptyVariant = 'placeholder',
  widths,
  sizes,
  defaultWidth,
}: ImageWithFallbackProps) {
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [failed, setFailed] = useState(false);
  const resolved = resolveImageUrl(src, defaultWidth ? { width: defaultWidth } : undefined);
  const srcSet = widths && widths.length > 0 ? buildResponsiveSrcSet(src, widths) : undefined;
  const [loadedSrc, setLoadedSrc] = useState<string>('');
  const isLoaded = Boolean(resolved && loadedSrc === resolved);

  useEffect(() => {
    setFailed(false);
    // If the browser already has this image decoded in cache, display it immediately with no fade delay.
    const el = imgRef.current;
    if (resolved && el && el.complete && el.naturalWidth > 0) {
      setLoadedSrc(resolved);
    }
  }, [resolved]);

  if (!resolved || failed) {
    if (emptyVariant === 'blank') {
      return <div aria-hidden="true" className={className} />;
    }
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#ECEEFF] via-[#F6F7FF] to-[#D7DCFF] text-[var(--color-primary)] border border-[var(--color-line-blue)] ${className}`}
      >
        <ImageIcon className="h-7 w-7 opacity-40 mb-2" />
        <span className="text-xs font-medium text-[var(--color-ink-muted)] px-4 text-center line-clamp-2">
          {fallbackLabel || 'No image uploaded yet'}
        </span>
      </div>
    );
  }

  const isEagerPriority = loading === 'eager' || fetchPriority === 'high';

  return (
    <img
      ref={imgRef}
      src={resolved}
      srcSet={srcSet}
      sizes={srcSet ? sizes : undefined}
      alt={alt}
      loading={loading}
      decoding={isEagerPriority ? 'sync' : 'async'}
      fetchPriority={fetchPriority}
      referrerPolicy="no-referrer"
      onLoad={() => setLoadedSrc(resolved)}
      onError={() => setFailed(true)}
      className={`${!isLoaded ? 'cyf-img-shimmer' : ''} transition-opacity duration-300 ${
        isLoaded || isEagerPriority ? 'opacity-100' : 'opacity-90'
      } ${className}`}
    />
  );
}
