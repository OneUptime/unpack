import { useState } from 'react';
import { motion } from 'framer-motion';
import { useTheme } from '../../utils/theme';

export function PostgresHeroVisual() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const [useIndex, setUseIndex] = useState(true);

  const blue = isDark ? '#60a5fa' : '#1e40af';
  const green = isDark ? '#34d399' : '#059669';
  const amber = isDark ? '#fbbf24' : '#d97706';
  const card = isDark ? '#141b2c' : '#ffffff';
  const ink = isDark ? '#f4f4f5' : '#141416';
  const muted = '#71717a';
  const stroke = isDark ? '#25304a' : '#dbe3f3';

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-900/6 dark:border-white/8 px-6 sm:px-8 py-4">
        <div className="text-sm sm:text-base font-medium text-zinc-900 dark:text-zinc-100">
          Finding user #742,190 out of 1,000,000 rows — like looking up a word in a book
        </div>

        <div className="inline-flex rounded-full border border-zinc-900/10 dark:border-white/10 bg-[var(--bg-paper)] p-1">
          <button
            type="button"
            onClick={() => setUseIndex(true)}
            className={`rounded-full px-4 py-1.5 text-xs font-medium transition cursor-pointer ${
              useIndex
                ? 'bg-zinc-950 dark:bg-white text-white dark:text-zinc-950'
                : 'text-zinc-600 dark:text-zinc-400'
            }`}
          >
            With Index
          </button>
          <button
            type="button"
            onClick={() => setUseIndex(false)}
            className={`rounded-full px-4 py-1.5 text-xs font-medium transition cursor-pointer ${
              !useIndex
                ? 'bg-zinc-950 dark:bg-white text-white dark:text-zinc-950'
                : 'text-zinc-600 dark:text-zinc-400'
            }`}
          >
            Without Index
          </button>
        </div>
      </div>

      <div className="px-4 py-7 sm:px-10 sm:py-9 bg-gradient-to-b from-white via-[var(--bg-paper)]/50 to-[var(--bg-paper)]/80 dark:from-[#12192a] dark:to-[#0c111e]">
        {useIndex ? (
          <svg
            viewBox="0 0 920 228"
            className="w-full h-auto select-none"
            role="img"
            aria-label="Simple 3-hop B-Tree index lookup finding row 742,190 in 0.4 milliseconds"
          >
            <defs>
              <filter id="pgShadow" x="-20%" y="-20%" width="140%" height="150%">
                <feDropShadow dx="0" dy="10" stdDeviation="12" floodColor="#1e3a8a" floodOpacity={isDark ? '0.45' : '0.09'} />
              </filter>
            </defs>
            {/* Clean 3-Hop Direct Path */}
            <path d="M 240 112 H 370 M 550 112 H 680" fill="none" stroke={blue} strokeWidth="3.5" strokeLinecap="round" />

            {/* Step 1: Book Index */}
            <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.25 }} filter="url(#pgShadow)">
              <rect x="50" y="64" width="190" height="96" rx="18" fill={card} stroke={blue} strokeWidth="2.4" />
              <text x="145" y="96" textAnchor="middle" fontSize="12" fontFamily="JetBrains Mono, monospace" fill={muted}>
                STEP 1 · TOP INDEX
              </text>
              <text x="145" y="124" textAnchor="middle" fontSize="18" fontFamily="Inter, -apple-system, sans-serif" fontWeight="600" fill={ink}>
                500k – 1,000k
              </text>
              <text x="145" y="144" textAnchor="middle" fontSize="12" fontFamily="Inter, sans-serif" fill={blue}>
                Skips first half
              </text>
            </motion.g>

            {/* Step 2: Chapter Range */}
            <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.25, delay: 0.08 }} filter="url(#pgShadow)">
              <rect x="370" y="64" width="180" height="96" rx="18" fill={card} stroke={blue} strokeWidth="2.4" />
              <text x="460" y="96" textAnchor="middle" fontSize="12" fontFamily="JetBrains Mono, monospace" fill={muted}>
                STEP 2 · BRANCH
              </text>
              <text x="460" y="124" textAnchor="middle" fontSize="18" fontFamily="Inter, -apple-system, sans-serif" fontWeight="600" fill={ink}>
                740k – 750k
              </text>
              <text x="460" y="144" textAnchor="middle" fontSize="12" fontFamily="Inter, sans-serif" fill={blue}>
                Narrows to 1 page
              </text>
            </motion.g>

            {/* Step 3: Exact Row Found */}
            <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.25, delay: 0.16 }} filter="url(#pgShadow)">
              <rect
                x="680"
                y="64"
                width="190"
                height="96"
                rx="18"
                fill={isDark ? 'rgba(52,211,153,0.14)' : '#ecfdf5'}
                stroke={green}
                strokeWidth="2.6"
              />
              <text x="775" y="96" textAnchor="middle" fontSize="12" fontFamily="JetBrains Mono, monospace" fill={green}>
                STEP 3 · FOUND
              </text>
              <text x="775" y="124" textAnchor="middle" fontSize="18" fontFamily="Inter, -apple-system, sans-serif" fontWeight="600" fill={ink}>
                User #742,190
              </text>
              <text x="775" y="144" textAnchor="middle" fontSize="12" fontFamily="JetBrains Mono, monospace" fill={green}>
                Only 3 jumps
              </text>
            </motion.g>
          </svg>
        ) : (
          <svg
            viewBox="0 0 920 228"
            className="w-full h-auto select-none"
            role="img"
            aria-label="Full table scan checking every single page one by one until finding row 742,190"
          >
            <text x="460" y="34" textAnchor="middle" fontSize="13.5" fontFamily="Inter, sans-serif" fill={muted}>
              No index exists — Postgres checks every single page from page 1 onward:
            </text>
            {Array.from({ length: 24 }).map((_, i) => {
              const col = i % 12;
              const row = Math.floor(i / 12);
              const x = 68 + col * 66;
              const y = 62 + row * 68;
              const isTarget = i === 19;
              const isScanned = i < 19;
              return (
                <motion.g
                  key={i}
                  initial={{ opacity: 0.35 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: i * 0.03, duration: 0.2 }}
                >
                  <rect
                    x={x}
                    y={y}
                    width="54"
                    height="50"
                    rx="10"
                    fill={
                      isTarget
                        ? isDark
                          ? 'rgba(52,211,153,0.22)'
                          : '#d1fae5'
                        : isScanned
                          ? isDark
                            ? 'rgba(251,191,36,0.16)'
                            : '#fef3c7'
                          : card
                    }
                    stroke={isTarget ? green : isScanned ? amber : stroke}
                    strokeWidth={isTarget ? 2.4 : 1.5}
                  />
                  <text
                    x={x + 27}
                    y={y + 30}
                    textAnchor="middle"
                    fontSize="13"
                    fontFamily="JetBrains Mono, monospace"
                    fontWeight="600"
                    fill={isTarget ? green : isScanned ? (isDark ? '#fcd34d' : '#92400e') : muted}
                  >
                    {isTarget ? '✓' : i + 1}
                  </text>
                </motion.g>
              );
            })}
          </svg>
        )}

        <div className="mt-4 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-zinc-900/6 dark:border-white/8 bg-white dark:bg-[#141b2c] px-6 py-3.5">
          <p className="text-sm sm:text-[15px] text-zinc-600 dark:text-zinc-300">
            {useIndex
              ? 'An index works just like a book’s table of contents — jumping straight to the exact page.'
              : 'Without an index, the database reads every page from the beginning until it finds a match.'}
          </p>
          <span
            className="font-mono text-base font-bold shrink-0"
            style={{ color: useIndex ? green : amber }}
          >
            {useIndex ? '0.4 ms (355× faster)' : '142 ms (18,400 pages)'}
          </span>
        </div>
      </div>
    </div>
  );
}
