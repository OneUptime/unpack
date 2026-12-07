import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Play } from 'lucide-react';
import { useTheme } from '../../utils/theme';

export function PostgresHeroVisual() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const [indexed, setIndexed] = useState(true);
  const [phase, setPhase] = useState(0);
  const [runKey, setRunKey] = useState(0);

  useEffect(() => {
    setPhase(0);
    const stepMs = indexed ? 520 : 760;
    const t1 = window.setTimeout(() => setPhase(1), stepMs);
    const t2 = window.setTimeout(() => setPhase(2), stepMs * 2);
    const t3 = window.setTimeout(() => setPhase(3), stepMs * 3);
    const tLoop = window.setTimeout(() => setRunKey((k) => k + 1), indexed ? 4200 : 5400);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      window.clearTimeout(tLoop);
    };
  }, [indexed, runKey]);

  const activeBlue = isDark ? '#60a5fa' : '#2563eb';
  const activeGreen = isDark ? '#34d399' : '#059669';
  const mutedStroke = isDark ? '#27272a' : '#e4e4e7';

  return (
    <div className="bg-white dark:bg-[#151821]">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-200/75 dark:border-zinc-800/80 px-6 sm:px-9 py-5">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="h-2 w-2 rounded-full bg-blue-500" />
            <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-zinc-400">
              Query Execution Race
            </span>
          </div>
          <h2 className="font-display text-lg sm:text-xl font-semibold text-zinc-950 dark:text-white">
            Finding 1 row out of 1,000,000 users
          </h2>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-full border border-zinc-200/90 dark:border-zinc-800 bg-[#fafaf8] dark:bg-[#0f1117] p-1">
            <button
              type="button"
              onClick={() => setIndexed(true)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition cursor-pointer ${
                indexed
                  ? 'bg-zinc-950 dark:bg-white text-white dark:text-zinc-950'
                  : 'text-zinc-600 dark:text-zinc-400'
              }`}
            >
              With B-Tree Index
            </button>
            <button
              type="button"
              onClick={() => setIndexed(false)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition cursor-pointer ${
                !indexed
                  ? 'bg-zinc-950 dark:bg-white text-white dark:text-zinc-950'
                  : 'text-zinc-600 dark:text-zinc-400'
              }`}
            >
              No Index (Full Scan)
            </button>
          </div>
          <button
            type="button"
            onClick={() => setRunKey((k) => k + 1)}
            aria-label="Replay"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-zinc-200/90 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition cursor-pointer"
          >
            <Play className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Spacious Visual Canvas */}
      <div className="bg-dot-grid px-5 py-8 sm:px-10 sm:py-10">
        {/* Clean SQL Bar */}
        <div className="mx-auto max-w-2xl rounded-2xl border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-[#151821] px-5 py-3 text-center font-mono text-sm text-zinc-800 dark:text-zinc-200 mb-7">
          <span className="text-blue-600 dark:text-blue-400 font-semibold">SELECT</span> email{' '}
          <span className="text-blue-600 dark:text-blue-400 font-semibold">FROM</span> users{' '}
          <span className="text-blue-600 dark:text-blue-400 font-semibold">WHERE</span> id ={' '}
          <span className="text-emerald-600 dark:text-emerald-400 font-semibold">742190</span>;
        </div>

        <AnimatePresence mode="wait">
          {indexed ? (
            <motion.div
              key="btree"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              className="w-full overflow-x-auto no-scrollbar"
            >
              <svg viewBox="0 0 900 220" className="w-full min-w-[600px] h-auto select-none">
                {/* Tree Branches */}
                <path
                  d="M450 56 L220 112 M450 56 L680 112"
                  fill="none"
                  stroke={mutedStroke}
                  strokeWidth="2.5"
                />
                <path
                  d="M680 144 L540 176 M680 144 L760 176"
                  fill="none"
                  stroke={mutedStroke}
                  strokeWidth="2.5"
                />

                {/* Active Highlighted Path */}
                {phase >= 1 && (
                  <motion.line
                    x1="450"
                    y1="56"
                    x2="680"
                    y2="112"
                    stroke={activeBlue}
                    strokeWidth="3.5"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.35 }}
                  />
                )}
                {phase >= 2 && (
                  <motion.line
                    x1="680"
                    y1="144"
                    x2="760"
                    y2="176"
                    stroke={activeGreen}
                    strokeWidth="3.5"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.35 }}
                  />
                )}

                {/* Root Node */}
                <rect
                  x="335"
                  y="14"
                  width="230"
                  height="42"
                  rx="12"
                  fill={isDark ? '#151821' : '#ffffff'}
                  stroke={phase >= 0 ? activeBlue : mutedStroke}
                  strokeWidth="2.5"
                />
                <text
                  x="450"
                  y="40"
                  textAnchor="middle"
                  fontSize="14"
                  fontFamily="JetBrains Mono, monospace"
                  fontWeight="600"
                  fill={isDark ? '#ffffff' : '#111113'}
                >
                  Root: 1 … 500k | 500k … 1M
                </text>

                {/* Left Branch (skipped) */}
                <rect
                  x="120"
                  y="102"
                  width="200"
                  height="42"
                  rx="12"
                  fill={isDark ? '#151821' : '#ffffff'}
                  stroke={mutedStroke}
                  strokeWidth="1.5"
                  opacity="0.45"
                />
                <text
                  x="220"
                  y="128"
                  textAnchor="middle"
                  fontSize="13.5"
                  fontFamily="JetBrains Mono, monospace"
                  fill="#71717a"
                  opacity="0.6"
                >
                  1 … 500,000 (skipped)
                </text>

                {/* Right Branch (chosen) */}
                <rect
                  x="570"
                  y="102"
                  width="220"
                  height="42"
                  rx="12"
                  fill={isDark ? '#151821' : '#ffffff'}
                  stroke={phase >= 1 ? activeBlue : mutedStroke}
                  strokeWidth={phase >= 1 ? 2.5 : 1.5}
                />
                <text
                  x="680"
                  y="128"
                  textAnchor="middle"
                  fontSize="13.5"
                  fontFamily="JetBrains Mono, monospace"
                  fontWeight="600"
                  fill={phase >= 1 ? (isDark ? '#ffffff' : '#111113') : '#71717a'}
                >
                  Branch: 500,001 … 1M
                </text>

                {/* Leaf Other */}
                <rect
                  x="445"
                  y="174"
                  width="180"
                  height="38"
                  rx="11"
                  fill={isDark ? '#151821' : '#ffffff'}
                  stroke={mutedStroke}
                  strokeWidth="1.5"
                  opacity="0.45"
                />
                <text
                  x="535"
                  y="198"
                  textAnchor="middle"
                  fontSize="12.5"
                  fontFamily="JetBrains Mono, monospace"
                  fill="#71717a"
                >
                  500k … 740k
                </text>

                {/* Leaf Match */}
                <rect
                  x="655"
                  y="174"
                  width="215"
                  height="38"
                  rx="11"
                  fill={phase >= 2 ? (isDark ? 'rgba(16,185,129,0.18)' : '#ecfdf5') : isDark ? '#151821' : '#ffffff'}
                  stroke={phase >= 2 ? activeGreen : mutedStroke}
                  strokeWidth={phase >= 2 ? 2.5 : 1.5}
                />
                <text
                  x="762"
                  y="198"
                  textAnchor="middle"
                  fontSize="13.5"
                  fontFamily="JetBrains Mono, monospace"
                  fontWeight="700"
                  fill={phase >= 2 ? activeGreen : '#71717a'}
                >
                  Row #742190 Found!
                </text>
              </svg>
            </motion.div>
          ) : (
            <motion.div
              key="seq"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              className="mx-auto max-w-3xl py-4"
            >
              <div className="grid grid-cols-10 gap-2.5">
                {Array.from({ length: 40 }).map((_, idx) => {
                  const isMatch = idx === 31;
                  const matchFound = isMatch && phase >= 3;
                  const scanned =
                    (phase === 1 && idx < 16) ||
                    (phase === 2 && idx < 31) ||
                    phase >= 3;
                  return (
                    <motion.div
                      key={idx}
                      animate={{
                        scale: matchFound ? 1.08 : 1,
                      }}
                      className={`h-10 rounded-xl border flex items-center justify-center font-mono text-xs font-semibold transition-colors duration-200 ${
                        matchFound
                          ? 'border-emerald-500 bg-emerald-500 text-white'
                          : scanned
                            ? 'border-amber-400/70 bg-amber-100/90 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300'
                            : 'border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-[#151821] text-zinc-400'
                      }`}
                    >
                      {matchFound ? '32 ✓' : idx + 1}
                    </motion.div>
                  );
                })}
              </div>
              <p className="mt-4 text-center text-sm text-zinc-500 dark:text-zinc-400">
                Without an index, Postgres must read every single disk page from start to finish.
              </p>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Big Clean Metric Comparison Bar */}
        <div className="mt-7 rounded-2xl border border-zinc-200/85 dark:border-zinc-800 bg-white dark:bg-[#151821] px-6 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-baseline gap-3">
            <span
              className={`font-mono text-3xl font-bold ${
                indexed ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'
              }`}
            >
              {indexed ? '0.4 ms' : '142 ms'}
            </span>
            <span className="text-sm text-zinc-500 dark:text-zinc-400">
              {indexed ? '3 hops · 4 pages read (355× faster)' : 'Full table scan · 18,400 pages read'}
            </span>
          </div>
          <span className="font-mono text-xs font-semibold text-zinc-500 dark:text-zinc-400">
            {indexed ? 'O(log n)' : 'O(n)'}
          </span>
        </div>
      </div>
    </div>
  );
}
