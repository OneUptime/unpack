import React, { createContext, useContext, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  FlaskConical,
  Lightbulb,
  RotateCcw,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { type Difficulty } from '../data/sites';

export interface GuideViewFilter {
  levelFilter: 'All' | Difficulty;
  labsOnly: boolean;
}

export const GuideViewContext = createContext<GuideViewFilter>({
  levelFilter: 'All',
  labsOnly: false,
});

export function DifficultyBadge({ level }: { level: Difficulty }) {
  const styles: Record<Difficulty, string> = {
    Beginner:
      'bg-emerald-50 text-emerald-800 border-emerald-200/80 dark:bg-emerald-500/12 dark:text-emerald-300 dark:border-emerald-500/25',
    Intermediate:
      'bg-amber-50 text-amber-800 border-amber-200/80 dark:bg-amber-500/12 dark:text-amber-300 dark:border-amber-500/25',
    Advanced:
      'bg-indigo-50 text-indigo-800 border-indigo-200/80 dark:bg-indigo-500/12 dark:text-indigo-300 dark:border-indigo-500/25',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-wide ${styles[level]}`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          level === 'Beginner'
            ? 'bg-emerald-500'
            : level === 'Intermediate'
              ? 'bg-amber-500'
              : 'bg-indigo-500'
        }`}
      />
      {level}
    </span>
  );
}

export function ChapterSection({
  id,
  number,
  title,
  subtitle,
  difficulty,
  readTime,
  children,
}: {
  id: string;
  number: string;
  title: string;
  subtitle: string;
  difficulty: Difficulty;
  readTime: string;
  children: React.ReactNode;
}) {
  const { levelFilter } = useContext(GuideViewContext);
  if (levelFilter !== 'All' && levelFilter !== difficulty) {
    return null;
  }

  return (
    <motion.section
      id={id}
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.04 }}
      transition={{ duration: 0.35, ease: 'easeOut' }}
      className="chapter-section scroll-mt-40 py-14 border-b border-zinc-200/75 dark:border-slate-800/75 last:border-b-0"
    >
      <div className="mb-8">
        <div className="flex flex-wrap items-center gap-2.5 mb-3.5">
          <span className="inline-flex items-center rounded-full border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-slate-600 dark:text-slate-300 shadow-2xs">
            CHAPTER {number}
          </span>
          <DifficultyBadge level={difficulty} />
          <span className="text-xs font-medium text-slate-400 dark:text-slate-500">{readTime}</span>
        </div>
        <h2 className="font-display text-2xl sm:text-[2rem] font-extrabold text-slate-950 dark:text-white tracking-tight leading-tight">
          {title}
        </h2>
        <p className="mt-3 text-base sm:text-[17px] text-slate-500 dark:text-slate-400 leading-relaxed max-w-3xl">
          {subtitle}
        </p>
      </div>
      <div className="chapter-prose space-y-6 text-[15.5px] leading-[1.78] text-slate-700 dark:text-slate-300">
        {children}
      </div>
    </motion.section>
  );
}

export function InteractiveLab({
  title,
  subtitle,
  badge = 'Interactive Lab',
  onReset,
  controls,
  children,
}: {
  title: string;
  subtitle?: string;
  badge?: string;
  onReset?: () => void;
  controls?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <motion.div
      data-interactive-lab="true"
      initial={{ opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.08 }}
      transition={{ duration: 0.35, ease: 'easeOut' }}
      className="my-8 overflow-hidden rounded-2xl border border-zinc-200/90 dark:border-slate-800 bg-white dark:bg-[#111622] shadow-lab"
    >
      {/* Precision Instrument Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200/80 dark:border-slate-800/90 bg-white dark:bg-[#131927] px-5 py-4">
        <div className="flex items-start gap-3">
          <div
            className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border"
            style={{
              backgroundColor: 'var(--accent-soft)',
              borderColor: 'var(--accent-border)',
              color: 'var(--accent)',
            }}
          >
            <FlaskConical className="h-4 w-4" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="inline-flex items-center gap-1.5 font-mono text-[10.5px] font-bold uppercase tracking-wider"
                style={{ color: 'var(--accent)' }}
              >
                <span
                  className="h-1.5 w-1.5 rounded-full animate-pulse"
                  style={{ backgroundColor: 'var(--accent)' }}
                />
                {badge}
              </span>
            </div>
            <h3 className="text-[15px] sm:text-base font-bold text-slate-950 dark:text-white tracking-tight mt-0.5">
              {title}
            </h3>
            {subtitle && (
              <p className="mt-0.5 text-xs sm:text-[13px] text-slate-500 dark:text-slate-400">
                {subtitle}
              </p>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2">
          {controls}
          {onReset && (
            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200 dark:border-slate-700 bg-zinc-50 dark:bg-slate-800/80 px-3 py-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-zinc-100 dark:hover:bg-slate-700 hover:text-slate-900 dark:hover:text-white transition cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Recessed Architectural Lab Canvas */}
      <div className="p-3 sm:p-4 bg-white dark:bg-[#111622]">
        <div className="bg-dot-grid rounded-xl border border-zinc-200/75 dark:border-slate-800/80 p-4 sm:p-6">
          {children}
        </div>
      </div>
    </motion.div>
  );
}

