import { useState } from 'react';
import { motion } from 'framer-motion';
import { Cpu, HardDrive, Network } from 'lucide-react';
import { useTheme } from '../../utils/theme';

type SyscallKey = 'read' | 'socket' | 'fork';

const SYSCALLS: Record<
  SyscallKey,
  {
    label: string;
    syscall: string;
    target: 'disk' | 'net' | 'cpu';
    summary: string;
  }
> = {
  read: {
    label: 'Read File',
    syscall: 'read(fd, buf, 4096)',
    target: 'disk',
    summary: 'Your app cannot touch the SSD directly. It asks the Linux Kernel via read(), checks file permissions, and returns bytes from Page Cache.',
  },
  socket: {
    label: 'Send Network Packet',
    syscall: 'sendto(sock, data)',
    target: 'net',
    summary: 'The kernel wraps your payload in TCP/IP headers and hands it to the network card driver safely.',
  },
  fork: {
    label: 'Start New Process',
    syscall: 'clone() + execve()',
    target: 'cpu',
    summary: 'The kernel allocates a new PID, isolated virtual memory table, and schedules the process onto a CPU core.',
  },
};

export function LinuxHeroMonitor() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const [active, setActive] = useState<SyscallKey>('read');
  const [pulseId, setPulseId] = useState(0);

  const info = SYSCALLS[active];
  const accent = isDark ? '#fbbf24' : '#d97706';

  const trigger = (key: SyscallKey) => {
    setActive(key);
    setPulseId((p) => p + 1);
  };

  return (
    <div className="bg-white dark:bg-[#151821]">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-200/75 dark:border-zinc-800/80 px-6 sm:px-9 py-5">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="h-2 w-2 rounded-full bg-amber-500" />
            <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-zinc-400">
              User Space → Kernel Space
            </span>
          </div>
          <h2 className="font-display text-lg sm:text-xl font-semibold text-zinc-950 dark:text-white">
            How every Linux app talks to hardware through syscalls
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(['read', 'socket', 'fork'] as SyscallKey[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => trigger(key)}
              className={`rounded-full px-4 py-1.5 text-xs font-medium transition cursor-pointer ${
                active === key
                  ? 'bg-zinc-950 dark:bg-white text-white dark:text-zinc-950'
                  : 'border border-zinc-200/90 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-300 hover:border-zinc-400'
              }`}
            >
              {SYSCALLS[key].label}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-dot-grid px-5 py-8 sm:px-10 sm:py-10">
        {/* Top: User Space */}
        <div className="mx-auto max-w-2xl rounded-2xl border border-zinc-200/90 dark:border-zinc-700/80 bg-white dark:bg-[#151821] px-6 py-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="font-mono text-[11px] uppercase tracking-wider text-zinc-400">
              User Space (Ring 3 · Restricted)
            </div>
            <div className="text-base font-semibold text-zinc-950 dark:text-white mt-0.5">
              Your Application (Node.js / Python / Nginx)
            </div>
          </div>
          <code className="rounded-xl border border-amber-200 dark:border-amber-500/35 bg-amber-50/75 dark:bg-amber-500/10 px-3.5 py-1.5 font-mono text-xs font-semibold text-amber-800 dark:text-amber-300">
            {info.syscall}
          </code>
        </div>

        {/* Syscall Gate Crossing SVG */}
        <div className="mx-auto max-w-2xl relative py-2 flex items-center justify-center">
          <svg viewBox="0 0 600 58" className="w-full h-14 overflow-visible" aria-hidden="true">
            <line
              x1="40"
              y1="29"
              x2="560"
              y2="29"
              stroke={accent}
              strokeOpacity="0.45"
              strokeWidth="2"
              strokeDasharray="6 6"
            />
            <line
              x1="300"
              y1="0"
              x2="300"
              y2="58"
              stroke={accent}
              strokeWidth="3"
            />
            <motion.circle
              key={pulseId}
              cx="300"
              r="7"
              fill={accent}
              initial={{ cy: 4 }}
              animate={{ cy: [4, 54, 4] }}
              transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
            />
          </svg>
          <span className="absolute rounded-full border border-amber-300/80 dark:border-amber-500/40 bg-white dark:bg-[#151821] px-3.5 py-1 font-mono text-[11px] font-semibold text-amber-700 dark:text-amber-300">
            Syscall Gate
          </span>
        </div>

        {/* Bottom: Linux Kernel + 3 Hardware Pillars */}
        <div className="rounded-2xl border border-amber-200/85 dark:border-amber-500/30 bg-amber-50/45 dark:bg-amber-500/8 p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <span className="text-base font-semibold text-zinc-950 dark:text-white">
              Linux Kernel (Ring 0 · Full Hardware Control)
            </span>
            <span className="font-mono text-xs text-amber-700 dark:text-amber-300">
              Permissions checked ✓
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[
              { id: 'disk', title: 'Storage & Page Cache', sub: 'ext4 · NVMe SSD', icon: HardDrive },
              { id: 'net', title: 'Network Stack', sub: 'TCP/IP · NIC Driver', icon: Network },
              { id: 'cpu', title: 'CPU Scheduler & RAM', sub: 'PIDs · Virtual Memory', icon: Cpu },
            ].map((hw) => {
              const Icon = hw.icon;
              const isLit = info.target === hw.id;
              return (
                <div
                  key={hw.id}
                  className={`rounded-xl border p-4 transition-all ${
                    isLit
                      ? 'border-amber-500 bg-white dark:bg-[#151821] shadow-xs scale-[1.02]'
                      : 'border-zinc-200/80 dark:border-zinc-800 bg-white/60 dark:bg-[#151821]/60 opacity-65'
                  }`}
                >
                  <div className="flex items-center gap-2.5 mb-1.5">
                    <Icon className={`h-5 w-5 ${isLit ? 'text-amber-600 dark:text-amber-400' : 'text-zinc-400'}`} />
                    <span className="text-sm font-semibold text-zinc-950 dark:text-white">
                      {hw.title}
                    </span>
                  </div>
                  <div className="font-mono text-xs text-zinc-500 dark:text-zinc-400">{hw.sub}</div>
                </div>
              );
            })}
          </div>
        </div>

        <p className="mt-5 text-center text-[15px] text-zinc-600 dark:text-zinc-300 max-w-3xl mx-auto">
          {info.summary}
        </p>
      </div>
    </div>
  );
}
