import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  Database,
  Flame,
  Power,
  RefreshCw,
  Server,
  Zap,
} from 'lucide-react';

interface HeroTarget {
  id: string;
  name: string;
  port: string;
  kind: 'api' | 'db';
  baseSamples: number;
  latencyMs: number;
}

const INITIAL_TARGETS: HeroTarget[] = [
  { id: 'api-1', name: 'api-1', port: ':8080/metrics', kind: 'api', baseSamples: 48, latencyMs: 11 },
  { id: 'api-2', name: 'api-2', port: ':8080/metrics', kind: 'api', baseSamples: 52, latencyMs: 14 },
  { id: 'db-exporter', name: 'db-exporter', port: ':9187/metrics', kind: 'db', baseSamples: 64, latencyMs: 19 },
];

export function PrometheusHeroVisual() {
  const [api2Down, setApi2Down] = useState(false);
  const [tick, setTick] = useState(1);
  const [scraping, setScraping] = useState(true);
  const [samplesHistory, setSamplesHistory] = useState<number[]>([
    158, 162, 166, 164, 169, 163, 165, 168, 164, 167,
  ]);
  const [totalIngested, setTotalIngested] = useState(16420);

  useEffect(() => {
    let pulseOff: ReturnType<typeof setTimeout> | undefined;

    const interval = setInterval(() => {
      setScraping(true);
      setTick((prev) => prev + 1);
      setSamplesHistory((prev) => {
        const base = api2Down ? 112 : 164;
        const jitter = Math.round((Math.sin(Date.now() / 700) + 1) * 4 - 2);
        const nextVal = Math.max(80, base + jitter);
        return [...prev.slice(1), nextVal];
      });
      setTotalIngested((prev) => prev + (api2Down ? 112 : 164));

      if (pulseOff) clearTimeout(pulseOff);
      pulseOff = setTimeout(() => setScraping(false), 850);
    }, 2000);

    const initialOff = setTimeout(() => setScraping(false), 850);
    return () => {
      clearInterval(interval);
      clearTimeout(initialOff);
      if (pulseOff) clearTimeout(pulseOff);
    };
  }, [api2Down]);

  const latestRate = samplesHistory[samplesHistory.length - 1] ?? 164;
  const upCount = api2Down ? 2 : 3;

  // Build sparkline SVG path
  const sparkW = 190;
  const sparkH = 40;
  const minVal = 70;
  const maxVal = 190;
  const points = samplesHistory
    .map((val, idx) => {
      const x = (idx / (samplesHistory.length - 1)) * sparkW;
      const y = sparkH - ((val - minVal) / (maxVal - minVal)) * (sparkH - 6) - 3;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
  const areaPoints = `0,${sparkH} ${points} ${sparkW},${sparkH}`;

  return (
    <div className="rounded-2xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900/95 p-4 sm:p-5 shadow-xl">
      {/* Header Bar */}
      <div className="flex items-center justify-between gap-2 pb-3 mb-4 border-b border-zinc-100 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <span className="relative flex h-2.5 w-2.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-orange-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-orange-500" />
          </span>
          <span className="font-mono text-xs font-bold text-slate-800 dark:text-slate-100">
            Live Scrape Loop
          </span>
          <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-orange-500/12 text-orange-700 dark:text-orange-300 border border-orange-500/20">
            every 2s
          </span>
        </div>
        <div className="font-mono text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
          <RefreshCw
            className={`h-3 w-3 text-orange-500 transition-transform duration-500 ${
              scraping ? 'rotate-180' : ''
            }`}
          />
          scrape #{tick}
        </div>
      </div>

      {/* Animated Topology: Prometheus -> 3 Targets */}
      <div className="relative grid grid-cols-12 gap-2 items-center mb-4">
        {/* Left: Prometheus Server Node */}
        <div className="col-span-4">
          <div className="rounded-xl border-2 border-orange-500/40 dark:border-orange-400/40 bg-orange-50/70 dark:bg-orange-950/30 p-3 text-center shadow-sm">
            <div className="mx-auto mb-1.5 flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-orange-500 to-amber-500 text-white shadow-md">
              <Flame className="h-5 w-5" />
            </div>
            <div className="font-display text-xs font-extrabold text-slate-900 dark:text-white">
              Prometheus
            </div>
            <div className="font-mono text-[10px] text-orange-700 dark:text-orange-300 mt-0.5">
              HTTP Pull
            </div>
            <div className="mt-2 pt-1.5 border-t border-orange-200/70 dark:border-orange-800/50 font-mono text-[10px] text-slate-600 dark:text-slate-300">
              {upCount}/3 UP
            </div>
          </div>
        </div>

        {/* Center: Animated Pull Arrows SVG */}
        <div className="col-span-3 flex items-center justify-center">
          <svg
            viewBox="0 0 90 132"
            className="w-full h-32 overflow-visible"
            aria-label="Pull scraping connections"
          >
            {[22, 66, 110].map((y, idx) => {
              const isDown = idx === 1 && api2Down;
              const strokeClass = isDown
                ? 'stroke-rose-400/70 dark:stroke-rose-500/70'
                : 'stroke-orange-400/80 dark:stroke-orange-400/70';
              return (
                <g key={y}>
                  <path
                    d={`M 0 66 C 35 66, 45 ${y}, 88 ${y}`}
                    fill="none"
                    strokeWidth="2"
                    strokeDasharray={isDown ? '4 4' : '5 3'}
                    className={`${strokeClass} ${isDown ? '' : 'animate-dash-flow'}`}
                  />
                  {/* Outgoing GET /metrics pulse */}
                  <AnimatePresence>
                    {scraping && (
                      <motion.circle
                        key={`req-${tick}-${idx}`}
                        r="3.5"
                        fill={isDown ? '#f43f5e' : '#f97316'}
                        initial={{ cx: 4, cy: 66, opacity: 1 }}
                        animate={{
                          cx: isDown ? [4, 48, 52] : [4, 45, 86, 45, 4],
                          cy: isDown ? [66, y, y] : [66, y, y, y, 66],
                          opacity: isDown ? [1, 1, 0] : [1, 1, 1, 1, 0],
                        }}
                        transition={{ duration: 0.8, ease: 'easeInOut' }}
                      />
                    )}
                  </AnimatePresence>
                  {isDown && (
                    <text
                      x="54"
                      y={y - 6}
                      className="fill-rose-600 dark:fill-rose-400 font-mono text-[8px] font-bold"
                    >
                      ERR
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        </div>

        {/* Right: 3 Targets */}
        <div className="col-span-5 space-y-2">
          {INITIAL_TARGETS.map((target) => {
            const isDown = target.id === 'api-2' && api2Down;
            return (
              <motion.div
                key={target.id}
                animate={
                  scraping && !isDown
                    ? { scale: [1, 1.02, 1] }
                    : isDown
                      ? { x: [0, -2, 2, 0] }
                      : {}
                }
                transition={{ duration: 0.35 }}
                className={`rounded-xl border px-2.5 py-2 transition-colors ${
                  isDown
                    ? 'border-rose-300 dark:border-rose-800/80 bg-rose-50/80 dark:bg-rose-950/30'
                    : 'border-zinc-200 dark:border-slate-800 bg-zinc-50/80 dark:bg-slate-800/60'
                }`}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <div className="flex items-center gap-1.5 min-w-0">
                    {target.kind === 'db' ? (
                      <Database className="h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
                    ) : (
                      <Server
                        className={`h-3.5 w-3.5 shrink-0 ${
                          isDown
                            ? 'text-rose-500'
                            : 'text-slate-600 dark:text-slate-300'
                        }`}
                      />
                    )}
                    <span className="font-mono text-[11px] font-bold text-slate-900 dark:text-white truncate">
                      {target.name}
                    </span>
                  </div>
                  <span
                    className={`font-mono text-[10px] font-bold px-1.5 py-0.5 rounded-md shrink-0 ${
                      isDown
                        ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                        : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                    }`}
                  >
                    up={isDown ? '0' : '1'}
                  </span>
                </div>
                <div className="mt-0.5 flex items-center justify-between font-mono text-[9.5px] text-slate-500 dark:text-slate-400">
                  <span className="truncate">{target.port}</span>
                  <span>{isDown ? 'conn refused' : `${target.latencyMs}ms`}</span>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* Live Metric & Ingestion Sparkline */}
      <div className="rounded-xl border border-zinc-200/90 dark:border-slate-800 bg-zinc-50/80 dark:bg-slate-950/70 p-3 mb-3.5">
        <div className="flex items-center justify-between gap-2 mb-2">
          <div>
            <div className="flex items-center gap-1.5 text-[10.5px] font-semibold text-slate-500 dark:text-slate-400">
              <Activity className="h-3 w-3 text-orange-500" />
              Sample Ingestion Rate
            </div>
            <div className="font-mono text-sm font-bold text-slate-900 dark:text-white">
              {latestRate}{' '}
              <span className="text-[11px] font-normal text-slate-500 dark:text-slate-400">
                samples / scrape
              </span>
            </div>
          </div>
          <div className="text-right">
            <div className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
              TSDB Total
            </div>
            <div className="font-mono text-xs font-bold text-orange-600 dark:text-orange-400">
              {totalIngested.toLocaleString()}
            </div>
          </div>
        </div>

        <svg
          viewBox={`0 0 ${sparkW} ${sparkH}`}
          className="w-full h-10 overflow-visible"
          aria-label="Sample ingestion sparkline"
        >
          <defs>
            <linearGradient id="promHeroSpark" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={api2Down ? '#f43f5e' : '#f97316'} stopOpacity="0.32" />
              <stop offset="100%" stopColor={api2Down ? '#f43f5e' : '#f97316'} stopOpacity="0.02" />
            </linearGradient>
          </defs>
          <polygon points={areaPoints} fill="url(#promHeroSpark)" />
          <polyline
            fill="none"
            stroke={api2Down ? '#f43f5e' : '#ea580c'}
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={points}
          />
        </svg>

        {/* Synthesized up metric readout */}
        <div
          className={`mt-2 rounded-lg px-2.5 py-1.5 font-mono text-[11px] flex items-center justify-between ${
            api2Down
              ? 'bg-rose-500/12 text-rose-700 dark:text-rose-300 border border-rose-500/25'
              : 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20'
          }`}
        >
          <span className="truncate">
            up&#123;instance=&quot;api-2&quot;&#125; == {api2Down ? '0' : '1'}
          </span>
          <span className="font-bold uppercase text-[9.5px] ml-2 shrink-0">
            {api2Down ? 'FIRING' : 'OK'}
          </span>
        </div>
      </div>

      {/* Interactive Toggle CTA */}
      <button
        type="button"
        onClick={() => setApi2Down((v) => !v)}
        className={`w-full inline-flex items-center justify-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-bold transition cursor-pointer shadow-xs ${
          api2Down
            ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
            : 'bg-rose-600 hover:bg-rose-500 text-white'
        }`}
      >
        {api2Down ? (
          <>
            <Zap className="h-3.5 w-3.5" />
            Restore api-2 (Flip up == 1)
          </>
        ) : (
          <>
            <Power className="h-3.5 w-3.5" />
            Take Down api-2 (Trigger up == 0)
          </>
        )}
      </button>
    </div>
  );
}
