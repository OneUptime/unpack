import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  Check,
  ChevronDown,
  Info,
  Lightbulb,
  Plus,
  Server,
  Sparkles,
  X,
  type LucideIcon,
} from 'lucide-react';
import { useStaticRender } from '../utils/staticRender';

/* ------------------------------------------------------------------ */
/* Lead paragraph                                                      */
/* ------------------------------------------------------------------ */

export function Lead({ children }: { children: React.ReactNode }) {
  return (
    <p className="!text-[1.3rem] !leading-[1.6] !text-ink sm:!text-[1.4rem]" style={{ letterSpacing: '-0.012em' }}>
      {children}
    </p>
  );
}

/* ------------------------------------------------------------------ */
/* Callouts                                                            */
/* ------------------------------------------------------------------ */

type CalloutKind = 'analogy' | 'note' | 'warning' | 'production' | 'insight';

const CALLOUT: Record<CalloutKind, { label: string; icon: LucideIcon; iconCls: string; boxCls: string }> = {
  analogy: {
    label: 'Think of it like this',
    icon: Lightbulb,
    iconCls: 'bg-accent-soft text-accent-ink',
    boxCls: 'border-line bg-surface',
  },
  note: {
    label: 'Good to know',
    icon: Info,
    iconCls: 'bg-info-soft text-info',
    boxCls: 'border-line bg-surface',
  },
  warning: {
    label: 'Watch out',
    icon: AlertTriangle,
    iconCls: 'bg-warn-soft text-warn',
    boxCls: 'border-warn-line bg-warn-soft',
  },
  production: {
    label: 'In production',
    icon: Server,
    iconCls: 'bg-surface-2 text-ink-2',
    boxCls: 'border-line bg-surface',
  },
  insight: {
    label: 'The key insight',
    icon: Sparkles,
    iconCls: 'bg-accent text-on-accent',
    boxCls: 'border-accent-line bg-accent-soft',
  },
};

export function Callout({
  kind = 'note',
  title,
  children,
}: {
  kind?: CalloutKind;
  title?: React.ReactNode;
  children: React.ReactNode;
}) {
  const c = CALLOUT[kind];
  const Icon = c.icon;
  const isStatic = useStaticRender();
  if (isStatic) {
    return (
      <aside data-callout={c.label}>
        <p>
          <strong>
            {c.label}
            {title ? (
              <>
                {': '}
                {title}
              </>
            ) : null}
          </strong>
        </p>
        <div>{children}</div>
      </aside>
    );
  }
  return (
    <aside className={`blk flex gap-4 rounded-[20px] border p-5 sm:p-6 ${c.boxCls}`}>
      <span className={`grid size-9 shrink-0 place-items-center rounded-full ${c.iconCls}`}>
        <Icon className="size-[18px]" />
      </span>
      <div className="min-w-0 flex-1">
        <div className="kicker text-ink-3">{c.label}</div>
        {title && (
          <div className="mt-1.5 text-[17px] font-semibold leading-snug tracking-[-0.012em] text-ink">{title}</div>
        )}
        <div className="prose-in mt-1.5 text-[16.5px] leading-[1.65] text-ink-2">{children}</div>
      </div>
    </aside>
  );
}

export const Analogy = (p: { title?: React.ReactNode; children: React.ReactNode }) => <Callout kind="analogy" {...p} />;
export const Note = (p: { title?: React.ReactNode; children: React.ReactNode }) => <Callout kind="note" {...p} />;
export const Warning = (p: { title?: React.ReactNode; children: React.ReactNode }) => <Callout kind="warning" {...p} />;
export const InProduction = (p: { title?: React.ReactNode; children: React.ReactNode }) => (
  <Callout kind="production" {...p} />
);
export const Insight = (p: { title?: React.ReactNode; children: React.ReactNode }) => <Callout kind="insight" {...p} />;

/* ------------------------------------------------------------------ */
/* Go deeper (collapsible)                                             */
/* ------------------------------------------------------------------ */

