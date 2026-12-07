import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ShieldAlert, ShieldCheck } from 'lucide-react';
import { InteractiveLab } from '../../components/LearningBlocks';
import { useTheme } from '../../utils/theme';

type BuildMode = 'single' | 'multistage';

export function LabMultistageHardening() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const [mode, setMode] = useState<BuildMode>('multistage');

  const isMulti = mode === 'multistage';

  // Museum-grade Light & Dark SVG palette
  const ink = isDark ? '#f5f5f7' : '#0f1115';
  const muted = isDark ? '#a1a1aa' : '#64748b';
  const sky = isDark ? '#38bdf8' : '#0284c7';
  const emerald = isDark ? '#34d399' : '#059669';
  const amber = isDark ? '#fbbf24' : '#d97706';
  const rose = isDark ? '#fb7185' : '#e11d48';
  const hairline = isDark ? 'rgba(255,255,255,0.12)' : 'rgba(15,23,42,0.1)';
  const cardTop = isDark ? '#1a1f2c' : '#ffffff';
  const cardBottom = isDark ? '#141822' : '#fafafa';
  const recessedSurface = isDark ? 'rgba(255,255,255,0.03)' : 'rgba(15,23,42,0.025)';
  const pillSurface = isDark ? '#151821' : '#ffffff';

  const singleBlocks = [
    {
      x: 108,
      y: 76,
      title: 'Compilers & Build SDK',
      size: '580 MB',
      note: 'Unneeded in production',
      accent: rose,
      fill: isDark ? 'rgba(251,113,133,0.08)' : '#fff1f2',
      stroke: isDark ? 'rgba(251,113,133,0.28)' : 'rgba(225,29,72,0.22)',
    },
    {
      x: 470,
      y: 76,
      title: 'Shell (/bin/bash) & apt',
      size: '198 MB',
      note: 'Extra attack surface',
      accent: rose,
      fill: isDark ? 'rgba(251,113,133,0.08)' : '#fff1f2',
      stroke: isDark ? 'rgba(251,113,133,0.28)' : 'rgba(225,29,72,0.22)',
    },
    {
      x: 108,
      y: 154,
      title: 'Source & Dev Packages',
      size: '120 MB',
      note: 'Build-time bloat',
      accent: amber,
      fill: isDark ? 'rgba(251,191,36,0.08)' : '#fffbeb',
      stroke: isDark ? 'rgba(251,191,36,0.28)' : 'rgba(217,119,6,0.22)',
    },
    {
      x: 470,
      y: 154,
      title: 'App Binary & Runtime',
      size: '42 MB',
      note: 'Only part actually needed',
      accent: sky,
      fill: isDark ? 'rgba(56,189,248,0.09)' : '#f0f9ff',
      stroke: isDark ? 'rgba(56,189,248,0.32)' : 'rgba(2,132,199,0.24)',
    },
  ];

  const discardedStage1Items = [
    { y: 72, title: 'Compilers & Build SDK', size: '580 MB' },
    { y: 118, title: 'Shell (/bin/bash) & apt', size: '198 MB' },
    { y: 164, title: 'Source & Dev Packages', size: '120 MB' },
  ];

  return (
    <InteractiveLab
      title="Multi-Stage Builds: Ship Only the App"
      subtitle="Compare a bloated single-stage image against a hardened two-stage Distroless build that leaves compilers, shells, and root privileges behind."
      onReset={() => setMode('multistage')}
      controls={
        <div className="inline-flex flex-wrap rounded-full border border-zinc-900/8 dark:border-white/10 bg-[var(--bg-paper)] dark:bg-white/5 p-1">
          <button
            type="button"
            onClick={() => setMode('single')}
            className={`rounded-full px-4 py-1.5 text-sm font-medium transition cursor-pointer ${
              !isMulti
                ? 'bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 shadow-xs'
                : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white'
            }`}
          >
            Single-Stage: 940 MB
          </button>
          <button
            type="button"
            onClick={() => setMode('multistage')}
            className={`rounded-full px-4 py-1.5 text-sm font-medium transition cursor-pointer ${
              isMulti
                ? 'bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 shadow-xs'
                : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white'
            }`}
          >
            Multi-Stage Distroless: 42 MB
          </button>
        </div>
      }
    >
      {/* Top Band: Hero Footprint Metrics + Proportional Side-by-Side Comparison Bars */}
      <div className="rounded-3xl border border-zinc-900/8 dark:border-white/10 bg-white dark:bg-[#151821] p-6 sm:p-7 shadow-[0_14px_40px_-24px_rgba(15,23,42,0.16)]">
        <div className="flex flex-wrap items-end justify-between gap-6 pb-6 border-b border-zinc-900/6 dark:border-white/8">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <motion.span
                key={mode}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.24 }}
                className={`font-mono text-3xl sm:text-4xl font-bold tracking-tight ${
                  isMulti
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-rose-600 dark:text-rose-400'
                }`}
              >
                {isMulti ? '42 MB' : '940 MB'}
              </motion.span>
              <span
                className={`rounded-full px-3 py-1 font-mono text-sm font-bold ${
                  isMulti
                    ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300'
                    : 'bg-rose-500/12 text-rose-700 dark:text-rose-300'
                }`}
              >
                {isMulti ? '22× smaller!' : '22× larger'}
              </span>
            </div>
            <p className="mt-2 text-sm sm:text-base text-zinc-600 dark:text-zinc-400">
              {isMulti
                ? 'Ships only the compiled binary and minimal Distroless runtime.'
                : 'Ships the entire OS, compiler toolchain, shell, and root user into production.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6 sm:gap-8">
            <div>
              <div className="text-xs font-medium uppercase tracking-[0.1em] text-zinc-500 dark:text-zinc-400">
                Shell
              </div>
              <div
                className={`mt-1 font-mono text-lg font-bold ${
                  isMulti
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-rose-600 dark:text-rose-400'
                }`}
              >
                {isMulti ? 'None' : '/bin/bash'}
              </div>
            </div>

            <div className="h-9 w-px bg-zinc-900/8 dark:bg-white/10" />

            <div>
              <div className="text-xs font-medium uppercase tracking-[0.1em] text-zinc-500 dark:text-zinc-400">
                Compilers
              </div>
              <div
                className={`mt-1 font-mono text-lg font-bold ${
                  isMulti
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-rose-600 dark:text-rose-400'
                }`}
              >
                {isMulti ? 'Removed' : 'Included'}
              </div>
            </div>

            <div className="h-9 w-px bg-zinc-900/8 dark:bg-white/10" />

            <div>
              <div className="text-xs font-medium uppercase tracking-[0.1em] text-zinc-500 dark:text-zinc-400">
                User
              </div>
              <div
                className={`mt-1 font-mono text-lg font-bold ${
                  isMulti
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-rose-600 dark:text-rose-400'
                }`}
              >
                {isMulti ? 'nonroot' : 'root (UID 0)'}
              </div>
            </div>
          </div>
        </div>

        {/* Proportional Visual Footprint Comparison */}
        <div className="mt-6 space-y-4">
          {/* Bar 1: Single-Stage (940 MB) */}
          <button
            type="button"
            onClick={() => setMode('single')}
            className={`w-full text-left transition-opacity duration-300 cursor-pointer ${
              isMulti ? 'opacity-50 hover:opacity-80' : 'opacity-100'
            }`}
          >
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-sm sm:text-base font-semibold text-zinc-900 dark:text-zinc-100">
                Single-Stage Image
              </span>
              <span className="font-mono text-sm sm:text-base font-bold text-rose-600 dark:text-rose-400">
                940 MB
              </span>
            </div>
            <div className="h-10 w-full rounded-2xl bg-[var(--bg-paper)] dark:bg-white/[0.04] p-1 flex gap-1 overflow-hidden">
              <div
                className="h-full rounded-xl bg-rose-500/85 dark:bg-rose-500/75 flex items-center justify-center px-2 font-mono text-xs font-semibold text-white truncate"
                style={{ width: '61.7%' }}
              >
                OS &amp; Compilers · 580 MB
              </div>
              <div
                className="h-full rounded-xl bg-amber-500/85 dark:bg-amber-500/75 flex items-center justify-center px-2 font-mono text-xs font-semibold text-white truncate"
                style={{ width: '33.8%' }}
              >
                Shell &amp; Dev · 318 MB
              </div>
              <div
                className="h-full rounded-xl bg-sky-500 flex items-center justify-center font-mono text-xs font-semibold text-white"
                style={{ width: '4.5%' }}
                title="App Binary & Runtime: 42 MB"
              />
            </div>
          </button>

          {/* Bar 2: Multi-Stage Distroless (42 MB) */}
          <button
            type="button"
            onClick={() => setMode('multistage')}
            className={`w-full text-left transition-opacity duration-300 cursor-pointer ${
              !isMulti ? 'opacity-55 hover:opacity-85' : 'opacity-100'
            }`}
          >
            <div className="flex items-center justify-between gap-2 mb-2">
              <div className="flex items-center gap-2.5">
                <span className="text-sm sm:text-base font-semibold text-zinc-900 dark:text-zinc-100">
                  Multi-Stage Distroless Image
                </span>
                <span className="rounded-full bg-emerald-500/12 px-2.5 py-0.5 font-mono text-xs font-bold text-emerald-700 dark:text-emerald-300">
                  22× smaller
                </span>
              </div>
              <span className="font-mono text-sm sm:text-base font-bold text-emerald-600 dark:text-emerald-400">
                42 MB
              </span>
            </div>
            <div className="h-10 w-full rounded-2xl bg-[var(--bg-paper)] dark:bg-white/[0.04] p-1 flex items-center gap-3">
              <motion.div
                initial={false}
                animate={{ width: isMulti ? '6%' : '4.5%' }}
                transition={{ type: 'spring', stiffness: 180, damping: 24 }}
                className="h-full min-w-[60px] rounded-xl bg-emerald-500 flex items-center justify-center px-2 font-mono text-xs font-bold text-white shrink-0"
              >
                42 MB
              </motion.div>
              <span className="text-sm text-zinc-500 dark:text-zinc-400 truncate">
                898 MB of build tools, shells, and source files left behind
              </span>
            </div>
          </button>
        </div>
      </div>

      {/* Middle Band: Sculptural Stage 1 -> COPY --from=builder -> Stage 2 Diagram */}
      <div className="mt-5 rounded-3xl border border-zinc-900/8 dark:border-white/10 bg-white dark:bg-[#151821] p-4 sm:p-7 shadow-[0_14px_40px_-24px_rgba(15,23,42,0.16)] overflow-x-auto">
        <svg
          viewBox="0 0 920 286"
          className="w-full min-w-[640px] h-auto select-none"
          role="img"
          aria-label={
            isMulti
              ? 'Multi-Stage Distroless build: Stage 1 compiles and is discarded while Stage 2 copies only the final 12 MB binary into a 42 MB image'
              : 'Single-Stage build: Compilers, shell, dev packages, and app binary all bundled together into a 940 MB root image'
          }
        >
          <defs>
            <filter id="ms-card-shadow" x="-16%" y="-20%" width="132%" height="150%">
              <feDropShadow
                dx="0"
                dy="8"
                stdDeviation="10"
                floodColor="#0f172a"
                floodOpacity={isDark ? '0.42' : '0.075'}
              />
            </filter>
            <linearGradient id="ms-surface" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={cardTop} />
              <stop offset="100%" stopColor={cardBottom} />
            </linearGradient>
            <marker
              id="ms-arrow-emerald"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6.5"
              markerHeight="6.5"
              orient="auto"
            >
              <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill={emerald} />
            </marker>
          </defs>

          <AnimatePresence mode="wait">
            {isMulti ? (
              <motion.g
                key="multistage-diagram"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.25, ease: 'easeOut' }}
              >
                {/* LEFT: Stage 1 Builder (Discarded) */}
                <rect
                  x="20"
                  y="22"
                  width="346"
                  height="242"
                  rx="24"
                  fill={recessedSurface}
                  stroke={hairline}
                  strokeWidth="1.5"
                  strokeDasharray="6 6"
                />
                <text
                  x="42"
                  y="50"
                  fontSize="12"
                  fontFamily="JetBrains Mono, monospace"
                  fontWeight="700"
                  letterSpacing="0.06em"
                  fill={muted}
                >
                  STAGE 1 · BUILDER
                </text>
                <rect
                  x="244"
                  y="32"
                  width="104"
                  height="26"
                  rx="13"
                  fill={isDark ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.06)'}
                />
                <text
                  x="296"
                  y="49"
                  textAnchor="middle"
                  fontSize="11"
                  fontFamily="JetBrains Mono, monospace"
                  fontWeight="700"
                  fill={muted}
                >
                  DISCARDED
                </text>

                {/* Discarded items inside Stage 1 */}
                {discardedStage1Items.map((item) => (
                  <g key={item.title} opacity="0.58">
                    <rect
                      x="38"
                      y={item.y}
                      width="310"
                      height="38"
                      rx="12"
                      fill={pillSurface}
                      stroke={hairline}
                      strokeWidth="1.2"
                    />
                    <text
                      x="54"
                      y={item.y + 24}
                      fontSize="13.5"
                      fontFamily="Inter, sans-serif"
                      fontWeight="500"
                      textDecoration="line-through"
                      fill={muted}
                    >
                      {item.title}
                    </text>
                    <text
                      x="332"
                      y={item.y + 24}
                      textAnchor="end"
                      fontSize="12.5"
                      fontFamily="JetBrains Mono, monospace"
                      fontWeight="600"
                      fill={muted}
                    >
                      {item.size}
                    </text>
                  </g>
                ))}

                {/* Kept item inside Stage 1: Final App Binary */}
                <rect
                  x="38"
                  y="210"
                  width="310"
                  height="38"
                  rx="12"
                  fill={isDark ? 'rgba(52,211,153,0.12)' : '#ecfdf5'}
                  stroke={emerald}
                  strokeWidth="1.7"
                />
                <text
                  x="54"
                  y="234"
                  fontSize="14"
                  fontFamily="Inter, sans-serif"
                  fontWeight="700"
                  fill={ink}
                >
                  Compiled App Binary
                </text>
                <text
                  x="332"
                  y="234"
                  textAnchor="end"
                  fontSize="13"
                  fontFamily="JetBrains Mono, monospace"
                  fontWeight="700"
                  fill={emerald}
                >
                  12 MB
                </text>

                {/* CENTER: Smooth Sculptural Copy Conduit */}
                <path
                  d="M 366 229 C 442 229, 474 118, 548 118"
                  fill="none"
                  stroke={emerald}
                  strokeWidth="2.8"
                  strokeDasharray="7 5"
                  className="animate-dash-flow"
                  markerEnd="url(#ms-arrow-emerald)"
                />

                <g filter="url(#ms-card-shadow)">
                  <rect
                    x="376"
                    y="154"
                    width="168"
                    height="36"
                    rx="18"
                    fill={pillSurface}
                    stroke={emerald}
                    strokeWidth="1.6"
                  />
                  <text
                    x="460"
                    y="176"
                    textAnchor="middle"
                    fontSize="12"
                    fontFamily="JetBrains Mono, monospace"
                    fontWeight="700"
                    fill={emerald}
                  >
                    COPY --from=builder
                  </text>
                </g>
                <text
                  x="460"
                  y="210"
                  textAnchor="middle"
                  fontSize="12"
                  fontFamily="Inter, sans-serif"
                  fontWeight="500"
                  fill={muted}
                >
                  Binary only
                </text>

                {/* RIGHT: Stage 2 Production Distroless Image */}
                <g filter="url(#ms-card-shadow)">
                  <rect
                    x="554"
                    y="22"
                    width="346"
                    height="242"
                    rx="24"
                    fill="url(#ms-surface)"
                    stroke={emerald}
                    strokeOpacity="0.65"
                    strokeWidth="1.8"
                  />
                </g>
                <text
                  x="576"
                  y="50"
                  fontSize="12"
                  fontFamily="JetBrains Mono, monospace"
                  fontWeight="700"
                  letterSpacing="0.06em"
                  fill={emerald}
                >
                  STAGE 2 · DISTROLESS
                </text>
                <rect
                  x="804"
                  y="32"
                  width="76"
                  height="26"
                  rx="13"
                  fill={isDark ? 'rgba(52,211,153,0.16)' : '#ecfdf5'}
                />
                <text
                  x="842"
                  y="49"
                  textAnchor="middle"
                  fontSize="12"
                  fontFamily="JetBrains Mono, monospace"
                  fontWeight="700"
                  fill={emerald}
                >
                  42 MB
                </text>

                {/* Stage 2 Layer 1: Compiled Binary */}
                <rect
                  x="572"
                  y="94"
                  width="310"
                  height="48"
                  rx="14"
                  fill={isDark ? 'rgba(52,211,153,0.12)' : '#ecfdf5'}
                  stroke={emerald}
                  strokeWidth="1.6"
                />
                <text
                  x="590"
                  y="123"
                  fontSize="14.5"
                  fontFamily="Inter, sans-serif"
                  fontWeight="700"
                  fill={ink}
                >
                  Compiled App Binary
                </text>
                <text
                  x="864"
                  y="123"
                  textAnchor="end"
                  fontSize="13.5"
                  fontFamily="JetBrains Mono, monospace"
                  fontWeight="700"
                  fill={emerald}
                >
                  12 MB
                </text>

                {/* Stage 2 Layer 2: Distroless Runtime */}
                <rect
                  x="572"
                  y="154"
                  width="310"
                  height="48"
                  rx="14"
                  fill={isDark ? 'rgba(56,189,248,0.09)' : '#f0f9ff'}
                  stroke={isDark ? 'rgba(56,189,248,0.3)' : 'rgba(2,132,199,0.22)'}
                  strokeWidth="1.4"
                />
                <text
                  x="590"
                  y="183"
                  fontSize="14.5"
                  fontFamily="Inter, sans-serif"
                  fontWeight="600"
                  fill={ink}
                >
                  Distroless Minimal Runtime
                </text>
                <text
                  x="864"
                  y="183"
                  textAnchor="end"
                  fontSize="13.5"
                  fontFamily="JetBrains Mono, monospace"
                  fontWeight="700"
                  fill={sky}
                >
                  30 MB
                </text>

                {/* Hardening Checkmarks Footer */}
                <text
                  x="618"
                  y="238"
                  textAnchor="middle"
                  fontSize="12.5"
                  fontFamily="Inter, sans-serif"
                  fontWeight="600"
                  fill={emerald}
                >
                  ✓ No Shell
                </text>
                <text
                  x="727"
                  y="238"
                  textAnchor="middle"
                  fontSize="12.5"
                  fontFamily="Inter, sans-serif"
                  fontWeight="600"
                  fill={emerald}
                >
                  ✓ No Compilers
                </text>
                <text
                  x="836"
                  y="238"
                  textAnchor="middle"
                  fontSize="12.5"
                  fontFamily="Inter, sans-serif"
                  fontWeight="600"
                  fill={emerald}
                >
                  ✓ Non-Root
                </text>
              </motion.g>
            ) : (
              <motion.g
                key="single-stage-diagram"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.25, ease: 'easeOut' }}
              >
                {/* Monolithic Single-Stage Image */}
                <g filter="url(#ms-card-shadow)">
                  <rect
                    x="80"
                    y="22"
                    width="760"
                    height="242"
                    rx="24"
                    fill="url(#ms-surface)"
                    stroke={rose}
                    strokeOpacity="0.45"
                    strokeWidth="1.8"
                  />
                </g>

                <text
                  x="108"
                  y="52"
                  fontSize="12.5"
                  fontFamily="JetBrains Mono, monospace"
                  fontWeight="700"
                  letterSpacing="0.06em"
                  fill={rose}
                >
                  SINGLE-STAGE PRODUCTION IMAGE
                </text>

                <rect
                  x="648"
                  y="33"
                  width="164"
                  height="28"
                  rx="14"
                  fill={isDark ? 'rgba(251,113,133,0.14)' : '#fff1f2'}
                />
                <text
                  x="730"
                  y="51"
                  textAnchor="middle"
                  fontSize="12"
                  fontFamily="JetBrains Mono, monospace"
                  fontWeight="700"
                  fill={rose}
                >
                  940 MB · ALL SHIPPED
                </text>

                {/* 2x2 Grid of Bundled Contents */}
                {singleBlocks.map((blk) => (
                  <g key={blk.title}>
                    <rect
                      x={blk.x}
                      y={blk.y}
                      width="342"
                      height="66"
                      rx="16"
                      fill={blk.fill}
                      stroke={blk.stroke}
                      strokeWidth="1.4"
                    />
                    <text
                      x={blk.x + 18}
                      y={blk.y + 28}
                      fontSize="15"
                      fontFamily="Inter, sans-serif"
                      fontWeight="700"
                      fill={ink}
                    >
                      {blk.title}
                    </text>
                    <text
                      x={blk.x + 18}
                      y={blk.y + 50}
                      fontSize="12.5"
                      fontFamily="Inter, sans-serif"
                      fill={muted}
                    >
                      {blk.note}
                    </text>
                    <text
                      x={blk.x + 324}
                      y={blk.y + 39}
                      textAnchor="end"
                      fontSize="15"
                      fontFamily="JetBrains Mono, monospace"
                      fontWeight="700"
                      fill={blk.accent}
                    >
                      {blk.size}
                    </text>
                  </g>
                ))}

                <text
                  x="460"
                  y="246"
                  textAnchor="middle"
                  fontSize="13"
                  fontFamily="Inter, sans-serif"
                  fontWeight="600"
                  fill={rose}
                >
                  Runs as root (UID 0) — compilers, bash shell, and dev tools all ship live into production
                </text>
              </motion.g>
            )}
          </AnimatePresence>
        </svg>
      </div>

      {/* Single Crisp Plain-English Takeaway Bar */}
      <div className="mt-5 rounded-2xl border border-zinc-900/8 dark:border-white/10 bg-white dark:bg-[#151821] px-6 py-4 flex flex-wrap items-center justify-between gap-4 shadow-[0_8px_24px_-16px_rgba(15,23,42,0.12)]">
        <div className="flex items-start sm:items-center gap-3 flex-1 min-w-[240px]">
          {isMulti ? (
            <ShieldCheck className="h-5 w-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5 sm:mt-0" />
          ) : (
            <ShieldAlert className="h-5 w-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5 sm:mt-0" />
          )}
          <p className="text-sm sm:text-base text-zinc-700 dark:text-zinc-300 leading-relaxed">
            {isMulti
              ? 'Stage 1 compiles your app and is discarded. Stage 2 copies only the final binary into a shell-less, non-root Distroless image — 22× smaller and far harder to exploit.'
              : 'Shipping your build stage into production inflates image pulls to 940 MB and leaves behind compilers, bash shells, and root privileges an attacker can abuse.'}
          </p>
        </div>

        <div className="text-right shrink-0">
          <div
            className={`font-mono text-2xl font-bold leading-none ${
              isMulti
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {isMulti ? '42 MB' : '940 MB'}
          </div>
          <div className="mt-1 text-xs font-medium uppercase tracking-[0.1em] text-zinc-500 dark:text-zinc-400">
            {isMulti ? '22× Smaller' : 'High Risk'}
          </div>
        </div>
      </div>
    </InteractiveLab>
  );
}
