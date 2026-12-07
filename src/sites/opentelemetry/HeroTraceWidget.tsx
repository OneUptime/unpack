import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  AlertOctagon,
  CheckCircle2,
  Database,
  FileText,
  Gauge,
  RefreshCw,
  ShieldCheck,
  ShoppingCart,
  Waypoints,
} from 'lucide-react';

interface HeroSpan {
  id: string;
  service: string;
  operation: string;
  startPct: number;
  widthPct: number;
  durationMs: number;
  errorDurationMs: number;
  errorWidthPct: number;
  errorStartPct: number;
  isErrorOrigin?: boolean;
  cascadesError?: boolean;
  icon: 'gateway' | 'auth' | 'checkout' | 'db';
}

const HERO_SPANS: HeroSpan[] = [
  {
    id: 'sp-1',
    service: 'API Gateway',
    operation: 'POST /v1/checkout',
    startPct: 0,
    widthPct: 100,
    durationMs: 148,
    errorStartPct: 0,
    errorWidthPct: 100,
    errorDurationMs: 612,
    cascadesError: true,
    icon: 'gateway',
  },
  {
    id: 'sp-2',
    service: 'Auth Service',
    operation: 'jwt.verify_session',
    startPct: 6,
    widthPct: 22,
    durationMs: 31,
    errorStartPct: 3,
    errorWidthPct: 9,
    errorDurationMs: 31,
    icon: 'auth',
  },
  {
    id: 'sp-3',
    service: 'Checkout',
    operation: 'order.reserve_stock',
    startPct: 28,
    widthPct: 66,
    durationMs: 98,
    errorStartPct: 12,
    errorWidthPct: 84,
    errorDurationMs: 540,
    cascadesError: true,
    icon: 'checkout',
  },
  {
    id: 'sp-4',
    service: 'Postgres',
    operation: 'INSERT INTO orders',
    startPct: 44,
    widthPct: 42,
    durationMs: 62,
    errorStartPct: 22,
    errorWidthPct: 71,
    errorDurationMs: 468,
    isErrorOrigin: true,
    icon: 'db',
  },
];

const TRACE_IDS = [
  '4bf92f3577b34da6a3ce929d0e0e4736',
  '8a10c4e291d044f1b73e12a9881bc09f',
  'c3d7901f662a48bc95410e7ab32f811d',
];

function SpanIcon({ kind }: { kind: HeroSpan['icon'] }) {
  switch (kind) {
    case 'gateway':
      return <Waypoints className="h-3.5 w-3.5" />;
    case 'auth':
      return <ShieldCheck className="h-3.5 w-3.5" />;
    case 'checkout':
      return <ShoppingCart className="h-3.5 w-3.5" />;
    case 'db':
      return <Database className="h-3.5 w-3.5" />;
  }
}

