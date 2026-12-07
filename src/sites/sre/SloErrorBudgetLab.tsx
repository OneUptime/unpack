import { useState } from 'react';
import { motion } from 'framer-motion';
import { Clock } from 'lucide-react';
import { InteractiveLab } from '../../components/LearningBlocks';
import { useTheme } from '../../utils/theme';

interface SloTier {
  id: '99%' | '99.9%' | '99.95%' | '99.99%';
  ninesLabel: string;
  availabilityPct: number;
  errorBudgetLabel: string;
  monthDowntime: string;
  yearDowntime: string;
  barUptimePct: number; // Zoomed visual bar width (98.5% -> 100%)
  architectureHint: string;
  takeaway: string;
}

const SLO_TIERS: SloTier[] = [
  {
    id: '99%',
    ninesLabel: 'Two Nines',
    availabilityPct: 99,
    errorBudgetLabel: '1.00% budget',
    monthDowntime: '7h 12m',
    yearDowntime: '3d 15h 36m',
    barUptimePct: 30,
    architectureHint: 'Single region · Planned maintenance allowed',
    takeaway:
      'At 99%, your team gets over 7 hours of monthly error budget — generous room to ship rapidly and absorb occasional hiccups.',
  },
  {
    id: '99.9%',
    ninesLabel: 'Three Nines',
    availabilityPct: 99.9,
    errorBudgetLabel: '0.10% budget',
    monthDowntime: '43m 12s',
    yearDowntime: '8h 45m',
    barUptimePct: 64,
    architectureHint: 'Multi-AZ · Zero-downtime rolling deploys',
    takeaway:
      'Adding just one nine cuts your allowed monthly downtime by 10× — from over 7 hours down to 43 minutes.',
  },
  {
    id: '99.95%',
    ninesLabel: '3.5 Nines',
    availabilityPct: 99.95,
    errorBudgetLabel: '0.05% budget',
    monthDowntime: '21m 36s',
    yearDowntime: '4h 22m',
    barUptimePct: 80,
    architectureHint: 'Canary gates · Automated fast rollback',
    takeaway:
      'At 99.95%, a single 22-minute outage spends your entire monthly error budget — automated rollbacks become essential.',
  },
  {
    id: '99.99%',
    ninesLabel: 'Four Nines',
    availabilityPct: 99.99,
    errorBudgetLabel: '0.01% budget',
    monthDowntime: '4m 19s',
    yearDowntime: '52m 34s',
    barUptimePct: 94,
    architectureHint: 'Multi-region failover · High infra cost',
    takeaway:
      'Four nines leaves just 4 minutes of downtime per month — demanding automated multi-region failover and dramatically higher engineering cost.',
  },
];

