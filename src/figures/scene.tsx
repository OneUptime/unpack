/**
 * The Unpack scene kit — a tiny visual language shared by every figure.
 *
 *   Node   = a thing (server, process, container, service)
 *   Group  = a boundary (host, namespace, cluster, network)
 *   Arrow  = a connection; `flow` animates traffic along it
 *   Token  = a moving piece of data (packet, request, message)
 *   Layers = stacked things (image layers, network layers)
 *   Meter  = how full something is
 *
 * One accent colour means "look here". Green / amber / red mean healthy / warning / broken.
 * Everything is HTML + CSS, so text stays crisp and layouts reflow on small screens.
 */
import React, { createContext, useContext } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { LucideIcon } from 'lucide-react';
import { diffKind, highlight, normalizeLang } from '../learn/highlight';

export type Tone = 'neutral' | 'accent' | 'ok' | 'warn' | 'bad' | 'info' | 'muted';

interface ToneClasses {
  icon: string;
  iconActive: string;
  border: string;
  ring: string;
  soft: string;
  text: string;
  line: string;
  solid: string;
}

export const TONES: Record<Tone, ToneClasses> = {
  neutral: {
    icon: 'bg-surface-2 text-ink-2',
    iconActive: 'bg-ink text-paper',
    border: 'border-line-2',
    ring: 'shadow-[0_0_0_4px_var(--line)]',
    soft: 'bg-surface-2',
    text: 'text-ink-2',
    line: 'text-line-3',
    solid: 'bg-ink text-paper',
  },
  accent: {
    icon: 'bg-accent-soft text-accent-ink',
    iconActive: 'bg-accent text-on-accent',
    border: 'border-accent-line',
    ring: 'shadow-[0_0_0_4px_var(--accent-soft),0_10px_30px_-10px_var(--accent-glow)]',
    soft: 'bg-accent-soft',
    text: 'text-accent-ink',
    line: 'text-accent',
    solid: 'bg-accent text-on-accent',
  },
  ok: {
    icon: 'bg-ok-soft text-ok',
    iconActive: 'bg-ok text-on-accent',
    border: 'border-ok-line',
    ring: 'shadow-[0_0_0_4px_var(--ok-soft)]',
    soft: 'bg-ok-soft',
    text: 'text-ok',
    line: 'text-ok',
    solid: 'bg-ok text-white dark:text-black',
  },
  warn: {
    icon: 'bg-warn-soft text-warn',
    iconActive: 'bg-warn text-white dark:text-black',
    border: 'border-warn-line',
    ring: 'shadow-[0_0_0_4px_var(--warn-soft)]',
    soft: 'bg-warn-soft',
    text: 'text-warn',
    line: 'text-warn',
    solid: 'bg-warn text-white dark:text-black',
  },
  bad: {
    icon: 'bg-bad-soft text-bad',
    iconActive: 'bg-bad text-white dark:text-black',
    border: 'border-bad-line',
    ring: 'shadow-[0_0_0_4px_var(--bad-soft)]',
    soft: 'bg-bad-soft',
    text: 'text-bad',
    line: 'text-bad',
    solid: 'bg-bad text-white dark:text-black',
  },
  info: {
    icon: 'bg-info-soft text-info',
    iconActive: 'bg-info text-white dark:text-black',
    border: 'border-info-line',
    ring: 'shadow-[0_0_0_4px_var(--info-soft)]',
    soft: 'bg-info-soft',
    text: 'text-info',
    line: 'text-info',
    solid: 'bg-info text-white dark:text-black',
  },
  muted: {
    icon: 'bg-surface-2 text-ink-4',
    iconActive: 'bg-surface-3 text-ink-2',
    border: 'border-line',
    ring: '',
    soft: 'bg-surface-2',
    text: 'text-ink-4',
    line: 'text-line-2',
    solid: 'bg-surface-3 text-ink-2',
  },
};

const spring = { type: 'spring', stiffness: 320, damping: 30, mass: 0.9 } as const;

/* ------------------------------------------------------------------ */
/* Layout: Row / Col / Grid                                            */
/* ------------------------------------------------------------------ */