export function Deeper({ title, children }: { title: React.ReactNode; children: React.ReactNode }) {
  const isStatic = useStaticRender();
  const [open, setOpen] = useState(false);
  if (isStatic) {
    return (
      <details open>
        <summary>Go deeper: {title}</summary>
        <div>{children}</div>
      </details>
    );
  }
  return (
    <div className="blk overflow-hidden rounded-[20px] border border-line bg-surface">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex w-full items-center gap-3.5 px-5 py-4 text-left transition hover:bg-surface-2/60 sm:px-6"
      >
        <span className="grid size-7 shrink-0 place-items-center rounded-full border border-line-2 text-ink-2">
          <motion.span animate={{ rotate: open ? 45 : 0 }} transition={{ duration: 0.2 }}>
            <Plus className="size-4" />
          </motion.span>
        </span>
        <span className="min-w-0 flex-1">
          <span className="kicker block text-ink-3">Go deeper</span>
          <span className="mt-0.5 block text-[16px] font-semibold tracking-[-0.01em] text-ink">{title}</span>
        </span>
        <ChevronDown className={`size-4 shrink-0 text-ink-3 transition ${open ? 'rotate-180' : ''}`} />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.28, ease: [0.2, 0.7, 0.2, 1] }}
          >
            <div className="prose-in border-t border-line px-5 pb-6 pt-5 text-[16px] leading-[1.7] text-ink-2 sm:px-6">
              {children}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Term: a word with a definition on hover                             */
/* ------------------------------------------------------------------ */

