import React from 'react';
import { ProgressTone } from './CircularProgress';

/**
 * Small, dependency-free charts drawn with SVG or plain layout so they inherit
 * the active theme tokens. Every chart is a view over records that already
 * exist; none of them computes or guesses a value.
 */

const toneColor: Record<ProgressTone, string> = {
  brand: 'rgb(var(--brand))',
  success: 'rgb(var(--success))',
  accent: 'rgb(var(--accent))',
  warn: 'rgb(var(--warn))',
  muted: 'rgb(var(--faint))'
};

const seriesTones: ProgressTone[] = ['brand', 'success', 'accent', 'warn', 'muted'];

export function ChartEmpty({ children }: { children: React.ReactNode }) {
  return (
    <p className="mt-3 rounded-lg border border-dashed border-line bg-surface2/30 px-4 py-6 text-center text-[12.5px] leading-relaxed text-muted">
      {children}
    </p>
  );
}

function LegendDot({ tone }: { tone: ProgressTone }) {
  return (
    <span
      aria-hidden
      className="inline-block h-2.5 w-2.5 shrink-0 rounded-full"
      style={{ backgroundColor: toneColor[tone] }}
    />
  );
}

/* ------------------------------------------------------------------ donut */

export interface DonutDatum {
  label: string;
  value: number;
  tone?: ProgressTone;
}

