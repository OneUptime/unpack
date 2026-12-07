import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  AlertOctagon,
  Cpu,
  Database,
  HardDrive,
  MemoryStick,
  Pause,
  Play,
  Stethoscope,
  TrendingUp,
  Zap,
} from 'lucide-react';
import { InteractiveLab } from '../../components/LearningBlocks';

type ScenarioId = 'normal' | 'surge' | 'db_lock' | 'memory_leak' | 'downstream_503';

interface ScenarioSpec {
  id: ScenarioId;
  label: string;
  shortTag: string;
  rate: number; // req/s
  errors: number; // %
  p95Ms: number; // ms
  cpuUtil: number;
  cpuSat: number;
  ramUtil: number;
  ramSat: number;
  diskUtil: number;
  diskSat: number;
  poolUtil: number;
  poolSat: number;
  headline: string;
  signature: string;
  firstAction: string;
  severity: 'healthy' | 'warning' | 'critical';
}

const SCENARIOS: Record<ScenarioId, ScenarioSpec> = {
  normal: {
    id: 'normal',
    label: 'Normal Traffic',
    shortTag: 'Healthy',
    rate: 420,
    errors: 0.15,
    p95Ms: 84,
    cpuUtil: 34,
    cpuSat: 5,
    ramUtil: 48,
    ramSat: 4,
    diskUtil: 22,
    diskSat: 3,
    poolUtil: 30,
    poolSat: 0,
    headline: 'Healthy Steady State — Plenty of Headroom',
    signature:
      'Rate is stable at ~420 req/s, errors < 0.2%, p95 latency stays under 90ms, and all USE saturation queues are near zero.',
    firstAction: 'No action needed. Capture this baseline to calibrate your SLO burn-rate alerts.',
    severity: 'healthy',
  },
  surge: {
    id: 'surge',
    label: 'Traffic Surge (3x)',
    shortTag: 'Saturation',
    rate: 1290,
    errors: 0.6,
    p95Ms: 340,
    cpuUtil: 91,
    cpuSat: 76,
    ramUtil: 66,
    ramSat: 18,
    diskUtil: 54,
    diskSat: 24,
    poolUtil: 84,
    poolSat: 48,
    headline: 'Compute Saturation — Requests Queuing for CPU',
    signature:
      'Rate tripled (3x) and CPU Utilization hit 91% with a deep Run-Queue Saturation (76%). Errors stay low, while p95 Duration rises smoothly due to queuing.',
    firstAction: 'Scale horizontally (add pods via HPA) or shed non-critical background load.',
    severity: 'warning',
  },
  db_lock: {
    id: 'db_lock',
    label: 'Postgres Row Lock',
    shortTag: 'High Latency / Low CPU',
    rate: 240,
    errors: 18.5,
    p95Ms: 3420,
    cpuUtil: 14,
    cpuSat: 2,
    ramUtil: 52,
    ramSat: 6,
    diskUtil: 31,
    diskSat: 44,
    poolUtil: 100,
    poolSat: 96,
    headline: 'Classic Trap: Sky-High Latency with Idle CPU (14%)!',
    signature:
      'p95 Duration exploded to 3.4s and timeouts spiked to 18.5%, yet app CPU DROPPED to 14%! Workers are blocked waiting on Postgres locks — DB Connection Pool Saturation is maxed at 96%.',
    firstAction:
      'Do NOT add more app servers (that makes lock contention worse!). Inspect pg_stat_activity and terminate/fix the blocking transaction.',
    severity: 'critical',
  },
  memory_leak: {
    id: 'memory_leak',
    label: 'Memory Leak',
    shortTag: 'Sawtooth GC + OOM',
    rate: 390,
    errors: 9.2,
    p95Ms: 890,
    cpuUtil: 68,
    cpuSat: 45,
    ramUtil: 96,
    ramSat: 89,
    diskUtil: 41,
    diskSat: 58,
    poolUtil: 55,
    poolSat: 18,
    headline: 'Heap Exhaustion → GC Thrashing → OOMKilled Restarts',
    signature:
      'RAM climbs relentlessly toward 98%, GC/Swap Saturation surges (89%), CPU burns trying to reclaim dead objects, p95 spikes in sawtooth waves, and pods drop requests with 502 OOMKilled.',
    firstAction:
      'Compare heap profiles across two timestamps to spot retained objects (e.g., unbounded in-memory cache) and roll back recent deploys.',
    severity: 'critical',
  },
  downstream_503: {
    id: 'downstream_503',
    label: 'Downstream 503',
    shortTag: 'Fast-Fail Drop',
    rate: 430,
    errors: 42.0,
    p95Ms: 19,
    cpuUtil: 19,
    cpuSat: 1,
    ramUtil: 44,
    ramSat: 2,
    diskUtil: 14,
    diskSat: 1,
    poolUtil: 18,
    poolSat: 0,
    headline: 'Counter-Intuitive Pattern: Errors Surge While Latency DROPS!',
    signature:
      'Errors exploded to 42%, yet p95 Duration plummeted from 84ms down to 19ms! An upstream dependency (Payment Gateway) is immediately rejecting calls with HTTP 503 — fast failures are quicker than successful work.',
    firstAction:
      'Trip the circuit breaker / switch to fallback queue and check the downstream provider trace spans.',
    severity: 'critical',
  },
};

