import React from 'react';

const SIZES = {
  sm: 'h-8 w-8 text-[11px]',
  md: 'h-12 w-12 text-[15px]',
  lg: 'h-16 w-16 text-[20px]',
  xl: 'h-24 w-24 text-[30px]'
} as const;

function initialsOf(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'SP';
  return ((parts[0][0] ?? '') + (parts.length > 1 ? parts[parts.length - 1][0] ?? '' : '')).toUpperCase();
}

/** Student avatar: the uploaded picture when one exists, otherwise initials. */
export function Avatar({
  name,
  src,
  size = 'md',
  className = ''
}: {
  name: string;
  src?: string | null;
  size?: keyof typeof SIZES;
  className?: string;
}) {
  if (src) {
    return (
      <img
        src={src}
        alt={`${name}'s profile picture`}
        className={`${SIZES[size]} shrink-0 rounded-full object-cover ring-1 ring-line ${className}`}
      />
    );
  }
  return (
    <span
      aria-hidden
      className={`${SIZES[size]} flex shrink-0 items-center justify-center rounded-full bg-brand-soft font-semibold text-brand-dark ${className}`}
    >
      {initialsOf(name)}
    </span>
  );
}
