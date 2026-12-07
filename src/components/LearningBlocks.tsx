import React, { createContext, useContext, useState } from 'react';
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

export type StudioViewMode = 'guided' | 'labs' | 'all';

export interface GuideViewFilter {
  viewMode: StudioViewMode;
  activeChapterId: string;
  levelFilter: 'All' | Difficulty;
  labsOnly: boolean;
}

export const GuideViewContext = createContext<GuideViewFilter>({
  viewMode: 'guided',
  activeChapterId: '',
  levelFilter: 'All',
  labsOnly: false,
});

export function DifficultyBadge({ level }: { level: Difficulty }) {
  const dotStyles: Record<Difficulty, string> = {
    Beginner: 'bg-emerald-500',
    Intermediate: 'bg-amber-500',
    Advanced: 'bg-indigo-500',
  };

  return (
    <span className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-500 dark:text-zinc-400">
      <span className={`h-2 w-2 rounded-full ${dotStyles[level]}`} />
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
  const { viewMode, activeChapterId, levelFilter } = useContext(GuideViewContext);

  if (viewMode === 'guided' && activeChapterId && id !== activeChapterId) {
    return null;
  }

  if (viewMode === 'all' && levelFilter !== 'All' && levelFilter !== difficulty) {
    return null;
  }

  const isGuided = viewMode === 'guided';
  const isLabs = viewMode === 'labs';

  return (
    <motion.section
      id={id}
      key={`${viewMode}-${id}`}
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: 'easeOut' }}
      className={`chapter-section scroll-mt-24 ${
        isGuided
          ? 'py-14 sm:py-20'
          : isLabs
            ? 'py-10 border-b border-zinc-900/6 dark:border-white/8 last:border-b-0'
            : 'py-16 sm:py-24 border-b border-zinc-900/6 dark:border-white/8 last:border-b-0'
      }`}
    >
      {/* Monumental, Posh Editorial Chapter Header */}
      <div className={`mx-auto ${isLabs ? 'max-w-[64rem] mb-6' : 'max-w-[52rem] mb-10 sm:mb-12'}`}>
        <div className="flex flex-wrap items-center gap-3 mb-4 text-sm text-zinc-400 dark:text-zinc-500">
          <span
            className="inline-flex items-center rounded-full px-3 py-1 font-mono text-xs font-semibold tracking-[0.1em] uppercase"
            style={{
              backgroundColor: 'var(--accent-soft)',
              color: 'var(--accent)',
            }}
          >
            {`CHAPTER ${number}`}
          </span>
          <DifficultyBadge level={difficulty} />
          <span aria-hidden="true">·</span>
          <span>{readTime}</span>
        </div>

        <h2
          className={`font-site-heading text-zinc-950 dark:text-zinc-50 leading-[1.06] tracking-tight ${
            isLabs ? 'text-3xl sm:text-4xl' : 'text-4xl sm:text-[3.35rem]'
          }`}
        >
          {title}
        </h2>

        {!isLabs && (
          <p className="chapter-header-subtitle mt-4 text-xl sm:text-[24px] text-zinc-500 dark:text-zinc-400 leading-[1.44] font-normal max-w-3xl">
            {subtitle}
          </p>
        )}
      </div>

      {/* Serene Big Typography + Wide Visual Labs */}
      <div className="chapter-prose space-y-8 text-[18.5px] sm:text-[19.5px] leading-[1.68] text-zinc-700 dark:text-zinc-300">
        {children}
      </div>
    </motion.section>
  );
}

/**
 * Luxury 2x2 Numbered Editorial Feature Grid — replaces cramped bullet boxes!
 * Breathes effortlessly, scans in 4 seconds, and feels like Apple / Stripe Press.
 */
