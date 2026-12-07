import { useState } from 'react';
import { motion } from 'framer-motion';
import { useTheme } from '../../utils/theme';

export function DockerHeroVisual() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const [mode, setMode] = useState<'containers' | 'vms'>('containers');

  const ink = isDark ? '#f4f4f5' : '#141416';
  const muted = isDark ? '#71717a' : '#71717a';
  const card = isDark ? '#141d29' : '#ffffff';
  const blue = isDark ? '#38bdf8' : '#0284c7';
  const amber = isDark ? '#fbbf24' : '#d97706';
  const border = isDark ? 'rgba(255,255,255,0.12)' : 'rgba(20,20,22,0.12)';

  const apps = [
    { name: 'Web App', x: 220 },
    { name: 'Worker', x: 460 },
    { name: 'Cache', x: 700 },
  ];

  return (
    <div>
      {/* Minimal Single-Toggle Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-900/6 dark:border-white/8 px-6 sm:px-8 py-4">
        <div className="text-sm sm:text-base font-medium text-zinc-900 dark:text-zinc-100">
          {mode === 'containers'
            ? 'Docker: 3 apps sharing 1 single engine'
            : 'Virtual Machines: every app carries its own heavy computer'}
        </div>

        <div className="inline-flex rounded-full border border-zinc-900/10 dark:border-white/10 bg-[var(--bg-paper)] p-1">
          <button
            type="button"
            onClick={() => setMode('containers')}
            className={`rounded-full px-4 py-1.5 text-xs font-medium transition cursor-pointer ${
              mode === 'containers'
                ? 'bg-zinc-950 dark:bg-white text-white dark:text-zinc-950'
                : 'text-zinc-600 dark:text-zinc-400'
            }`}
          >
            Docker Containers
          </button>
          <button
            type="button"
            onClick={() => setMode('vms')}
            className={`rounded-full px-4 py-1.5 text-xs font-medium transition cursor-pointer ${
              mode === 'vms'
                ? 'bg-zinc-950 dark:bg-white text-white dark:text-zinc-950'
                : 'text-zinc-600 dark:text-zinc-400'
            }`}
          >
            Virtual Machines
          </button>
        </div>
      </div>

      {/* Pure, Dead-Simple Illustrated SVG Diagram */}
      <div className="px-4 py-6 sm:px-10 sm:py-8 bg-[var(--bg-paper)]/45 dark:bg-[#0d141d]">
        <svg
          viewBox="0 0 920 268"
          className="w-full h-auto select-none"
          role="img"
          aria-label="Simple visual comparing 3 Docker containers sharing one Linux kernel versus 3 heavy Virtual Machines each booting a full Guest OS"
        >
          {/* 3 Clean App Shipping Containers */}
          {apps.map((app, i) => (
            <motion.g
              key={app.name}
              animate={{ y: mode === 'containers' ? 42 : 12 }}
              transition={{ duration: 0.4, ease: 'easeInOut' }}
            >
              {/* Shipping Container Box */}
              <rect
                x={app.x - 86}
                y="24"
                width="172"
                height="72"
                rx="14"
                fill={card}
                stroke={mode === 'containers' ? blue : border}
                strokeWidth="2.2"
              />
              {/* Subtle corrugated container stripes */}
              <line x1={app.x - 54} y1="38" x2={app.x - 54} y2="82" stroke={blue} strokeOpacity="0.16" strokeWidth="2" />
              <line x1={app.x + 54} y1="38" x2={app.x + 54} y2="82" stroke={blue} strokeOpacity="0.16" strokeWidth="2" />
              <text
                x={app.x}
                y="56"
                textAnchor="middle"
                fontSize="17"
                fontFamily="Space Grotesk, Inter, sans-serif"
                fontWeight="700"
                fill={ink}
              >
                {app.name}
              </text>
              <text
                x={app.x}
                y="78"
                textAnchor="middle"
                fontSize="12.5"
                fontFamily="JetBrains Mono, monospace"
                fill={muted}
              >
                {i === 0 ? '24 MB' : i === 1 ? '14 MB' : '10 MB'}
              </text>

              {/* Heavy Duplicate Guest OS (only appears in VM mode) */}
              <motion.g
                initial={false}
                animate={{
                  opacity: mode === 'vms' ? 1 : 0,
                  scaleY: mode === 'vms' ? 1 : 0.6,
                }}
                transition={{ duration: 0.35, ease: 'easeInOut' }}
                style={{ transformOrigin: `${app.x}px 104px` }}
              >
                <rect
                  x={app.x - 94}
                  y="104"
                  width="188"
                  height="64"
                  rx="14"
                  fill={isDark ? 'rgba(251,191,36,0.14)' : '#fef3c7'}
                  stroke={amber}
                  strokeWidth="2"
                />
                <text
                  x={app.x}
                  y="133"
                  textAnchor="middle"
                  fontSize="14.5"
                  fontFamily="Inter, sans-serif"
                  fontWeight="600"
                  fill={isDark ? '#fcd34d' : '#92400e'}
                >
                  Full Guest OS
                </text>
                <text
                  x={app.x}
                  y="153"
                  textAnchor="middle"
                  fontSize="12"
                  fontFamily="JetBrains Mono, monospace"
                  fill={isDark ? '#fbbf24' : '#b45309'}
                >
                  +1,024 MB extra
                </text>
              </motion.g>
            </motion.g>
          ))}

          {/* Foundation Hull / Shared Kernel */}
          <motion.g
            animate={{ y: mode === 'containers' ? 0 : 28 }}
            transition={{ duration: 0.4, ease: 'easeInOut' }}
          >
            <path
              d="M 105 162 H 815 L 785 224 H 135 Z"
              fill={
                mode === 'containers'
                  ? isDark
                    ? 'rgba(56,189,248,0.14)'
                    : '#e0f2fe'
                  : isDark
                    ? 'rgba(255,255,255,0.05)'
                    : '#f4f4f5'
              }
              stroke={mode === 'containers' ? blue : border}
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
            <text
              x="460"
              y="191"
              textAnchor="middle"
              fontSize="18"
              fontFamily="Space Grotesk, Inter, sans-serif"
              fontWeight="700"
              fill={mode === 'containers' ? (isDark ? '#e0f2fe' : '#0c4a6e') : ink}
            >
              {mode === 'containers'
                ? 'One Shared Linux Kernel'
                : 'Physical Server + Hypervisor'}
            </text>
            <text
              x="460"
              y="212"
              textAnchor="middle"
              fontSize="13"
              fontFamily="Inter, sans-serif"
              fill={muted}
            >
              {mode === 'containers'
                ? 'No duplicate operating systems — just 3 lightweight isolated apps'
                : '3 complete copies of Linux running side by side for 3 small apps'}
            </text>
          </motion.g>
        </svg>

        {/* Single Crystal-Clear Bottom Takeaway */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-zinc-900/6 dark:border-white/8 bg-white dark:bg-[#141d29] px-6 py-3.5">
          <div className="text-sm sm:text-[15px] text-zinc-600 dark:text-zinc-300">
            {mode === 'containers'
              ? 'Because containers share one kernel, they boot almost instantly and use 60× less memory.'
              : 'Virtual machines isolate well, but every single VM boots a whole operating system from scratch.'}
          </div>
          <div className="flex items-center gap-5 font-mono text-sm font-bold shrink-0">
            <span style={{ color: mode === 'containers' ? blue : amber }}>
              {mode === 'containers' ? '48 MB RAM' : '3,120 MB RAM'}
            </span>
            <span className="text-zinc-900 dark:text-white">
              {mode === 'containers' ? '0.04s start' : '22s start'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
