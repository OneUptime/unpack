import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Play } from 'lucide-react';
import { useTheme } from '../../utils/theme';

const STOPS = [
  {
    id: 'laptop',
    title: 'Your Laptop',
    sub: 'Type URL',
    x: 90,
    caption: 'You type a web address. Your laptop now needs to find where that server lives.',
  },
  {
    id: 'dns',
    title: 'Address Book',
    sub: 'DNS',
    x: 275,
    caption: 'DNS translates the human name (example.com) into a numeric IP address.',
  },
  {
    id: 'tcp',
    title: 'Handshake',
    sub: 'TCP',
    x: 460,
    caption: 'Your laptop and the server say hello so packets arrive in the right order.',
  },
  {
    id: 'tls',
    title: 'Lock Envelope',
    sub: 'HTTPS / TLS',
    x: 645,
    caption: 'Both sides agree on a private lock so nobody on Wi-Fi can read your data.',
  },
  {
    id: 'server',
    title: 'Web Server',
    sub: 'Page Arrives',
    x: 830,
    caption: 'The server sends the encrypted page back — all in about 50 milliseconds!',
  },
];

export function HeroPacketTracer() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const [idx, setIdx] = useState(0);
  const [moving, setMoving] = useState(false);

  useEffect(() => {
    if (!moving) return;
    if (idx >= STOPS.length - 1) {
      setMoving(false);
      return;
    }
    const id = window.setTimeout(() => setIdx((i) => i + 1), 1050);
    return () => window.clearTimeout(id);
  }, [moving, idx]);

  const sendMessage = () => {
    setIdx(0);
    setMoving(true);
  };

  const accent = isDark ? '#34d399' : '#047857';
  const ink = isDark ? '#f4f4f5' : '#141416';
  const card = isDark ? '#12211b' : '#ffffff';
  const lineBg = isDark ? '#22382f' : '#d7e8df';
  const current = STOPS[idx];

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-900/6 dark:border-white/8 px-6 sm:px-8 py-4">
        <div className="text-sm sm:text-base font-medium text-zinc-900 dark:text-zinc-100">
          How one message travels safely across the internet
        </div>

        <button
          type="button"
          onClick={sendMessage}
          className="inline-flex items-center gap-1.5 rounded-full bg-zinc-950 dark:bg-white px-4 py-1.5 text-xs font-medium text-white dark:text-zinc-950 hover:opacity-90 transition cursor-pointer"
        >
          <Play className="h-3 w-3 fill-current" />
          Send Message
        </button>
      </div>

      <div className="px-4 py-7 sm:px-10 sm:py-9 bg-gradient-to-b from-white via-[var(--bg-paper)]/50 to-[var(--bg-paper)]/80 dark:from-[#101e18] dark:to-[#0a1410]">
        <svg
          viewBox="0 0 920 205"
          className="w-full h-auto select-none"
          role="img"
          aria-label="Simple 5-step network journey from Your Laptop through DNS, TCP, and TLS to Web Server"
        >
          <defs>
            <filter id="netShadow" x="-30%" y="-30%" width="160%" height="160%">
              <feDropShadow dx="0" dy="8" stdDeviation="10" floodColor="#064e3b" floodOpacity={isDark ? '0.45' : '0.09'} />
            </filter>
          </defs>
          {/* Base road */}
          <line x1="90" y1="88" x2="830" y2="88" stroke={lineBg} strokeWidth="4" strokeLinecap="round" />

          {/* Calm illuminated trail */}
          <motion.line
            x1="90"
            y1="88"
            y2="88"
            animate={{ x2: current.x }}
            transition={{ duration: 0.45, ease: 'easeInOut' }}
            stroke={accent}
            strokeWidth="4.5"
            strokeLinecap="round"
          />

          {/* Smooth gliding envelope marker above active stop */}
          <motion.g
            animate={{ x: current.x - 16 }}
            transition={{ duration: 0.45, ease: 'easeInOut' }}
          >
            <rect x="0" y="12" width="32" height="22" rx="5" fill={accent} />
            <path d="M 3 16 L 16 25 L 29 16" fill="none" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" />
          </motion.g>

          {/* 5 Large Clickable Stops */}
          {STOPS.map((stop, i) => {
            const isCur = i === idx;
            const isDone = i < idx;
            return (
              <g
                key={stop.id}
                transform={`translate(${stop.x}, 88)`}
                onClick={() => {
                  setMoving(false);
                  setIdx(i);
                }}
                className="cursor-pointer"
              >
                <motion.circle
                  cx="0"
                  cy="0"
                  animate={{ r: isCur ? 30 : 23 }}
                  transition={{ duration: 0.22 }}
                  fill={card}
                  stroke={isCur || isDone ? accent : lineBg}
                  strokeWidth={isCur ? 3 : 2}
                />
                <text
                  x="0"
                  y="6"
                  textAnchor="middle"
                  fontSize="15"
                  fontFamily="Inter, sans-serif"
                  fontWeight="700"
                  fill={isCur ? accent : isDone ? ink : '#71717a'}
                >
                  {i + 1}
                </text>
                <text
                  x="0"
                  y="58"
                  textAnchor="middle"
                  fontSize="15.5"
                  fontFamily="Inter, sans-serif"
                  fontWeight={isCur ? '700' : '500'}
                  fill={isCur ? ink : '#71717a'}
                >
                  {stop.title}
                </text>
                <text
                  x="0"
                  y="79"
                  textAnchor="middle"
                  fontSize="12"
                  fontFamily="JetBrains Mono, monospace"
                  fill="#a1a1aa"
                >
                  {stop.sub}
                </text>
              </g>
            );
          })}
        </svg>

        <div className="mt-4 rounded-2xl border border-zinc-900/6 dark:border-white/8 bg-white dark:bg-[#12211b] px-6 py-3.5 text-center text-sm sm:text-[15px] text-zinc-700 dark:text-zinc-300">
          {current.caption}
        </div>
      </div>
    </div>
  );
}
