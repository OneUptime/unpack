import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { useTheme } from '../../utils/theme';

interface PodSlot {
  slot: number;
  label: string;
  state: 'healthy' | 'gone' | 'creating';
}

const INITIAL_SLOTS: PodSlot[] = [
  { slot: 0, label: 'App 1', state: 'healthy' },
  { slot: 1, label: 'App 2', state: 'healthy' },
  { slot: 2, label: 'App 3', state: 'healthy' },
];

export function HeroClusterVisual() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const [slots, setSlots] = useState<PodSlot[]>(INITIAL_SLOTS);
  const [caption, setCaption] = useState('Goal: keep 3 copies running. Click any green circle to simulate a crash.');
  const counterRef = useRef(4);
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((t) => window.clearTimeout(t));
    };
  }, []);

  const schedule = (fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      timersRef.current = timersRef.current.filter((t) => t !== id);
      fn();
    }, ms);
    timersRef.current.push(id);
  };

  const healthyCount = slots.filter((s) => s.state === 'healthy').length;
  const isRepairing = healthyCount < 3;

  const crashPod = (slotIdx?: number) => {
    const target =
      slotIdx !== undefined
        ? slots.find((s) => s.slot === slotIdx && s.state === 'healthy')
        : slots.find((s) => s.state === 'healthy');
    if (!target) return;

    const nextNum = counterRef.current++;
    setCaption(`${target.label} crashed. Kubernetes sees only ${healthyCount - 1} of 3 running.`);
    setSlots((prev) => prev.map((s) => (s.slot === target.slot ? { ...s, state: 'gone' } : s)));

    schedule(() => {
      setCaption(`Control Plane automatically starts replacement App ${nextNum}...`);
      setSlots((prev) =>
        prev.map((s) =>
          s.slot === target.slot ? { ...s, label: `App ${nextNum}`, state: 'creating' } : s,
        ),
      );
    }, 650);

    schedule(() => {
      setSlots((prev) =>
        prev.map((s) => (s.slot === target.slot ? { ...s, state: 'healthy' } : s)),
      );
      setCaption(`Self-healed! App ${nextNum} is live — back to 3 of 3 healthy copies.`);
    }, 1450);
  };

  const indigo = isDark ? '#818cf8' : '#4f46e5';
  const green = isDark ? '#34d399' : '#059669';
  const rose = isDark ? '#fb7185' : '#e11d48';
  const card = isDark ? '#15182b' : '#ffffff';
  const ink = isDark ? '#f4f4f5' : '#141416';
  const muted = isDark ? '#71717a' : '#71717a';
  const positions = [
    { x: 520, y: 132 },
    { x: 670, y: 132 },
    { x: 820, y: 132 },
  ];

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-900/6 dark:border-white/8 px-6 sm:px-8 py-4">
        <div className="text-sm sm:text-base font-medium text-zinc-900 dark:text-zinc-100">
          Like a thermostat — Kubernetes constantly keeps reality matching your goal
        </div>

        <button
          type="button"
          onClick={() => crashPod()}
          disabled={healthyCount === 0}
          className="rounded-full bg-zinc-950 dark:bg-white px-4 py-1.5 text-xs font-medium text-white dark:text-zinc-950 hover:opacity-90 disabled:opacity-40 transition cursor-pointer"
        >
          Crash a Pod
        </button>
      </div>

      <div className="px-4 py-6 sm:px-10 sm:py-8 bg-gradient-to-b from-white via-[var(--bg-paper)]/50 to-[var(--bg-paper)]/80 dark:from-[#14172b] dark:to-[#0d0f1e]">
        <svg
          viewBox="0 0 920 250"
          className="w-full h-auto select-none"
          role="img"
          aria-label="Simple self-healing diagram showing a Goal of 3 thermostat watching 3 clickable app pods"
        >
          <defs>
            <filter id="k8sShadow" x="-25%" y="-25%" width="150%" height="150%">
              <feDropShadow dx="0" dy="10" stdDeviation="12" floodColor="#1e1b4b" floodOpacity={isDark ? '0.45' : '0.09'} />
            </filter>
          </defs>
          {/* Connection Bridge */}
          <line
            x1="286"
            y1="132"
            x2="438"
            y2="132"
            stroke={isRepairing ? indigo : isDark ? '#2e3148' : '#d8daf0'}
            strokeWidth={isRepairing ? 3.5 : 2.5}
            strokeDasharray={isRepairing ? '8 6' : undefined}
            className={isRepairing ? 'animate-dash-flow' : undefined}
          />
          <text
            x="362"
            y="114"
            textAnchor="middle"
            fontSize="12.5"
            fontFamily="Inter, sans-serif"
            fontWeight="600"
            fill={isRepairing ? indigo : muted}
          >
            {isRepairing ? 'Repairing…' : 'Watching'}
          </text>

          {/* Left: Smart Thermostat ("Desired State") */}
          <g transform="translate(175, 132)" filter="url(#k8sShadow)">
            <circle
              cx="0"
              cy="0"
              r="92"
              fill={card}
              stroke={isRepairing ? indigo : green}
              strokeWidth="2.4"
            />
            <text
              x="0"
              y="-34"
              textAnchor="middle"
              fontSize="12"
              fontFamily="JetBrains Mono, monospace"
              fontWeight="600"
              fill={muted}
            >
              DESIRED GOAL
            </text>
            <text
              x="0"
              y="14"
              textAnchor="middle"
              fontSize="44"
              fontFamily="Plus Jakarta Sans, Inter, sans-serif"
              fontWeight="800"
              fill={isRepairing ? indigo : green}
            >
              {`${healthyCount} / 3`}
            </text>
            <text
              x="0"
              y="44"
              textAnchor="middle"
              fontSize="13.5"
              fontFamily="Inter, sans-serif"
              fontWeight="500"
              fill={ink}
            >
              {isRepairing ? 'Healing drift' : 'All healthy'}
            </text>
          </g>

          {/* Right: Open Cluster Arena Holding 3 Large Clickable Pods */}
          <rect
            x="438"
            y="38"
            width="454"
            height="188"
            rx="28"
            fill={isDark ? 'rgba(255,255,255,0.03)' : 'rgba(255,255,255,0.72)'}
            stroke={isDark ? 'rgba(255,255,255,0.1)' : 'rgba(20,20,22,0.08)'}
            strokeWidth="1.5"
          />
          <text
            x="665"
            y="66"
            textAnchor="middle"
            fontSize="12"
            fontFamily="JetBrains Mono, monospace"
            fill={muted}
          >
            YOUR RUNNING SERVERS (CLICK ANY CIRCLE)
          </text>

          {slots.map((pod, idx) => {
            const pos = positions[idx];
            const isHealthy = pod.state === 'healthy';
            const isGone = pod.state === 'gone';
            const stroke = isHealthy ? green : isGone ? rose : indigo;
            const fill = isHealthy
              ? isDark
                ? 'rgba(52,211,153,0.14)'
                : '#ecfdf5'
              : isGone
                ? isDark
                  ? 'rgba(251,113,133,0.14)'
                  : '#fff1f2'
                : isDark
                  ? 'rgba(129,140,248,0.16)'
                  : '#eef2ff';

            return (
              <g
                key={pod.slot}
                transform={`translate(${pos.x}, ${pos.y + 8})`}
                onClick={() => isHealthy && crashPod(pod.slot)}
                className={isHealthy ? 'cursor-pointer' : undefined}
              >
                <motion.circle
                  cx="0"
                  cy="0"
                  animate={{
                    r: isGone ? 36 : 52,
                    opacity: isGone ? 0.45 : 1,
                  }}
                  transition={{ duration: 0.3 }}
                  fill={fill}
                  stroke={stroke}
                  strokeWidth="2.6"
                  strokeDasharray={pod.state === 'creating' ? '6 5' : undefined}
                />
                <text
                  x="0"
                  y="3"
                  textAnchor="middle"
                  fontSize="16"
                  fontFamily="Plus Jakarta Sans, Inter, sans-serif"
                  fontWeight="700"
                  fill={ink}
                >
                  {isGone ? 'Crashed' : pod.label}
                </text>
                <text
                  x="0"
                  y="24"
                  textAnchor="middle"
                  fontSize="11.5"
                  fontFamily="Inter, sans-serif"
                  fill={stroke}
                >
                  {isHealthy ? 'Healthy' : isGone ? 'Removed' : 'Starting…'}
                </text>
              </g>
            );
          })}
        </svg>

        <div className="mt-4 rounded-2xl border border-zinc-900/6 dark:border-white/8 bg-white dark:bg-[#15182b] px-6 py-3.5 text-center text-sm sm:text-[15px] text-zinc-700 dark:text-zinc-300">
          {caption}
        </div>
      </div>
    </div>
  );
}
