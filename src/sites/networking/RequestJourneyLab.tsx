import { useState } from 'react';
import { motion } from 'framer-motion';
import { Flame, Snowflake } from 'lucide-react';
import { InteractiveLab } from '../../components/LearningBlocks';
import { useTheme } from '../../utils/theme';

type ConnectionMode = 'cold' | 'warm';

interface WaterfallStage {
  id: string;
  label: string;
  detail: string;
  coldMs: number;
  warmMs: number;
  warmNote: string;
  lightColor: string;
  darkColor: string;
}

const STAGES: WaterfallStage[] = [
  {
    id: 'dns',
    label: 'DNS Lookup',
    detail: 'Domain → IP address',
    coldMs: 28,
    warmMs: 0,
    warmNote: 'DNS cached',
    lightColor: '#0284c7',
    darkColor: '#38bdf8',
  },
  {
    id: 'tcp',
    label: 'TCP Handshake',
    detail: 'SYN · SYN-ACK · ACK',
    coldMs: 36,
    warmMs: 0,
    warmNote: 'Socket reused',
    lightColor: '#d97706',
    darkColor: '#fbbf24',
  },
  {
    id: 'tls',
    label: 'TLS 1.3 Security',
    detail: 'Certificate & keys',
    coldMs: 38,
    warmMs: 0,
    warmNote: 'Session active',
    lightColor: '#7c3aed',
    darkColor: '#a78bfa',
  },
  {
    id: 'http',
    label: 'HTTP Request',
    detail: 'GET /api → 200 OK',
    coldMs: 42,
    warmMs: 25,
    warmNote: 'Warm pipe',
    lightColor: '#059669',
    darkColor: '#34d399',
  },
  {
    id: 'render',
    label: 'Browser Render',
    detail: 'Parse & paint pixels',
    coldMs: 12,
    warmMs: 9,
    warmNote: 'Painted',
    lightColor: '#0d9488',
    darkColor: '#2dd4bf',
  },
];

const COLD_TOTAL = STAGES.reduce((sum, s) => sum + s.coldMs, 0); // 156 ms
const WARM_TOTAL = STAGES.reduce((sum, s) => sum + s.warmMs, 0); // 34 ms