type Axis = 'row' | 'col' | 'row-stack';
const AxisContext = createContext<Axis>('row');

const GAP: Record<number, string> = {
  0: 'gap-0',
  1: 'gap-1',
  2: 'gap-2',
  3: 'gap-3',
  4: 'gap-4',
  5: 'gap-5',
  6: 'gap-6',
  8: 'gap-8',
  10: 'gap-10',
  12: 'gap-12',
};

export function Row({
  children,
  gap = 3,
  align = 'center',
  justify = 'center',
  stack = true,
  wrap = false,
  className = '',
}: {
  children: React.ReactNode;
  gap?: keyof typeof GAP;
  align?: 'start' | 'center' | 'end' | 'stretch';
  justify?: 'start' | 'center' | 'end' | 'between' | 'around';
  /** Stack vertically on phones (default). Arrows flip direction automatically. */
  stack?: boolean;
  wrap?: boolean;
  className?: string;
}) {
  const alignCls = { start: 'items-start', center: 'items-center', end: 'items-end', stretch: 'items-stretch' }[align];
  const smAlignCls = {
    start: 'sm:items-start',
    center: 'sm:items-center',
    end: 'sm:items-end',
    stretch: 'sm:items-stretch',
  }[align];
  const justifyCls = {
    start: 'justify-start',
    center: 'justify-center',
    end: 'justify-end',
    between: 'justify-between',
    around: 'justify-around',
  }[justify];
  return (
    <AxisContext.Provider value={stack ? 'row-stack' : 'row'}>
      <div
        className={[
          'flex',
          stack ? 'flex-col sm:flex-row' : 'flex-row',
          wrap ? 'flex-wrap' : '',
          stack ? `items-center ${smAlignCls}` : alignCls,
          justifyCls,
          GAP[gap],
          className,
        ].join(' ')}
      >
        {children}
      </div>
    </AxisContext.Provider>
  );
}

export function Col({
  children,
  gap = 3,
  align = 'center',
  className = '',
}: {
  children: React.ReactNode;
  gap?: keyof typeof GAP;
  align?: 'start' | 'center' | 'end' | 'stretch';
  className?: string;
}) {
  const alignCls = { start: 'items-start', center: 'items-center', end: 'items-end', stretch: 'items-stretch' }[align];
  return (
    <AxisContext.Provider value="col">
      <div className={`flex flex-col ${alignCls} ${GAP[gap]} ${className}`}>{children}</div>
    </AxisContext.Provider>
  );
}

/* ------------------------------------------------------------------ */
/* Node                                                                */
/* ------------------------------------------------------------------ */

export interface NodeProps {
  icon?: LucideIcon;
  label: React.ReactNode;
  sub?: React.ReactNode;
  tone?: Tone;
  /** Highlight this node: the thing to look at right now. */
  active?: boolean;
  /** Fade into the background. */
  dim?: boolean;
  /** Dashed placeholder, e.g. something that was removed. */
  ghost?: boolean;
  size?: 'sm' | 'md' | 'lg';
  /** Icon above the label, centred. */
  stacked?: boolean;
  /** Small bubble in the top-right corner (a count, a status). */
  badge?: React.ReactNode;
  /** Status dot. */
  status?: 'ok' | 'warn' | 'bad' | 'idle';
  /** Floating slot above the node — put Tokens here so they can fly between nodes. */
  slot?: React.ReactNode;
  /** Extra content under the label (meters, chips, small lists). */
  children?: React.ReactNode;
  layoutId?: string;
  className?: string;
  onClick?: () => void;
  title?: string;
}

const NODE_SIZE = {
  sm: { box: 'gap-2 rounded-xl px-2.5 py-2', icon: 'size-7 rounded-lg', glyph: 'size-[15px]', label: 'text-[13px]', sub: 'text-[10.5px]' },
  md: { box: 'gap-3 rounded-2xl px-3.5 py-3', icon: 'size-9 rounded-xl', glyph: 'size-[18px]', label: 'text-[14.5px]', sub: 'text-[11px]' },
  lg: { box: 'gap-3.5 rounded-[20px] px-4 py-3.5', icon: 'size-11 rounded-[14px]', glyph: 'size-[22px]', label: 'text-[16px]', sub: 'text-[12px]' },
};

