/**
 * Small pieces shared by the observability figures:
 *
 *   Panel     = a console-style window (metric, trace, logs…), the way observability tools look
 *   LogList   = a few log lines, each with a level and an optional highlight
 *   ChartDots = exemplar dots drawn on top of a kit LineChart
 */
import React from 'react';
import { motion } from 'framer-motion';
import type { LucideIcon } from 'lucide-react';
import { TONES, type Tone } from '../../../learn';

/** The example trace ID from the W3C Trace Context spec, used across this topic. */
export const TRACE_ID = '4bf92f3577b34da6a3ce929d0e0e4736';
export const SHORT_TRACE = '4bf92f…';

/* ------------------------------------------------------------------ */
/* Panel                                                               */
/* ------------------------------------------------------------------ */

export function Panel({
  icon: Icon,
  title,
  meta,
  active = false,
  dim = false,
  className = '',
  bodyClassName = 'p-3',
  children,
}: {
  icon?: LucideIcon;
  title: React.ReactNode;
  /** Right side of the header: a name, an ID, a chip. */
  meta?: React.ReactNode;
  active?: boolean;
  dim?: boolean;
  className?: string;
  bodyClassName?: string;
  children: React.ReactNode;
}) {
  return (
    <motion.div
      initial={false}
      animate={{ opacity: dim ? 0.4 : 1 }}
      transition={{ duration: 0.35 }}
      className={[
        'min-w-0 overflow-hidden rounded-2xl border bg-surface transition-[border-color,box-shadow] duration-300',
        active ? `${TONES.accent.border} ${TONES.accent.ring}` : 'border-line-2 shadow-sm',
        className,
      ].join(' ')}
    >
      <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5 border-b border-line bg-surface-2/60 px-3 py-1.5">
        {Icon && <Icon className={`size-3.5 shrink-0 ${active ? 'text-accent-ink' : 'text-ink-3'}`} />}
        <span
          className={`shrink-0 font-mono text-[10.5px] font-medium uppercase tracking-[0.08em] ${active ? 'text-accent-ink' : 'text-ink-3'}`}
        >
          {title}
        </span>
        {meta && (
          <span className="ml-auto flex min-w-0 items-center gap-1.5 font-mono text-[10.5px] text-ink-3">
            {meta}
          </span>
        )}
      </div>
      <div className={bodyClassName}>{children}</div>
    </motion.div>
  );
}

