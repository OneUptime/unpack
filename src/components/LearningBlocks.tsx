import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  Lightbulb,
  RotateCcw,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { type Difficulty } from '../data/sites';

export function DifficultyBadge({ level }: { level: Difficulty }) {
  const styles: Record<Difficulty, string> = {
    Beginner:
      'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/25',
    Intermediate:
      'bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/25',
    Advanced:
      'bg-violet-500/12 text-violet-700 dark:text-violet-300 border-violet-500/25',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-wide uppercase ${styles[level]}`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          level === 'Beginner'
            ? 'bg-emerald-500'
            : level === 'Intermediate'
              ? 'bg-amber-500'
              : 'bg-violet-500'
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
  return (
    <section id={id} className="scroll-mt-24 py-12 border-b border-zinc-200/80 dark:border-slate-800/80 last:border-b-0">
      <div className="mb-6">
        <div className="flex flex-wrap items-center gap-2.5 mb-3">
          <span
            className="inline-flex items-center rounded-md px-2 py-0.5 font-mono text-xs font-semibold"
            style={{
              backgroundColor: 'var(--accent-soft)',
              color: 'var(--accent)',
            }}
          >
            CHAPTER {number}
          </span>
          <DifficultyBadge level={difficulty} />
          <span className="text-xs text-slate-500 dark:text-slate-400">{readTime}</span>
        </div>
        <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
          {title}
        </h2>
        <p className="mt-2.5 text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed">
          {subtitle}
        </p>
      </div>
      <div className="space-y-6 text-[15.5px] leading-7 text-slate-700 dark:text-slate-300">
        {children}
      </div>
    </section>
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
    <div className="my-7 overflow-hidden rounded-2xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 shadow-[0_8px_30px_rgba(15,23,42,0.06)] dark:shadow-[0_12px_36px_rgba(0,0,0,0.4)]">
      {/* Header chrome */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200/80 dark:border-slate-800 bg-zinc-50/90 dark:bg-slate-900 px-4 sm:px-5 py-3.5">
        <div className="flex items-start sm:items-center gap-3">
          <div className="mt-1 sm:mt-0 flex items-center gap-1.5">
            <span
              className="h-2.5 w-2.5 rounded-full animate-pulse"
              style={{ backgroundColor: 'var(--accent)' }}
            />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="font-mono text-[10.5px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full"
                style={{
                  backgroundColor: 'var(--accent-soft)',
                  color: 'var(--accent)',
                }}
              >
                {badge}
              </span>
              <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                {title}
              </h3>
            </div>
            {subtitle && (
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2">
          {controls}
          {onReset && (
            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-zinc-100 dark:hover:bg-slate-700 transition cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Canvas */}
      <div className="bg-dot-grid p-4 sm:p-6">{children}</div>
    </div>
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
      box: 'border-sky-200/90 dark:border-sky-800/60 bg-sky-50/70 dark:bg-sky-950/30',
      iconColor: 'text-sky-600 dark:text-sky-400',
      titleColor: 'text-sky-950 dark:text-sky-200',
    },
    takeaway: {
      icon: Sparkles,
      box: 'border-emerald-200/90 dark:border-emerald-800/60 bg-emerald-50/70 dark:bg-emerald-950/30',
      iconColor: 'text-emerald-600 dark:text-emerald-400',
      titleColor: 'text-emerald-950 dark:text-emerald-200',
    },
    warning: {
      icon: AlertTriangle,
      box: 'border-amber-200/90 dark:border-amber-800/60 bg-amber-50/70 dark:bg-amber-950/30',
      iconColor: 'text-amber-600 dark:text-amber-400',
      titleColor: 'text-amber-950 dark:text-amber-200',
    },
    tip: {
      icon: BookOpen,
      box: 'border-violet-200/90 dark:border-violet-800/60 bg-violet-50/70 dark:bg-violet-950/30',
      iconColor: 'text-violet-600 dark:text-violet-400',
      titleColor: 'text-violet-950 dark:text-violet-200',
    },
  }[type];

  const Icon = config.icon;

  return (
    <div className={`my-5 rounded-xl border p-4 sm:p-5 ${config.box}`}>
      <div className="flex items-start gap-3">
        <Icon className={`h-5 w-5 mt-0.5 shrink-0 ${config.iconColor}`} />
        <div className="min-w-0">
          <div className={`text-sm font-bold mb-1 ${config.titleColor}`}>{title}</div>
          <div className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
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
    <div className="my-5 overflow-hidden rounded-xl border border-slate-800 bg-[#0d1117] text-slate-100 shadow-lg">
      <div className="flex items-center justify-between gap-2 border-b border-slate-800 bg-slate-900/90 px-3.5 py-2">
        <div className="flex items-center gap-1.5 overflow-x-auto">
          {tabs ? (
            tabs.map((tab, i) => (
              <button
                key={tab.label}
                type="button"
                onClick={() => setActiveTab(i)}
                className={`rounded-md px-2.5 py-1 font-mono text-xs font-medium transition cursor-pointer ${
                  i === activeTab
                    ? 'bg-slate-800 text-white shadow-sm'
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
          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs text-slate-400 hover:bg-slate-800 hover:text-white transition cursor-pointer shrink-0"
        >
          {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <pre className="overflow-x-auto p-4 font-mono text-[13px] leading-6 text-slate-200">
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
    <div className="my-5 overflow-hidden rounded-xl border border-zinc-200 dark:border-slate-800 bg-zinc-50/70 dark:bg-slate-900/50">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left hover:bg-zinc-100/70 dark:hover:bg-slate-800/60 transition cursor-pointer"
      >
        <div className="flex items-center gap-2.5">
          <span
            className="rounded px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase"
            style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
          >
            Deep Dive
          </span>
          <span className="text-sm font-semibold text-slate-900 dark:text-white">{title}</span>
        </div>
        <ChevronDown
          className={`h-4 w-4 text-slate-500 transition-transform duration-200 ${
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
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="border-t border-zinc-200/80 dark:border-slate-800 px-4 py-4 text-sm leading-relaxed text-slate-700 dark:text-slate-300 space-y-3">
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
    <div className="my-6 rounded-2xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-5 shadow-sm">
      <div className="flex items-center gap-2 mb-2">
        <span
          className="font-mono text-[10.5px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full"
          style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
        >
          Quick Check
        </span>
      </div>
      <p className="text-sm sm:text-base font-bold text-slate-900 dark:text-white mb-3.5">
        {question}
      </p>
      <div className="grid gap-2">
        {options.map((opt, idx) => {
          let stateClasses =
            'border-zinc-200 dark:border-slate-700 bg-zinc-50/70 dark:bg-slate-800/50 hover:border-slate-400 dark:hover:border-slate-500';
          if (answered) {
            if (idx === correctIndex) {
              stateClasses =
                'border-emerald-500 bg-emerald-500/12 text-emerald-900 dark:text-emerald-200';
            } else if (idx === selected) {
              stateClasses = 'border-rose-500 bg-rose-500/12 text-rose-900 dark:text-rose-200';
            } else {
              stateClasses = 'border-zinc-200/60 dark:border-slate-800 opacity-55';
            }
          }
          return (
            <button
              key={opt}
              type="button"
              onClick={() => setSelected(idx)}
              className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left text-sm font-medium transition cursor-pointer ${stateClasses}`}
            >
              <span>{opt}</span>
              {answered && idx === correctIndex && (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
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
            className={`mt-3.5 rounded-xl p-3.5 text-sm ${
              isCorrect
                ? 'bg-emerald-500/10 text-emerald-900 dark:text-emerald-200 border border-emerald-500/25'
                : 'bg-amber-500/10 text-amber-900 dark:text-amber-200 border border-amber-500/25'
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
      className={`my-5 grid gap-3.5 ${
        cols === 2 ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
      }`}
    >
      {items.map((item) => (
        <div
          key={item.title}
          className="rounded-xl border border-zinc-200/90 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-4 shadow-xs"
        >
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <h4 className="font-bold text-sm text-slate-900 dark:text-white">{item.title}</h4>
            {item.badge && (
              <span
                className="font-mono text-[10px] font-semibold px-2 py-0.5 rounded-full"
                style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
              >
                {item.badge}
              </span>
            )}
          </div>
          <p className="text-xs sm:text-[13px] leading-relaxed text-slate-600 dark:text-slate-400">
            {item.description}
          </p>
        </div>
      ))}
    </div>
  );
}
