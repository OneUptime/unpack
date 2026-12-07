import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Play, Square, Terminal, Trash2, Zap } from 'lucide-react';
import { InteractiveLab } from '../../components/LearningBlocks';
import { useTheme } from '../../utils/theme';

type Stage = 'image' | 'created' | 'running' | 'stopped';
type TransitionEdge = 'run' | 'create' | 'start-created' | 'stop' | 'start-stopped' | 'rm' | null;

interface StationMeta {
  id: Stage;
  label: string;
  subtitle: string;
  cx: number;
  lightAccent: string;
  darkAccent: string;
  dotClass: string;
  badgeClass: string;
}

const STATIONS: StationMeta[] = [
  {
    id: 'image',
    label: 'Image',
    subtitle: 'Read-only blueprint',
    cx: 115,
    lightAccent: '#0284c7',
    darkAccent: '#38bdf8',
    dotClass: 'bg-sky-500',
    badgeClass: 'bg-sky-500/12 text-sky-700 dark:text-sky-300',
  },
  {
    id: 'created',
    label: 'Created',
    subtitle: 'Layer allocated',
    cx: 345,
    lightAccent: '#0891b2',
    darkAccent: '#22d3ee',
    dotClass: 'bg-cyan-500',
    badgeClass: 'bg-cyan-500/12 text-cyan-700 dark:text-cyan-300',
  },
  {
    id: 'running',
    label: 'Running',
    subtitle: 'PID 1 on :8080',
    cx: 575,
    lightAccent: '#059669',
    darkAccent: '#34d399',
    dotClass: 'bg-emerald-500',
    badgeClass: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300',
  },
  {
    id: 'stopped',
    label: 'Stopped',
    subtitle: 'Exited · files kept',
    cx: 805,
    lightAccent: '#d97706',
    darkAccent: '#fbbf24',
    dotClass: 'bg-amber-500',
    badgeClass: 'bg-amber-500/12 text-amber-700 dark:text-amber-300',
  },
];

interface LiveSummary {
  command: string;
  takeaway: string;
}

const INITIAL_SUMMARY: LiveSummary = {
  command: 'docker images nginx:alpine',
  takeaway:
    'The read-only nginx:alpine image is ready on disk. Click docker run to create a container layer and launch it in one step.',
};