const SCENARIO_LIST: ScenarioId[] = [
  'normal',
  'surge',
  'db_lock',
  'memory_leak',
  'downstream_503',
];

const HISTORY_LEN = 22;

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function Sparkline({
  values,
  maxScale,
  stroke,
  fillId,
}: {
  values: number[];
  maxScale: number;
  stroke: string;
  fillId: string;
}) {
  const width = 220;
  const height = 54;
  const padY = 5;

  const points = values.map((val, idx) => {
    const x = (idx / Math.max(1, values.length - 1)) * width;
    const norm = clamp(val / maxScale, 0, 1);
    const y = height - padY - norm * (height - padY * 2);
    return { x, y };
  });

  const linePath = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');
  const areaPath = `${linePath} L ${width} ${height} L 0 ${height} Z`;
  const last = points[points.length - 1] ?? { x: width, y: height / 2 };

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-14 overflow-visible">
      <defs>
        <linearGradient id={fillId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={stroke} stopOpacity="0.28" />
          <stop offset="100%" stopColor={stroke} stopOpacity="0.02" />
        </linearGradient>
      </defs>
      <path d={areaPath} fill={`url(#${fillId})`} />
      <path
        d={linePath}
        fill="none"
        stroke={stroke}
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx={last.x} cy={last.y} r="3.5" fill={stroke} />
    </svg>
  );
}

