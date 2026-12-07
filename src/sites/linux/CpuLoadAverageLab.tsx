import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Cpu,
  Gauge,
  HardDrive,
  Hourglass,
} from 'lucide-react';
import { InteractiveLab } from '../../components/LearningBlocks';

const CORE_OPTIONS = [1, 2, 4, 8] as const;

export function CpuLoadAverageLab() {
  const [cores, setCores] = useState<number>(4);
  const [cpuTasks, setCpuTasks] = useState<number>(4);
  const [diskTasks, setDiskTasks] = useState<number>(0);

  // Smoothly converging simulated 1m, 5m, 15m load averages
  const [load1, setLoad1] = useState<number>(4.0);
  const [load5, setLoad5] = useState<number>(3.4);
  const [load15, setLoad15] = useState<number>(2.8);

  const instantLoad = cpuTasks + diskTasks;
  const activeOnCores = Math.min(cores, cpuTasks);
  const queuedCpuTasks = Math.max(0, cpuTasks - cores);
  const cpuUtilPct = Math.min(100, Math.round((cpuTasks / cores) * 100));
  const loadPerCore = instantLoad / cores;

  // Exponentially damped moving average simulation (like Linux kernel calc_load)
  useEffect(() => {
    const interval = window.setInterval(() => {
      setLoad1((prev) => +(prev + (instantLoad - prev) * 0.35).toFixed(2));
      setLoad5((prev) => +(prev + (instantLoad - prev) * 0.14).toFixed(2));
      setLoad15((prev) => +(prev + (instantLoad - prev) * 0.06).toFixed(2));
    }, 320);
    return () => window.clearInterval(interval);
  }, [instantLoad]);

  const applyPreset = (nextCores: number, nextCpu: number, nextDisk: number) => {
    setCores(nextCores);
    setCpuTasks(nextCpu);
    setDiskTasks(nextDisk);
  };

  const handleReset = () => {
    setCores(4);
    setCpuTasks(4);
    setDiskTasks(0);
    setLoad1(4.0);
    setLoad5(3.4);
    setLoad15(2.8);
  };

  // Compute health verdict
  let verdict: {
    status: string;
    tone: 'healthy' | 'saturated' | 'overloaded' | 'diskbound';
    explanation: string;
  };

  if (diskTasks >= 2 && cpuUtilPct < 60 && loadPerCore >= 1.0) {
    verdict = {
      status: 'Disk I/O Storm — Low CPU %, High Load!',
      tone: 'diskbound',
      explanation: `CPU is only ${cpuUtilPct}% busy, yet Load Average climbs to ${instantLoad.toFixed(
        2,
      )} because Linux counts ${diskTasks} Uninterruptible Disk I/O (D-state) tasks. Adding faster CPUs won't fix this — check iostat & storage latency!`,
    };
  } else if (loadPerCore < 0.75) {
    verdict = {
      status: `Healthy & Headroom Available (${Math.round((1 - activeOnCores / cores) * 100)}% CPU Idle)`,
      tone: 'healthy',
      explanation: `Load ${instantLoad.toFixed(2)} across ${cores} core${
        cores > 1 ? 's' : ''
      } is ${loadPerCore.toFixed(
        2,
      )} per core. Every runnable task gets a CPU core immediately with zero run-queue wait.`,
    };
  } else if (loadPerCore <= 1.05 && queuedCpuTasks === 0) {
    verdict = {
      status: 'Fully Saturated (100% Optimal Capacity)',
      tone: 'saturated',
      explanation: `Load ${instantLoad.toFixed(2)} matches your ${cores} CPU core${
        cores > 1 ? 's' : ''
      } (1.00 per core). All cores are working at full speed, but any new request will begin waiting in the run queue.`,
    };
  } else {
    verdict = {
      status: `Overloaded — Queuing Latency Rising (${loadPerCore.toFixed(2)}× cores)`,
      tone: 'overloaded',
      explanation: `Load ${instantLoad.toFixed(2)} exceeds your ${cores} core${
        cores > 1 ? 's' : ''
      }! ${
        queuedCpuTasks > 0
          ? `${queuedCpuTasks} CPU-bound task${queuedCpuTasks > 1 ? 's are' : ' is'} stuck waiting in the Run Queue`
          : ''
      }${queuedCpuTasks > 0 && diskTasks > 0 ? ' and ' : ''}${
        diskTasks > 0
          ? `${diskTasks} task${diskTasks > 1 ? 's are' : ' is'} stalled in Disk I/O (D state)`
          : ''
      }. Expect elevated p99 tail latency.`,
    };
  }

  const verdictStyles = {
    healthy:
      'border-emerald-500/35 bg-emerald-50/80 dark:bg-emerald-950/25 text-emerald-900 dark:text-emerald-200',
    saturated:
      'border-amber-500/40 bg-amber-50/80 dark:bg-amber-950/25 text-amber-900 dark:text-amber-200',
    overloaded:
      'border-rose-500/45 bg-rose-50/85 dark:bg-rose-950/30 text-rose-900 dark:text-rose-200',
    diskbound:
      'border-violet-500/45 bg-violet-50/85 dark:bg-violet-950/30 text-violet-900 dark:text-violet-200',
  }[verdict.tone];

  return (
    <InteractiveLab
      title="Interactive CPU Core, Run Queue & Load Average Simulator"
      subtitle="See why Load Average 4.00 means completely different things on 8 vs 4 vs 2 cores — and how Disk I/O (D state) inflates Load with low CPU %."
      badge="Lab 05 · Scheduler & Load Average"
      onReset={handleReset}
    >
      {/* Quick Insight Scenarios */}
      <div className="mb-5">
        <div className="mb-2 font-mono text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          Try a real-world scenario:
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => applyPreset(8, 4, 0)}
            className="rounded-xl border border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-emerald-500 transition cursor-pointer"
          >
            Load 4.0 on 8 Cores (50% Idle)
          </button>
          <button
            type="button"
            onClick={() => applyPreset(4, 4, 0)}
            className="rounded-xl border border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-amber-500 transition cursor-pointer"
          >
            Load 4.0 on 4 Cores (100% Full)
          </button>
          <button
            type="button"
            onClick={() => applyPreset(2, 4, 0)}
            className="rounded-xl border border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-rose-500 transition cursor-pointer"
          >
            Load 4.0 on 2 Cores (Queuing!)
          </button>
          <button
            type="button"
            onClick={() => applyPreset(4, 1, 6)}
            className="rounded-xl border border-violet-400/50 bg-violet-500/10 px-3 py-1.5 text-xs font-bold text-violet-800 dark:text-violet-300 hover:bg-violet-500/20 transition cursor-pointer"
          >
            Low CPU %, High Load! (Disk Storm)
          </button>
        </div>
      </div>

      {/* Controls Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-5">
        {/* CPU Cores */}
        <div className="rounded-xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-3.5">
          <div className="flex items-center justify-between mb-2.5">
            <span className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
              <Cpu className="h-3.5 w-3.5 text-amber-500" />
              CPU Cores
            </span>
            <span className="font-mono text-xs font-extrabold text-amber-600 dark:text-amber-400">
              {cores} vCPU
            </span>
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            {CORE_OPTIONS.map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setCores(n)}
                className={`rounded-lg border py-1.5 font-mono text-xs font-bold transition cursor-pointer ${
                  cores === n
                    ? 'border-amber-500 bg-amber-500 text-slate-950 shadow-xs'
                    : 'border-zinc-200 dark:border-slate-700 bg-zinc-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:border-amber-500/50'
                }`}
              >
                {n}
              </button>
            ))}
          </div>
        </div>

        {/* CPU-Bound Tasks Slider */}
        <div className="rounded-xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-3.5">
          <div className="flex items-center justify-between mb-2.5">
            <span className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
              <Activity className="h-3.5 w-3.5 text-emerald-500" />
              CPU-Bound Tasks (R)
            </span>
            <span className="font-mono text-xs font-extrabold text-emerald-600 dark:text-emerald-400">
              {cpuTasks}
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={12}
            value={cpuTasks}
            onChange={(e) => setCpuTasks(Number(e.target.value))}
            className="w-full unpack-slider"
            aria-label="CPU-Bound Tasks"
          />
          <div className="mt-1.5 flex justify-between font-mono text-[10px] text-slate-400">
            <span>0 idle</span>
            <span>6 busy</span>
            <span>12 heavy</span>
          </div>
        </div>

        {/* Disk I/O D-state Tasks Slider */}
        <div className="rounded-xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-3.5">
          <div className="flex items-center justify-between mb-2.5">
            <span className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
              <HardDrive className="h-3.5 w-3.5 text-violet-500" />
              Disk I/O Blocked (D)
            </span>
            <span className="font-mono text-xs font-extrabold text-violet-600 dark:text-violet-400">
              {diskTasks}
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={8}
            value={diskTasks}
            onChange={(e) => setDiskTasks(Number(e.target.value))}
            className="w-full unpack-slider"
            aria-label="Disk IO Blocked Tasks"
          />
          <div className="mt-1.5 flex justify-between font-mono text-[10px] text-slate-400">
            <span>0 clean</span>
            <span>4 slow disk</span>
            <span>8 I/O storm</span>
          </div>
        </div>
      </div>

      {/* Live Metrics Readout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mb-5">
        {/* uptime terminal card */}
        <div className="lg:col-span-7 rounded-2xl border border-slate-800 bg-[#0d1117] p-4 text-slate-100">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2 mb-3">
            <span className="font-mono text-[11px] font-bold text-amber-400">$ uptime</span>
            <span className="font-mono text-[10.5px] text-slate-400">
              Instant Demand: {cpuTasks} (R) + {diskTasks} (D) ={' '}
              <strong className="text-white">{instantLoad}</strong>
            </span>
          </div>
          <div className="font-mono text-xs sm:text-sm text-slate-300">
            12:04:19 up 42 days, load average:{' '}
            <span className="font-extrabold text-amber-300">{load1.toFixed(2)}</span>,{' '}
            <span className="font-bold text-amber-200/85">{load5.toFixed(2)}</span>,{' '}
            <span className="text-slate-400">{load15.toFixed(2)}</span>
          </div>
          <div className="mt-2 flex flex-wrap gap-4 font-mono text-[10.5px] text-slate-500">
            <span>1-min avg: {load1.toFixed(2)}</span>
            <span>5-min avg: {load5.toFixed(2)}</span>
            <span>15-min avg: {load15.toFixed(2)}</span>
          </div>
        </div>

        {/* CPU % vs Load/Core Side-by-Side */}
        <div className="lg:col-span-5 grid grid-cols-2 gap-3">
          <div className="rounded-2xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-3.5 flex flex-col justify-between">
            <span className="font-mono text-[10.5px] font-bold uppercase text-slate-400 flex items-center gap-1">
              <Gauge className="h-3.5 w-3.5 text-emerald-500" />
              CPU Usage
            </span>
            <div className="mt-2 font-mono text-2xl font-extrabold text-slate-900 dark:text-white">
              {cpuUtilPct}%
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              {activeOnCores} of {cores} cores busy
            </div>
          </div>

          <div className="rounded-2xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-3.5 flex flex-col justify-between">
            <span className="font-mono text-[10.5px] font-bold uppercase text-slate-400">
              Load / Core
            </span>
            <div
              className={`mt-2 font-mono text-2xl font-extrabold ${
                loadPerCore > 1.05
                  ? 'text-rose-600 dark:text-rose-400'
                  : loadPerCore >= 0.85
                    ? 'text-amber-600 dark:text-amber-400'
                    : 'text-emerald-600 dark:text-emerald-400'
              }`}
            >
              {loadPerCore.toFixed(2)}×
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              {loadPerCore <= 1 ? 'Within capacity' : 'Saturation / Wait'}
            </div>
          </div>
        </div>
      </div>

      {/* Live Visual Core Slots + Waiting Run Queue + Disk D-State Queue */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mb-4">
        {/* CPU Core Slots */}
        <div className="lg:col-span-6 rounded-2xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-4">
          <div className="flex items-center justify-between mb-3">
            <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              CPU Execution Lanes ({cores} Cores)
            </span>
            <span className="font-mono text-[10.5px] text-emerald-600 dark:text-emerald-400 font-bold">
              {activeOnCores} Executing
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {Array.from({ length: cores }).map((_, idx) => {
              const busy = idx < activeOnCores;
              return (
                <div
                  key={idx}
                  className={`rounded-xl border p-2.5 text-center transition-all ${
                    busy
                      ? 'border-emerald-500/60 bg-emerald-50/80 dark:bg-emerald-950/30 shadow-xs'
                      : 'border-dashed border-zinc-300 dark:border-slate-700 bg-zinc-50/60 dark:bg-slate-950/40'
                  }`}
                >
                  <div className="font-mono text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-1.5">
                    Core {idx}
                  </div>
                  {busy ? (
                    <motion.div
                      initial={{ scale: 0.85, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      className="rounded-lg bg-emerald-600 px-2 py-1 font-mono text-[10.5px] font-extrabold text-white"
                    >
                      R · Task #{idx + 1}
                    </motion.div>
                  ) : (
                    <div className="rounded-lg border border-zinc-200 dark:border-slate-800 py-1 font-mono text-[10px] text-slate-400">
                      IDLE
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Waiting Run Queue & Disk I/O Queue */}
        <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* CPU Run Queue */}
          <div className="rounded-2xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-4">
            <div className="flex items-center justify-between mb-2.5">
              <span className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1">
                <Hourglass className="h-3.5 w-3.5 text-amber-500" />
                Run Queue (Waiting)
              </span>
              <span className="font-mono text-[11px] font-extrabold text-amber-600 dark:text-amber-400">
                {queuedCpuTasks}
              </span>
            </div>
            {queuedCpuTasks === 0 ? (
              <div className="rounded-xl border border-dashed border-zinc-200 dark:border-slate-800 py-5 text-center font-mono text-[11px] text-slate-400">
                Empty — zero CPU wait
              </div>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                <AnimatePresence initial={false}>
                  {Array.from({ length: queuedCpuTasks }).map((_, idx) => (
                    <motion.span
                      key={idx}
                      initial={{ opacity: 0, scale: 0.8 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.8 }}
                      className="rounded-lg bg-amber-500/20 border border-amber-500/45 px-2 py-1 font-mono text-[10.5px] font-bold text-amber-800 dark:text-amber-300"
                    >
                      R · Wait #{activeOnCores + idx + 1}
                    </motion.span>
                  ))}
                </AnimatePresence>
              </div>
            )}
          </div>

          {/* Disk D-State Queue */}
          <div className="rounded-2xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-4">
            <div className="flex items-center justify-between mb-2.5">
              <span className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1">
                <HardDrive className="h-3.5 w-3.5 text-violet-500" />
                Disk Wait (D State)
              </span>
              <span className="font-mono text-[11px] font-extrabold text-violet-600 dark:text-violet-400">
                {diskTasks}
              </span>
            </div>
            {diskTasks === 0 ? (
              <div className="rounded-xl border border-dashed border-zinc-200 dark:border-slate-800 py-5 text-center font-mono text-[11px] text-slate-400">
                No tasks stuck on I/O
              </div>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                <AnimatePresence initial={false}>
                  {Array.from({ length: diskTasks }).map((_, idx) => (
                    <motion.span
                      key={idx}
                      initial={{ opacity: 0, scale: 0.8 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.8 }}
                      className="rounded-lg bg-violet-500/20 border border-violet-500/45 px-2 py-1 font-mono text-[10.5px] font-bold text-violet-800 dark:text-violet-300"
                    >
                      D · Disk #{idx + 1}
                    </motion.span>
                  ))}
                </AnimatePresence>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Health Verdict Banner */}
      <div className={`rounded-xl border p-3.5 flex items-start gap-3 ${verdictStyles}`}>
        {verdict.tone === 'healthy' ? (
          <CheckCircle2 className="h-5 w-5 shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400" />
        ) : (
          <AlertTriangle
            className={`h-5 w-5 shrink-0 mt-0.5 ${
              verdict.tone === 'overloaded'
                ? 'text-rose-600 dark:text-rose-400'
                : verdict.tone === 'diskbound'
                  ? 'text-violet-600 dark:text-violet-400'
                  : 'text-amber-600 dark:text-amber-400'
            }`}
          />
        )}
        <div className="text-xs sm:text-[13px] leading-relaxed">
          <div className="font-extrabold mb-0.5">{verdict.status}</div>
          <div>{verdict.explanation}</div>
        </div>
      </div>
    </InteractiveLab>
  );
}
