import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  Clock,
  DollarSign,
  Rocket,
  Shield,
  TrendingUp,
} from 'lucide-react';
import { InteractiveLab } from '../../components/LearningBlocks';

interface Preset {
  label: string;
  nines: number;
  slo: number;
  tag: string;
}

const PRESETS: Preset[] = [
  { label: '99%', nines: 2, slo: 99, tag: 'Two Nines' },
  { label: '99.9%', nines: 3, slo: 99.9, tag: 'Three Nines' },
  { label: '99.95%', nines: 3.30103, slo: 99.95, tag: '3.5 Nines' },
  { label: '99.99%', nines: 4, slo: 99.99, tag: 'Four Nines' },
  { label: '99.999%', nines: 5, slo: 99.999, tag: 'Five Nines' },
];

function formatDuration(totalSeconds: number): string {
  if (totalSeconds < 1) {
    return `${(totalSeconds * 1000).toFixed(0)} ms`;
  }
  if (totalSeconds < 60) {
    return `${totalSeconds < 10 ? totalSeconds.toFixed(2) : totalSeconds.toFixed(1)}s`;
  }
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = Math.floor(totalSeconds % 60);

  if (days > 0) {
    return `${days}d ${hours}h ${mins}m`;
  }
  if (hours > 0) {
    return `${hours}h ${mins}m`;
  }
  return secs > 0 ? `${mins}m ${secs}s` : `${mins}m`;
}

function formatSloPercent(slo: number): string {
  if (Math.abs(slo - 99) < 0.0005) return '99%';
  if (Math.abs(slo - 99.9) < 0.0005) return '99.9%';
  if (Math.abs(slo - 99.95) < 0.0005) return '99.95%';
  if (Math.abs(slo - 99.99) < 0.00005) return '99.99%';
  if (Math.abs(slo - 99.999) < 0.000005) return '99.999%';
  if (slo >= 99.99) return `${slo.toFixed(4)}%`;
  if (slo >= 99.9) return `${slo.toFixed(3)}%`;
  return `${slo.toFixed(2)}%`;
}

function getArchitectureTier(nines: number): {
  tier: string;
  costMultiplier: string;
  requirements: string;
  suggestedSla: string;
} {
  if (nines < 2.6) {
    return {
      tier: 'Single Region · Standard Ops',
      costMultiplier: '1× baseline',
      requirements: 'Single region, basic health checks, scheduled maintenance windows acceptable.',
      suggestedSla: '98.5% – 99.0%',
    };
  }
  if (nines < 3.2) {
    return {
      tier: 'Multi-AZ · Automated Failover',
      costMultiplier: '~2.5× cost',
      requirements: 'Multi-AZ load balancing, automated DB failover, zero-downtime rolling deploys.',
      suggestedSla: '99.5%',
    };
  }
  if (nines < 3.75) {
    return {
      tier: 'Canary + Fast Automated Rollback',
      costMultiplier: '~5× cost',
      requirements: 'Multi-AZ + automated canary gates, 24/7 on-call rotation, sub-5m incident detection.',
      suggestedSla: '99.9%',
    };
  }
  if (nines < 4.5) {
    return {
      tier: 'Multi-Region Active-Passive + Chaos Drills',
      costMultiplier: '~15× cost',
      requirements: 'Hot multi-region failover, automated traffic drain, strict load shedding, regular GameDays.',
      suggestedSla: '99.95%',
    };
  }
  return {
    tier: 'Global Active-Active (Google / Telecom Tier)',
    costMultiplier: '50×+ cost',
    requirements: 'Active-active across continents, synchronous/quorum global data, custom network & hardware redundancy. Often unnecessary because user Wi-Fi fails more often!',
    suggestedSla: '99.99%',
  };
}

