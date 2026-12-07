import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { RefreshCw } from 'lucide-react';
import { InteractiveLab } from '../../components/LearningBlocks';
import { useTheme } from '../../utils/theme';

interface TargetNode {
  id: 'api' | 'worker' | 'db';
  name: string;
  endpoint: string;
  online: boolean;
  latencyMs: number;
  requests: number;
  y: number;
}

const INITIAL_TARGETS: TargetNode[] = [
  { id: 'api', name: 'api', endpoint: ':8080/metrics', online: true, latencyMs: 11, requests: 1420, y: 66 },
  { id: 'worker', name: 'worker', endpoint: ':9091/metrics', online: true, latencyMs: 8, requests: 640, y: 164 },
  { id: 'db', name: 'db', endpoint: ':9187/metrics', online: true, latencyMs: 14, requests: 9210, y: 262 },
];

export function Lab1ScrapeLoop() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const [targets, setTargets] = useState<TargetNode[]>(INITIAL_TARGETS);
  const [pullCount, setPullCount] = useState(1);
  const [isPulling, setIsPulling] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const triggerPullPulse = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }
    setIsPulling(true);
    timerRef.current = window.setTimeout(() => {
      setIsPulling(false);
      timerRef.current = null;
    }, 650);
  };

  const handlePullNow = () => {
    setPullCount((c) => c + 1);
    setTargets((prev) =>
      prev.map((t, idx) =>
        t.online
          ? {
              ...t,
              requests: t.requests + 18 + idx * 7,
              latencyMs: 8 + ((pullCount + idx * 3) % 9),
            }
          : t,
      ),
    );
    triggerPullPulse();
  };

  const handleToggleTarget = (id: TargetNode['id']) => {
    setPullCount((c) => c + 1);
    setTargets((prev) =>
      prev.map((t) => (t.id === id ? { ...t, online: !t.online } : t)),
    );
    triggerPullPulse();
  };

  const handleReset = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setTargets(INITIAL_TARGETS);
    setPullCount(1);
    setIsPulling(false);
  };

  const upCount = targets.filter((t) => t.online).length;
  const downTargets = targets.filter((t) => !t.online);
  const hasOutage = downTargets.length > 0;

  // Theme-aware museum palette for SVG
  const orange = isDark ? '#fb923c' : '#ea580c';
  const emerald = isDark ? '#34d399' : '#059669';
  const rose = isDark ? '#fb7185' : '#e11d48';
  const ink = isDark ? '#f4f4f5' : '#0f172a';
  const muted = isDark ? '#94a3b8' : '#71717a';
  const cardBg = isDark ? '#151821' : '#ffffff';
  const cardBorder = isDark ? 'rgba(255,255,255,0.12)' : 'rgba(15,23,42,0.10)';
  const hubFill = hasOutage
    ? isDark
      ? 'rgba(251,113,133,0.10)'
      : '#fff1f2'
    : isDark
      ? 'rgba(251,146,60,0.10)'
      : '#fff7ed';
  const hubStroke = hasOutage ? rose : orange;

  return (
    <InteractiveLab
      title="Prometheus Pull Loop & Outage Detection"
      subtitle="Click Pull Now to scrape /metrics, or click any target to take it offline and watch Prometheus flip up from 1 to 0."
      onReset={handleReset}
      controls={
        <div className="flex items-center gap-2.5">
          <span
            className={`hidden sm:inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 font-mono text-xs font-semibold ${
              hasOutage
                ? 'bg-rose-500/12 text-rose-600 dark:text-rose-300'
                : 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300'
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${hasOutage ? 'bg-rose-500' : 'bg-emerald-500'}`}
            />
            {upCount} / {targets.length} UP
          </span>

          <button
            type="button"
            onClick={handlePullNow}
            className="inline-flex items-center gap-2 rounded-full bg-orange-600 hover:bg-orange-500 px-4 py-2 text-xs sm:text-sm font-semibold text-white shadow-xs transition cursor-pointer"
          >
            <motion.span
              animate={{ rotate: isPulling ? 180 : 0 }}
              transition={{ duration: 0.45, ease: 'easeOut' }}
              className="inline-flex"
            >
              <RefreshCw className="h-3.5 w-3.5" />
            </motion.span>
            Pull Now
          </button>
        </div>
      }
    >
      {/* Main Sculptural SVG Stage */}
      <div className="rounded-3xl border border-zinc-900/8 dark:border-white/10 bg-white dark:bg-[#151821] p-5 sm:p-8 shadow-[0_16px_44px_-22px_rgba(15,23,42,0.13)] dark:shadow-[0_20px_50px_-22px_rgba(0,0,0,0.68)]">
        <div className="overflow-x-auto">
          <svg
            viewBox="0 0 860 328"
            className="w-full min-w-[620px] h-auto select-none"
            role="img"
            aria-label={`Prometheus pulling /metrics from api, worker, and db targets. ${upCount} of 3 targets are currently up.`}
          >
            <defs>
              <filter id="promHubShadow" x="-20%" y="-20%" width="140%" height="140%">
                <feDropShadow
                  dx="0"
                  dy="10"
                  stdDeviation="12"
                  floodColor={hasOutage ? '#be123c' : '#c2410c'}
                  floodOpacity={isDark ? '0.32' : '0.10'}
                />
              </filter>
            </defs>

            {/* Connecting Pull Curves (Prometheus -> 3 Targets) */}
            {targets.map((target) => {
              const startY = 164 + (target.y - 164) * 0.28;
              const pathD = `M 256 ${startY} C 350 ${startY}, 420 ${target.y}, 516 ${target.y}`;
              const midX = 386;
              const midY = (startY + target.y) / 2;

              return (
                <g key={`link-${target.id}`}>
                  <path
                    d={pathD}
                    fill="none"
                    stroke={target.online ? orange : rose}
                    strokeOpacity={target.online ? 0.72 : 0.45}
                    strokeWidth={target.online ? 2.5 : 2}
                    strokeDasharray={target.online ? '7 6' : '4 6'}
                    className={target.online ? 'animate-dash-flow' : undefined}
                  />

                  {/* Smooth Scrape Sweep Following Exact Bezier Wire */}
                  {isPulling && (
                    <motion.path
                      key={`pulse-${target.id}-${pullCount}`}
                      d={pathD}
                      fill="none"
                      stroke={target.online ? orange : rose}
                      strokeWidth="3.5"
                      strokeLinecap="round"
                      initial={{ pathLength: 0, opacity: 0.95 }}
                      animate={{
                        pathLength: target.online ? 1 : 0.45,
                        opacity: [0.95, 0.95, 0],
                      }}
                      transition={{ duration: 0.55, ease: 'easeInOut' }}
                    />
                  )}

                  {/* Clean Pill Label on Wire */}
                  <rect
                    x={midX - 54}
                    y={midY - 13}
                    width="108"
                    height="26"
                    rx="13"
                    fill={cardBg}
                    stroke={target.online ? (isDark ? 'rgba(251,146,60,0.35)' : '#fed7aa') : rose}
                    strokeWidth="1.25"
                  />
                  <text
                    x={midX}
                    y={midY + 4}
                    textAnchor="middle"
                    fontSize="11.5"
                    fontFamily="JetBrains Mono, monospace"
                    fontWeight="600"
                    fill={target.online ? orange : rose}
                  >
                    {target.online ? 'GET /metrics' : 'scrape failed'}
                  </text>
                </g>
              );
            })}

            {/* Left: Sculptural Prometheus Hub */}
            <motion.g
              animate={{ scale: isPulling ? 1.015 : 1 }}
              transition={{ duration: 0.25 }}
              style={{ transformOrigin: '146px 164px' }}
            >
              <rect
                x="36"
                y="74"
                width="220"
                height="180"
                rx="26"
                fill={hubFill}
                stroke={hubStroke}
                strokeWidth="2.4"
                filter="url(#promHubShadow)"
              />
              <text
                x="146"
                y="116"
                textAnchor="middle"
                fontSize="21"
                fontFamily="Inter, sans-serif"
                fontWeight="700"
                fill={ink}
              >
                Prometheus
              </text>
              <text
                x="146"
                y="138"
                textAnchor="middle"
                fontSize="12.5"
                fontFamily="JetBrains Mono, monospace"
                fill={muted}
              >
                Pull Engine · TSDB
              </text>

              {/* Big Status Pill Inside Hub */}
              <rect
                x="68"
                y="158"
                width="156"
                height="42"
                rx="14"
                fill={cardBg}
                stroke={hasOutage ? rose : emerald}
                strokeOpacity="0.4"
                strokeWidth="1.5"
              />
              <text
                x="146"
                y="185"
                textAnchor="middle"
                fontSize="18"
                fontFamily="JetBrains Mono, monospace"
                fontWeight="700"
                fill={hasOutage ? rose : emerald}
              >
                {`${upCount} / ${targets.length} UP`}
              </text>

              <text
                x="146"
                y="228"
                textAnchor="middle"
                fontSize="12"
                fontFamily="JetBrains Mono, monospace"
                fill={muted}
              >
                {`Scrape #${pullCount}`}
              </text>
            </motion.g>

            {/* Right: 3 Interactive Targets (api, worker, db) */}
            {targets.map((target) => {
              const isUp = target.online;
              const badgeFill = isUp
                ? isDark
                  ? 'rgba(52,211,153,0.16)'
                  : '#ecfdf5'
                : rose;
              const badgeText = isUp ? emerald : '#ffffff';

              return (
                <g
                  key={target.id}
                  role="button"
                  tabIndex={0}
                  aria-label={`Toggle ${target.name} target. Currently ${isUp ? 'online with up equals 1' : 'offline with up equals 0'}`}
                  onClick={() => handleToggleTarget(target.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleToggleTarget(target.id);
                    }
                  }}
                  className="cursor-pointer"
                >
                  <rect
                    x="516"
                    y={target.y - 38}
                    width="308"
                    height="76"
                    rx="20"
                    fill={
                      isUp
                        ? cardBg
                        : isDark
                          ? 'rgba(251,113,133,0.10)'
                          : '#fff1f2'
                    }
                    stroke={isUp ? cardBorder : rose}
                    strokeWidth={isUp ? 1.6 : 2.2}
                  />

                  {/* Connection Port Dot */}
                  <circle
                    cx="516"
                    cy={target.y}
                    r="5.5"
                    fill={isUp ? orange : rose}
                  />

                  {/* Status Dot */}
                  <circle
                    cx="544"
                    cy={target.y - 9}
                    r="5"
                    fill={isUp ? emerald : rose}
                  />

                  {/* Service Name & Endpoint */}
                  <text
                    x="556"
                    y={target.y - 4}
                    fontSize="17"
                    fontFamily="JetBrains Mono, monospace"
                    fontWeight="700"
                    fill={ink}
                  >
                    {target.name}
                  </text>
                  <text
                    x="556"
                    y={target.y + 18}
                    fontSize="12"
                    fontFamily={isUp ? 'JetBrains Mono, monospace' : 'Inter, sans-serif'}
                    fontWeight={isUp ? '500' : '500'}
                    fill={isUp ? muted : rose}
                  >
                    {isUp ? `${target.endpoint} · ${target.latencyMs}ms` : 'Down · click to restore'}
                  </text>

                  {/* Synthetic up=1 / up=0 Pill */}
                  <rect
                    x="732"
                    y={target.y - 18}
                    width="76"
                    height="36"
                    rx="12"
                    fill={badgeFill}
                  />
                  <text
                    x="770"
                    y={target.y + 5}
                    textAnchor="middle"
                    fontSize="13.5"
                    fontFamily="JetBrains Mono, monospace"
                    fontWeight="700"
                    fill={badgeText}
                  >
                    {isUp ? 'up = 1' : 'up = 0'}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Clean Luminous Synthetic Time-Series Strip */}
        <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-3">
          {targets.map((target) => (
            <button
              key={target.id}
              type="button"
              onClick={() => handleToggleTarget(target.id)}
              className={`flex items-center justify-between rounded-2xl border px-4 py-3 font-mono text-xs sm:text-sm transition cursor-pointer ${
                target.online
                  ? 'border-zinc-900/8 dark:border-white/10 bg-zinc-50/80 dark:bg-[#0f121a] text-zinc-700 dark:text-zinc-300 hover:border-orange-400/60'
                  : 'border-rose-500/35 bg-rose-50/70 dark:bg-rose-950/25 text-rose-700 dark:text-rose-300'
              }`}
            >
              <span>
                up&#123;job=&quot;{target.name}&quot;&#125;
              </span>
              <span
                className={`font-bold text-base tabular-nums ${
                  target.online
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-rose-600 dark:text-rose-400'
                }`}
              >
                {target.online ? '1' : '0'}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Crisp Plain-English Takeaway */}
      <div className="mt-6 rounded-2xl border border-zinc-900/8 dark:border-white/10 bg-white dark:bg-[#151821] px-6 py-4 text-center text-sm sm:text-base text-zinc-700 dark:text-zinc-300">
        {hasOutage
          ? `Outage detected immediately: ${downTargets.map((t) => t.name).join(' & ')} stopped answering /metrics, so Prometheus wrote up = 0 without needing the crashed service to send a single byte.`
          : 'Click any target card above to simulate a crash — because Prometheus pulls on a schedule, missing replies instantly flip up from 1 to 0.'}
      </div>
    </InteractiveLab>
  );
}