/** Centered placeholder text for a panel that has nothing to show yet. */
export function EmptyState({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`grid place-items-center px-3 text-center font-mono text-[11px] text-ink-4 ${className}`}>
      {children}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Log lines                                                           */
/* ------------------------------------------------------------------ */

export type LogLevel = 'INFO' | 'WARN' | 'ERROR';

export interface LogLineData {
  key: string;
  time?: string;
  level: LogLevel;
  service?: string;
  msg: React.ReactNode;
  /** Short trace ID shown at the end of the line. */
  trace?: string;
  state?: 'normal' | 'active' | 'dim';
}

const LEVEL_CLS: Record<LogLevel, string> = {
  INFO: 'text-info',
  WARN: 'text-warn',
  ERROR: 'text-bad',
};

export function LogList({
  lines,
  wrap = false,
  className = '',
}: {
  lines: LogLineData[];
  /** Let long messages wrap instead of truncating. */
  wrap?: boolean;
  className?: string;
}) {
  return (
    <div className={`grid gap-0.5 font-mono text-[11px] leading-[1.45] ${className}`}>
      {lines.map((l) => (
        <motion.div
          key={l.key}
          layout="position"
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: l.state === 'dim' ? 0.28 : 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 300, damping: 30 }}
          className={[
            'flex min-w-0 items-baseline gap-2 rounded-md px-1.5 py-[3px] transition-colors duration-300',
            l.state === 'active' ? 'bg-accent-soft' : '',
          ].join(' ')}
        >
          {l.time && <span className="tabular shrink-0 text-ink-4">{l.time}</span>}
          <span className={`w-[34px] shrink-0 font-semibold ${LEVEL_CLS[l.level]}`}>{l.level}</span>
          {l.service && <span className="shrink-0 text-ink-3">{l.service}</span>}
          <span
            className={[
              'min-w-0 flex-1',
              wrap ? 'break-words' : 'truncate',
              l.state === 'active' ? 'font-medium text-ink' : 'text-ink-2',
            ].join(' ')}
          >
            {l.msg}
          </span>
          {l.trace && <span className="shrink-0 text-ink-4">{l.trace}</span>}
        </motion.div>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Exemplar dots on a LineChart                                        */
/* ------------------------------------------------------------------ */

export interface ChartDot {
  key: string;
  /** Index of the data point the dot sits on. */
  index: number;
  value: number;
  tone?: Tone;
  active?: boolean;
  label?: React.ReactNode;
  /** Where the label goes. Default: to the left of the dot. */
  labelSide?: 'left' | 'top';
}

const DOT_FILL: Record<Tone, string> = {
  accent: 'bg-accent',
  ok: 'bg-ok',
  warn: 'bg-warn',
  bad: 'bg-bad',
  info: 'bg-info',
  neutral: 'bg-ink-3',
  muted: 'bg-ink-4',
};

/**
 * Diamond-shaped exemplar dots over a kit LineChart that has no legend.
 * Put the chart and this overlay inside one `relative` wrapper. The chart's plot area
 * starts 2.5rem from the left, after the y-axis labels.
 */
export function ChartDots({
  dots,
  count,
  yMin = 0,
  yMax,
  height,
}: {
  dots: ChartDot[];
  /** Number of points in the chart's series. */
  count: number;
  yMin?: number;
  yMax: number;
  /** The chart's height prop. */
  height: number;
}) {
  return (
    <div className="pointer-events-none absolute left-10 right-0 top-0" style={{ height }}>
      {dots.map((d) => {
        const x = count <= 1 ? 0 : (d.index / (count - 1)) * 100;
        const clamped = Math.min(yMax, Math.max(yMin, d.value));
        const y = 100 - ((clamped - yMin) / (yMax - yMin || 1)) * 100;
        const fill = DOT_FILL[d.active ? 'accent' : (d.tone ?? 'neutral')];
        return (
          <span
            key={d.key}
            className="absolute -translate-x-1/2 -translate-y-1/2"
            style={{ left: `${x}%`, top: `${y}%` }}
          >
            <motion.span
              initial={{ scale: 0, rotate: 45 }}
              animate={{ scale: d.active ? 1.3 : 1, rotate: 45 }}
              transition={{ type: 'spring', stiffness: 320, damping: 22 }}
              className={[
                'block size-2.5 rounded-[2px] border-[1.5px] border-surface',
                fill,
                d.active ? 'shadow-[0_0_0_4px_var(--accent-soft)]' : '',
              ].join(' ')}
            />
            {d.label && (
              <motion.span
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className={[
                  'absolute whitespace-nowrap rounded-full bg-accent px-1.5 py-0.5 font-mono text-[10px] font-semibold leading-none text-on-accent shadow-sm',
                  d.labelSide === 'top'
                    ? 'bottom-full left-1/2 mb-2 -translate-x-1/2'
                    : 'right-full top-1/2 mr-2 -translate-y-1/2',
                ].join(' ')}
              >
                {d.label}
              </motion.span>
            )}
          </span>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Formatting                                                          */
/* ------------------------------------------------------------------ */

/** 1234567 → "1,234,567" */
export const commas = (n: number) => Math.round(n).toLocaleString('en-US');

/** Milliseconds → "120 ms" or "1.39 s". */
export function ms(v: number): string {
  if (v >= 1000) return `${(v / 1000).toFixed(v >= 10000 ? 1 : 2)} s`;
  return `${Math.round(v)} ms`;
}