export function LabLifecycleMachine() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const [stage, setStage] = useState<Stage>('image');
  const [lastEdge, setLastEdge] = useState<TransitionEdge>(null);
  const [exitCode, setExitCode] = useState<number | null>(null);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [summary, setSummary] = useState<LiveSummary>(INITIAL_SUMMARY);
  const timerRef = useRef<number | null>(null);

  const clearPendingTimer = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  useEffect(() => {
    return () => clearPendingTimer();
  }, []);

  const reset = () => {
    clearPendingTimer();
    setStage('image');
    setLastEdge(null);
    setExitCode(null);
    setIsTransitioning(false);
    setSummary(INITIAL_SUMMARY);
  };

  const handleRun = () => {
    if (stage !== 'image' || isTransitioning) return;
    clearPendingTimer();
    setIsTransitioning(true);
    setExitCode(null);
    setStage('created');
    setLastEdge('run');
    setSummary({
      command: 'docker run -d --name web -p 8080:80 nginx:alpine',
      takeaway:
        'docker run first creates a thin writable container layer from the image, then starts nginx as PID 1.',
    });

    timerRef.current = window.setTimeout(() => {
      setStage('running');
      setLastEdge('run');
      setIsTransitioning(false);
      setSummary({
        command: 'docker run -d --name web -p 8080:80 nginx:alpine',
        takeaway:
          'docker run created the container and started nginx in one command — your web container is now live on port 8080.',
      });
      timerRef.current = null;
    }, 420);
  };

  const handleCreateOnly = () => {
    if (stage !== 'image' || isTransitioning) return;
    clearPendingTimer();
    setStage('created');
    setLastEdge('create');
    setExitCode(null);
    setSummary({
      command: 'docker create --name web -p 8080:80 nginx:alpine',
      takeaway:
        'Container filesystem and network config are allocated, but the process has not started yet. Click docker start to launch it.',
    });
  };

  const handleStop = () => {
    if (stage !== 'running' || isTransitioning) return;
    clearPendingTimer();
    setStage('stopped');
    setLastEdge('stop');
    setExitCode(0);
    setSummary({
      command: 'docker stop web',
      takeaway:
        'docker stop sends SIGTERM so nginx exits cleanly (Exit 0). The container is no longer using CPU, but its writable files remain on disk.',
    });
  };

  const handleStart = () => {
    if ((stage !== 'created' && stage !== 'stopped') || isTransitioning) return;
    clearPendingTimer();
    const fromStopped = stage === 'stopped';
    setStage('running');
    setLastEdge(fromStopped ? 'start-stopped' : 'start-created');
    setExitCode(null);
    setSummary({
      command: 'docker start web',
      takeaway: fromStopped
        ? 'docker start wakes the stopped container right back up — reusing its preserved writable layer and port mapping.'
        : 'docker start spawns PID 1 inside the already-created container so nginx begins serving traffic on port 8080.',
    });
  };

  const handleRemove = () => {
    if ((stage !== 'stopped' && stage !== 'created') || isTransitioning) return;
    clearPendingTimer();
    setStage('image');
    setLastEdge('rm');
    setExitCode(null);
    setSummary({
      command: 'docker rm web',
      takeaway:
        'docker rm permanently deletes the container and its writable layer — while the read-only nginx:alpine image stays cached and ready.',
    });
  };

  const activeStation = STATIONS.find((s) => s.id === stage) ?? STATIONS[0];
  const activeAccent = isDark ? activeStation.darkAccent : activeStation.lightAccent;

  const ink = isDark ? '#f5f5f7' : '#0f1115';
  const subInk = isDark ? '#a1a1aa' : '#64748b';
  const mutedLine = isDark ? 'rgba(255,255,255,0.14)' : 'rgba(15,23,42,0.14)';
  const pillFill = isDark ? '#151821' : '#ffffff';
  const pillStroke = isDark ? 'rgba(255,255,255,0.12)' : 'rgba(15,23,42,0.10)';
  const highlightStroke = isDark ? '#38bdf8' : '#0284c7';

  const runArcHighlighted = stage === 'image' || lastEdge === 'run';
  const stopLineHighlighted = stage === 'running' || lastEdge === 'stop';
  const startArcHighlighted = stage === 'stopped' || lastEdge === 'start-stopped';
  const rmArcHighlighted = stage === 'stopped' || lastEdge === 'rm';
  const createLineHighlighted = lastEdge === 'create' || (isTransitioning && stage === 'created');
  const startCreatedLineHighlighted = stage === 'created' || lastEdge === 'start-created';

  const actionButtons = [
    {
      id: 'run',
      label: 'docker run',
      icon: Zap,
      enabled: stage === 'image' && !isTransitioning,
      primary: stage === 'image',
      onClick: handleRun,
    },
    {
      id: 'stop',
      label: 'docker stop',
      icon: Square,
      enabled: stage === 'running' && !isTransitioning,
      primary: stage === 'running',
      onClick: handleStop,
    },
    {
      id: 'start',
      label: 'docker start',
      icon: Play,
      enabled: (stage === 'created' || stage === 'stopped') && !isTransitioning,
      primary: stage === 'created',
      onClick: handleStart,
    },
    {
      id: 'rm',
      label: 'docker rm',
      icon: Trash2,
      enabled: (stage === 'stopped' || stage === 'created') && !isTransitioning,
      primary: false,
      onClick: handleRemove,
    },
  ];

  return (
    <InteractiveLab
      title="Container Lifecycle"
      subtitle="Step a container through its four core states — from a read-only image to a live process, stopped shell, and clean removal."
      onReset={reset}
      controls={
        <div className="inline-flex items-center gap-2 rounded-full border border-zinc-900/8 dark:border-white/10 bg-white dark:bg-[#151821] px-4 py-1.5 text-sm font-medium text-zinc-700 dark:text-zinc-200">
          <span className={`h-2.5 w-2.5 rounded-full ${activeStation.dotClass}`} />
          <span>{activeStation.label}</span>
          <span className="text-zinc-300 dark:text-zinc-600" aria-hidden="true">
            ·
          </span>
          <code className="font-mono text-zinc-500 dark:text-zinc-400">nginx:alpine</code>
        </div>
      }
    >
      {/* Spacious 4-Station Sculptural SVG Stage */}
      <div className="rounded-3xl bg-white dark:bg-[#151821] border border-zinc-900/8 dark:border-white/10 px-4 py-6 sm:px-8 sm:py-8 shadow-[0_1px_2px_rgba(15,23,42,0.03),0_18px_42px_-26px_rgba(15,23,42,0.14)] overflow-x-auto">
        <svg
          viewBox="0 0 920 264"
          className="w-full min-w-[640px] h-auto select-none"
          role="img"
          aria-label="Four-station Docker container lifecycle flow: Image, Created, Running, and Stopped"
        >
          <defs>
            <filter id="lifecycleCardShadow" x="-18%" y="-22%" width="136%" height="156%">
              <feDropShadow
                dx="0"
                dy="8"
                stdDeviation="10"
                floodColor="#0f172a"
                floodOpacity={isDark ? '0.42' : '0.08'}
              />
            </filter>
            <linearGradient id="lifecycleCardSurface" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={isDark ? '#1d2230' : '#ffffff'} />
              <stop offset="100%" stopColor={isDark ? '#151924' : '#f8fafc'} />
            </linearGradient>
            <radialGradient id="lifecycleAura" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor={activeAccent} stopOpacity={isDark ? '0.22' : '0.14'} />
              <stop offset="100%" stopColor={activeAccent} stopOpacity="0" />
            </radialGradient>
            <marker
              id="lifecycleArrowMuted"
              viewBox="0 0 10 10"
              refX="8.5"
              refY="5"
              markerWidth="6.5"
              markerHeight="6.5"
              orient="auto-start-reverse"
            >
              <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill={mutedLine} />
            </marker>
            <marker
              id="lifecycleArrowActive"
              viewBox="0 0 10 10"
              refX="8.5"
              refY="5"
              markerWidth="6.5"
              markerHeight="6.5"
              orient="auto-start-reverse"
            >
              <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill={highlightStroke} />
            </marker>
          </defs>

          {/* Calm ambient spotlight gliding smoothly behind the active station */}
          <motion.g
            animate={{ x: activeStation.cx - 115 }}
            transition={{ type: 'spring', stiffness: 210, damping: 28 }}
          >
            <ellipse cx="115" cy="126" rx="135" ry="72" fill="url(#lifecycleAura)" />
          </motion.g>

          {/* Straight flow connectors between adjacent stations */}
          <path
            d="M 206 126 L 250 126"
            fill="none"
            stroke={createLineHighlighted ? highlightStroke : mutedLine}
            strokeWidth={createLineHighlighted ? 2.2 : 1.75}
            markerEnd={
              createLineHighlighted ? 'url(#lifecycleArrowActive)' : 'url(#lifecycleArrowMuted)'
            }
          />
          <path
            d="M 436 126 L 480 126"
            fill="none"
            stroke={startCreatedLineHighlighted ? highlightStroke : mutedLine}
            strokeWidth={startCreatedLineHighlighted ? 2.2 : 1.75}
            markerEnd={
              startCreatedLineHighlighted
                ? 'url(#lifecycleArrowActive)'
                : 'url(#lifecycleArrowMuted)'
            }
          />
          <path
            d="M 666 126 L 710 126"
            fill="none"
            stroke={stopLineHighlighted ? highlightStroke : mutedLine}
            strokeWidth={stopLineHighlighted ? 2.4 : 1.75}
            markerEnd={
              stopLineHighlighted ? 'url(#lifecycleArrowActive)' : 'url(#lifecycleArrowMuted)'
            }
          />
          <text
            x="688"
            y="112"
            textAnchor="middle"
            fontSize="14"
            fontFamily="JetBrains Mono, monospace"
            fontWeight="600"
            fill={stopLineHighlighted ? highlightStroke : subInk}
          >
            stop
          </text>

          {/* Top-left express arc: Image -> Running (docker run) */}
          <path
            d="M 115 75 Q 335 8 555 75"
            fill="none"
            stroke={runArcHighlighted ? highlightStroke : mutedLine}
            strokeWidth={runArcHighlighted ? 2.4 : 1.6}
            strokeDasharray={stage === 'image' ? '6 5' : undefined}
            markerEnd={
              runArcHighlighted ? 'url(#lifecycleArrowActive)' : 'url(#lifecycleArrowMuted)'
            }
          />
          <g transform="translate(281, 27)">
            <rect
              width="108"
              height="28"
              rx="14"
              fill={pillFill}
              stroke={runArcHighlighted ? highlightStroke : pillStroke}
              strokeWidth={runArcHighlighted ? 1.5 : 1}
            />
            <text
              x="54"
              y="19"
              textAnchor="middle"
              fontSize="14"
              fontFamily="JetBrains Mono, monospace"
              fontWeight="600"
              fill={runArcHighlighted ? highlightStroke : subInk}
            >
              docker run
            </text>
          </g>

          {/* Top-right restart arc: Stopped -> Running (docker start) */}
          <path
            d="M 805 75 Q 700 18 595 75"
            fill="none"
            stroke={startArcHighlighted ? highlightStroke : mutedLine}
            strokeWidth={startArcHighlighted ? 2.4 : 1.6}
            strokeDasharray={stage === 'stopped' ? '6 5' : undefined}
            markerEnd={
              startArcHighlighted ? 'url(#lifecycleArrowActive)' : 'url(#lifecycleArrowMuted)'
            }
          />
          <g transform="translate(640, 32)">
            <rect
              width="120"
              height="28"
              rx="14"
              fill={pillFill}
              stroke={startArcHighlighted ? highlightStroke : pillStroke}
              strokeWidth={startArcHighlighted ? 1.5 : 1}
            />
            <text
              x="60"
              y="19"
              textAnchor="middle"
              fontSize="14"
              fontFamily="JetBrains Mono, monospace"
              fontWeight="600"
              fill={startArcHighlighted ? highlightStroke : subInk}
            >
              docker start
            </text>
          </g>

          {/* Bottom cleanup arc: Stopped -> Image (docker rm) */}
          <path
            d="M 805 177 Q 460 282 115 177"
            fill="none"
            stroke={rmArcHighlighted ? highlightStroke : mutedLine}
            strokeWidth={rmArcHighlighted ? 2.4 : 1.6}
            strokeDasharray={stage === 'stopped' ? '6 5' : undefined}
            markerEnd={
              rmArcHighlighted ? 'url(#lifecycleArrowActive)' : 'url(#lifecycleArrowMuted)'
            }
          />
          <g transform="translate(409, 216)">
            <rect
              width="102"
              height="28"
              rx="14"
              fill={pillFill}
              stroke={rmArcHighlighted ? highlightStroke : pillStroke}
              strokeWidth={rmArcHighlighted ? 1.5 : 1}
            />
            <text
              x="51"
              y="19"
              textAnchor="middle"
              fontSize="14"
              fontFamily="JetBrains Mono, monospace"
              fontWeight="600"
              fill={rmArcHighlighted ? highlightStroke : subInk}
            >
              docker rm
            </text>
          </g>

          {/* 4 Sculptural Station Cards */}
          {STATIONS.map((station) => {
            const isActive = station.id === stage;
            const accent = isDark ? station.darkAccent : station.lightAccent;
            const isClickableCreate = station.id === 'created' && stage === 'image' && !isTransitioning;

            return (
              <motion.g
                key={station.id}
                animate={{ y: isActive ? -3 : 0 }}
                transition={{ type: 'spring', stiffness: 260, damping: 26 }}
                onClick={isClickableCreate ? handleCreateOnly : undefined}
                style={{ cursor: isClickableCreate ? 'pointer' : 'default' }}
              >
                <rect
                  x={station.cx - 87}
                  y="79"
                  width="174"
                  height="94"
                  rx="20"
                  fill="url(#lifecycleCardSurface)"
                  stroke={isActive ? accent : pillStroke}
                  strokeWidth={isActive ? 2.2 : 1.3}
                  filter="url(#lifecycleCardShadow)"
                />

                {/* Top accent pill indicator */}
                <rect
                  x={station.cx - 22}
                  y="91"
                  width="44"
                  height="4.5"
                  rx="2.25"
                  fill={isActive ? accent : mutedLine}
                  fillOpacity={isActive ? 0.9 : 0.7}
                />

                <text
                  x={station.cx}
                  y="128"
                  textAnchor="middle"
                  fontSize="18"
                  fontFamily="Inter, sans-serif"
                  fontWeight="700"
                  fill={isActive ? ink : subInk}
                >
                  {station.label}
                </text>

                <text
                  x={station.cx}
                  y="151"
                  textAnchor="middle"
                  fontSize="14"
                  fontFamily="Inter, sans-serif"
                  fontWeight="500"
                  fill={subInk}
                >
                  {station.subtitle}
                </text>
              </motion.g>
            );
          })}
        </svg>

        {/* Sleek 1-Click Action Pills */}
        <div className="mt-6 pt-6 border-t border-zinc-900/6 dark:border-white/8 flex flex-wrap items-center justify-center gap-3">
          {actionButtons.map((btn) => {
            const Icon = btn.icon;
            return (
              <button
                key={btn.id}
                type="button"
                disabled={!btn.enabled}
                onClick={btn.onClick}
                className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 font-mono text-sm font-semibold transition ${
                  btn.enabled && btn.primary
                    ? 'bg-zinc-950 hover:bg-zinc-800 dark:bg-white dark:hover:bg-zinc-200 text-white dark:text-zinc-950 shadow-sm cursor-pointer'
                    : btn.enabled
                      ? 'border border-zinc-900/12 dark:border-white/15 bg-white dark:bg-[#1b202d] text-zinc-900 dark:text-zinc-100 hover:border-sky-500/60 hover:bg-sky-50/50 dark:hover:bg-sky-500/10 shadow-xs cursor-pointer'
                      : 'border border-zinc-900/6 dark:border-white/6 bg-zinc-100/70 dark:bg-white/[0.03] text-zinc-400 dark:text-zinc-600 cursor-not-allowed'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {btn.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Crisp Live State, Command Pill & Plain-English Takeaway Bar */}
      <div className="mt-6 rounded-2xl bg-white dark:bg-[#151821] border border-zinc-900/8 dark:border-white/10 p-5 sm:p-6 shadow-[0_6px_20px_-14px_rgba(15,23,42,0.14)]">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <span
              className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1 text-sm font-semibold ${activeStation.badgeClass}`}
            >
              <span className={`h-2 w-2 rounded-full ${activeStation.dotClass}`} />
              {activeStation.label}
            </span>
            {exitCode !== null && (
              <span className="rounded-full bg-zinc-100 dark:bg-white/8 px-3 py-1 font-mono text-sm font-medium text-zinc-700 dark:text-zinc-300">
                Exit {exitCode}
              </span>
            )}
          </div>

          <div className="inline-flex items-center gap-2 rounded-full border border-zinc-900/8 dark:border-white/10 bg-zinc-50 dark:bg-white/[0.05] px-4 py-1.5 font-mono text-sm text-zinc-900 dark:text-zinc-100 max-w-full overflow-x-auto">
            <Terminal className="h-4 w-4 shrink-0 text-sky-600 dark:text-sky-400" />
            <code className="whitespace-nowrap">
              <span className="text-sky-600 dark:text-sky-400 mr-1.5">$</span>
              {summary.command}
            </code>
          </div>
        </div>

        <p className="text-sm sm:text-base text-zinc-700 dark:text-zinc-300 leading-relaxed">
          {summary.takeaway}
        </p>
      </div>
    </InteractiveLab>
  );
}