export function Term({ children, def }: { children: React.ReactNode; def: React.ReactNode }) {
  const isStatic = useStaticRender();
  if (isStatic) {
    return <dfn title={textOf(def)}>{children}</dfn>;
  }
  return (
    <span className="group/term relative inline-block cursor-help" tabIndex={0}>
      <span className="underline decoration-ink-4 decoration-dotted decoration-[1.5px] underline-offset-[5px] transition group-hover/term:decoration-accent">
        {children}
      </span>
      <span
        role="tooltip"
        className="pointer-events-none invisible absolute bottom-full left-1/2 z-30 mb-2 w-[min(18rem,80vw)] -translate-x-1/2 translate-y-1 rounded-xl border border-line-2 bg-surface px-3.5 py-2.5 text-left text-[13.5px] font-normal leading-snug text-ink-2 opacity-0 shadow-lg transition duration-150 group-hover/term:visible group-hover/term:translate-y-0 group-hover/term:opacity-100 group-focus/term:visible group-focus/term:translate-y-0 group-focus/term:opacity-100"
      >
        {def}
      </span>
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Quiz                                                                */
/* ------------------------------------------------------------------ */

/** The plain text of a React node, used to seed the option order. */
function textOf(node: React.ReactNode): string {
  if (node == null || typeof node === 'boolean') return '';
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(textOf).join('');
  if (React.isValidElement(node)) return textOf((node.props as { children?: React.ReactNode }).children);
  return '';
}

/**
 * The order to show the options in. Authors tend to put the right answer second, so the answer
 * moves to a slot chosen by a hash of the question: stable on every visit, different from one
 * quiz to the next. The wrong options keep their written order around it.
 */
function optionOrder(question: React.ReactNode, count: number, answer: number, ordered: boolean): number[] {
  const written = Array.from({ length: count }, (_, i) => i);
  if (ordered || answer < 0 || answer >= count) return written;
  let hash = 2166136261;
  for (const ch of textOf(question)) {
    hash ^= ch.codePointAt(0)!;
    hash = Math.imul(hash, 16777619);
  }
  const others = written.filter((i) => i !== answer);
  others.splice((hash >>> 0) % count, 0, answer);
  return others;
}

export function Quiz({
  question,
  options,
  answer,
  explain,
  ordered = false,
  onCorrect,
}: {
  question: React.ReactNode;
  options: React.ReactNode[];
  /** Index of the correct option, as written. The quiz may show it in another slot. */
  answer: number;
  /** Why the answer is right (shown after any choice). Name options by content, never by position. */
  explain: React.ReactNode;
  /** Keep the written order, for options that form a sequence such as numbers. */
  ordered?: boolean;
  onCorrect?: () => void;
}) {
  const isStatic = useStaticRender();
  const [picked, setPicked] = useState<number | null>(null);
  const answered = picked !== null;
  const correct = picked === answer;
  const order = useMemo(
    () => optionOrder(question, options.length, answer, ordered),
    [question, options.length, answer, ordered],
  );

  if (isStatic) {
    return (
      <section data-quiz="">
        <h4>Check yourself</h4>
        <p>{question}</p>
        <ol>
          {order.map((idx) => (
            <li key={idx}>{options[idx]}</li>
          ))}
        </ol>
        <details open>
          <summary>Answer</summary>
          <p>
            <strong>{options[answer]}</strong>
          </p>
          <p>{explain}</p>
        </details>
      </section>
    );
  }

  return (
    <div className="blk rounded-[22px] border border-line bg-surface p-5 shadow-sm sm:p-7">
      <div className="kicker flex items-center gap-2 text-accent-ink">
        <span className="size-1.5 rounded-full bg-accent" />
        Check yourself
      </div>
      <div className="mt-2.5 text-[18.5px] font-semibold leading-snug tracking-[-0.015em] text-ink">{question}</div>
      <div className="mt-5 grid gap-2">
        {order.map((i, slot) => {
          const opt = options[i];
          const isPicked = picked === i;
          const isAnswer = i === answer;
          const state = !answered ? 'idle' : isAnswer ? 'right' : isPicked ? 'wrong' : 'other';
          return (
            <button
              key={i}
              type="button"
              disabled={answered}
              onClick={() => {
                setPicked(i);
                if (i === answer) onCorrect?.();
              }}
              className={[
                'group/opt flex w-full items-center gap-3.5 rounded-2xl border px-4 py-3.5 text-left text-[15.5px] leading-snug transition',
                state === 'idle' && 'border-line-2 bg-surface hover:border-accent-line hover:bg-accent-soft',
                state === 'right' && 'border-ok-line bg-ok-soft text-ink',
                state === 'wrong' && 'border-bad-line bg-bad-soft text-ink',
                state === 'other' && 'border-line bg-surface opacity-50',
              ]
                .filter(Boolean)
                .join(' ')}
            >
              <span
                className={[
                  'grid size-7 shrink-0 place-items-center rounded-full border font-mono text-[12px] font-semibold transition',
                  state === 'idle' && 'border-line-2 text-ink-3 group-hover/opt:border-accent group-hover/opt:text-accent-ink',
                  state === 'right' && 'border-transparent bg-ok text-white dark:text-black',
                  state === 'wrong' && 'border-transparent bg-bad text-white dark:text-black',
                  state === 'other' && 'border-line text-ink-4',
                ]
                  .filter(Boolean)
                  .join(' ')}
              >
                {state === 'right' ? <Check className="size-4" /> : state === 'wrong' ? <X className="size-4" /> : String.fromCharCode(65 + slot)}
              </span>
              <span className="rich min-w-0 flex-1 text-ink-2">{opt}</span>
            </button>
          );
        })}
      </div>
      <AnimatePresence>
        {answered && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            transition={{ duration: 0.25 }}
            className="overflow-hidden"
          >
            <div className="mt-5 flex gap-3 rounded-2xl bg-surface-2 p-4 text-[15px] leading-relaxed text-ink-2">
              <span className={`mt-0.5 font-semibold ${correct ? 'text-ok' : 'text-bad'}`}>
                {correct ? 'Correct.' : 'Not quite.'}
              </span>
              <span className="rich">{explain}</span>
            </div>
            {!correct && (
              <button
                type="button"
                onClick={() => setPicked(null)}
                className="mt-3 text-[13.5px] font-medium text-ink-3 underline decoration-line-3 underline-offset-4 hover:text-ink"
              >
                Try again
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Takeaways                                                           */
/* ------------------------------------------------------------------ */

export function Takeaways({ items, title = 'Remember' }: { items: React.ReactNode[]; title?: React.ReactNode }) {
  const isStatic = useStaticRender();
  if (isStatic) {
    return (
      <section data-takeaways="">
        <h3>{title}</h3>
        <ul>
          {items.map((item, i) => (
            <li key={i}>{item}</li>
          ))}
        </ul>
      </section>
    );
  }
  return (
    <div className="blk relative overflow-hidden rounded-[24px] border border-line bg-surface p-6 shadow-md sm:p-8">
      <div className="pointer-events-none absolute -right-16 -top-16 size-48 rounded-full bg-accent-soft blur-2xl" />
      <div className="relative">
        <div className="kicker text-accent-ink">{title}</div>
        <ol className="mt-4 grid gap-4">
          {items.map((item, i) => (
            <li key={i} className="flex gap-4">
              <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-full bg-accent font-mono text-[12px] font-semibold text-on-accent">
                {i + 1}
              </span>
              <span className="rich pretty text-[16.5px] leading-[1.6] text-ink-2">{item}</span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Table                                                               */
/* ------------------------------------------------------------------ */

export function Table({
  head,
  rows,
  highlightCol,
  className = '',
}: {
  head: React.ReactNode[];
  rows: React.ReactNode[][];
  /** Column index to tint with the accent. */
  highlightCol?: number;
  className?: string;
}) {
  return (
    <div className={`blk overflow-x-auto rounded-[20px] border border-line bg-surface ${className}`}>
      <table className="w-full min-w-[480px] border-collapse text-left text-[14.5px]">
        <thead>
          <tr className="border-b border-line">
            {head.map((h, i) => (
              <th
                key={i}
                className={`px-4 py-3 text-[12.5px] font-semibold text-ink ${i === highlightCol ? 'bg-accent-soft text-accent-ink' : ''}`}
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, ri) => (
            <tr key={ri} className="border-b border-line last:border-0">
              {r.map((c, ci) => (
                <td
                  key={ci}
                  className={`rich px-4 py-3 align-top leading-snug ${ci === 0 ? 'font-medium text-ink' : 'text-ink-2'} ${ci === highlightCol ? 'bg-accent-soft/60' : ''}`}
                >
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Steps: a numbered procedure                                         */
/* ------------------------------------------------------------------ */

export function Steps({ items }: { items: { title: React.ReactNode; body?: React.ReactNode }[] }) {
  const isStatic = useStaticRender();
  if (isStatic) {
    return (
      <ol data-steps="">
        {items.map((it, i) => (
          <li key={i}>
            <strong>{it.title}</strong>
            {it.body ? <> — {it.body}</> : null}
          </li>
        ))}
      </ol>
    );
  }
  return (
    <ol className="blk relative grid gap-0">
      {items.map((it, i) => (
        <li key={i} className="relative flex gap-4 pb-6 last:pb-0">
          {i < items.length - 1 && <span className="absolute left-[13px] top-8 bottom-0 w-px bg-line-2" />}
          <span className="relative grid size-7 shrink-0 place-items-center rounded-full border border-line-2 bg-surface font-mono text-[12px] font-semibold text-ink">
            {i + 1}
          </span>
          <div className="min-w-0 pt-0.5">
            <div className="text-[16.5px] font-semibold tracking-[-0.01em] text-ink">{it.title}</div>
            {it.body && <div className="prose-in mt-1 text-[16px] leading-[1.65] text-ink-2">{it.body}</div>}
          </div>
        </li>
      ))}
    </ol>
  );
}

/* ------------------------------------------------------------------ */
/* Kbd                                                                 */
/* ------------------------------------------------------------------ */

export function Kbd({ children }: { children: React.ReactNode }) {
  return (
    <kbd className="inline-flex h-[22px] min-w-[22px] items-center justify-center rounded-md border border-line-2 border-b-[2px] bg-surface px-1.5 font-mono text-[11px] font-medium text-ink-2">
      {children}
    </kbd>
  );
}
