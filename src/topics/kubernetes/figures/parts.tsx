/**
 * Small pieces every Kubernetes figure shares, so pods and machines look the same
 * in every lesson:
 *
 *   Pod     = one running copy of your app (a small pill with a status dot)
 *   Machine = one worker node (a solid box that holds pods)
 *   ResBar  = how much of a node's CPU or memory is already requested
 *
 * All follow the scene kit's language (same borders, radii, tokens and springs).
 */
import React from 'react';
import { motion } from 'framer-motion';
import { Server, ServerOff } from 'lucide-react';

export type PodPhase =
  | 'running' // healthy and serving
  | 'new' // just created: the thing to look at
  | 'starting' // scheduled, container not ready yet
  | 'pending' // no node yet
  | 'notready' // running, but failing its readiness probe
  | 'failed' // crashed / killed
  | 'lost' // gone with its node, or deleted
  | 'terminating'; // shutting down

const spring = { type: 'spring', stiffness: 320, damping: 30, mass: 0.9 } as const;

const PHASE: Record<PodPhase, { box: string; dot: string; text: string }> = {
  running: { box: 'border-line-2 bg-surface shadow-xs', dot: 'bg-ok', text: 'text-ink' },
  new: {
    box: 'border-accent bg-accent-soft shadow-[0_0_0_3px_var(--accent-soft)]',
    dot: 'bg-ok',
    text: 'text-ink',
  },
  starting: { box: 'border-dashed border-accent-line bg-accent-soft', dot: 'bg-ink-4', text: 'text-ink-2' },
  pending: { box: 'border-dashed border-line-3 bg-transparent', dot: 'bg-ink-4', text: 'text-ink-3' },
  notready: { box: 'border-warn-line bg-warn-soft', dot: 'bg-warn', text: 'text-ink' },
  failed: { box: 'border-bad-line bg-bad-soft', dot: 'bg-bad', text: 'text-ink' },
  lost: { box: 'border-dashed border-bad-line bg-transparent', dot: 'bg-bad', text: 'text-ink-3 line-through' },
  terminating: { box: 'border-line-2 bg-surface-2', dot: 'bg-ink-4', text: 'text-ink-4 line-through' },
};

export function Pod({
  name,
  phase = 'running',
  meta,
  layoutId,
  onClick,
  title,
  className = '',
}: {
  name: React.ReactNode;
  phase?: PodPhase;
  /** Small text on the right: a version, an IP, a request. */
  meta?: React.ReactNode;
  layoutId?: string;
  onClick?: () => void;
  title?: string;
  className?: string;
}) {
  const s = PHASE[phase];
  const Comp = onClick ? motion.button : motion.div;
  return (
    <Comp
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      title={title}
      layout
      layoutId={layoutId}
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: phase === 'terminating' ? 0.55 : 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.8 }}
      transition={spring}
      className={[
        'flex min-w-0 items-center gap-1.5 rounded-lg border px-2 py-[5px] text-left font-mono text-[11px] leading-none transition-colors duration-300',
        s.box,
        onClick ? 'cursor-pointer hover:border-bad-line hover:bg-bad-soft' : '',
        className,
      ].join(' ')}
    >
      <span className={`size-1.5 shrink-0 rounded-full transition-colors duration-300 ${s.dot}`} />
      <span className={`min-w-0 truncate ${s.text}`}>{name}</span>
      {meta !== undefined && meta !== null && (
        <span className="ml-auto shrink-0 pl-1 text-[10px] text-ink-3">{meta}</span>
      )}
    </Comp>
  );
}

export function Machine({
  name,
  down = false,
  active = false,
  dim = false,
  layoutId,
  action,
  children,
  className = '',
}: {
  name: React.ReactNode;
  /** The node has failed: red, with a crossed-out server icon. */
  down?: boolean;
  /** Highlight: the node this step is about. */
  active?: boolean;
  dim?: boolean;
  layoutId?: string;
  /** Something pinned to the top-right corner, e.g. a small round button. */
  action?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
}) {
  const Icon = down ? ServerOff : Server;
  return (
    <motion.div
      layout={layoutId ? true : undefined}
      layoutId={layoutId}
      initial={false}
      animate={{ opacity: dim ? 0.35 : 1 }}
      transition={spring}
      className={[
        'relative min-w-0 rounded-[18px] border-[1.5px] px-2 pb-2 pt-5 transition-[border-color,background-color,box-shadow] duration-300 sm:px-3 sm:pb-3 sm:pt-6',
        down
          ? 'border-bad-line bg-bad-soft'
          : active
            ? 'border-accent-line bg-surface shadow-[0_0_0_4px_var(--accent-soft),0_10px_30px_-10px_var(--accent-glow)]'
            : 'border-line-3 bg-surface/60',
        className,
      ].join(' ')}
    >
      <span
        className={[
          'absolute -top-[10px] left-2 inline-flex items-center gap-1 rounded-full border bg-surface px-2 py-[2px] font-mono text-[10px] font-medium uppercase tracking-[0.05em] shadow-xs sm:left-3',
          action ? 'max-w-[calc(100%-2.75rem)]' : 'max-w-[calc(100%-1rem)]',
          down ? 'border-bad-line text-bad' : active ? 'border-accent-line text-accent-ink' : 'border-line-2 text-ink-3',
        ].join(' ')}
      >
        {/* The icon gives way on phones so the node's name fits a narrow column. */}
        <Icon className="hidden size-3 shrink-0 min-[420px]:block" />
        <span className="truncate">{name}</span>
      </span>
      {action && <div className="absolute -top-3 right-2">{action}</div>}
      <div className="flex min-h-[25px] flex-col gap-1.5">{children}</div>
    </motion.div>
  );
}

const SUFFIX_CHARS = 'bcdfghjklmnpqrstvwxz2456789';

/** A pod-name suffix the way Kubernetes makes them: 5 characters, no vowels. */
export function suffix(): string {
  let s = '';
  for (let i = 0; i < 5; i++) s += SUFFIX_CHARS[Math.floor(Math.random() * SUFFIX_CHARS.length)];
  return s;
}

/**
 * A node's capacity for one resource: what pods there already request (grey), plus an
 * incoming pod's request (accent when it fits, red when it would overflow).
 */
export function ResBar({
  label,
  used,
  req = 0,
  total,
  unit = '',
}: {
  label: string;
  used: number;
  req?: number;
  total: number;
  unit?: string;
}) {
  const fits = used + req <= total;
  const pct = (x: number) => `${Math.max(0, Math.min(100, (x / total) * 100))}%`;
  return (
    <div className="min-w-0">
      <div className="flex items-baseline justify-between gap-1 font-mono text-[10px] leading-none text-ink-3">
        <span>{label}</span>
        <span className={req > 0 && !fits ? 'font-semibold text-bad' : ''}>
          {used}/{total}
          {unit}
        </span>
      </div>
      <div className="relative mt-1 h-2 overflow-hidden rounded-full bg-surface-3">
        <motion.div
          className="absolute inset-y-0 left-0 rounded-full bg-ink-4"
          initial={false}
          animate={{ width: pct(used) }}
          transition={{ type: 'spring', stiffness: 260, damping: 30 }}
        />
        <motion.div
          className={`absolute inset-y-0 ${fits ? 'bg-accent' : 'bg-bad'}`}
          initial={false}
          animate={{ left: pct(used), width: pct(req) }}
          transition={{ type: 'spring', stiffness: 260, damping: 30 }}
        />
      </div>
    </div>
  );
}
