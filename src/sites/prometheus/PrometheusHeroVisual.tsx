import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Flame } from 'lucide-react';
import { useTheme } from '../../utils/theme';

const INITIAL_SERIES = [38, 42, 40, 46, 44, 48, 45, 43, 47, 45];

export function PrometheusHeroVisual() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const [points, setPoints] = useState<number[]>(INITIAL_SERIES);
  const [spikeActive, setSpikeActive] = useState(false);
  const [scrapeCount, setScrapeCount] = useState(12);

  useEffect(() => {
    const id = window.setInterval(() => {
      setScrapeCount((c) => c + 1);
      setPoints((prev) => {
        const nextVal = spikeActive
          ? 78 + Math.round(Math.random() * 18)
          : 36 + Math.round(Math.random() * 16);
        return [...prev.slice(1), nextVal];
      });
    }, 1800);
    return () => window.clearInterval(id);
  }, [spikeActive]);

  const latest = points[points.length - 1];
  const polylinePoints = points
    .map((v, i) => {
      const x = 16 + (i * 348) / (points.length - 1);
      const y = 130 - v * 1.1;
      return `${x},${y}`;
    })
    .join(' ');

  const areaPoints = `16,130 ${polylinePoints} 364,130`;
  const accent = isDark ? '#fb923c' : '#ea580c';

  return (
    <div className="bg-white dark:bg-[#151821]">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-200/75 dark:border-zinc-800/80 px-6 sm:px-9 py-5">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="h-2 w-2 rounded-full bg-orange-500 animate-pulse" />
            <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-zinc-400">
              Pull-Based Scraping
            </span>
          </div>
          <h2 className="font-display text-lg sm:text-xl font-semibold text-zinc-950 dark:text-white">
            Prometheus pulls /metrics on a timer and graphs time-series live
          </h2>
        </div>

        <button
          type="button"
          onClick={() => setSpikeActive((s) => !s)}
          className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-medium transition cursor-pointer ${
            spikeActive
              ? 'bg-rose-600 text-white hover:bg-rose-500'
              : 'bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 hover:bg-zinc-800 dark:hover:bg-zinc-200'
          }`}
        >
          <Flame className="h-3.5 w-3.5" />
          {spikeActive ? 'Calm Traffic' : 'Trigger Traffic Spike'}
        </button>
      </div>

      <div className="bg-dot-grid px-5 py-8 sm:px-10 sm:py-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          {/* Left: Pull Scrape Flow */}
          <div className="lg:col-span-5 space-y-3">
            {[
              { name: 'api-service', endpoint: ':8080/metrics', rps: spikeActive ? '1,840/s' : '420/s' },
              { name: 'checkout-worker', endpoint: ':9091/metrics', rps: spikeActive ? '920/s' : '210/s' },
              { name: 'postgres-exporter', endpoint: ':9187/metrics', rps: spikeActive ? '610/s' : '145/s' },
            ].map((target, idx) => (
              <div
                key={target.name}
                className="flex items-center justify-between gap-3 rounded-2xl border border-zinc-200/85 dark:border-zinc-800 bg-white dark:bg-[#151821] px-5 py-4"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <motion.span
                    animate={{ scale: [1, 1.35, 1], opacity: [0.6, 1, 0.6] }}
                    transition={{ duration: 1.8, delay: idx * 0.25, repeat: Infinity }}
                    className="h-2.5 w-2.5 rounded-full bg-orange-500 shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-zinc-950 dark:text-white truncate">
                      {target.name}
                    </div>
                    <div className="font-mono text-xs text-zinc-400">{target.endpoint}</div>
                  </div>
                </div>
                <span className="font-mono text-sm font-bold text-orange-600 dark:text-orange-400 shrink-0">
                  {target.rps}
                </span>
              </div>
            ))}
          </div>

          {/* Right: Large Live Time-Series Graph */}
          <div className="lg:col-span-7 rounded-2xl border border-zinc-200/85 dark:border-zinc-800 bg-white dark:bg-[#151821] p-6">
            <div className="flex items-baseline justify-between gap-2 mb-4">
              <div>
                <div className="font-mono text-xs text-zinc-400">
                  rate(http_requests_total[1m])
                </div>
                <div className="font-mono text-3xl font-bold text-zinc-950 dark:text-white mt-0.5">
                  {`${latest * 24} req/s`}
                </div>
              </div>
              <span className="font-mono text-xs text-zinc-400">
                {`Scrape #${scrapeCount}`}
              </span>
            </div>

            <svg viewBox="0 0 380 140" className="w-full h-40 overflow-visible">
              <defs>
                <linearGradient id="promAreaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={accent} stopOpacity="0.22" />
                  <stop offset="100%" stopColor={accent} stopOpacity="0" />
                </linearGradient>
              </defs>
              <line
                x1="16"
                y1="130"
                x2="364"
                y2="130"
                stroke={isDark ? '#27272a' : '#e4e4e7'}
                strokeWidth="1.5"
              />
              <polygon points={areaPoints} fill="url(#promAreaGrad)" />
              <polyline
                fill="none"
                stroke={accent}
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={polylinePoints}
              />
              <circle
                cx="364"
                cy={130 - latest * 1.1}
                r="6"
                fill={accent}
              />
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
}