export function HeroTraceWidget() {
  const [hasError, setHasError] = useState(false);
  const [pulseCount, setPulseCount] = useState(0);
  const [traceIdx, setTraceIdx] = useState(0);
  const [totalRequests, setTotalRequests] = useState(1248);
  const [errorCount, setErrorCount] = useState(3);
  const [logCount, setLogCount] = useState(4992);

  // Live gentle pulse every 3.8s to keep the telemetry card feeling alive
  useEffect(() => {
    const timer = window.setInterval(() => {
      setPulseCount((c) => c + 1);
      setTotalRequests((n) => n + 1);
      setLogCount((n) => n + 4);
      setErrorCount((n) => (hasError ? n + 1 : n));
    }, 3800);
    return () => window.clearInterval(timer);
  }, [hasError]);

  const handleToggleError = () => {
    const next = !hasError;
    setHasError(next);
    setTraceIdx((i) => (i + 1) % TRACE_IDS.length);
    setPulseCount((c) => c + 1);
    setTotalRequests((n) => n + 1);
    setLogCount((n) => n + (next ? 6 : 4));
    if (next) {
      setErrorCount((n) => n + 1);
    }
  };

  const traceId = TRACE_IDS[traceIdx];
  const totalMs = hasError ? 612 : 148;

  return (
    <div className="relative overflow-hidden rounded-2xl border border-zinc-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 shadow-xl shadow-violet-950/5 dark:shadow-black/40">
      {/* Subtle top accent gradient line */}
      <div
        className="h-1 w-full transition-colors duration-300"
        style={{
          background: hasError
            ? 'linear-gradient(90deg, #e11d48, #f97316)'
            : 'linear-gradient(90deg, #7c3aed, #ec4899)',
        }}
      />

      {/* Top Window Chrome */}
      <div className="flex items-center justify-between gap-2 border-b border-zinc-200/80 dark:border-slate-800 bg-zinc-50/90 dark:bg-slate-950/60 px-4 py-2.5">
        <div className="flex items-center gap-2 min-w-0">
          <span className="relative flex h-2.5 w-2.5 shrink-0">
            <span
              className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-75 ${
                hasError ? 'bg-rose-500' : 'bg-emerald-500'
              }`}
            />
            <span
              className={`relative inline-flex h-2.5 w-2.5 rounded-full ${
                hasError ? 'bg-rose-500' : 'bg-emerald-500'
              }`}
            />
          </span>
          <span className="font-mono text-[11px] font-bold text-slate-700 dark:text-slate-200 truncate">
            OTLP Live Trace
          </span>
          <span
            className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-bold ${
              hasError
                ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
            }`}
          >
            {hasError ? 'HTTP 500 · ERROR' : 'HTTP 200 · OK'}
          </span>
        </div>

        <span className="font-mono text-[11px] font-semibold text-slate-500 dark:text-slate-400 shrink-0">
          {totalMs}ms
        </span>
      </div>

      {/* Trace ID strip */}
      <div className="flex items-center justify-between gap-2 border-b border-zinc-100 dark:border-slate-800/80 px-4 py-2 bg-white dark:bg-slate-900/50">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="font-mono text-[10px] uppercase tracking-wider text-slate-400 dark:text-slate-500 shrink-0">
            trace_id
          </span>
          <motion.code
            key={traceId}
            initial={{ opacity: 0, y: -3 }}
            animate={{ opacity: 1, y: 0 }}
            className="font-mono text-[11px] font-semibold text-violet-600 dark:text-violet-400 truncate"
          >
            {traceId}
          </motion.code>
        </div>
        <span className="font-mono text-[10px] text-slate-400 dark:text-slate-500 shrink-0">
          4 spans
        </span>
      </div>

      {/* Live Mini Waterfall */}
      <div className="p-4 space-y-2.5 bg-dot-grid">
        {HERO_SPANS.map((span, idx) => {
          const isErrored = hasError && (span.isErrorOrigin || span.cascadesError);
          const startPct = hasError ? span.errorStartPct : span.startPct;
          const widthPct = hasError ? span.errorWidthPct : span.widthPct;
          const duration = hasError ? span.errorDurationMs : span.durationMs;

          const barGradient = isErrored
            ? span.isErrorOrigin
              ? 'from-rose-600 to-rose-500'
              : 'from-rose-500/85 to-amber-500/85'
            : idx === 0
              ? 'from-violet-600 to-fuchsia-500'
              : idx === 1
                ? 'from-sky-500 to-cyan-500'
                : idx === 2
                  ? 'from-violet-500 to-purple-500'
                  : 'from-emerald-500 to-teal-500';

          return (
            <div
              key={span.id}
              className="rounded-xl border border-zinc-200/80 dark:border-slate-800/90 bg-white/95 dark:bg-slate-950/75 px-3 py-2 shadow-xs"
            >
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md ${
                      isErrored
                        ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                        : 'bg-violet-500/12 text-violet-600 dark:text-violet-400'
                    }`}
                  >
                    <SpanIcon kind={span.icon} />
                  </span>
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
                    {span.service}
                  </span>
                  <span className="hidden sm:inline font-mono text-[10.5px] text-slate-400 dark:text-slate-500 truncate">
                    {span.operation}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {hasError && span.isErrorOrigin && (
                    <span className="rounded bg-rose-500/15 px-1.5 py-0.5 font-mono text-[9.5px] font-bold text-rose-600 dark:text-rose-400">
                      DEADLOCK
                    </span>
                  )}
                  <span
                    className={`font-mono text-[11px] font-semibold ${
                      isErrored
                        ? 'text-rose-600 dark:text-rose-400'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {duration}ms
                  </span>
                </div>
              </div>

              {/* Waterfall Track */}
              <div className="relative h-2.5 w-full rounded-full bg-zinc-100 dark:bg-slate-800/90 overflow-hidden">
                <motion.div
                  key={`${span.id}-${hasError}-${pulseCount}`}
                  initial={{ scaleX: 0.25, opacity: 0.6 }}
                  animate={{ scaleX: 1, opacity: 1 }}
                  transition={{ duration: 0.45, delay: idx * 0.06, ease: 'easeOut' }}
                  style={{
                    left: `${startPct}%`,
                    width: `${widthPct}%`,
                    transformOrigin: 'left',
                  }}
                  className={`absolute top-0 bottom-0 rounded-full bg-gradient-to-r ${barGradient}`}
                />
              </div>
            </div>
          );
        })}

        {/* Correlated Log Snippet Preview */}
        <AnimatePresence mode="wait">
          <motion.div
            key={hasError ? 'err-log' : 'ok-log'}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.2 }}
            className={`rounded-xl border px-3 py-2 font-mono text-[11px] leading-relaxed ${
              hasError
                ? 'border-rose-300/80 dark:border-rose-500/30 bg-rose-50/90 dark:bg-rose-950/35 text-rose-800 dark:text-rose-200'
                : 'border-zinc-200/80 dark:border-slate-800 bg-zinc-50/95 dark:bg-slate-950/80 text-slate-600 dark:text-slate-300'
            }`}
          >
            <div className="flex items-center gap-1.5">
              <FileText className="h-3.5 w-3.5 shrink-0 opacity-75" />
              <span className="font-bold">{hasError ? 'ERROR' : 'INFO'}</span>
              <span className="opacity-60">trace_id={traceId.slice(0, 8)}…</span>
            </div>
            <div className="mt-0.5 truncate">
              {hasError
                ? 'pq: deadlock detected on table "orders" (sqlstate 40P01)'
                : 'order #ord_88412 committed in 62ms — receipt queued'}
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Live Correlated Signal Counters + CTA Button */}
      <div className="border-t border-zinc-200/80 dark:border-slate-800 bg-zinc-50/90 dark:bg-slate-950/75 px-4 py-3">
        <div className="grid grid-cols-3 gap-2 mb-3">
          <div className="rounded-lg border border-zinc-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 px-2.5 py-1.5">
            <div className="flex items-center gap-1 text-[10px] font-medium text-slate-500 dark:text-slate-400">
              <Activity className="h-3 w-3 text-violet-500" />
              Traces
            </div>
            <div className="font-mono text-xs font-bold text-slate-900 dark:text-white">
              {totalRequests.toLocaleString()}
            </div>
          </div>
          <div className="rounded-lg border border-zinc-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 px-2.5 py-1.5">
            <div className="flex items-center gap-1 text-[10px] font-medium text-slate-500 dark:text-slate-400">
              <FileText className="h-3 w-3 text-sky-500" />
              Linked Logs
            </div>
            <div className="font-mono text-xs font-bold text-slate-900 dark:text-white">
              {logCount.toLocaleString()}
            </div>
          </div>
          <div className="rounded-lg border border-zinc-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 px-2.5 py-1.5">
            <div className="flex items-center gap-1 text-[10px] font-medium text-slate-500 dark:text-slate-400">
              <Gauge className="h-3 w-3 text-rose-500" />
              Error Spans
            </div>
            <div
              className={`font-mono text-xs font-bold ${
                hasError
                  ? 'text-rose-600 dark:text-rose-400'
                  : 'text-slate-900 dark:text-white'
              }`}
            >
              {errorCount}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={handleToggleError}
          className={`flex w-full items-center justify-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-bold transition cursor-pointer shadow-sm ${
            hasError
              ? 'border border-emerald-500/35 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20'
              : 'bg-rose-600 hover:bg-rose-700 text-white'
          }`}
        >
          {hasError ? (
            <>
              <CheckCircle2 className="h-3.5 w-3.5" />
              Restore Healthy Trace
              <RefreshCw className="h-3 w-3 opacity-80" />
            </>
          ) : (
            <>
              <AlertOctagon className="h-3.5 w-3.5" />
              Simulate Error Span
            </>
          )}
        </button>
      </div>
    </div>
  );
}
