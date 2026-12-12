/**
 * Small helpers shared by the SRE figures: number formatting for reliability math,
 * the error-budget bar and a horizontal ruler for targets (SLI / SLO / SLA).
 */
import React from 'react';
import { motion } from 'framer-motion';
import type { Tone } from '../../learn';

/** Minutes in a 30-day SLO window. */
export const WINDOW_MIN = 30 * 24 * 60; // 43,200

const spring = { type: 'spring', stiffness: 170, damping: 26 } as const;

function trimZero(s: string): string {
  return s.includes('.') ? s.replace(/0+$/, '').replace(/\.$/, '') : s;
}

/** A duration given in minutes, for humans: "26 s", "43 min 12 s", "7 h 12 min", "2 days 2 h". */
export function fmtDuration(minutes: number): string {
  if (!Number.isFinite(minutes)) return 'never';
  const sec = minutes * 60;
  if (sec < 0.05) return '< 0.1 s';
  if (sec < 9.95) return `${trimZero(sec.toFixed(1))} s`;
  if (sec < 59.5) return `${Math.round(sec)} s`;
  if (minutes < 59.5) {
    const total = Math.round(sec);
    const m = Math.floor(total / 60);
    const s = total % 60;
    return s ? `${m} min ${s} s` : `${m} min`;
  }
  if (minutes < 47.5 * 60) {
    const total = Math.round(minutes);
    const h = Math.floor(total / 60);
    const m = total % 60;
    return m ? `${h} h ${m} min` : `${h} h`;
  }
  const totalH = Math.round(minutes / 60);
  const d = Math.floor(totalH / 24);
  const h = totalH % 24;
  return h ? `${d} days ${h} h` : `${d} days`;
}

/** A short duration without seconds once it is over 10 minutes: "26 s", "4 min 19 s", "43 min", "7 h 12 min". */
export function fmtShort(minutes: number): string {
  if (minutes >= 10 && minutes < 59.5) return `${Math.round(minutes)} min`;
  return fmtDuration(minutes);
}

/** An error rate or other small fraction: 0.0015 → "0.15%", 0.02 → "2%". */
export function fmtPct(x: number): string {
  const p = x * 100;
  let s: string;
  if (p >= 10) s = p.toFixed(0);
  else if (p >= 1) s = p.toFixed(1);
  else if (p >= 0.1) s = p.toFixed(2);
  else s = p.toFixed(3);
  return `${trimZero(s)}%`;
}

/** An availability with just enough digits to show the first non-nine: 0.998001 → "99.8%". */
export function fmtNines(a: number): string {
  const miss = 1 - a;
  if (miss < 1e-9) return '> 99.9999999%';
  const decimals = Math.max(0, Math.min(9, Math.ceil(-Math.log10(miss) - 1e-9) - 2));
  return `${trimZero((a * 100).toFixed(decimals))}%`;
}

/** A burn rate: 0.15 → "0.15×", 14.4 → "14.4×", 1000 → "1,000×". */
export function fmtRate(r: number): string {
  if (r >= 100) return `${Math.round(r).toLocaleString('en-US')}×`;
  if (r >= 1) return `${trimZero(r.toFixed(1))}×`;
  return `${trimZero(r.toFixed(2))}×`;
}

/** Green while more than half the budget is left, amber down to 20%, red below. */
export function budgetTone(fractionLeft: number): 'ok' | 'warn' | 'bad' {
  return fractionLeft > 0.5 ? 'ok' : fractionLeft > 0.2 ? 'warn' : 'bad';
}

const FILL = { ok: 'bg-ok', warn: 'bg-warn', bad: 'bg-bad' } as const;

const HATCH = 'repeating-linear-gradient(135deg, var(--bad-line) 0 2px, transparent 2px 7px)';

export interface Spend {
  key: string;
  minutes: number;
  /** Short label under the spent slice, e.g. "−5m". */
  label?: React.ReactNode;
}

/**
 * The error budget as a fuel gauge. The coloured part is what is left; every spend is
 * carved off its right end as a hatched slice, newest next to the fill.
 */
