import { useState } from 'react';
import { motion } from 'framer-motion';
import { useTheme } from '../../utils/theme';

export function HeroErrorBudgetWidget() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const [outageMin, setOutageMin] = useState(10);

  const maxMin = 43.2; // 99.9% SLO monthly budget
  const remainingMin = Math.max(0, maxMin - outageMin);
  const pct = Math.max(0, Math.round((remainingMin / maxMin) * 100));
  const empty = pct === 0;
  const low = pct > 0 && pct <= 35;

  const tone = empty
    ? isDark
      ? '#fb7185'
      : '#be123c'
    : low
      ? isDark
        ? '#fbbf24'
        : '#d97706'
      : isDark
        ? '#34d399'
        : '#059669';

  const ink = isDark ? '#f4f4f5' : '#141416';
  const muted = '#71717a';
  const glassStroke = isDark ? 'rgba(255,255,255,0.2)' : 'rgba(20,20,22,0.18)';

  const liquidHeight = (pct / 100) * 144;
  const liquidY = 194 - liquidHeight;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-900/6 dark:border-white/8 px-6 sm:px-8 py-4">
        <div className="text-sm sm:text-base font-medium text-zinc-900 dark:text-zinc-100">
          Your monthly Error Budget for a 99.9% reliability goal (43.2 minutes)
        </div>

        <button
          type="button"
          onClick={() => setOutageMin((m) => (m >= maxMin ? 0 : Math.min(maxMin, +(m + 15).toFixed(1))))}
          className="rounded-full bg-zinc-950 dark:bg-white px-4 py-1.5 text-xs font-medium text-white dark:text-zinc-950 hover:opacity-90 transition cursor-pointer"
        >
          {empty ? 'Reset Month' : 'Add 15m Outage'}
        </button>
      </div>

      <div className="px-5 py-7 sm:px-10 sm:py-9 bg-gradient-to-b from-white via-[var(--bg-paper)]/50 to-[var(--bg-paper)]/80 dark:from-[#1c1215] dark:to-[#130c0e]">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
          {/* Left: Big Crystal Liquid Glass */}
          <div className="md:col-span-5 flex justify-center">
            <svg
              viewBox="0 0 260 230"
              className="w-56 h-auto select-none"
              role="img"
              aria-label={`Error budget glass showing ${pct}% remaining`}
            >
              {/* Glass Outline */}
              <rect
                x="52"
                y="34"
                width="156"
                height="172"
                rx="24"
                fill={isDark ? '#211418' : '#ffffff'}
                stroke={glassStroke}
                strokeWidth="2.5"
              />
              {/* Smooth Liquid Fill */}
              <motion.rect
                x="62"
                width="136"
                rx="16"
                animate={{ y: liquidY, height: Math.max(0, liquidHeight) }}
                transition={{ duration: 0.4, ease: 'easeInOut' }}
                fill={tone}
                fillOpacity="0.24"
              />
              <motion.line
                x1="64"
                x2="196"
                animate={{ y1: liquidY, y2: liquidY, opacity: pct > 0 ? 1 : 0 }}
                transition={{ duration: 0.4, ease: 'easeInOut' }}
                stroke={tone}
                strokeWidth="3.5"
                strokeLinecap="round"
              />
              {/* Clean floating label plate so typography never collides with the liquid surface */}
              <rect
                x="72"
                y="84"
                width="116"
                height="76"
                rx="16"
                fill={isDark ? 'rgba(33,20,24,0.92)' : 'rgba(255,255,255,0.92)'}
              />
              <text
                x="130"
                y="124"
                textAnchor="middle"
                fontSize="36"
                fontFamily="Inter, -apple-system, sans-serif"
                fontWeight="600"
                fill={ink}
              >
                {`${pct}%`}
              </text>
              <text
                x="130"
                y="148"
                textAnchor="middle"
                fontSize="12"
                fontFamily="JetBrains Mono, monospace"
                fill={muted}
              >
                {`${remainingMin.toFixed(1)} min left`}
              </text>
            </svg>
          </div>

          {/* Right: Simple Decision + Single Slider */}
          <div className="md:col-span-7 space-y-5">
            <div>
              <div className="font-mono text-xs uppercase tracking-[0.12em] text-zinc-400 mb-1.5">
                Team Decision
              </div>
              <div
                className="font-site-heading text-3xl sm:text-4xl leading-tight"
                style={{ color: tone }}
              >
                {empty
                  ? 'Pause releases & fix reliability.'
                  : low
                    ? 'Slow down risky launches.'
                    : 'Safe to ship new features.'}
              </div>
              <p className="mt-2.5 text-[15px] text-zinc-600 dark:text-zinc-400 leading-relaxed">
                100% uptime is impossible and freezes innovation. An error budget tells everyone
                clearly when to move fast and when to stabilize.
              </p>
            </div>

            <div className="rounded-2xl border border-zinc-900/8 dark:border-white/8 bg-white dark:bg-[#211418] p-4">
              <div className="flex items-center justify-between text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-2">
                <span>Drag to simulate monthly downtime</span>
                <span className="font-mono font-bold text-zinc-950 dark:text-white">
                  {`${outageMin.toFixed(1)} / 43.2 min`}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={maxMin}
                step={0.6}
                value={outageMin}
                onChange={(e) => setOutageMin(Number(e.target.value))}
                aria-label="Simulated monthly downtime in minutes"
                className="unpack-slider w-full"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
