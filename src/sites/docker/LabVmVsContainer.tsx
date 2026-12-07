import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Cpu, Layers, Play, Server, Sparkles, Timer, Zap } from 'lucide-react';
import { InteractiveLab } from '../../components/LearningBlocks';

type RacePhase = 'idle' | 'running' | 'done';

interface LayerInfo {
  id: string;
  label: string;
  role: string;
  overhead: string;
}

const LAYER_EXPLANATIONS: Record<string, LayerInfo> = {
  hypervisor: {
    id: 'hypervisor',
    label: 'Hypervisor (KVM / VMware / Hyper-V)',
    role: 'Emulates virtual CPUs, virtual RAM, virtual NICs, and virtual disks so each VM believes it owns physical hardware.',
    overhead: '~150–300 MB + virtualization tax',
  },
  guestos: {
    id: 'guestos',
    label: 'Guest OS Kernel (Full Linux / Windows)',
    role: 'Every single VM boots its own complete kernel, systemd init, background daemons, and device drivers from scratch.',
    overhead: '~900–1,200 MB RAM per VM · 10–30s boot',
  },
  hostkernel: {
    id: 'hostkernel',
    label: 'Shared Host Linux Kernel',
    role: 'Already booted when the server turns on! Containers make syscalls straight to this single kernel using namespaces & cgroups.',
    overhead: '0 MB extra per container · 0 ms boot',
  },
  engine: {
    id: 'engine',
    label: 'Docker Engine (containerd + runc)',
    role: 'Thin runtime daemon that unpacks image layers and tells the Linux kernel to spawn isolated processes.',
    overhead: '~30 MB once for the entire host',
  },
  app: {
    id: 'app',
    label: 'App + Minimal Libraries',
    role: 'Only your compiled code and its exact runtime dependencies (e.g., Node, Python, Go binary). No redundant OS kernel.',
    overhead: '~12–24 MB RAM per container',
  },
};

const VM_STEPS = [
  { at: 8, label: 'Allocating virtual hardware (vCPU, vNIC)...', ram: 180 },
  { at: 28, label: 'Booting UEFI firmware & Guest Linux kernel...', ram: 560 },
  { at: 58, label: 'Starting Guest systemd, sshd, udev, cron...', ram: 980 },
  { at: 84, label: 'Loading Node.js runtime & app libraries...', ram: 1180 },
  { at: 100, label: 'VM Ready — Listening on :3000', ram: 1240 },
];