export function RedUseSimulatorLab() {
  const [scenario, setScenario] = useState<ScenarioId>('normal');
  const [running, setRunning] = useState(true);
  const [tick, setTick] = useState(0);

  const [history, setHistory] = useState<{
    rate: number[];
    errors: number[];
    p95: number[];
  }>(() => ({
    rate: Array.from({ length: HISTORY_LEN }, (_, i) => 415 + Math.sin(i * 0.6) * 14),
    errors: Array.from({ length: HISTORY_LEN }, () => 0.15),
    p95: Array.from({ length: HISTORY_LEN }, (_, i) => 82 + Math.cos(i * 0.5) * 5),
  }));

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setTick((t) => t + 1);
    }, 650);
    return () => window.clearInterval(id);
  }, [running]);

  useEffect(() => {
    const spec = SCENARIOS[scenario];
    const wave = Math.sin(tick * 0.85);
    const wave2 = Math.cos(tick * 1.15);

    // Sawtooth behavior for memory leak
    const leakPhase = scenario === 'memory_leak' ? (tick % 8) / 7 : 0;
    const leakSpike = scenario === 'memory_leak' && tick % 8 === 7;

    const nextRate = Math.max(
      20,
      spec.rate + wave * (spec.rate * 0.05) + wave2 * 12,
    );
    const nextErrors = clamp(
      leakSpike
        ? 24.5
        : spec.errors + wave2 * Math.max(0.08, spec.errors * 0.08),
      0,
      100,
    );
    const nextP95 = Math.max(
      8,
      scenario === 'memory_leak'
        ? 240 + leakPhase * 920 + wave * 35
        : spec.p95Ms + wave * (spec.p95Ms * 0.06),
    );

    setHistory((prev) => ({
      rate: [...prev.rate.slice(1), nextRate],
      errors: [...prev.errors.slice(1), nextErrors],
      p95: [...prev.p95.slice(1), nextP95],
    }));
  }, [tick, scenario]);

  const spec = SCENARIOS[scenario];
  const latestRate = Math.round(history.rate[history.rate.length - 1] ?? spec.rate);
  const latestErrors = history.errors[history.errors.length - 1] ?? spec.errors;
  const latestP95 = Math.round(history.p95[history.p95.length - 1] ?? spec.p95Ms);

  const leakWave = scenario === 'memory_leak' ? (tick % 8) * 2.2 : 0;
  const liveRam =
    scenario === 'memory_leak' ? clamp(82 + leakWave, 75, 99) : spec.ramUtil;

  const useRows = [
    {
      label: 'CPU',
      icon: Cpu,
      util: clamp(Math.round(spec.cpuUtil + Math.sin(tick) * 2), 1, 100),
      sat: spec.cpuSat,
      satLabel: 'Run Queue',
    },
    {
      label: 'Memory (RAM)',
      icon: MemoryStick,
      util: Math.round(liveRam),
      sat: spec.ramSat,
      satLabel: 'GC / Swap',
    },
    {
      label: 'Disk / I/O',
      icon: HardDrive,
      util: spec.diskUtil,
      sat: spec.diskSat,
      satLabel: 'I/O Wait',
    },
    {
      label: 'DB Conn Pool',
      icon: Database,
      util: spec.poolUtil,
      sat: spec.poolSat,
      satLabel: 'Blocked Threads',
    },
  ];

  const handleReset = () => {
    setScenario('normal');
    setRunning(true);
  };

  return (
    <InteractiveLab
      title="Live RED & USE Production Failure Simulator"
      subtitle="Inject real production failures and watch how RED (Service) and USE (Infrastructure) react with distinct diagnostic fingerprints."
      badge="Lab 03 · Live Simulator"
      onReset={handleReset}
      controls={
        <button
          type="button"
          onClick={() => setRunning((r) => !r)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-zinc-50 dark:hover:bg-slate-700 transition cursor-pointer"
        >
          {running ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
          {running ? 'Pause Stream' : 'Resume'}
        </button>
      }
    >
      {/* Failure Mode Injector Buttons */}
      <div className="mb-5">
        <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2 flex items-center gap-1.5">
          <Zap className="h-3.5 w-3.5 text-violet-600 dark:text-violet-400" />
          Inject Production Scenario:
        </div>
        <div className="flex flex-wrap gap-2">
          {SCENARIO_LIST.map((id) => {
            const item = SCENARIOS[id];
            const active = scenario === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setScenario(id)}
                className={`rounded-xl border px-3 py-2 text-xs font-bold transition cursor-pointer flex items-center gap-2 ${
                  active
                    ? item.severity === 'healthy'
                      ? 'border-emerald-600 bg-emerald-600 text-white shadow-sm'
                      : item.severity === 'warning'
                        ? 'border-amber-500 bg-amber-500 text-slate-950 shadow-sm'
                        : 'border-rose-600 bg-rose-600 text-white shadow-sm'
                    : 'border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-300 hover:border-violet-400 dark:hover:border-violet-500'
                }`}
              >
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Split: RED (Service) vs USE (Resources) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* RED Panel */}
        <div className="lg:col-span-7 space-y-3">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold uppercase tracking-wider text-violet-700 dark:text-violet-400">
              <TrendingUp className="h-3.5 w-3.5" />
              RED · Request-Driven Service
            </span>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              Outside-in (User View)
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {/* Rate */}
            <div className="rounded-xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-3.5">
              <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                <span className="font-semibold">Rate</span>
                <span className="font-mono">req/s</span>
              </div>
              <div className="mt-0.5 font-mono text-xl font-extrabold text-slate-900 dark:text-white">
                {latestRate.toLocaleString()}
              </div>
              <div className="mt-2">
                <Sparkline
                  values={history.rate}
                  maxScale={1500}
                  stroke="#3b82f6"
                  fillId="red-rate-grad"
                />
              </div>
            </div>

            {/* Errors */}
            <div
              className={`rounded-xl border p-3.5 transition ${
                latestErrors > 5
                  ? 'border-rose-400/80 dark:border-rose-800 bg-rose-50/40 dark:bg-rose-950/25'
                  : 'border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-950'
              }`}
            >
              <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                <span className="font-semibold">Errors</span>
                <span className="font-mono">HTTP 5xx</span>
              </div>
              <div
                className={`mt-0.5 font-mono text-xl font-extrabold ${
                  latestErrors > 5
                    ? 'text-rose-600 dark:text-rose-400'
                    : 'text-emerald-600 dark:text-emerald-400'
                }`}
              >
                {latestErrors.toFixed(1)}%
              </div>
              <div className="mt-2">
                <Sparkline
                  values={history.errors}
                  maxScale={50}
                  stroke={latestErrors > 5 ? '#f43f5e' : '#10b981'}
                  fillId="red-err-grad"
                />
              </div>
            </div>

            {/* p95 Duration */}
            <div
              className={`rounded-xl border p-3.5 transition ${
                latestP95 > 400
                  ? 'border-amber-400/90 dark:border-amber-800 bg-amber-50/40 dark:bg-amber-950/25'
                  : 'border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-950'
              }`}
            >
              <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                <span className="font-semibold">Duration</span>
                <span className="font-mono">p95 ms</span>
              </div>
              <div
                className={`mt-0.5 font-mono text-xl font-extrabold ${
                  latestP95 > 1000
                    ? 'text-rose-600 dark:text-rose-400'
                    : latestP95 > 250
                      ? 'text-amber-600 dark:text-amber-400'
                      : 'text-violet-700 dark:text-violet-400'
                }`}
              >
                {latestP95.toLocaleString()}ms
              </div>
              <div className="mt-2">
                <Sparkline
                  values={history.p95}
                  maxScale={3800}
                  stroke={latestP95 > 1000 ? '#f43f5e' : latestP95 > 250 ? '#f59e0b' : '#7c3aed'}
                  fillId="red-p95-grad"
                />
              </div>
            </div>
          </div>
        </div>

        {/* USE Panel */}
        <div className="lg:col-span-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold uppercase tracking-wider text-blue-700 dark:text-blue-400">
              <Activity className="h-3.5 w-3.5" />
              USE · Infrastructure Resources
            </span>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              Inside-out (Hardware)
            </span>
          </div>

          <div className="rounded-xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-3.5 space-y-3">
            {useRows.map((row) => {
              const Icon = row.icon;
              const utilColor =
                row.util >= 85
                  ? 'bg-rose-500'
                  : row.util >= 65
                    ? 'bg-amber-500'
                    : 'bg-blue-500';
              const satColor =
                row.sat >= 65
                  ? 'bg-rose-600'
                  : row.sat >= 30
                    ? 'bg-amber-500'
                    : 'bg-emerald-500';

              return (
                <div key={row.label} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-1.5 font-bold text-slate-800 dark:text-slate-100">
                      <Icon className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
                      {row.label}
                    </span>
                    <div className="flex items-center gap-3 font-mono text-[11px]">
                      <span className="text-slate-600 dark:text-slate-300">
                        Util <strong>{row.util}%</strong>
                      </span>
                      <span
                        className={
                          row.sat >= 40
                            ? 'text-rose-600 dark:text-rose-400 font-bold'
                            : 'text-slate-500 dark:text-slate-400'
                        }
                      >
                        {row.satLabel} {row.sat}%
                      </span>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <div className="h-2 rounded-full bg-zinc-100 dark:bg-slate-800 overflow-hidden">
                      <motion.div
                        animate={{ width: `${row.util}%` }}
                        transition={{ duration: 0.45 }}
                        className={`h-full rounded-full ${utilColor}`}
                      />
                    </div>
                    <div className="h-2 rounded-full bg-zinc-100 dark:bg-slate-800 overflow-hidden">
                      <motion.div
                        animate={{ width: `${Math.max(row.sat, 2)}%` }}
                        transition={{ duration: 0.45 }}
                        className={`h-full rounded-full ${satColor}`}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
            <div className="pt-1 flex items-center justify-between text-[10px] font-mono text-slate-400">
              <span>Left bar: Utilization (How busy?)</span>
              <span>Right bar: Saturation (How backed up?)</span>
            </div>
          </div>
        </div>
      </div>

      {/* Diagnostic Signature Readout */}
      <AnimatePresence mode="wait">
        <motion.div
          key={scenario}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.2 }}
          className={`mt-4 rounded-xl border p-4 ${
            spec.severity === 'healthy'
              ? 'border-emerald-300/80 dark:border-emerald-800/70 bg-emerald-50/70 dark:bg-emerald-950/30'
              : spec.severity === 'warning'
                ? 'border-amber-300/90 dark:border-amber-800/70 bg-amber-50/80 dark:bg-amber-950/30'
                : 'border-rose-300/90 dark:border-rose-800/70 bg-rose-50/80 dark:bg-rose-950/30'
          }`}
        >
          <div className="flex items-start gap-3">
            {spec.severity === 'critical' ? (
              <AlertOctagon className="h-5 w-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
            ) : (
              <Stethoscope
                className={`h-5 w-5 shrink-0 mt-0.5 ${
                  spec.severity === 'healthy'
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-amber-600 dark:text-amber-400'
                }`}
              />
            )}
            <div className="space-y-1.5 text-xs sm:text-sm">
              <div className="font-extrabold text-slate-900 dark:text-white">
                Diagnostic Signature: {spec.headline}
              </div>
              <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                {spec.signature}
              </p>
              <div className="pt-1 font-medium text-slate-900 dark:text-slate-100">
                <span className="font-mono text-[11px] uppercase font-bold mr-1.5 px-1.5 py-0.5 rounded bg-black/5 dark:bg-white/10">
                  First Move
                </span>
                {spec.firstAction}
              </div>
            </div>
          </div>
        </motion.div>
      </AnimatePresence>
    </InteractiveLab>
  );
}
