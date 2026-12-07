import { useState } from 'react';
import { motion } from 'framer-motion';
import { AlertTriangle, RotateCcw } from 'lucide-react';

const PRESETS = [
  { label: '99%', slo: 99, monthlyMin: 432 },
  { label: '99.9%', slo: 99.9, monthlyMin: 43.2 },
  { label: '99.99%', slo: 99.99, monthlyMin: 4.3 },
];

export function HeroErrorBudgetWidget() {
  const [presetIdx, setPresetIdx] = useState(1);
  const [outageMin, setOutageMin] = useState(8);

  const preset = PRESETS[presetIdx];
  const remainingMin = Math.max(0, preset.monthlyMin - outageMin);
  const remainingPct = Math.max(0, Math.round((remainingMin / preset.monthlyMin) * 100));
  const exhausted = remainingPct === 0;
  const warning = remainingPct > 0 && remainingPct <= 35;

  return (
    <div className="bg-white dark:bg-[#151821]">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-200/75 dark:border-zinc-800/80 px-6 sm:px-9 py-5">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span
              className={`h-2 w-2 rounded-full ${
                exhausted ? 'bg-rose-500 animate-pulse' : warning ? 'bg-amber-500' : 'bg-emerald-500'
              }`}
            />
            <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-zinc-400">
              Error Budget Tank
            </span>
          </div>
          <h2 className="font-display text-lg sm:text-xl font-semibold text-zinc-950 dark:text-white">
            How much downtime is allowed before you freeze releases?
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-full border border-zinc-200/90 dark:border-zinc-800 bg-[#fafaf8] dark:bg-[#0f1117] p-1">
            {PRESETS.map((p, idx) => (
              <button
                key={p.label}
                type="button"
                onClick={() => {
                  setPresetIdx(idx);
                  setOutageMin(Math.min(outageMin, p.monthlyMin));
                }}
                className={`rounded-full px-3.5 py-1.5 font-mono text-xs font-medium transition cursor-pointer ${
                  idx === presetIdx
                    ? 'bg-zinc-950 dark:bg-white text-white dark:text-zinc-950'
                    : 'text-zinc-600 dark:text-zinc-400'
                }`}
              >
                {`${p.label} SLO`}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setOutageMin((m) => Math.min(preset.monthlyMin, +(m + preset.monthlyMin * 0.35).toFixed(1)))}
            disabled={exhausted}
            className="inline-flex items-center gap-1.5 rounded-full bg-rose-600 hover:bg-rose-500 disabled:opacity-40 px-4 py-2 text-xs font-medium text-white transition cursor-pointer"
          >
            <AlertTriangle className="h-3.5 w-3.5" />
            Simulate Outage
          </button>

          <button
            type="button"
            onClick={() => setOutageMin(0)}
            aria-label="Reset"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-zinc-200/90 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-500 hover:text-zinc-950 dark:hover:text-white transition cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="bg-dot-grid px-5 py-8 sm:px-10 sm:py-10">
        {/* Big Visual Budget Tank */}
        <div className="rounded-2xl border border-zinc-200/85 dark:border-zinc-800 bg-white dark:bg-[#151821] p-6 sm:p-8">
          <div className="flex flex-wrap items-baseline justify-between gap-4 mb-5">
            <div>
              <div className="text-xs font-mono uppercase tracking-wider text-zinc-400">
                Remaining 30-Day Error Budget
              </div>
              <div className="mt-1 flex items-baseline gap-3">
                <span
                  className={`font-mono text-4xl sm:text-5xl font-bold ${
                    exhausted
                      ? 'text-rose-600 dark:text-rose-400'
                      : warning
                        ? 'text-amber-600 dark:text-amber-400'
                        : 'text-emerald-600 dark:text-emerald-400'
                  }`}
                >
                  {`${remainingPct}%`}
                </span>
                <span className="font-mono text-sm text-zinc-500 dark:text-zinc-400">
                  {`${remainingMin.toFixed(1)} min left of ${preset.monthlyMin} min/mo`}
                </span>
              </div>
            </div>

            <div
              className={`rounded-full px-4 py-2 text-xs font-semibold ${
                exhausted
                  ? 'bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-500/30'
                  : warning
                    ? 'bg-amber-50 dark:bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-500/30'
                    : 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30'
              }`}
            >
              {exhausted
                ? 'Budget Empty — Freeze Features & Fix Reliability'
                : warning
                  ? 'Budget Low — Slow Down Risky Deploys'
                  : 'Budget Healthy — Safe to Ship New Features'}
            </div>
          </div>

          {/* Giant Liquid Gauge Bar */}
          <div className="h-12 w-full rounded-2xl bg-zinc-100 dark:bg-zinc-900 p-1.5 overflow-hidden border border-zinc-200/70 dark:border-zinc-800">
            <motion.div
              animate={{ width: `${remainingPct}%` }}
              transition={{ type: 'spring', stiffness: 160, damping: 24 }}
              className={`h-full rounded-xl ${
                exhausted ? 'bg-rose-500' : warning ? 'bg-amber-500' : 'bg-emerald-500'
              }`}
            />
          </div>

          <div className="mt-5 flex items-center justify-between gap-4">
            <span className="text-xs text-zinc-500 dark:text-zinc-400">
              Drag to simulate monthly outage minutes:
            </span>
            <span className="font-mono text-xs font-semibold text-zinc-700 dark:text-zinc-300">
              {`${outageMin.toFixed(1)} min downtime`}
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={preset.monthlyMin}
            step={preset.monthlyMin / 40}
            value={outageMin}
            onChange={(e) => setOutageMin(Number(e.target.value))}
            aria-label="Simulated outage minutes"
            className="unpack-slider w-full mt-2"
          />
        </div>
      </div>
    </div>
  );
}
