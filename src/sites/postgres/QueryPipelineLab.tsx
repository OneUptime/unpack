import { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Play } from 'lucide-react';
import { InteractiveLab } from '../../components/LearningBlocks';
import { useTheme } from '../../utils/theme';

type PresetId = 'user' | 'orders' | 'noindex';

interface QueryPreset {
  id: PresetId;
  label: string;
  sql: string;
  clauseTag: string;
  parserDetail: string;
  planName: string;
  planShort: string;
  pagesLabel: string;
  pagesRead: number;
  totalPages: number;
  latencyLabel: string;
  tone: 'emerald' | 'blue' | 'amber';
  takeaway: string;
}

const TOTAL_TABLE_PAGES = 14285;

const PRESETS: QueryPreset[] = [
  {
    id: 'user',
    label: 'Find 1 User',
    sql: 'SELECT email, plan FROM users WHERE id = 4821;',
    clauseTag: 'WHERE id = 4821',
    parserDetail: 'users_pkey index',
    planName: 'B-Tree Index Scan',
    planShort: 'B-Tree Index',
    pagesLabel: '4 pages · 32 KB',
    pagesRead: 4,
    totalPages: TOTAL_TABLE_PAGES,
    latencyLabel: '0.4 ms',
    tone: 'emerald',
    takeaway:
      'Because users.id has a primary-key B-Tree index, Postgres jumps directly to 1 row in 4 pages (0.4 ms) instead of reading the whole table.',
  },
  {
    id: 'orders',
    label: 'Top 10 Orders',
    sql: 'SELECT id, total FROM orders ORDER BY created_at DESC LIMIT 10;',
    clauseTag: 'ORDER BY + LIMIT 10',
    parserDetail: 'created_at index',
    planName: 'Index Scan Backward',
    planShort: 'Sorted Index',
    pagesLabel: '12 pages · 96 KB',
    pagesRead: 12,
    totalPages: TOTAL_TABLE_PAGES,
    latencyLabel: '1.8 ms',
    tone: 'blue',
    takeaway:
      'Walking the created_at index in reverse lets Postgres return the 10 newest orders immediately and stop — avoiding an expensive full-table sort.',
  },
  {
    id: 'noindex',
    label: 'Filter Without Index',
    sql: "SELECT email FROM users WHERE country = 'JP';",
    clauseTag: "WHERE country = 'JP'",
    parserDetail: 'No index on country',
    planName: 'Sequential Scan',
    planShort: 'Full Table Scan',
    pagesLabel: '14,285 pages · 114 MB',
    pagesRead: TOTAL_TABLE_PAGES,
    totalPages: TOTAL_TABLE_PAGES,
    latencyLabel: '148 ms',
    tone: 'amber',
    takeaway:
      'Without an index on country, the Planner has no shortcut — the Executor must scan all 14,285 pages (1,000,000 rows), taking 370× longer.',
  },
];

