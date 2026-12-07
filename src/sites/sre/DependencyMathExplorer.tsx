import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, GitFork, Layers } from 'lucide-react';
import { InteractiveLab } from '../../components/LearningBlocks';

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
    <InteractiveLab
      title="Serial vs. Parallel Availability Explorer"
      subtitle="See how chaining dependencies reduces reliability — while redundant replicas multiply it."
      badge="Interactive Reliability Math"
      controls={
        <div className="inline-flex rounded-full border border-zinc-200 dark:border-zinc-800 bg-[#fafaf8] dark:bg-[#0f1117] p-1">
          <button
            type="button"
            onClick={() => setTopology('serial')}
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition cursor-pointer ${
              topology === 'serial'
                ? 'bg-zinc-950 dark:bg-white text-white dark:text-zinc-950'
                : 'text-zinc-600 dark:text-zinc-400'
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            Serial Chain (AND)
          </button>
          <button
            type="button"
            onClick={() => setTopology('parallel')}
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition cursor-pointer ${
              topology === 'parallel'
                ? 'bg-emerald-600 text-white'
                : 'text-zinc-600 dark:text-zinc-400'
            }`}
          >
            <GitFork className="h-3.5 w-3.5" />
            Parallel (OR)
          </button>
        </div>
      }
    >
      {/* Clean Controls */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-6">
        <div className="rounded-2xl border border-zinc-200/85 dark:border-zinc-800 bg-white dark:bg-[#151821] p-5">
          <div className="flex items-center justify-between text-sm mb-2.5">
            <span className="font-medium text-zinc-600 dark:text-zinc-300">
              Number of Components
            </span>
            <span className="font-mono font-bold text-zinc-950 dark:text-white">
              {`${count} ${topology === 'serial' ? 'serial hops' : 'parallel replicas'}`}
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

        <div className="rounded-2xl border border-zinc-200/85 dark:border-zinc-800 bg-white dark:bg-[#151821] p-5">
          <div className="text-sm font-medium text-zinc-600 dark:text-zinc-300 mb-2.5">
            Each Component&apos;s Individual Availability
          </div>
          <div className="flex gap-2">
            {[99, 99.9, 99.95].map((val) => (
              <button
                key={val}
                type="button"
                onClick={() => setComponentSlo(val)}
                className={`flex-1 rounded-full border py-2 font-mono text-xs font-semibold transition cursor-pointer ${
                  componentSlo === val
                    ? 'border-zinc-950 dark:border-white bg-zinc-950 dark:bg-white text-white dark:text-zinc-950'
                    : 'border-zinc-200 dark:border-zinc-700 bg-[#fafaf8] dark:bg-zinc-900 text-zinc-600 dark:text-zinc-300'
                }`}
              >
                {`${val}%`}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Large Clean Visual Diagram */}
      <div className="rounded-2xl border border-zinc-200/85 dark:border-zinc-800 bg-white dark:bg-[#151821] p-6 sm:p-8">
        <div className="min-h-[120px] flex items-center justify-center">
          {topology === 'serial' ? (
            <div className="flex flex-wrap items-center justify-center gap-3">
              {items.map((n, idx) => (
                <React.Fragment key={n}>
                  <motion.div
                    layout
                    initial={{ scale: 0.9, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="rounded-2xl border border-rose-200 dark:border-rose-500/35 bg-rose-50/50 dark:bg-rose-500/10 px-5 py-3.5 text-center"
                  >
                    <div className="text-xs font-mono text-zinc-500 dark:text-zinc-400">
                      {`Service ${n}`}
                    </div>
                    <div className="font-mono text-base font-bold text-zinc-950 dark:text-white mt-0.5">
                      {`${componentSlo}%`}
                    </div>
                  </motion.div>
                  {idx < items.length - 1 && (
                    <ArrowRight className="h-5 w-5 text-rose-500 shrink-0" />
                  )}
                </React.Fragment>
              ))}
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-center gap-5">
              <span className="rounded-2xl border border-zinc-300 dark:border-zinc-700 bg-[#fafaf8] dark:bg-zinc-900 px-4 py-3 font-mono text-sm font-semibold text-zinc-700 dark:text-zinc-200">
                Load Balancer
              </span>
              <div className="flex flex-col gap-2.5">
                {items.map((n) => (
                  <motion.div
                    key={n}
                    layout
                    initial={{ x: -6, opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    className="flex items-center gap-3"
                  >
                    <div className="h-0.5 w-8 bg-emerald-500/70" />
                    <div className="rounded-xl border border-emerald-300 dark:border-emerald-500/40 bg-emerald-50/60 dark:bg-emerald-500/10 px-4 py-2 font-mono text-sm font-semibold text-emerald-800 dark:text-emerald-300">
                      {`Replica ${n} (${componentSlo}%)`}
                    </div>
                    <div className="h-0.5 w-8 bg-emerald-500/70" />
                  </motion.div>
                ))}
              </div>
              <span className="rounded-2xl border border-emerald-300 dark:border-emerald-500/40 bg-emerald-50 dark:bg-emerald-500/15 px-4 py-3 font-mono text-sm font-bold text-emerald-700 dark:text-emerald-300">
                200 OK
              </span>
            </div>
          )}
        </div>

        {/* Big Clear Result Bar */}
        <div className="mt-6 pt-5 border-t border-zinc-200/80 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-4">
          <div className="font-mono text-sm text-zinc-600 dark:text-zinc-300">
            {topology === 'serial' ? (
              <span>{`(${a})^${count} = ${formattedPct}`}</span>
            ) : (
              <span>{`1 − (1 − ${a})^${count} = ${formattedPct}`}</span>
            )}
          </div>
          <div className="flex items-baseline gap-3">
            <span
              className={`font-mono text-2xl sm:text-3xl font-bold ${
                topology === 'serial'
                  ? 'text-rose-600 dark:text-rose-400'
                  : 'text-emerald-600 dark:text-emerald-400'
              }`}
            >
              {formattedPct}
            </span>
            <span className="font-mono text-xs text-zinc-500 dark:text-zinc-400">
              {`≈ ${formatMonthly(monthlyDowntimeSec)}`}
            </span>
          </div>
        </div>
      </div>
    </InteractiveLab>
  );
}
