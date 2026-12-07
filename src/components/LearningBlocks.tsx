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

  const textStyles: Record<Difficulty, string> = {
    Beginner: 'text-emerald-700 dark:text-emerald-400',
    Intermediate: 'text-amber-700 dark:text-amber-400',
    Advanced: 'text-indigo-700 dark:text-indigo-400',
  };

  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium ${textStyles[level]}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${dotStyles[level]}`} />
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
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: 'easeOut' }}
      className={`chapter-section scroll-mt-24 ${
        isGuided
          ? 'py-10 sm:py-14'
          : isLabs
            ? 'py-8 sm:py-10 border-b border-zinc-200/70 dark:border-zinc-800/70 last:border-b-0'
            : 'py-16 sm:py-20 border-b border-zinc-200/70 dark:border-zinc-800/70 last:border-b-0'
      }`}
    >
      {/* Calm, Editorial Lesson Header — aligned with the reading column */}
      <div className={`mx-auto ${isLabs ? 'max-w-[66rem] mb-4' : 'max-w-[46rem] mb-10 sm:mb-12'}`}>
        <div className="flex flex-wrap items-center gap-3 mb-3.5 text-xs text-zinc-500 dark:text-zinc-400">
          <span className="font-mono text-[11.5px] font-semibold uppercase tracking-[0.12em] text-zinc-500 dark:text-zinc-400">
            {`CHAPTER ${number}`}
          </span>
          <span className="text-zinc-300 dark:text-zinc-700" aria-hidden="true">
            ·
          </span>
          <DifficultyBadge level={difficulty} />
          <span className="text-zinc-300 dark:text-zinc-700" aria-hidden="true">
            ·
          </span>
          <span>{readTime}</span>
        </div>

        <h2
          className={`font-editorial font-medium text-zinc-950 dark:text-zinc-50 tracking-tight leading-[1.12] ${
            isLabs ? 'text-2xl sm:text-3xl' : 'text-3xl sm:text-[2.5rem]'
          }`}
        >
          {title}
        </h2>

        {!isLabs && (
          <p className="chapter-header-subtitle mt-4 text-lg sm:text-[19px] text-zinc-500 dark:text-zinc-400 leading-[1.6] font-normal">
            {subtitle}
          </p>
        )}
      </div>

      {/* Editorial body: prose stays centered at 46rem, interactive labs break out to 66rem! */}
      <div className="chapter-prose space-y-6 text-[16.5px] sm:text-[17px] leading-[1.82] text-zinc-700 dark:text-zinc-300">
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
    <div
      data-interactive-lab="true"
      className="my-10 sm:my-14 w-full overflow-hidden rounded-[26px] studio-lab-frame"
    >
      {/* Clean Museum Instrument Header */}
      <div className="flex flex-wrap items-start sm:items-center justify-between gap-4 border-b border-zinc-200/75 dark:border-zinc-800/80 bg-white dark:bg-[#151821] px-6 sm:px-9 py-5 sm:py-6">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 mb-1.5">
            <span
              className="h-2 w-2 rounded-full shrink-0"
              style={{ backgroundColor: 'var(--accent)' }}
            />
            <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-zinc-500 dark:text-zinc-400">
              {badge}
            </span>
          </div>
          <h3 className="font-display text-lg sm:text-[21px] font-semibold text-zinc-950 dark:text-zinc-50 tracking-tight leading-snug">
            {title}
          </h3>
          {subtitle && (
            <p className="mt-1 text-sm sm:text-[15px] text-zinc-500 dark:text-zinc-400 leading-relaxed max-w-3xl">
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
              className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200/90 dark:border-zinc-700/80 bg-zinc-50/80 dark:bg-zinc-900 px-3.5 py-1.5 text-xs font-medium text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-950 dark:hover:text-white transition cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Wide, Airy Architectural Lab Canvas — zero double-nested boxes */}
      <div className="studio-lab-stage bg-dot-grid p-5 sm:p-8 lg:p-10">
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
      bar: 'bg-sky-500/80',
      box: 'bg-[#fafaf8] dark:bg-[#14171f] border-zinc-200/80 dark:border-zinc-800/80',
      iconColor: 'text-sky-600 dark:text-sky-400',
    },
    takeaway: {
      icon: Sparkles,
      bar: 'bg-emerald-500/80',
      box: 'bg-[#fafaf8] dark:bg-[#14171f] border-zinc-200/80 dark:border-zinc-800/80',
      iconColor: 'text-emerald-600 dark:text-emerald-400',
    },
    warning: {
      icon: AlertTriangle,
      bar: 'bg-amber-500/85',
      box: 'bg-amber-50/45 dark:bg-amber-950/15 border-amber-200/75 dark:border-amber-800/40',
      iconColor: 'text-amber-600 dark:text-amber-400',
    },
    tip: {
      icon: BookOpen,
      bar: 'bg-indigo-500/80',
      box: 'bg-[#fafaf8] dark:bg-[#14171f] border-zinc-200/80 dark:border-zinc-800/80',
      iconColor: 'text-indigo-600 dark:text-indigo-400',
    },
  }[type];

  const Icon = config.icon;

  return (
    <div className={`relative my-8 overflow-hidden rounded-2xl border p-5 sm:p-6 ${config.box}`}>
      <div className={`absolute inset-y-0 start-0 w-[3px] ${config.bar}`} />
      <div className="flex items-start gap-3.5 ps-2">
        <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${config.iconColor}`} />
        <div className="min-w-0">
          <div className="text-[15px] font-semibold text-zinc-950 dark:text-zinc-50 mb-1.5">
            {title}
          </div>
          <div className="text-[15px] leading-[1.72] text-zinc-600 dark:text-zinc-300">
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
    <div className="my-8 overflow-hidden rounded-2xl border border-zinc-200/85 dark:border-zinc-800 bg-[#14161c] text-zinc-100">
      <div className="flex items-center justify-between gap-2 border-b border-zinc-800/90 bg-[#1a1d25] px-4 sm:px-5 py-2.5">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {tabs ? (
            tabs.map((tab, i) => (
              <button
                key={tab.label}
                type="button"
                onClick={() => setActiveTab(i)}
                className={`rounded-lg px-2.5 py-1 font-mono text-xs font-medium transition cursor-pointer ${
                  i === activeTab
                    ? 'bg-zinc-800 text-white'
                    : 'text-zinc-400 hover:text-zinc-200'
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
          className="inline-flex items-center gap-1.5 rounded-full border border-zinc-700/80 bg-zinc-800/70 px-3 py-1 text-xs font-medium text-zinc-300 hover:bg-zinc-700 hover:text-white transition cursor-pointer shrink-0"
        >
          {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <pre className="overflow-x-auto p-5 font-mono text-[13.5px] leading-6 text-zinc-200">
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
    <div className="my-6 overflow-hidden rounded-2xl border border-zinc-200/85 dark:border-zinc-800/85 bg-[#fafaf8] dark:bg-[#13161e]">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between gap-4 px-5 sm:px-6 py-4 text-left hover:bg-zinc-100/60 dark:hover:bg-zinc-800/40 transition cursor-pointer"
      >
        <div className="flex items-center gap-3 min-w-0">
          <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.12em] text-zinc-400 dark:text-zinc-500 shrink-0">
            Deep Dive
          </span>
          <span className="text-[15px] font-medium text-zinc-900 dark:text-zinc-100">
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
            transition={{ duration: 0.22 }}
            className="overflow-hidden"
          >
            <div className="border-t border-zinc-200/75 dark:border-zinc-800 bg-white dark:bg-[#101218] px-5 sm:px-6 py-5 text-[15px] leading-[1.75] text-zinc-600 dark:text-zinc-300 space-y-3">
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
    <div className="my-10 rounded-3xl studio-card p-6 sm:p-8">
      <div className="flex items-center gap-2 mb-3">
        <span
          className="h-2 w-2 rounded-full"
          style={{ backgroundColor: 'var(--accent)' }}
        />
        <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-zinc-500 dark:text-zinc-400">
          Quick Check
        </span>
      </div>
      <p className="font-editorial text-xl sm:text-[22px] font-medium text-zinc-950 dark:text-zinc-50 leading-snug mb-5">
        {question}
      </p>
      <div className="grid gap-2.5">
        {options.map((opt, idx) => {
          let stateClasses =
            'border-zinc-200/85 dark:border-zinc-800 bg-[#fafaf8] dark:bg-[#111319] text-zinc-800 dark:text-zinc-200 hover:border-zinc-400 dark:hover:border-zinc-600 hover:bg-white dark:hover:bg-[#181b24]';
          if (answered) {
            if (idx === correctIndex) {
              stateClasses =
                'border-emerald-500/70 bg-emerald-50/75 dark:bg-emerald-500/12 text-emerald-950 dark:text-emerald-200';
            } else if (idx === selected) {
              stateClasses =
                'border-rose-400/80 bg-rose-50/75 dark:bg-rose-500/12 text-rose-950 dark:text-rose-200';
            } else {
              stateClasses = 'border-zinc-200/60 dark:border-zinc-800/60 opacity-45';
            }
          }
          return (
            <button
              key={opt}
              type="button"
              onClick={() => setSelected(idx)}
              className={`flex items-center justify-between gap-3.5 rounded-2xl border px-4 py-3.5 text-left text-[15px] font-medium transition cursor-pointer ${stateClasses}`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-zinc-300/80 dark:border-zinc-700 font-mono text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">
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
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            className={`mt-5 rounded-2xl p-4 sm:p-5 text-[14.5px] leading-relaxed ${
              isCorrect
                ? 'bg-emerald-50/85 text-emerald-950 dark:bg-emerald-500/10 dark:text-emerald-200 border border-emerald-200/80 dark:border-emerald-500/25'
                : 'bg-amber-50/85 text-amber-950 dark:bg-amber-500/10 dark:text-amber-200 border border-amber-200/80 dark:border-amber-500/25'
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
      className={`my-8 grid gap-4 ${
        cols === 2 ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
      }`}
    >
      {items.map((item) => (
        <div
          key={item.title}
          className="rounded-2xl border border-zinc-200/80 dark:border-zinc-800/80 bg-[#fafaf8] dark:bg-[#13161e] p-5 sm:p-6"
        >
          <div className="flex items-start justify-between gap-2 mb-2">
            <h4 className="font-semibold text-[15px] text-zinc-950 dark:text-zinc-50 leading-snug">
              {item.title}
            </h4>
            {item.badge && (
              <span className="font-mono text-[10.5px] font-medium text-zinc-400 dark:text-zinc-500 shrink-0">
                {item.badge}
              </span>
            )}
          </div>
          <p className="text-[14px] leading-relaxed text-zinc-600 dark:text-zinc-400">
            {item.description}
          </p>
        </div>
      ))}
    </div>
  );
}
