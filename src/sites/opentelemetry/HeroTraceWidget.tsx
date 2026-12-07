import { useState } from 'react';
import { motion } from 'framer-motion';

interface TraceSpan {
  id: string;
  service: string;
  op: string;
  startPct: number;
  widthPct: number;
  ms: number;
  status: 'ok' | 'slow' | 'error';
  explanation: string;
}

const HEALTHY_SPANS: TraceSpan[] = [
  {
    id: 'frontend',
    service: 'Web App',
    op: 'POST /checkout',
    startPct: 0,
    widthPct: 100,
    ms: 48,
    status: 'ok',
    explanation: 'The root span tracks the entire checkout request from start to finish.',
  },
  {
    id: 'api',
    service: 'Checkout API',
    op: 'validateOrder()',
    startPct: 12,
    widthPct: 74,
    ms: 35,
    status: 'ok',
    explanation: 'Receives the traceparent header and starts a child span automatically.',
  },
  {
    id: 'auth',
    service: 'Auth Service',
    op: 'verifyToken',
    startPct: 18,
    widthPct: 22,
    ms: 10,
    status: 'ok',
    explanation: 'Verifies the user JWT in 10 ms with cached signing keys.',
  },
  {
    id: 'db',
    service: 'PostgreSQL',
    op: 'INSERT INTO orders',
    startPct: 44,
    widthPct: 36,
    ms: 17,
    status: 'ok',
    explanation: 'Writes the order row using an indexed primary key — fast and healthy.',
  },
];

const SLOW_SPANS: TraceSpan[] = [
  {
    id: 'frontend',
    service: 'Web App',
    op: 'POST /checkout',
    startPct: 0,
    widthPct: 100,
    ms: 1420,
    status: 'error',
    explanation: 'The customer waited 1.4 seconds — without tracing, you wouldn’t know which service stalled.',
  },
  {
    id: 'api',
    service: 'Checkout API',
    op: 'validateOrder()',
    startPct: 4,
    widthPct: 92,
    ms: 1310,
    status: 'slow',
    explanation: 'Checkout API was mostly blocked waiting on a downstream call.',
  },
  {
    id: 'auth',
    service: 'Auth Service',
    op: 'verifyToken',
    startPct: 6,
    widthPct: 4,
    ms: 11,
    status: 'ok',
    explanation: 'Auth was completely fine (11 ms) — immediately ruled out!',
  },
  {
    id: 'db',
    service: 'PostgreSQL',
    op: 'SELECT * FROM inventory',
    startPct: 12,
    widthPct: 82,
    ms: 1190,
    status: 'error',
    explanation: 'Root cause found in 2 seconds: an unindexed lock wait in Postgres consumed 84% of the request.',
  },
];

export function HeroTraceWidget() {
  const [scenario, setScenario] = useState<'healthy' | 'slow'>('healthy');
  const [selectedId, setSelectedId] = useState<string>('db');

  const spans = scenario === 'healthy' ? HEALTHY_SPANS : SLOW_SPANS;
  const activeSpan = spans.find((s) => s.id === selectedId) ?? spans[spans.length - 1];

  return (
    <div className="bg-white dark:bg-[#151821]">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-200/75 dark:border-zinc-800/80 px-6 sm:px-9 py-5">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="h-2 w-2 rounded-full bg-violet-500" />
            <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-zinc-400">
              Live Distributed Trace
            </span>
          </div>
          <h2 className="font-display text-lg sm:text-xl font-semibold text-zinc-950 dark:text-white">
            Pinpoint slow services in one glance
          </h2>
        </div>

        <div className="inline-flex rounded-full border border-zinc-200/90 dark:border-zinc-800 bg-[#fafaf8] dark:bg-[#0f1117] p-1">
          <button
            type="button"
            onClick={() => setScenario('healthy')}
            className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition cursor-pointer ${
              scenario === 'healthy'
                ? 'bg-zinc-950 dark:bg-white text-white dark:text-zinc-950'
                : 'text-zinc-600 dark:text-zinc-400'
            }`}
          >
            Healthy (48 ms)
          </button>
          <button
            type="button"
            onClick={() => {
              setScenario('slow');
              setSelectedId('db');
            }}
            className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition cursor-pointer ${
              scenario === 'slow'
                ? 'bg-rose-600 text-white'
                : 'text-zinc-600 dark:text-zinc-400'
            }`}
          >
            Slow Checkout (1,420 ms)
          </button>
        </div>
      </div>

      <div className="bg-dot-grid px-5 py-8 sm:px-10 sm:py-10">
        {/* Clean Spacious Waterfall */}
        <div className="space-y-3">
          {spans.map((span) => {
            const isSelected = span.id === activeSpan.id;
            const barColor =
              span.status === 'error'
                ? 'bg-rose-500'
                : span.status === 'slow'
                  ? 'bg-amber-500'
                  : 'bg-violet-600 dark:bg-violet-400';

            return (
              <button
                key={span.id}
                type="button"
                onClick={() => setSelectedId(span.id)}
                className={`w-full rounded-2xl border px-5 py-4 text-left transition cursor-pointer grid grid-cols-1 md:grid-cols-12 gap-3 md:items-center ${
                  isSelected
                    ? 'border-violet-400 dark:border-violet-500 bg-white dark:bg-[#191d28] shadow-xs'
                    : 'border-zinc-200/80 dark:border-zinc-800 bg-white/85 dark:bg-[#151821] hover:border-zinc-300 dark:hover:border-zinc-700'
                }`}
              >
                <div className="md:col-span-4 min-w-0">
                  <div className="text-sm font-semibold text-zinc-950 dark:text-white">
                    {span.service}
                  </div>
                  <div className="font-mono text-xs text-zinc-400 truncate">{span.op}</div>
                </div>

                <div className="md:col-span-6">
                  <div className="relative h-7 w-full rounded-full bg-zinc-100 dark:bg-zinc-900 overflow-hidden">
                    <motion.div
                      layout
                      initial={false}
                      animate={{
                        left: `${span.startPct}%`,
                        width: `${Math.max(5, span.widthPct)}%`,
                      }}
                      transition={{ type: 'spring', stiffness: 220, damping: 24 }}
                      className={`absolute top-1 bottom-1 rounded-full ${barColor}`}
                    />
                  </div>
                </div>

                <div className="md:col-span-2 md:text-right font-mono text-sm font-bold text-zinc-900 dark:text-zinc-100">
                  {`${span.ms} ms`}
                </div>
              </button>
            );
          })}
        </div>

        {/* Plain-English Inspector */}
        <div className="mt-6 rounded-2xl border border-zinc-200/85 dark:border-zinc-800 bg-white dark:bg-[#151821] px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-[15px] text-zinc-700 dark:text-zinc-300">
            <strong className="text-zinc-950 dark:text-white mr-2">{activeSpan.service}:</strong>
            {activeSpan.explanation}
          </p>
          <span className="font-mono text-xs text-zinc-400 shrink-0">
            trace_id=4bf92f3577b3
          </span>
        </div>
      </div>
    </div>
  );
}