export function LabVmVsContainer() {
  const [phase, setPhase] = useState<RacePhase>('idle');
  const [appScale, setAppScale] = useState<1 | 3>(3);
  const [vmProgress, setVmProgress] = useState(0); // 0..100
  const [dockerProgress, setDockerProgress] = useState(0); // 0..100
  const [selectedLayer, setSelectedLayer] = useState<string>('hostkernel');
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
    const vmDurationMs = 3400; // visual time representing 18.4s real VM boot
    const dockerDurationMs = 260; // visual time representing 42ms container boot

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const nextDocker = Math.min(100, (elapsed / dockerDurationMs) * 100);
      const nextVm = Math.min(100, (elapsed / vmDurationMs) * 100);

      setDockerProgress(nextDocker);
      setVmProgress(nextVm);

      if (nextVm < 100) {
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

  // Derived simulated metrics
  const vmSimulatedSec = ((vmProgress / 100) * 18.4).toFixed(1);
  const dockerSimulatedMs = Math.round((dockerProgress / 100) * 42);

  const currentVmStep =
    [...VM_STEPS].reverse().find((s) => vmProgress >= s.at) ?? VM_STEPS[0];

  const vmRamTotal =
    phase === 'idle'
      ? 1240 * appScale
      : Math.round((vmProgress / 100) * 1240 * appScale);
  const dockerRamTotal =
    phase === 'idle'
      ? appScale === 3
        ? 48
        : 22
      : Math.round((dockerProgress / 100) * (appScale === 3 ? 48 : 22));

  const appsList =
    appScale === 3
      ? [
          { name: 'api', ms: 42, ram: 22, color: 'bg-sky-500' },
          { name: 'worker', ms: 36, ram: 16, color: 'bg-cyan-500' },
          { name: 'redis', ms: 29, ram: 10, color: 'bg-emerald-500' },
        ]
      : [{ name: 'api', ms: 42, ram: 22, color: 'bg-sky-500' }];

  const inspected = LAYER_EXPLANATIONS[selectedLayer] ?? LAYER_EXPLANATIONS.hostkernel;

  return (
    <InteractiveLab
      title="VM vs Container Architecture & Boot-Time Race"
      subtitle="Hit 'Run Boot Race' to watch a heavy Virtual Machine boot its Guest OS while 3 Docker containers share the Host Kernel and launch in milliseconds."
      badge="Lab 01 · Architecture"
      onReset={resetRace}
      controls={
        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-lg border border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-0.5 text-xs">
            <button
              type="button"
              onClick={() => {
                setAppScale(1);
                resetRace();
              }}
              className={`rounded-md px-2.5 py-1 font-semibold transition cursor-pointer ${
                appScale === 1
                  ? 'bg-sky-600 text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              1 App
            </button>
            <button
              type="button"
              onClick={() => {
                setAppScale(3);
                resetRace();
              }}
              className={`rounded-md px-2.5 py-1 font-semibold transition cursor-pointer ${
                appScale === 3
                  ? 'bg-sky-600 text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              3 Apps
            </button>
          </div>
          <button
            type="button"
            onClick={runRace}
            disabled={phase === 'running'}
            className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 disabled:opacity-60 px-3 py-1.5 text-xs font-bold text-white shadow-sm transition cursor-pointer"
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            {phase === 'running' ? 'Racing...' : 'Run Boot Race'}
          </button>
        </div>
      }
    >
      {/* Side-by-side stacks */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* LEFT: Traditional Virtual Machine Stack */}
        <div className="rounded-2xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col justify-between shadow-sm">
          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-500/15 text-amber-600 dark:text-amber-400">
                  <Server className="h-4 w-4" />
                </span>
                <div>
                  <div className="text-sm font-bold text-slate-900 dark:text-white">
                    Virtual Machine{appScale === 3 ? 's (×3)' : ''}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    Hardware-level virtualization
                  </div>
                </div>
              </div>
              <div className="text-right font-mono">
                <div className="inline-flex items-center gap-1 text-sm font-extrabold text-amber-600 dark:text-amber-400">
                  <Timer className="h-3.5 w-3.5" />
                  {phase === 'idle' ? '18.4 s' : `${vmSimulatedSec} s`}
                </div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400">
                  {vmRamTotal.toLocaleString()} MB RAM
                </div>
              </div>
            </div>

            {/* Boot progress bar */}
            <div className="mb-3.5">
              <div className="flex items-center justify-between text-[11px] mb-1">
                <span className="font-medium text-slate-600 dark:text-slate-300 truncate">
                  {phase === 'idle'
                    ? 'Waiting to boot Guest OS...'
                    : currentVmStep.label}
                </span>
                <span className="font-mono text-[10.5px] font-bold text-amber-600 dark:text-amber-400 shrink-0 ml-2">
                  {Math.round(vmProgress)}%
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-zinc-100 dark:bg-slate-800 overflow-hidden">
                <motion.div
                  className="h-full rounded-full bg-gradient-to-r from-amber-500 to-orange-500"
                  style={{ width: `${vmProgress}%` }}
                />
              </div>
            </div>

            {/* VM Architectural Layers */}
            <div className="space-y-2">
              <div
                className={`grid gap-2 ${appScale === 3 ? 'grid-cols-3' : 'grid-cols-1'}`}
              >
                {appsList.map((app) => {
                  const appActive = phase === 'idle' || vmProgress >= 84;
                  const osActive = phase === 'idle' || vmProgress >= 28;
                  return (
                    <div
                      key={app.name}
                      className="rounded-xl border border-amber-200/80 dark:border-amber-800/50 bg-amber-50/40 dark:bg-amber-950/20 p-2 space-y-1.5"
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedLayer('app')}
                        className={`w-full rounded-lg px-2 py-1.5 text-center transition cursor-pointer ${
                          appActive
                            ? 'bg-slate-800 dark:bg-slate-700 text-white'
                            : 'bg-zinc-200 dark:bg-slate-800 text-slate-400'
                        }`}
                      >
                        <div className="font-mono text-[11px] font-bold">{app.name}</div>
                        <div className="text-[9.5px] opacity-80">Bins/Libs</div>
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedLayer('guestos')}
                        className={`w-full rounded-lg border px-1.5 py-2.5 text-center transition cursor-pointer ${
                          selectedLayer === 'guestos'
                            ? 'ring-2 ring-amber-500'
                            : ''
                        } ${
                          osActive
                            ? 'border-amber-400/70 bg-amber-500/20 text-amber-950 dark:text-amber-200'
                            : 'border-zinc-200 dark:border-slate-700 bg-zinc-100 dark:bg-slate-800 text-slate-400'
                        }`}
                      >
                        <div className="font-mono text-[10px] font-bold leading-tight">
                          Guest OS
                        </div>
                        <div className="text-[9px] opacity-80 mt-0.5">~1.1 GB</div>
                      </button>
                    </div>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => setSelectedLayer('hypervisor')}
                className={`w-full rounded-xl border px-3 py-2 text-left flex items-center justify-between transition cursor-pointer ${
                  selectedLayer === 'hypervisor'
                    ? 'border-amber-500 bg-amber-500/15 ring-2 ring-amber-500/30'
                    : 'border-zinc-200 dark:border-slate-700 bg-zinc-100/90 dark:bg-slate-800/80 hover:border-amber-400'
                }`}
              >
                <span className="font-mono text-xs font-bold text-slate-800 dark:text-slate-100">
                  Hypervisor (KVM / ESXi)
                </span>
                <span className="font-mono text-[10px] text-amber-700 dark:text-amber-300">
                  Emulates Hardware
                </span>
              </button>

              <div className="rounded-xl bg-slate-900 dark:bg-slate-950 border border-slate-700 px-3 py-2 flex items-center justify-between text-white">
                <span className="font-mono text-[11px] font-semibold">Host OS + Physical Server</span>
                <Cpu className="h-3.5 w-3.5 text-slate-400" />
              </div>
            </div>
          </div>

          <div className="mt-3.5 pt-3 border-t border-zinc-100 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
            Every VM duplicates an entire OS kernel — like building a separate apartment tower for each tenant.
          </div>
        </div>

        {/* RIGHT: Docker Containers Stack */}
        <div className="rounded-2xl border border-sky-200/90 dark:border-sky-800/60 bg-white dark:bg-slate-900 p-4 flex flex-col justify-between shadow-sm ring-1 ring-sky-500/10">
          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-sky-500/15 text-sky-600 dark:text-sky-400">
                  <Layers className="h-4 w-4" />
                </span>
                <div>
                  <div className="text-sm font-bold text-slate-900 dark:text-white">
                    Docker Container{appScale === 3 ? 's (×3)' : ''}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    OS-level process isolation
                  </div>
                </div>
              </div>
              <div className="text-right font-mono">
                <div className="inline-flex items-center gap-1 text-sm font-extrabold text-emerald-600 dark:text-emerald-400">
                  <Zap className="h-3.5 w-3.5" />
                  {phase === 'idle' ? '42 ms' : `${dockerSimulatedMs} ms`}
                </div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400">
                  {dockerRamTotal} MB RAM
                </div>
              </div>
            </div>

            {/* Boot progress bar */}
            <div className="mb-3.5">
              <div className="flex items-center justify-between text-[11px] mb-1">
                <span className="font-medium text-slate-600 dark:text-slate-300 truncate">
                  {phase === 'idle'
                    ? 'Host Kernel already warm — ready to fork!'
                    : dockerProgress >= 100
                      ? `All ${appScale} container${appScale === 3 ? 's' : ''} RUNNING! (438× faster than VM)`
                      : 'Creating namespaces & spawning PID 1...'}
                </span>
                <span className="font-mono text-[10.5px] font-bold text-emerald-600 dark:text-emerald-400 shrink-0 ml-2">
                  {Math.round(dockerProgress)}%
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-zinc-100 dark:bg-slate-800 overflow-hidden">
                <motion.div
                  className="h-full rounded-full bg-gradient-to-r from-sky-500 to-emerald-500"
                  style={{ width: `${dockerProgress}%` }}
                />
              </div>
            </div>

            {/* Docker Architectural Layers */}
            <div className="space-y-2">
              <div
                className={`grid gap-2 ${appScale === 3 ? 'grid-cols-3' : 'grid-cols-1'}`}
              >
                {appsList.map((app) => {
                  const ready = phase === 'idle' || dockerProgress >= 95;
                  return (
                    <motion.button
                      key={app.name}
                      type="button"
                      onClick={() => setSelectedLayer('app')}
                      animate={
                        ready && phase !== 'idle'
                          ? { scale: [0.95, 1.03, 1] }
                          : { scale: 1 }
                      }
                      transition={{ duration: 0.25 }}
                      className={`rounded-xl border p-2.5 text-center transition cursor-pointer ${
                        ready
                          ? 'border-sky-300 dark:border-sky-600/60 bg-sky-50/70 dark:bg-sky-950/35'
                          : 'border-zinc-200 dark:border-slate-700 bg-zinc-100 dark:bg-slate-800 opacity-60'
                      }`}
                    >
                      <div className="flex items-center justify-center gap-1.5 mb-1">
                        <span
                          className={`h-2 w-2 rounded-full ${
                            ready ? 'bg-emerald-500' : 'bg-slate-400'
                          }`}
                        />
                        <span className="font-mono text-xs font-bold text-slate-900 dark:text-white">
                          {app.name}
                        </span>
                      </div>
                      <div className="font-mono text-[10px] text-sky-700 dark:text-sky-300">
                        {app.ram} MB · {app.ms}ms
                      </div>
                      <div className="mt-1 rounded bg-white/80 dark:bg-slate-900/70 px-1.5 py-0.5 text-[9.5px] font-mono text-slate-500 dark:text-slate-400">
                        Bins/Libs only
                      </div>
                    </motion.button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => setSelectedLayer('engine')}
                className={`w-full rounded-xl border px-3 py-2 text-left flex items-center justify-between transition cursor-pointer ${
                  selectedLayer === 'engine'
                    ? 'border-sky-500 bg-sky-500/15 ring-2 ring-sky-500/30'
                    : 'border-sky-200 dark:border-sky-800/60 bg-sky-50/60 dark:bg-sky-950/30 hover:border-sky-400'
                }`}
              >
                <span className="font-mono text-xs font-bold text-sky-950 dark:text-sky-200">
                  Docker Engine (containerd)
                </span>
                <span className="font-mono text-[10px] text-sky-700 dark:text-sky-300">
                  Zero Guest OS
                </span>
              </button>

              <button
                type="button"
                onClick={() => setSelectedLayer('hostkernel')}
                className={`w-full rounded-xl border px-3 py-2.5 text-left flex items-center justify-between transition cursor-pointer ${
                  selectedLayer === 'hostkernel'
                    ? 'border-emerald-500 bg-emerald-500/15 ring-2 ring-emerald-500/30'
                    : 'border-emerald-200 dark:border-emerald-800/60 bg-emerald-50/60 dark:bg-emerald-950/30 hover:border-emerald-400'
                }`}
              >
                <div>
                  <div className="font-mono text-xs font-bold text-emerald-950 dark:text-emerald-200">
                    Shared Host Linux Kernel
                  </div>
                  <div className="text-[10px] text-emerald-700 dark:text-emerald-400">
                    1 kernel serves all containers simultaneously
                  </div>
                </div>
                <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                  SHARED
                </span>
              </button>

              <div className="rounded-xl bg-slate-900 dark:bg-slate-950 border border-slate-700 px-3 py-2 flex items-center justify-between text-white">
                <span className="font-mono text-[11px] font-semibold">Physical / Cloud Server</span>
                <Cpu className="h-3.5 w-3.5 text-sky-400" />
              </div>
            </div>
          </div>

          <div className="mt-3.5 pt-3 border-t border-zinc-100 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
            Containers share the host’s kernel directly — like standardized apartments sharing one foundation, plumbing, and power grid.
          </div>
        </div>
      </div>

      {/* Live Memory Comparison Bar */}
      <div className="mt-5 rounded-xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-white">
            <Sparkles className="h-4 w-4 text-sky-500" />
            Memory Footprint Comparison ({appScale} App{appScale === 3 ? 's' : ''})
          </div>
          <span className="rounded-full bg-emerald-500/12 px-2.5 py-0.5 font-mono text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
            Containers save {Math.round((1 - (appScale === 3 ? 48 : 22) / (1240 * appScale)) * 1000) / 10}% RAM
          </span>
        </div>

        <div className="space-y-2.5">
          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="font-medium text-slate-600 dark:text-slate-300">
                {appScale} VM{appScale === 3 ? 's' : ''} (with Guest OS kernels)
              </span>
              <span className="font-mono font-bold text-amber-600 dark:text-amber-400">
                {vmRamTotal.toLocaleString()} MB
              </span>
            </div>
            <div className="h-3 w-full rounded-full bg-zinc-100 dark:bg-slate-800 overflow-hidden">
              <motion.div
                className="h-full rounded-full bg-gradient-to-r from-amber-500 to-orange-500"
                animate={{
                  width: `${Math.max(4, (vmRamTotal / (1240 * 3)) * 100)}%`,
                }}
                transition={{ duration: 0.2 }}
              />
            </div>
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="font-medium text-slate-600 dark:text-slate-300">
                {appScale} Docker Container{appScale === 3 ? 's' : ''} (Shared Host Kernel)
              </span>
              <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                {dockerRamTotal} MB
              </span>
            </div>
            <div className="h-3 w-full rounded-full bg-zinc-100 dark:bg-slate-800 overflow-hidden">
              <motion.div
                className="h-full rounded-full bg-gradient-to-r from-sky-500 to-emerald-500"
                animate={{
                  width: `${Math.max(2.5, (dockerRamTotal / (1240 * 3)) * 100)}%`,
                }}
                transition={{ duration: 0.2 }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Interactive Layer Inspector */}
      <div className="mt-4 rounded-xl border border-sky-200/80 dark:border-sky-800/50 bg-sky-50/60 dark:bg-sky-950/25 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-mono text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-sky-500/15 text-sky-700 dark:text-sky-300">
              Layer Inspector
            </span>
            <span className="text-xs font-bold text-slate-900 dark:text-white">
              {inspected.label}
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            {inspected.role}
          </p>
        </div>
        <div className="shrink-0 rounded-lg border border-sky-200 dark:border-sky-800/60 bg-white dark:bg-slate-900 px-3 py-1.5 font-mono text-[11px] font-semibold text-sky-700 dark:text-sky-300">
          {inspected.overhead}
        </div>
      </div>
    </InteractiveLab>
  );
}