export function Callout({
  type = 'analogy',
  title,
  children,
}: {
  type?: 'analogy' | 'takeaway' | 'warning' | 'tip';
  title: string;
  children: React.ReactNode;
}) {
  const config = {
    analogy: {
      icon: Lightbulb,
      bar: 'bg-sky-500',
      box: 'border-zinc-200/90 dark:border-slate-800 bg-white dark:bg-slate-900/70',
      iconBg: 'bg-sky-50 text-sky-600 dark:bg-sky-500/15 dark:text-sky-400',
      titleColor: 'text-slate-950 dark:text-white',
    },
    takeaway: {
      icon: Sparkles,
      bar: 'bg-emerald-500',
      box: 'border-zinc-200/90 dark:border-slate-800 bg-white dark:bg-slate-900/70',
      iconBg: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400',
      titleColor: 'text-slate-950 dark:text-white',
    },
    warning: {
      icon: AlertTriangle,
      bar: 'bg-amber-500',
      box: 'border-amber-200/80 dark:border-amber-800/50 bg-amber-50/40 dark:bg-amber-950/20',
      iconBg: 'bg-amber-100/80 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400',
      titleColor: 'text-slate-950 dark:text-white',
    },
    tip: {
      icon: BookOpen,
      bar: 'bg-indigo-500',
      box: 'border-zinc-200/90 dark:border-slate-800 bg-white dark:bg-slate-900/70',
      iconBg: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400',
      titleColor: 'text-slate-950 dark:text-white',
    },
  }[type];

  const Icon = config.icon;

  return (
    <div className={`relative my-6 overflow-hidden rounded-2xl border p-4 sm:p-5 shadow-posh ${config.box}`}>
      <div className={`absolute inset-y-0 start-0 w-1 ${config.bar}`} />
      <div className="flex items-start gap-3.5 ps-2">
        <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${config.iconBg}`}>
          <Icon className="h-4 w-4" />
        </div>
        <div className="min-w-0">
          <div className={`text-sm font-bold mb-1 ${config.titleColor}`}>{title}</div>
          <div className="text-[14.5px] leading-relaxed text-slate-600 dark:text-slate-300">
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}

export function CodeBlock({
  code,
  filename,
  language = 'bash',
  tabs,
}: {
  code?: string;
  filename?: string;
  language?: string;
  tabs?: { label: string; code: string; language?: string }[];
}) {
  const [activeTab, setActiveTab] = useState(0);
  const [copied, setCopied] = useState(false);

  const displayedCode = tabs ? tabs[activeTab]?.code ?? '' : code ?? '';
  const displayedLabel = tabs ? tabs[activeTab]?.label : filename ?? language;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(displayedCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard fallback ignored
    }
  };

  return (
    <div className="my-6 overflow-hidden rounded-2xl border border-zinc-200/90 dark:border-slate-800 bg-[#121722] text-slate-100 shadow-posh">
      <div className="flex items-center justify-between gap-2 border-b border-slate-800/90 bg-[#171d2b] px-4 py-2.5">
        <div className="flex items-center gap-2 overflow-x-auto">
          <div className="flex items-center gap-1.5 mr-2 shrink-0" aria-hidden="true">
            <span className="h-2.5 w-2.5 rounded-full bg-slate-700" />
            <span className="h-2.5 w-2.5 rounded-full bg-slate-700" />
            <span className="h-2.5 w-2.5 rounded-full bg-slate-700" />
          </div>
          {tabs ? (
            tabs.map((tab, i) => (
              <button
                key={tab.label}
                type="button"
                onClick={() => setActiveTab(i)}
                className={`rounded-lg px-2.5 py-1 font-mono text-xs font-medium transition cursor-pointer ${
                  i === activeTab
                    ? 'bg-slate-800 text-white shadow-xs'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))
          ) : (
            <span className="font-mono text-xs text-slate-400">{displayedLabel}</span>
          )}
        </div>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-800/60 px-2.5 py-1 text-xs font-medium text-slate-300 hover:bg-slate-700 hover:text-white transition cursor-pointer shrink-0"
        >
          {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <pre className="overflow-x-auto p-4 sm:p-5 font-mono text-[13px] leading-6 text-slate-200">
        <code>{displayedCode}</code>
      </pre>
    </div>
  );
}

