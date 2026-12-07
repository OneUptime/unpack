import { useState } from 'react';
import { motion } from 'framer-motion';
import { useTheme } from '../../utils/theme';

type ActionId = 'disk' | 'net' | 'cpu';

const ACTIONS: Record<
  ActionId,
  { label: string; targetX: number; syscall: string; caption: string }
> = {
  disk: {
    label: 'Save a File',
    targetX: 210,
    syscall: 'write()',
    caption: 'Apps never touch your hard drive directly. They ask the Linux Kernel, which checks permissions and writes safely.',
  },
  net: {
    label: 'Send Data',
    targetX: 460,
    syscall: 'sendto()',
    caption: 'The Kernel packages your data into network packets and hands them safely to your Wi-Fi or Ethernet card.',
  },
  cpu: {
    label: 'Start an App',
    targetX: 710,
    syscall: 'execve()',
    caption: 'The Kernel gives the new program its own private memory space and schedules time on your CPU.',
  },
};

export function LinuxHeroMonitor() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const [selected, setSelected] = useState<ActionId>('disk');

  const info = ACTIONS[selected];
  const amber = isDark ? '#fbbf24' : '#b45309';
  const card = isDark ? '#1e1c14' : '#ffffff';
  const ink = isDark ? '#f4f4f5' : '#141416';
  const muted = '#71717a';
  const stroke = isDark ? '#332f22' : '#e6dec8';

  const pillars: { id: ActionId; title: string; x: number }[] = [
    { id: 'disk', title: 'Storage (SSD)', x: 210 },
    { id: 'net', title: 'Network Card', x: 460 },
    { id: 'cpu', title: 'CPU & Memory', x: 710 },
  ];

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-900/6 dark:border-white/8 px-6 sm:px-8 py-4">
        <div className="text-sm sm:text-base font-medium text-zinc-900 dark:text-zinc-100">
          The Linux Kernel sits safely between your apps and your hardware
        </div>

        <div className="inline-flex rounded-full border border-zinc-900/10 dark:border-white/10 bg-[var(--bg-paper)] p-1">
          {(['disk', 'net', 'cpu'] as ActionId[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setSelected(key)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition cursor-pointer ${
                selected === key
                  ? 'bg-zinc-950 dark:bg-white text-white dark:text-zinc-950'
                  : 'text-zinc-600 dark:text-zinc-400'
              }`}
            >
              {ACTIONS[key].label}
            </button>
          ))}
        </div>
      </div>

      <div className="px-4 py-6 sm:px-10 sm:py-8 bg-gradient-to-b from-white via-[var(--bg-paper)]/50 to-[var(--bg-paper)]/80 dark:from-[#1b1810] dark:to-[#12100b]">
        <svg
          viewBox="0 0 920 250"
          className="w-full h-auto select-none"
          role="img"
          aria-label="Simple diagram showing Your App talking through the Linux Kernel gatekeeper to Storage, Network, and CPU"
        >
          {/* Base connectors */}
          {pillars.map((p) => (
            <line
              key={p.id}
              x1="460"
              y1="146"
              x2={p.x}
              y2="180"
              stroke={selected === p.id ? amber : stroke}
              strokeWidth={selected === p.id ? 3.5 : 1.8}
            />
          ))}
          <line x1="460" y1="74" x2="460" y2="108" stroke={amber} strokeWidth="3.5" />

          {/* Top: Your App */}
          <rect x="310" y="18" width="300" height="56" rx="16" fill={card} stroke={stroke} strokeWidth="2" />
          <text x="460" y="51" textAnchor="middle" fontSize="17" fontFamily="Inter, -apple-system, sans-serif" fontWeight="700" fill={ink}>
            Your App (User Space)
          </text>

          {/* Middle: Linux Kernel Gatekeeper */}
          <rect
            x="160"
            y="104"
            width="600"
            height="48"
            rx="14"
            fill={isDark ? 'rgba(251,191,36,0.14)' : '#fef3c7'}
            stroke={amber}
            strokeWidth="2.4"
          />
          <text x="380" y="133" textAnchor="middle" fontSize="16" fontFamily="Inter, -apple-system, sans-serif" fontWeight="700" fill={isDark ? '#fde68a' : '#78350f'}>
            Linux Kernel Gatekeeper
          </text>
          <text x="640" y="133" textAnchor="middle" fontSize="13" fontFamily="JetBrains Mono, monospace" fontWeight="700" fill={amber}>
            {info.syscall}
          </text>

          {/* Bottom: 3 Hardware Pillars */}
          {pillars.map((p) => {
            const lit = selected === p.id;
            return (
              <motion.g
                key={p.id}
                onClick={() => setSelected(p.id)}
                className="cursor-pointer"
                animate={{ opacity: lit ? 1 : 0.55 }}
                transition={{ duration: 0.25 }}
              >
                <rect
                  x={p.x - 95}
                  y="180"
                  width="190"
                  height="54"
                  rx="15"
                  fill={card}
                  stroke={lit ? amber : stroke}
                  strokeWidth={lit ? 2.8 : 1.8}
                />
                <text
                  x={p.x}
                  y="212"
                  textAnchor="middle"
                  fontSize="15.5"
                  fontFamily="Inter, -apple-system, sans-serif"
                  fontWeight={lit ? '700' : '500'}
                  fill={ink}
                >
                  {p.title}
                </text>
              </motion.g>
            );
          })}
        </svg>

        <div className="mt-4 rounded-2xl border border-zinc-900/6 dark:border-white/8 bg-white dark:bg-[#1e1c14] px-6 py-3.5 text-center text-sm sm:text-[15px] text-zinc-700 dark:text-zinc-300">
          {info.caption}
        </div>
      </div>
    </div>
  );
}
