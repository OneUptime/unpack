import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Cpu, HardDrive, Play, Shield, Terminal } from 'lucide-react';

type PulseStage = 'idle' | 'user-to-kernel' | 'kernel-to-disk' | 'disk-to-kernel' | 'kernel-to-user' | 'done';

const STAGE_INFO: Record<
  PulseStage,
  {
    label: string;
    detail: string;
    activeNode: 'user' | 'kernel' | 'disk' | null;
    packetPercent: number;
    returning: boolean;
  }
> = {
  idle: {
    label: 'Ready',
    detail: 'Click above to watch a syscall cross Ring 3 → Ring 0 → Disk & back.',
    activeNode: null,
    packetPercent: 0,
    returning: false,
  },
  'user-to-kernel': {
    label: 'Ring 3 → Trap',
    detail: 'openat(AT_FDCWD, "/etc/hosts", O_RDONLY) triggers CPU syscall trap',
    activeNode: 'user',
    packetPercent: 25,
    returning: false,
  },
  'kernel-to-disk': {
    label: 'Ring 0 · VFS',
    detail: 'Kernel VFS resolves inode #131084 & checks Page Cache / NVMe block',
    activeNode: 'kernel',
    packetPercent: 75,
    returning: false,
  },
  'disk-to-kernel': {
    label: 'Disk / Cache Hit',
    detail: 'read(3, buf, 4096) returns 64 bytes from clean Page Cache (0.4 µs)',
    activeNode: 'disk',
    packetPercent: 85,
    returning: true,
  },
  'kernel-to-user': {
    label: 'sysret → Ring 3',
    detail: 'write(1, "127.0.0.1 localhost\\n...", 64) prints to stdout & closes fd 3',
    activeNode: 'kernel',
    packetPercent: 30,
    returning: true,
  },
  done: {
    label: '127.0.0.1 localhost',
    detail: 'Completed in 4 syscalls (openat, fstat, read, write) · 18 µs total',
    activeNode: 'user',
    packetPercent: 6,
    returning: true,
  },
};

