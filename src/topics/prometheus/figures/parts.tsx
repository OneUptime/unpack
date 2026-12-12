/**
 * Small pieces shared by the Prometheus figures.
 *
 *   SampleChart = a time axis with discrete samples (one dot per scrape). The kit's LineChart draws
 *                 smooth lines; Prometheus is all about the individual samples, so this shows them.
 *   FlowArrow   = an Arrow that points sideways on wide screens and up/down on phones, in either
 *                 direction (Row only flips arrows that point right).
 */
import React, { useEffect, useId, useRef } from 'react';
import { motion } from 'framer-motion';
import { Arrow, formatTick, yAxisGutter, type Tone } from '../../../learn';

/* ------------------------------------------------------------------ */
/* Number formatting                                                   */
/* ------------------------------------------------------------------ */

export const fmtInt = (n: number) => Math.round(n).toLocaleString('en-US');

function short(n: number): string {
  if (n >= 100) return String(Math.round(n));
  if (n >= 10) return n.toFixed(1).replace(/\.0$/, '');
  return n.toFixed(2).replace(/\.?0+$/, '');
}

/** 1,234 → 1.23k, 4,500,000 → 4.5M */
export function fmtCompact(n: number): string {
  const a = Math.abs(n);
  if (a >= 1e9) return `${short(n / 1e9)} bn`;
  if (a >= 1e6) return `${short(n / 1e6)}M`;
  if (a >= 1e3) return `${short(n / 1e3)}k`;
  return short(n);
}

/** A small seeded random number generator (mulberry32), so simulations look the same on every visit. */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Decimal units: 1,500,000 → 1.5 MB */
export function fmtBytes(bytes: number): string {
  const units = ['B', 'KB', 'MB', 'GB', 'TB', 'PB'];
  let v = bytes;
  let i = 0;
  while (v >= 1000 && i < units.length - 1) {
    v /= 1000;
    i++;
  }
  return `${v >= 100 ? Math.round(v) : v >= 10 ? v.toFixed(0) : v.toFixed(1).replace(/\.0$/, '')} ${units[i]}`;
}

/* ------------------------------------------------------------------ */
/* FlowArrow                                                           */
/* ------------------------------------------------------------------ */

const BREAK = {
  sm: { wide: 'hidden sm:flex', narrow: 'flex sm:hidden' },
  lg: { wide: 'hidden lg:flex', narrow: 'flex lg:hidden' },
} as const;