export function BudgetBar({
  total,
  spent,
  height = 36,
  showLabels = false,
  className = '',
}: {
  total: number;
  spent: Spend[];
  height?: number;
  showLabels?: boolean;
  className?: string;
}) {
  const used = spent.reduce((a, s) => a + s.minutes, 0);
  const scale = Math.max(total, used) || 1;
  const left = Math.max(0, total - used);
  const tone = budgetTone(left / total);
  const slices = [...spent].reverse();
  return (
    <div className={`w-full ${className}`}>
      <div
        className="relative flex w-full overflow-hidden rounded-xl border border-line-2 bg-surface-2"
        style={{ height }}
      >
        <motion.div
          className={`h-full shrink-0 transition-colors duration-500 ${FILL[tone]}`}
          initial={false}
          animate={{ width: `${(left / scale) * 100}%` }}
          transition={spring}
        />
        {slices.map((s) => (
          <motion.div
            key={s.key}
            className="h-full shrink-0 border-l-2 border-surface bg-bad-soft"
            style={{ backgroundImage: HATCH }}
            initial={{ width: 0 }}
            animate={{ width: `${(s.minutes / scale) * 100}%` }}
            transition={spring}
          />
        ))}
      </div>
      {showLabels && (
        <div className="mt-1.5 flex w-full font-mono text-[10.5px] text-bad">
          <motion.div className="shrink-0" initial={false} animate={{ width: `${(left / scale) * 100}%` }} transition={spring} />
          {slices.map((s) => (
            <motion.div
              key={s.key}
              className="shrink-0 truncate text-center"
              initial={{ width: 0, opacity: 0 }}
              animate={{ width: `${(s.minutes / scale) * 100}%`, opacity: 1 }}
              transition={spring}
            >
              {s.label}
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Ruler: targets and measurements on one axis                         */
/* ------------------------------------------------------------------ */

const TONE_BG: Record<Tone, string> = {
  neutral: 'bg-ink-2',
  accent: 'bg-accent',
  ok: 'bg-ok',
  warn: 'bg-warn',
  bad: 'bg-bad',
  info: 'bg-info',
  muted: 'bg-ink-4',
};

const TONE_TEXT: Record<Tone, string> = {
  neutral: 'text-ink',
  accent: 'text-accent-ink',
  ok: 'text-ok',
  warn: 'text-warn',
  bad: 'text-bad',
  info: 'text-info',
  muted: 'text-ink-4',
};

const TONE_SOFT: Record<Tone, string> = {
  neutral: 'bg-surface-3',
  accent: 'bg-accent-soft',
  ok: 'bg-ok-soft',
  warn: 'bg-warn-soft',
  bad: 'bg-bad-soft',
  info: 'bg-info-soft',
  muted: 'bg-surface-2',
};

export interface RulerMark {
  key: string;
  value: number;
  label: React.ReactNode;
  sub?: React.ReactNode;
  tone?: Tone;
  /** A target drawn as a line across the track, or a measurement drawn as a dot. */
  kind?: 'line' | 'dot';
  /** Where the label goes. Default: targets above, measurements below. */
  side?: 'top' | 'bottom';
  hidden?: boolean;
}

export interface RulerBand {
  key: string;
  from: number;
  to: number;
  tone?: Tone;
  hidden?: boolean;
}

/**
 * One horizontal axis with targets (lines, labelled above) and measurements (dots,
 * labelled below). Marks and their labels glide when their value changes.
 */
export function Ruler({
  min,
  max,
  ticks,
  format,
  marks,
  bands = [],
  className = '',
}: {
  min: number;
  max: number;
  ticks: number[];
  format: (v: number) => string;
  marks: RulerMark[];
  bands?: RulerBand[];
  className?: string;
}) {
  const pct = (v: number) => Math.max(0, Math.min(100, ((v - min) / (max - min)) * 100));
  return (
    <div className={`relative w-full select-none pb-[68px] pt-[64px] ${className}`}>
      <div className="relative h-3 w-full overflow-hidden rounded-full bg-surface-3">
        {bands.map((b) => (
          <motion.div
            key={b.key}
            className={`absolute inset-y-0 ${TONE_SOFT[b.tone ?? 'warn']}`}
            initial={false}
            animate={{ left: `${pct(b.from)}%`, width: `${pct(b.to) - pct(b.from)}%`, opacity: b.hidden ? 0 : 1 }}
            transition={spring}
          />
        ))}
      </div>

      <div className="pointer-events-none absolute inset-x-0 top-[84px]">
        {ticks.map((t, i) => (
          <span
            key={t}
            className={`tabular absolute whitespace-nowrap font-mono text-[10px] text-ink-4 ${i === 0 ? '' : i === ticks.length - 1 ? '-translate-x-full' : '-translate-x-1/2'}`}
            style={{ left: `${pct(t)}%` }}
          >
            {format(t)}
          </span>
        ))}
      </div>

      {marks.map((m) => {
        const p = pct(m.value);
        const tone = m.tone ?? 'accent';
        const dot = m.kind === 'dot';
        const top = (m.side ?? (dot ? 'bottom' : 'top')) === 'top';
        const anchor = p > 80 ? 'right' : p < 20 ? 'left' : 'center';
        return (
          <motion.div
            key={m.key}
            className="pointer-events-none absolute inset-y-0 w-0"
            initial={false}
            animate={{ left: `${p}%`, opacity: m.hidden ? 0 : 1 }}
            transition={spring}
          >
            {dot ? (
              <span
                className={`absolute left-0 top-[70px] size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-surface shadow-sm transition-colors duration-300 ${TONE_BG[tone]}`}
              />
            ) : (
              <span
                className={`absolute left-0 top-[56px] h-7 w-[3px] -translate-x-1/2 rounded-full transition-colors duration-300 ${TONE_BG[tone]}`}
              />
            )}
            <motion.div
              className={`absolute left-0 flex flex-col whitespace-nowrap ${top ? 'top-0' : 'bottom-0'} ${anchor === 'right' ? 'items-end text-right' : anchor === 'left' ? 'items-start text-left' : 'items-center text-center'}`}
              initial={false}
              animate={{ x: anchor === 'right' ? '-100%' : anchor === 'left' ? '0%' : '-50%' }}
              transition={spring}
            >
              <span className={`text-[14px] font-semibold leading-tight tracking-[-0.01em] transition-colors duration-300 ${TONE_TEXT[tone]}`}>
                {m.label}
              </span>
              {m.sub && <span className="mt-0.5 font-mono text-[10.5px] leading-tight text-ink-3">{m.sub}</span>}
            </motion.div>
          </motion.div>
        );
      })}
    </div>
  );
}
