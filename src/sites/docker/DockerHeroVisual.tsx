import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Cpu, Layers, MemoryStick, Play, Plus, Square } from 'lucide-react';

interface HeroContainer {
  id: string;
  name: string;
  image: string;
  port: string;
  ramMb: number;
  baseCpu: number;
  bootMs: number;
  status: 'running' | 'stopped';
  color: string;
}

const INITIAL_CONTAINERS: HeroContainer[] = [
  {
    id: 'c-api',
    name: 'api',
    image: 'node:20-alpine',
    port: ':3000',
    ramMb: 24,
    baseCpu: 18,
    bootMs: 42,
    status: 'running',
    color: 'sky',
  },
  {
    id: 'c-worker',
    name: 'worker',
    image: 'go:1.22-scratch',
    port: 'queue',
    ramMb: 14,
    baseCpu: 11,
    bootMs: 28,
    status: 'running',
    color: 'cyan',
  },
  {
    id: 'c-redis',
    name: 'redis',
    image: 'redis:7-alpine',
    port: ':6379',
    ramMb: 10,
    baseCpu: 6,
    bootMs: 31,
    status: 'running',
    color: 'emerald',
  },
];

const EXTRA_TEMPLATES: Omit<HeroContainer, 'id' | 'status'>[] = [
  {
    name: 'nginx',
    image: 'nginx:alpine',
    port: ':80',
    ramMb: 8,
    baseCpu: 5,
    bootMs: 24,
    color: 'violet',
  },
  {
    name: 'otel-col',
    image: 'otel/collector',
    port: ':4317',
    ramMb: 19,
    baseCpu: 9,
    bootMs: 36,
    color: 'amber',
  },
];

const COLOR_STYLES: Record<string, { badge: string; bar: string; border: string; dot: string }> = {
  sky: {
    badge: 'bg-sky-500/15 text-sky-700 dark:text-sky-300',
    bar: 'bg-sky-500',
    border: 'border-sky-300/80 dark:border-sky-500/35',
    dot: 'bg-sky-500',
  },
  cyan: {
    badge: 'bg-cyan-500/15 text-cyan-700 dark:text-cyan-300',
    bar: 'bg-cyan-500',
    border: 'border-cyan-300/80 dark:border-cyan-500/35',
    dot: 'bg-cyan-500',
  },
  emerald: {
    badge: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
    bar: 'bg-emerald-500',
    border: 'border-emerald-300/80 dark:border-emerald-500/35',
    dot: 'bg-emerald-500',
  },
  violet: {
    badge: 'bg-violet-500/15 text-violet-700 dark:text-violet-300',
    bar: 'bg-violet-500',
    border: 'border-violet-300/80 dark:border-violet-500/35',
    dot: 'bg-violet-500',
  },
  amber: {
    badge: 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
    bar: 'bg-amber-500',
    border: 'border-amber-300/80 dark:border-amber-500/35',
    dot: 'bg-amber-500',
  },
};

