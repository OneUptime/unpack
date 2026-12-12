import React, { useId } from 'react';
import { motion } from 'framer-motion';
import { TONES, type Tone } from './scene';

const STROKE: Record<Tone, string> = {
  accent: 'var(--accent)',
  ok: 'var(--ok)',
  warn: 'var(--warn)',
  bad: 'var(--bad)',
  info: 'var(--info)',
  neutral: 'var(--ink-2)',
  muted: 'var(--ink-4)',
};

/** Default y-axis label: whole numbers as they are, anything else to 3 significant digits. */
export const formatTick = (v: number) => (Number.isInteger(v) ? String(v) : String(+v.toPrecision(3)));

/** Width of the y-axis label gutter in px: fits the longest label (10px mono ≈ 6.1px a character). */
export function yAxisGutter(labels: string[]) {
  const chars = Math.max(0, ...labels.map((l) => l.length));
  return Math.max(40, Math.ceil(chars * 6.1) + 12);
}

export interface Series {
  key: string;
  /** Evenly spaced values, left to right. */
  points: number[];
  tone?: Tone;
  label?: string;
  dashed?: boolean;
  /** Fill the area under the line. */
  area?: boolean;
  /** Draw as steps instead of a smooth line. */
  step?: boolean;
}

function buildPath(points: number[], w: number, h: number, yMin: number, yMax: number, step = false) {
  const n = points.length;
  const x = (i: number) => (n <= 1 ? 0 : (i / (n - 1)) * w);
  const y = (v: number) => h - ((Math.max(yMin, Math.min(yMax, v)) - yMin) / (yMax - yMin || 1)) * h;
  if (step) {
    let d = `M ${x(0)} ${y(points[0])}`;
    for (let i = 1; i < n; i++) d += ` H ${x(i)} V ${y(points[i])}`;
    return d;
  }
  // Gentle monotone-ish smoothing with cubic segments
  let d = `M ${x(0).toFixed(2)} ${y(points[0]).toFixed(2)}`;
  for (let i = 1; i < n; i++) {
    const x0 = x(i - 1);
    const x1 = x(i);
    const cx = (x0 + x1) / 2;
    d += ` C ${cx.toFixed(2)} ${y(points[i - 1]).toFixed(2)}, ${cx.toFixed(2)} ${y(points[i]).toFixed(2)}, ${x1.toFixed(2)} ${y(points[i]).toFixed(2)}`;
  }
  return d;
}