export function SloErrorBudgetLab() {
  const [nines, setNines] = useState<number>(3.30103); // default 99.95%
  const [budgetRemainingPct, setBudgetRemainingPct] = useState<number>(68);

  const errorFraction = Math.pow(10, -nines);
  const slo = (1 - errorFraction) * 100;
  const arch = useMemo(() => getArchitectureTier(nines), [nines]);

  const windows = useMemo(() => {
    return [
      { label: 'Per Day', sub: '24 hours', seconds: errorFraction * 86400 },
      { label: 'Per Month', sub: '30 days', seconds: errorFraction * 30 * 86400 },
      { label: 'Per Quarter', sub: '90 days', seconds: errorFraction * 90 * 86400 },
      { label: 'Per Year', sub: '365 days', seconds: errorFraction * 365 * 86400 },
    ];
  }, [errorFraction]);

  // SVG exponential cost curve points (nines 2.0 -> 5.0 mapped to x: 40..360, y: 155..20)
  const curvePath = useMemo(() => {
    const pts: string[] = [];
    for (let i = 0; i <= 40; i++) {
      const n = 2 + (i / 40) * 3;
      const x = 40 + ((n - 2) / 3) * 310;
      // Exponential rise from 2 to 5 nines
      const normCost = (Math.pow(3.2, n - 2) - 1) / (Math.pow(3.2, 3) - 1);
      const y = 152 - normCost * 130;
      pts.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`);
    }
    return pts.join(' ');
  }, []);

  const markerX = 40 + ((nines - 2) / 3) * 310;
  const markerNormCost = (Math.pow(3.2, nines - 2) - 1) / (Math.pow(3.2, 3) - 1);
  const markerY = 152 - markerNormCost * 130;

  const policy =
    budgetRemainingPct === 0
      ? {
          title: 'Budget Exhausted (0%) — Freeze Non-Emergency Deploys',
          tone: 'rose' as const,
          Icon: AlertOctagon,
          badge: 'DEPLOY FREEZE',
          actions: [
            'Block all new product feature rollouts until rolling 30-day budget recovers.',
            'Allow only P0 security patches and reliability/observability improvements.',
            'Hold mandatory postmortem reviews for recent budget-burning incidents.',
          ],
          boxClass:
            'border-rose-300 dark:border-rose-800/80 bg-rose-50/80 dark:bg-rose-950/35',
          titleClass: 'text-rose-800 dark:text-rose-200',
          badgeClass: 'bg-rose-600 text-white',
        }
      : budgetRemainingPct < 25
        ? {
            title: `Budget Low (${budgetRemainingPct}%) — Prioritize Reliability`,
            tone: 'amber' as const,
            Icon: AlertTriangle,
            badge: 'SHIFT TO RELIABILITY',
            actions: [
              'Allocate 50%+ of upcoming sprint to reducing toil, bugs, and alert noise.',
              'Require Canary gates and peer sign-off for every production change.',
              'Defer high-risk schema migrations until error budget climbs above 25%.',
            ],
            boxClass:
              'border-amber-300 dark:border-amber-800/80 bg-amber-50/80 dark:bg-amber-950/35',
            titleClass: 'text-amber-900 dark:text-amber-200',
            badgeClass: 'bg-amber-500 text-slate-950',
          }
        : {
            title: `Budget Healthy (${budgetRemainingPct}%) — Ship Features Fast`,
            tone: 'emerald' as const,
            Icon: Rocket,
            badge: 'SHIP FAST',
            actions: [
              'Full velocity! Product teams deploy freely using standard CI/CD pipelines.',
              'Spend leftover budget intentionally on experiments, migrations, and Chaos drills.',
              'Remember: an unused 100% error budget may mean you are shipping too slowly!',
            ],
            boxClass:
              'border-emerald-300 dark:border-emerald-800/80 bg-emerald-50/80 dark:bg-emerald-950/35',
            titleClass: 'text-emerald-900 dark:text-emerald-200',
            badgeClass: 'bg-emerald-600 text-white',
          };

  const PolicyIcon = policy.Icon;

  const handleReset = () => {
    setNines(3.30103);
    setBudgetRemainingPct(68);
  };

  return (
    <InteractiveLab
      title="SLA / SLO / SLI & Error Budget Calculator"
      subtitle="Slide across the 'nines' to inspect exact downtime budgets, infrastructure cost curves, and automated release policy decisions."
      badge="Lab 1 · Core Math"
      onReset={handleReset}
    >
      {/* Presets + Custom Slider */}
      <div className="rounded-xl border border-zinc-200/90 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Choose Target SLO
            </div>
            <div className="mt-0.5 flex items-baseline gap-2.5">
              <span className="font-mono text-2xl sm:text-3xl font-extrabold text-rose-600 dark:text-rose-400">
                {formatSloPercent(slo)}
              </span>
              <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
                Error Budget: {(errorFraction * 100).toFixed(nines >= 4 ? 4 : 3)}% of requests/time
              </span>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {PRESETS.map((p) => {
              const active = Math.abs(nines - p.nines) < 0.03;
              return (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => setNines(p.nines)}
                  className={`rounded-lg border px-2.5 py-1.5 font-mono text-xs font-bold transition cursor-pointer ${
                    active
                      ? 'border-rose-500 bg-rose-600 text-white shadow-xs'
                      : 'border-zinc-200 dark:border-slate-700 bg-zinc-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-rose-400'
                  }`}
                >
                  {p.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Continuous Log Slider */}
        <div className="mt-3">
          <input
            type="range"
            min={2}
            max={5}
            step={0.01}
            value={nines}
            onChange={(e) => setNines(parseFloat(e.target.value))}
            aria-label="Custom SLO target nines slider"
            className="unpack-slider w-full"
          />
          <div className="mt-1.5 flex justify-between font-mono text-[10.5px] text-slate-400 dark:text-slate-500">
            <span>99% (2 nines)</span>
            <span>99.9% (3 nines)</span>
            <span>99.99% (4 nines)</span>
            <span>99.999% (5 nines)</span>
          </div>
        </div>
      </div>

      {/* Allowed Downtime 4-Window Grid */}
      <div className="mt-4 grid grid-cols-2 lg:grid-cols-4 gap-3">
        {windows.map((w) => (
          <motion.div
            key={w.label}
            layout
            className="rounded-xl border border-zinc-200/90 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-3.5 shadow-xs"
          >
            <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              <span>{w.label}</span>
              <Clock className="h-3.5 w-3.5 text-rose-500/80" />
            </div>
            <motion.div
              key={formatDuration(w.seconds)}
              initial={{ opacity: 0.4, y: 3 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.18 }}
              className="mt-1.5 font-mono text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white"
            >
              {formatDuration(w.seconds)}
            </motion.div>
            <div className="mt-0.5 text-[11px] text-slate-400 dark:text-slate-500">
              Allowed downtime ({w.sub})
            </div>
          </motion.div>
        ))}
      </div>

      {/* Middle Row: Cost of Each Extra Nine SVG + SLI/SLO/SLA Ladder */}
      <div className="mt-4 grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Cost Curve SVG */}
        <div className="lg:col-span-7 rounded-xl border border-zinc-200/90 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-4">
          <div className="flex items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-rose-500" />
              <span className="text-xs font-bold text-slate-900 dark:text-white">
                The Cost of Each Extra Nine
              </span>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/12 px-2.5 py-0.5 font-mono text-[11px] font-bold text-rose-600 dark:text-rose-400">
              <DollarSign className="h-3 w-3" />
              {arch.costMultiplier}
            </span>
          </div>

          <svg
            viewBox="0 0 380 182"
            className="w-full h-44 select-none"
            role="img"
            aria-label="Exponential cost curve from 99% to 99.999% reliability"
          >
            <defs>
              <linearGradient id="sreCostFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#e11d48" stopOpacity="0.28" />
                <stop offset="100%" stopColor="#e11d48" stopOpacity="0.02" />
              </linearGradient>
              <linearGradient id="sreCostStroke" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#10b981" />
                <stop offset="50%" stopColor="#f59e0b" />
                <stop offset="100%" stopColor="#e11d48" />
              </linearGradient>
            </defs>

            {/* Gridlines */}
            {[40, 80, 120, 152].map((y) => (
              <line
                key={y}
                x1="40"
                y1={y}
                x2="355"
                y2={y}
                className="stroke-zinc-200 dark:stroke-slate-800"
                strokeDasharray="3 3"
              />
            ))}

            {/* Axes */}
            <line
              x1="40"
              y1="16"
              x2="40"
              y2="152"
              className="stroke-zinc-300 dark:stroke-slate-700"
              strokeWidth="1.5"
            />
            <line
              x1="40"
              y1="152"
              x2="355"
              y2="152"
              className="stroke-zinc-300 dark:stroke-slate-700"
              strokeWidth="1.5"
            />

            {/* Area under curve */}
            <path d={`${curvePath} L 350 152 L 40 152 Z`} fill="url(#sreCostFill)" />

            {/* Exponential Curve */}
            <path
              d={curvePath}
              fill="none"
              stroke="url(#sreCostStroke)"
              strokeWidth="3"
              strokeLinecap="round"
            />

            {/* Vertical guide to active point */}
            <motion.line
              animate={{ x1: markerX, x2: markerX, y1: markerY }}
              y2="152"
              stroke="#e11d48"
              strokeWidth="1.5"
              strokeDasharray="4 3"
              transition={{ type: 'spring', stiffness: 180, damping: 24 }}
            />

            {/* Animated Glow Ring + Active Point */}
            <motion.circle
              animate={{ cx: markerX, cy: markerY }}
              r="11"
              fill="#e11d48"
              opacity="0.2"
              transition={{ type: 'spring', stiffness: 180, damping: 24 }}
            />
            <motion.circle
              animate={{ cx: markerX, cy: markerY }}
              r="5.5"
              fill="#e11d48"
              stroke="#ffffff"
              strokeWidth="2"
              transition={{ type: 'spring', stiffness: 180, damping: 24 }}
            />

            {/* X-axis tick labels */}
            {[
              { label: '99%', x: 40 },
              { label: '99.9%', x: 143 },
              { label: '99.99%', x: 247 },
              { label: '99.999%', x: 346 },
            ].map((tick) => (
              <text
                key={tick.label}
                x={tick.x}
                y="170"
                textAnchor="middle"
                className="fill-slate-500 dark:fill-slate-400 font-mono text-[10px]"
              >
                {tick.label}
              </text>
            ))}

            {/* Y-axis label */}
            <text
              x="14"
              y="88"
              transform="rotate(-90 14 88)"
              textAnchor="middle"
              className="fill-slate-400 dark:fill-slate-500 font-mono text-[9.5px]"
            >
              Cost & Complexity
            </text>
          </svg>

          <div className="mt-2 rounded-lg bg-zinc-50 dark:bg-slate-950/70 border border-zinc-200/70 dark:border-slate-800 px-3 py-2">
            <div className="text-xs font-bold text-slate-900 dark:text-white">{arch.tier}</div>
            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              {arch.requirements}
            </p>
          </div>
        </div>

        {/* SLI vs SLO vs SLA Ladder */}
        <div className="lg:col-span-5 rounded-xl border border-zinc-200/90 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-4 flex flex-col justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 mb-3">
              <Shield className="h-4 w-4 text-rose-500" />
              <span className="text-xs font-bold text-slate-900 dark:text-white">
                How SLI, SLO & SLA Fit Together
              </span>
            </div>

            <div className="space-y-2.5">
              <div className="rounded-xl border border-sky-200/80 dark:border-sky-900/60 bg-sky-50/70 dark:bg-sky-950/30 p-3">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[11px] font-extrabold text-sky-700 dark:text-sky-300">
                    SLI · Indicator (Metric)
                  </span>
                  <span className="font-mono text-[10px] text-sky-600 dark:text-sky-400">
                    What you measure
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-700 dark:text-slate-300">
                  Good HTTP responses (&lt;300ms, non-5xx) ÷ total valid requests.
                </p>
              </div>

              <div className="rounded-xl border border-rose-300/90 dark:border-rose-800/70 bg-rose-50/80 dark:bg-rose-950/35 p-3">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[11px] font-extrabold text-rose-700 dark:text-rose-300">
                    SLO · Objective (Internal)
                  </span>
                  <span className="font-mono text-xs font-extrabold text-rose-600 dark:text-rose-400">
                    {formatSloPercent(slo)}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-700 dark:text-slate-300">
                  Tighter engineering goal. Guides alerts, sprint priority & deploy freezes.
                </p>
              </div>

              <div className="rounded-xl border border-violet-200/80 dark:border-violet-900/60 bg-violet-50/70 dark:bg-violet-950/30 p-3">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[11px] font-extrabold text-violet-700 dark:text-violet-300">
                    SLA · Agreement (Legal)
                  </span>
                  <span className="font-mono text-[11px] font-bold text-violet-700 dark:text-violet-300">
                    ~{arch.suggestedSla}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-700 dark:text-slate-300">
                  External customer contract with billing credits. Always looser than your SLO!
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-lg bg-zinc-100/80 dark:bg-slate-800/60 px-3 py-2 text-[11.5px] text-slate-600 dark:text-slate-300">
            <strong>Rule of thumb:</strong> Catch SLO breaches internally long before you owe customers SLA credits.
          </div>
        </div>
      </div>

      {/* Interactive Error Budget Policy Decision Engine */}
      <div className={`mt-4 rounded-xl border p-4 transition-colors ${policy.boxClass}`}>
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
          <div className="flex items-center gap-2">
            <PolicyIcon className={`h-5 w-5 ${policy.titleClass}`} />
            <div>
              <div className={`text-sm font-extrabold ${policy.titleClass}`}>{policy.title}</div>
              <div className="text-xs text-slate-600 dark:text-slate-300">
                Drag the remaining monthly error budget to test your team&apos;s Error Budget Policy:
              </div>
            </div>
          </div>
          <span className={`rounded-full px-2.5 py-1 font-mono text-[10.5px] font-extrabold ${policy.badgeClass}`}>
            {policy.badge}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3 mb-3">
          <input
            type="range"
            min={0}
            max={100}
            step={1}
            value={budgetRemainingPct}
            onChange={(e) => setBudgetRemainingPct(parseInt(e.target.value, 10))}
            aria-label="Simulated error budget remaining percentage"
            className="unpack-slider flex-1 min-w-[180px]"
          />
          <div className="flex items-center gap-1.5">
            {[
              { label: '75% Healthy', val: 75 },
              { label: '15% Low', val: 15 },
              { label: '0% Frozen', val: 0 },
            ].map((b) => (
              <button
                key={b.label}
                type="button"
                onClick={() => setBudgetRemainingPct(b.val)}
                className="rounded-lg border border-zinc-300/80 dark:border-slate-700 bg-white/90 dark:bg-slate-900/90 px-2.5 py-1 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:bg-zinc-100 dark:hover:bg-slate-800 transition cursor-pointer"
              >
                {b.label}
              </button>
            ))}
          </div>
        </div>

        <ul className="grid grid-cols-1 md:grid-cols-3 gap-2">
          {policy.actions.map((act) => (
            <li
              key={act}
              className="flex items-start gap-2 rounded-lg bg-white/80 dark:bg-slate-950/60 border border-zinc-200/70 dark:border-slate-800/80 p-2.5 text-xs text-slate-700 dark:text-slate-300"
            >
              <CheckCircle2 className="h-3.5 w-3.5 mt-0.5 shrink-0 text-slate-500 dark:text-slate-400" />
              <span>{act}</span>
            </li>
          ))}
        </ul>
      </div>
    </InteractiveLab>
  );
}