export function SloErrorBudgetLab() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const [selectedId, setSelectedId] = useState<SloTier['id']>('99.9%');

  const tier = SLO_TIERS.find((t) => t.id === selectedId) ?? SLO_TIERS[1];

  const emerald = isDark ? '#34d399' : '#059669';
  const rose = isDark ? '#fb7185' : '#e11d48';
  const trackBg = isDark ? 'rgba(255,255,255,0.06)' : '#f4f4f5';
  const muted = isDark ? '#94a3b8' : '#71717a';

  const barX = 24;
  const barWidth = 672;
  const uptimeWidth = (tier.barUptimePct / 100) * barWidth;
  const budgetWidth = barWidth - uptimeWidth;

  return (
    <InteractiveLab
      title="SLO Reliability & Error Budget Calculator"
      subtitle="Select a target availability to see how much downtime your team can afford each month and year."
      onReset={() => setSelectedId('99.9%')}
      controls={
        <div className="inline-flex rounded-full border border-zinc-900/10 dark:border-white/10 bg-[var(--bg-paper)] dark:bg-[#151821] p-1">
          {SLO_TIERS.map((item) => {
            const active = item.id === selectedId;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelectedId(item.id)}
                className={`rounded-full px-3.5 sm:px-4 py-1.5 font-mono text-xs sm:text-sm font-semibold transition cursor-pointer ${
                  active
                    ? 'bg-rose-600 text-white shadow-xs'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white'
                }`}
              >
                {item.id}
              </button>
            );
          })}
        </div>
      }
    >
      {/* Main Serene Instrument Card */}
      <div className="rounded-3xl border border-zinc-900/8 dark:border-white/10 bg-white dark:bg-[#151821] p-6 sm:p-9 shadow-[0_16px_44px_-22px_rgba(15,23,42,0.13)] dark:shadow-[0_20px_50px_-22px_rgba(0,0,0,0.68)]">
        {/* Top Target Identity */}
        <div className="flex flex-wrap items-end justify-between gap-4 pb-7 border-b border-zinc-900/6 dark:border-white/8">
          <div>
            <div className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-zinc-400">
              Target Availability (SLO)
            </div>
            <div className="mt-1.5 flex flex-wrap items-baseline gap-3">
              <motion.span
                key={tier.id}
                initial={{ opacity: 0.4, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.22 }}
                className="font-mono text-4xl sm:text-5xl font-bold tracking-tight text-zinc-950 dark:text-white tabular-nums"
              >
                {tier.id}
              </motion.span>
              <span className="rounded-full bg-rose-500/10 dark:bg-rose-500/15 px-3 py-1 font-mono text-xs sm:text-sm font-semibold text-rose-600 dark:text-rose-300">
                {tier.ninesLabel} · {tier.errorBudgetLabel}
              </span>
            </div>
          </div>

          <div className="text-sm text-zinc-500 dark:text-zinc-400 font-medium">
            {tier.architectureHint}
          </div>
        </div>

        {/* Two Crystal-Clear Allowed Downtime Headline Numbers */}
        <div className="my-8 grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div className="rounded-2xl border border-zinc-900/8 dark:border-white/10 bg-zinc-50/75 dark:bg-[#0f121a] p-6">
            <div className="flex items-center justify-between text-sm font-medium text-zinc-500 dark:text-zinc-400">
              <span>Allowed Downtime · Per Month</span>
              <Clock className="h-4 w-4 text-rose-500" />
            </div>
            <motion.div
              key={`month-${tier.id}`}
              initial={{ opacity: 0.35, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25 }}
              className="mt-3 font-mono text-3xl sm:text-4xl font-bold tracking-tight text-zinc-950 dark:text-white tabular-nums"
            >
              {tier.monthDowntime}
            </motion.div>
            <div className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">
              Rolling 30-day window (43,200 min)
            </div>
          </div>

          <div className="rounded-2xl border border-zinc-900/8 dark:border-white/10 bg-zinc-50/75 dark:bg-[#0f121a] p-6">
            <div className="flex items-center justify-between text-sm font-medium text-zinc-500 dark:text-zinc-400">
              <span>Allowed Downtime · Per Year</span>
              <Clock className="h-4 w-4 text-rose-500" />
            </div>
            <motion.div
              key={`year-${tier.id}`}
              initial={{ opacity: 0.35, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25 }}
              className="mt-3 font-mono text-3xl sm:text-4xl font-bold tracking-tight text-rose-600 dark:text-rose-400 tabular-nums"
            >
              {tier.yearDowntime}
            </motion.div>
            <div className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">
              Full 365-day year (8,760 hours)
            </div>
          </div>
        </div>

        {/* Sleek Animated Availability Bar (SVG) */}
        <div className="rounded-2xl border border-zinc-900/6 dark:border-white/8 bg-zinc-50/60 dark:bg-[#0f121a] px-4 py-5 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2 text-sm">
            <span className="font-medium text-zinc-700 dark:text-zinc-300">
              Availability vs Error Budget
            </span>
            <div className="flex items-center gap-4 font-mono text-xs">
              <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 font-semibold">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                Uptime {tier.id}
              </span>
              <span className="inline-flex items-center gap-1.5 text-rose-600 dark:text-rose-400 font-semibold">
                <span className="h-2.5 w-2.5 rounded-full bg-rose-500" />
                Error Budget ({tier.monthDowntime}/mo)
              </span>
            </div>
          </div>

          <svg
            viewBox="0 0 720 68"
            className="w-full h-auto select-none"
            role="img"
            aria-label={`Animated availability bar for ${tier.id} SLO with ${tier.monthDowntime} monthly error budget`}
          >
            <defs>
              <clipPath id="sloBarClip">
                <rect x={barX} y="14" width={barWidth} height="22" rx="11" />
              </clipPath>
            </defs>

            {/* Recessed Track */}
            <rect
              x={barX}
              y="14"
              width={barWidth}
              height="22"
              rx="11"
              fill={trackBg}
            />

            {/* Animated Uptime + Error Budget Segments */}
            <g clipPath="url(#sloBarClip)">
              <motion.rect
                initial={false}
                x={barX}
                y="14"
                height="22"
                fill={emerald}
                animate={{ width: uptimeWidth }}
                transition={{ type: 'spring', stiffness: 180, damping: 24 }}
              />
              <motion.rect
                initial={false}
                y="14"
                height="22"
                fill={rose}
                animate={{ x: barX + uptimeWidth + 3, width: Math.max(0, budgetWidth - 3) }}
                transition={{ type: 'spring', stiffness: 180, damping: 24 }}
              />
            </g>

            {/* Clean Scale Ticks & Labels */}
            {SLO_TIERS.map((item) => {
              const tickX = barX + (item.barUptimePct / 100) * barWidth;
              const isCurrent = item.id === tier.id;
              return (
                <g key={item.id}>
                  <line
                    x1={tickX}
                    y1="40"
                    x2={tickX}
                    y2="44"
                    stroke={isCurrent ? rose : muted}
                    strokeOpacity={isCurrent ? 0.9 : 0.4}
                    strokeWidth="1.5"
                    strokeLinecap="round"
                  />
                  <text
                    x={tickX}
                    y="59"
                    textAnchor="middle"
                    fontSize="12"
                    fontFamily="JetBrains Mono, monospace"
                    fontWeight={isCurrent ? '700' : '500'}
                    fill={isCurrent ? rose : muted}
                  >
                    {item.id}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      {/* Crisp Plain-English Takeaway */}
      <div className="mt-6 rounded-2xl border border-zinc-900/8 dark:border-white/10 bg-white dark:bg-[#151821] px-6 py-4 text-center text-sm sm:text-base text-zinc-700 dark:text-zinc-300">
        {tier.takeaway}
      </div>
    </InteractiveLab>
  );
}
