import React, { useEffect, useState } from 'react';
import { Image as ImageIcon } from 'lucide-react';
import { resolveImageUrl } from '../../utils/media';

interface ImageWithFallbackProps {
  src?: string | null;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}

export function ImageWithFallback({ src, alt, className = '', fallbackLabel }: ImageWithFallbackProps) {
  const [failed, setFailed] = useState(false);
  const resolved = resolveImageUrl(src);

  useEffect(() => {
    setFailed(false);
  }, [resolved]);

  if (!resolved || failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#EAF1FB] via-[#F5F8FC] to-[#DCE8FA] text-[#123B78] border border-[#E3EAF3] ${className}`}
      >
        <ImageIcon className="h-7 w-7 opacity-60 mb-2" />
        <span className="text-xs font-medium text-[#526075] px-4 text-center line-clamp-2">
          {fallbackLabel || alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={resolved}
      alt={alt}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
