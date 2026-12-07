import { useState } from 'react';
import { motion } from 'framer-motion';
import { useTheme } from '../../utils/theme';

export function HeroTraceWidget() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const [slow, setSlow] = useState(false);

  const ink = isDark ? '#f4f4f5' : '#141416';
  const muted = '#71717a';
  const card = isDark ? '#1a142a' : '#ffffff';
  const purple = isDark ? '#a78bfa' : '#6d28d9';
  const blue = isDark ? '#38bdf8' : '#0284c7';
  const green = isDark ? '#34d399' : '#059669';
  const rose = isDark ? '#fb7185' : '#e11d48';

  const signals = [
    {
      y: 62,
      name: 'Traces',
      color: slow ? rose : purple,
      value: slow ? 'DB took 1,240 ms' : 'All steps 42 ms',
      desc: 'Where time went',
    },
    {
      y: 132,
      name: 'Metrics',
      color: slow ? rose : blue,
      value: slow ? 'p99 spiked 30×' : 'p99 steady 48 ms',
      desc: 'How fast overall',
    },
    {
      y: 202,
      name: 'Logs',
      color: slow ? rose : green,
      value: slow ? 'ERROR: table lock' : 'INFO: order saved',
      desc: 'Exact event note',
    },
  ];

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-900/6 dark:border-white/8 px-6 sm:px-8 py-4">
        <div className="text-sm sm:text-base font-medium text-zinc-900 dark:text-zinc-100">
          One open standard turns every request into 3 connected clues
        </div>

        <div className="inline-flex rounded-full border border-zinc-900/10 dark:border-white/10 bg-[var(--bg-paper)] p-1">
          <button
            type="button"
            onClick={() => setSlow(false)}
            className={`rounded-full px-4 py-1.5 text-xs font-medium transition cursor-pointer ${
              !slow
                ? 'bg-zinc-950 dark:bg-white text-white dark:text-zinc-950'
                : 'text-zinc-600 dark:text-zinc-400'
            }`}
          >
            Normal Request
          </button>
          <button
            type="button"
            onClick={() => setSlow(true)}
            className={`rounded-full px-4 py-1.5 text-xs font-medium transition cursor-pointer ${
              slow ? 'bg-rose-600 text-white' : 'text-zinc-600 dark:text-zinc-400'
            }`}
          >
            Slow Checkout
          </button>
        </div>
      </div>

      <div className="px-4 py-6 sm:px-10 sm:py-8 bg-gradient-to-b from-white via-[var(--bg-paper)]/50 to-[var(--bg-paper)]/80 dark:from-[#161026] dark:to-[#0e0a19]">
        <svg
          viewBox="0 0 920 264"
          className="w-full h-auto select-none"
          role="img"
          aria-label="Glass prism diagram showing one user request splitting via OpenTelemetry into Traces, Metrics, and Logs"
        >
          <defs>
            <filter id="otelShadow" x="-25%" y="-25%" width="150%" height="150%">
              <feDropShadow dx="0" dy="10" stdDeviation="12" floodColor="#4c1d95" floodOpacity={isDark ? '0.45' : '0.09'} />
            </filter>
          </defs>
          {/* Incoming Beam */}
          <line x1="210" y1="132" x2="352" y2="132" stroke={slow ? rose : ink} strokeWidth="3.5" strokeLinecap="round" />

          {/* Outgoing Split Rays */}
          {signals.map((s) => (
            <motion.path
              key={s.name}
              d={`M 452 132 C 520 132, 535 ${s.y}, 605 ${s.y}`}
              fill="none"
              stroke={s.color}
              strokeWidth="3"
              initial={false}
              animate={{ stroke: s.color }}
              transition={{ duration: 0.3 }}
            />
          ))}

          {/* Left: User Request Box */}
          <rect x="40" y="92" width="170" height="80" rx="18" fill={card} stroke={slow ? rose : purple} strokeWidth="2.2" />
          <text x="125" y="128" textAnchor="middle" fontSize="16" fontFamily="Plus Jakarta Sans, Inter, sans-serif" fontWeight="700" fill={ink}>
            User Click
          </text>
          <text x="125" y="150" textAnchor="middle" fontSize="12" fontFamily="JetBrains Mono, monospace" fill={slow ? rose : muted}>
            {slow ? '1,420 ms slow' : '48 ms fast'}
          </text>

          {/* Center: OpenTelemetry Glass Prism */}
          <polygon
            points="405,48 332,204 478,204"
            fill={isDark ? 'rgba(167,139,250,0.12)' : '#f5f3ff'}
            stroke={purple}
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          <text x="405" y="148" textAnchor="middle" fontSize="16" fontFamily="Plus Jakarta Sans, Inter, sans-serif" fontWeight="800" fill={purple}>
            OTel
          </text>
          <text x="405" y="170" textAnchor="middle" fontSize="11.5" fontFamily="Inter, sans-serif" fill={muted}>
            1 Standard
          </text>

          {/* Right: 3 Clean Signal Pills */}
          {signals.map((s) => (
            <g key={s.name} transform={`translate(605, ${s.y - 28})`}>
              <rect width="275" height="56" rx="16" fill={card} stroke={s.color} strokeWidth="2.2" />
              <text x="20" y="25" fontSize="15" fontFamily="Plus Jakarta Sans, Inter, sans-serif" fontWeight="700" fill={ink}>
                {s.name}
              </text>
              <text x="20" y="43" fontSize="12" fontFamily="Inter, sans-serif" fill={muted}>
                {s.desc}
              </text>
              <text x="255" y="34" textAnchor="end" fontSize="12.5" fontFamily="JetBrains Mono, monospace" fontWeight="700" fill={s.color}>
                {s.value}
              </text>
            </g>
          ))}
        </svg>

        <div className="mt-4 rounded-2xl border border-zinc-900/6 dark:border-white/8 bg-white dark:bg-[#1a142a] px-6 py-3.5 text-center text-sm sm:text-[15px] text-zinc-700 dark:text-zinc-300">
          {slow
            ? 'Because all 3 signals share one trace ID, you jump straight from the spike to the exact database lock.'
            : 'Instrument your code once with OpenTelemetry and send your data to any backend — zero vendor lock-in.'}
        </div>
      </div>
    </div>
  );
}
