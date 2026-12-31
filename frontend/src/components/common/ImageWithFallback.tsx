import React, { useEffect, useState } from 'react';
import { Image as ImageIcon } from 'lucide-react';
import { resolveImageUrl } from '../../utils/media';

interface ImageWithFallbackProps {
  src?: string | null;
  alt: string;
  className?: string;
  fallbackLabel?: string;
  loading?: 'eager' | 'lazy';
  fetchPriority?: 'high' | 'low' | 'auto';
  emptyVariant?: 'placeholder' | 'blank';
}

export function ImageWithFallback({
  src,
  alt,
  className = '',
  fallbackLabel,
  loading = 'lazy',
  fetchPriority,
  emptyVariant = 'placeholder',
}: ImageWithFallbackProps) {
  const [failed, setFailed] = useState(false);
  const resolved = resolveImageUrl(src);

  useEffect(() => {
    setFailed(false);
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

  return (
    <img
      src={resolved}
      alt={alt}
      loading={loading}
      decoding={loading === 'eager' ? 'sync' : 'async'}
      fetchPriority={fetchPriority}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
