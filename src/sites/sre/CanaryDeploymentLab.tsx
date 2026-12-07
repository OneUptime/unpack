import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  Bug,
  CheckCircle2,
  GitBranch,
  Play,
  RotateCcw,
  Server,
  ShieldAlert,
  ShieldCheck,
  Square,
  Users,
} from 'lucide-react';
import { InteractiveLab } from '../../components/LearningBlocks';

type Strategy = 'big-bang' | 'blue-green' | 'canary';
type ReleaseStatus =
  | 'idle'
  | 'running'
  | 'rolling-back'
  | 'rolled-back'
  | 'completed'
  | 'degraded';

interface TrafficDot {
  id: number;
  target: 'v1' | 'v2';
  isError: boolean;
  laneOffset: number;
}

const STRATEGIES: {
  id: Strategy;
  name: string;
  tagline: string;
  blastRadius: string;
}[] = [
  {
    id: 'big-bang',
    name: 'Big Bang',
    tagline: 'Replace all servers at once (100% cutover)',
    blastRadius: '100% Blast Radius',
  },
  {
    id: 'blue-green',
    name: 'Blue-Green',
    tagline: 'Instant LB flip to Green v2; warm Blue v1 for fast revert',
    blastRadius: '100% Brief · Fast Revert',
  },
  {
    id: 'canary',
    name: 'Canary (5% → 25% → 100%)',
    tagline: 'Progressive traffic shift with automated SLO rollback gate',
    blastRadius: '≤ 5% Blast Radius',
  },
];

