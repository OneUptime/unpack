import { useState } from 'react';
import { motion } from 'framer-motion';
import { useTheme } from '../../utils/theme';

export function DockerHeroVisual() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const [mode, setMode] = useState<'containers' | 'vms'>('containers');

  const ink = isDark ? '#f5f5f7' : '#0f1115';
  const muted = '#71717a';
  const blue = isDark ? '#38bdf8' : '#0284c7';
  const amber = isDark ? '#fbbf24' : '#d97706';

  const apps = [
    { name: 'Web App', ram: '24 MB', x: 215, accent: isDark ? '#38bdf8' : '#0284c7' },
    { name: 'Worker', ram: '14 MB', x: 460, accent: isDark ? '#22d3ee' : '#0891b2' },
    { name: 'Cache', ram: '10 MB', x: 705, accent: isDark ? '#34d399' : '#059669' },
  ];

  return (
    <div>
      {/* Posh Minimal Header with Tactile Segmented Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-900/6 dark:border-white/8 px-6 sm:px-9 py-5">
        <div className="text-[16px] sm:text-[17px] font-medium text-zinc-900 dark:text-zinc-100">
          {mode === 'containers'
            ? '3 apps sharing 1 shared Linux engine'
            : '3 Virtual Machines — each booting its own full operating system'}
        </div>

        <div className="inline-flex rounded-full border border-zinc-900/8 dark:border-white/10 bg-[var(--bg-paper)] p-1">
          <button
            type="button"
            onClick={() => setMode('containers')}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition cursor-pointer ${
              mode === 'containers'
                ? 'bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 shadow-xs'
                : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white'
            }`}
          >
            Docker Containers
          </button>
          <button
            type="button"
            onClick={() => setMode('vms')}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition cursor-pointer ${
              mode === 'vms'
                ? 'bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 shadow-xs'
                : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white'
            }`}
          >
            Virtual Machines
          </button>
        </div>
      </div>

      {/* Sculptural, Tactile Apple/Stripe-Grade SVG Illustration */}
      <div className="px-5 py-7 sm:px-10 sm:py-9 bg-gradient-to-b from-white via-[var(--bg-paper)]/45 to-[var(--bg-paper)]/75 dark:from-[#121b27] dark:to-[#0c131c]">
        <svg
          viewBox="0 0 920 278"
          className="w-full h-auto select-none"
          role="img"
          aria-label="Sculptural visual comparing 3 Docker containers riding one shared Linux kernel versus 3 heavy Virtual Machines"
        >
          <defs>
            <filter id="dockerCardShadow" x="-20%" y="-20%" width="140%" height="150%">
              <feDropShadow dx="0" dy="10" stdDeviation="12" floodColor="#0f172a" floodOpacity={isDark ? '0.45' : '0.09'} />
            </filter>
            <linearGradient id="dockerSurface" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={isDark ? '#1a2534' : '#ffffff'} />
              <stop offset="100%" stopColor={isDark ? '#131c28' : '#f8fbff'} />
            </linearGradient>
            <linearGradient id="dockerKernelGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor={isDark ? '#0c2c44' : '#e0f2fe'} />
              <stop offset="100%" stopColor={isDark ? '#0f2238' : '#f0f9ff'} />
            </linearGradient>
            <linearGradient id="vmGuestGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={isDark ? '#3b2810' : '#fef3c7'} />
              <stop offset="100%" stopColor={isDark ? '#2c1e0c' : '#fde68a'} />
            </linearGradient>
            <radialGradient id="dockerAura" cx="50%" cy="55%" r="48%">
              <stop offset="0%" stopColor={mode === 'containers' ? blue : amber} stopOpacity={isDark ? '0.16' : '0.11'} />
              <stop offset="100%" stopColor={mode === 'containers' ? blue : amber} stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Soft ambient spotlight behind illustration */}
          <ellipse cx="460" cy="145" rx="390" ry="120" fill="url(#dockerAura)" />

          {/* 3 Sculptural App Containers */}
          {apps.map((app) => (
            <motion.g
              key={app.name}
              animate={{ y: mode === 'containers' ? 38 : 6 }}
              transition={{ type: 'spring', stiffness: 180, damping: 24 }}
            >
              {/* Tactile Elevated Container Block */}
              <rect
                x={app.x - 92}
                y="22"
                width="184"
                height="80"
                rx="18"
                fill="url(#dockerSurface)"
                stroke={mode === 'containers' ? app.accent : isDark ? 'rgba(255,255,255,0.12)' : 'rgba(15,23,42,0.1)'}
                strokeWidth={mode === 'containers' ? 1.8 : 1.3}
                filter="url(#dockerCardShadow)"
              />
              {/* Crisp top color accent bar */}
              <rect x={app.x - 24} y="33" width="48" height="4" rx="2" fill={app.accent} fillOpacity="0.75" />

              <text
                x={app.x}
                y="64"
                textAnchor="middle"
                fontSize="18"
                fontFamily="Inter, -apple-system, sans-serif"
                fontWeight="700"
                fill={ink}
              >
                {app.name}
              </text>
              <text
                x={app.x}
                y="86"
                textAnchor="middle"
                fontSize="13"
                fontFamily="JetBrains Mono, monospace"
                fill={muted}
              >
                {app.ram}
              </text>

              {/* Heavy Duplicate Guest OS (only in VM mode) */}
              <motion.g
                initial={false}
                animate={{
                  opacity: mode === 'vms' ? 1 : 0,
                  y: mode === 'vms' ? 0 : -14,
                }}
                transition={{ duration: 0.3, ease: 'easeOut' }}
              >
                <rect
                  x={app.x - 98}
                  y="112"
                  width="196"
                  height="64"
                  rx="16"
                  fill="url(#vmGuestGrad)"
                  stroke={amber}
                  strokeOpacity="0.65"
                  strokeWidth="1.6"
                  filter="url(#dockerCardShadow)"
                />
                <text
                  x={app.x}
                  y="141"
                  textAnchor="middle"
                  fontSize="15"
                  fontFamily="Inter, sans-serif"
                  fontWeight="600"
                  fill={isDark ? '#fde68a' : '#78350f'}
                >
                  Full Guest OS
                </text>
                <text
                  x={app.x}
                  y="161"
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

          {/* Sculptural Shared Kernel Foundation Platform */}
          <motion.g
            animate={{ y: mode === 'containers' ? 0 : 28 }}
            transition={{ type: 'spring', stiffness: 180, damping: 24 }}
          >
            <rect
              x="105"
              y="164"
              width="710"
              height="74"
              rx="22"
              fill={
                mode === 'containers'
                  ? 'url(#dockerKernelGrad)'
                  : isDark
                    ? '#161c26'
                    : '#f4f4f5'
              }
              stroke={mode === 'containers' ? blue : isDark ? 'rgba(255,255,255,0.1)' : 'rgba(15,23,42,0.09)'}
              strokeOpacity={mode === 'containers' ? 0.55 : 1}
              strokeWidth="1.8"
              filter="url(#dockerCardShadow)"
            />
            <text
              x="460"
              y="197"
              textAnchor="middle"
              fontSize="19"
              fontFamily="Inter, -apple-system, sans-serif"
              fontWeight="700"
              fill={mode === 'containers' ? (isDark ? '#e0f2fe' : '#0c4a6e') : ink}
            >
              {mode === 'containers'
                ? 'One Shared Linux Kernel'
                : 'Physical Server + Hypervisor'}
            </text>
            <text
              x="460"
              y="220"
              textAnchor="middle"
              fontSize="13.5"
              fontFamily="Inter, sans-serif"
              fill={muted}
            >
              {mode === 'containers'
                ? 'Zero duplicate operating systems — every app shares one engine directly'
                : '3 full operating systems booted side by side just to run 3 small apps'}
            </text>
          </motion.g>
        </svg>

        {/* Posh Clean Takeaway Pill Bar */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-zinc-900/6 dark:border-white/8 bg-white/95 dark:bg-[#141d29] px-6 py-4 shadow-[0_6px_20px_-14px_rgba(15,23,42,0.18)]">
          <div className="text-[15.5px] text-zinc-600 dark:text-zinc-300">
            {mode === 'containers'
              ? 'One shared kernel means containers start almost instantly and use 60× less RAM.'
              : 'Each VM bundles an entire Guest OS — strong isolation, but heavy memory and slow boot.'}
          </div>
          <div className="flex items-center gap-6 font-mono text-[15px] font-bold shrink-0">
            <span style={{ color: mode === 'containers' ? blue : amber }}>
              {mode === 'containers' ? '48 MB RAM' : '3,120 MB RAM'}
            </span>
            <span className="h-4 w-px bg-zinc-200 dark:bg-zinc-700" />
            <span className="text-zinc-950 dark:text-white">
              {mode === 'containers' ? '0.04s start' : '22s start'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