export function QueryPipelineLab() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const [presetId, setPresetId] = useState<PresetId>('user');
  const [activeStage, setActiveStage] = useState<number>(3); // 0..3 lit progress
  const timersRef = useRef<number[]>([]);

  const preset = PRESETS.find((p) => p.id === presetId) ?? PRESETS[0];

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  useEffect(() => {
    return () => clearTimers();
  }, [clearTimers]);

  const animatePipeline = useCallback(() => {
    clearTimers();
    setActiveStage(0);
    [1, 2, 3].forEach((stageNum, idx) => {
      const id = window.setTimeout(() => {
        timersRef.current = timersRef.current.filter((t) => t !== id);
        setActiveStage(stageNum);
      }, (idx + 1) * 260);
      timersRef.current.push(id);
    });
  }, [clearTimers]);

  const handleSelectPreset = (id: PresetId) => {
    setPresetId(id);
    animatePipeline();
  };

  const handleReset = () => {
    clearTimers();
    setPresetId('user');
    setActiveStage(3);
  };

  // Theme-aware museum-grade SVG palette
  const accent =
    preset.tone === 'emerald'
      ? isDark
        ? '#34d399'
        : '#059669'
      : preset.tone === 'blue'
        ? isDark
          ? '#60a5fa'
          : '#1d4ed8'
        : isDark
          ? '#fbbf24'
          : '#d97706';

  const accentSoftBg =
    preset.tone === 'emerald'
      ? isDark
        ? 'rgba(52,211,153,0.13)'
        : '#ecfdf5'
      : preset.tone === 'blue'
        ? isDark
          ? 'rgba(96,165,250,0.14)'
          : '#eff6ff'
        : isDark
          ? 'rgba(251,191,36,0.14)'
          : '#fffbeb';

  const cardFill = isDark ? '#1a1e2c' : '#ffffff';
  const cardStroke = isDark ? 'rgba(255,255,255,0.1)' : 'rgba(15,23,42,0.09)';
  const wireIdle = isDark ? 'rgba(255,255,255,0.13)' : 'rgba(15,23,42,0.13)';
  const ink = isDark ? '#f5f5f7' : '#0f1115';
  const muted = isDark ? '#9ca3af' : '#64748b';

  const stages = [
    {
      index: 0,
      step: '01',
      title: 'SQL Query',
      detail: preset.clauseTag,
      sub: '1,000,000 rows',
      x: 20,
      emphasis: false,
    },
    {
      index: 1,
      step: '02',
      title: 'Parser',
      detail: 'Syntax Verified',
      sub: preset.parserDetail,
      x: 240,
      emphasis: false,
    },
    {
      index: 2,
      step: '03',
      title: 'Planner',
      detail: preset.planShort,
      sub: preset.tone === 'amber' ? 'High I/O cost' : 'Cheapest path',
      x: 460,
      emphasis: true,
    },
    {
      index: 3,
      step: '04',
      title: 'Executor',
      detail: preset.latencyLabel,
      sub: preset.pagesLabel,
      x: 680,
      emphasis: true,
    },
  ];

  const scanPct =
    preset.pagesRead >= preset.totalPages
      ? 100
      : Math.max(1.6, (preset.pagesRead / preset.totalPages) * 100);

  return (
    <InteractiveLab
      title="How PostgreSQL Plans & Executes a Query"
      subtitle="Choose a query preset to trace it through SQL → Parser → Planner → Executor and see the chosen scan plan."
      onReset={handleReset}
      controls={
        <button
          type="button"
          onClick={animatePipeline}
          className="inline-flex items-center gap-1.5 rounded-full bg-zinc-950 dark:bg-white px-4 py-2 text-xs font-semibold text-white dark:text-zinc-950 hover:opacity-90 transition cursor-pointer"
        >
          <Play className="h-3 w-3 fill-current" />
          Replay
        </button>
      }
    >
      <div className="space-y-5">
        {/* Main Luminous Porcelain Stage */}
        <div className="rounded-3xl border border-zinc-900/8 dark:border-white/10 bg-white dark:bg-[#151821] p-5 sm:p-8 shadow-[0_18px_50px_-30px_rgba(15,23,42,0.16)] dark:shadow-[0_24px_60px_-24px_rgba(0,0,0,0.6)]">
          {/* Top Bar: 3 Preset Query Pills + Headline Latency & Plan */}
          <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-zinc-900/6 dark:border-white/8">
            <div
              role="group"
              aria-label="SQL query presets"
              className="inline-flex flex-wrap items-center rounded-full border border-zinc-900/8 dark:border-white/10 bg-zinc-100/85 dark:bg-white/[0.05] p-1 gap-0.5"
            >
              {PRESETS.map((item) => {
                const active = item.id === presetId;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectPreset(item.id)}
                    className={`rounded-full px-4 py-1.5 text-xs sm:text-sm font-semibold transition cursor-pointer ${
                      active
                        ? 'bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 shadow-xs'
                        : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-3">
              <span
                className={`rounded-full px-3 py-1 font-mono text-xs font-semibold ${
                  preset.tone === 'emerald'
                    ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300'
                    : preset.tone === 'blue'
                      ? 'bg-blue-500/12 text-blue-700 dark:text-blue-300'
                      : 'bg-amber-500/15 text-amber-800 dark:text-amber-300'
                }`}
              >
                {preset.planName}
              </span>
              <span
                className="font-mono text-2xl sm:text-3xl font-bold tracking-tight"
                style={{ color: accent }}
              >
                {preset.latencyLabel}
              </span>
            </div>
          </div>

          {/* Airy Luminous SQL Ribbon */}
          <div className="mt-6 rounded-2xl border border-zinc-900/8 dark:border-white/10 bg-zinc-50/90 dark:bg-white/[0.03] px-5 py-3.5 font-mono text-xs sm:text-[14.5px] text-zinc-800 dark:text-zinc-200 overflow-x-auto">
            <span className="text-zinc-400 dark:text-zinc-500 select-none mr-2.5">SQL</span>
            <span>{preset.sql}</span>
          </div>

          {/* Spacious 4-Stage Horizontal Pipeline SVG */}
          <div className="pt-6 pb-2">
            <svg
              viewBox="0 0 880 174"
              className="w-full h-auto select-none"
              role="img"
              aria-label="Four-stage PostgreSQL query pipeline from SQL Query through Parser and Planner to Executor"
            >
              <defs>
                <filter id="qpLabShadow" x="-15%" y="-20%" width="130%" height="150%">
                  <feDropShadow
                    dx="0"
                    dy="8"
                    stdDeviation="10"
                    floodColor="#0f172a"
                    floodOpacity={isDark ? '0.4' : '0.07'}
                  />
                </filter>
                <radialGradient id="qpLabAura" cx="65%" cy="50%" r="48%">
                  <stop offset="0%" stopColor={accent} stopOpacity={isDark ? '0.15' : '0.09'} />
                  <stop offset="100%" stopColor={accent} stopOpacity="0" />
                </radialGradient>
              </defs>

              <ellipse cx="560" cy="88" rx="310" ry="76" fill="url(#qpLabAura)" />

              {/* Connectors Between the 4 Stages */}
              {[0, 1, 2].map((connIdx) => {
                const x1 = 202 + connIdx * 220;
                const x2 = x1 + 32;
                const lit = activeStage > connIdx;
                return (
                  <g key={connIdx}>
                    <line
                      x1={x1}
                      y1="86"
                      x2={x2}
                      y2="86"
                      stroke={lit ? accent : wireIdle}
                      strokeWidth={lit ? 2.6 : 1.8}
                      strokeLinecap="round"
                    />
                    <polygon
                      points={`${x2 + 6},86 ${x2 - 3},81 ${x2 - 3},91`}
                      fill={lit ? accent : wireIdle}
                    />
                  </g>
                );
              })}

              {/* 4 Sculptural Stage Cards */}
              {stages.map((st) => {
                const reached = activeStage >= st.index;
                const isCurrent = activeStage === st.index;
                const highlightCard = reached && st.emphasis;
                const cx = st.x + 91;

                return (
                  <motion.g
                    key={st.step}
                    filter="url(#qpLabShadow)"
                    initial={false}
                    animate={{
                      y: isCurrent ? -3 : 0,
                      opacity: reached ? 1 : 0.45,
                    }}
                    transition={{ duration: 0.28, ease: 'easeOut' }}
                  >
                    <rect
                      x={st.x}
                      y="24"
                      width="182"
                      height="124"
                      rx="20"
                      fill={highlightCard ? accentSoftBg : cardFill}
                      stroke={
                        highlightCard
                          ? accent
                          : reached
                            ? isDark
                              ? 'rgba(255,255,255,0.2)'
                              : 'rgba(15,23,42,0.18)'
                            : cardStroke
                      }
                      strokeWidth={highlightCard || isCurrent ? 2 : 1.3}
                    />

                    {/* Step Index Eyebrow */}
                    <text
                      x={cx}
                      y="50"
                      textAnchor="middle"
                      fontSize="11"
                      fontFamily="JetBrains Mono, monospace"
                      fontWeight="600"
                      letterSpacing="1.2"
                      fill={highlightCard ? accent : muted}
                    >
                      {`STAGE ${st.step}`}
                    </text>

                    {/* Stage Name */}
                    <text
                      x={cx}
                      y="78"
                      textAnchor="middle"
                      fontSize="18"
                      fontFamily="Inter, -apple-system, sans-serif"
                      fontWeight="700"
                      fill={ink}
                    >
                      {st.title}
                    </text>

                    {/* Primary Stage Output */}
                    <text
                      x={cx}
                      y="107"
                      textAnchor="middle"
                      fontSize={st.index === 3 ? '17' : '13'}
                      fontFamily="JetBrains Mono, monospace"
                      fontWeight="700"
                      fill={highlightCard ? accent : ink}
                    >
                      {st.detail}
                    </text>

                    {/* Concise Supporting Fact */}
                    <text
                      x={cx}
                      y="130"
                      textAnchor="middle"
                      fontSize="11.5"
                      fontFamily="Inter, -apple-system, sans-serif"
                      fill={muted}
                    >
                      {st.sub}
                    </text>
                  </motion.g>
                );
              })}
            </svg>
          </div>

          {/* Clean Pages Scanned Proportion Bar */}
          <div className="mt-4 pt-5 border-t border-zinc-900/6 dark:border-white/8">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5 text-sm">
              <span className="font-medium text-zinc-600 dark:text-zinc-400">
                8 KB Table Pages Read
              </span>
              <span className="font-mono font-semibold text-zinc-900 dark:text-zinc-100">
                {preset.pagesRead.toLocaleString()} / {preset.totalPages.toLocaleString()} pages
              </span>
            </div>
            <div className="h-3 w-full rounded-full bg-zinc-100 dark:bg-white/[0.06] overflow-hidden">
              <motion.div
                initial={false}
                animate={{ width: `${scanPct}%` }}
                transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                style={{ backgroundColor: accent }}
                className="h-full rounded-full"
              />
            </div>
          </div>
        </div>

        {/* Single Crisp Plain-English Takeaway Line */}
        <div className="flex items-center gap-3 rounded-2xl border border-zinc-900/8 dark:border-white/10 bg-white dark:bg-[#151821] px-6 py-4 shadow-[0_6px_22px_-16px_rgba(15,23,42,0.14)]">
          <span
            className="h-2.5 w-2.5 shrink-0 rounded-full"
            style={{ backgroundColor: accent }}
          />
          <p className="text-sm sm:text-[15.5px] leading-relaxed text-zinc-700 dark:text-zinc-300">
            {preset.takeaway}
          </p>
        </div>
      </div>
    </InteractiveLab>
  );
}
