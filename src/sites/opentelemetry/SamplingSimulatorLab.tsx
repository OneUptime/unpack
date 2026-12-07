import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertOctagon,
  CheckCircle2,
  Coins,
  Filter,
  Pause,
  Play,
  SlidersHorizontal,
  Timer,
  XCircle,
  Zap,
} from 'lucide-react';
import { InteractiveLab } from '../../components/LearningBlocks';

type StrategyId = 'none' | 'head' | 'tail';
type TraceKind = 'healthy' | 'slow' | 'error';

interface StreamPacket {
  id: number;
  kind: TraceKind;
  kept: boolean;
  label: string;
}

const SPANS_PER_TRACE = 6;
const KB_PER_SPAN = 1.2;
const SECONDS_PER_MONTH = 2_592_000; // 30 days
const COST_PER_GB_USD = 0.5;

function formatCompactGb(gb: number): string {
  if (gb >= 1000) return `${(gb / 1000).toFixed(1)} TB`;
  return `${gb.toFixed(0)} GB`;
}

export function SamplingSimulatorLab() {
  const [trafficRps, setTrafficRps] = useState(1500);
  const [errorRate, setErrorRate] = useState(2);
  const [slowRate, setSlowRate] = useState(4);
  const [keepRate, setKeepRate] = useState(5);
  const [activeStrategy, setActiveStrategy] = useState<StrategyId>('tail');
  const [isStreaming, setIsStreaming] = useState(true);

  const [packets, setPackets] = useState<StreamPacket[]>([]);
  const [streamStats, setStreamStats] = useState({
    totalSeen: 0,
    errorsSeen: 0,
    errorsKept: 0,
    slowSeen: 0,
    slowKept: 0,
    dropped: 0,
    kept: 0,
  });

  const nextIdRef = useRef(1);
  const burstRemainingRef = useRef(0);

  // Deterministic pseudo-random helper using counter for reproducible smooth flow
  const decidePacket = (
    id: number,
    strategy: StrategyId,
    errPct: number,
    slwPct: number,
    kpPct: number,
    forceError: boolean,
  ): StreamPacket => {
    const r1 = ((id * 9301 + 49297) % 233280) / 233280;
    const r2 = ((id * 4519 + 19381) % 233280) / 233280;

    let kind: TraceKind = 'healthy';
    if (forceError || r1 * 100 < errPct) {
      kind = 'error';
    } else if (r1 * 100 < errPct + slwPct) {
      kind = 'slow';
    }

    let kept = true;
    if (strategy === 'head') {
      kept = r2 * 100 < kpPct;
    } else if (strategy === 'tail') {
      if (kind === 'error' || kind === 'slow') {
        kept = true;
      } else {
        kept = r2 * 100 < kpPct;
      }
    }

    const label =
      kind === 'error' ? '500 ERR' : kind === 'slow' ? '840ms' : '42ms OK';

    return { id, kind, kept, label };
  };

  // Reset live visual counters when switching strategy so user sees clean live stats
  const handleStrategyChange = (next: StrategyId) => {
    setActiveStrategy(next);
    setPackets([]);
    setStreamStats({
      totalSeen: 0,
      errorsSeen: 0,
      errorsKept: 0,
      slowSeen: 0,
      slowKept: 0,
      dropped: 0,
      kept: 0,
    });
  };

  useEffect(() => {
    if (!isStreaming) return;
    const interval = window.setInterval(() => {
      const id = nextIdRef.current++;
      const forceError = burstRemainingRef.current > 0;
      if (forceError) {
        burstRemainingRef.current -= 1;
      }

      const pkt = decidePacket(
        id,
        activeStrategy,
        errorRate,
        slowRate,
        keepRate,
        forceError,
      );

      setPackets((prev) => [pkt, ...prev].slice(0, 14));
      setStreamStats((prev) => ({
        totalSeen: prev.totalSeen + 1,
        errorsSeen: prev.errorsSeen + (pkt.kind === 'error' ? 1 : 0),
        errorsKept: prev.errorsKept + (pkt.kind === 'error' && pkt.kept ? 1 : 0),
        slowSeen: prev.slowSeen + (pkt.kind === 'slow' ? 1 : 0),
        slowKept: prev.slowKept + (pkt.kind === 'slow' && pkt.kept ? 1 : 0),
        dropped: prev.dropped + (pkt.kept ? 0 : 1),
        kept: prev.kept + (pkt.kept ? 1 : 0),
      }));
    }, 360);

    return () => window.clearInterval(interval);
  }, [isStreaming, activeStrategy, errorRate, slowRate, keepRate]);

  const handleInjectBurst = () => {
    burstRemainingRef.current += 6;
    if (!isStreaming) setIsStreaming(true);
  };

  const handleReset = () => {
    setTrafficRps(1500);
    setErrorRate(2);
    setSlowRate(4);
    setKeepRate(5);
    setActiveStrategy('tail');
    setIsStreaming(true);
    setPackets([]);
    setStreamStats({
      totalSeen: 0,
      errorsSeen: 0,
      errorsKept: 0,
      slowSeen: 0,
      slowKept: 0,
      dropped: 0,
      kept: 0,
    });
  };

  // Exact analytical comparison across all 3 strategies
  const metrics = useMemo(() => {
    const clampedErr = Math.min(100, errorRate);
    const clampedSlow = Math.min(100 - clampedErr, slowRate);
    const healthyPct = Math.max(0, 100 - clampedErr - clampedSlow);

    const monthlyTracesTotal = trafficRps * SECONDS_PER_MONTH;
    const rawMonthlyGb =
      (monthlyTracesTotal * SPANS_PER_TRACE * KB_PER_SPAN) / (1024 * 1024);

    const noneKeptPct = 100;
    const headKeptPct = keepRate;
    const tailKeptPct = Math.min(
      100,
      clampedErr + clampedSlow + (healthyPct * keepRate) / 100,
    );

    const buildRow = (
      id: StrategyId,
      name: string,
      subtitle: string,
      keptPct: number,
      errorsCapturedPct: number,
      slowCapturedPct: number,
    ) => {
      const storedGb = (rawMonthlyGb * keptPct) / 100;
      const savedPct = Math.max(0, 100 - keptPct);
      const estCostUsd = storedGb * COST_PER_GB_USD;
      return {
        id,
        name,
        subtitle,
        keptPct,
        errorsCapturedPct,
        slowCapturedPct,
        savedPct,
        storedGb,
        estCostUsd,
      };
    };

    return {
      rawMonthlyGb,
      rows: [
        buildRow(
          'none',
          'No Sampling (100%)',
          'Store every single trace blindly',
          noneKeptPct,
          100,
          100,
        ),
        buildRow(
          'head',
          `Head Sampling (${keepRate}% random)`,
          'Decide randomly at the first hop',
          headKeptPct,
          keepRate,
          keepRate,
        ),
        buildRow(
          'tail',
          `Tail Sampling (Smart)`,
          `100% errors + 100% >500ms + ${keepRate}% healthy`,
          tailKeptPct,
          100,
          100,
        ),
      ],
    };
  }, [trafficRps, errorRate, slowRate, keepRate]);

  const activeRow =
    metrics.rows.find((r) => r.id === activeStrategy) ?? metrics.rows[2];

  const keptPackets = packets.filter((p) => p.kept);
  const droppedPackets = packets.filter((p) => !p.kept);

  return (
    <InteractiveLab
      title="Head vs Tail Sampling Cost & Error-Capture Simulator"
      subtitle="Tune real traffic rates and watch incoming healthy, slow, and failing traces pass through the sampler gate."
      badge="Lab 05"
      onReset={handleReset}
      controls={
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleInjectBurst}
            className="inline-flex items-center gap-1 rounded-lg border border-rose-500/40 bg-rose-500/12 px-2.5 py-1.5 text-xs font-bold text-rose-700 dark:text-rose-300 hover:bg-rose-500/20 transition cursor-pointer"
          >
            <Zap className="h-3.5 w-3.5" />
            Error Spike
          </button>
          <button
            type="button"
            onClick={() => setIsStreaming((v) => !v)}
            className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-zinc-100 dark:hover:bg-slate-700 transition cursor-pointer"
          >
            {isStreaming ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {isStreaming ? 'Pause' : 'Stream'}
          </button>
        </div>
      }
    >
      {/* Controls Grid: 4 Sliders */}
      <div className="mb-5 rounded-xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-950/80 p-4">
        <div className="flex items-center gap-2 mb-3">
          <SlidersHorizontal className="h-4 w-4 text-violet-500" />
          <span className="text-xs font-bold text-slate-900 dark:text-white">
            Production Traffic Profile
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <div className="flex justify-between text-xs mb-1.5">
              <span className="text-slate-600 dark:text-slate-400 font-medium">Traffic</span>
              <span className="font-mono font-bold text-slate-900 dark:text-white">
                {trafficRps.toLocaleString()} req/s
              </span>
            </div>
            <input
              type="range"
              min={100}
              max={10000}
              step={100}
              value={trafficRps}
              onChange={(e) => setTrafficRps(Number(e.target.value))}
              className="w-full unpack-slider"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1.5">
              <span className="text-slate-600 dark:text-slate-400 font-medium">Error Rate</span>
              <span className="font-mono font-bold text-rose-600 dark:text-rose-400">
                {errorRate.toFixed(1)}%
              </span>
            </div>
            <input
              type="range"
              min={0.5}
              max={15}
              step={0.5}
              value={errorRate}
              onChange={(e) => setErrorRate(Number(e.target.value))}
              className="w-full unpack-slider"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1.5">
              <span className="text-slate-600 dark:text-slate-400 font-medium">Slow (&gt;500ms)</span>
              <span className="font-mono font-bold text-amber-600 dark:text-amber-400">
                {slowRate.toFixed(1)}%
              </span>
            </div>
            <input
              type="range"
              min={1}
              max={20}
              step={0.5}
              value={slowRate}
              onChange={(e) => setSlowRate(Number(e.target.value))}
              className="w-full unpack-slider"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1.5">
              <span className="text-slate-600 dark:text-slate-400 font-medium">Keep Rate</span>
              <span className="font-mono font-bold text-violet-600 dark:text-violet-400">
                {keepRate}%
              </span>
            </div>
            <input
              type="range"
              min={1}
              max={50}
              step={1}
              value={keepRate}
              onChange={(e) => setKeepRate(Number(e.target.value))}
              className="w-full unpack-slider"
            />
          </div>
        </div>
      </div>

      {/* Strategy Selector Tabs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 mb-5">
        {metrics.rows.map((row) => {
          const active = row.id === activeStrategy;
          return (
            <button
              key={row.id}
              type="button"
              onClick={() => handleStrategyChange(row.id)}
              className={`rounded-xl border p-3 text-left transition cursor-pointer ${
                active
                  ? 'border-violet-500 bg-violet-50/80 dark:bg-violet-950/35 ring-2 ring-violet-500/20'
                  : 'border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900/75 hover:border-zinc-300 dark:hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="text-xs font-bold text-slate-900 dark:text-white">
                  {row.name}
                </span>
                {row.id === 'tail' && (
                  <span className="rounded-full bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[9px] font-bold text-emerald-700 dark:text-emerald-400">
                    RECOMMENDED
                  </span>
                )}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                {row.subtitle}
              </div>
            </button>
          );
        })}
      </div>

      {/* Live Animated Trace Gate Visualization */}
      <div className="mb-5 rounded-xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-950/85 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-violet-500" />
            <span className="text-xs font-bold text-slate-900 dark:text-white">
              Live Trace Stream → {activeRow.name}
            </span>
          </div>
          <div className="flex items-center gap-3 text-[10.5px] font-mono text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              Healthy
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-amber-500" />
              &gt;500ms
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-rose-500" />
              5xx Error
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-stretch">
          {/* Incoming Stream */}
          <div className="md:col-span-4 rounded-xl border border-zinc-200/90 dark:border-slate-800 bg-zinc-50/80 dark:bg-slate-900/70 p-3">
            <div className="flex items-center justify-between mb-2">
              <span className="font-mono text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400">
                Incoming Traces
              </span>
              <span className="font-mono text-[10px] text-slate-400">
                seen: {streamStats.totalSeen}
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5 min-h-[76px] content-start">
              <AnimatePresence initial={false}>
                {packets.slice(0, 10).map((pkt) => (
                  <motion.span
                    key={pkt.id}
                    initial={{ opacity: 0, scale: 0.75, x: -12 }}
                    animate={{ opacity: 1, scale: 1, x: 0 }}
                    exit={{ opacity: 0, scale: 0.7 }}
                    transition={{ duration: 0.22 }}
                    className={`rounded-md px-2 py-0.5 font-mono text-[10px] font-bold ${
                      pkt.kind === 'error'
                        ? 'bg-rose-500 text-white'
                        : pkt.kind === 'slow'
                          ? 'bg-amber-500 text-slate-950'
                          : 'bg-emerald-500/18 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30'
                    }`}
                  >
                    {pkt.label}
                  </motion.span>
                ))}
              </AnimatePresence>
            </div>
          </div>

          {/* Sampler Gate Decision Output: Stored vs Dropped */}
          <div className="md:col-span-4 rounded-xl border border-emerald-300/80 dark:border-emerald-800/60 bg-emerald-50/50 dark:bg-emerald-950/20 p-3">
            <div className="flex items-center justify-between mb-2">
              <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold uppercase text-emerald-700 dark:text-emerald-400">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Stored in Backend
              </span>
              <span className="font-mono text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                {streamStats.kept}
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5 min-h-[76px] content-start">
              <AnimatePresence initial={false}>
                {keptPackets.slice(0, 10).map((pkt) => (
                  <motion.span
                    key={`k-${pkt.id}`}
                    initial={{ opacity: 0, scale: 0.75 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className={`rounded-md px-2 py-0.5 font-mono text-[10px] font-bold ${
                      pkt.kind === 'error'
                        ? 'bg-rose-500 text-white ring-2 ring-rose-500/30'
                        : pkt.kind === 'slow'
                          ? 'bg-amber-500 text-slate-950'
                          : 'bg-emerald-600 text-white'
                    }`}
                  >
                    {pkt.label}
                  </motion.span>
                ))}
              </AnimatePresence>
            </div>
          </div>

          <div className="md:col-span-4 rounded-xl border border-zinc-200/90 dark:border-slate-800 bg-zinc-50/80 dark:bg-slate-900/50 p-3">
            <div className="flex items-center justify-between mb-2">
              <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400">
                <XCircle className="h-3.5 w-3.5" />
                Dropped (Cost Saved)
              </span>
              <span className="font-mono text-[10px] font-bold text-slate-500 dark:text-slate-400">
                {streamStats.dropped}
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5 min-h-[76px] content-start">
              <AnimatePresence initial={false}>
                {droppedPackets.slice(0, 10).map((pkt) => (
                  <motion.span
                    key={`d-${pkt.id}`}
                    initial={{ opacity: 0, scale: 0.75 }}
                    animate={{ opacity: pkt.kind === 'error' ? 1 : 0.65, scale: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className={`rounded-md px-2 py-0.5 font-mono text-[10px] font-bold line-through ${
                      pkt.kind === 'error'
                        ? 'bg-rose-500/20 text-rose-700 dark:text-rose-300 border border-rose-500/60'
                        : pkt.kind === 'slow'
                          ? 'bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-500/50'
                          : 'bg-zinc-200 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {pkt.label}
                  </motion.span>
                ))}
              </AnimatePresence>
            </div>
          </div>
        </div>

        {activeStrategy === 'head' && (
          <div className="mt-3 rounded-lg border border-rose-300/80 dark:border-rose-500/35 bg-rose-50/80 dark:bg-rose-950/30 px-3 py-2 text-xs text-rose-800 dark:text-rose-200">
            <strong>Notice the Head Sampling blind spot:</strong> Click <strong>Error Spike</strong> above — watch crossed-out <code className="font-mono font-bold">500 ERR</code> traces land in <strong>Dropped</strong> because Head Sampling rolled the dice <em>before</em> the error happened!
          </div>
        )}
      </div>

      {/* Live Gauges for Active Strategy */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-5">
        <div className="rounded-xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-950/80 p-3.5">
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="inline-flex items-center gap-1.5 font-semibold text-slate-600 dark:text-slate-300">
              <AlertOctagon className="h-3.5 w-3.5 text-rose-500" />
              Errors Captured
            </span>
            <span
              className={`font-mono text-sm font-extrabold ${
                activeRow.errorsCapturedPct === 100
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-rose-600 dark:text-rose-400'
              }`}
            >
              {activeRow.errorsCapturedPct}%
            </span>
          </div>
          <div className="h-2.5 w-full rounded-full bg-zinc-100 dark:bg-slate-800 overflow-hidden">
            <motion.div
              animate={{ width: `${activeRow.errorsCapturedPct}%` }}
              transition={{ type: 'spring', stiffness: 220, damping: 26 }}
              className={`h-full rounded-full ${
                activeRow.errorsCapturedPct === 100 ? 'bg-emerald-500' : 'bg-rose-500'
              }`}
            />
          </div>
        </div>

        <div className="rounded-xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-950/80 p-3.5">
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="inline-flex items-center gap-1.5 font-semibold text-slate-600 dark:text-slate-300">
              <Timer className="h-3.5 w-3.5 text-amber-500" />
              Slow Traces Captured
            </span>
            <span
              className={`font-mono text-sm font-extrabold ${
                activeRow.slowCapturedPct === 100
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-amber-600 dark:text-amber-400'
              }`}
            >
              {activeRow.slowCapturedPct}%
            </span>
          </div>
          <div className="h-2.5 w-full rounded-full bg-zinc-100 dark:bg-slate-800 overflow-hidden">
            <motion.div
              animate={{ width: `${activeRow.slowCapturedPct}%` }}
              transition={{ type: 'spring', stiffness: 220, damping: 26 }}
              className={`h-full rounded-full ${
                activeRow.slowCapturedPct === 100 ? 'bg-emerald-500' : 'bg-amber-500'
              }`}
            />
          </div>
        </div>

        <div className="rounded-xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-950/80 p-3.5">
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="inline-flex items-center gap-1.5 font-semibold text-slate-600 dark:text-slate-300">
              <Coins className="h-3.5 w-3.5 text-violet-500" />
              Monthly Storage Saved
            </span>
            <span className="font-mono text-sm font-extrabold text-violet-600 dark:text-violet-400">
              {activeRow.savedPct.toFixed(1)}%
            </span>
          </div>
          <div className="h-2.5 w-full rounded-full bg-zinc-100 dark:bg-slate-800 overflow-hidden">
            <motion.div
              animate={{ width: `${activeRow.savedPct}%` }}
              transition={{ type: 'spring', stiffness: 220, damping: 26 }}
              className="h-full rounded-full bg-gradient-to-r from-violet-600 to-fuchsia-500"
            />
          </div>
        </div>
      </div>

      {/* All-3 Comparison Table */}
      <div className="overflow-x-auto rounded-xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-950/80">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-zinc-200 dark:border-slate-800 bg-zinc-50 dark:bg-slate-900/90 font-mono text-[10.5px] uppercase text-slate-500 dark:text-slate-400">
              <th className="py-2.5 px-3.5">Strategy</th>
              <th className="py-2.5 px-3">Errors Kept</th>
              <th className="py-2.5 px-3">Slow Kept</th>
              <th className="py-2.5 px-3">Monthly Data</th>
              <th className="py-2.5 px-3">Storage Saved</th>
              <th className="py-2.5 px-3.5 text-right">Est. Monthly Cost</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100 dark:divide-slate-800/80">
            {metrics.rows.map((row) => {
              const selected = row.id === activeStrategy;
              return (
                <tr
                  key={row.id}
                  onClick={() => handleStrategyChange(row.id)}
                  className={`cursor-pointer transition ${
                    selected
                      ? 'bg-violet-50/70 dark:bg-violet-950/30'
                      : 'hover:bg-zinc-50 dark:hover:bg-slate-900/60'
                  }`}
                >
                  <td className="py-2.5 px-3.5 font-bold text-slate-900 dark:text-white">
                    {row.name}
                  </td>
                  <td
                    className={`py-2.5 px-3 font-mono font-bold ${
                      row.errorsCapturedPct === 100
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {row.errorsCapturedPct}%
                  </td>
                  <td
                    className={`py-2.5 px-3 font-mono font-bold ${
                      row.slowCapturedPct === 100
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-amber-600 dark:text-amber-400'
                    }`}
                  >
                    {row.slowCapturedPct}%
                  </td>
                  <td className="py-2.5 px-3 font-mono text-slate-700 dark:text-slate-300">
                    {formatCompactGb(row.storedGb)}
                  </td>
                  <td className="py-2.5 px-3 font-mono font-bold text-violet-600 dark:text-violet-400">
                    {row.savedPct.toFixed(1)}%
                  </td>
                  <td className="py-2.5 px-3.5 text-right font-mono font-bold text-slate-900 dark:text-white">
                    ${Math.round(row.estCostUsd).toLocaleString()}/mo
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="mt-2.5 text-[11px] text-slate-500 dark:text-slate-400">
        Model assumes {SPANS_PER_TRACE} spans/trace × {KB_PER_SPAN} KB/span at an illustrative ${COST_PER_GB_USD.toFixed(2)}/GB monthly ingest &amp; retention benchmark. Click any row to switch the live gate stream above.
      </p>
    </InteractiveLab>
  );
}
