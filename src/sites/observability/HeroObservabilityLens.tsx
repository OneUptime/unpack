import { useState } from 'react';
import { motion } from 'framer-motion';
import { useTheme } from '../../utils/theme';

export function HeroObservabilityLens() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const [incident, setIncident] = useState(false);

  const healthyPath = 'M 10 95 Q 70 92, 130 94 T 250 91 T 370 93';
  const spikePath = 'M 10 95 Q 70 93, 130 92 Q 190 92, 230 22 Q 265 14, 310 26 L 370 22';

  return (
    <div className="bg-white dark:bg-[#151821]">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-200/75 dark:border-zinc-800/80 px-6 sm:px-9 py-5">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span
              className={`h-2 w-2 rounded-full ${incident ? 'bg-rose-500 animate-pulse' : 'bg-emerald-500'}`}
            />
            <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-zinc-400">
              Three Connected Signals
            </span>
          </div>
          <h2 className="font-display text-lg sm:text-xl font-semibold text-zinc-950 dark:text-white">
            Metrics alert you · Traces show where · Logs explain why
          </h2>
        </div>

        <div className="inline-flex rounded-full border border-zinc-200/90 dark:border-zinc-800 bg-[#fafaf8] dark:bg-[#0f1117] p-1">
          <button
            type="button"
            onClick={() => setIncident(false)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition cursor-pointer ${
              !incident
                ? 'bg-zinc-950 dark:bg-white text-white dark:text-zinc-950'
                : 'text-zinc-600 dark:text-zinc-400'
            }`}
          >
            Healthy System
          </button>
          <button
            type="button"
            onClick={() => setIncident(true)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition cursor-pointer ${
              incident
                ? 'bg-rose-600 text-white'
                : 'text-zinc-600 dark:text-zinc-400'
            }`}
          >
            Inject Outage
          </button>
        </div>
      </div>

      <div className="bg-dot-grid px-5 py-8 sm:px-10 sm:py-10">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {/* 1. Metrics */}
          <div className="rounded-2xl border border-zinc-200/85 dark:border-zinc-800 bg-white dark:bg-[#151821] p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="font-mono text-xs font-semibold uppercase tracking-wider text-zinc-400">
                  1 · Metrics
                </span>
                <span
                  className={`font-mono text-sm font-bold ${
                    incident ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'
                  }`}
                >
                  {incident ? 'p99: 2,400 ms' : 'p99: 42 ms'}
                </span>
              </div>
              <p className="text-sm text-zinc-500 dark:text-zinc-400 mb-4">
                {incident ? 'Latency spiked 57× right after deploy.' : 'Response latency is flat and calm.'}
              </p>
            </div>
            <svg viewBox="0 0 380 120" className="w-full h-28 overflow-visible">
              <line
                x1="10"
                y1="105"
                x2="370"
                y2="105"
                stroke={isDark ? '#27272a' : '#e4e4e7'}
                strokeWidth="1.5"
              />
              <motion.path
                d={incident ? spikePath : healthyPath}
                animate={{ d: incident ? spikePath : healthyPath }}
                transition={{ duration: 0.45, ease: 'easeInOut' }}
                fill="none"
                stroke={incident ? '#e11d48' : '#7c3aed'}
                strokeWidth="3.5"
                strokeLinecap="round"
              />
            </svg>
          </div>

          {/* 2. Traces */}
          <div className="rounded-2xl border border-zinc-200/85 dark:border-zinc-800 bg-white dark:bg-[#151821] p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="font-mono text-xs font-semibold uppercase tracking-wider text-zinc-400">
                  2 · Traces
                </span>
                <span className="font-mono text-xs text-zinc-400">POST /pay</span>
              </div>
              <p className="text-sm text-zinc-500 dark:text-zinc-400 mb-5">
                {incident ? '94% of time is spent inside Payment DB.' : 'Every service finishes in under 20 ms.'}
              </p>
            </div>
            <div className="space-y-3">
              {[
                { name: 'Gateway', w: incident ? 14 : 30, bad: false },
                { name: 'Checkout', w: incident ? 20 : 48, bad: false },
                { name: 'Payment DB', w: incident ? 96 : 26, bad: incident },
              ].map((row) => (
                <div key={row.name}>
                  <div className="flex justify-between text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                    <span>{row.name}</span>
                    <span className="font-mono">{row.bad ? '2,280 ms' : '14 ms'}</span>
                  </div>
                  <div className="h-3 rounded-full bg-zinc-100 dark:bg-zinc-900 overflow-hidden">
                    <motion.div
                      animate={{ width: `${row.w}%` }}
                      transition={{ duration: 0.4 }}
                      className={`h-full rounded-full ${
                        row.bad ? 'bg-rose-500' : 'bg-violet-500'
                      }`}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 3. Logs */}
          <div className="rounded-2xl border border-zinc-200/85 dark:border-zinc-800 bg-white dark:bg-[#151821] p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="font-mono text-xs font-semibold uppercase tracking-wider text-zinc-400">
                  3 · Logs
                </span>
                <span
                  className={`font-mono text-xs font-semibold ${
                    incident ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'
                  }`}
                >
                  {incident ? 'ERROR' : 'INFO'}
                </span>
              </div>
              <p className="text-sm text-zinc-500 dark:text-zinc-400 mb-5">
                {incident ? 'Exact error message linked by trace_id.' : 'Clean structured checkout event.'}
              </p>
            </div>
            <div
              className={`rounded-xl border p-4 font-mono text-xs leading-relaxed ${
                incident
                  ? 'border-rose-200 dark:border-rose-500/30 bg-rose-50/70 dark:bg-rose-500/10 text-rose-900 dark:text-rose-200'
                  : 'border-zinc-200/80 dark:border-zinc-800 bg-[#fafaf8] dark:bg-[#0f1117] text-zinc-700 dark:text-zinc-300'
              }`}
            >
              {incident ? (
                <>
                  <div>msg: &quot;connection pool exhausted&quot;</div>
                  <div className="mt-1 opacity-80">pool_active: 100 / 100</div>
                  <div className="mt-1 opacity-80">region: &quot;eu-west-1&quot;</div>
                </>
              ) : (
                <>
                  <div>msg: &quot;order confirmed&quot;</div>
                  <div className="mt-1 opacity-75">duration_ms: 42</div>
                  <div className="mt-1 opacity-75">status: 200</div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
