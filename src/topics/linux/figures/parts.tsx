/**
 * Small pieces shared by the Linux figures.
 *
 * The “machine” picture: stacked bands for user space, kernel space and hardware, with the
 * system-call boundary drawn between user space and the kernel.
 *
 *   <Machine>
 *     <Band label="user space" edge="top">…</Band>
 *     <Boundary active />
 *     <Band label="kernel space" shade={1}>…</Band>
 *     <Band label="hardware" shade={2} edge="bottom" divider>…</Band>
 *   </Machine>
 */
import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Lock, type LucideIcon } from 'lucide-react';

export function Machine({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`w-full rounded-[22px] border-[1.5px] border-line-2 bg-surface/50 shadow-sm ${className}`}>
      {children}
    </div>
  );
}

type Edge = 'top' | 'middle' | 'bottom' | 'only';

export function Band({
  label,
  hint,
  active = false,
  ghost = false,
  shade = 0,
  edge = 'middle',
  divider = false,
  tight = false,
  children,
  className = '',
}: {
  label: React.ReactNode;
  /** Small grey text at the right of the label row (hidden on phones). */
  hint?: React.ReactNode;
  /** The band the current step is about. */
  active?: boolean;
  /** Not introduced yet: the label fades and the content is hidden (the layout doesn't move). */
  ghost?: boolean;
  /** Background tint: 0 none, 1 light, 2 a little darker. */
  shade?: 0 | 1 | 2;
  /** Which corners to round, to match the Machine's border. */
  edge?: Edge;
  /** Dashed line along the top edge. */
  divider?: boolean;
  /** Small gap under the label on phones too (use when the content has no node slots above it). */
  tight?: boolean;
  children: React.ReactNode;
  className?: string;
}) {
  const round = { top: 'rounded-t-[20px]', bottom: 'rounded-b-[20px]', only: 'rounded-[20px]', middle: '' }[edge];
  const bg = active
    ? 'bg-accent-soft'
    : ghost
      ? ''
      : shade === 1
        ? 'bg-surface-2/70'
        : shade === 2
          ? 'bg-surface-3/60'
          : '';
  return (
    <div
      className={[
        'px-3 pb-4 pt-2.5 transition-colors duration-300 sm:px-4',
        round,
        bg,
        divider ? 'border-t border-dashed border-line-2' : '',
        className,
      ].join(' ')}
    >
      <div className={`flex items-center justify-between gap-3 ${tight ? 'mb-1.5' : 'mb-6 sm:mb-1.5'}`}>
        <span
          className={[
            'font-mono text-[10.5px] font-medium uppercase tracking-[0.08em] transition-colors duration-300',
            active ? 'text-accent-ink' : ghost ? 'text-ink-4' : 'text-ink-3',
          ].join(' ')}
        >
          {label}
        </span>
        {hint && (
          <span
            className={`hidden font-mono text-[10.5px] transition-opacity duration-300 sm:block ${ghost ? 'text-ink-4 opacity-0' : 'text-ink-4'}`}
          >
            {hint}
          </span>
        )}
      </div>
      <motion.div initial={false} animate={{ opacity: ghost ? 0 : 1 }} transition={{ duration: 0.35 }}>
        {children}
      </motion.div>
    </div>
  );
}

/** The line between user space and the kernel. The only way through is a system call. */
export function Boundary({
  active = false,
  tone = 'accent',
  label = 'system calls only',
  icon: Icon = Lock,
  ghost = false,
}: {
  active?: boolean;
  tone?: 'accent' | 'bad';
  label?: React.ReactNode;
  icon?: LucideIcon;
  ghost?: boolean;
}) {
  const line = active ? (tone === 'bad' ? 'bg-bad' : 'bg-accent') : 'dash-x text-line-3';
  const pill = active
    ? tone === 'bad'
      ? 'border-bad-line bg-bad-soft text-bad'
      : 'border-accent-line bg-accent-soft text-accent-ink'
    : ghost
      ? 'border-line bg-surface text-ink-4'
      : 'border-line-2 bg-surface text-ink-3';
  return (
    <div className="flex items-center">
      <span className={`h-[2px] flex-1 transition-colors duration-300 ${line}`} />
      <span
        className={`mx-2 inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-[3px] font-mono text-[10.5px] font-medium uppercase tracking-[0.06em] transition-colors duration-300 ${pill}`}
      >
        <Icon className="size-3" />
        {label}
      </span>
      <span className={`h-[2px] flex-1 transition-colors duration-300 ${line}`} />
    </div>
  );
}

/**
 * Wrap a Node that may hold a flying Token, so the token stays on top of later nodes
 * while it travels between bands.
 */
export function Lift({ on, children, className = '' }: { on: boolean; children: React.ReactNode; className?: string }) {
  return <div className={`relative ${on ? 'z-20' : 'z-0'} ${className}`}>{children}</div>;
}

/**
 * A short list of facts: a mono key and a plain-language value that wraps normally
 * (KV breaks long values anywhere, which suits paths but not sentences).
 */
export function Facts({
  rows,
  highlight = [],
  keyWidth = 96,
  className = '',
}: {
  rows: [React.ReactNode, React.ReactNode][];
  /** Row indexes to highlight. */
  highlight?: number[];
  keyWidth?: number;
  className?: string;
}) {
  return (
    <div className={`overflow-hidden rounded-xl border border-line-2 bg-surface ${className}`}>
      {rows.map(([k, v], i) => (
        <div
          key={i}
          className={[
            'grid items-baseline gap-3 px-3 py-2 transition-colors duration-300',
            i > 0 ? 'border-t border-line' : '',
            highlight.includes(i) ? 'bg-accent-soft' : '',
          ].join(' ')}
          style={{ gridTemplateColumns: `${keyWidth}px minmax(0, 1fr)` }}
        >
          <span
            className={`min-w-0 break-words font-mono text-[12px] ${highlight.includes(i) ? 'text-accent-ink' : 'text-ink-3'}`}
          >
            {k}
          </span>
          <span className="rich min-w-0 text-[13px] leading-snug text-ink-2">{v}</span>
        </div>
      ))}
    </div>
  );
}

/** A small uppercase caption above a card in a scene. */
export function Eyebrow({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`mb-2 font-mono text-[10.5px] font-medium uppercase tracking-[0.08em] text-ink-3 ${className}`}>
      {children}
    </div>
  );
}

/**
 * One line of strace output. strace pads the call to column 40 before printing “= result”
 * (longer calls just get a single space).
 */
export function strace(call: string, result: string | number): string {
  return call.length >= 40 ? `${call} = ${result}` : `${call.padEnd(40)}= ${result}`;
}

/** A side panel whose content changes with the step: fades out, then the next one fades in. */
export function StepPanel({
  id,
  title,
  children,
  className = '',
}: {
  /** Change this to swap the content (usually the step number). */
  id: React.Key;
  title?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={id}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.25, ease: 'easeOut' }}
        >
          {title && <Eyebrow>{title}</Eyebrow>}
          {children}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