export function DeepDive({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="my-5 overflow-hidden rounded-2xl border border-zinc-200/90 dark:border-slate-800 bg-white dark:bg-slate-900/60 shadow-2xs">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left hover:bg-zinc-50/90 dark:hover:bg-slate-800/50 transition cursor-pointer"
      >
        <div className="flex items-center gap-3">
          <span className="rounded-full border border-zinc-200 dark:border-slate-700 bg-zinc-50 dark:bg-slate-800 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
            Deep Dive
          </span>
          <span className="text-sm font-semibold text-slate-900 dark:text-white">{title}</span>
        </div>
        <ChevronDown
          className={`h-4 w-4 text-slate-400 transition-transform duration-200 ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="overflow-hidden"
          >
            <div className="border-t border-zinc-200/80 dark:border-slate-800 bg-zinc-50/50 dark:bg-slate-950/40 px-5 py-4 text-sm leading-relaxed text-slate-600 dark:text-slate-300 space-y-3">
              {children}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function QuickCheck({
  question,
  options,
  correctIndex,
  explanation,
}: {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}) {
  const [selected, setSelected] = useState<number | null>(null);
  const answered = selected !== null;
  const isCorrect = selected === correctIndex;

  return (
    <div className="my-7 rounded-2xl border border-zinc-200/90 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-5 sm:p-6 shadow-posh">
      <div className="flex items-center gap-2 mb-2.5">
        <span
          className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[10.5px] font-bold uppercase tracking-wider"
          style={{
            backgroundColor: 'var(--accent-soft)',
            borderColor: 'var(--accent-border)',
            color: 'var(--accent)',
          }}
        >
          Quick Check
        </span>
      </div>
      <p className="text-sm sm:text-[15.5px] font-bold text-slate-950 dark:text-white mb-4">
        {question}
      </p>
      <div className="grid gap-2.5">
        {options.map((opt, idx) => {
          let stateClasses =
            'border-zinc-200/90 dark:border-slate-800 bg-zinc-50/60 dark:bg-slate-950/40 text-slate-800 dark:text-slate-200 hover:border-slate-400 dark:hover:border-slate-600 hover:bg-white dark:hover:bg-slate-900';
          if (answered) {
            if (idx === correctIndex) {
              stateClasses =
                'border-emerald-500/80 bg-emerald-50/80 dark:bg-emerald-500/12 text-emerald-950 dark:text-emerald-200';
            } else if (idx === selected) {
              stateClasses =
                'border-rose-400 bg-rose-50/80 dark:bg-rose-500/12 text-rose-950 dark:text-rose-200';
            } else {
              stateClasses = 'border-zinc-200/60 dark:border-slate-800 opacity-50';
            }
          }
          return (
            <button
              key={opt}
              type="button"
              onClick={() => setSelected(idx)}
              className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left text-sm font-medium transition cursor-pointer ${stateClasses}`}
            >
              <span>{opt}</span>
              {answered && idx === correctIndex && (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
              )}
              {answered && idx === selected && idx !== correctIndex && (
                <XCircle className="h-4 w-4 shrink-0 text-rose-500" />
              )}
            </button>
          );
        })}
      </div>
      <AnimatePresence>
        {answered && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            className={`mt-4 rounded-xl p-4 text-sm leading-relaxed ${
              isCorrect
                ? 'bg-emerald-50/90 text-emerald-950 dark:bg-emerald-500/10 dark:text-emerald-200 border border-emerald-200/80 dark:border-emerald-500/25'
                : 'bg-amber-50/90 text-amber-950 dark:bg-amber-500/10 dark:text-amber-200 border border-amber-200/80 dark:border-amber-500/25'
            }`}
          >
            <strong className="mr-1.5">{isCorrect ? 'Spot on!' : 'Not quite:'}</strong>
            {explanation}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function ConceptGrid({
  items,
  cols = 3,
}: {
  items: { title: string; badge?: string; description: string }[];
  cols?: 2 | 3;
}) {
  return (
    <div
      className={`my-6 grid gap-4 ${
        cols === 2 ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
      }`}
    >
      {items.map((item) => (
        <div
          key={item.title}
          className="rounded-2xl border border-zinc-200/90 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-4 sm:p-5 shadow-2xs hover:shadow-posh transition-shadow"
        >
          <div className="flex items-center justify-between gap-2 mb-2">
            <h4 className="font-bold text-sm text-slate-950 dark:text-white">{item.title}</h4>
            {item.badge && (
              <span className="rounded-full border border-zinc-200 dark:border-slate-700 bg-zinc-50 dark:bg-slate-800 px-2 py-0.5 font-mono text-[10px] font-semibold text-slate-600 dark:text-slate-300">
                {item.badge}
              </span>
            )}
          </div>
          <p className="text-[13px] leading-relaxed text-slate-600 dark:text-slate-400">
            {item.description}
          </p>
        </div>
      ))}
    </div>
  );
}
