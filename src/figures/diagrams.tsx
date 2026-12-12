/**
 * Two diagram shapes that show up in almost every topic:
 *
 *   Sequence  = who sends what to whom, in order (TCP handshake, DNS lookup, JSON-RPC, a trace's calls)
 *   Waterfall = what happened when, and for how long (trace spans, build steps, an incident timeline)
 */
import React from 'react';
import { motion } from 'framer-motion';
import type { LucideIcon } from 'lucide-react';
import { ArrowHead, Node, TONES, type Tone } from './scene';

const spring = { type: 'spring', stiffness: 260, damping: 30 } as const;

/* ------------------------------------------------------------------ */
/* Sequence diagram                                                    */
/* ------------------------------------------------------------------ */

export interface SeqActor {
  key: string;
  label: React.ReactNode;
  sub?: React.ReactNode;
  icon?: LucideIcon;
  tone?: Tone;
}

export interface SeqMessage {
  from: string;
  to: string;
  /** Keep it short: it sits on the arrow. */
  label: React.ReactNode;
  /** Small detail under the arrow (a header, a payload, a timing). */
  sub?: React.ReactNode;
  /** Replies are drawn dashed. */
  reply?: boolean;
  tone?: Tone;
}

export function Sequence({
  actors,
  messages,
  step,
  rowHeight = 62,
  className = '',
}: {
  actors: SeqActor[];
  messages: SeqMessage[];
  /** Index of the newest visible message. Earlier ones stay (faded), later ones are hidden. Default: all. */
  step?: number;
  rowHeight?: number;
  className?: string;
}) {
  const n = actors.length;
  const pos = (k: string) => Math.max(0, actors.findIndex((a) => a.key === k));
  const x = (i: number) => ((i + 0.5) / n) * 100;
  const last = step === undefined ? messages.length - 1 : Math.min(step, messages.length - 1);
  const current = last >= 0 ? messages[last] : undefined;
  const involved = new Set(current ? [current.from, current.to] : []);

  return (
    <div className={`w-full ${className}`}>
      <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>
        {actors.map((a) => (
          <div key={a.key} className="flex min-w-0 justify-center">
            {/* On a phone the lanes are too narrow for cards, so the card chrome drops away
                and a long name can use the gap between lanes. */}
            <Node
              icon={a.icon}
              label={<span className="max-sm:text-[12px]">{a.label}</span>}
              sub={a.sub}
              tone={a.tone}
              size="sm"
              stacked
              active={involved.has(a.key)}
              className="max-w-full max-sm:!border-transparent max-sm:!bg-transparent max-sm:!px-0 max-sm:!shadow-none"
            />
          </div>
        ))}
      </div>

      {/* A size container, so labels can be clamped inside the diagram with cqw units. */}
      <div className="relative mt-1 pb-1 [container-type:inline-size]">
        {actors.map((a, i) => (
          <div
            key={a.key}
            aria-hidden="true"
            className="dash-y absolute inset-y-0 w-[1.5px] -translate-x-1/2 text-line-3"
            style={{ left: `${x(i)}%` }}
          />
        ))}

        {messages.map((m, i) => {
          const a = pos(m.from);
          const b = pos(m.to);
          const visible = i <= last;
          const isCurrent = i === last;
          // Older messages fade, but only their ink: the label chips stay opaque so lifelines never show through.
          const fade = isCurrent ? '' : 'opacity-60';
          const color = m.tone ? TONES[m.tone].line : isCurrent ? 'text-accent' : 'text-ink-3';
          // Labels sit on a stage-coloured chip so the dashed lifelines never run through the text.
          const labelCls = isCurrent
            ? 'bg-stage bg-[linear-gradient(var(--accent-soft),var(--accent-soft))] font-semibold text-accent-ink'
            : m.tone
              ? `bg-stage ${TONES[m.tone].text}`
              : 'bg-stage text-ink-2';

          if (a === b) {
            const toLeft = a >= n / 2;
            return (
              <motion.div
                key={i}
                className="relative"
                style={{ height: rowHeight }}
                initial={false}
                animate={{ opacity: visible ? 1 : 0 }}
                transition={{ duration: 0.3 }}
              >
                <div
                  className={`absolute top-[22%] h-[56%] w-7 border-2 border-current transition-opacity duration-300 ${fade} ${color} ${toLeft ? '-translate-x-full rounded-l-lg border-r-0' : 'rounded-r-lg border-l-0'}`}
                  style={{ left: `${x(a)}%` }}
                />
                <span
                  className={`absolute top-1/2 -translate-y-1/2 whitespace-nowrap rounded-md px-1.5 py-[1px] font-mono text-[11px] ${labelCls}`}
                  style={toLeft ? { right: `calc(${100 - x(a)}% + 36px)` } : { left: `calc(${x(a)}% + 36px)` }}
                >
                  <span className={`transition-opacity duration-300 ${fade}`}>{m.label}</span>
                </span>
              </motion.div>
            );
          }

          const left = Math.min(x(a), x(b));
          const width = Math.abs(x(b) - x(a));
          const rtl = b < a;
          // Centre the label on the arrow, but never let it spill past either edge of the diagram:
          // on a phone a label is often wider than the gap between two lanes.
          const center = left + width / 2;
          const clampX = `clamp(${-center}cqw, -50%, calc(${100 - center}cqw - 100%))`;
          return (
            <motion.div
              key={i}
              className="relative"
              style={{ height: rowHeight }}
              initial={false}
              animate={{ opacity: visible ? 1 : 0 }}
              transition={{ duration: 0.3 }}
            >
              <div className={`absolute top-[58%] ${color}`} style={{ left: `${left}%`, width: `${width}%` }}>
                <span
                  className={`absolute bottom-full left-1/2 mb-1.5 max-w-[100cqw] truncate whitespace-nowrap rounded-md px-1.5 py-[1px] text-center font-mono text-[11px] leading-tight ${labelCls}`}
                  style={{ translate: `${clampX} 0` }}
                >
                  <span className={`transition-opacity duration-300 ${fade}`}>{m.label}</span>
                </span>
                <div className={`flex -translate-y-1/2 items-center px-[3px] transition-opacity duration-300 ${fade}`}>
                  {rtl && <ArrowHead dir="left" className="-mr-[1px]" />}
                  <div
                    className={`h-[2px] flex-1 rounded-full ${isCurrent ? (rtl ? 'flow-x-rev' : 'flow-x') : m.reply ? 'dash-x' : 'bg-current'}`}
                  />
                  {!rtl && <ArrowHead dir="right" className="-ml-[1px]" />}
                </div>
                {m.sub && (
                  <span
                    className="absolute left-1/2 top-full mt-0.5 max-w-[100cqw] truncate whitespace-nowrap rounded bg-stage px-1 text-center font-mono text-[10px] text-ink-3"
                    style={{ translate: `${clampX} 0` }}
                  >
                    <span className={`transition-opacity duration-300 ${fade}`}>{m.sub}</span>
                  </span>
                )}
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Waterfall (spans on a time axis)                                    */
/* ------------------------------------------------------------------ */

export interface WaterfallSpan {
  key: string;
  label: React.ReactNode;
  /** Shown faintly before the label, e.g. the service name. */
  service?: React.ReactNode;
  start: number;
  end: number;
  /** Nesting level (child spans are indented). */
  depth?: number;
  tone?: Tone;
  state?: 'normal' | 'active' | 'dim' | 'ghost';
  /** Text next to the bar. Default: the duration. */
  note?: React.ReactNode;
}

export function Waterfall({
  spans,
  total,
  unit = 'ms',
  ticks = 4,
  labelWidth = '38%',
  format,
  layout = 'auto',
  className = '',
}: {
  spans: WaterfallSpan[];
  /** Length of the time axis. */
  total: number;
  unit?: string;
  ticks?: number;
  labelWidth?: string;
  format?: (v: number) => string;
  /** 'auto': names sit in a column beside the bars from sm up, above them on phones.
   *  'stacked': names always sit above their bars, for a waterfall inside a narrow box. */
  layout?: 'auto' | 'stacked';
  className?: string;
}) {
  const fmt = format ?? ((v: number) => `${Math.round(v * 10) / 10}${unit}`);
  const side = layout === 'auto';
  const pct = (v: number) => Math.max(0, Math.min(100, (v / (total || 1)) * 100));

  // From sm up, names sit in a column left of the bars. On a phone that column would be a few
  // characters wide, so each span's name gets its own line above a full-width bar instead.
  return (
    <div className={`w-full ${className}`} style={{ '--wf-label': labelWidth } as React.CSSProperties}>
      <div className="flex">
        <div className={side ? 'hidden shrink-0 sm:block sm:w-[var(--wf-label)]' : 'hidden'} />
        <div className="relative h-6 flex-1 border-b border-line-2">
          {Array.from({ length: ticks + 1 }).map((_, i) => (
            <span
              key={i}
              className={`tabular absolute bottom-1.5 whitespace-nowrap font-mono text-[10px] text-ink-4 ${i === 0 ? '' : i === ticks ? '-translate-x-full' : '-translate-x-1/2'}`}
              style={{ left: `${(i / ticks) * 100}%` }}
            >
              {fmt((total * i) / ticks)}
            </span>
          ))}
        </div>
      </div>

      <div className="relative pt-1">
        <div className={`pointer-events-none absolute inset-y-0 left-0 right-0 ${side ? 'sm:left-[var(--wf-label)]' : ''}`}>
          {Array.from({ length: ticks - 1 }).map((_, i) => (
            <span
              key={i}
              className="absolute inset-y-0 w-px bg-line"
              style={{ left: `${((i + 1) / ticks) * 100}%` }}
            />
          ))}
        </div>

        {spans.map((s) => {
          const tone = s.tone ?? 'accent';
          const t = TONES[tone];
          const st = s.state ?? 'normal';
          const start = pct(s.start);
          const end = pct(s.end);
          const width = Math.max(0.8, end - start);
          const place: 'after' | 'before' | 'inside' = end <= 78 ? 'after' : start >= 22 ? 'before' : 'inside';
          const bar =
            st === 'ghost'
              ? 'border border-dashed border-line-3 bg-transparent'
              : st === 'active'
                ? `${tone === 'neutral' ? 'bg-ink' : tone === 'muted' ? 'bg-ink-4' : t.solid.split(' ')[0]} ${tone === 'accent' ? 'shadow-[0_0_0_3px_var(--accent-soft)]' : ''}`
                : `border ${tone === 'neutral' ? 'border-line-3 bg-surface-3' : `${t.border} ${t.soft}`}`;
          return (
            <motion.div
              key={s.key}
              layout="position"
              initial={{ opacity: 0, x: -6 }}
              animate={{ opacity: st === 'dim' ? 0.35 : 1, x: 0 }}
              transition={spring}
              className={`relative flex flex-col pt-1.5 pb-[3px] ${side ? 'sm:flex-row sm:items-center sm:py-[3px]' : ''}`}
            >
              <div
                className={`flex min-w-0 items-center gap-1.5 font-mono text-[11.5px] leading-tight ${side ? 'sm:w-[var(--wf-label)] sm:shrink-0 sm:pr-3' : ''}`}
                style={{ paddingLeft: (s.depth ?? 0) * 14 }}
              >
                {(s.depth ?? 0) > 0 && <span className="text-ink-4">└</span>}
                {s.service && <span className="shrink-0 text-ink-3">{s.service}</span>}
                <span
                  className={`min-w-0 truncate ${side ? 'sm:line-clamp-2 sm:whitespace-normal sm:[overflow-wrap:anywhere]' : ''} ${st === 'active' ? 'font-semibold text-ink' : 'text-ink-2'}`}
                >
                  {s.label}
                </span>
              </div>
              <div className={`relative h-6 w-full ${side ? 'sm:w-auto sm:flex-1' : ''}`}>
                <motion.div
                  className={`absolute inset-y-[4px] rounded-[6px] ${bar}`}
                  initial={false}
                  animate={{ left: `${start}%`, width: `${width}%` }}
                  transition={spring}
                />
                <span
                  className={[
                    'tabular absolute top-1/2 -translate-y-1/2 whitespace-nowrap px-1.5 font-mono text-[10.5px] transition-[left,right] duration-300',
                    place === 'inside'
                      ? st === 'active'
                        ? `font-semibold ${tone === 'neutral' ? 'text-paper' : t.solid.split(' ').slice(1).join(' ')}`
                        : 'font-medium text-ink-2'
                      : st === 'active'
                        ? 'font-semibold text-ink'
                        : 'text-ink-3',
                  ].join(' ')}
                  style={
                    place === 'after'
                      ? { left: `${start + width}%` }
                      : place === 'before'
                        ? { right: `${100 - start}%` }
                        : { right: `${100 - end}%`, marginRight: 4 }
                  }
                >
                  {s.note ?? fmt(s.end - s.start)}
                </span>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