/** Sideways on wide screens, vertical on narrow ones. `left` becomes `up` when stacked. */
export function FlowArrow({
  dir = 'right',
  at = 'sm',
  label,
  flow = false,
  active = false,
  tone,
  dashed = false,
}: {
  dir?: 'right' | 'left';
  /** Breakpoint where the layout turns sideways. */
  at?: 'sm' | 'lg';
  label?: React.ReactNode;
  flow?: boolean;
  active?: boolean;
  tone?: Tone;
  dashed?: boolean;
}) {
  const b = BREAK[at];
  return (
    <>
      <div className={`${b.wide} h-full min-w-0 items-center justify-center`}>
        <Arrow dir={dir} label={label} flow={flow} active={active} tone={tone} dashed={dashed} />
      </div>
      <div className={`${b.narrow} justify-center`}>
        <Arrow dir={dir === 'left' ? 'up' : 'down'} label={label} flow={flow} active={active} tone={tone} dashed={dashed} length={36} />
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* SampleChart                                                         */
/* ------------------------------------------------------------------ */

export interface Sample {
  /** Position on the time axis: 0 = left edge, 1 = right edge. */
  x: number;
  v: number;
}

const VB_W = 1000;
const VB_H = 400;

/**
 * Samples on a time axis. Each dot is one scrape; the solid line joins what Prometheus stored.
 * `truth` (evenly spaced) draws what really happened between scrapes as a faint dashed line.
 * `shown` reveals samples from the left, drawing the line as they arrive.
 */
export function SampleChart({
  samples,
  truth,
  shown,
  yMin = 0,
  yMax,
  height = 200,
  yTicks,
  yFormat = formatTick,
  xLabels,
  threshold,
  dots = true,
  className = '',
}: {
  samples: Sample[];
  truth?: number[];
  shown?: number;
  yMin?: number;
  yMax: number;
  height?: number;
  yTicks?: number[];
  yFormat?: (v: number) => string;
  xLabels?: string[];
  /** A dashed alert line. Samples above it turn red. */
  threshold?: { value: number; label?: string };
  dots?: boolean;
  className?: string;
}) {
  const clipId = `clip-${useId().replace(/:/g, '')}`;
  const reveal = shown !== undefined;
  const count = reveal ? Math.max(0, Math.min(samples.length, shown)) : samples.length;

  // Remember how many samples were visible last time, so new ones can appear in step with the line.
  const prev = useRef(count);
  const from = Math.min(prev.current, samples.length);
  useEffect(() => {
    prev.current = count;
  }, [count]);

  const clamp = (v: number) => Math.max(yMin, Math.min(yMax, v));
  const yPct = (v: number) => 100 - ((clamp(v) - yMin) / (yMax - yMin || 1)) * 100;
  const ticks = yTicks ?? [yMin, (yMin + yMax) / 2, yMax];
  const gutter = yAxisGutter(ticks.map(yFormat));

  const lastX = count > 0 ? samples[count - 1].x : 0;
  const fromX = from > 0 ? samples[from - 1].x : 0;
  const growing = reveal && count > from;
  const duration = growing ? Math.min(1.8, 0.4 + (count - from) * 0.1) : 0.3;
  const clipWidth = !reveal || count >= samples.length ? VB_W + 40 : lastX * VB_W + 20;

  const line = samples
    .map((s, i) => `${i ? 'L' : 'M'} ${(s.x * VB_W).toFixed(1)} ${((yPct(s.v) / 100) * VB_H).toFixed(1)}`)
    .join(' ');
  const truthLine = truth
    ? truth
        .map((v, i) => `${i ? 'L' : 'M'} ${((i / Math.max(1, truth.length - 1)) * VB_W).toFixed(1)} ${((yPct(v) / 100) * VB_H).toFixed(1)}`)
        .join(' ')
    : '';

  return (
    <div className={`w-full ${className}`}>
      <div className="relative w-full" style={{ height, paddingLeft: gutter }}>
        {ticks.map((t) => (
          <div
            key={t}
            className="pointer-events-none absolute left-0 right-0 flex items-center"
            style={{ top: `${yPct(t)}%`, transform: 'translateY(-50%)' }}
          >
            <span
              className="shrink-0 whitespace-nowrap pr-2 text-right font-mono text-[10px] text-ink-4"
              style={{ width: gutter - 4 }}
            >
              {yFormat(t)}
            </span>
            <span className="h-px flex-1 bg-line" />
          </div>
        ))}

        <div className="absolute inset-y-0 right-0" style={{ left: gutter }}>
          <svg
            viewBox={`0 0 ${VB_W} ${VB_H}`}
            preserveAspectRatio="none"
            className="absolute inset-0 h-full w-full overflow-visible"
            aria-hidden="true"
          >
            <defs>
              <clipPath id={clipId}>
                <motion.rect
                  x={-20}
                  y={-60}
                  height={VB_H + 120}
                  initial={false}
                  animate={{ width: clipWidth }}
                  transition={{ duration, ease: growing ? 'linear' : 'easeOut' }}
                />
              </clipPath>
            </defs>
            {truth && (
              <path
                d={truthLine}
                fill="none"
                stroke="var(--ink-4)"
                strokeWidth={1.5}
                strokeDasharray="3 5"
                vectorEffect="non-scaling-stroke"
                strokeLinejoin="round"
              />
            )}
            <path
              d={line}
              clipPath={`url(#${clipId})`}
              fill="none"
              stroke="var(--accent)"
              strokeWidth={2.25}
              vectorEffect="non-scaling-stroke"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          </svg>

          {threshold && (
            <div
              className="pointer-events-none absolute inset-x-0 flex items-center"
              style={{ top: `${yPct(threshold.value)}%`, transform: 'translateY(-50%)' }}
            >
              {threshold.label && (
                <span className="mr-1.5 rounded-full bg-bad-soft px-1.5 py-0.5 font-mono text-[10px] text-bad">
                  {threshold.label}
                </span>
              )}
              <span className="h-0 flex-1 border-t-[1.5px] border-dashed" style={{ borderColor: 'var(--bad)' }} />
            </div>
          )}

          {dots &&
            samples.slice(0, count).map((s, i) => {
              const above = threshold && s.v > threshold.value;
              const delay = growing && i >= from ? (duration * (s.x - fromX)) / (lastX - fromX || 1) : 0;
              return (
                <span
                  key={s.x.toFixed(5)}
                  className="pointer-events-none absolute"
                  style={{ left: `${s.x * 100}%`, top: `${yPct(s.v)}%`, transform: 'translate(-50%, -50%)' }}
                >
                  <motion.span
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: 'spring', stiffness: 420, damping: 22, delay: Math.max(0, delay) }}
                    className={`block size-[8px] rounded-full shadow-[0_0_0_2px_var(--surface)] ${above ? 'bg-bad' : 'bg-accent'}`}
                  />
                </span>
              );
            })}
        </div>
      </div>
      {xLabels && (
        <div className="mt-2 flex justify-between font-mono text-[10px] text-ink-4" style={{ paddingLeft: gutter }}>
          {xLabels.map((l, i) => (
            <span key={i}>{l}</span>
          ))}
        </div>
      )}
    </div>
  );
}
