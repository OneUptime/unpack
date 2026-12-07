import { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Play } from 'lucide-react';
import { InteractiveLab } from '../../components/LearningBlocks';
import { useTheme } from '../../utils/theme';

type SyscallId = 'read' | 'socket' | 'spawn';
type CrossingPhase = 'user' | 'gate-down' | 'kernel' | 'gate-up' | 'returned';

interface SyscallScenario {
  id: SyscallId;
  label: string;
  userCall: string;
  syscallTag: string;
  subsystemId: 'vfs' | 'net' | 'sched';
  returnBadge: string;
  latencyLabel: string;
  takeaway: string;
}

const SCENARIOS: SyscallScenario[] = [
  {
    id: 'read',
    label: 'Read File',
    userCall: 'read(fd=3, buf, 4096)',
    syscallTag: 'SYS_read (#0)',
    subsystemId: 'vfs',
    returnBadge: 'Returned: 28 bytes',
    latencyLabel: '0.4 µs',
    takeaway:
      'User apps can never read your SSD directly — read() traps through the Syscall Gate so the Linux Kernel checks permissions and safely returns 28 bytes.',
  },
  {
    id: 'socket',
    label: 'Open Socket',
    userCall: 'connect(fd=4, :443)',
    syscallTag: 'SYS_connect (#42)',
    subsystemId: 'net',
    returnBadge: 'Returned: fd 4 ready',
    latencyLabel: '12 ms',
    takeaway:
      'Applications cannot send raw packets on your network card — connect() crosses into the Kernel TCP/IP stack to complete the handshake and return a live socket.',
  },
  {
    id: 'spawn',
    label: 'Spawn Process',
    userCall: 'clone(SIGCHLD)',
    syscallTag: 'SYS_clone (#56)',
    subsystemId: 'sched',
    returnBadge: 'Returned: PID 4912',
    latencyLabel: '65 µs',
    takeaway:
      'Only the Kernel can create processes and manage CPU cores — clone() traps into Ring 0, wires Copy-on-Write memory, and returns the new child PID 4912.',
  },
];

const KERNEL_SUBSYSTEMS = [
  { id: 'vfs' as const, title: 'File System (VFS)', hw: 'Page Cache · NVMe SSD', x: 70 },
  { id: 'net' as const, title: 'TCP/IP Network', hw: 'Sockets · Network Card', x: 327 },
  { id: 'sched' as const, title: 'Process Scheduler', hw: 'PIDs · CPU & RAM', x: 584 },
];