export function LineChart({
  series,
  yMin = 0,
  yMax,
  height = 220,
  threshold,
  yTicks,
  yFormat = formatTick,
  xLabels,
  markers = [],
  band,
  className = '',
  legend = true,
}: {
  series: Series[];
  yMin?: number;
  yMax?: number;
  height?: number;
  threshold?: { value: number; label?: string; tone?: Tone };
  yTicks?: number[];
  yFormat?: (v: number) => string;
  /** Labels spread evenly under the x axis. */
  xLabels?: string[];
  /** Vertical markers at a fraction (0..1) of the x axis. */
  markers?: { at: number; label?: string; tone?: Tone }[];
  /** Shaded vertical band between two fractions of the x axis. */
  band?: { from: number; to: number; tone?: Tone; label?: string };
  className?: string;
  legend?: boolean;
}) {
  const gid = useId().replace(/:/g, '');
  const W = 1000;
  const H = 400;
  const maxVal = yMax ?? Math.max(1, ...series.flatMap((s) => s.points)) * 1.15;
  const ticks = yTicks ?? [yMin, (yMin + maxVal) / 2, maxVal];
  const yPct = (v: number) => 100 - ((v - yMin) / (maxVal - yMin || 1)) * 100;
  const gutter = yAxisGutter(ticks.map(yFormat));

  return (
    <div className={`w-full ${className}`}>
      {legend && series.some((s) => s.label) && (
        <div className="mb-3 flex flex-wrap gap-x-4 gap-y-1.5">
          {series
            .filter((s) => s.label)
            .map((s) => (
              <span key={s.key} className="inline-flex items-center gap-1.5 text-[12px] text-ink-3">
                <span
                  className="h-[3px] w-3.5 rounded-full"
                  style={{ background: STROKE[s.tone ?? 'accent'] }}
                />
                {s.label}
              </span>
            ))}
        </div>
      )}
      <div className="relative w-full" style={{ height, paddingLeft: gutter }}>
        {/* y ticks */}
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
          {band && (
            <div
              className={`absolute inset-y-0 ${TONES[band.tone ?? 'bad'].soft}`}
              style={{ left: `${band.from * 100}%`, width: `${(band.to - band.from) * 100}%` }}
            >
              {band.label && (
                <span className={`absolute left-1.5 top-1.5 font-mono text-[10px] ${TONES[band.tone ?? 'bad'].text}`}>
                  {band.label}
                </span>
              )}
            </div>
          )}

          <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible">
            <defs>
              {series.map((s) => (
                <linearGradient key={s.key} id={`${gid}-${s.key}`} x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0%" stopColor={STROKE[s.tone ?? 'accent']} stopOpacity="0.22" />
                  <stop offset="100%" stopColor={STROKE[s.tone ?? 'accent']} stopOpacity="0" />
                </linearGradient>
              ))}
            </defs>
            {series.map((s) => {
              const d = buildPath(s.points, W, H, yMin, maxVal, s.step);
              return (
                <g key={s.key}>
                  {s.area && (
                    <motion.path
                      initial={false}
                      animate={{ d: `${d} L ${W} ${H} L 0 ${H} Z` }}
                      transition={{ duration: 0.5, ease: 'easeOut' }}
                      fill={`url(#${gid}-${s.key})`}
                    />
                  )}
                  <motion.path
                    initial={false}
                    animate={{ d }}
                    transition={{ duration: 0.5, ease: 'easeOut' }}
                    fill="none"
                    stroke={STROKE[s.tone ?? 'accent']}
                    strokeWidth={2.25}
                    strokeDasharray={s.dashed ? '6 6' : undefined}
                    vectorEffect="non-scaling-stroke"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                  />
                </g>
              );
            })}
          </svg>

          {threshold && (
            <div
              className="pointer-events-none absolute inset-x-0 flex items-center"
              style={{ top: `${yPct(threshold.value)}%`, transform: 'translateY(-50%)' }}
            >
              <span className={`h-0 flex-1 border-t-[1.5px] border-dashed ${TONES[threshold.tone ?? 'bad'].border.replace('border-', 'border-')}`} style={{ borderColor: STROKE[threshold.tone ?? 'bad'] }} />
              {threshold.label && (
                <span
                  className={`ml-1.5 rounded-full px-1.5 py-0.5 font-mono text-[10px] ${TONES[threshold.tone ?? 'bad'].soft} ${TONES[threshold.tone ?? 'bad'].text}`}
                >
                  {threshold.label}
                </span>
              )}
            </div>
          )}

          {markers.map((m, i) => (
            <div
              key={i}
              className="pointer-events-none absolute inset-y-0 flex flex-col items-center"
              style={{ left: `${m.at * 100}%`, transform: 'translateX(-50%)' }}
            >
              <span className="h-full w-px" style={{ background: STROKE[m.tone ?? 'neutral'], opacity: 0.6 }} />
              {m.label && (
                <span
                  className={`absolute -top-1 -translate-y-full whitespace-nowrap rounded-full px-1.5 py-0.5 font-mono text-[10px] ${TONES[m.tone ?? 'neutral'].soft} ${m.tone && m.tone !== 'neutral' ? TONES[m.tone].text : 'text-ink-2'}`}
                >
                  {m.label}
                </span>
              )}
            </div>
          ))}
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

export function BarChart({
  bars,
  max,
  height = 180,
  format = (v) => String(v),
  className = '',
  showValues = true,
}: {
  bars: { key?: string; label: React.ReactNode; value: number; tone?: Tone; highlight?: boolean }[];
  max?: number;
  height?: number;
  format?: (v: number) => string;
  className?: string;
  showValues?: boolean;
}) {
  const m = max ?? Math.max(1, ...bars.map((b) => b.value));
  return (
    <div className={`w-full ${className}`}>
      <div className="flex items-end gap-1.5 sm:gap-2" style={{ height }}>
        {bars.map((b, i) => {
          const tone = b.tone ?? (b.highlight ? 'accent' : 'neutral');
          const fill = {
            accent: 'bg-accent',
            ok: 'bg-ok',
            warn: 'bg-warn',
            bad: 'bg-bad',
            info: 'bg-info',
            neutral: 'bg-ink-4/50',
            muted: 'bg-surface-3',
          }[tone];
          return (
            <div key={b.key ?? i} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1">
              {showValues && (
                <span className="tabular font-mono text-[10px] text-ink-3">{format(b.value)}</span>
              )}
              <motion.div
                className={`w-full rounded-t-md ${fill}`}
                initial={false}
                animate={{ height: `${Math.max(1.5, (b.value / m) * 100)}%` }}
                transition={{ type: 'spring', stiffness: 160, damping: 22 }}
              />
            </div>
          );
        })}
      </div>
      <div className="mt-1.5 flex gap-1.5 border-t border-line pt-1.5 sm:gap-2">
        {bars.map((b, i) => (
          <span key={b.key ?? i} className="min-w-0 flex-1 truncate text-center font-mono text-[10px] text-ink-3">
            {b.label}
          </span>
        ))}
      </div>
    </div>
  );
}

export function Sparkline({
  points,
  tone = 'accent',
  width = 120,
  height = 32,
  min,
  max,
}: {
  points: number[];
  tone?: Tone;
  width?: number;
  height?: number;
  min?: number;
  max?: number;
}) {
  const lo = min ?? Math.min(...points);
  const hi = max ?? Math.max(...points);
  const d = buildPath(points, width, height - 4, lo, hi === lo ? lo + 1 : hi);
  return (
    <svg width={width} height={height} viewBox={`0 -2 ${width} ${height}`} className="overflow-visible">
      <motion.path
        initial={false}
        animate={{ d }}
        transition={{ duration: 0.4 }}
        fill="none"
        stroke={STROKE[tone]}
        strokeWidth={2}
        strokeLinecap="round"
      />
    </svg>
  );
}
