import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  Bug,
  CheckCircle2,
  Cpu,
  FileJson,
  GitBranch,
  Link2,
  MonitorSmartphone,
  RotateCcw,
} from 'lucide-react';

type SignalKey = 'metrics' | 'traces' | 'logs' | 'flamegraph' | 'rum';

const SIGNAL_NOTES: Record<
  SignalKey,
  { label: string; healthy: string; buggy: string }
> = {
  metrics: {
    label: 'Metrics',
    healthy: 'p50: 48ms · p99: 84ms · error rate: 0.04% — all SLOs green.',
    buggy: 'p50 barely moved (52ms), but p99 jumped to 1,920ms with an Exemplar dot attached!',
  },
  traces: {
    label: 'Traces',
    healthy: '4 spans across gateway → auth → promo → postgres in 76ms.',
    buggy: 'Span promo.apply ballooned to 1,840ms and threw status=ERROR (trace_id 7f9c…a42b).',
  },
  logs: {
    label: 'Logs',
    healthy: 'Structured canonical event emitted with status=200 & zero warnings.',
    buggy: 'Correlated log on trace_id 7f9c…a42b reveals DecimalParseError on locale="de-DE".',
  },
  flamegraph: {
    label: 'Flamegraph',
    healthy: 'Even CPU spread across JSON serialize, TLS, and SQL driver.',
    buggy: 'Continuous eBPF profile pinpoints regexParse() consuming 68% CPU inside promo.apply.',
  },
  rum: {
    label: 'RUM',
    healthy: 'Real browsers report INP 82ms, LCP 1.1s, 0 rage clicks.',
    buggy: 'iOS Safari users in EU-West hit INP 640ms and checkout spinner freeze.',
  },
};

