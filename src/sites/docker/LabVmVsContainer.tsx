import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Layers, Play, Server, Zap } from 'lucide-react';
import { InteractiveLab } from '../../components/LearningBlocks';

type RacePhase = 'idle' | 'running' | 'done';

const APPS = [
  { name: 'API', ram: 22, dot: 'bg-sky-500' },
  { name: 'Worker', ram: 16, dot: 'bg-cyan-500' },
  { name: 'Cache', ram: 10, dot: 'bg-emerald-500' },
] as const;

const VM_TOTAL_SEC = 18.4;
const VM_TOTAL_RAM_MB = 3720;
const DOCKER_TOTAL_MS = 42;
const DOCKER_TOTAL_RAM_MB = 48;

function getVmStatus(phase: RacePhase, progress: number): string {
  if (phase === 'idle') return 'Ready to boot 3 separate Guest OS kernels';
  if (progress < 25) return 'Allocating virtual CPUs, memory, and disks…';
  if (progress < 62) return 'Booting 3 full Guest Linux kernels…';
  if (progress < 88) return 'Starting systemd, drivers, and background services…';
  if (progress < 100) return 'Loading application runtimes…';
  return 'All 3 Virtual Machines ready';
}

function getDockerStatus(phase: RacePhase, progress: number): string {
  if (phase === 'idle') return 'Host kernel already running — ready to launch';
  if (progress < 100) return 'Creating Linux namespaces and starting apps…';
  return 'All 3 containers live and serving traffic';
}

