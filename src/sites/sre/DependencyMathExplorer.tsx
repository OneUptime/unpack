import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, GitFork, Layers, ShieldCheck, AlertTriangle } from 'lucide-react';

export function DependencyMathExplorer() {
  const [topology, setTopology] = useState<'serial' | 'parallel'>('serial');
  const [count, setCount] = useState<number>(3);
  const [componentSlo, setComponentSlo] = useState<number>(99.9);

  const a = componentSlo / 100;
  const combined =
    topology === 'serial' ? Math.pow(a, count) : 1 - Math.pow(1 - a, count);
  const combinedPct = combined * 100;
  const monthlyDowntimeSec = (1 - combined) * 30 * 86400;

  const formatMonthly = (sec: number) => {
    if (sec < 1) return `${(sec * 1000).toFixed(1)} ms / mo`;
    if (sec < 60) return `${sec.toFixed(1)} sec / mo`;
    const mins = sec / 60;
    if (mins < 60) return `${mins.toFixed(1)} min / mo`;
    const hrs = Math.floor(mins / 60);
    const remM = Math.round(mins % 60);
    return `${hrs}h ${remM}m / mo`;
  };

  const formattedPct =
    combinedPct >= 99.999
      ? `${combinedPct.toFixed(5)}%`
      : combinedPct >= 99.9
        ? `${combinedPct.toFixed(3)}%`
        : `${combinedPct.toFixed(2)}%`;

  const items = Array.from({ length: count }, (_, i) => i + 1);

  return (
    <div className="my-6 rounded-2xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-4 sm:p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3.5 border-b border-zinc-100 dark:border-slate-800">
        <div>
          <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400">
            Interactive Reliability Math
          </span>
          <h4 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
            Serial vs. Parallel Availability Explorer
          </h4>
        </div>

        <div className="inline-flex rounded-xl border border-zinc-200 dark:border-slate-800 bg-zinc-50 dark:bg-slate-950 p-1">
          <button
            type="button"
            onClick={() => setTopology('serial')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-bold transition cursor-pointer ${
              topology === 'serial'
                ? 'bg-rose-600 text-white'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            Serial Chain (AND)
          </button>
          <button
            type="button"
            onClick={() => setTopology('parallel')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-bold transition cursor-pointer ${
              topology === 'parallel'
                ? 'bg-emerald-600 text-white'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <GitFork className="h-3.5 w-3.5" />
            Parallel Redundancy (OR)
          </button>
        </div>
      </div>

      {/* Controls */}
      <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="font-semibold text-slate-600 dark:text-slate-300">
              Number of Components (N)
            </span>
            <span className="font-mono font-extrabold text-slate-900 dark:text-white">
              {count} {topology === 'serial' ? 'serial hops' : 'parallel replicas'}
            </span>
          </div>
          <input
            type="range"
            min={2}
            max={5}
            step={1}
            value={count}
            onChange={(e) => setCount(parseInt(e.target.value, 10))}
            aria-label="Number of components"
            className="unpack-slider w-full"
          />
        </div>

        <div>
          <div className="text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
            Each Component&apos;s Individual Availability
          </div>
          <div className="flex gap-1.5">
            {[99, 99.9, 99.95].map((val) => (
              <button
                key={val}
                type="button"
                onClick={() => setComponentSlo(val)}
                className={`flex-1 rounded-lg border py-1.5 font-mono text-xs font-bold transition cursor-pointer ${
                  componentSlo === val
                    ? 'border-rose-500 bg-rose-500/12 text-rose-700 dark:text-rose-300'
                    : 'border-zinc-200 dark:border-slate-700 bg-zinc-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                {val}%
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Visual Diagram */}
      <div className="mt-4 rounded-xl border border-zinc-200/80 dark:border-slate-800 bg-zinc-50/70 dark:bg-slate-950/60 p-4">
        {topology === 'serial' ? (
          <div className="flex flex-wrap items-center justify-center gap-2">
            {items.map((n, idx) => (
              <React.Fragment key={n}>
                <motion.div
                  layout
                  initial={{ scale: 0.9, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="rounded-xl border border-rose-300/80 dark:border-rose-800/70 bg-white dark:bg-slate-900 px-3 py-2 text-center shadow-xs"
                >
                  <div className="text-[10px] font-mono text-slate-400">Service {n}</div>
                  <div className="font-mono text-xs font-extrabold text-slate-900 dark:text-white">
                    {componentSlo}%
                  </div>
                </motion.div>
                {idx < items.length - 1 && (
                  <ArrowRight className="h-4 w-4 text-rose-500 shrink-0" />
                )}
              </React.Fragment>
            ))}
          </div>
        ) : (
          <div className="flex items-center justify-center gap-3">
            <span className="rounded-lg border border-zinc-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1 font-mono text-[11px] font-bold text-slate-700 dark:text-slate-200">
              LB
            </span>
            <div className="flex flex-col gap-1.5">
              {items.map((n) => (
                <motion.div
                  key={n}
                  layout
                  initial={{ x: -6, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  className="flex items-center gap-2"
                >
                  <div className="h-0.5 w-6 bg-emerald-500/60" />
                  <div className="rounded-lg border border-emerald-400/70 dark:border-emerald-800 bg-white dark:bg-slate-900 px-3 py-1 font-mono text-xs font-bold text-emerald-700 dark:text-emerald-300">
                    Replica {n} ({componentSlo}%)
                  </div>
                  <div className="h-0.5 w-6 bg-emerald-500/60" />
                </motion.div>
              ))}
            </div>
            <span className="rounded-lg border border-emerald-400/70 bg-emerald-500/12 px-2.5 py-1 font-mono text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
              OK
            </span>
          </div>
        )}

        {/* Formula + Result */}
        <div className="mt-4 pt-3 border-t border-zinc-200/80 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="font-mono text-xs text-slate-600 dark:text-slate-300">
            {topology === 'serial' ? (
              <>
                Formula: <span className="font-bold">({a})^{count}</span> ={' '}
                <strong className="text-rose-600 dark:text-rose-400">{formattedPct}</strong>
              </>
            ) : (
              <>
                Formula: <span className="font-bold">1 − (1 − {a})^{count}</span> ={' '}
                <strong className="text-emerald-600 dark:text-emerald-400">{formattedPct}</strong>
              </>
            )}
          </div>
          <div className="flex items-center gap-2">
            {topology === 'serial' ? (
              <AlertTriangle className="h-4 w-4 text-rose-500" />
            ) : (
              <ShieldCheck className="h-4 w-4 text-emerald-500" />
            )}
            <span className="font-mono text-xs font-extrabold text-slate-900 dark:text-white">
              Allowed Downtime: {formatMonthly(monthlyDowntimeSec)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