export function DonutChart({
  data,
  size = 176,
  thickness = 22,
  centerLabel,
  centerValue,
  legend = true
}: {
  data: DonutDatum[];
  size?: number;
  thickness?: number;
  centerLabel?: string;
  centerValue?: React.ReactNode;
  legend?: boolean;
}) {
  const rows = data.filter((row) => row.value > 0);
  const total = rows.reduce((sum, row) => sum + row.value, 0);

  if (!total) {
    return <ChartEmpty>No records to summarise yet.</ChartEmpty>;
  }

  const radius = (size - thickness) / 2;
  const circumference = 2 * Math.PI * radius;
  let accumulated = 0;

  return (
    <div className="mt-4 flex flex-col items-center gap-5 sm:flex-row sm:items-center sm:gap-6">
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          role="img"
          aria-label={rows.map((row) => `${row.label}: ${row.value}`).join(', ')}
        >
          <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="rgb(var(--line))" strokeWidth={thickness} />
          {rows.map((row, index) => {
            const length = (row.value / total) * circumference;
            const dash = `${Math.max(0, length - 3)} ${circumference - Math.max(0, length - 3)}`;
            const offset = -accumulated;
            accumulated += length;
            return (
              <circle
                key={row.label}
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke={toneColor[row.tone ?? seriesTones[index % seriesTones.length]]}
                strokeWidth={thickness}
                strokeLinecap="butt"
                strokeDasharray={dash}
                strokeDashoffset={offset}
                transform={`rotate(-90 ${size / 2} ${size / 2})`}
              />
            );
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center px-4 text-center">
          <span className="text-[22px] font-semibold leading-none tabular-nums text-ink">{centerValue ?? total}</span>
          {centerLabel && (
            <span className="mt-1 text-[10.5px] font-medium uppercase tracking-[0.07em] text-faint">{centerLabel}</span>
          )}
        </div>
      </div>

      {legend && (
        <ul className="w-full min-w-0 space-y-2">
          {rows.map((row, index) => (
            <li key={row.label} className="flex items-center justify-between gap-3 text-[12.5px]">
              <span className="flex min-w-0 items-center gap-2">
                <LegendDot tone={row.tone ?? seriesTones[index % seriesTones.length]} />
                <span className="truncate text-ink">{row.label}</span>
              </span>
              <span className="shrink-0 tabular-nums text-muted">
                {row.value} ({Math.round((row.value / total) * 100)}%)
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/* ------------------------------------------------------------ horizontal bars */

export interface BarDatum {
  label: string;
  value: number;
  tone?: ProgressTone;
  note?: string;
}

/**
 * Horizontal comparison bars. `max` defaults to the largest value, so the
 * lengths are proportional to the records being compared rather than to an
 * invented target.
 */
export function BarList({ data, max, unit }: { data: BarDatum[]; max?: number; unit?: string }) {
  const ceiling = Math.max(1, max ?? Math.max(...data.map((row) => row.value)));
  if (!data.length) return <ChartEmpty>No records to compare yet.</ChartEmpty>;

  return (
    <ul className="mt-4 space-y-3">
      {data.map((row) => {
        const percent = Math.max(0, Math.min(100, (row.value / ceiling) * 100));
        const unitSuffix = unit === '%' ? '%' : unit ? ` ${row.value === 1 && unit.endsWith('s') ? unit.slice(0, -1) : unit}` : '';
        return (
          <li key={row.label}>
            <div className="flex items-baseline justify-between gap-3 text-[12.5px]">
              <span className="min-w-0 truncate text-ink">{row.label}</span>
              <span className="shrink-0 tabular-nums text-muted">
                {row.value}
                {unitSuffix}
                {row.note ? <span className="ml-1 text-faint">{row.note}</span> : null}
              </span>
            </div>
            <div
              className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-line/70"
              role="img"
              aria-label={`${row.label}: ${row.value}${unitSuffix}`}
            >
              <div
                className="h-full rounded-full transition-[width] duration-500 ease-out"
                style={{ width: `${percent}%`, backgroundColor: toneColor[row.tone ?? 'brand'] }}
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}

/* ------------------------------------------------------------- paired bars */

export interface PairDatum {
  label: string;
  before: number;
  after: number;
}

/** Side-by-side bars for a baseline and a later measurement. */
export function ComparisonBars({
  data,
  beforeLabel = 'Initial',
  afterLabel = 'Post',
  unit = '%'
}: {
  data: PairDatum[];
  beforeLabel?: string;
  afterLabel?: string;
  unit?: string;
}) {
  if (!data.length) return <ChartEmpty>No paired assessments to compare yet.</ChartEmpty>;

  return (
    <div className="mt-4">
      <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11.5px] text-muted">
        <span className="inline-flex items-center gap-1.5">
          <LegendDot tone="muted" /> {beforeLabel}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <LegendDot tone="brand" /> {afterLabel}
        </span>
      </div>
      <ul className="space-y-3.5">
        {data.map((row) => (
          <li key={row.label}>
            <div className="flex items-baseline justify-between gap-2 text-[12.5px]">
              <span className="text-ink">{row.label}</span>
              <span className={`tabular-nums ${row.after >= row.before ? 'text-success' : 'text-accent'}`}>
                {row.after > row.before ? '+' : ''}
                {Math.round((row.after - row.before) * 10) / 10}
              </span>
            </div>
            <div className="mt-1.5 space-y-1">
              <div
                className="h-1.5 w-full overflow-hidden rounded-full bg-line/60"
                role="img"
                aria-label={`${row.label} ${beforeLabel}: ${row.before}${unit}`}
              >
                <div
                  className="h-full rounded-full"
                  style={{ width: `${Math.max(0, Math.min(100, row.before))}%`, backgroundColor: toneColor.muted }}
                />
              </div>
              <div
                className="h-1.5 w-full overflow-hidden rounded-full bg-line/60"
                role="img"
                aria-label={`${row.label} ${afterLabel}: ${row.after}${unit}`}
              >
                <div
                  className="h-full rounded-full transition-[width] duration-500 ease-out"
                  style={{ width: `${Math.max(0, Math.min(100, row.after))}%`, backgroundColor: toneColor.brand }}
                />
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* -------------------------------------------------------------- trend lines */

export interface TrendSeries {
  key: string;
  label: string;
  tone?: ProgressTone;
}

export interface TrendPoint {
  label: string;
  values: Record<string, number>;
}

export function TrendChart({
  series,
  points,
  height = 230,
  max = 100,
  unit = ''
}: {
  series: TrendSeries[];
  points: TrendPoint[];
  height?: number;
  /** Upper bound of the vertical axis. Counts are plotted with their own ceiling. */
  max?: number;
  unit?: string;
}) {
  if (points.length < 2) {
    return <ChartEmpty>Two or more recorded points are needed to draw a trend.</ChartEmpty>;
  }

  const ceiling = Math.max(1, max);
  const width = 660;
  const pad = { top: 14, right: 18, bottom: 30, left: 36 };
  const innerW = width - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;
  const xAt = (index: number) => pad.left + (index / (points.length - 1)) * innerW;
  const yAt = (value: number) => pad.top + innerH - (Math.max(0, Math.min(ceiling, value)) / ceiling) * innerH;
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((fraction) => Math.round(ceiling * fraction * 10) / 10);

  return (
    <div className="mt-4">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-auto w-full"
        role="img"
        aria-label={`Trend across ${points.length} recorded periods${unit ? `, in ${unit}` : ''}`}
      >
        {[...new Set(ticks)].map((tick) => (
          <g key={tick}>
            <line
              x1={pad.left}
              x2={width - pad.right}
              y1={yAt(tick)}
              y2={yAt(tick)}
              stroke="rgb(var(--line))"
              strokeWidth={1}
              strokeDasharray={tick === 0 ? undefined : '4 6'}
            />
            <text x={pad.left - 8} y={yAt(tick) + 4} textAnchor="end" fontSize={10.5} fill="rgb(var(--faint))">
              {tick}
            </text>
          </g>
        ))}

        {points.map((point, index) => (
          <text
            key={`${point.label}-${index}`}
            x={xAt(index)}
            y={height - 8}
            textAnchor={index === 0 ? 'start' : index === points.length - 1 ? 'end' : 'middle'}
            fontSize={10.5}
            fill="rgb(var(--faint))"
          >
            {point.label}
          </text>
        ))}

        {series.map((row, seriesIndex) => {
          const tone = row.tone ?? seriesTones[seriesIndex % seriesTones.length];
          const coordinates = points.map((point, index) => `${xAt(index)},${yAt(point.values[row.key] ?? 0)}`);
          return (
            <g key={row.key}>
              <polyline
                points={coordinates.join(' ')}
                fill="none"
                stroke={toneColor[tone]}
                strokeWidth={2.25}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {points.map((point, index) => (
                <circle
                  key={`${row.key}-${index}`}
                  cx={xAt(index)}
                  cy={yAt(point.values[row.key] ?? 0)}
                  r={3}
                  fill={toneColor[tone]}
                />
              ))}
            </g>
          );
        })}
      </svg>

      <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-[11.5px] text-muted">
        {series.map((row, index) => (
          <li key={row.key} className="inline-flex items-center gap-1.5">
            <LegendDot tone={row.tone ?? seriesTones[index % seriesTones.length]} />
            {row.label}
          </li>
        ))}
      </ul>
    </div>
  );
}
