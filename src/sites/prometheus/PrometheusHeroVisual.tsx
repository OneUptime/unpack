import { useState } from 'react';
import { motion } from 'framer-motion';
import { useTheme } from '../../utils/theme';

export function PrometheusHeroVisual() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const [spike, setSpike] = useState(false);

  const orange = isDark ? '#fb923c' : '#c2410c';
  const card = isDark ? '#211912' : '#ffffff';
  const ink = isDark ? '#f4f4f5' : '#141416';
  const muted = '#71717a';
  const lineBg = isDark ? '#33261b' : '#eadbc9';

  const calmCurve = 'M 490 175 L 550 172 L 610 176 L 670 168 L 730 171 L 790 166 L 850 169';
  const spikeCurve = 'M 490 175 L 550 172 L 610 168 L 670 96 L 730 62 L 790 78 L 850 68';

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-900/6 dark:border-white/8 px-6 sm:px-8 py-4">
        <div className="text-sm sm:text-base font-medium text-zinc-900 dark:text-zinc-100">
          Prometheus checks your services every 15 seconds and draws the live curve
        </div>

        <div className="inline-flex rounded-full border border-zinc-900/10 dark:border-white/10 bg-[var(--bg-paper)] p-1">
          <button
            type="button"
            onClick={() => setSpike(false)}
            className={`rounded-full px-4 py-1.5 text-xs font-medium transition cursor-pointer ${
              !spike
                ? 'bg-zinc-950 dark:bg-white text-white dark:text-zinc-950'
                : 'text-zinc-600 dark:text-zinc-400'
            }`}
          >
            Calm Traffic
          </button>
          <button
            type="button"
            onClick={() => setSpike(true)}
            className={`rounded-full px-4 py-1.5 text-xs font-medium transition cursor-pointer ${
              spike ? 'bg-orange-600 text-white' : 'text-zinc-600 dark:text-zinc-400'
            }`}
          >
            Traffic Spike
          </button>
        </div>
      </div>

      <div className="px-4 py-6 sm:px-10 sm:py-8 bg-gradient-to-b from-white via-[var(--bg-paper)]/50 to-[var(--bg-paper)]/80 dark:from-[#1c150f] dark:to-[#130e0a]">
        <svg
          viewBox="0 0 920 242"
          className="w-full h-auto select-none"
          role="img"
          aria-label="Simple pull-scraping diagram showing Prometheus collecting numbers from apps and plotting a smooth time-series graph"
        >
          {/* Pull lines */}
          <path d="M 190 72 H 275 M 190 124 H 275 M 190 176 H 275" stroke={orange} strokeWidth="2.2" strokeDasharray="6 5" className="animate-dash-flow" />
          <line x1="405" y1="124" x2="462" y2="124" stroke={orange} strokeWidth="2.8" />

          {/* 3 Clean Targets */}
          {[
            { y: 48, label: 'Web App' },
            { y: 100, label: 'API Server' },
            { y: 152, label: 'Database' },
          ].map((item) => (
            <g key={item.label}>
              <rect x="40" y={item.y} width="150" height="46" rx="12" fill={card} stroke={lineBg} strokeWidth="1.8" />
              <text x="115" y={item.y + 28} textAnchor="middle" fontSize="14.5" fontFamily="Inter, -apple-system, sans-serif" fontWeight="600" fill={ink}>
                {item.label}
              </text>
            </g>
          ))}

          {/* Prometheus Collector */}
          <rect x="275" y="72" width="130" height="104" rx="22" fill={isDark ? 'rgba(251,146,60,0.14)' : '#fff7ed'} stroke={orange} strokeWidth="2.6" />
          <text x="340" y="118" textAnchor="middle" fontSize="16" fontFamily="Inter, -apple-system, sans-serif" fontWeight="700" fill={orange}>
            Prometheus
          </text>
          <text x="340" y="140" textAnchor="middle" fontSize="12" fontFamily="JetBrains Mono, monospace" fill={muted}>
            GET /metrics
          </text>

          {/* Giant Clean Time-Series Chart */}
          <rect x="462" y="34" width="420" height="180" rx="22" fill={card} stroke={lineBg} strokeWidth="1.8" />
          <text x="490" y="64" fontSize="12" fontFamily="JetBrains Mono, monospace" fill={muted}>
            REQUESTS PER SECOND
          </text>
          <text x="854" y="64" textAnchor="end" fontSize="18" fontFamily="JetBrains Mono, monospace" fontWeight="700" fill={orange}>
            {spike ? '2,400 / s' : '420 / s'}
          </text>
          <line x1="490" y1="188" x2="854" y2="188" stroke={lineBg} strokeWidth="1.5" />
          <motion.path
            d={spike ? spikeCurve : calmCurve}
            animate={{ d: spike ? spikeCurve : calmCurve }}
            transition={{ duration: 0.45, ease: 'easeInOut' }}
            fill="none"
            stroke={orange}
            strokeWidth="4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <motion.circle
            cx="850"
            r="6.5"
            fill={orange}
            animate={{ cy: spike ? 68 : 169 }}
            transition={{ duration: 0.45, ease: 'easeInOut' }}
          />
        </svg>

        <div className="mt-4 rounded-2xl border border-zinc-900/6 dark:border-white/8 bg-white dark:bg-[#211912] px-6 py-3.5 text-center text-sm sm:text-[15px] text-zinc-700 dark:text-zinc-300">
          {spike
            ? 'Every scrape adds a fresh timestamped number — letting PromQL spot traffic surges in seconds.'
            : 'Apps simply expose plain numbers at /metrics, and Prometheus pulls them cleanly on a steady beat.'}
        </div>
      </div>
    </div>
  );
}
