import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Play } from 'lucide-react';
import { useTheme } from '../../utils/theme';

interface Hop {
  id: string;
  label: string;
  sublabel: string;
  ms: number;
  summary: string;
  x: number;
}

const HOPS: Hop[] = [
  {
    id: 'browser',
    label: 'Browser',
    sublabel: 'Click link',
    ms: 0,
    summary: 'You type api.example.com and press Enter. Your browser needs an IP address.',
    x: 95,
  },
  {
    id: 'dns',
    label: 'DNS Lookup',
    sublabel: 'Find IP',
    ms: 14,
    summary: 'A DNS resolver translates api.example.com into the server IP 93.184.216.34.',
    x: 288,
  },
  {
    id: 'tcp',
    label: 'TCP Handshake',
    sublabel: 'SYN · ACK',
    ms: 18,
    summary: 'Client and server exchange SYN → SYN-ACK → ACK to open a reliable connection.',
    x: 480,
  },
  {
    id: 'tls',
    label: 'TLS 1.3 Lock',
    sublabel: 'Encrypt',
    ms: 16,
    summary: 'Both sides verify certificates and agree on shared encryption keys in 1 round trip.',
    x: 672,
  },
  {
    id: 'http',
    label: 'Server Reply',
    sublabel: '200 OK',
    ms: 12,
    summary: 'The encrypted HTTP response arrives back and your page renders on screen.',
    x: 865,
  },
];

export function HeroPacketTracer() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const [step, setStep] = useState(0);
  const [runId, setRunId] = useState(0);
  const [slowMode, setSlowMode] = useState(false);

  const multiplier = slowMode ? 3 : 1;

  useEffect(() => {
    setStep(0);
    const interval = slowMode ? 1150 : 750;
    const timers: number[] = [];
    for (let i = 1; i < HOPS.length; i++) {
      timers.push(window.setTimeout(() => setStep(i), i * interval));
    }
    timers.push(
      window.setTimeout(() => setRunId((r) => r + 1), HOPS.length * interval + 1800),
    );
    return () => timers.forEach((t) => window.clearTimeout(t));
  }, [runId, slowMode]);

  const current = HOPS[step];
  const elapsedMs = HOPS.slice(0, step + 1).reduce((s, h) => s + h.ms * multiplier, 0);
  const accent = isDark ? '#34d399' : '#059669';

  return (
    <div className="bg-white dark:bg-[#151821]">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-200/75 dark:border-zinc-800/80 px-6 sm:px-9 py-5">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-zinc-400">
              Live Packet Journey
            </span>
          </div>
          <h2 className="font-display text-lg sm:text-xl font-semibold text-zinc-950 dark:text-white">
            Every step a web request takes across the internet
          </h2>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-full border border-zinc-200/90 dark:border-zinc-800 bg-[#fafaf8] dark:bg-[#0f1117] p-1">
            <button
              type="button"
              onClick={() => setSlowMode(false)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition cursor-pointer ${
                !slowMode
                  ? 'bg-zinc-950 dark:bg-white text-white dark:text-zinc-950'
                  : 'text-zinc-600 dark:text-zinc-400'
              }`}
            >
              Fast Fiber
            </button>
            <button
              type="button"
              onClick={() => setSlowMode(true)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition cursor-pointer ${
                slowMode
                  ? 'bg-zinc-950 dark:bg-white text-white dark:text-zinc-950'
                  : 'text-zinc-600 dark:text-zinc-400'
              }`}
            >
              Slow 3G
            </button>
          </div>
          <button
            type="button"
            onClick={() => setRunId((r) => r + 1)}
            className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 hover:bg-emerald-500 px-4 py-2 text-xs font-medium text-white transition cursor-pointer"
          >
            <Play className="h-3.5 w-3.5" />
            Replay
          </button>
        </div>
      </div>

      <div className="bg-dot-grid px-4 py-8 sm:px-10 sm:py-11">
        <div className="w-full overflow-x-auto no-scrollbar">
          <svg viewBox="0 0 960 205" className="w-full min-w-[640px] h-auto select-none">
            <line
              x1="95"
              y1="92"
              x2="865"
              y2="92"
              stroke={isDark ? '#27272a' : '#e4e4e7'}
              strokeWidth="4"
              strokeLinecap="round"
            />
            <motion.line
              x1="95"
              y1="92"
              y2="92"
              animate={{ x2: current.x }}
              transition={{ type: 'spring', stiffness: 150, damping: 24 }}
              stroke={accent}
              strokeWidth="4.5"
              strokeLinecap="round"
            />
            <motion.circle
              cy="92"
              r="18"
              fill={accent}
              animate={{
                cx: current.x,
                opacity: [0.22, 0.04, 0.22],
                scale: [0.95, 1.45, 0.95],
              }}
              transition={{
                cx: { type: 'spring', stiffness: 150, damping: 24 },
                opacity: { duration: 1.6, repeat: Infinity },
                scale: { duration: 1.6, repeat: Infinity },
              }}
            />

            {HOPS.map((hop, idx) => {
              const isCur = idx === step;
              const isDone = idx < step;
              return (
                <g
                  key={hop.id}
                  transform={`translate(${hop.x}, 92)`}
                  onClick={() => setStep(idx)}
                  className="cursor-pointer"
                >
                  <text
                    x="0"
                    y="-54"
                    textAnchor="middle"
                    fontSize="12.5"
                    fontFamily="JetBrains Mono, monospace"
                    fontWeight="600"
                    fill={isCur ? accent : isDark ? '#71717a' : '#a1a1aa'}
                  >
                    {hop.ms === 0 ? '0 ms' : `+${hop.ms * multiplier} ms`}
                  </text>
                  <motion.circle
                    cx="0"
                    cy="0"
                    animate={{ r: isCur ? 35 : 27 }}
                    transition={{ type: 'spring', stiffness: 260, damping: 22 }}
                    fill={isDark ? '#151821' : '#ffffff'}
                    stroke={isCur || isDone ? accent : isDark ? '#3f3f46' : '#d4d4d8'}
                    strokeWidth={isCur ? 3.5 : 2}
                  />
                  <text
                    x="0"
                    y="6"
                    textAnchor="middle"
                    fontSize={isCur ? '18' : '14'}
                    fontFamily="Inter, sans-serif"
                    fontWeight="700"
                    fill={isCur ? accent : isDone ? (isDark ? '#e4e4e7' : '#18181b') : '#71717a'}
                  >
                    {`0${idx + 1}`}
                  </text>
                  <text
                    x="0"
                    y="62"
                    textAnchor="middle"
                    fontSize="15.5"
                    fontFamily="Inter, sans-serif"
                    fontWeight={isCur ? '700' : '600'}
                    fill={isCur ? (isDark ? '#ffffff' : '#111113') : isDark ? '#a1a1aa' : '#52525b'}
                  >
                    {hop.label}
                  </text>
                  <text
                    x="0"
                    y="84"
                    textAnchor="middle"
                    fontSize="12.5"
                    fontFamily="JetBrains Mono, monospace"
                    fill="#71717a"
                  >
                    {hop.sublabel}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={current.id}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            className="mt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-zinc-200/85 dark:border-zinc-800 bg-white dark:bg-[#151821] px-6 py-4"
          >
            <p className="text-[15px] text-zinc-700 dark:text-zinc-300 leading-relaxed">
              <strong className="text-zinc-950 dark:text-white mr-2">{current.label}:</strong>
              {current.summary}
            </p>
            <div className="font-mono text-xl font-bold text-emerald-600 dark:text-emerald-400 shrink-0">
              {`${elapsedMs} ms`}
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