export function Node({
  icon: Icon,
  label,
  sub,
  tone = 'neutral',
  active = false,
  dim = false,
  ghost = false,
  size = 'md',
  stacked = false,
  badge,
  status,
  slot,
  children,
  layoutId,
  className = '',
  onClick,
  title,
}: NodeProps) {
  const t = TONES[tone];
  const s = NODE_SIZE[size];
  const activeTone = tone === 'neutral' ? TONES.accent : t;
  const Comp = onClick ? motion.button : motion.div;
  return (
    <Comp
      layoutId={layoutId}
      layout={layoutId ? true : undefined}
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      title={title}
      initial={false}
      animate={{ opacity: dim ? 0.32 : 1, scale: active ? 1.03 : 1 }}
      transition={spring}
      className={[
        'relative flex min-w-0 border transition-[border-color,box-shadow,background-color] duration-300',
        // A Node can render as a <button>, which centres text by default, so always set the alignment.
        stacked ? 'flex-col items-center text-center' : 'flex-row items-center text-start',
        s.box,
        ghost
          ? 'border-dashed border-line-2 bg-transparent shadow-none'
          : active
            ? `bg-surface ${activeTone.border} ${activeTone.ring}`
            : `bg-surface ${tone === 'neutral' ? 'border-line-2' : t.border} shadow-sm`,
        onClick ? 'cursor-pointer hover:border-line-3' : '',
        className,
      ].join(' ')}
    >
      {Icon && (
        <span
          className={[
            'grid shrink-0 place-items-center transition-colors duration-300',
            s.icon,
            ghost ? 'bg-transparent text-ink-4' : active ? activeTone.iconActive : t.icon,
          ].join(' ')}
        >
          <Icon className={s.glyph} strokeWidth={2} />
        </span>
      )}
      <span className={`flex min-w-0 flex-col ${stacked ? 'items-center' : ''}`}>
        <span
          className={[
            'font-semibold leading-tight tracking-[-0.01em]',
            s.label,
            ghost ? 'text-ink-4' : 'text-ink',
          ].join(' ')}
        >
          {label}
        </span>
        {sub && (
          <span className={`mt-0.5 font-mono leading-tight text-ink-3 ${s.sub} ${ghost ? 'opacity-60' : ''}`}>
            {sub}
          </span>
        )}
        {children && <span className="mt-2 block">{children}</span>}
      </span>
      {status && <StatusDot status={status} className="absolute right-2.5 top-2.5" />}
      {badge !== undefined && badge !== null && (
        <span className="absolute -right-2 -top-2 grid min-w-5 place-items-center rounded-full bg-ink px-1.5 py-0.5 font-mono text-[10px] font-semibold text-paper shadow-sm">
          {badge}
        </span>
      )}
      {slot && (
        <span className="pointer-events-none absolute -top-3 left-1/2 z-10 flex -translate-x-1/2 -translate-y-1/2 gap-1">
          {slot}
        </span>
      )}
    </Comp>
  );
}