export function SyscallCrossingLab() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const [selectedId, setSelectedId] = useState<SyscallId>('read');
  const [phase, setPhase] = useState<CrossingPhase>('returned');
  const timersRef = useRef<number[]>([]);

  const scenario = SCENARIOS.find((s) => s.id === selectedId) ?? SCENARIOS[0];

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  useEffect(() => {
    return () => clearTimers();
  }, [clearTimers]);

  const runCrossing = useCallback(() => {
    clearTimers();
    setPhase('user');

    const timeline: [number, CrossingPhase][] = [
      [260, 'gate-down'],
      [660, 'kernel'],
      [1180, 'gate-up'],
      [1580, 'returned'],
    ];

    timeline.forEach(([ms, nextPhase]) => {
      const id = window.setTimeout(() => {
        timersRef.current = timersRef.current.filter((t) => t !== id);
        setPhase(nextPhase);
      }, ms);
      timersRef.current.push(id);
    });
  }, [clearTimers]);

  const handleSelect = (id: SyscallId) => {
    setSelectedId(id);
    runCrossing();
  };

  const handleReset = () => {
    clearTimers();
    setSelectedId('read');
    setPhase('returned');
  };

  // Theme-aware museum-grade SVG colors
  const sky = isDark ? '#38bdf8' : '#0284c7';
  const amber = isDark ? '#fbbf24' : '#d97706';
  const emerald = isDark ? '#34d399' : '#059669';
  const cardFill = isDark ? '#1a1e2c' : '#ffffff';
  const subFill = isDark ? '#141722' : '#f8fafc';
  const cardStroke = isDark ? 'rgba(255,255,255,0.1)' : 'rgba(15,23,42,0.09)';
  const wireIdle = isDark ? 'rgba(255,255,255,0.13)' : 'rgba(15,23,42,0.13)';
  const ink = isDark ? '#f5f5f7' : '#0f1115';
  const muted = isDark ? '#9ca3af' : '#64748b';

  const downActive = phase === 'user' || phase === 'gate-down' || phase === 'kernel';
  const gateActive = phase === 'gate-down' || phase === 'gate-up';
  const kernelActive = phase === 'kernel';
  const upActive = phase === 'gate-up' || phase === 'returned';

  const ringLabel =
    phase === 'user'
      ? 'Ring 3 · User Call'
      : phase === 'gate-down'
        ? 'Ring 3 → 0 · Trap'
        : phase === 'kernel'
          ? 'Ring 0 · Kernel'
          : phase === 'gate-up'
            ? 'Ring 0 → 3 · Return'
            : 'Ring 3 · Completed';

  return (
    <InteractiveLab
      title="Crossing the Syscall Boundary"
      subtitle="Pick an operation to watch the CPU trap from unprivileged User Space across the Syscall Gate into the Linux Kernel and return."
      onReset={handleReset}
      controls={
        <button
          type="button"
          onClick={runCrossing}
          className="inline-flex items-center gap-1.5 rounded-full bg-zinc-950 dark:bg-white px-4 py-2 text-xs font-semibold text-white dark:text-zinc-950 hover:opacity-90 transition cursor-pointer"
        >
          <Play className="h-3 w-3 fill-current" />
          Trace Again
        </button>
      }
    >
      <div className="space-y-5">
        {/* Main Luminous Porcelain Stage */}
        <div className="rounded-3xl border border-zinc-900/8 dark:border-white/10 bg-white dark:bg-[#151821] p-5 sm:p-8 shadow-[0_18px_50px_-30px_rgba(15,23,42,0.16)] dark:shadow-[0_24px_60px_-24px_rgba(0,0,0,0.6)]">
          {/* Top Bar: 3 Simple Operation Buttons + Headline Privilege & Latency */}
          <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-zinc-900/6 dark:border-white/8">
            <div
              role="group"
              aria-label="Linux syscall operations"
              className="inline-flex flex-wrap items-center rounded-full border border-zinc-900/8 dark:border-white/10 bg-zinc-100/85 dark:bg-white/[0.05] p-1 gap-0.5"
            >
              {SCENARIOS.map((item) => {
                const active = item.id === selectedId;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelect(item.id)}
                    className={`rounded-full px-4 py-1.5 text-xs sm:text-sm font-semibold transition cursor-pointer ${
                      active
                        ? 'bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 shadow-xs'
                        : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-3.5">
              <span
                className={`rounded-full px-3 py-1 font-mono text-xs font-semibold ${
                  kernelActive || phase === 'gate-down'
                    ? 'bg-amber-500/15 text-amber-800 dark:text-amber-300'
                    : upActive
                      ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300'
                      : 'bg-sky-500/12 text-sky-700 dark:text-sky-300'
                }`}
              >
                {ringLabel}
              </span>
              <span className="font-mono text-2xl sm:text-3xl font-bold tracking-tight text-zinc-950 dark:text-white">
                {scenario.latencyLabel}
              </span>
            </div>
          </div>

          {/* Sculptural User Space → Syscall Gate → Linux Kernel SVG */}
          <div className="pt-6">
            <svg
              viewBox="0 0 880 356"
              className="w-full h-auto select-none"
              role="img"
              aria-label="Sculptural Linux architecture showing User Space crossing the Syscall Gate into Linux Kernel and returning"
            >
              <defs>
                <filter id="scLabShadow" x="-10%" y="-15%" width="120%" height="140%">
                  <feDropShadow
                    dx="0"
                    dy="8"
                    stdDeviation="10"
                    floodColor="#0f172a"
                    floodOpacity={isDark ? '0.42' : '0.07'}
                  />
                </filter>
                <radialGradient id="scLabGateGlow" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor={amber} stopOpacity={isDark ? '0.16' : '0.1'} />
                  <stop offset="100%" stopColor={amber} stopOpacity="0" />
                </radialGradient>
              </defs>

              <ellipse cx="440" cy="176" rx="390" ry="64" fill="url(#scLabGateGlow)" />

              {/* Left Downward Crossing Lane: User Space -> Syscall Gate -> Kernel */}
              <line
                x1="215"
                y1="106"
                x2="215"
                y2="236"
                stroke={downActive || upActive ? amber : wireIdle}
                strokeOpacity={downActive ? 1 : 0.45}
                strokeWidth={downActive ? 2.8 : 1.8}
              />
              <polygon
                points="215,243 209,233 221,233"
                fill={downActive || upActive ? amber : wireIdle}
                fillOpacity={downActive ? 1 : 0.45}
              />

              {/* Right Upward Return Lane: Kernel -> Syscall Gate -> User Space */}
              <line
                x1="665"
                y1="244"
                x2="665"
                y2="114"
                stroke={upActive ? emerald : wireIdle}
                strokeWidth={upActive ? 2.8 : 1.8}
              />
              <polygon
                points="665,107 659,117 671,117"
                fill={upActive ? emerald : wireIdle}
              />

              {/* ZONE 1: USER SPACE (RING 3) */}
              <g filter="url(#scLabShadow)">
                <rect
                  x="44"
                  y="14"
                  width="792"
                  height="92"
                  rx="22"
                  fill={cardFill}
                  stroke={phase === 'user' ? sky : phase === 'returned' ? emerald : cardStroke}
                  strokeWidth={phase === 'user' || phase === 'returned' ? 2 : 1.4}
                />
                <text
                  x="72"
                  y="39"
                  fontSize="11"
                  fontFamily="JetBrains Mono, monospace"
                  fontWeight="600"
                  letterSpacing="1.3"
                  fill={sky}
                >
                  USER SPACE · RING 3 (UNPRIVILEGED)
                </text>
                <text
                  x="808"
                  y="39"
                  textAnchor="end"
                  fontSize="12"
                  fontFamily="Inter, -apple-system, sans-serif"
                  fill={muted}
                >
                  Your Application
                </text>

                {/* Outbound C Call Pill */}
                <rect
                  x="72"
                  y="52"
                  width="286"
                  height="38"
                  rx="12"
                  fill={
                    phase === 'user'
                      ? isDark
                        ? 'rgba(56,189,248,0.14)'
                        : '#f0f9ff'
                      : subFill
                  }
                  stroke={phase === 'user' ? sky : cardStroke}
                  strokeWidth={phase === 'user' ? 1.6 : 1.1}
                />
                <text
                  x="215"
                  y="76"
                  textAnchor="middle"
                  fontSize="14"
                  fontFamily="JetBrains Mono, monospace"
                  fontWeight="600"
                  fill={ink}
                >
                  {scenario.userCall}
                </text>

                {/* Return Result Pill */}
                <rect
                  x="522"
                  y="52"
                  width="286"
                  height="38"
                  rx="12"
                  fill={
                    phase === 'returned'
                      ? isDark
                        ? 'rgba(52,211,153,0.15)'
                        : '#ecfdf5'
                      : subFill
                  }
                  stroke={phase === 'returned' ? emerald : cardStroke}
                  strokeWidth={phase === 'returned' ? 1.8 : 1.1}
                />
                <text
                  x="665"
                  y="76"
                  textAnchor="middle"
                  fontSize="14"
                  fontFamily="JetBrains Mono, monospace"
                  fontWeight="600"
                  fill={phase === 'returned' ? emerald : muted}
                >
                  {phase === 'returned' ? scenario.returnBadge : 'Waiting for kernel…'}
                </text>
              </g>

              {/* ZONE 2: SYSCALL GATE (PRIVILEGE BOUNDARY) */}
              <g>
                <rect
                  x="44"
                  y="148"
                  width="792"
                  height="54"
                  rx="16"
                  fill={isDark ? 'rgba(251,191,36,0.1)' : '#fffbeb'}
                  stroke={amber}
                  strokeOpacity={gateActive ? 0.9 : 0.45}
                  strokeWidth={gateActive ? 2.2 : 1.4}
                  strokeDasharray="6 4"
                />

                {/* Left Aperture: syscall trap */}
                <rect
                  x="138"
                  y="160"
                  width="154"
                  height="30"
                  rx="15"
                  fill={cardFill}
                  stroke={phase === 'gate-down' ? amber : cardStroke}
                  strokeWidth={phase === 'gate-down' ? 1.8 : 1.1}
                />
                <text
                  x="215"
                  y="179"
                  textAnchor="middle"
                  fontSize="12.5"
                  fontFamily="JetBrains Mono, monospace"
                  fontWeight="700"
                  fill={amber}
                >
                  syscall ↓ Ring 0
                </text>

                {/* Center Label: Syscall Gate & Number */}
                <text
                  x="440"
                  y="171"
                  textAnchor="middle"
                  fontSize="12"
                  fontFamily="JetBrains Mono, monospace"
                  fontWeight="700"
                  letterSpacing="1.1"
                  fill={isDark ? '#fde68a' : '#92400e'}
                >
                  SYSCALL GATE
                </text>
                <text
                  x="440"
                  y="190"
                  textAnchor="middle"
                  fontSize="12.5"
                  fontFamily="JetBrains Mono, monospace"
                  fontWeight="600"
                  fill={amber}
                >
                  {scenario.syscallTag}
                </text>

                {/* Right Aperture: sysret return */}
                <rect
                  x="588"
                  y="160"
                  width="154"
                  height="30"
                  rx="15"
                  fill={cardFill}
                  stroke={phase === 'gate-up' ? emerald : cardStroke}
                  strokeWidth={phase === 'gate-up' ? 1.8 : 1.1}
                />
                <text
                  x="665"
                  y="179"
                  textAnchor="middle"
                  fontSize="12.5"
                  fontFamily="JetBrains Mono, monospace"
                  fontWeight="700"
                  fill={emerald}
                >
                  sysret ↑ Ring 3
                </text>
              </g>

              {/* ZONE 3: LINUX KERNEL (RING 0) */}
              <g filter="url(#scLabShadow)">
                <rect
                  x="44"
                  y="244"
                  width="792"
                  height="100"
                  rx="22"
                  fill={cardFill}
                  stroke={kernelActive ? amber : cardStroke}
                  strokeWidth={kernelActive ? 2 : 1.4}
                />
                <text
                  x="72"
                  y="269"
                  fontSize="11"
                  fontFamily="JetBrains Mono, monospace"
                  fontWeight="600"
                  letterSpacing="1.3"
                  fill={amber}
                >
                  LINUX KERNEL · RING 0 (FULL HARDWARE ACCESS)
                </text>
                <text
                  x="808"
                  y="269"
                  textAnchor="end"
                  fontSize="12"
                  fontFamily="Inter, -apple-system, sans-serif"
                  fill={muted}
                >
                  Protected Subsystems
                </text>

                {KERNEL_SUBSYSTEMS.map((sub) => {
                  const isTarget = scenario.subsystemId === sub.id;
                  const lit = isTarget && (kernelActive || upActive);
                  return (
                    <g key={sub.id} opacity={isTarget ? 1 : 0.45}>
                      <rect
                        x={sub.x}
                        y="282"
                        width="226"
                        height="48"
                        rx="14"
                        fill={
                          lit
                            ? isDark
                              ? 'rgba(251,191,36,0.14)'
                              : '#fffbeb'
                            : subFill
                        }
                        stroke={lit ? amber : cardStroke}
                        strokeWidth={lit ? 1.8 : 1.1}
                      />
                      <text
                        x={sub.x + 113}
                        y="303"
                        textAnchor="middle"
                        fontSize="14"
                        fontFamily="Inter, -apple-system, sans-serif"
                        fontWeight="600"
                        fill={ink}
                      >
                        {sub.title}
                      </text>
                      <text
                        x={sub.x + 113}
                        y="321"
                        textAnchor="middle"
                        fontSize="11.5"
                        fontFamily="JetBrains Mono, monospace"
                        fill={lit ? amber : muted}
                      >
                        {sub.hw}
                      </text>
                    </g>
                  );
                })}
              </g>

              {/* Calm Gliding Downward Orb (User -> Gate -> Kernel) */}
              <motion.circle
                cx="215"
                r="6"
                fill={amber}
                initial={false}
                animate={{
                  cy:
                    phase === 'user'
                      ? 112
                      : phase === 'gate-down'
                        ? 175
                        : 236,
                  opacity: downActive ? 1 : 0,
                }}
                transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
              />

              {/* Calm Gliding Return Orb (Kernel -> Gate -> User) */}
              <motion.circle
                cx="665"
                r="6"
                fill={emerald}
                initial={false}
                animate={{
                  cy:
                    phase === 'returned'
                      ? 112
                      : phase === 'gate-up'
                        ? 175
                        : 236,
                  opacity: phase === 'gate-up' ? 1 : 0,
                }}
                transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
              />
            </svg>
          </div>
        </div>

        {/* Single Crisp Plain-English Takeaway Line */}
        <div className="flex items-center gap-3 rounded-2xl border border-zinc-900/8 dark:border-white/10 bg-white dark:bg-[#151821] px-6 py-4 shadow-[0_6px_22px_-16px_rgba(15,23,42,0.14)]">
          <span
            className="h-2.5 w-2.5 shrink-0 rounded-full"
            style={{ backgroundColor: upActive ? emerald : amber }}
          />
          <p className="text-sm sm:text-[15.5px] leading-relaxed text-zinc-700 dark:text-zinc-300">
            {scenario.takeaway}
          </p>
        </div>
      </div>
    </InteractiveLab>
  );
}