export function LinuxHeroMonitor() {
  const [cores, setCores] = useState<number[]>([28, 44, 19, 34]);
  const [stage, setStage] = useState<PulseStage>('idle');
  const [runCount, setRunCount] = useState<number>(0);
  const timersRef = useRef<number[]>([]);

  const clearTimers = () => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  };

  // Gentle live CPU jitter
  useEffect(() => {
    const interval = window.setInterval(() => {
      setCores((prev) =>
        prev.map((val, idx) => {
          const base = [24, 42, 18, 31][idx] ?? 25;
          const delta = Math.round((Math.random() - 0.5) * 14);
          return Math.max(6, Math.min(82, Math.round(val * 0.5 + (base + delta) * 0.5)));
        }),
      );
    }, 1500);
    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    return () => clearTimers();
  }, []);

  const runCatSyscall = () => {
    clearTimers();
    setRunCount((c) => c + 1);
    setStage('user-to-kernel');
    setCores((prev) => [Math.min(92, prev[0] + 32), Math.min(88, prev[1] + 22), prev[2], prev[3]]);

    const schedule = (next: PulseStage, delay: number) => {
      const id = window.setTimeout(() => setStage(next), delay);
      timersRef.current.push(id);
    };

    schedule('kernel-to-disk', 550);
    schedule('disk-to-kernel', 1150);
    schedule('kernel-to-user', 1750);
    schedule('done', 2350);
  };

  const isRunning =
    stage === 'user-to-kernel' ||
    stage === 'kernel-to-disk' ||
    stage === 'disk-to-kernel' ||
    stage === 'kernel-to-user';

  const info = STAGE_INFO[stage];

  const processes = [
    { pid: 1, cmd: 'systemd', state: 'S', cpu: '0.1%', mem: '0.3%' },
    { pid: 412, cmd: 'nginx: worker', state: 'S', cpu: '2.4%', mem: '1.8%' },
    { pid: 889, cmd: 'node-api', state: 'R', cpu: `${Math.round(cores[1] * 0.6)}.2%`, mem: '14.6%' },
    ...(isRunning
      ? [{ pid: 2048 + runCount, cmd: 'cat /etc/hosts', state: 'R', cpu: '11.4%', mem: '0.1%' }]
      : []),
  ];

  // 16 GB RAM breakdown: 4.8 GB App RSS, 7.6 GB Page Cache (+0.2 when cached), 3.6 GB Free
  const appGb = 4.8;
  const cacheGb = stage === 'done' || stage === 'disk-to-kernel' ? 7.8 : 7.4;
  const freeGb = +(16 - appGb - cacheGb).toFixed(1);

  return (
    <div className="rounded-2xl border border-zinc-200/90 dark:border-slate-800 bg-white dark:bg-slate-900/95 shadow-[0_16px_48px_rgba(15,23,42,0.1)] dark:shadow-[0_20px_60px_rgba(0,0,0,0.55)] overflow-hidden">
      {/* Window Header */}
      <div className="flex items-center justify-between gap-2 border-b border-zinc-200/80 dark:border-slate-800 bg-zinc-50 dark:bg-slate-950/90 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-400/90" />
            <span className="h-2.5 w-2.5 rounded-full bg-amber-400/90" />
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/90" />
          </div>
          <span className="ml-1 font-mono text-[11px] font-semibold text-slate-600 dark:text-slate-300">
            linux-prod-01 · 6.8.0-lts
          </span>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/12 border border-emerald-500/25 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
          LIVE
        </span>
      </div>

      <div className="p-4 space-y-4">
        {/* CPU Cores Grid */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              <Cpu className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
              CPU Cores (4 vCPU)
            </span>
            <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
              load: 0.84, 0.72, 0.61
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {cores.map((pct, i) => (
              <div
                key={i}
                className="rounded-lg border border-zinc-200/80 dark:border-slate-800 bg-zinc-50/70 dark:bg-slate-950/60 px-2.5 py-1.5"
              >
                <div className="flex items-center justify-between font-mono text-[10.5px] mb-1">
                  <span className="text-slate-500 dark:text-slate-400">CPU{i}</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200">{pct}%</span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-zinc-200 dark:bg-slate-800 overflow-hidden">
                  <motion.div
                    className="h-full rounded-full"
                    animate={{ width: `${pct}%` }}
                    transition={{ type: 'spring', stiffness: 120, damping: 20 }}
                    style={{
                      background:
                        pct > 65
                          ? 'linear-gradient(90deg, #f59e0b, #ef4444)'
                          : 'linear-gradient(90deg, #d97706, #fbbf24)',
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Memory vs Page Cache */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              RAM (16 GB) · App vs Page Cache
            </span>
            <span className="font-mono text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
              {(cacheGb + freeGb).toFixed(1)} GB avail
            </span>
          </div>
          <div className="h-3 w-full rounded-full bg-zinc-200 dark:bg-slate-800 overflow-hidden flex">
            <motion.div
              className="h-full bg-amber-500"
              animate={{ width: `${(appGb / 16) * 100}%` }}
              transition={{ duration: 0.35 }}
              title="App RSS"
            />
            <motion.div
              className="h-full bg-emerald-500/85"
              animate={{ width: `${(cacheGb / 16) * 100}%` }}
              transition={{ duration: 0.35 }}
              title="Page Cache (Reclaimable)"
            />
          </div>
          <div className="mt-1.5 flex flex-wrap items-center gap-3 font-mono text-[10px] text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1">
              <span className="h-2 w-2 rounded-xs bg-amber-500" />
              App RSS {appGb}G
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2 w-2 rounded-xs bg-emerald-500" />
              Page Cache {cacheGb}G
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2 w-2 rounded-xs bg-zinc-300 dark:bg-slate-700" />
              Free {freeGb}G
            </span>
          </div>
        </div>

        {/* Mini Process Table */}
        <div className="rounded-xl border border-zinc-200/80 dark:border-slate-800 bg-zinc-50/70 dark:bg-slate-950/60 overflow-hidden">
          <div className="grid grid-cols-12 border-b border-zinc-200/70 dark:border-slate-800 px-2.5 py-1 font-mono text-[10px] font-bold uppercase text-slate-400">
            <span className="col-span-2">PID</span>
            <span className="col-span-5">COMMAND</span>
            <span className="col-span-1 text-center">ST</span>
            <span className="col-span-2 text-right">CPU</span>
            <span className="col-span-2 text-right">MEM</span>
          </div>
          <div className="divide-y divide-zinc-200/50 dark:divide-slate-800/70">
            <AnimatePresence initial={false}>
              {processes.map((p) => {
                const isCat = p.cmd.startsWith('cat');
                return (
                  <motion.div
                    key={p.pid}
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className={`grid grid-cols-12 px-2.5 py-1 font-mono text-[11px] ${
                      isCat
                        ? 'bg-amber-500/15 text-amber-800 dark:text-amber-300 font-bold'
                        : 'text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <span className="col-span-2 text-slate-500 dark:text-slate-400">{p.pid}</span>
                    <span className="col-span-5 truncate">{p.cmd}</span>
                    <span
                      className={`col-span-1 text-center font-bold ${
                        p.state === 'R'
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-slate-400'
                      }`}
                    >
                      {p.state}
                    </span>
                    <span className="col-span-2 text-right">{p.cpu}</span>
                    <span className="col-span-2 text-right">{p.mem}</span>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        </div>

        {/* Interactive Syscall Pulse Trigger */}
        <div className="rounded-xl border border-amber-500/30 bg-amber-50/70 dark:bg-amber-950/20 p-3">
          <div className="flex items-center justify-between gap-2 mb-3">
            <span className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
              Syscall Pulse Tracer
            </span>
            <button
              type="button"
              onClick={runCatSyscall}
              className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-amber-600 to-yellow-500 px-3 py-1.5 font-mono text-[11px] font-bold text-slate-950 shadow-sm hover:brightness-105 active:scale-[0.98] transition cursor-pointer"
            >
              <Play className="h-3 w-3 fill-current" />
              Run `cat /etc/hosts`
            </button>
          </div>

          {/* 3-Layer Visual Track */}
          <div className="relative grid grid-cols-3 gap-2 items-center">
            {/* Connector line */}
            <div className="pointer-events-none absolute left-[16%] right-[16%] top-1/2 -translate-y-1/2 h-0.5 bg-zinc-300 dark:bg-slate-700" />

            {/* Animated Traveling Pulse */}
            {stage !== 'idle' && (
              <motion.div
                className="pointer-events-none absolute top-1/2 -translate-y-1/2 z-20 h-3 w-3 rounded-full shadow-[0_0_12px_rgba(245,158,11,0.9)]"
                animate={{
                  left: `${info.packetPercent}%`,
                  backgroundColor: info.returning ? '#10b981' : '#f59e0b',
                  scale: isRunning ? [1, 1.35, 1] : 1,
                }}
                transition={{
                  left: { duration: 0.45, ease: 'easeInOut' },
                  scale: { duration: 0.5, repeat: isRunning ? Infinity : 0 },
                }}
              />
            )}

            {[
              {
                id: 'user' as const,
                title: 'User Space',
                sub: 'Ring 3',
                icon: Terminal,
              },
              {
                id: 'kernel' as const,
                title: 'Kernel VFS',
                sub: 'Ring 0',
                icon: Shield,
              },
              {
                id: 'disk' as const,
                title: 'Disk / Cache',
                sub: 'NVMe',
                icon: HardDrive,
              },
            ].map((node) => {
              const Icon = node.icon;
              const active = info.activeNode === node.id;
              return (
                <div
                  key={node.id}
                  className={`relative z-10 flex flex-col items-center rounded-lg border px-2 py-2 text-center transition-all ${
                    active
                      ? 'border-amber-500 bg-white dark:bg-slate-900 shadow-md ring-2 ring-amber-500/25'
                      : 'border-zinc-200 dark:border-slate-800 bg-white/85 dark:bg-slate-900/80'
                  }`}
                >
                  <Icon
                    className={`h-3.5 w-3.5 mb-1 ${
                      active
                        ? 'text-amber-600 dark:text-amber-400'
                        : 'text-slate-400 dark:text-slate-500'
                    }`}
                  />
                  <span className="text-[10.5px] font-bold text-slate-900 dark:text-white leading-tight">
                    {node.title}
                  </span>
                  <span className="font-mono text-[9px] text-slate-500 dark:text-slate-400">
                    {node.sub}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Mini Terminal Output */}
          <div className="mt-2.5 rounded-lg bg-slate-950 px-3 py-2 font-mono text-[10.5px] leading-relaxed text-slate-200 border border-slate-800">
            <div className="flex items-center justify-between gap-2">
              <span
                className={`font-bold ${
                  stage === 'done'
                    ? 'text-emerald-400'
                    : isRunning
                      ? 'text-amber-400'
                      : 'text-slate-400'
                }`}
              >
                {stage === 'done' ? 'stdout>' : isRunning ? 'strace>' : 'idle>'} {info.label}
              </span>
              {stage !== 'idle' && (
                <span className="text-[9.5px] text-slate-500">
                  {info.returning ? '← return' : 'request →'}
                </span>
              )}
            </div>
            <div className="text-slate-400 text-[10px] mt-0.5 truncate">{info.detail}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
