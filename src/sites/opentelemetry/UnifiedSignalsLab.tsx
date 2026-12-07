import { useState } from 'react';
import { motion } from 'framer-motion';
import { Activity, BarChart3, CheckCircle2, FileText, XCircle } from 'lucide-react';
import { InteractiveLab } from '../../components/LearningBlocks';
import { useTheme } from '../../utils/theme';

interface SpanRow {
  service: string;
  op: string;
  durationMs: number;
  leftPct: number;
  widthPct: number;
  isCulprit?: boolean;
}

const HEALTHY_SPANS: SpanRow[] = [
  { service: 'api-gateway', op: 'POST /checkout', durationMs: 48, leftPct: 0, widthPct: 100 },
  { service: 'checkout-svc', op: 'charge_order', durationMs: 36, leftPct: 12, widthPct: 76 },
  { service: 'postgres-db', op: 'INSERT orders', durationMs: 22, leftPct: 26, widthPct: 48 },
];

const FAILING_SPANS: SpanRow[] = [
  { service: 'api-gateway', op: 'POST /checkout', durationMs: 1420, leftPct: 0, widthPct: 100 },
  { service: 'checkout-svc', op: 'charge_order', durationMs: 1385, leftPct: 4, widthPct: 95 },
  {
    service: 'postgres-db',
    op: 'LOCK orders',
    durationMs: 1280,
    leftPct: 10,
    widthPct: 86,
    isCulprit: true,
  },
];

// Identical point count so SVG path morphs fluidly between states
const HEALTHY_CURVE =
  'M 12 94 L 56 92 L 100 95 L 144 91 L 188 93 L 232 90 L 276 92';
const HEALTHY_AREA =
  'M 12 94 L 56 92 L 100 95 L 144 91 L 188 93 L 232 90 L 276 92 L 276 112 L 12 112 Z';

const FAILING_CURVE =
  'M 12 94 L 56 92 L 100 94 L 144 88 L 188 52 L 232 22 L 276 28';
const FAILING_AREA =
  'M 12 94 L 56 92 L 100 94 L 144 88 L 188 52 L 232 22 L 276 28 L 276 112 L 12 112 Z';

