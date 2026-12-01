import React, { useEffect, useState } from 'react';

export type ProgressTone = 'brand' | 'success' | 'accent' | 'warn' | 'muted';

const toneColor: Record<ProgressTone, string> = {
  brand: 'rgb(var(--brand))',
  success: 'rgb(var(--success))',
  accent: 'rgb(var(--accent))',
  warn: 'rgb(var(--warn))',
  muted: 'rgb(var(--faint))'
};

/**
 * A circular progress ring. Every value passed in must already be a real
 * percentage calculated from stored records — this component never invents a
 * number, it only draws one.
 */
export function CircularProgress({
  percent,
  label,
  caption,
  value,
  tone = 'brand',
  size = 104,
  thickness = 9
}: {
  percent: number;
  label: string;
  caption?: string;
  value?: React.ReactNode;
  tone?: ProgressTone;
  size?: number;
  thickness?: number;
}) {
  const clamped = Number.isFinite(percent) ? Math.max(0, Math.min(100, percent)) : 0;
  const [shown, setShown] = useState(0);

  // Animate from empty to the recorded value once mounted. The global
  // reduced-motion rule removes the transition for readers who ask for it.
  useEffect(() => {
    const frame = requestAnimationFrame(() => setShown(clamped));
    return () => cancelAnimationFrame(frame);
  }, [clamped]);

  const radius = (size - thickness) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (shown / 100) * circumference;
  const fontSize = Math.max(15, Math.round(size * 0.23));

  return (
    <div className="flex flex-col items-center text-center">
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          role="img"
          aria-label={`${label}: ${Math.round(clamped)} percent`}
          className="overflow-visible"
        >
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="rgb(var(--line))"
            strokeWidth={thickness}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={toneColor[tone]}
            strokeWidth={thickness}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            transform={`rotate(-90 ${size / 2} ${size / 2})`}
            style={{ transition: 'stroke-dashoffset 760ms cubic-bezier(0.22, 0.7, 0.25, 1)' }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span
            className="font-semibold leading-none tabular-nums tracking-[-0.02em] text-ink"
            style={{ fontSize }}
          >
            {value ?? `${Math.round(clamped)}%`}
          </span>
          {value !== undefined && (
            <span className="mt-1 text-[10.5px] font-medium uppercase tracking-[0.08em] text-faint">
              {Math.round(clamped)}%
            </span>
          )}
        </div>
      </div>
      <p className="mt-2.5 text-[12.5px] font-medium leading-snug text-ink">{label}</p>
      {caption && <p className="mt-1 max-w-[168px] text-[11px] leading-snug text-muted">{caption}</p>}
    </div>
  );
}
