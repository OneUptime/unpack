import { useState } from 'react';
import { motion } from 'framer-motion';
import { useTheme } from '../../utils/theme';

export default function HeroDagVisual() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const [drifted, setDrifted] = useState(false);

  const purple = isDark ? '#c084fc' : '#6b21a8';
  const green = isDark ? '#34d399' : '#059669';
  const rose = isDark ? '#fb7185' : '#e11d48';
  const card = isDark ? '#1b1527' : '#ffffff';
  const ink = isDark ? '#f4f4f5' : '#141416';
  const muted = '#71717a';
  const stroke = isDark ? '#2e2442' : '#e3d8f2';

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-900/6 dark:border-white/8 px-6 sm:px-8 py-4">
        <div className="text-sm sm:text-base font-medium text-zinc-900 dark:text-zinc-100">
          Write your cloud blueprint once — Terraform builds and heals drift automatically
        </div>

        <button
          type="button"
          onClick={() => setDrifted((d) => !d)}
          className={`rounded-full px-4 py-1.5 text-xs font-medium transition cursor-pointer ${
            drifted
              ? 'bg-purple-700 text-white hover:bg-purple-600'
              : 'bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 hover:opacity-90'
          }`}
        >
          {drifted ? 'Run terraform apply (Fix Drift)' : 'Delete Server Manually'}
        </button>
      </div>

      <div className="px-4 py-6 sm:px-10 sm:py-8 bg-gradient-to-b from-white via-[var(--bg-paper)]/50 to-[var(--bg-paper)]/80 dark:from-[#171123] dark:to-[#0f0b17]">
        <svg
          viewBox="0 0 920 242"
          className="w-full h-auto select-none"
          role="img"
          aria-label="Simple blueprint to live cloud diagram showing Terraform detecting and fixing a missing server"
        >
          {/* Blueprint -> Cloud Connector */}
          <line x1="295" y1="122" x2="430" y2="122" stroke={drifted ? rose : purple} strokeWidth="3" strokeDasharray="6 6" />
          <text x="362" y="106" textAnchor="middle" fontSize="12" fontFamily="JetBrains Mono, monospace" fontWeight="600" fill={drifted ? rose : purple}>
            {drifted ? 'Drift!' : 'Matches ✓'}
          </text>

          {/* Left: Plain Blueprint File */}
          <rect x="45" y="38" width="250" height="168" rx="20" fill={card} stroke={purple} strokeWidth="2.2" />
          <text x="72" y="72" fontSize="12" fontFamily="JetBrains Mono, monospace" fontWeight="600" fill={purple}>
            main.tf (BLUEPRINT)
          </text>
          <text x="72" y="108" fontSize="15.5" fontFamily="JetBrains Mono, monospace" fill={ink}>
            1. Network
          </text>
          <text x="72" y="140" fontSize="15.5" fontFamily="JetBrains Mono, monospace" fill={ink}>
            2. Database
          </text>
          <text x="72" y="172" fontSize="15.5" fontFamily="JetBrains Mono, monospace" fill={drifted ? rose : ink}>
            3. App Server
          </text>

          {/* Right: Live Cloud Resources */}
          <line x1="570" y1="122" x2="660" y2="74" stroke={stroke} strokeWidth="2.4" />
          <line x1="570" y1="122" x2="660" y2="170" stroke={drifted ? rose : stroke} strokeWidth="2.4" />

          {/* Cloud Node 1: Network */}
          <rect x="430" y="92" width="140" height="60" rx="16" fill={card} stroke={green} strokeWidth="2.2" />
          <text x="500" y="120" textAnchor="middle" fontSize="15" fontFamily="Space Grotesk, Inter, sans-serif" fontWeight="700" fill={ink}>
            Network
          </text>
          <text x="500" y="139" textAnchor="middle" fontSize="11.5" fontFamily="JetBrains Mono, monospace" fill={green}>
            Live ✓
          </text>

          {/* Cloud Node 2: Database */}
          <rect x="660" y="42" width="200" height="64" rx="16" fill={card} stroke={green} strokeWidth="2.2" />
          <text x="760" y="72" textAnchor="middle" fontSize="15" fontFamily="Space Grotesk, Inter, sans-serif" fontWeight="700" fill={ink}>
            Database
          </text>
          <text x="760" y="92" textAnchor="middle" fontSize="11.5" fontFamily="JetBrains Mono, monospace" fill={green}>
            Live ✓
          </text>

          {/* Cloud Node 3: App Server (Drifts & Restores cleanly) */}
          <motion.g animate={{ opacity: drifted ? 0.72 : 1 }} transition={{ duration: 0.25 }}>
            <rect
              x="660"
              y="138"
              width="200"
              height="64"
              rx="16"
              fill={drifted ? (isDark ? 'rgba(251,113,133,0.12)' : '#fff1f2') : card}
              stroke={drifted ? rose : green}
              strokeWidth="2.4"
              strokeDasharray={drifted ? '6 5' : undefined}
            />
            <text x="760" y="168" textAnchor="middle" fontSize="15" fontFamily="Space Grotesk, Inter, sans-serif" fontWeight="700" fill={ink}>
              App Server
            </text>
            <text x="760" y="188" textAnchor="middle" fontSize="11.5" fontFamily="JetBrains Mono, monospace" fontWeight="600" fill={drifted ? rose : green}>
              {drifted ? 'Missing — will recreate' : 'Live ✓'}
            </text>
          </motion.g>
        </svg>

        <div className="mt-4 rounded-2xl border border-zinc-900/6 dark:border-white/8 bg-white dark:bg-[#1b1527] px-6 py-3.5 text-center text-sm sm:text-[15px] text-zinc-700 dark:text-zinc-300">
          {drifted
            ? 'Terraform compares your blueprint against the live cloud, spots the missing App Server, and offers to rebuild only what drifted.'
            : 'No manual cloud clicking. Every server, network, and firewall rule lives safely in version-controlled code.'}
        </div>
      </div>
    </div>
  );
}