export function DockerHeroVisual() {
  const [containers, setContainers] = useState<HeroContainer[]>(INITIAL_CONTAINERS);
  const [tick, setTick] = useState(0);
  const [nextExtraIdx, setNextExtraIdx] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => {
      setTick((t) => t + 1);
    }, 1100);
    return () => window.clearInterval(id);
  }, []);

  const runningContainers = containers.filter((c) => c.status === 'running');
  const totalRam = runningContainers.reduce((acc, c) => acc + c.ramMb, 0);

  const getLiveCpu = (c: HeroContainer, idx: number) => {
    if (c.status !== 'running') return 0;
    const wave = Math.round(Math.sin(tick * 1.1 + idx * 1.9) * 6 + Math.cos(tick * 0.7 + idx) * 3);
    return Math.max(2, Math.min(48, c.baseCpu + wave));
  };

  const totalCpu = containers.reduce((acc, c, idx) => acc + getLiveCpu(c, idx), 0);

  const handleSpawn = () => {
    const stopped = containers.find((c) => c.status === 'stopped');
    if (stopped) {
      setContainers((prev) =>
        prev.map((c) => (c.id === stopped.id ? { ...c, status: 'running' } : c)),
      );
      return;
    }
    if (containers.length >= 5) return;
    const tpl = EXTRA_TEMPLATES[nextExtraIdx % EXTRA_TEMPLATES.length];
    const newContainer: HeroContainer = {
      ...tpl,
      id: `c-${tpl.name}-${Date.now()}`,
      status: 'running',
    };
    setContainers((prev) => [...prev, newContainer]);
    setNextExtraIdx((i) => i + 1);
  };

  const handleToggleContainer = (id: string) => {
    setContainers((prev) =>
      prev.map((c) =>
        c.id === id ? { ...c, status: c.status === 'running' ? 'stopped' : 'running' } : c,
      ),
    );
  };

  const handleStopLast = () => {
    const running = [...containers].reverse().find((c) => c.status === 'running');
    if (!running) return;
    if (containers.length > 3) {
      setContainers((prev) => prev.filter((c) => c.id !== running.id));
    } else {
      handleToggleContainer(running.id);
    }
  };

  const canSpawn = containers.length < 5 || containers.some((c) => c.status === 'stopped');

  return (
    <div className="relative rounded-2xl border border-zinc-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 p-4 sm:p-5 shadow-xl shadow-sky-900/5 dark:shadow-black/40">
      {/* Header bar */}
      <div className="flex items-center justify-between gap-2 pb-3 mb-3.5 border-b border-zinc-100 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <span className="relative flex h-2.5 w-2.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-sky-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-sky-500" />
          </span>
          <span className="font-mono text-xs font-bold text-slate-800 dark:text-slate-100">
            docker-host-01
          </span>
          <span className="rounded-md bg-sky-500/12 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-sky-700 dark:text-sky-300">
            {runningContainers.length}/{containers.length} UP
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleSpawn}
            disabled={!canSpawn}
            className="inline-flex items-center gap-1 rounded-lg bg-sky-600 hover:bg-sky-500 disabled:opacity-40 disabled:cursor-not-allowed px-2.5 py-1 text-[11px] font-bold text-white transition cursor-pointer"
          >
            <Plus className="h-3 w-3" />
            Spawn
          </button>
          <button
            type="button"
            onClick={handleStopLast}
            disabled={runningContainers.length === 0}
            className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 dark:border-slate-700 bg-zinc-50 dark:bg-slate-800 hover:bg-zinc-100 dark:hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed px-2.5 py-1 text-[11px] font-semibold text-slate-700 dark:text-slate-200 transition cursor-pointer"
          >
            <Square className="h-2.5 w-2.5 fill-current" />
            Stop
          </button>
        </div>
      </div>

      {/* Containers grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        <AnimatePresence mode="popLayout">
          {containers.map((c, idx) => {
            const style = COLOR_STYLES[c.color] ?? COLOR_STYLES.sky;
            const liveCpu = getLiveCpu(c, idx);
            const isRunning = c.status === 'running';

            return (
              <motion.div
                key={c.id}
                layout
                initial={{ opacity: 0, scale: 0.88, y: -8 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.85, y: 6 }}
                transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                onClick={() => handleToggleContainer(c.id)}
                title="Click to start/stop container"
                className={`group relative rounded-xl border p-2.5 transition cursor-pointer ${
                  isRunning
                    ? `bg-zinc-50/80 dark:bg-slate-950/75 ${style.border}`
                    : 'bg-zinc-100/70 dark:bg-slate-950/30 border-dashed border-zinc-300 dark:border-slate-700 opacity-65'
                }`}
              >
                <div className="flex items-center justify-between gap-1 mb-1">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span
                      className={`h-2 w-2 rounded-full shrink-0 ${
                        isRunning ? `${style.dot} animate-pulse` : 'bg-slate-400'
                      }`}
                    />
                    <span className="font-mono text-xs font-bold text-slate-900 dark:text-white truncate">
                      {c.name}
                    </span>
                  </div>
                  <span className="font-mono text-[9.5px] text-slate-400 dark:text-slate-500">
                    {isRunning ? `${c.bootMs}ms` : 'exited'}
                  </span>
                </div>

                <div className="font-mono text-[10px] text-slate-500 dark:text-slate-400 truncate mb-2">
                  {c.image}
                </div>

                {/* Live CPU + RAM mini bars */}
                <div className="space-y-1.5">
                  <div>
                    <div className="flex items-center justify-between text-[9.5px] font-mono text-slate-500 dark:text-slate-400 mb-0.5">
                      <span>CPU</span>
                      <span>{liveCpu}%</span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-zinc-200 dark:bg-slate-800 overflow-hidden">
                      <motion.div
                        className={`h-full rounded-full ${isRunning ? style.bar : 'bg-slate-400'}`}
                        animate={{ width: `${Math.min(100, liveCpu * 2)}%` }}
                        transition={{ duration: 0.45 }}
                      />
                    </div>
                  </div>
                  <div>
                    <div className="flex items-center justify-between text-[9.5px] font-mono text-slate-500 dark:text-slate-400 mb-0.5">
                      <span>RAM</span>
                      <span>{isRunning ? `${c.ramMb}MB` : '0MB'}</span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-zinc-200 dark:bg-slate-800 overflow-hidden">
                      <motion.div
                        className={`h-full rounded-full ${isRunning ? 'bg-slate-700 dark:bg-slate-300' : 'bg-slate-400'}`}
                        animate={{ width: isRunning ? `${Math.min(100, (c.ramMb / 32) * 100)}%` : '0%' }}
                        transition={{ duration: 0.45 }}
                      />
                    </div>
                  </div>
                </div>

                {/* Hover mini play/stop hint */}
                <div className="mt-2 pt-1.5 border-t border-zinc-200/70 dark:border-slate-800 flex items-center justify-between text-[9.5px] font-mono text-slate-400">
                  <span>{c.port}</span>
                  <span className="inline-flex items-center gap-0.5 text-sky-600 dark:text-sky-400 font-semibold">
                    {isRunning ? (
                      <>
                        <Square className="h-2 w-2 fill-current" /> stop
                      </>
                    ) : (
                      <>
                        <Play className="h-2 w-2 fill-current" /> start
                      </>
                    )}
                  </span>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      {/* Animated syscall conduit SVG */}
      <div className="relative h-7 flex items-center justify-center overflow-hidden my-1">
        <svg className="w-full h-7" viewBox="0 0 360 28" preserveAspectRatio="none">
          {[65, 180, 295].map((x, i) => (
            <g key={x}>
              <line
                x1={x}
                y1={2}
                x2={x}
                y2={26}
                className="stroke-sky-400/50 dark:stroke-sky-400/40"
                strokeWidth={1.5}
                strokeDasharray="3 4"
              />
              {runningContainers.length > 0 && (
                <motion.circle
                  cx={x}
                  r={2.5}
                  className="fill-sky-500 dark:fill-sky-400"
                  animate={{ cy: [3, 25, 3] }}
                  transition={{
                    duration: 1.5,
                    delay: i * 0.35,
                    repeat: Infinity,
                    ease: 'easeInOut',
                  }}
                />
              )}
            </g>
          ))}
        </svg>
        <span className="absolute rounded-full bg-white dark:bg-slate-900 border border-zinc-200 dark:border-slate-700 px-2 py-0.5 font-mono text-[9.5px] text-slate-500 dark:text-slate-400">
          namespaces + cgroups v2
        </span>
      </div>

      {/* Shared Docker Engine + Linux Host Kernel */}
      <div className="space-y-2">
        <div className="rounded-xl border border-sky-200/80 dark:border-sky-800/60 bg-sky-50/80 dark:bg-sky-950/35 px-3 py-2 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Layers className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
            <span className="font-mono text-[11px] font-bold text-sky-900 dark:text-sky-200">
              Docker Engine (containerd + runc)
            </span>
          </div>
          <span className="font-mono text-[10px] text-sky-700 dark:text-sky-300">OCI Runtime</span>
        </div>

        <div className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-900 dark:bg-slate-950 px-3.5 py-2.5 text-white">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Cpu className="h-4 w-4 text-sky-400" />
              <div>
                <div className="font-mono text-xs font-bold">Shared Linux Host Kernel 6.8</div>
                <div className="text-[10px] text-slate-400">
                  1 kernel · Zero guest OS bloat · Instant syscalls
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2.5 font-mono text-[11px] shrink-0">
              <span className="inline-flex items-center gap-1 text-sky-300">
                <Cpu className="h-3 w-3" /> {totalCpu}%
              </span>
              <span className="inline-flex items-center gap-1 text-emerald-300">
                <MemoryStick className="h-3 w-3" /> {totalRam}MB
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-2.5 text-center text-[11px] text-slate-500 dark:text-slate-400">
        Click any container card or <strong className="text-slate-700 dark:text-slate-200">+ Spawn</strong> to see live isolation on one kernel.
      </div>
    </div>
  );
}
