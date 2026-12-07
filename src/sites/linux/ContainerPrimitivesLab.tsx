import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Box,
  Cpu,
  EyeOff,
  Flame,
  FolderLock,
  Gauge,
  Network,
  ShieldCheck,
  Terminal,
  Zap,
} from 'lucide-react';
import { InteractiveLab } from '../../components/LearningBlocks';

interface PrimitiveFlags {
  pidNs: boolean;
  netNs: boolean;
  mntNs: boolean;
  cgCpu: boolean;
  cgMem: boolean;
}

const DEFAULT_FLAGS: PrimitiveFlags = {
  pidNs: false,
  netNs: false,
  mntNs: false,
  cgCpu: false,
  cgMem: false,
};

export function ContainerPrimitivesLab() {
  const [flags, setFlags] = useState<PrimitiveFlags>(DEFAULT_FLAGS);
  const [stressing, setStressing] = useState<boolean>(false);
  const [cpuPct, setCpuPct] = useState<number>(14);
  const [memMb, setMemMb] = useState<number>(64);
  const [throttledCount, setThrottledCount] = useState<number>(0);
  const [cgroupOom, setCgroupOom] = useState<boolean>(false);

  const enabledCount = Object.values(flags).filter(Boolean).length;

  // Stress simulation loop
  useEffect(() => {
    if (!stressing) return;
    const timer = window.setInterval(() => {
      // CPU behavior
      setCpuPct((prev) => {
        const target = flags.cgCpu ? 50 : 98;
        const next = Math.min(target, prev + 22);
        if (flags.cgCpu && next >= 50) {
          setThrottledCount((c) => c + 1);
        }
        return next;
      });

      // Memory behavior
      setMemMb((prev) => {
        const next = prev + 56;
        if (flags.cgMem && next >= 256) {
          setStressing(false);
          setCgroupOom(true);
          return 256;
        }
        if (!flags.cgMem && next >= 1400) {
          return 1400;
        }
        return next;
      });
    }, 450);
    return () => window.clearInterval(timer);
  }, [stressing, flags.cgCpu, flags.cgMem]);

  const toggleFlag = (key: keyof PrimitiveFlags) => {
    setCgroupOom(false);
    setFlags((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      if (key === 'cgCpu' && next.cgCpu && cpuPct > 50) {
        setCpuPct(50);
      }
      if (key === 'cgMem' && next.cgMem && memMb > 256) {
        setMemMb(256);
      }
      return next;
    });
  };

  const applyAll = (enable: boolean) => {
    setStressing(false);
    setCgroupOom(false);
    setThrottledCount(0);
    setCpuPct(14);
    setMemMb(64);
    setFlags({
      pidNs: enable,
      netNs: enable,
      mntNs: enable,
      cgCpu: enable,
      cgMem: enable,
    });
  };

  const handleToggleStress = () => {
    if (cgroupOom) {
      setCgroupOom(false);
      setMemMb(64);
      setCpuPct(14);
      setThrottledCount(0);
      setStressing(true);
      return;
    }
    if (stressing) {
      setStressing(false);
      setCpuPct(14);
      setMemMb(64);
    } else {
      setThrottledCount(0);
      setStressing(true);
    }
  };

  const handleReset = () => applyAll(false);

  // Build real equivalent Linux CLI snippet
  const unshareFlags = [
    flags.pidNs ? '--pid --fork --mount-proc' : '',
    flags.netNs ? '--net' : '',
    flags.mntNs ? '--mount' : '',
  ]
    .filter(Boolean)
    .join(' ');

  const cliLines: string[] = [];
  if (flags.cgCpu) cliLines.push('echo "50000 100000" > /sys/fs/cgroup/app/cpu.max   # 50% of 1 core');
  if (flags.cgMem) cliLines.push('echo "268435456"    > /sys/fs/cgroup/app/memory.max # 256 MB hard cap');
  cliLines.push(
    unshareFlags
      ? `unshare ${unshareFlags} -- node /app/server.js`
      : 'node /app/server.js   # plain host process (no isolation)',
  );

  const primitiveCards: {
    key: keyof PrimitiveFlags;
    group: 'Namespace (Visibility)' | 'cgroup v2 (Resource Cap)';
    title: string;
    kernelFlag: string;
    desc: string;
    icon: typeof EyeOff;
  }[] = [
    {
      key: 'pidNs',
      group: 'Namespace (Visibility)',
      title: 'PID Namespace',
      kernelFlag: 'CLONE_NEWPID',
      desc: 'Process sees itself as PID 1; host processes disappear from /proc.',
      icon: EyeOff,
    },
    {
      key: 'netNs',
      group: 'Namespace (Visibility)',
      title: 'NET Namespace',
      kernelFlag: 'CLONE_NEWNET',
      desc: 'Private virtual NIC (veth0 172.17.0.2), routing table & port space.',
      icon: Network,
    },
    {
      key: 'mntNs',
      group: 'Namespace (Visibility)',
      title: 'MNT Namespace',
      kernelFlag: 'CLONE_NEWNS',
      desc: 'Isolated root filesystem (/) via pivot_root — hides host /etc & /home.',
      icon: FolderLock,
    },
    {
      key: 'cgCpu',
      group: 'cgroup v2 (Resource Cap)',
      title: 'cgroup CPU 50%',
      kernelFlag: 'cpu.max = 50000 100000',
      desc: 'Throttles CPU usage to 50% of one core so neighbors stay fast.',
      icon: Cpu,
    },
    {
      key: 'cgMem',
      group: 'cgroup v2 (Resource Cap)',
      title: 'cgroup Mem 256MB',
      kernelFlag: 'memory.max = 256M',
      desc: 'Hard RAM ceiling; triggers scoped OOMKill (137) without harming host.',
      icon: Gauge,
    },
  ];

  const memScaleMax = flags.cgMem ? 320 : 1600;
  const memBarPct = Math.min(100, (memMb / memScaleMax) * 100);
  const memCapLinePct = flags.cgMem ? (256 / memScaleMax) * 100 : null;

  return (
    <InteractiveLab
      title="Linux Namespaces & cgroups v2 Container Builder"
      subtitle="Toggle raw Linux kernel primitives on an ordinary process (Host PID 4821) and watch it transform into a container."
      badge="Lab 06 · Containers Under the Hood"
      onReset={handleReset}
      controls={
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => applyAll(true)}
            className="inline-flex items-center gap-1 rounded-lg bg-amber-600 hover:bg-amber-500 px-2.5 py-1.5 text-xs font-bold text-white shadow-xs transition cursor-pointer"
          >
            <Box className="h-3.5 w-3.5" />
            Enable All (Container)
          </button>
        </div>
      }
    >
      {/* Status Banner + Isolation Meter */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 px-4 py-3">
        <div className="flex items-center gap-3">
          <div
            className={`flex h-9 w-9 items-center justify-center rounded-xl ${
              enabledCount === 5
                ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                : 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
            }`}
          >
            {enabledCount === 5 ? <ShieldCheck className="h-5 w-5" /> : <Box className="h-5 w-5" />}
          </div>
          <div>
            <div className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white">
              {enabledCount === 0
                ? 'Ordinary Host Process (Host PID 4821)'
                : enabledCount === 5
                  ? 'Full Linux Container Isolated & Capped! (5/5 Primitives)'
                  : `Partially Sandboxed Process (${enabledCount}/5 Kernel Primitives)`}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              Host kernel ALWAYS sees one real process: <code className="font-mono">PID 4821 (node server.js)</code> — zero VM hypervisor!
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={handleToggleStress}
          className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold text-white shadow-xs transition cursor-pointer ${
            stressing
              ? 'bg-rose-700 animate-pulse'
              : 'bg-rose-600 hover:bg-rose-500'
          }`}
        >
          <Flame className="h-3.5 w-3.5" />
          {stressing
            ? 'Stop Stress Test'
            : cgroupOom
              ? 'Restart & Stress Again'
              : 'Run CPU + RAM Stress Test'}
        </button>
      </div>

      {/* 5 Toggle Switches */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 mb-5">
        {primitiveCards.map((item) => {
          const Icon = item.icon;
          const active = flags[item.key];
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => toggleFlag(item.key)}
              className={`text-left rounded-xl border p-3 transition-all cursor-pointer flex flex-col justify-between ${
                active
                  ? 'border-amber-500 bg-amber-50/85 dark:bg-amber-950/30 ring-2 ring-amber-500/20 shadow-xs'
                  : 'border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 hover:border-zinc-300 dark:hover:border-slate-700'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-1 mb-2">
                  <Icon
                    className={`h-4 w-4 ${
                      active ? 'text-amber-600 dark:text-amber-400' : 'text-slate-400'
                    }`}
                  />
                  <span
                    className={`h-4 w-7 rounded-full p-0.5 transition-colors flex items-center ${
                      active ? 'bg-amber-500 justify-end' : 'bg-zinc-300 dark:bg-slate-700 justify-start'
                    }`}
                  >
                    <span className="h-3 w-3 rounded-full bg-white shadow-xs" />
                  </span>
                </div>
                <div className="text-xs font-extrabold text-slate-900 dark:text-white leading-snug">
                  {item.title}
                </div>
                <div className="font-mono text-[9.5px] text-amber-700 dark:text-amber-400 mt-0.5 truncate">
                  {item.kernelFlag}
                </div>
              </div>
              <p className="mt-2 text-[11px] leading-snug text-slate-500 dark:text-slate-400">
                {item.desc}
              </p>
            </button>
          );
        })}
      </div>

      {/* Live Process Viewpoint Grid: /proc + Network + Filesystem */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-5">
        {/* 1. /proc Process Table View */}
        <div className="rounded-xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-3.5">
          <div className="flex items-center justify-between mb-2">
            <span className="font-mono text-[10.5px] font-bold uppercase text-slate-500 dark:text-slate-400">
              Process View: `ps aux`
            </span>
            <span
              className={`rounded-full px-2 py-0.5 font-mono text-[9.5px] font-bold ${
                flags.pidNs
                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                  : 'bg-zinc-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
              }`}
            >
              {flags.pidNs ? 'ISOLATED' : 'HOST SHARED'}
            </span>
          </div>
          <div className="rounded-lg bg-slate-950 p-2.5 font-mono text-[10.5px] leading-5 text-slate-300 space-y-0.5 min-h-[116px]">
            {flags.pidNs ? (
              <motion.div
                key="pid-isolated"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="space-y-1"
              >
                <div className="text-slate-500">PID  USER   COMMAND</div>
                <div className="text-emerald-400 font-bold">  1  app    node /app/server.js</div>
                <div className="pt-2 text-[10px] text-amber-300/90">
                  ↑ Sees ONLY itself as PID 1! (Host still maps it to PID 4821)
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="pid-host"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
              >
                <div className="text-slate-500">PID   USER   COMMAND</div>
                <div>   1  root   /sbin/systemd</div>
                <div> 214  root   /usr/sbin/sshd</div>
                <div> 502  pg     postgres: main</div>
                <div className="text-amber-300 font-bold">4821  app    node /app/server.js</div>
              </motion.div>
            )}
          </div>
        </div>

        {/* 2. Network View */}
        <div className="rounded-xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-3.5">
          <div className="flex items-center justify-between mb-2">
            <span className="font-mono text-[10.5px] font-bold uppercase text-slate-500 dark:text-slate-400">
              Network View: `ip addr`
            </span>
            <span
              className={`rounded-full px-2 py-0.5 font-mono text-[9.5px] font-bold ${
                flags.netNs
                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                  : 'bg-zinc-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
              }`}
            >
              {flags.netNs ? 'ISOLATED' : 'HOST SHARED'}
            </span>
          </div>
          <div className="rounded-lg bg-slate-950 p-2.5 font-mono text-[10.5px] leading-5 text-slate-300 min-h-[116px]">
            {flags.netNs ? (
              <motion.div
                key="net-isolated"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="space-y-1"
              >
                <div>1: lo: 127.0.0.1/8</div>
                <div className="text-emerald-400 font-bold">2: veth0: 172.17.0.2/16</div>
                <div className="text-slate-400">ports: private :80, :443, :3000</div>
                <div className="text-[10px] text-amber-300/90">
                  ↑ Zero visibility into host NIC or other apps&apos; sockets!
                </div>
              </motion.div>
            ) : (
              <motion.div key="net-host" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                <div>1: lo: 127.0.0.1/8</div>
                <div className="text-amber-300 font-bold">2: eth0: 10.0.1.42/24 (HOST)</div>
                <div>3: docker0: 172.17.0.1/16</div>
                <div className="text-rose-400 text-[10px]">
                  ⚠ Shares host ports — :80 collides with host nginx!
                </div>
              </motion.div>
            )}
          </div>
        </div>

        {/* 3. Filesystem View */}
        <div className="rounded-xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-3.5">
          <div className="flex items-center justify-between mb-2">
            <span className="font-mono text-[10.5px] font-bold uppercase text-slate-500 dark:text-slate-400">
              Filesystem View: `ls /`
            </span>
            <span
              className={`rounded-full px-2 py-0.5 font-mono text-[9.5px] font-bold ${
                flags.mntNs
                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                  : 'bg-zinc-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
              }`}
            >
              {flags.mntNs ? 'ISOLATED' : 'HOST SHARED'}
            </span>
          </div>
          <div className="rounded-lg bg-slate-950 p-2.5 font-mono text-[10.5px] leading-5 text-slate-300 min-h-[116px]">
            {flags.mntNs ? (
              <motion.div
                key="mnt-isolated"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="space-y-1"
              >
                <div className="text-emerald-400 font-bold">/app  /bin  /etc  /lib  /tmp</div>
                <div className="text-slate-400">rootfs: alpine-node:20 (OverlayFS)</div>
                <div className="text-[10px] text-amber-300/90">
                  ↑ Host /home, /var/log, and /etc/shadow are completely invisible!
                </div>
              </motion.div>
            ) : (
              <motion.div key="mnt-host" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                <div className="text-amber-300">/boot  /etc  /home  /root  /var</div>
                <div className="text-slate-400">rootfs: Host Ubuntu 24.04 SSD</div>
                <div className="text-rose-400 text-[10px]">
                  ⚠ Full host directory tree is mounted and visible!
                </div>
              </motion.div>
            )}
          </div>
        </div>
      </div>

      {/* Live cgroups v2 Resource Ceiling Gauges */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-5">
        {/* CPU Gauge */}
        <div className="rounded-xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
              <Cpu className="h-3.5 w-3.5 text-amber-500" />
              CPU Utilization ({flags.cgCpu ? 'cgroup Cap: 50%' : 'Uncapped: 100%'})
            </span>
            <span className="font-mono text-xs font-extrabold text-slate-800 dark:text-slate-200">
              {cpuPct}%
            </span>
          </div>
          <div className="relative h-4 w-full rounded-full bg-zinc-200 dark:bg-slate-800 overflow-hidden">
            <motion.div
              animate={{ width: `${cpuPct}%` }}
              transition={{ duration: 0.28 }}
              className={`h-full rounded-full ${
                flags.cgCpu && cpuPct >= 50
                  ? 'bg-amber-500'
                  : cpuPct >= 80
                    ? 'bg-rose-500'
                    : 'bg-emerald-500'
              }`}
            />
            {flags.cgCpu && (
              <div
                className="absolute top-0 bottom-0 w-0.5 bg-rose-500 z-10"
                style={{ left: '50%' }}
                title="cgroup cpu.max = 50%"
              />
            )}
          </div>
          <div className="mt-2 flex items-center justify-between font-mono text-[10.5px] text-slate-500 dark:text-slate-400">
            <span>
              {flags.cgCpu ? 'cpu.max: 50000 100000' : 'cpu.max: max 100000 (unlimited)'}
            </span>
            <span className={throttledCount > 0 ? 'text-amber-600 dark:text-amber-400 font-bold' : ''}>
              nr_throttled: {throttledCount}
            </span>
          </div>
        </div>

        {/* Memory Gauge */}
        <div className="rounded-xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
              <Gauge className="h-3.5 w-3.5 text-sky-500" />
              Memory Usage ({flags.cgMem ? 'cgroup Cap: 256 MB' : 'Uncapped: Host RAM'})
            </span>
            <span
              className={`font-mono text-xs font-extrabold ${
                cgroupOom ? 'text-rose-600 dark:text-rose-400' : 'text-slate-800 dark:text-slate-200'
              }`}
            >
              {memMb} MB {cgroupOom ? '· OOMKilled (137)!' : ''}
            </span>
          </div>
          <div className="relative h-4 w-full rounded-full bg-zinc-200 dark:bg-slate-800 overflow-hidden">
            <motion.div
              animate={{ width: `${memBarPct}%` }}
              transition={{ duration: 0.28 }}
              className={`h-full rounded-full ${
                cgroupOom
                  ? 'bg-rose-600'
                  : memMb > 200 && flags.cgMem
                    ? 'bg-amber-500'
                    : 'bg-sky-500'
              }`}
            />
            {memCapLinePct !== null && (
              <div
                className="absolute top-0 bottom-0 w-0.5 bg-rose-500 z-10"
                style={{ left: `${memCapLinePct}%` }}
                title="cgroup memory.max = 256MB"
              />
            )}
          </div>
          <div className="mt-2 flex items-center justify-between font-mono text-[10.5px] text-slate-500 dark:text-slate-400">
            <span>
              {flags.cgMem ? 'memory.max: 268435456 (256M)' : 'memory.max: max (unlimited)'}
            </span>
            {cgroupOom ? (
              <span className="text-rose-600 dark:text-rose-400 font-bold flex items-center gap-1">
                <Zap className="h-3 w-3" />
                Scoped OOMKill! Host safe.
              </span>
            ) : (
              <span>status: {stressing ? 'allocating...' : 'healthy'}</span>
            )}
          </div>
        </div>
      </div>

      {/* Live Equivalent Linux Kernel Commands */}
      <div className="rounded-xl border border-slate-800 bg-[#0d1117] p-3.5 font-mono text-[11.5px] text-slate-200">
        <div className="flex items-center gap-1.5 text-amber-400 font-bold mb-1.5">
          <Terminal className="h-3.5 w-3.5" />
          Exact Linux Kernel Commands for Your Configuration:
        </div>
        <div className="space-y-1 overflow-x-auto text-emerald-300">
          {cliLines.map((line) => (
            <div key={line}>$ {line}</div>
          ))}
        </div>
      </div>
    </InteractiveLab>
  );
}