export function UnifiedSignalsLab() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const [isFailing, setIsFailing] = useState(false);

  const traceId = isFailing ? '9a21e0c482d1447f' : '4bf92f3577b34da6';
  const spans = isFailing ? FAILING_SPANS : HEALTHY_SPANS;

  const violet = isDark ? '#a78bfa' : '#7c3aed';
  const rose = isDark ? '#fb7185' : '#e11d48';
  const emerald = isDark ? '#34d399' : '#059669';
  const gridStroke = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.07)';
  const mutedText = isDark ? '#94a3b8' : '#71717a';
  const metricColor = isFailing ? rose : violet;

  const cardSurface =
    'rounded-3xl border border-zinc-900/8 dark:border-white/10 bg-white dark:bg-[#151821] p-6 sm:p-7 shadow-[0_14px_38px_-22px_rgba(15,23,42,0.12)] dark:shadow-[0_18px_44px_-22px_rgba(0,0,0,0.65)] flex flex-col justify-between';

  return (
    <InteractiveLab
      title="One Request, Three Correlated Signals"
      subtitle="Switch between a healthy checkout and a slow failing one — watch the Trace, Metric, and Log stay linked by one shared trace_id."
      onReset={() => setIsFailing(false)}
      controls={
        <div className="inline-flex rounded-full border border-zinc-900/10 dark:border-white/10 bg-[var(--bg-paper)] dark:bg-[#151821] p-1">
          <button
            type="button"
            onClick={() => setIsFailing(false)}
            className={`rounded-full px-4 py-1.5 text-xs sm:text-sm font-medium transition cursor-pointer ${
              !isFailing
                ? 'bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 shadow-xs'
                : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white'
            }`}
          >
            Healthy Checkout (48 ms)
          </button>
          <button
            type="button"
            onClick={() => setIsFailing(true)}
            className={`rounded-full px-4 py-1.5 text-xs sm:text-sm font-medium transition cursor-pointer ${
              isFailing
                ? 'bg-rose-600 text-white shadow-xs'
                : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white'
            }`}
          >
            Slow Failing Checkout (1,420 ms)
          </button>
        </div>
      }
    >
      {/* Shared Correlation Thread Banner */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-900/8 dark:border-white/10 bg-white dark:bg-[#151821] px-5 py-3.5 shadow-[0_8px_24px_-18px_rgba(15,23,42,0.1)]">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs font-mono font-semibold uppercase tracking-[0.14em] text-zinc-400">
            Shared Key
          </span>
          <span
            className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1 font-mono text-sm font-semibold transition-colors ${
              isFailing
                ? 'bg-rose-500/10 text-rose-600 dark:bg-rose-500/15 dark:text-rose-300'
                : 'bg-violet-500/10 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300'
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${isFailing ? 'bg-rose-500' : 'bg-violet-500'}`}
            />
            trace_id: {traceId}
          </span>
        </div>

        <div
          className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 font-mono text-sm font-semibold transition-colors ${
            isFailing
              ? 'bg-rose-500/10 text-rose-600 dark:bg-rose-500/15 dark:text-rose-300'
              : 'bg-emerald-500/10 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
          }`}
        >
          {isFailing ? (
            <XCircle className="h-4 w-4" />
          ) : (
            <CheckCircle2 className="h-4 w-4" />
          )}
          {isFailing ? 'HTTP 503 · 1,420 ms' : 'HTTP 200 · 48 ms'}
        </div>
      </div>

      {/* 3 Big, Serene Correlated Signal Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Card 1: Trace Waterfall */}
        <div className={cardSurface}>
          <div>
            <div className="flex items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-2.5">
                <span
                  className="flex h-9 w-9 items-center justify-center rounded-2xl"
                  style={{
                    backgroundColor: isFailing
                      ? isDark
                        ? 'rgba(251,113,133,0.14)'
                        : 'rgba(225,29,72,0.08)'
                      : isDark
                        ? 'rgba(167,139,250,0.14)'
                        : 'rgba(124,58,237,0.08)',
                    color: metricColor,
                  }}
                >
                  <Activity className="h-5 w-5" />
                </span>
                <span className="text-base font-semibold tracking-tight text-zinc-950 dark:text-white">
                  Trace Waterfall
                </span>
              </div>
              <span className="font-mono text-xs text-zinc-400">Where time went</span>
            </div>

            <div className="mb-6 flex items-baseline gap-2">
              <motion.span
                key={isFailing ? 'trace-fail' : 'trace-ok'}
                initial={{ opacity: 0.4, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25 }}
                className={`font-mono text-3xl font-bold tabular-nums ${
                  isFailing
                    ? 'text-rose-600 dark:text-rose-400'
                    : 'text-zinc-950 dark:text-white'
                }`}
              >
                {isFailing ? '1,420 ms' : '48 ms'}
              </motion.span>
              <span className="text-sm text-zinc-500 dark:text-zinc-400">3 spans</span>
            </div>

            <div className="space-y-4">
              {spans.map((span) => (
                <div key={span.service}>
                  <div className="flex items-center justify-between text-sm mb-1.5">
                    <span className="font-medium text-zinc-800 dark:text-zinc-200">
                      {span.service}
                    </span>
                    <span
                      className={`font-mono text-xs font-semibold tabular-nums ${
                        span.isCulprit
                          ? 'text-rose-600 dark:text-rose-400'
                          : 'text-zinc-500 dark:text-zinc-400'
                      }`}
                    >
                      {span.durationMs.toLocaleString()} ms
                    </span>
                  </div>
                  <div className="relative h-3 w-full rounded-full bg-zinc-100 dark:bg-white/6 overflow-hidden">
                    <motion.div
                      initial={false}
                      animate={{
                        left: `${span.leftPct}%`,
                        width: `${span.widthPct}%`,
                      }}
                      transition={{ duration: 0.4, ease: 'easeOut' }}
                      className={`absolute top-0 bottom-0 rounded-full ${
                        span.isCulprit
                          ? 'bg-rose-500'
                          : isFailing
                            ? 'bg-rose-400/55 dark:bg-rose-400/45'
                            : 'bg-violet-500 dark:bg-violet-400'
                      }`}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-zinc-900/6 dark:border-white/8 flex items-center justify-between font-mono text-xs">
            <span className="text-zinc-400">trace_id</span>
            <span
              className={`font-semibold ${
                isFailing
                  ? 'text-rose-600 dark:text-rose-400'
                  : 'text-violet-600 dark:text-violet-300'
              }`}
            >
              {traceId}
            </span>
          </div>
        </div>

        {/* Card 2: Metric Spike */}
        <div className={cardSurface}>
          <div>
            <div className="flex items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-2.5">
                <span
                  className="flex h-9 w-9 items-center justify-center rounded-2xl"
                  style={{
                    backgroundColor: isFailing
                      ? isDark
                        ? 'rgba(251,113,133,0.14)'
                        : 'rgba(225,29,72,0.08)'
                      : isDark
                        ? 'rgba(56,189,248,0.14)'
                        : 'rgba(2,132,199,0.08)',
                    color: isFailing ? rose : isDark ? '#38bdf8' : '#0284c7',
                  }}
                >
                  <BarChart3 className="h-5 w-5" />
                </span>
                <span className="text-base font-semibold tracking-tight text-zinc-950 dark:text-white">
                  Metric Spike
                </span>
              </div>
              <span className="font-mono text-xs text-zinc-400">p99 latency</span>
            </div>

            <div className="mb-5 flex items-baseline gap-2.5">
              <motion.span
                key={isFailing ? 'metric-fail' : 'metric-ok'}
                initial={{ opacity: 0.4, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25 }}
                className={`font-mono text-3xl font-bold tabular-nums ${
                  isFailing
                    ? 'text-rose-600 dark:text-rose-400'
                    : 'text-zinc-950 dark:text-white'
                }`}
              >
                {isFailing ? '1,420 ms' : '48 ms'}
              </motion.span>
              <span
                className={`rounded-full px-2.5 py-0.5 font-mono text-xs font-semibold ${
                  isFailing
                    ? 'bg-rose-500/12 text-rose-600 dark:text-rose-300'
                    : 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300'
                }`}
              >
                {isFailing ? '30× spike' : 'steady'}
              </span>
            </div>

            {/* Clean Sculptural SVG Sparkline */}
            <div className="rounded-2xl border border-zinc-900/6 dark:border-white/8 bg-zinc-50/75 dark:bg-[#0f121a] p-3">
              <svg
                viewBox="0 0 288 124"
                className="w-full h-32 select-none"
                role="img"
                aria-label={
                  isFailing
                    ? 'Checkout p99 latency metric spiking sharply to 1,420 ms above the 300 ms alert threshold'
                    : 'Checkout p99 latency metric resting smoothly around 48 ms below the 300 ms alert threshold'
                }
              >
                <defs>
                  <linearGradient id="unifiedMetricFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={metricColor} stopOpacity="0.26" />
                    <stop offset="100%" stopColor={metricColor} stopOpacity="0.01" />
                  </linearGradient>
                </defs>

                {/* Subtle horizontal grid */}
                <line x1="12" y1="112" x2="276" y2="112" stroke={gridStroke} strokeWidth="1" />

                {/* 300 ms SLO threshold line */}
                <line
                  x1="12"
                  y1="62"
                  x2="276"
                  y2="62"
                  stroke={isFailing ? rose : mutedText}
                  strokeOpacity={isFailing ? 0.55 : 0.35}
                  strokeWidth="1.25"
                  strokeDasharray="4 4"
                />
                <text
                  x="274"
                  y="55"
                  textAnchor="end"
                  fontSize="10.5"
                  fontFamily="JetBrains Mono, monospace"
                  fill={isFailing ? rose : mutedText}
                >
                  SLO 300 ms
                </text>

                {/* Morphing Area */}
                <motion.path
                  initial={false}
                  d={isFailing ? FAILING_AREA : HEALTHY_AREA}
                  animate={{ d: isFailing ? FAILING_AREA : HEALTHY_AREA }}
                  transition={{ duration: 0.45, ease: 'easeInOut' }}
                  fill="url(#unifiedMetricFill)"
                />

                {/* Morphing Line */}
                <motion.path
                  initial={false}
                  d={isFailing ? FAILING_CURVE : HEALTHY_CURVE}
                  animate={{ d: isFailing ? FAILING_CURVE : HEALTHY_CURVE }}
                  transition={{ duration: 0.45, ease: 'easeInOut' }}
                  fill="none"
                  stroke={metricColor}
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />

                {/* Exemplar Data Point */}
                <motion.circle
                  initial={false}
                  cx="232"
                  cy={isFailing ? 22 : 90}
                  animate={{ cy: isFailing ? 22 : 90 }}
                  transition={{ duration: 0.45, ease: 'easeInOut' }}
                  r="10"
                  fill={metricColor}
                  fillOpacity="0.18"
                />
                <motion.circle
                  initial={false}
                  cx="232"
                  cy={isFailing ? 22 : 90}
                  animate={{ cy: isFailing ? 22 : 90 }}
                  transition={{ duration: 0.45, ease: 'easeInOut' }}
                  r="4.5"
                  fill={metricColor}
                  stroke={isDark ? '#0f121a' : '#ffffff'}
                  strokeWidth="2"
                />
              </svg>
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-zinc-900/6 dark:border-white/8 flex items-center justify-between font-mono text-xs">
            <span className="text-zinc-400">exemplar.trace_id</span>
            <span
              className={`font-semibold ${
                isFailing
                  ? 'text-rose-600 dark:text-rose-400'
                  : 'text-violet-600 dark:text-violet-300'
              }`}
            >
              {traceId}
            </span>
          </div>
        </div>

        {/* Card 3: Linked Error Log */}
        <div className={cardSurface}>
          <div>
            <div className="flex items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-2.5">
                <span
                  className="flex h-9 w-9 items-center justify-center rounded-2xl"
                  style={{
                    backgroundColor: isFailing
                      ? isDark
                        ? 'rgba(251,113,133,0.14)'
                        : 'rgba(225,29,72,0.08)'
                      : isDark
                        ? 'rgba(52,211,153,0.14)'
                        : 'rgba(5,150,105,0.08)',
                    color: isFailing ? rose : emerald,
                  }}
                >
                  <FileText className="h-5 w-5" />
                </span>
                <span className="text-base font-semibold tracking-tight text-zinc-950 dark:text-white">
                  Linked Error Log
                </span>
              </div>
              <span className="font-mono text-xs text-zinc-400">Exact detail</span>
            </div>

            <div className="mb-5 flex items-baseline gap-2.5">
              <motion.span
                key={isFailing ? 'log-fail' : 'log-ok'}
                initial={{ opacity: 0.4, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25 }}
                className={`font-mono text-3xl font-bold tabular-nums ${
                  isFailing
                    ? 'text-rose-600 dark:text-rose-400'
                    : 'text-emerald-600 dark:text-emerald-400'
                }`}
              >
                {isFailing ? 'ERROR' : 'INFO'}
              </motion.span>
              <span className="text-sm text-zinc-500 dark:text-zinc-400">
                {isFailing ? 'DB lock timeout' : 'Order saved'}
              </span>
            </div>

            {/* Luminous Structured Log Block (light in light mode, obsidian in dark mode) */}
            <div
              className={`rounded-2xl border p-4 font-mono text-xs sm:text-[13px] leading-6 transition-colors ${
                isFailing
                  ? 'border-rose-500/20 bg-rose-50/55 dark:bg-rose-950/20'
                  : 'border-zinc-900/6 dark:border-white/8 bg-zinc-50/80 dark:bg-[#0f121a]'
              }`}
            >
              <div className="flex justify-between gap-3">
                <span className="text-zinc-400">service</span>
                <span className="text-zinc-800 dark:text-zinc-200 font-medium">
                  postgres-db
                </span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-zinc-400">status</span>
                <span
                  className={`font-semibold ${
                    isFailing
                      ? 'text-rose-600 dark:text-rose-400'
                      : 'text-emerald-600 dark:text-emerald-400'
                  }`}
                >
                  {isFailing ? '503 TIMEOUT' : '200 OK'}
                </span>
              </div>
              <div className="mt-2 pt-2 border-t border-zinc-900/6 dark:border-white/8 text-zinc-700 dark:text-zinc-300">
                {isFailing
                  ? '"lock wait exceeded 1,200 ms on table orders"'
                  : '"committed order #94812 in 22 ms"'}
              </div>
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-zinc-900/6 dark:border-white/8 flex items-center justify-between font-mono text-xs">
            <span className="text-zinc-400">trace_id</span>
            <span
              className={`font-semibold ${
                isFailing
                  ? 'text-rose-600 dark:text-rose-400'
                  : 'text-violet-600 dark:text-violet-300'
              }`}
            >
              {traceId}
            </span>
          </div>
        </div>
      </div>

      {/* Crisp Plain-English Takeaway */}
      <div className="mt-6 rounded-2xl border border-zinc-900/8 dark:border-white/10 bg-white dark:bg-[#151821] px-6 py-4 text-center text-sm sm:text-base text-zinc-700 dark:text-zinc-300">
        {isFailing
          ? 'Because all three signals carry the exact same trace_id, you jump straight from the p99 metric spike to the slow Postgres span and lock error in one click.'
          : 'OpenTelemetry automatically stamps every Trace, Metric exemplar, and Log with one shared trace_id — turning three separate tools into one connected story.'}
      </div>
    </InteractiveLab>
  );
}