export function KeyPoints({
  title,
  points,
}: {
  title?: string;
  points: { lead: string; text: string }[];
}) {
  return (
    <div className="my-10">
      {title && (
        <div className="flex items-center gap-3 mb-6">
          <span
            className="font-mono text-xs font-semibold uppercase tracking-[0.16em]"
            style={{ color: 'var(--accent)' }}
          >
            {title}
          </span>
          <span className="h-px flex-1 bg-zinc-900/8 dark:bg-white/10" />
        </div>
      )}

      <div
        className={`grid gap-5 sm:gap-6 ${
          points.length === 3 ? 'grid-cols-1 md:grid-cols-3' : 'grid-cols-1 sm:grid-cols-2'
        }`}
      >
        {points.map((pt, idx) => (
          <div
            key={pt.lead}
            className="group relative rounded-[22px] award-surface p-6 sm:p-7 transition-all duration-200 hover:-translate-y-0.5"
          >
            <div className="flex items-center gap-3 mb-3">
              <span
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-mono text-xs font-bold"
                style={{
                  backgroundColor: 'var(--accent-soft)',
                  color: 'var(--accent)',
                }}
              >
                {`0${idx + 1}`}
              </span>
              <h3 className="text-[19px] sm:text-[20px] font-semibold tracking-tight text-zinc-950 dark:text-white leading-snug">
                {pt.lead.replace(/\.$/, '')}
              </h3>
            </div>
            <p className="text-[16.5px] sm:text-[17px] leading-[1.58] text-zinc-600 dark:text-zinc-400">
              {pt.text}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function InteractiveLab({
  title,
  subtitle,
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
    <div
      data-interactive-lab="true"
      className="my-12 sm:my-16 w-full overflow-hidden rounded-[28px] award-stage"
    >
      {/* Clean Posh Gallery Header */}
      <div className="flex flex-wrap items-start sm:items-center justify-between gap-4 border-b border-zinc-900/6 dark:border-white/8 px-6 sm:px-10 py-6">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 mb-1.5">
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: 'var(--accent)' }}
            />
            <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-400">
              Interactive Visual
            </span>
          </div>
          <h3 className="font-site-heading text-2xl sm:text-[28px] text-zinc-950 dark:text-zinc-50 leading-tight">
            {title}
          </h3>
          {subtitle && (
            <p className="mt-1.5 text-base sm:text-[17px] text-zinc-500 dark:text-zinc-400 leading-relaxed max-w-3xl">
              {subtitle}
            </p>
          )}
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {controls}
          {onReset && (
            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center gap-1.5 rounded-full border border-zinc-900/10 dark:border-white/12 bg-white/80 dark:bg-white/5 px-4 py-2 text-xs font-medium text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-white/10 hover:text-zinc-950 dark:hover:text-white transition cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Luminous Recessed Stage */}
      <div className="studio-lab-stage p-6 sm:p-9 lg:p-11 bg-[var(--bg-paper)]/50 dark:bg-[#0d0f16]/85">
        {children}
      </div>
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
      tint: 'rgba(2, 132, 199, 0.08)',
      iconColor: 'text-sky-600 dark:text-sky-400',
    },
    takeaway: {
      icon: Sparkles,
      tint: 'rgba(5, 150, 105, 0.08)',
      iconColor: 'text-emerald-600 dark:text-emerald-400',
    },
    warning: {
      icon: AlertTriangle,
      tint: 'rgba(217, 119, 6, 0.09)',
      iconColor: 'text-amber-600 dark:text-amber-400',
    },
    tip: {
      icon: BookOpen,
      tint: 'rgba(79, 70, 229, 0.08)',
      iconColor: 'text-indigo-600 dark:text-indigo-400',
    },
  }[type];

  const Icon = config.icon;

  return (
    <div className="my-9 rounded-[24px] award-surface p-6 sm:p-8">
      <div className="flex items-start gap-4">
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${config.iconColor}`}
          style={{ backgroundColor: config.tint }}
        >
          <Icon className="h-5 w-5" />
        </div>
        <div className="min-w-0">
          <div className="text-[19px] font-semibold tracking-tight text-zinc-950 dark:text-zinc-50 mb-1.5">
            {title}
          </div>
          <div className="text-[17.5px] leading-[1.6] text-zinc-600 dark:text-zinc-300">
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
    <div className="my-9 overflow-hidden rounded-[22px] border border-zinc-900/12 dark:border-white/10 bg-[#12141a] text-zinc-100 shadow-[0_18px_40px_-24px_rgba(15,23,42,0.45)]">
      <div className="flex items-center justify-between gap-2 border-b border-white/8 bg-[#181b23] px-5 py-3">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {tabs ? (
            tabs.map((tab, i) => (
              <button
                key={tab.label}
                type="button"
                onClick={() => setActiveTab(i)}
                className={`rounded-full px-3.5 py-1 font-mono text-xs font-medium transition cursor-pointer ${
                  i === activeTab ? 'bg-white/12 text-white' : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {tab.label}
              </button>
            ))
          ) : (
            <span className="font-mono text-xs text-zinc-400">{displayedLabel}</span>
          )}
        </div>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-white/5 px-3.5 py-1 text-xs font-medium text-zinc-300 hover:bg-white/12 hover:text-white transition cursor-pointer shrink-0"
        >
          {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <pre className="overflow-x-auto p-6 font-mono text-[14.5px] leading-7 text-zinc-200">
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
    <div className="my-6 overflow-hidden rounded-[22px] border border-zinc-900/8 dark:border-white/10 bg-white/75 dark:bg-[#141720]/75 transition hover:border-zinc-900/15 dark:hover:border-white/18">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between gap-4 px-6 sm:px-7 py-5 text-left cursor-pointer"
      >
        <div className="flex items-center gap-3.5 min-w-0">
          <span
            className="rounded-full px-2.5 py-0.5 font-mono text-[11px] font-semibold uppercase tracking-[0.1em] shrink-0"
            style={{
              backgroundColor: 'var(--accent-soft)',
              color: 'var(--accent)',
            }}
          >
            Optional
          </span>
          <span className="text-[17.5px] font-semibold text-zinc-950 dark:text-zinc-100">
            {title}
          </span>
        </div>
        <ChevronDown
          className={`h-4 w-4 text-zinc-400 shrink-0 transition-transform duration-200 ${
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
            <div className="border-t border-zinc-900/6 dark:border-white/8 px-6 sm:px-7 py-6 text-[16.5px] leading-[1.68] text-zinc-600 dark:text-zinc-300 space-y-3">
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
  const letters = ['A', 'B', 'C', 'D', 'E'];

  return (
    <div className="my-12 rounded-[28px] award-surface p-7 sm:p-10">
      <div
        className="font-mono text-xs font-semibold uppercase tracking-[0.16em] mb-3"
        style={{ color: 'var(--accent)' }}
      >
        Quick Check
      </div>
      <p className="font-site-heading text-2xl sm:text-[28px] text-zinc-950 dark:text-zinc-50 leading-snug mb-6">
        {question}
      </p>
      <div className="grid gap-3">
        {options.map((opt, idx) => {
          let stateClasses =
            'border-zinc-900/8 dark:border-white/10 bg-[var(--bg-canvas)] text-zinc-800 dark:text-zinc-200 hover:border-zinc-900/25 dark:hover:border-white/25 hover:bg-white dark:hover:bg-white/5';
          if (answered) {
            if (idx === correctIndex) {
              stateClasses =
                'border-emerald-500/70 bg-emerald-50/80 dark:bg-emerald-500/12 text-emerald-950 dark:text-emerald-200';
            } else if (idx === selected) {
              stateClasses =
                'border-rose-400/80 bg-rose-50/80 dark:bg-rose-500/12 text-rose-950 dark:text-rose-200';
            } else {
              stateClasses = 'border-zinc-200/60 dark:border-zinc-800/60 opacity-45';
            }
          }
          return (
            <button
              key={opt}
              type="button"
              onClick={() => setSelected(idx)}
              className={`flex items-center justify-between gap-4 rounded-2xl border px-5 py-4 text-left text-[17px] font-medium transition cursor-pointer ${stateClasses}`}
            >
              <span className="flex items-center gap-3.5 min-w-0">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-zinc-900/15 dark:border-white/15 font-mono text-xs font-semibold text-zinc-500 dark:text-zinc-400">
                  {letters[idx] ?? idx + 1}
                </span>
                <span>{opt}</span>
              </span>
              {answered && idx === correctIndex && (
                <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
              )}
              {answered && idx === selected && idx !== correctIndex && (
                <XCircle className="h-5 w-5 shrink-0 text-rose-500" />
              )}
            </button>
          );
        })}
      </div>
      <AnimatePresence>
        {answered && (
          <motion.div
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            className={`mt-6 rounded-2xl p-5 text-[16.5px] leading-relaxed ${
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
      className={`my-10 grid gap-5 ${
        cols === 2 ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
      }`}
    >
      {items.map((item) => (
        <div
          key={item.title}
          className="rounded-[22px] award-surface p-6 sm:p-7 flex flex-col justify-between"
        >
          <div>
            {item.badge && (
              <div
                className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] mb-2"
                style={{ color: 'var(--accent)' }}
              >
                {item.badge}
              </div>
            )}
            <h4 className="font-semibold text-[18.5px] tracking-tight text-zinc-950 dark:text-zinc-50 leading-snug mb-2">
              {item.title}
            </h4>
            <p className="text-[16px] leading-[1.58] text-zinc-600 dark:text-zinc-400">
              {item.description}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}
