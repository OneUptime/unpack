import { useState } from 'react';
import { motion } from 'framer-motion';
import { useTheme } from '../../utils/theme';

export function HeroObservabilityLens() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const [xray, setXray] = useState(true);

  const purple = isDark ? '#c084fc' : '#6d28d9';
  const rose = isDark ? '#fb7185' : '#e11d48';
  const green = isDark ? '#34d399' : '#059669';
  const card = isDark ? '#181626' : '#ffffff';
  const ink = isDark ? '#f4f4f5' : '#141416';
  const muted = '#71717a';

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-900/6 dark:border-white/8 px-6 sm:px-8 py-4">
        <div className="text-sm sm:text-base font-medium text-zinc-900 dark:text-zinc-100">
          The difference between a warning light and X-ray vision
        </div>

        <div className="inline-flex rounded-full border border-zinc-900/10 dark:border-white/10 bg-[var(--bg-paper)] p-1">
          <button
            type="button"
            onClick={() => setXray(false)}
            className={`rounded-full px-4 py-1.5 text-xs font-medium transition cursor-pointer ${
              !xray
                ? 'bg-zinc-950 dark:bg-white text-white dark:text-zinc-950'
                : 'text-zinc-600 dark:text-zinc-400'
            }`}
          >
            Basic Monitoring
          </button>
          <button
            type="button"
            onClick={() => setXray(true)}
            className={`rounded-full px-4 py-1.5 text-xs font-medium transition cursor-pointer ${
              xray
                ? 'bg-zinc-950 dark:bg-white text-white dark:text-zinc-950'
                : 'text-zinc-600 dark:text-zinc-400'
            }`}
          >
            Observability (X-Ray)
          </button>
        </div>
      </div>

      <div className="px-4 py-7 sm:px-10 sm:py-9 bg-gradient-to-b from-white via-[var(--bg-paper)]/50 to-[var(--bg-paper)]/80 dark:from-[#151224] dark:to-[#0e0c18]">
        <svg
          viewBox="0 0 920 232"
          className="w-full h-auto select-none"
          role="img"
          aria-label="Comparison between a closed black box warning light and transparent observability showing the exact broken component"
        >
          {!xray ? (
            <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.25 }}>
              {/* Closed opaque Black Box */}
              <rect
                x="230"
                y="34"
                width="460"
                height="164"
                rx="24"
                fill={isDark ? '#1e1b2e' : '#18181b'}
              />
              <circle cx="315" cy="116" r="24" fill={rose} />
              <text x="366" y="106" fontSize="22" fontFamily="Inter, -apple-system, sans-serif" fontWeight="600" fill="#ffffff">
                Checkout is slow!
              </text>
              <text x="366" y="136" fontSize="14.5" fontFamily="Inter, sans-serif" fill="#a1a1aa">
                Check-engine light is on — but which part broke?
              </text>
            </motion.g>
          ) : (
            <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.25 }}>
              {/* Transparent X-Ray Container */}
              <rect
                x="50"
                y="32"
                width="820"
                height="168"
                rx="24"
                fill={card}
                stroke={purple}
                strokeWidth="2"
                strokeDasharray="6 6"
              />
              {/* Flow arrows */}
              <line x1="250" y1="116" x2="340" y2="116" stroke={green} strokeWidth="3" />
              <line x1="510" y1="116" x2="600" y2="116" stroke={rose} strokeWidth="3" />

              {/* Healthy Box 1 */}
              <rect x="85" y="74" width="165" height="84" rx="16" fill={isDark ? '#121a1a' : '#f0fdf4'} stroke={green} strokeWidth="2.2" />
              <text x="167" y="111" textAnchor="middle" fontSize="16" fontFamily="Inter, sans-serif" fontWeight="700" fill={ink}>
                Web App
              </text>
              <text x="167" y="135" textAnchor="middle" fontSize="12.5" fontFamily="JetBrains Mono, monospace" fill={green}>
                12 ms · OK
              </text>

              {/* Healthy Box 2 */}
              <rect x="340" y="74" width="170" height="84" rx="16" fill={isDark ? '#121a1a' : '#f0fdf4'} stroke={green} strokeWidth="2.2" />
              <text x="425" y="111" textAnchor="middle" fontSize="16" fontFamily="Inter, sans-serif" fontWeight="700" fill={ink}>
                Checkout API
              </text>
              <text x="425" y="135" textAnchor="middle" fontSize="12.5" fontFamily="JetBrains Mono, monospace" fill={green}>
                18 ms · OK
              </text>

              {/* Highlighted Root Cause Box 3 */}
              <rect x="600" y="64" width="235" height="104" rx="18" fill={isDark ? 'rgba(251,113,133,0.14)' : '#fff1f2'} stroke={rose} strokeWidth="3" />
              <text x="717" y="102" textAnchor="middle" fontSize="17" fontFamily="Inter, sans-serif" fontWeight="700" fill={ink}>
                Payment Database
              </text>
              <text x="717" y="126" textAnchor="middle" fontSize="13" fontFamily="JetBrains Mono, monospace" fontWeight="700" fill={rose}>
                2,280 ms · Pool 100/100
              </text>
              <text x="717" y="148" textAnchor="middle" fontSize="12" fontFamily="Inter, sans-serif" fill={muted}>
                Root cause isolated in 5 sec
              </text>
            </motion.g>
          )}
        </svg>

        <div className="mt-4 rounded-2xl border border-zinc-900/6 dark:border-white/8 bg-white dark:bg-[#181626] px-6 py-3.5 text-center text-sm sm:text-[15px] text-zinc-700 dark:text-zinc-300">
          {xray
            ? 'Observability lets you ask any new question about your live system — even for bugs you never imagined.'
            : 'Basic monitoring only tells you that something is broken, leaving engineers guessing in the dark.'}
        </div>
      </div>
    </div>
  );
}
