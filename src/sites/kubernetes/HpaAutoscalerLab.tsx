import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Activity, Clock, Cpu, Gauge, Pause, Play, TrendingUp } from 'lucide-react';
import { InteractiveLab } from '../../components/LearningBlocks';

interface HistoryPoint {
  cpu: number;
  latency: number;
  replicas: number;
}

const MIN_REPLICAS = 2;
const MAX_REPLICAS = 8;
const TARGET_CPU = 60;
const RPS_PER_POD_AT_TARGET = 240; // 240 RPS on 1 pod ≈ 60% CPU
const COOLDOWN_TICKS = 5; // visual analog of 300s stabilizationWindowSeconds
const HISTORY_LEN = 26;

function makeInitialHistory(): HistoryPoint[] {
  return Array.from({ length: HISTORY_LEN }, () => ({
    cpu: 30,
    latency: 24,
    replicas: 2,
  }));
}

export function HpaAutoscalerLab() {
  const [rps, setRps] = useState(240);
  const [running, setRunning] = useState(true);
  const [readyReplicas, setReadyReplicas] = useState(2);
  const [pendingReplicas, setPendingReplicas] = useState(0);
  const [cooldownLeft, setCooldownLeft] = useState(0);
  const [history, setHistory] = useState<HistoryPoint[]>(makeInitialHistory);
  const [statusNote, setStatusNote] = useState(
    'Traffic steady at 240 RPS across 2 Pods (~30% CPU). Drag the traffic slider up to trigger HPA scale-up!',
  );

  // Keep refs so interval tick always reads latest values cleanly
  const rpsRef = useRef(rps);
  const readyRef = useRef(readyReplicas);
  const pendingRef = useRef(pendingReplicas);
  const cooldownRef = useRef(cooldownLeft);
  const tickCountRef = useRef(0);

  useEffect(() => {
    rpsRef.current = rps;
  }, [rps]);

  useEffect(() => {
    readyRef.current = readyReplicas;
  }, [readyReplicas]);

  useEffect(() => {
    pendingRef.current = pendingReplicas;
  }, [pendingReplicas]);

  useEffect(() => {
    cooldownRef.current = cooldownLeft;
  }, [cooldownLeft]);

  useEffect(() => {
    if (!running) return;

    const iv = window.setInterval(() => {
      tickCountRef.current += 1;
      const curRps = rpsRef.current;
      let curReady = readyRef.current;
      let curPending = pendingRef.current;
      let curCooldown = cooldownRef.current;

      // 1. Any pending pods finish booting after 1 tick (realistic startup delay)
      if (curPending > 0) {
        curReady = Math.min(MAX_REPLICAS, curReady + curPending);
        curPending = 0;
      }

      // 2. Measure current average CPU per Ready pod
      const jitter = ((tickCountRef.current * 17) % 5) - 2; // subtle deterministic ±2%
      const rawCpu = Math.round((curRps / (curReady * RPS_PER_POD_AT_TARGET)) * TARGET_CPU) + jitter;
      const cpu = Math.max(8, Math.min(100, rawCpu));

      // 3. P95 latency spikes sharply when CPU crosses 75–90%
      const latency =
        cpu <= 60
          ? Math.round(18 + cpu * 0.25)
          : cpu <= 82
            ? Math.round(34 + (cpu - 60) * 3.1)
            : Math.round(105 + (cpu - 82) * 11.5);

      // 4. HPA exact formula: ceil(currentReplicas * (currentCPU / targetCPU))
      const rawDesired = Math.ceil(curReady * (cpu / TARGET_CPU));
      const clampedDesired = Math.max(MIN_REPLICAS, Math.min(MAX_REPLICAS, rawDesired));

      // Respect 10% tolerance band (Kubernetes default --horizontal-pod-autoscaler-tolerance=0.1)
      const ratio = cpu / TARGET_CPU;
      const withinTolerance = ratio >= 0.9 && ratio <= 1.1;

      if (!withinTolerance && clampedDesired > curReady) {
        // Scale UP immediately (cap step to +2 pods per tick for visual smoothness)
        const add = Math.min(2, clampedDesired - curReady, MAX_REPLICAS - curReady);
        if (add > 0) {
          curPending = add;
          curCooldown = 0;
          setStatusNote(
            `CPU ${cpu}% > ${TARGET_CPU}% target → HPA formula requests ${clampedDesired} Pods → scaling up (+${add} Pending)...`,
          );
        }
      } else if (!withinTolerance && clampedDesired < curReady) {
        // Scale DOWN waits for stabilization cooldown window to prevent thrashing!
        if (curCooldown === 0) {
          curCooldown = COOLDOWN_TICKS;
          setStatusNote(
            `CPU ${cpu}% below target (desired: ${clampedDesired}). Holding ${curReady} Pods during stabilizationWindow cooldown (${COOLDOWN_TICKS}s)...`,
          );
        } else if (curCooldown > 1) {
          curCooldown -= 1;
          setStatusNote(
            `Stabilizing scale-down (${curCooldown}s remaining) — preventing rapid pod flapping if traffic returns...`,
          );
        } else {
          // Cooldown finished -> scale down by 1 pod smoothly
          curReady = Math.max(MIN_REPLICAS, curReady - 1);
          curCooldown = curReady > clampedDesired ? 2 : 0;
          setStatusNote(
            `Stabilization window elapsed → scaled down to ${curReady} Pods (saving compute cost).`,
          );
        }
      } else {
        curCooldown = 0;
        setStatusNote(
          curReady === MAX_REPLICAS && cpu > TARGET_CPU
            ? `At maxReplicas (${MAX_REPLICAS})! CPU at ${cpu}% — consider raising maxReplicas or optimizing app.`
            : `Balanced! ${curReady} Ready Pods handling ${curRps} RPS at ${cpu}% CPU (P95 ${latency}ms).`,
        );
      }

      readyRef.current = curReady;
      pendingRef.current = curPending;
      cooldownRef.current = curCooldown;

      setReadyReplicas(curReady);
      setPendingReplicas(curPending);
      setCooldownLeft(curCooldown);
      setHistory((prev) => [...prev.slice(1), { cpu, latency, replicas: curReady }]);
    }, 800);

    return () => window.clearInterval(iv);
  }, [running]);

  const handleReset = () => {
    setRps(240);
    rpsRef.current = 240;
    setReadyReplicas(2);
    readyRef.current = 2;
    setPendingReplicas(0);
    pendingRef.current = 0;
    setCooldownLeft(0);
    cooldownRef.current = 0;
    setHistory(makeInitialHistory());
    setRunning(true);
    setStatusNote(
      'Traffic steady at 240 RPS across 2 Pods (~30% CPU). Drag the traffic slider up to trigger HPA scale-up!',
    );
  };

  const latest = history[history.length - 1] ?? { cpu: 30, latency: 24, replicas: 2 };
  const computedDesired = Math.max(
    MIN_REPLICAS,
    Math.min(MAX_REPLICAS, Math.ceil(readyReplicas * (latest.cpu / TARGET_CPU))),
  );

  // Build SVG polyline points
  const chartW = 320;
  const chartH = 96;
  const cpuPoints = history
    .map((pt, idx) => {
      const x = (idx / (HISTORY_LEN - 1)) * chartW;
      const y = chartH - (pt.cpu / 100) * (chartH - 12) - 6;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  const targetLineY = chartH - (TARGET_CPU / 100) * (chartH - 12) - 6;

  const latencyMax = 320;
  const latencyPoints = history
    .map((pt, idx) => {
      const x = (idx / (HISTORY_LEN - 1)) * chartW;
      const clampedLat = Math.min(latencyMax, pt.latency);
      const y = chartH - (clampedLat / latencyMax) * (chartH - 12) - 6;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <InteractiveLab
      title="Live Horizontal Pod Autoscaler (HPA) Traffic Simulator"
      subtitle="Drag Incoming Traffic (RPS) to watch HPA compute desired replicas, scale up pods, crush latency, and wait for stabilization cooldown before scaling down."
      badge="Lab 05 · Live HPA"
      onReset={handleReset}
      controls={
        <button
          type="button"
          onClick={() => setRunning((r) => !r)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-zinc-100 dark:hover:bg-slate-700 transition cursor-pointer"
        >
          {running ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
          {running ? 'Pause' : 'Resume'}
        </button>
      }
    >
      <div className="space-y-4">
        {/* Traffic Slider & Quick Scenarios */}
        <div className="rounded-xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-950/75 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-indigo-500" />
              <span className="text-xs font-bold text-slate-900 dark:text-white">
                Incoming Traffic Load
              </span>
              <span className="rounded-full bg-indigo-500/15 px-2.5 py-0.5 font-mono text-xs font-extrabold text-indigo-700 dark:text-indigo-300">
                {rps.toLocaleString()} RPS
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { label: 'Calm (220)', val: 220 },
                { label: 'Peak (950)', val: 950 },
                { label: 'Flash Sale (1750)', val: 1750 },
                { label: 'Drop (180)', val: 180 },
              ].map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => setRps(preset.val)}
                  className={`rounded-lg border px-2.5 py-1 font-mono text-[10.5px] font-bold transition cursor-pointer ${
                    Math.abs(rps - preset.val) < 40
                      ? 'border-indigo-500 bg-indigo-600 text-white'
                      : 'border-zinc-200 dark:border-slate-700 bg-zinc-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:border-indigo-400'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <input
            type="range"
            min={100}
            max={2000}
            step={20}
            value={rps}
            onChange={(e) => setRps(Number(e.target.value))}
            aria-label="Incoming traffic requests per second"
            className="unpack-slider w-full"
          />

          <div className="flex items-center justify-between font-mono text-[10px] text-slate-400">
            <span>100 RPS (quiet night)</span>
            <span>minReplicas: {MIN_REPLICAS} · maxReplicas: {MAX_REPLICAS} · targetCPU: {TARGET_CPU}%</span>
            <span>2,000 RPS (traffic surge)</span>
          </div>
        </div>

        {/* Live HPA Formula Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-indigo-200/80 dark:border-indigo-800/60 bg-indigo-50/70 dark:bg-indigo-950/30 px-4 py-3">
          <div className="font-mono text-xs text-indigo-950 dark:text-indigo-200">
            <span className="text-[10.5px] uppercase font-bold tracking-wider text-indigo-600 dark:text-indigo-400 block mb-0.5">
              HPA Scaling Formula (evaluated every 15s in prod)
            </span>
            desiredReplicas = ceil({readyReplicas} × ({latest.cpu}% / {TARGET_CPU}%)) ={' '}
            <strong className="rounded bg-indigo-600 px-1.5 py-0.5 text-white">
              {computedDesired} Pods
            </strong>
          </div>

          {cooldownLeft > 0 ? (
            <div className="inline-flex items-center gap-2 rounded-lg border border-amber-500/40 bg-amber-500/15 px-3 py-1.5 font-mono text-xs font-bold text-amber-800 dark:text-amber-300">
              <Clock className="h-3.5 w-3.5 animate-spin" />
              Scale-Down Cooldown: {cooldownLeft}s
            </div>
          ) : (
            <div className="text-xs font-medium text-indigo-900 dark:text-indigo-200 max-w-md">
              {statusNote}
            </div>
          )}
        </div>

        {/* Real-Time Dual Telemetry Charts */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {/* Avg CPU Chart */}
          <div className="rounded-2xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-950/75 p-3.5">
            <div className="flex items-center justify-between mb-2">
              <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-slate-900 dark:text-white">
                <Cpu className="h-3.5 w-3.5 text-indigo-500" />
                Avg CPU per Pod
              </span>
              <span
                className={`font-mono text-sm font-extrabold ${
                  latest.cpu > 80
                    ? 'text-rose-600 dark:text-rose-400'
                    : latest.cpu > TARGET_CPU
                      ? 'text-amber-600 dark:text-amber-400'
                      : 'text-emerald-600 dark:text-emerald-400'
                }`}
              >
                {latest.cpu}%
              </span>
            </div>

            <svg viewBox={`0 0 ${chartW} ${chartH}`} className="w-full h-24 overflow-visible">
              {/* Target 60% line */}
              <line
                x1="0"
                y1={targetLineY}
                x2={chartW}
                y2={targetLineY}
                stroke="#f59e0b"
                strokeWidth="1.5"
                strokeDasharray="5 4"
              />
              <text
                x={chartW - 4}
                y={targetLineY - 4}
                textAnchor="end"
                className="fill-amber-600 dark:fill-amber-400 font-mono text-[9.5px] font-bold"
              >
                Target 60%
              </text>

              {/* Area fill */}
              <polygon
                points={`0,${chartH} ${cpuPoints} ${chartW},${chartH}`}
                fill="rgba(99, 102, 241, 0.14)"
              />
              {/* Line */}
              <polyline
                fill="none"
                stroke="#6366f1"
                strokeWidth="2.5"
                strokeLinejoin="round"
                strokeLinecap="round"
                points={cpuPoints}
              />
            </svg>
          </div>

          {/* P95 Latency Chart */}
          <div className="rounded-2xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-950/75 p-3.5">
            <div className="flex items-center justify-between mb-2">
              <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-slate-900 dark:text-white">
                <Gauge className="h-3.5 w-3.5 text-emerald-500" />
                P95 Response Latency
              </span>
              <span
                className={`font-mono text-sm font-extrabold ${
                  latest.latency > 150
                    ? 'text-rose-600 dark:text-rose-400'
                    : latest.latency > 70
                      ? 'text-amber-600 dark:text-amber-400'
                      : 'text-emerald-600 dark:text-emerald-400'
                }`}
              >
                {latest.latency} ms
              </span>
            </div>

            <svg viewBox={`0 0 ${chartW} ${chartH}`} className="w-full h-24 overflow-visible">
              <polygon
                points={`0,${chartH} ${latencyPoints} ${chartW},${chartH}`}
                fill={
                  latest.latency > 150
                    ? 'rgba(244, 63, 94, 0.15)'
                    : 'rgba(16, 185, 129, 0.15)'
                }
              />
              <polyline
                fill="none"
                stroke={
                  latest.latency > 150
                    ? '#f43f5e'
                    : latest.latency > 70
                      ? '#f59e0b'
                      : '#10b981'
                }
                strokeWidth="2.5"
                strokeLinejoin="round"
                strokeLinecap="round"
                points={latencyPoints}
              />
            </svg>
          </div>
        </div>

        {/* Live 8-Slot Pod Fleet Grid */}
        <div className="rounded-2xl border border-zinc-200 dark:border-slate-800 bg-white/95 dark:bg-slate-950/75 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-indigo-500" />
              <span className="font-mono text-xs font-bold text-slate-900 dark:text-white">
                Pod Fleet ({readyReplicas} Ready
                {pendingReplicas > 0 ? ` + ${pendingReplicas} Starting` : ''} / max {MAX_REPLICAS})
              </span>
            </div>
            <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
              ~{Math.round(rps / Math.max(1, readyReplicas))} RPS / Pod
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {Array.from({ length: MAX_REPLICAS }).map((_, idx) => {
              const isReady = idx < readyReplicas;
              const isPending = !isReady && idx < readyReplicas + pendingReplicas;

              if (!isReady && !isPending) {
                return (
                  <div
                    key={idx}
                    className="flex h-20 items-center justify-center rounded-xl border border-dashed border-zinc-200 dark:border-slate-800 bg-zinc-50/50 dark:bg-slate-900/30 font-mono text-[10.5px] text-slate-400 dark:text-slate-600"
                  >
                    slot-{idx + 1} (idle)
                  </div>
                );
              }

              const podCpu = isReady ? Math.min(100, Math.max(8, latest.cpu + ((idx % 3) - 1) * 3)) : 0;

              return (
                <motion.div
                  key={idx}
                  initial={{ opacity: 0, scale: 0.88 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className={`flex h-20 flex-col justify-between rounded-xl border p-2.5 ${
                    isPending
                      ? 'border-dashed border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/30'
                      : podCpu > 85
                        ? 'border-rose-500/45 bg-rose-50/60 dark:bg-rose-950/25'
                        : podCpu > TARGET_CPU
                          ? 'border-amber-500/45 bg-amber-50/60 dark:bg-amber-950/20'
                          : 'border-emerald-500/35 bg-emerald-50/50 dark:bg-emerald-950/20'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-mono text-[11px] font-bold text-slate-900 dark:text-white">
                      api-pod-{idx + 1}
                    </span>
                    <span
                      className={`h-2 w-2 rounded-full ${
                        isPending
                          ? 'bg-indigo-500 animate-ping'
                          : podCpu > 85
                            ? 'bg-rose-500 animate-pulse'
                            : 'bg-emerald-500'
                      }`}
                    />
                  </div>

                  {isPending ? (
                    <div className="font-mono text-[10px] font-bold text-indigo-600 dark:text-indigo-400">
                      ContainerCreating...
                    </div>
                  ) : (
                    <div>
                      <div className="flex items-center justify-between font-mono text-[10px] mb-1">
                        <span className="text-slate-500 dark:text-slate-400">CPU</span>
                        <span className="font-bold text-slate-800 dark:text-slate-200">{podCpu}%</span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-zinc-200 dark:bg-slate-800 overflow-hidden">
                        <motion.div
                          animate={{ width: `${podCpu}%` }}
                          transition={{ duration: 0.35 }}
                          className={`h-full rounded-full ${
                            podCpu > 85
                              ? 'bg-rose-500'
                              : podCpu > TARGET_CPU
                                ? 'bg-amber-500'
                                : 'bg-emerald-500'
                          }`}
                        />
                      </div>
                    </div>
                  )}
                </motion.div>
              );
            })}
          </div>
        </div>
      </div>
    </InteractiveLab>
  );
}