export function LabVmVsContainer() {
  const [phase, setPhase] = useState<RacePhase>('idle');
  const [vmProgress, setVmProgress] = useState(0);
  const [dockerProgress, setDockerProgress] = useState(0);
  const rafRef = useRef<number | null>(null);

  const stopAnimation = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  };

  useEffect(() => {
    return () => stopAnimation();
  }, []);

  const runRace = () => {
    stopAnimation();
    setPhase('running');
    setVmProgress(0);
    setDockerProgress(0);

    const startTime = performance.now();
    const vmDurationMs = 3400;
    const dockerDurationMs = 320;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const rawDocker = Math.min(1, elapsed / dockerDurationMs);
      const easedDocker = 1 - Math.pow(1 - rawDocker, 3);
      const rawVm = Math.min(1, elapsed / vmDurationMs);

      setDockerProgress(easedDocker * 100);
      setVmProgress(rawVm * 100);

      if (rawVm < 1) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        setPhase('done');
        rafRef.current = null;
      }
    };

    rafRef.current = requestAnimationFrame(tick);
  };

  const resetRace = () => {
    stopAnimation();
    setPhase('idle');
    setVmProgress(0);
    setDockerProgress(0);
  };

  const vmDisplaySec =
    phase === 'idle' ? VM_TOTAL_SEC.toFixed(1) : ((vmProgress / 100) * VM_TOTAL_SEC).toFixed(1);
  const vmDisplayRam =
    phase === 'idle'
      ? VM_TOTAL_RAM_MB
      : Math.round((vmProgress / 100) * VM_TOTAL_RAM_MB);

  const dockerDisplayMs =
    phase === 'idle'
      ? DOCKER_TOTAL_MS
      : Math.round((dockerProgress / 100) * DOCKER_TOTAL_MS);
  const dockerDisplayRam =
    phase === 'idle'
      ? DOCKER_TOTAL_RAM_MB
      : Math.round((dockerProgress / 100) * DOCKER_TOTAL_RAM_MB);

  const dockerFinished = dockerProgress >= 99.5;
  const vmOsReady = phase === 'idle' || vmProgress >= 32;
  const vmAppsReady = phase === 'idle' || vmProgress >= 88;
  const dockerAppsReady = phase === 'idle' || dockerFinished;

  const takeawayText =
    phase === 'idle'
      ? 'Run the boot race to watch three apps start on separate Virtual Machines versus sharing one Linux kernel in Docker.'
      : phase === 'running' && dockerFinished
        ? 'All 3 Docker containers are already live in 42 ms while the Virtual Machines are still booting three duplicate Guest OS kernels.'
        : phase === 'running'
          ? 'Both stacks are launching the exact same three apps — watch how quickly containers come online.'
          : 'Same three apps, 438× faster startup and 98.7% less RAM — Docker skips booting duplicate operating systems by sharing the host Linux kernel.';

  return (
    <InteractiveLab
      title="Virtual Machines vs Docker Containers"
      subtitle="Compare how three identical apps boot when each needs a full Guest OS versus sharing one host Linux kernel."
      onReset={resetRace}
      controls={
        <button
          type="button"
          onClick={runRace}
          disabled={phase === 'running'}
          className="inline-flex items-center gap-2 rounded-full bg-zinc-950 hover:bg-zinc-800 dark:bg-white dark:hover:bg-zinc-200 disabled:opacity-55 px-5 py-2 text-sm font-semibold text-white dark:text-zinc-950 shadow-sm transition cursor-pointer disabled:cursor-not-allowed"
        >
          <Play className="h-4 w-4 fill-current" />
          {phase === 'running' ? 'Racing…' : phase === 'done' ? 'Run Boot Race Again' : 'Run Boot Race'}
        </button>
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* LEFT: Virtual Machines */}
        <div className="rounded-3xl bg-white dark:bg-[#151821] border border-zinc-900/8 dark:border-white/10 p-6 sm:p-8 shadow-[0_1px_2px_rgba(15,23,42,0.03),0_18px_42px_-26px_rgba(15,23,42,0.14)] flex flex-col justify-between gap-6">
          <div>
            {/* Card Header */}
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-amber-500/12 text-amber-600 dark:text-amber-400">
                  <Server className="h-5 w-5" />
                </span>
                <div>
                  <h4 className="text-lg font-semibold tracking-tight text-zinc-950 dark:text-zinc-50 leading-snug">
                    Virtual Machines
                  </h4>
                  <p className="text-sm text-zinc-500 dark:text-zinc-400">
                    3 apps · 3 separate Guest OS kernels
                  </p>
                </div>
              </div>

              <span
                className={`shrink-0 rounded-full px-3 py-1 text-sm font-medium transition-colors ${
                  phase === 'done'
                    ? 'bg-amber-500/12 text-amber-700 dark:text-amber-300'
                    : phase === 'running'
                      ? 'bg-amber-500/10 text-amber-700 dark:text-amber-300'
                      : 'bg-zinc-100 dark:bg-white/6 text-zinc-600 dark:text-zinc-400'
                }`}
              >
                {phase === 'idle' ? 'Standby' : phase === 'running' ? 'Booting' : 'Ready'}
              </span>
            </div>

            {/* Giant Headline Stat */}
            <div className="mt-6 flex flex-wrap items-baseline gap-x-3 gap-y-1 font-mono tabular-nums">
              <span className="text-2xl sm:text-3xl font-bold tracking-tight text-amber-600 dark:text-amber-400">
                {vmDisplaySec}s
              </span>
              <span className="text-lg text-zinc-300 dark:text-zinc-600" aria-hidden="true">
                ·
              </span>
              <span className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
                {vmDisplayRam.toLocaleString()} MB
              </span>
            </div>

            {/* Silky Progress Bar */}
            <div className="mt-4">
              <div className="flex items-center justify-between gap-2 text-sm mb-2">
                <span className="text-zinc-600 dark:text-zinc-400 truncate">
                  {getVmStatus(phase, vmProgress)}
                </span>
                <span className="font-mono text-sm font-semibold text-amber-600 dark:text-amber-400 shrink-0 tabular-nums">
                  {Math.round(vmProgress)}%
                </span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-zinc-100 dark:bg-white/8 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-amber-500 to-orange-500 transition-[width] duration-75 ease-linear"
                  style={{ width: `${vmProgress}%` }}
                />
              </div>
            </div>
          </div>

          {/* Sculptural Architectural Stack */}
          <div className="space-y-3">
            {/* 3 Apps each carrying a heavy Guest OS */}
            <div className="grid grid-cols-3 gap-2.5">
              {APPS.map((app) => (
                <div key={app.name} className="flex flex-col gap-2">
                  <motion.div
                    animate={{
                      opacity: vmAppsReady ? 1 : 0.45,
                      y: vmAppsReady && phase !== 'idle' ? 0 : 2,
                    }}
                    transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] as const }}
                    className="rounded-2xl border border-zinc-900/8 dark:border-white/10 bg-zinc-50/90 dark:bg-white/[0.04] px-3 py-3 text-center"
                  >
                    <div className="flex items-center justify-center gap-1.5">
                      <span
                        className={`h-2 w-2 rounded-full transition-colors duration-300 ${
                          vmAppsReady ? 'bg-amber-500' : 'bg-zinc-300 dark:bg-zinc-600'
                        }`}
                      />
                      <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                        {app.name}
                      </span>
                    </div>
                  </motion.div>

                  <motion.div
                    animate={{ opacity: vmOsReady ? 1 : 0.45 }}
                    transition={{ duration: 0.3 }}
                    className="rounded-2xl border border-amber-500/25 bg-amber-50/85 dark:bg-amber-500/12 px-2.5 py-5 text-center"
                  >
                    <div className="text-sm font-semibold text-amber-950 dark:text-amber-200 leading-tight">
                      Guest OS
                    </div>
                    <div className="mt-1 font-mono text-sm text-amber-700 dark:text-amber-300">
                      1.2 GB
                    </div>
                  </motion.div>
                </div>
              ))}
            </div>

            {/* Hypervisor Layer */}
            <div className="rounded-2xl border border-zinc-900/8 dark:border-white/10 bg-zinc-50/90 dark:bg-white/[0.04] px-4 py-3 flex items-center justify-between gap-2">
              <span className="text-sm font-semibold text-zinc-800 dark:text-zinc-200">
                Hypervisor
              </span>
              <span className="text-sm text-zinc-500 dark:text-zinc-400">
                Virtualizes hardware
              </span>
            </div>

            {/* Physical Server Foundation */}
            <div className="rounded-2xl border border-zinc-900/8 dark:border-white/10 bg-zinc-100/80 dark:bg-white/[0.07] px-4 py-3 flex items-center justify-between gap-2">
              <span className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
                Physical Server
              </span>
              <span className="font-mono text-sm text-zinc-500 dark:text-zinc-400">
                CPU · RAM · Disk
              </span>
            </div>
          </div>
        </div>

        {/* RIGHT: Docker Containers */}
        <div
          className={`rounded-3xl bg-white dark:bg-[#151821] border p-6 sm:p-8 shadow-[0_1px_2px_rgba(15,23,42,0.03),0_18px_42px_-26px_rgba(15,23,42,0.14)] flex flex-col justify-between gap-6 transition-colors duration-300 ${
            dockerFinished && phase !== 'idle'
              ? 'border-emerald-500/35 dark:border-emerald-400/30'
              : 'border-sky-500/20 dark:border-sky-400/20'
          }`}
        >
          <div>
            {/* Card Header */}
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-sky-500/12 text-sky-600 dark:text-sky-400">
                  <Layers className="h-5 w-5" />
                </span>
                <div>
                  <h4 className="text-lg font-semibold tracking-tight text-zinc-950 dark:text-zinc-50 leading-snug">
                    Docker Containers
                  </h4>
                  <p className="text-sm text-zinc-500 dark:text-zinc-400">
                    3 apps · 1 Shared Linux Kernel
                  </p>
                </div>
              </div>

              <span
                className={`shrink-0 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-semibold transition-colors ${
                  dockerFinished && phase !== 'idle'
                    ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300'
                    : 'bg-sky-500/10 text-sky-700 dark:text-sky-300'
                }`}
              >
                {dockerFinished && phase !== 'idle' ? (
                  <>
                    <Zap className="h-3.5 w-3.5" />
                    438× faster
                  </>
                ) : phase === 'running' ? (
                  'Launching'
                ) : (
                  'Standby'
                )}
              </span>
            </div>

            {/* Giant Headline Stat */}
            <div className="mt-6 flex flex-wrap items-baseline gap-x-3 gap-y-1 font-mono tabular-nums">
              <span className="text-2xl sm:text-3xl font-bold tracking-tight text-emerald-600 dark:text-emerald-400">
                {dockerDisplayMs} ms
              </span>
              <span className="text-lg text-zinc-300 dark:text-zinc-600" aria-hidden="true">
                ·
              </span>
              <span className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
                {dockerDisplayRam} MB
              </span>
            </div>

            {/* Silky Progress Bar */}
            <div className="mt-4">
              <div className="flex items-center justify-between gap-2 text-sm mb-2">
                <span className="text-zinc-600 dark:text-zinc-400 truncate">
                  {getDockerStatus(phase, dockerProgress)}
                </span>
                <span className="font-mono text-sm font-semibold text-emerald-600 dark:text-emerald-400 shrink-0 tabular-nums">
                  {Math.round(dockerProgress)}%
                </span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-zinc-100 dark:bg-white/8 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-sky-500 to-emerald-500 transition-[width] duration-75 ease-out"
                  style={{ width: `${dockerProgress}%` }}
                />
              </div>
            </div>
          </div>

          {/* Sculptural Architectural Stack */}
          <div className="space-y-3">
            {/* 3 Ultra-Light App Containers (no Guest OS!) */}
            <div className="grid grid-cols-3 gap-2.5">
              {APPS.map((app) => (
                <motion.div
                  key={app.name}
                  animate={{
                    opacity: dockerAppsReady ? 1 : 0.5,
                    scale: dockerFinished && phase !== 'idle' ? 1 : 0.99,
                  }}
                  transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] as const }}
                  className="rounded-2xl border border-sky-500/25 bg-sky-50/75 dark:bg-sky-500/10 px-3 py-4 text-center"
                >
                  <div className="flex items-center justify-center gap-1.5">
                    <span
                      className={`h-2 w-2 rounded-full transition-colors duration-300 ${
                        dockerAppsReady ? app.dot : 'bg-zinc-300 dark:bg-zinc-600'
                      }`}
                    />
                    <span className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">
                      {app.name}
                    </span>
                  </div>
                  <div className="mt-1.5 font-mono text-sm text-sky-700 dark:text-sky-300">
                    {app.ram} MB
                  </div>
                </motion.div>
              ))}
            </div>

            {/* Thin Docker Engine */}
            <div className="rounded-2xl border border-sky-500/20 bg-sky-50/45 dark:bg-sky-500/[0.06] px-4 py-3 flex items-center justify-between gap-2">
              <span className="text-sm font-semibold text-sky-950 dark:text-sky-200">
                Docker Engine
              </span>
              <span className="text-sm text-sky-700 dark:text-sky-300">
                Zero Guest OS
              </span>
            </div>

            {/* Shared Host Linux Kernel */}
            <div className="rounded-2xl border border-emerald-500/25 bg-gradient-to-r from-sky-50/90 to-emerald-50/90 dark:from-sky-500/14 dark:to-emerald-500/14 px-4 py-3.5 flex items-center justify-between gap-2">
              <span className="text-sm font-semibold text-emerald-950 dark:text-emerald-200">
                Shared Linux Kernel
              </span>
              <span className="font-mono text-sm font-semibold text-emerald-700 dark:text-emerald-300">
                1 kernel · 0 ms
              </span>
            </div>

            {/* Physical Server Foundation */}
            <div className="rounded-2xl border border-zinc-900/8 dark:border-white/10 bg-zinc-100/80 dark:bg-white/[0.07] px-4 py-3 flex items-center justify-between gap-2">
              <span className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
                Physical Server
              </span>
              <span className="font-mono text-sm text-zinc-500 dark:text-zinc-400">
                CPU · RAM · Disk
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Single Crisp Plain-English Takeaway Bar */}
      <div className="mt-6 rounded-2xl bg-white dark:bg-[#151821] border border-zinc-900/8 dark:border-white/10 px-6 py-4 shadow-[0_6px_20px_-14px_rgba(15,23,42,0.14)] flex flex-wrap items-center justify-between gap-4">
        <p className="text-sm sm:text-base text-zinc-700 dark:text-zinc-300 leading-relaxed max-w-2xl">
          {takeawayText}
        </p>
        <div className="flex items-center gap-3 shrink-0">
          <span className="rounded-full bg-emerald-500/12 px-3.5 py-1.5 font-mono text-sm font-semibold text-emerald-700 dark:text-emerald-300">
            98.7% less RAM
          </span>
        </div>
      </div>
    </InteractiveLab>
  );
}
