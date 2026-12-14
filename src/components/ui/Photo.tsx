import React, { useState } from 'react';
import { ImageOffIcon } from 'lucide-react';

/**
 * A bundled photograph with a visible fallback. If the file cannot be decoded,
 * the frame keeps its size and shows a neutral placeholder instead of a broken
 * image icon. `decorative` hides the image from screen readers when the same
 * meaning is already in nearby text.
 */
export function Photo({
  src,
  alt,
  className = '',
  imgClassName = 'h-full w-full object-cover',
  decorative = false,
  loading = 'lazy'
}: {
  src: string;
  alt: string;
  className?: string;
  imgClassName?: string;
  decorative?: boolean;
  loading?: 'lazy' | 'eager';
}) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        role={decorative ? undefined : 'img'}
        aria-label={decorative ? undefined : alt}
        aria-hidden={decorative || undefined}
        className={`flex items-center justify-center bg-gradient-to-br from-brand-soft via-surface2 to-accent-soft ${className}`}
      >
        <ImageOffIcon className="h-6 w-6 text-faint" aria-hidden />
      </div>
    );
  }

  return (
    <div className={`overflow-hidden bg-surface2 ${className}`}>
      <img
        src={src}
        alt={decorative ? '' : alt}
        aria-hidden={decorative || undefined}
        loading={loading}
        decoding="async"
        onError={() => setFailed(true)}
        className={imgClassName}
      />
    </div>
  );
}