export function StatusDot({
  status,
  className = '',
}: {
  status: 'ok' | 'warn' | 'bad' | 'idle';
  className?: string;
}) {
  const color = { ok: 'bg-ok text-ok', warn: 'bg-warn text-warn', bad: 'bg-bad text-bad', idle: 'bg-ink-4 text-ink-4' }[status];
  return (
    <span className={`relative inline-block size-2 rounded-full ${color} ${className}`}>
      {status !== 'idle' && <span className="pulse-ring absolute inset-0 rounded-full" />}
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Group (a boundary)                                                  */
/* ------------------------------------------------------------------ */

export function Group({
  label,
  icon: Icon,
  tone = 'neutral',
  dashed = true,
  fill = false,
  active = false,
  dim = false,
  className = '',
  children,
  layoutId,
}: {
  label?: React.ReactNode;
  icon?: LucideIcon;
  tone?: Tone;
  dashed?: boolean;
  fill?: boolean;
  active?: boolean;
  dim?: boolean;
  className?: string;
  children: React.ReactNode;
  layoutId?: string;
}) {
  const t = TONES[tone];
  const border = active ? TONES[tone === 'neutral' ? 'accent' : tone].border : tone === 'neutral' ? 'border-line-3' : t.border;
  return (
    <motion.div
      layoutId={layoutId}
      initial={false}
      animate={{ opacity: dim ? 0.35 : 1 }}
      transition={spring}
      className={[
        'relative rounded-[22px] border-[1.5px] p-4 pt-6 transition-colors duration-300 sm:p-5 sm:pt-7',
        dashed ? 'border-dashed' : 'border-solid',
        border,
        fill ? (tone === 'neutral' ? 'bg-surface/60' : t.soft) : '',
        active ? (tone === 'neutral' ? TONES.accent.ring : t.ring) : '',
        className,
      ].join(' ')}
    >
      {label && (
        <span
          className={[
            'absolute -top-[11px] left-4 inline-flex items-center gap-1.5 rounded-full border bg-surface px-2.5 py-[3px] font-mono text-[10.5px] font-medium uppercase tracking-[0.06em] shadow-xs',
            active || tone !== 'neutral' ? `${TONES[tone === 'neutral' ? 'accent' : tone].text} ${border}` : 'border-line-2 text-ink-3',
          ].join(' ')}
        >
          {Icon && <Icon className="size-3" />}
          {label}
        </span>
      )}
      {children}
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */
/* Arrow (a connection)                                                */
/* ------------------------------------------------------------------ */

export function Arrow({
  dir,
  label,
  flow = false,
  active = false,
  tone,
  dashed = false,
  both = false,
  length,
  className = '',
}: {
  /** Defaults to the surrounding Row / Col direction. */
  dir?: 'right' | 'left' | 'down' | 'up';
  label?: React.ReactNode;
  /** Animate traffic moving along the arrow. */
  flow?: boolean;
  active?: boolean;
  tone?: Tone;
  dashed?: boolean;
  /** Arrowheads on both ends. */
  both?: boolean;
  /** Fixed length in px (otherwise it stretches). */
  length?: number;
  className?: string;
}) {
  const axis = useContext(AxisContext);
  const color = tone ? TONES[tone].line : active || flow ? TONES.accent.line : TONES.neutral.line;

  if (dir === 'down' || dir === 'up' || (!dir && axis === 'col')) {
    return (
      <VArrow
        up={dir === 'up'}
        label={label}
        flow={flow}
        dashed={dashed}
        both={both}
        length={length}
        color={color}
        className={className}
      />
    );
  }

  const h = (
    <HArrow
      left={dir === 'left'}
      label={label}
      flow={flow}
      dashed={dashed}
      both={both}
      length={length}
      color={color}
    />
  );

  if (!dir && axis === 'row-stack') {
    return (
      <>
        <div className={`flex sm:hidden ${className}`}>
          <VArrow label={label} flow={flow} dashed={dashed} both={both} length={length ?? 34} color={color} />
        </div>
        <div className={`hidden self-stretch sm:flex ${length ? '' : 'max-w-[180px] flex-1'} ${className}`}>{h}</div>
      </>
    );
  }
  return <div className={`flex self-stretch ${length ? '' : 'max-w-[180px] flex-1'} ${className}`}>{h}</div>;
}

export function ArrowHead({ dir, className = '' }: { dir: 'right' | 'left' | 'down' | 'up'; className?: string }) {
  const rot = { right: 0, down: 90, left: 180, up: 270 }[dir];
  return (
    <svg
      width="9"
      height="10"
      viewBox="0 0 9 10"
      className={`shrink-0 ${className}`}
      style={{ transform: `rotate(${rot}deg)` }}
      aria-hidden="true"
    >
      <path d="M0.5 0.8 L8.5 5 L0.5 9.2 Z" fill="currentColor" />
    </svg>
  );
}

function HArrow({
  left,
  label,
  flow,
  dashed,
  both,
  length,
  color,
}: {
  left?: boolean;
  label?: React.ReactNode;
  flow: boolean;
  dashed: boolean;
  both: boolean;
  length?: number;
  color: string;
}) {
  const lineCls = flow ? (left ? 'flow-x-rev' : 'flow-x') : dashed ? 'dash-x' : 'bg-current';
  return (
    <div
      className={`relative flex w-full min-w-[44px] flex-col items-stretch justify-center ${color}`}
      style={length ? { width: length, minWidth: length } : undefined}
    >
      {label && (
        <span className="mb-1 self-center whitespace-nowrap px-1 text-center font-mono text-[10.5px] leading-none text-ink-3">
          {label}
        </span>
      )}
      <div className="flex items-center">
        {(left || both) && <ArrowHead dir="left" className="-mr-[1px]" />}
        <div className={`h-[2px] flex-1 rounded-full transition-colors duration-300 ${lineCls}`} />
        {(!left || both) && <ArrowHead dir="right" className="-ml-[1px]" />}
      </div>
      {label && <span className="mt-1 h-[10.5px]" aria-hidden="true" />}
    </div>
  );
}

function VArrow({
  up,
  label,
  flow,
  dashed,
  both,
  length = 40,
  color,
  className = '',
}: {
  up?: boolean;
  label?: React.ReactNode;
  flow: boolean;
  dashed: boolean;
  both: boolean;
  length?: number;
  color: string;
  className?: string;
}) {
  const lineCls = flow ? (up ? 'flow-y-rev' : 'flow-y') : dashed ? 'dash-y' : 'bg-current';
  return (
    <div className={`relative flex items-center justify-center gap-2 ${color} ${className}`}>
      <div className="flex flex-col items-center" style={{ height: length }}>
        {(up || both) && <ArrowHead dir="up" className="-mb-[1px]" />}
        <div className={`w-[2px] flex-1 rounded-full transition-colors duration-300 ${lineCls}`} />
        {(!up || both) && <ArrowHead dir="down" className="-mt-[1px]" />}
      </div>
      {label && (
        // Beside the arrow, wrapping before it would run off a phone screen.
        <span className="absolute left-[calc(50%+12px)] top-1/2 w-max max-w-[min(14rem,calc(50vw-48px))] -translate-y-1/2 font-mono text-[10.5px] leading-tight text-ink-3">
          {label}
        </span>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Token (a moving piece of data)                                      */
/* ------------------------------------------------------------------ */

export function Token({
  children,
  tone = 'accent',
  layoutId,
  dot = false,
  className = '',
}: {
  children?: React.ReactNode;
  tone?: Tone;
  /** Give two Tokens in different places the same layoutId and it will fly between them. */
  layoutId?: string;
  dot?: boolean;
  className?: string;
}) {
  const t = TONES[tone];
  return (
    <motion.span
      layoutId={layoutId}
      initial={{ opacity: 0, scale: 0.6 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.6 }}
      transition={spring}
      className={[
        'inline-flex items-center justify-center whitespace-nowrap font-mono font-semibold leading-none',
        dot ? 'size-3 rounded-full' : 'gap-1 rounded-full px-2 py-[5px] text-[10.5px]',
        t.solid,
        tone === 'accent' ? 'shadow-[0_0_0_4px_var(--accent-soft),0_6px_16px_-4px_var(--accent-glow)]' : 'shadow-sm',
        className,
      ].join(' ')}
    >
      {!dot && children}
    </motion.span>
  );
}

/* ------------------------------------------------------------------ */
/* Chip, Note, Stat                                                    */
/* ------------------------------------------------------------------ */

export function Chip({
  children,
  tone = 'neutral',
  icon: Icon,
  solid = false,
  className = '',
}: {
  children: React.ReactNode;
  tone?: Tone;
  icon?: LucideIcon;
  solid?: boolean;
  className?: string;
}) {
  const t = TONES[tone];
  return (
    <span
      className={[
        'inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-[3px] font-mono text-[10.5px] font-medium leading-none',
        solid ? t.solid : `${t.soft} ${tone === 'neutral' ? 'text-ink-2' : t.text}`,
        className,
      ].join(' ')}
    >
      {Icon && <Icon className="size-3" />}
      {children}
    </span>
  );
}

export function Note({
  children,
  tone = 'neutral',
  icon: Icon,
  className = '',
}: {
  children: React.ReactNode;
  tone?: Tone;
  icon?: LucideIcon;
  className?: string;
}) {
  const t = TONES[tone];
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={spring}
      className={[
        'rich inline-flex max-w-sm items-start gap-2 rounded-xl border px-3 py-2 text-[13px] leading-snug shadow-sm',
        tone === 'neutral' ? 'border-line-2 bg-surface text-ink-2' : `${t.border} ${t.soft} text-ink-2`,
        className,
      ].join(' ')}
    >
      {Icon && <Icon className={`mt-[1px] size-4 shrink-0 ${tone === 'neutral' ? 'text-ink-3' : t.text}`} />}
      <span>{children}</span>
    </motion.div>
  );
}

export function Stat({
  value,
  label,
  tone = 'neutral',
  size = 'md',
  className = '',
}: {
  value: React.ReactNode;
  label: React.ReactNode;
  tone?: Tone;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}) {
  const valueSize = { sm: 'text-[22px]', md: 'text-[30px]', lg: 'text-[44px]' }[size];
  return (
    <div className={`flex flex-col ${className}`}>
      <span
        className={`tabular font-semibold leading-none tracking-[-0.03em] ${valueSize} ${tone === 'neutral' ? 'text-ink' : TONES[tone].text}`}
      >
        {value}
      </span>
      <span className="mt-1.5 text-[12.5px] leading-snug text-ink-3">{label}</span>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Meter                                                               */
/* ------------------------------------------------------------------ */

export function Meter({
  label,
  value,
  max = 100,
  unit = '',
  tone = 'accent',
  format,
  thresholds,
  className = '',
  height = 8,
}: {
  label?: React.ReactNode;
  value: number;
  max?: number;
  unit?: string;
  tone?: Tone;
  format?: (v: number) => string;
  /** Auto-colour: above warn → amber, above bad → red. */
  thresholds?: { warn: number; bad: number };
  className?: string;
  height?: number;
}) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  let resolved: Tone = tone;
  if (thresholds) resolved = value >= thresholds.bad ? 'bad' : value >= thresholds.warn ? 'warn' : 'ok';
  const fill = { accent: 'bg-accent', ok: 'bg-ok', warn: 'bg-warn', bad: 'bg-bad', info: 'bg-info', neutral: 'bg-ink-2', muted: 'bg-ink-4' }[resolved];
  return (
    <div className={`w-full min-w-[120px] ${className}`}>
      {(label || unit || format) && (
        <div className="mb-1.5 flex items-baseline justify-between gap-3 text-[12px]">
          <span className="text-ink-3">{label}</span>
          <span className="tabular font-mono font-medium text-ink">
            {format ? format(value) : `${Math.round(value)}${unit}`}
          </span>
        </div>
      )}
      <div className="w-full overflow-hidden rounded-full bg-surface-3" style={{ height }}>
        <motion.div
          className={`h-full rounded-full ${fill}`}
          initial={false}
          animate={{ width: `${pct}%` }}
          transition={{ type: 'spring', stiffness: 140, damping: 22 }}
        />
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Layers (a stack)                                                    */
/* ------------------------------------------------------------------ */

export interface LayerItem {
  key: string;
  label: React.ReactNode;
  meta?: React.ReactNode;
  tone?: Tone;
  state?: BrickState;
  icon?: LucideIcon;
}

export type BrickState = 'normal' | 'active' | 'dim' | 'ghost' | 'solid';

/** One labelled block: a layer, a piece of a stack, a slice of memory. */
export function Brick({
  label,
  meta,
  icon: Icon,
  tone = 'neutral',
  state = 'normal',
  size = 'md',
  delay = 0,
  layoutId,
  className = '',
  children,
}: {
  label: React.ReactNode;
  meta?: React.ReactNode;
  icon?: LucideIcon;
  tone?: Tone;
  state?: BrickState;
  size?: 'sm' | 'md';
  /** Entrance delay in seconds. */
  delay?: number;
  layoutId?: string;
  className?: string;
  children?: React.ReactNode;
}) {
  const t = TONES[tone];
  const a = tone === 'neutral' ? TONES.accent : t;
  const solid = state === 'solid';
  return (
    <motion.div
      layout
      layoutId={layoutId}
      initial={{ opacity: 0, y: -12, scale: 0.98 }}
      animate={{ opacity: state === 'dim' ? 0.38 : 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -8, scale: 0.98 }}
      transition={{ ...spring, delay }}
      className={[
        'flex min-w-0 items-center justify-between gap-2.5 rounded-xl border transition-[background-color,border-color,box-shadow] duration-300',
        size === 'sm' ? 'px-2.5 py-1.5' : 'px-3.5 py-2.5',
        state === 'ghost'
          ? 'border-dashed border-line-2 bg-transparent'
          : solid
            ? `border-transparent ${tone === 'neutral' ? 'bg-ink text-paper' : t.solid}`
            : state === 'active'
              ? `${a.border} ${a.soft} ${a.ring}`
              : tone === 'neutral'
                ? 'border-line-2 bg-surface shadow-xs'
                : `${t.border} ${t.soft}`,
        className,
      ].join(' ')}
    >
      <span className="flex min-w-0 items-center gap-2">
        {Icon && (
          <Icon
            className={`size-4 shrink-0 ${solid ? '' : state === 'active' ? a.text : tone === 'neutral' ? 'text-ink-3' : t.text}`}
          />
        )}
        <span
          className={[
            'truncate font-mono',
            size === 'sm' ? 'text-[11.5px]' : 'text-[12.5px]',
            state === 'ghost' ? 'text-ink-4' : solid ? '' : 'text-ink',
          ].join(' ')}
        >
          {label}
        </span>
      </span>
      {children}
      {meta && (
        <span className={`shrink-0 font-mono text-[11px] ${solid ? 'opacity-70' : 'text-ink-3'}`}>{meta}</span>
      )}
    </motion.div>
  );
}

export function Layers({
  items,
  className = '',
  compact = false,
  stagger = 0,
  staggerFrom = 'top',
}: {
  items: LayerItem[];
  className?: string;
  compact?: boolean;
  /** Seconds between each layer's entrance, for a stacking effect. */
  stagger?: number;
  /** Which end enters first. Use 'bottom' for things that are built up from a base. */
  staggerFrom?: 'top' | 'bottom';
}) {
  return (
    <div className={`flex w-full flex-col gap-1.5 ${className}`}>
      <AnimatePresence initial={false}>
        {items.map((item, index) => (
          <Brick
            key={item.key}
            label={item.label}
            meta={item.meta}
            icon={item.icon}
            tone={item.tone}
            state={item.state}
            size={compact ? 'sm' : 'md'}
            delay={stagger ? (staggerFrom === 'bottom' ? items.length - 1 - index : index) * stagger : 0}
          />
        ))}
      </AnimatePresence>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* KV and CodeCard                                                     */
/* ------------------------------------------------------------------ */

export function KV({
  rows,
  highlight: hl = [],
  className = '',
}: {
  rows: [React.ReactNode, React.ReactNode][];
  /** Row indexes to highlight. */
  highlight?: number[];
  className?: string;
}) {
  return (
    <div className={`overflow-hidden rounded-xl border border-line-2 bg-surface font-mono text-[12px] ${className}`}>
      {rows.map(([k, v], i) => (
        <div
          key={i}
          className={[
            'flex items-baseline gap-3 px-3 py-1.5 transition-colors duration-300',
            i > 0 ? 'border-t border-line' : '',
            hl.includes(i) ? 'bg-accent-soft' : '',
          ].join(' ')}
        >
          <span className={`shrink-0 ${hl.includes(i) ? 'text-accent-ink' : 'text-ink-3'}`}>{k}</span>
          <span className="min-w-0 break-all text-ink">{v}</span>
        </div>
      ))}
    </div>
  );
}

const DIFF_BG = { add: 'bg-ok-soft', del: 'bg-bad-soft', chg: 'bg-warn-soft' } as const;

export function CodeCard({
  title,
  code,
  lang = 'text',
  highlight: hl = [],
  dim = [],
  className = '',
  maxWidth,
}: {
  title?: React.ReactNode;
  code: string;
  lang?: string;
  /** 1-based line numbers to highlight. */
  highlight?: number[];
  /** 1-based line numbers to fade. */
  dim?: number[];
  className?: string;
  maxWidth?: number;
}) {
  const lines = code.replace(/\n$/, '').split('\n');
  const isDiff = normalizeLang(lang) === 'diff';
  return (
    <div
      className={`w-full overflow-hidden rounded-2xl border border-line-2 bg-surface text-left shadow-sm ${className}`}
      style={maxWidth ? { maxWidth } : undefined}
    >
      {title && (
        <div className="flex items-center gap-2 border-b border-line bg-surface-2/60 px-3.5 py-2 font-mono text-[11px] text-ink-3">
          <span className="flex gap-1">
            <span className="size-2 rounded-full bg-line-3" />
            <span className="size-2 rounded-full bg-line-3" />
            <span className="size-2 rounded-full bg-line-3" />
          </span>
          <span className="ml-1">{title}</span>
        </div>
      )}
      <pre className="ltr overflow-x-auto py-2.5 font-mono text-[12.5px] leading-[1.7]">
        {lines.map((line, i) => {
          const n = i + 1;
          const isHl = hl.includes(n);
          const isDim = dim.includes(n);
          const dk = isDiff ? diffKind(line) : null;
          return (
            <div
              key={i}
              className={[
                'relative px-3.5 transition-[background-color,opacity] duration-300',
                isHl ? 'bg-accent-soft' : dk ? DIFF_BG[dk] : '',
                isDim ? 'opacity-35' : '',
              ].join(' ')}
            >
              {isHl && <span className="absolute inset-y-0 left-0 w-[3px] bg-accent" />}
              <span dangerouslySetInnerHTML={{ __html: highlight(line, lang) || '&nbsp;' }} />
            </div>
          );
        })}
      </pre>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Cells (grids of small squares: memory pages, bits, disk blocks)     */
/* ------------------------------------------------------------------ */

export function Cells({
  items,
  cols = 8,
  size = 28,
  className = '',
}: {
  items: { key?: string; label?: React.ReactNode; tone?: Tone; active?: boolean; empty?: boolean }[];
  cols?: number;
  size?: number;
  className?: string;
}) {
  return (
    <div
      className={`grid gap-1 ${className}`}
      style={{ gridTemplateColumns: `repeat(${cols}, ${size}px)` }}
    >
      {items.map((c, i) => {
        const t = TONES[c.tone ?? 'neutral'];
        return (
          <motion.div
            key={c.key ?? i}
            initial={false}
            animate={{ scale: c.active ? 1.08 : 1 }}
            transition={spring}
            className={[
              'grid place-items-center rounded-md border font-mono text-[10px] font-semibold transition-colors duration-300',
              c.empty
                ? 'border-dashed border-line-2 bg-transparent text-ink-4'
                : c.active
                  ? `${TONES.accent.solid} border-transparent`
                  : c.tone && c.tone !== 'neutral'
                    ? `${t.soft} ${t.border} ${t.text}`
                    : 'border-line-2 bg-surface text-ink-2',
            ].join(' ')}
            style={{ width: size, height: size }}
          >
            {c.label}
          </motion.div>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Caption under a scene (small, centred)                              */
/* ------------------------------------------------------------------ */

export function SceneLabel({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <p className={`rich mt-4 text-center text-[12.5px] leading-snug text-ink-3 ${className}`}>{children}</p>
  );
}