export function HeroObservabilityLens() {
  const [bugActive, setBugActive] = useState(false);
  const [focusedSignal, setFocusedSignal] = useState<SignalKey>('traces');
  const [pulseTick, setPulseTick] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => {
      setPulseTick((t) => (t + 1) % 60);
    }, 1400);
    return () => window.clearInterval(id);
  }, []);

  const jitter = (seed: number) => Math.sin(pulseTick * 0.9 + seed) * 2.5;

  // Sparkline points (x: 0..150, y: 4..44 where lower y = higher latency)
  const metricPathHealthy = `M 4 ${34 + jitter(1)} L 26 ${32 + jitter(2)} L 48 ${35 + jitter(3)} L 70 ${31 + jitter(4)} L 92 ${33 + jitter(5)} L 114 ${32 + jitter(6)} L 136 ${34 + jitter(7)} L 154 ${32 + jitter(8)}`;
  const metricPathBuggy = `M 4 34 L 26 33 L 48 34 L 70 31 L 92 ${22 + jitter(1) * 0.4} L 114 ${10 + jitter(2) * 0.4} L 136 ${13 + jitter(3) * 0.4} L 154 ${9 + jitter(4) * 0.4}`;

  const activeNote = SIGNAL_NOTES[focusedSignal];

  return (
    <div className="relative rounded-2xl border border-zinc-200/90 dark:border-slate-800 bg-white/95 dark:bg-slate-950/90 p-4 sm:p-5 shadow-[0_18px_50px_rgba(109,40,217,0.12)] dark:shadow-[0_20px_60px_rgba(0,0,0,0.55)] backdrop-blur-md">
      {/* Top Cockpit Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 pb-3.5 mb-3.5 border-b border-zinc-200/80 dark:border-slate-800">
        <div className="flex items-center gap-2 min-w-0">
          <span className="relative flex h-2.5 w-2.5 shrink-0">
            <span
              className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
                bugActive ? 'bg-rose-500' : 'bg-emerald-500'
              }`}
            />
            <span
              className={`relative inline-flex rounded-full h-2.5 w-2.5 ${
                bugActive ? 'bg-rose-500' : 'bg-emerald-500'
              }`}
            />
          </span>
          <div className="min-w-0">
            <div className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-slate-900 dark:text-white truncate">
              Observability Lens
            </div>
            <div className="font-mono text-[10px] text-slate-500 dark:text-slate-400 truncate">
              {bugActive ? 'SUBTLE BUG · 5 SIGNALS CORRELATED' : 'LIVE · 5 SIGNALS IN SYNC'}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setBugActive((prev) => !prev)}
          className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold shadow-sm transition cursor-pointer ${
            bugActive
              ? 'border border-zinc-200 dark:border-slate-700 bg-zinc-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:bg-zinc-200 dark:hover:bg-slate-700'
              : 'bg-gradient-to-r from-violet-600 to-blue-600 text-white hover:opacity-95'
          }`}
        >
          {bugActive ? (
            <>
              <RotateCcw className="h-3.5 w-3.5" />
              Restore Healthy
            </>
          ) : (
            <>
              <Bug className="h-3.5 w-3.5" />
              Inject Subtle Bug
            </>
          )}
        </button>
      </div>

      {/* 5-Signal Bento Cockpit */}
      <div className="grid grid-cols-2 gap-2.5">
        {/* 1. Metrics */}
        <button
          type="button"
          onClick={() => setFocusedSignal('metrics')}
          className={`text-left rounded-xl border p-2.5 transition cursor-pointer ${
            focusedSignal === 'metrics'
              ? 'border-violet-500/70 bg-violet-50/70 dark:bg-violet-950/30 ring-1 ring-violet-500/30'
              : 'border-zinc-200/80 dark:border-slate-800 bg-zinc-50/70 dark:bg-slate-900/70 hover:border-zinc-300 dark:hover:border-slate-700'
          }`}
        >
          <div className="flex items-center justify-between gap-1 mb-1">
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-800 dark:text-slate-100">
              <Activity className="h-3 w-3 text-violet-600 dark:text-violet-400" />
              Metrics
            </span>
            <span
              className={`font-mono text-[10px] font-bold px-1.5 py-0.5 rounded ${
                bugActive
                  ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                  : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
              }`}
            >
              p99 {bugActive ? '1.9s' : '84ms'}
            </span>
          </div>
          <svg viewBox="0 0 160 46" className="w-full h-11 overflow-visible">
            {/* Average baseline (stays deceptively flat) */}
            <line
              x1="4"
              y1="38"
              x2="154"
              y2="37"
              stroke="currentColor"
              className="text-slate-300 dark:text-slate-700"
              strokeWidth="1.2"
              strokeDasharray="3 3"
            />
            <motion.path
              d={bugActive ? metricPathBuggy : metricPathHealthy}
              fill="none"
              stroke={bugActive ? '#f43f5e' : '#7c3aed'}
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              animate={{ d: bugActive ? metricPathBuggy : metricPathHealthy }}
              transition={{ duration: 0.45 }}
            />
            {bugActive && (
              <motion.g
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: 'spring', stiffness: 320, damping: 18 }}
              >
                <circle cx="114" cy="10" r="6" className="fill-rose-500/25" />
                <circle cx="114" cy="10" r="3" className="fill-rose-500 stroke-white dark:stroke-slate-950" strokeWidth="1.2" />
              </motion.g>
            )}
          </svg>
          <div className="flex items-center justify-between font-mono text-[9.5px] text-slate-500 dark:text-slate-400">
            <span>avg: {bugActive ? '52ms' : '48ms'}</span>
            <span className={bugActive ? 'text-rose-600 dark:text-rose-400 font-semibold' : ''}>
              {bugActive ? '● Exemplar' : 'SLO 99.9%'}
            </span>
          </div>
        </button>

        {/* 2. Distributed Trace */}
        <button
          type="button"
          onClick={() => setFocusedSignal('traces')}
          className={`text-left rounded-xl border p-2.5 transition cursor-pointer ${
            focusedSignal === 'traces'
              ? 'border-violet-500/70 bg-violet-50/70 dark:bg-violet-950/30 ring-1 ring-violet-500/30'
              : 'border-zinc-200/80 dark:border-slate-800 bg-zinc-50/70 dark:bg-slate-900/70 hover:border-zinc-300 dark:hover:border-slate-700'
          }`}
        >
          <div className="flex items-center justify-between gap-1 mb-1.5">
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-800 dark:text-slate-100">
              <GitBranch className="h-3 w-3 text-blue-600 dark:text-blue-400" />
              Traces
            </span>
            <span className="font-mono text-[9.5px] text-slate-500 dark:text-slate-400">
              7f9c…a42b
            </span>
          </div>
          <div className="space-y-1.5">
            {[
              { name: 'gateway', left: 0, width: bugActive ? 100 : 100, hot: false },
              { name: 'auth', left: 8, width: bugActive ? 14 : 26, hot: false },
              { name: 'promo.apply', left: bugActive ? 22 : 36, width: bugActive ? 74 : 30, hot: bugActive },
              { name: 'db.commit', left: bugActive ? 94 : 68, width: bugActive ? 6 : 26, hot: false },
            ].map((span) => (
              <div key={span.name} className="flex items-center gap-1.5">
                <span className="font-mono text-[9px] text-slate-500 dark:text-slate-400 w-14 truncate">
                  {span.name}
                </span>
                <div className="relative h-2 flex-1 rounded-full bg-zinc-200/80 dark:bg-slate-800 overflow-hidden">
                  <motion.div
                    className={`absolute top-0 bottom-0 rounded-full ${
                      span.hot
                        ? 'bg-gradient-to-r from-rose-500 to-amber-500'
                        : 'bg-blue-500/80 dark:bg-blue-400/80'
                    }`}
                    animate={{
                      left: `${span.left}%`,
                      width: `${span.width}%`,
                    }}
                    transition={{ type: 'spring', stiffness: 220, damping: 24 }}
                  />
                </div>
              </div>
            ))}
          </div>
        </button>

        {/* 3. Structured Logs */}
        <button
          type="button"
          onClick={() => setFocusedSignal('logs')}
          className={`text-left rounded-xl border p-2.5 transition cursor-pointer ${
            focusedSignal === 'logs'
              ? 'border-violet-500/70 bg-violet-50/70 dark:bg-violet-950/30 ring-1 ring-violet-500/30'
              : 'border-zinc-200/80 dark:border-slate-800 bg-zinc-50/70 dark:bg-slate-900/70 hover:border-zinc-300 dark:hover:border-slate-700'
          }`}
        >
          <div className="flex items-center justify-between gap-1 mb-1">
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-800 dark:text-slate-100">
              <FileJson className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
              Logs
            </span>
            <span
              className={`font-mono text-[9.5px] font-bold px-1.5 py-0.5 rounded ${
                bugActive
                  ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                  : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
              }`}
            >
              {bugActive ? 'ERROR' : 'INFO'}
            </span>
          </div>
          <div className="rounded-lg bg-slate-900 px-2 py-1.5 font-mono text-[9.5px] leading-relaxed text-slate-300 overflow-hidden">
            <div className="truncate">
              <span className="text-sky-400">"trace_id"</span>:{' '}
              <span className="text-violet-300">"7f9c…a42b"</span>,
            </div>
            <div className="truncate">
              <span className="text-sky-400">"locale"</span>:{' '}
              <span className="text-amber-300">{bugActive ? '"de-DE"' : '"en-US"'}</span>,
            </div>
            <div className="truncate">
              <span className="text-sky-400">"err"</span>:{' '}
              <span className={bugActive ? 'text-rose-400 font-bold' : 'text-emerald-400'}>
                {bugActive ? '"DecimalParse"' : 'null'}
              </span>
            </div>
          </div>
        </button>

        {/* 4. CPU Flamegraph */}
        <button
          type="button"
          onClick={() => setFocusedSignal('flamegraph')}
          className={`text-left rounded-xl border p-2.5 transition cursor-pointer ${
            focusedSignal === 'flamegraph'
              ? 'border-violet-500/70 bg-violet-50/70 dark:bg-violet-950/30 ring-1 ring-violet-500/30'
              : 'border-zinc-200/80 dark:border-slate-800 bg-zinc-50/70 dark:bg-slate-900/70 hover:border-zinc-300 dark:hover:border-slate-700'
          }`}
        >
          <div className="flex items-center justify-between gap-1 mb-1.5">
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-800 dark:text-slate-100">
              <Cpu className="h-3 w-3 text-amber-600 dark:text-amber-400" />
              Flamegraph
            </span>
            <span className="font-mono text-[9.5px] text-slate-500 dark:text-slate-400">
              eBPF 99Hz
            </span>
          </div>
          <div className="space-y-1 font-mono text-[8.5px] text-white font-semibold">
            <div className="h-4 w-full rounded bg-amber-500/85 dark:bg-amber-600/85 px-1.5 flex items-center truncate">
              checkoutHandler()
            </div>
            <div className="flex gap-0.5 h-4">
              <motion.div
                className="rounded bg-orange-500/85 px-1 flex items-center truncate"
                animate={{ width: bugActive ? '82%' : '46%' }}
                transition={{ type: 'spring', stiffness: 200, damping: 22 }}
              >
                applyPromo()
              </motion.div>
              <motion.div
                className="rounded bg-amber-400/80 text-slate-950 px-1 flex items-center truncate"
                animate={{ width: bugActive ? '18%' : '54%' }}
                transition={{ type: 'spring', stiffness: 200, damping: 22 }}
              >
                sql
              </motion.div>
            </div>
            <div className="flex gap-0.5 h-4">
              <motion.div
                className={`rounded px-1 flex items-center truncate ${
                  bugActive ? 'bg-rose-600 ring-1 ring-rose-300' : 'bg-orange-400/80'
                }`}
                animate={{ width: bugActive ? '70%' : '26%' }}
                transition={{ type: 'spring', stiffness: 200, damping: 22 }}
              >
                {bugActive ? 'regexParse 68%' : 'parse'}
              </motion.div>
              <motion.div
                className="rounded bg-amber-500/60 px-1 flex items-center truncate"
                animate={{ width: bugActive ? '12%' : '20%' }}
                transition={{ type: 'spring', stiffness: 200, damping: 22 }}
              >
                gc
              </motion.div>
            </div>
          </div>
        </button>

        {/* 5. RUM (Spans full width across bottom) */}
        <button
          type="button"
          onClick={() => setFocusedSignal('rum')}
          className={`col-span-2 text-left rounded-xl border p-2.5 transition cursor-pointer ${
            focusedSignal === 'rum'
              ? 'border-violet-500/70 bg-violet-50/70 dark:bg-violet-950/30 ring-1 ring-violet-500/30'
              : 'border-zinc-200/80 dark:border-slate-800 bg-zinc-50/70 dark:bg-slate-900/70 hover:border-zinc-300 dark:hover:border-slate-700'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-800 dark:text-slate-100">
              <MonitorSmartphone className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
              RUM · Real User Vitals
            </span>
            <div className="flex items-center gap-2 font-mono text-[10px]">
              <span
                className={`px-1.5 py-0.5 rounded font-semibold ${
                  bugActive
                    ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                    : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                }`}
              >
                INP {bugActive ? '640ms' : '82ms'}
              </span>
              <span className="text-slate-500 dark:text-slate-400">
                LCP {bugActive ? '3.2s' : '1.1s'}
              </span>
              <span className="hidden sm:inline text-slate-500 dark:text-slate-400">
                {bugActive ? 'iOS · EU-West' : 'Global Fleet'}
              </span>
            </div>
          </div>
        </button>
      </div>

      {/* Correlated Insight Strip */}
      <AnimatePresence mode="wait">
        <motion.div
          key={`${bugActive}-${focusedSignal}`}
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.18 }}
          className={`mt-3 rounded-xl border px-3 py-2.5 text-xs leading-relaxed ${
            bugActive
              ? 'border-rose-300/80 dark:border-rose-800/70 bg-rose-50/80 dark:bg-rose-950/35 text-rose-950 dark:text-rose-200'
              : 'border-emerald-200/80 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/25 text-emerald-950 dark:text-emerald-200'
          }`}
        >
          <div className="flex items-start gap-2">
            {bugActive ? (
              <Link2 className="h-4 w-4 shrink-0 mt-0.5 text-rose-600 dark:text-rose-400" />
            ) : (
              <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400" />
            )}
            <div>
              <span className="font-bold mr-1.5">
                {activeNote.label}:
              </span>
              <span>{bugActive ? activeNote.buggy : activeNote.healthy}</span>
            </div>
          </div>
        </motion.div>
      </AnimatePresence>

      <div className="mt-2.5 flex items-center justify-between text-[10.5px] text-slate-400 dark:text-slate-500 font-mono">
        <span>Click any signal card to inspect</span>
        <span>{bugActive ? 'Root cause isolated in 12s' : 'Zero alert noise'}</span>
      </div>
    </div>
  );
}