export function CanaryDeploymentLab() {
  const [strategy, setStrategy] = useState<Strategy>('canary');
  const [injectBug, setInjectBug] = useState<boolean>(true);
  const [status, setStatus] = useState<ReleaseStatus>('idle');
  const [v2Pct, setV2Pct] = useState<number>(0);
  const [stageLabel, setStageLabel] = useState<string>('Ready — 100% traffic on stable v1');
  const [totalRequests, setTotalRequests] = useState<number>(0);
  const [v2Requests, setV2Requests] = useState<number>(0);
  const [v2Errors, setV2Errors] = useState<number>(0);
  const [protectedUsersPct, setProtectedUsersPct] = useState<number>(100);
  const [dots, setDots] = useState<TrafficDot[]>([]);

  const tickRef = useRef<number>(0);
  const dotIdRef = useRef<number>(1);
  const intervalRef = useRef<number | null>(null);

  const stopTimer = () => {
    if (intervalRef.current !== null) {
      window.clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  };

  useEffect(() => {
    return () => stopTimer();
  }, []);

  const resetSim = () => {
    stopTimer();
    tickRef.current = 0;
    setStatus('idle');
    setV2Pct(0);
    setStageLabel('Ready — 100% traffic on stable v1');
    setTotalRequests(0);
    setV2Requests(0);
    setV2Errors(0);
    setProtectedUsersPct(100);
    setDots([]);
  };

  const handleStrategyChange = (next: Strategy) => {
    resetSim();
    setStrategy(next);
  };

  const startRelease = () => {
    resetSim();
    setStatus('running');

    // Run simulation loop every 220ms
    const BATCH_SIZE = 20; // simulated requests per tick

    intervalRef.current = window.setInterval(() => {
      tickRef.current += 1;
      const t = tickRef.current;

      // Determine active v2 traffic split & phase for this tick
      let curV2Pct = 0;
      let nextStatus: ReleaseStatus = 'running';
      let nextStage = '';

      if (strategy === 'canary') {
        if (t <= 14) {
          curV2Pct = 5;
          nextStage = 'Stage 1: Canary 5% traffic → Monitoring SLO error gate (< 1.0%)';
        } else if (injectBug) {
          if (t <= 18) {
            curV2Pct = 0;
            nextStatus = 'rolling-back';
            nextStage =
              '🚨 Canary Guardrail Tripped! v2 error rate ~8.0% > 1.0% → Auto-rolling back to v1!';
          } else {
            curV2Pct = 0;
            nextStatus = 'rolled-back';
            nextStage =
              '✅ Auto-Rolled Back Safely! Canary halted at 5% — 95% of users never saw a single error.';
          }
        } else if (t <= 26) {
          curV2Pct = 25;
          nextStage = 'Stage 2: Canary 25% traffic → Error rate 0.0% (Healthy!)';
        } else if (t <= 36) {
          curV2Pct = 100;
          nextStage = 'Stage 3: Promoting 100% traffic to v2 → Verifying SLO...';
        } else {
          curV2Pct = 100;
          nextStatus = 'completed';
          nextStage = '✅ Release v2 Complete! Zero errors across all progressive stages.';
        }
      } else if (strategy === 'blue-green') {
        if (t <= 6) {
          curV2Pct = 0;
          nextStage = 'Spinning up parallel Green (v2) fleet & running health check...';
        } else if (t <= 20) {
          curV2Pct = 100;
          nextStage = injectBug
            ? 'Flipped LB 100% → Green (v2)! Hidden 8% bug immediately impacting ALL users...'
            : 'Flipped LB 100% → Green (v2)! Observing clean responses...';
        } else if (injectBug) {
          if (t <= 24) {
            curV2Pct = 0;
            nextStatus = 'rolling-back';
            nextStage = '⚡ Instant Blue-Green Revert! Switching LB back to warm Blue (v1)...';
          } else {
            curV2Pct = 0;
            nextStatus = 'rolled-back';
            nextStage =
              'Reverted to Blue (v1). Fast recovery, but 100% of users felt the outage window.';
          }
        } else if (t <= 30) {
          curV2Pct = 100;
          nextStage = 'Green (v2) stable at 100%. Draining old Blue (v1) fleet...';
        } else {
          curV2Pct = 100;
          nextStatus = 'completed';
          nextStage = '✅ Blue-Green Cutover Complete! Green (v2) serving 100% traffic.';
        }
      } else {
        // Big Bang
        if (t <= 36) {
          curV2Pct = 100;
          nextStage = injectBug
            ? '🔥 Big Bang 100% on v2! No warm v1 fleet — errors climbing while team manually reverts...'
            : 'Big Bang 100% on v2 — All servers replaced in-place.';
        } else {
          curV2Pct = 100;
          nextStatus = injectBug ? 'degraded' : 'completed';
          nextStage = injectBug
            ? '⛔ Major Incident! Full user base hit by 8% checkout errors until manual redeploy finishes.'
            : '✅ Big Bang Complete (you got lucky — no hidden bug this time!).';
        }
      }

      setV2Pct(curV2Pct);
      setStageLabel(nextStage);
      setStatus(nextStatus);
      setProtectedUsersPct((prev) => Math.min(prev, 100 - curV2Pct));

      // Compute requests & deterministic-looking error counts
      const v2Batch = Math.max(curV2Pct > 0 ? 1 : 0, Math.round((BATCH_SIZE * curV2Pct) / 100));
      let errBatch = 0;
      if (injectBug && v2Batch > 0) {
        // ~8% error rate on v2
        if (curV2Pct === 5) {
          // 1 v2 req per tick -> fire an error roughly every 12 ticks, guarantee >= 1 early error for clear demo
          errBatch = t === 4 || t === 11 ? 1 : 0;
        } else {
          // 20 v2 reqs per tick -> ~8% = 1.6 errors per tick (alternates 1 and 2)
          errBatch = t % 5 === 0 ? 2 : t % 2 === 0 ? 2 : 1;
        }
      }

      setTotalRequests((prev) => prev + BATCH_SIZE);
      setV2Requests((prev) => prev + v2Batch);
      setV2Errors((prev) => prev + errBatch);

      // Spawn 2 visual traffic particles per tick
      const spawned: TrafficDot[] = [0, 1].map((idx) => {
        const goesV2 =
          curV2Pct === 100
            ? true
            : curV2Pct === 0
              ? false
              : curV2Pct === 5
                ? idx === 0 && t % 3 === 0
                : idx === 0 && t % 2 === 0;
        const dotErr = goesV2 && injectBug && (errBatch > 0 || (curV2Pct >= 25 && idx === 0 && t % 3 === 0));
        return {
          id: dotIdRef.current++,
          target: goesV2 ? 'v2' : 'v1',
          isError: dotErr,
          laneOffset: (dotIdRef.current % 3) * 8 - 8,
        };
      });

      setDots((prev) => [...prev.slice(-14), ...spawned]);

      if (nextStatus === 'rolled-back' || nextStatus === 'completed' || nextStatus === 'degraded') {
        stopTimer();
      }
    }, 220);
  };

  const observedV2ErrorRate = v2Requests > 0 ? (v2Errors / v2Requests) * 100 : 0;
  const v1Pct = 100 - v2Pct;
  const isRunning = status === 'running' || status === 'rolling-back';

  return (
    <InteractiveLab
      title="Live Deployment Strategy & Canary Rollback Simulator"
      subtitle="Compare Big Bang, Blue-Green, and Canary rollouts with an optional hidden 8% checkout bug in v2 — watch live traffic particles and blast radius."
      badge="Lab 5 · Safe Releases"
      onReset={resetSim}
    >
      {/* Strategy Picker + Bug Toggle + Run CTA */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
        {STRATEGIES.map((st) => {
          const active = strategy === st.id;
          return (
            <button
              key={st.id}
              type="button"
              onClick={() => handleStrategyChange(st.id)}
              className={`rounded-xl border p-3 text-left transition cursor-pointer ${
                active
                  ? 'border-rose-500 bg-rose-500/10 ring-2 ring-rose-500/15'
                  : 'border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 hover:border-rose-400'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-slate-900 dark:text-white">
                  {st.name}
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 font-mono text-[9.5px] font-bold ${
                    st.id === 'canary'
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                      : st.id === 'blue-green'
                        ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                        : 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                  }`}
                >
                  {st.blastRadius}
                </span>
              </div>
              <p className="mt-1 text-[11.5px] text-slate-500 dark:text-slate-400 leading-snug">
                {st.tagline}
              </p>
            </button>
          );
        })}
      </div>

      {/* Action Bar */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-200/90 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-3">
        <button
          type="button"
          onClick={() => {
            resetSim();
            setInjectBug((b) => !b);
          }}
          className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-bold transition cursor-pointer ${
            injectBug
              ? 'border-rose-500/60 bg-rose-500/12 text-rose-700 dark:text-rose-300'
              : 'border-zinc-200 dark:border-slate-700 bg-zinc-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
          }`}
        >
          <Bug className="h-4 w-4" />
          <span>Inject Hidden 8% Checkout Bug in v2:</span>
          <span
            className={`rounded-md px-1.5 py-0.5 font-mono text-[10px] font-extrabold ${
              injectBug ? 'bg-rose-600 text-white' : 'bg-zinc-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
            }`}
          >
            {injectBug ? 'ON' : 'OFF'}
          </span>
        </button>

        <div className="flex items-center gap-2">
          {isRunning ? (
            <button
              type="button"
              onClick={stopTimer}
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-300 dark:border-slate-700 bg-zinc-100 dark:bg-slate-800 px-4 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              <Square className="h-3.5 w-3.5" />
              Stop
            </button>
          ) : (
            <button
              type="button"
              onClick={startRelease}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-rose-600 to-orange-500 px-4 py-2 text-xs font-extrabold text-white shadow-sm hover:opacity-95 active:scale-[0.98] transition cursor-pointer"
            >
              {status === 'idle' ? <Play className="h-3.5 w-3.5" /> : <RotateCcw className="h-3.5 w-3.5" />}
              {status === 'idle' ? 'Start Release' : 'Re-Run Release'}
            </button>
          )}
        </div>
      </div>

      {/* Live Status Banner */}
      <div
        className={`mt-3 rounded-xl border px-3.5 py-2.5 text-xs font-bold flex items-center gap-2 ${
          status === 'rolled-back'
            ? 'border-emerald-500/50 bg-emerald-500/12 text-emerald-800 dark:text-emerald-200'
            : status === 'rolling-back' || status === 'degraded'
              ? 'border-rose-500/60 bg-rose-500/12 text-rose-800 dark:text-rose-200'
              : status === 'completed'
                ? 'border-emerald-500/50 bg-emerald-500/12 text-emerald-800 dark:text-emerald-200'
                : 'border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 text-slate-700 dark:text-slate-200'
        }`}
      >
        {status === 'rolling-back' || status === 'degraded' ? (
          <AlertTriangle className="h-4 w-4 shrink-0 text-rose-500 animate-pulse" />
        ) : status === 'rolled-back' || status === 'completed' ? (
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
        ) : (
          <GitBranch className="h-4 w-4 shrink-0 text-rose-500" />
        )}
        <span>{stageLabel}</span>
      </div>

      {/* Animated Traffic Flow SVG + Live Telemetry */}
      <div className="mt-4 grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* SVG Traffic Topology */}
        <div className="lg:col-span-8 rounded-xl border border-zinc-200/90 dark:border-slate-800 bg-white dark:bg-slate-950/90 p-4 overflow-hidden">
          <div className="flex items-center justify-between mb-2">
            <span className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
              Live Traffic Routing &amp; Error Particles
            </span>
            <div className="flex items-center gap-3 font-mono text-[10px]">
              <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                <span className="h-2 w-2 rounded-full bg-emerald-500" /> 200 OK
              </span>
              <span className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400">
                <span className="h-2 w-2 rounded-full bg-rose-500" /> 500 Error
              </span>
            </div>
          </div>

          <svg
            viewBox="0 0 560 225"
            className="w-full h-52 sm:h-56 select-none"
            role="img"
            aria-label="Animated deployment traffic splitter between v1 and v2 fleets"
          >
            {/* Route Paths */}
            {/* Users -> Load Balancer */}
            <path
              d="M 102 112 L 210 112"
              fill="none"
              className="stroke-zinc-300 dark:stroke-slate-700"
              strokeWidth="4"
              strokeDasharray="6 6"
            />
            {/* LB -> v1 Fleet */}
            <path
              d="M 285 104 C 335 104, 345 58, 405 58"
              fill="none"
              stroke="#10b981"
              strokeOpacity={v1Pct > 0 ? 0.5 : 0.12}
              strokeWidth={v1Pct > 0 ? 3.5 : 2}
              strokeDasharray="6 6"
              className={v1Pct > 0 && isRunning ? 'animate-dash-flow' : ''}
            />
            {/* LB -> v2 Fleet */}
            <path
              d="M 285 120 C 335 120, 345 166, 405 166"
              fill="none"
              stroke={injectBug && v2Pct > 0 ? '#e11d48' : '#6366f1'}
              strokeOpacity={v2Pct > 0 ? 0.65 : 0.14}
              strokeWidth={v2Pct > 0 ? 3.5 : 2}
              strokeDasharray="6 6"
              className={v2Pct > 0 && isRunning ? 'animate-dash-flow' : ''}
            />

            {/* Animated Request Particles */}
            {dots.map((dot) => {
              const destY = dot.target === 'v1' ? 58 + dot.laneOffset : 166 + dot.laneOffset;
              const fill = dot.isError ? '#e11d48' : '#10b981';
              return (
                <motion.circle
                  key={dot.id}
                  r={dot.isError ? 5.2 : 4}
                  fill={fill}
                  initial={{ cx: 95, cy: 112, opacity: 0.9 }}
                  animate={{
                    cx: [95, 245, 415],
                    cy: [112, 112, destY],
                    opacity: [0.95, 1, 0],
                  }}
                  transition={{ duration: 1.05, ease: 'easeInOut' }}
                />
              );
            })}

            {/* Node 1: Users */}
            <g transform="translate(16, 78)">
              <rect
                width="88"
                height="68"
                rx="14"
                className="fill-zinc-50 dark:fill-slate-900 stroke-zinc-300 dark:stroke-slate-700"
                strokeWidth="1.5"
              />
              <text
                x="44"
                y="30"
                textAnchor="middle"
                className="fill-slate-900 dark:fill-white font-display text-[12px] font-extrabold"
              >
                Users
              </text>
              <text
                x="44"
                y="47"
                textAnchor="middle"
                className="fill-slate-500 dark:fill-slate-400 font-mono text-[9.5px]"
              >
                100 req/sec
              </text>
            </g>

            {/* Node 2: Edge Router / Load Balancer */}
            <g transform="translate(198, 72)">
              <rect
                width="92"
                height="80"
                rx="14"
                className="fill-white dark:fill-slate-900 stroke-rose-400/80 dark:stroke-rose-500/60"
                strokeWidth="2"
              />
              <text
                x="46"
                y="28"
                textAnchor="middle"
                className="fill-slate-900 dark:fill-white font-display text-[11px] font-extrabold"
              >
                Edge Router
              </text>
              <text
                x="46"
                y="46"
                textAnchor="middle"
                className="fill-emerald-600 dark:fill-emerald-400 font-mono text-[10px] font-bold"
              >
                v1: {v1Pct}%
              </text>
              <text
                x="46"
                y="62"
                textAnchor="middle"
                className="fill-rose-600 dark:fill-rose-400 font-mono text-[10px] font-bold"
              >
                v2: {v2Pct}%
              </text>
            </g>

            {/* Node 3A: v1 Stable Fleet */}
            <g transform="translate(404, 18)">
              <rect
                width="142"
                height="80"
                rx="14"
                className="fill-emerald-50/90 dark:fill-emerald-950/40 stroke-emerald-500/70"
                strokeWidth="1.8"
              />
              <text
                x="14"
                y="26"
                className="fill-emerald-800 dark:fill-emerald-200 font-display text-[12px] font-extrabold"
              >
                v1 · Stable Fleet
              </text>
              <text
                x="14"
                y="44"
                className="fill-emerald-700/80 dark:fill-emerald-300/80 font-mono text-[10px]"
              >
                Traffic: {v1Pct}% · 0.0% 5xx
              </text>
              {/* Pod pills */}
              {[0, 1, 2, 3].map((p) => (
                <rect
                  key={p}
                  x={14 + p * 29}
                  y="56"
                  width="22"
                  height="12"
                  rx="3"
                  fill="#10b981"
                  opacity={v1Pct > 0 ? 0.9 : 0.25}
                />
              ))}
            </g>

            {/* Node 3B: v2 Candidate Fleet */}
            <g transform="translate(404, 126)">
              <rect
                width="142"
                height="80"
                rx="14"
                className={
                  injectBug && v2Pct > 0
                    ? 'fill-rose-50/95 dark:fill-rose-950/45 stroke-rose-500'
                    : 'fill-indigo-50/90 dark:fill-indigo-950/40 stroke-indigo-500/70'
                }
                strokeWidth="1.8"
              />
              <text
                x="14"
                y="26"
                className={
                  injectBug && v2Pct > 0
                    ? 'fill-rose-800 dark:fill-rose-200 font-display text-[12px] font-extrabold'
                    : 'fill-indigo-800 dark:fill-indigo-200 font-display text-[12px] font-extrabold'
                }
              >
                v2 · New Release
              </text>
              <text
                x="14"
                y="44"
                className="fill-slate-600 dark:fill-slate-300 font-mono text-[10px]"
              >
                Traffic: {v2Pct}% · {observedV2ErrorRate.toFixed(1)}% 5xx
              </text>
              {/* Pod pills */}
              {[0, 1, 2, 3].map((p) => (
                <rect
                  key={p}
                  x={14 + p * 29}
                  y="56"
                  width="22"
                  height="12"
                  rx="3"
                  fill={injectBug && v2Pct > 0 ? '#e11d48' : '#6366f1'}
                  opacity={v2Pct > 0 ? 0.9 : 0.2}
                />
              ))}
            </g>
          </svg>
        </div>

        {/* Right: Live Impact & Canary Gate Metrics */}
        <div className="lg:col-span-4 flex flex-col justify-between gap-3">
          <div className="rounded-xl border border-zinc-200/90 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-3.5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1">
                <Users className="h-3.5 w-3.5 text-rose-500" />
                Impacted Users (HTTP 500)
              </span>
              <span className="font-mono text-[10.5px] text-slate-400">
                of {totalRequests} reqs
              </span>
            </div>
            <div className="flex items-baseline justify-between">
              <span
                className={`font-mono text-3xl font-extrabold ${
                  v2Errors === 0
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : v2Errors <= 5
                      ? 'text-amber-600 dark:text-amber-400'
                      : 'text-rose-600 dark:text-rose-400'
                }`}
              >
                {v2Errors}
              </span>
              <span className="font-mono text-xs font-bold text-slate-500 dark:text-slate-400">
                {protectedUsersPct}% shielded
              </span>
            </div>

            {/* Automated Canary Gate Bar */}
            <div className="pt-2.5 border-t border-zinc-100 dark:border-slate-800">
              <div className="flex items-center justify-between text-[11px] mb-1">
                <span className="font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                  <Server className="h-3 w-3 text-indigo-500" />
                  v2 Error Rate vs 1% Gate
                </span>
                <span
                  className={`font-mono font-bold ${
                    observedV2ErrorRate > 1
                      ? 'text-rose-600 dark:text-rose-400'
                      : 'text-emerald-600 dark:text-emerald-400'
                  }`}
                >
                  {observedV2ErrorRate.toFixed(1)}%
                </span>
              </div>
              <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-slate-800">
                {/* 1% Threshold Marker */}
                <div
                  className="absolute top-0 bottom-0 w-0.5 bg-slate-900 dark:bg-white z-10"
                  style={{ left: '10%' }}
                  title="1.0% Rollback Threshold"
                />
                <motion.div
                  className="h-full rounded-full"
                  animate={{
                    width: `${Math.min(100, observedV2ErrorRate * 10)}%`,
                    backgroundColor: observedV2ErrorRate > 1 ? '#e11d48' : '#10b981',
                  }}
                />
              </div>
              <div className="mt-1 flex justify-between font-mono text-[9.5px] text-slate-400">
                <span>0%</span>
                <span>1% Auto-Rollback Gate</span>
                <span>10%+</span>
              </div>
            </div>
          </div>

          {/* Takeaway Verdict Card */}
          <div className="rounded-xl border border-zinc-200/90 dark:border-slate-800 bg-zinc-50/90 dark:bg-slate-900/70 p-3.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            <div className="flex items-center gap-1.5 font-bold text-slate-900 dark:text-white mb-1">
              {strategy === 'canary' ? (
                <ShieldCheck className="h-4 w-4 text-emerald-500" />
              ) : (
                <ShieldAlert className="h-4 w-4 text-amber-500" />
              )}
              <span>
                {strategy === 'canary'
                  ? 'Why Canary Wins'
                  : strategy === 'blue-green'
                    ? 'Blue-Green Tradeoff'
                    : 'Why Big Bang Hurts'}
              </span>
            </div>
            {strategy === 'canary'
              ? 'Canary limits blast radius to 5% and pairs progressive rollout with an automated SLO check — halting bad deploys before 95% of customers notice!'
              : strategy === 'blue-green'
                ? 'Blue-Green gives instant one-click rollback because Blue (v1) stays warm — but 100% of traffic still hits the bug during the initial flip.'
                : 'Big Bang exposes 100% of users simultaneously and destroys old v1 instances, forcing a slow rebuild/redeploy while errors pile up.'}
          </div>
        </div>
      </div>
    </InteractiveLab>
  );
}
