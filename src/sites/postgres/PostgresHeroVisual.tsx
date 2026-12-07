import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CheckCircle2,
  Cpu,
  Database,
  GitBranch,
  HardDrive,
  Play,
  Sparkles,
  Zap,
} from 'lucide-react';

const STAGES_INDEXED = [
  { id: 'sql', label: 'SQL', detail: 'WHERE id = 742190', icon: Database },
  { id: 'planner', label: 'Planner', detail: 'Cost: 8.44', icon: Cpu },
  { id: 'scan', label: 'B-Tree Index', detail: '3 hops (4 pages)', icon: GitBranch },
  { id: 'result', label: 'Result', detail: '0.4 ms', icon: CheckCircle2 },
] as const;

const STAGES_SEQ = [
  { id: 'sql', label: 'SQL', detail: 'WHERE id = 742190', icon: Database },
  { id: 'planner', label: 'Planner', detail: 'Cost: 18,420', icon: Cpu },
  { id: 'scan', label: 'Seq Scan', detail: '18,400 pages', icon: HardDrive },
  { id: 'result', label: 'Result', detail: '142.0 ms', icon: CheckCircle2 },
] as const;

export function PostgresHeroVisual() {
  const [indexEnabled, setIndexEnabled] = useState(true);
  const [activeStage, setActiveStage] = useState(0);
  const [runCount, setRunCount] = useState(0);

  const stages = indexEnabled ? STAGES_INDEXED : STAGES_SEQ;

  useEffect(() => {
    setActiveStage(0);
    const stepMs = indexEnabled ? 580 : 920;
    const timers: number[] = [];

    timers.push(window.setTimeout(() => setActiveStage(1), stepMs));
    timers.push(window.setTimeout(() => setActiveStage(2), stepMs * 2));
    timers.push(window.setTimeout(() => setActiveStage(3), stepMs * (indexEnabled ? 3 : 3.7)));

    const loopTimer = window.setTimeout(
      () => {
        setRunCount((c) => c + 1);
      },
      indexEnabled ? 3600 : 5200,
    );
    timers.push(loopTimer);

    return () => {
      for (const t of timers) {
        window.clearTimeout(t);
      }
    };
  }, [indexEnabled, runCount]);

  return (
    <div className="relative rounded-2xl border border-zinc-200/90 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 p-4 sm:p-5 shadow-[0_20px_50px_rgba(15,23,42,0.09)] dark:shadow-[0_24px_60px_rgba(0,0,0,0.5)]">
      {/* Top chrome bar + Index toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 pb-3.5 mb-3.5 border-b border-zinc-200/80 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-blue-500 animate-pulse" />
          <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
            Live Query Engine
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIndexEnabled((v) => !v)}
            role="switch"
            aria-checked={indexEnabled}
            className={`group inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-bold transition cursor-pointer ${
              indexEnabled
                ? 'border-blue-500/40 bg-blue-500/12 text-blue-700 dark:text-blue-300'
                : 'border-amber-500/45 bg-amber-500/12 text-amber-700 dark:text-amber-300'
            }`}
          >
            <span className="font-mono text-[11px]">
              Index: {indexEnabled ? 'ON' : 'OFF'}
            </span>
            <span
              className={`relative inline-flex h-4 w-7 items-center rounded-full transition-colors ${
                indexEnabled ? 'bg-blue-600 dark:bg-blue-500' : 'bg-amber-500'
              }`}
            >
              <motion.span
                layout
                transition={{ type: 'spring', stiffness: 500, damping: 32 }}
                className={`inline-block h-3 w-3 rounded-full bg-white shadow-xs ${
                  indexEnabled ? 'translate-x-3.5' : 'translate-x-0.5'
                }`}
              />
            </span>
          </button>

          <button
            type="button"
            onClick={() => setRunCount((c) => c + 1)}
            aria-label="Replay query animation"
            title="Replay query"
            className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-zinc-200 dark:border-slate-700 bg-zinc-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-zinc-100 dark:hover:bg-slate-700 transition cursor-pointer"
          >
            <Play className="h-3 w-3" />
          </button>
        </div>
      </div>

      {/* Live SQL snippet */}
      <div className="rounded-xl border border-slate-800 bg-[#0d1117] px-3.5 py-2.5 font-mono text-[11.5px] leading-relaxed text-slate-200 mb-4">
        <span className="text-sky-400">SELECT</span> id, email, plan{' '}
        <span className="text-sky-400">FROM</span> users{' '}
        <span className="text-sky-400">WHERE</span> id ={' '}
        <span className="text-emerald-400">742190</span>;
        <div className="mt-1 flex items-center justify-between text-[10px] text-slate-400">
          <span>
            {indexEnabled
              ? '✓ Using idx_users_pkey (B-Tree)'
              : '⚠ No index — full table scan (1,000,000 rows)'}
          </span>
          <span className="text-slate-500">8 KB pages</span>
        </div>
      </div>

      {/* Pulsing 4-Stage Pipeline */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-4">
        {stages.map((stage, idx) => {
          const Icon = stage.icon;
          const isCurrent = activeStage === idx;
          const isDone = activeStage > idx;
          const accentTone = indexEnabled
            ? isCurrent
              ? 'border-blue-500 bg-blue-500/12 dark:bg-blue-500/18 shadow-[0_0_0_3px_rgba(59,130,246,0.16)]'
              : isDone
                ? 'border-emerald-500/40 bg-emerald-500/8 dark:bg-emerald-500/10'
                : 'border-zinc-200 dark:border-slate-800 bg-zinc-50/80 dark:bg-slate-950/60'
            : isCurrent
              ? 'border-amber-500 bg-amber-500/12 dark:bg-amber-500/18 shadow-[0_0_0_3px_rgba(245,158,11,0.16)]'
              : isDone
                ? 'border-amber-500/35 bg-amber-500/8 dark:bg-amber-500/10'
                : 'border-zinc-200 dark:border-slate-800 bg-zinc-50/80 dark:bg-slate-950/60';

          return (
            <motion.div
              key={`${stage.id}-${indexEnabled ? 'idx' : 'seq'}`}
              animate={{ scale: isCurrent ? 1.03 : 1 }}
              transition={{ duration: 0.2 }}
              className={`relative rounded-xl border p-2.5 transition-colors ${accentTone}`}
            >
              <div className="flex items-center justify-between mb-1">
                <Icon
                  className={`h-3.5 w-3.5 ${
                    isCurrent
                      ? indexEnabled
                        ? 'text-blue-600 dark:text-blue-400'
                        : 'text-amber-600 dark:text-amber-400'
                      : isDone
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-slate-400 dark:text-slate-500'
                  }`}
                />
                <span className="font-mono text-[9.5px] font-bold text-slate-400 dark:text-slate-500">
                  0{idx + 1}
                </span>
              </div>
              <div className="text-[11.5px] font-bold text-slate-900 dark:text-white leading-tight">
                {stage.label}
              </div>
              <div className="font-mono text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                {stage.detail}
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Mini Visual Access Path Strip */}
      <div className="rounded-xl border border-zinc-200/80 dark:border-slate-800 bg-zinc-50/90 dark:bg-slate-950/80 p-3 mb-4">
        <AnimatePresence mode="wait">
          {indexEnabled ? (
            <motion.div
              key="btree-mini"
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              className="space-y-2"
            >
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-semibold text-blue-700 dark:text-blue-300 flex items-center gap-1.5">
                  <Zap className="h-3.5 w-3.5" />
                  B-Tree Traversal (O(log n))
                </span>
                <span className="font-mono text-[10.5px] text-slate-500 dark:text-slate-400">
                  4 pages · 32 KB read
                </span>
              </div>
              <div className="flex items-center justify-between gap-1.5">
                {['Root', 'Branch', 'Leaf', 'Heap #10602'].map((hop, idx) => {
                  const lit = activeStage >= 2;
                  return (
                    <React.Fragment key={hop}>
                      <motion.div
                        animate={{
                          scale: lit ? [1, 1.06, 1] : 1,
                          opacity: lit ? 1 : 0.55,
                        }}
                        transition={{ delay: idx * 0.14, duration: 0.35 }}
                        className={`flex-1 rounded-lg border px-1.5 py-1.5 text-center font-mono text-[10px] font-bold ${
                          idx === 3
                            ? 'border-emerald-500/40 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300'
                            : 'border-blue-500/35 bg-blue-500/10 text-blue-700 dark:text-blue-300'
                        }`}
                      >
                        {hop}
                      </motion.div>
                      {idx < 3 && (
                        <span className="text-slate-400 dark:text-slate-600 text-[10px] font-bold">
                          →
                        </span>
                      )}
                    </React.Fragment>
                  );
                })}
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="seq-mini"
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              className="space-y-2"
            >
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-semibold text-amber-700 dark:text-amber-300 flex items-center gap-1.5">
                  <HardDrive className="h-3.5 w-3.5" />
                  Sequential Heap Scan (O(n))
                </span>
                <span className="font-mono text-[10.5px] text-slate-500 dark:text-slate-400">
                  18,400 pages · 147 MB read
                </span>
              </div>
              <div className="grid grid-cols-12 gap-1">
                {Array.from({ length: 24 }).map((_, i) => {
                  const scanned = activeStage >= 2;
                  return (
                    <motion.div
                      key={i}
                      animate={{
                        backgroundColor: scanned
                          ? i === 17
                            ? '#10b981'
                            : '#f59e0b'
                          : 'rgba(148,163,184,0.22)',
                      }}
                      transition={{ delay: scanned ? i * 0.045 : 0, duration: 0.15 }}
                      className="h-2.5 rounded-[3px]"
                    />
                  );
                })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Latency Comparison Readout */}
      <div className="flex items-center justify-between gap-3 rounded-xl border border-zinc-200/80 dark:border-slate-800 bg-zinc-50 dark:bg-slate-950 px-3.5 py-2.5">
        <div>
          <div className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Execution Latency
          </div>
          <div className="flex items-baseline gap-2 mt-0.5">
            <motion.span
              key={indexEnabled ? 'fast' : 'slow'}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className={`font-mono text-2xl font-extrabold tracking-tight ${
                indexEnabled
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-rose-600 dark:text-rose-400'
              }`}
            >
              {indexEnabled ? '0.4 ms' : '142 ms'}
            </motion.span>
            <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
              {indexEnabled ? '355× faster' : '355× slower'}
            </span>
          </div>
        </div>
        <div className="text-right">
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ${
              indexEnabled
                ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                : 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
            }`}
          >
            <Sparkles className="h-3 w-3" />
            {indexEnabled ? 'Index Scan' : 'Full Seq Scan'}
          </span>
          <div className="mt-1 text-[10px] text-slate-400 dark:text-slate-500">
            Toggle Index above to compare
          </div>
        </div>
      </div>
    </div>
  );
}