export function RequestJourneyLab() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const [mode, setMode] = useState<ConnectionMode>('cold');

  const isWarm = mode === 'warm';

  // Compute cumulative horizontal offsets for the waterfall bars
  let offset = 0;
  const rows = STAGES.map((stage) => {
    const duration = isWarm ? stage.warmMs : stage.coldMs;
    const start = offset;
    offset += duration;
    return {
      ...stage,
      duration,
      start,
      skipped: isWarm && stage.warmMs === 0,
      color: isDark ? stage.darkColor : stage.lightColor,
    };
  });

  // Theme-aware SVG tokens
  const cardFill = isDark ? '#1a1e2c' : '#ffffff';
  const cardStroke = isDark ? 'rgba(255,255,255,0.1)' : 'rgba(15,23,42,0.1)';
  const railIdle = isDark ? 'rgba(255,255,255,0.12)' : 'rgba(15,23,42,0.12)';
  const ink = isDark ? '#f5f5f7' : '#0f1115';
  const muted = isDark ? '#9ca3af' : '#64748b';
  const emerald = isDark ? '#34d399' : '#059669';
  const sky = isDark ? '#38bdf8' : '#0284c7';

  const setupGates = [
    { id: 'dns', label: 'DNS', cx: 280, color: isDark ? '#38bdf8' : '#0284c7' },
    { id: 'tcp', label: 'TCP', cx: 430, color: isDark ? '#fbbf24' : '#d97706' },
    { id: 'tls', label: 'TLS 1.3', cx: 580, color: isDark ? '#a78bfa' : '#7c3aed' },
  ];

  return (
    <InteractiveLab
      title="Cold Connection vs. Warm Keep-Alive"
      subtitle="Switch between a brand-new connection and a reused socket to see DNS, TCP, and TLS drop to 0 ms."
      onReset={() => setMode('cold')}
      controls={
        <div className="inline-flex rounded-full border border-zinc-900/8 dark:border-white/10 bg-zinc-100/85 dark:bg-white/[0.06] p-1">
          <button
            type="button"
            onClick={() => setMode('cold')}
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
              !isWarm
                ? 'bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 shadow-xs'
                : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white'
            }`}
          >
            <Snowflake className="h-3.5 w-3.5" />
            Cold
          </button>
          <button
            type="button"
            onClick={() => setMode('warm')}
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
              isWarm
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white'
            }`}
          >
            <Flame className="h-3.5 w-3.5" />
            Warm
          </button>
        </div>
      }
    >
      <div className="space-y-5">
        {/* Main Luminous Porcelain Stage */}
        <div className="rounded-3xl border border-zinc-900/8 dark:border-white/10 bg-white dark:bg-[#151821] p-5 sm:p-8 shadow-[0_18px_50px_-30px_rgba(15,23,42,0.16)] dark:shadow-[0_24px_60px_-24px_rgba(0,0,0,0.6)]">
          {/* Side-by-Side Interactive Comparison Headlines */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pb-6 border-b border-zinc-900/6 dark:border-white/8">
            <button
              type="button"
              onClick={() => setMode('cold')}
              className={`text-left rounded-2xl border p-5 transition cursor-pointer ${
                !isWarm
                  ? 'border-sky-500/40 bg-sky-50/50 dark:bg-sky-500/[0.08] shadow-[0_10px_28px_-20px_rgba(2,132,199,0.45)]'
                  : 'border-zinc-900/8 dark:border-white/8 bg-zinc-50/60 dark:bg-white/[0.02] opacity-75 hover:opacity-100'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="font-mono text-xs font-semibold uppercase tracking-[0.12em] text-zinc-500 dark:text-zinc-400">
                  Cold Connection
                </span>
                <span className="font-mono text-xs font-medium text-sky-600 dark:text-sky-400">
                  3 handshakes
                </span>
              </div>
              <div className="font-mono text-2xl sm:text-3xl font-bold tracking-tight text-zinc-950 dark:text-white">
                {COLD_TOTAL} ms
              </div>
              <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
                102 ms spent on DNS, TCP &amp; TLS before HTTP starts
              </p>
            </button>

            <button
              type="button"
              onClick={() => setMode('warm')}
              className={`text-left rounded-2xl border p-5 transition cursor-pointer ${
                isWarm
                  ? 'border-emerald-500/45 bg-emerald-50/55 dark:bg-emerald-500/[0.09] shadow-[0_10px_28px_-20px_rgba(5,150,105,0.5)]'
                  : 'border-zinc-900/8 dark:border-white/8 bg-zinc-50/60 dark:bg-white/[0.02] opacity-75 hover:opacity-100'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="font-mono text-xs font-semibold uppercase tracking-[0.12em] text-zinc-500 dark:text-zinc-400">
                  Warm Keep-Alive
                </span>
                <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 font-mono text-xs font-bold text-emerald-700 dark:text-emerald-300">
                  4.5× faster
                </span>
              </div>
              <div className="font-mono text-2xl sm:text-3xl font-bold tracking-tight text-emerald-600 dark:text-emerald-400">
                {WARM_TOTAL} ms
              </div>
              <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
                Reuses open socket — DNS, TCP &amp; TLS drop to 0 ms
              </p>
            </button>
          </div>

          {/* Sculptural Route & Bypass SVG */}
          <div className="py-4">
            <svg
              viewBox="0 0 860 112"
              className="w-full h-auto select-none"
              role="img"
              aria-label="Network route from Browser through DNS, TCP, and TLS to Server, bypassed by a warm Keep-Alive arc"
            >
              <defs>
                <filter id="rjLabShadow" x="-15%" y="-25%" width="130%" height="160%">
                  <feDropShadow
                    dx="0"
                    dy="6"
                    stdDeviation="8"
                    floodColor="#0f172a"
                    floodOpacity={isDark ? '0.38' : '0.07'}
                  />
                </filter>
              </defs>

              {/* Direct baseline through the 3 setup gates */}
              <line
                x1="164"
                y1="72"
                x2="696"
                y2="72"
                stroke={isWarm ? railIdle : sky}
                strokeOpacity={isWarm ? 0.5 : 0.45}
                strokeWidth={isWarm ? 1.5 : 2.2}
                strokeDasharray={isWarm ? '5 5' : undefined}
              />

              {/* Warm Keep-Alive Express Bypass Arc */}
              <motion.path
                d="M 152 50 Q 430 -8, 708 50"
                fill="none"
                stroke={emerald}
                strokeWidth="3"
                strokeLinecap="round"
                initial={false}
                animate={{
                  pathLength: isWarm ? 1 : 0,
                  opacity: isWarm ? 1 : 0,
                }}
                transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
              />
              <motion.g
                initial={false}
                animate={{ opacity: isWarm ? 1 : 0, y: isWarm ? 0 : 4 }}
                transition={{ duration: 0.35 }}
              >
                <rect
                  x="325"
                  y="7"
                  width="210"
                  height="24"
                  rx="12"
                  fill={isDark ? 'rgba(16,185,129,0.16)' : '#ecfdf5'}
                  stroke={emerald}
                  strokeOpacity="0.45"
                  strokeWidth="1.2"
                />
                <text
                  x="430"
                  y="23"
                  textAnchor="middle"
                  fontSize="11.5"
                  fontFamily="JetBrains Mono, monospace"
                  fontWeight="600"
                  fill={emerald}
                >
                  Keep-Alive · Skips Setup
                </text>
              </motion.g>

              {/* Left Endpoint: Browser */}
              <g filter="url(#rjLabShadow)">
                <rect
                  x="28"
                  y="46"
                  width="136"
                  height="52"
                  rx="16"
                  fill={cardFill}
                  stroke={cardStroke}
                  strokeWidth="1.5"
                />
                <text
                  x="96"
                  y="77"
                  textAnchor="middle"
                  fontSize="15"
                  fontFamily="Inter, -apple-system, sans-serif"
                  fontWeight="600"
                  fill={ink}
                >
                  Browser
                </text>
              </g>

              {/* Right Endpoint: Server */}
              <g filter="url(#rjLabShadow)">
                <rect
                  x="696"
                  y="46"
                  width="136"
                  height="52"
                  rx="16"
                  fill={cardFill}
                  stroke={isWarm ? emerald : cardStroke}
                  strokeWidth={isWarm ? 1.8 : 1.5}
                />
                <text
                  x="764"
                  y="77"
                  textAnchor="middle"
                  fontSize="15"
                  fontFamily="Inter, -apple-system, sans-serif"
                  fontWeight="600"
                  fill={ink}
                >
                  Origin Server
                </text>
              </g>

              {/* 3 Setup Gates: DNS, TCP, TLS */}
              {setupGates.map((gate) => (
                <motion.g
                  key={gate.id}
                  initial={false}
                  animate={{ opacity: isWarm ? 0.34 : 1 }}
                  transition={{ duration: 0.35 }}
                >
                  <rect
                    x={gate.cx - 52}
                    y="52"
                    width="104"
                    height="40"
                    rx="12"
                    fill={cardFill}
                    stroke={isWarm ? cardStroke : gate.color}
                    strokeWidth={isWarm ? 1.2 : 1.7}
                    strokeDasharray={isWarm ? '4 3' : undefined}
                  />
                  <text
                    x={gate.cx}
                    y="77"
                    textAnchor="middle"
                    fontSize="13"
                    fontFamily="JetBrains Mono, monospace"
                    fontWeight="600"
                    fill={isWarm ? muted : gate.color}
                  >
                    {gate.label}
                  </text>
                </motion.g>
              ))}
            </svg>
          </div>

          {/* 5 Big Clean Horizontal Waterfall Bars */}
          <div className="mt-2 space-y-3.5">
            {/* Subtle Millisecond Axis Header */}
            <div className="hidden sm:flex items-center gap-4 px-1">
              <div className="w-48 shrink-0 font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-zinc-400">
                Request Stage
              </div>
              <div className="relative flex-1 flex justify-between font-mono text-[11px] text-zinc-400">
                <span>0 ms</span>
                <span>50 ms</span>
                <span>100 ms</span>
                <span>{COLD_TOTAL} ms</span>
              </div>
              <div className="w-20 shrink-0 text-right font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-zinc-400">
                Time
              </div>
            </div>

            {rows.map((row) => {
              const leftPct = (row.start / COLD_TOTAL) * 100;
              const widthPct = (row.duration / COLD_TOTAL) * 100;

              return (
                <div
                  key={row.id}
                  className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4"
                >
                  {/* Stage Name & Plain Subtitle */}
                  <div className="sm:w-48 shrink-0 flex items-baseline sm:flex-col justify-between gap-2">
                    <div>
                      <span
                        className={`text-sm sm:text-[15px] font-semibold transition-colors ${
                          row.skipped
                            ? 'text-zinc-400 dark:text-zinc-500'
                            : 'text-zinc-950 dark:text-zinc-100'
                        }`}
                      >
                        {row.label}
                      </span>
                      <span className="block text-xs text-zinc-500 dark:text-zinc-400">
                        {row.skipped ? row.warmNote : row.detail}
                      </span>
                    </div>
                    <span
                      className={`sm:hidden font-mono text-sm font-bold ${
                        row.skipped
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-zinc-900 dark:text-zinc-100'
                      }`}
                    >
                      {row.duration} ms
                    </span>
                  </div>

                  {/* Luminous Waterfall Track */}
                  <div className="relative h-9 flex-1 rounded-xl bg-zinc-100/85 dark:bg-white/[0.04] border border-zinc-900/5 dark:border-white/[0.05] overflow-hidden">
                    {/* Crisp Hairline Tick Guides */}
                    <div
                      className="pointer-events-none absolute inset-y-0 w-px bg-zinc-900/5 dark:bg-white/[0.05]"
                      style={{ left: '32.05%' }}
                    />
                    <div
                      className="pointer-events-none absolute inset-y-0 w-px bg-zinc-900/5 dark:bg-white/[0.05]"
                      style={{ left: '64.1%' }}
                    />

                    {/* Animated Waterfall Bar */}
                    <motion.div
                      initial={false}
                      animate={{
                        left: `${leftPct}%`,
                        width: row.duration > 0 ? `${Math.max(widthPct, 3.5)}%` : '0%',
                        opacity: row.duration > 0 ? 1 : 0,
                      }}
                      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                      style={{ backgroundColor: row.color }}
                      className="absolute top-1.5 bottom-1.5 rounded-lg shadow-xs"
                    />

                    {/* Calm Skipped Indicator when Warm */}
                    <motion.div
                      initial={false}
                      animate={{ opacity: row.skipped ? 1 : 0 }}
                      transition={{ duration: 0.3 }}
                      className="pointer-events-none absolute inset-0 flex items-center px-3.5"
                    >
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/12 px-2.5 py-0.5 font-mono text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                        0 ms · {row.warmNote}
                      </span>
                    </motion.div>
                  </div>

                  {/* Right Bold Monospace Millisecond Value */}
                  <div className="hidden sm:block w-20 shrink-0 text-right font-mono text-base font-bold">
                    <span
                      className={
                        row.skipped
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-zinc-900 dark:text-zinc-100'
                      }
                    >
                      {row.duration} ms
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Single Crisp Plain-English Takeaway Line */}
        <div className="flex items-center gap-3 rounded-2xl border border-zinc-900/8 dark:border-white/10 bg-white dark:bg-[#151821] px-6 py-4 shadow-[0_6px_22px_-16px_rgba(15,23,42,0.14)]">
          <span
            className={`h-2.5 w-2.5 shrink-0 rounded-full ${
              isWarm ? 'bg-emerald-500' : 'bg-sky-500'
            }`}
          />
          <p className="text-sm sm:text-[15.5px] leading-relaxed text-zinc-700 dark:text-zinc-300">
            {isWarm
              ? 'Warm Keep-Alive skips DNS, TCP, and TLS completely — dropping latency from 156 ms to 34 ms (4.5× faster) by reusing one open encrypted socket.'
              : 'On a cold connection, 65% of the entire 156 ms wait goes purely into DNS, TCP, and TLS handshakes before your HTTP request even leaves.'}
          </p>
        </div>
      </div>
    </InteractiveLab>
  );
}
