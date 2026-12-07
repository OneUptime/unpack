import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Activity,
  Bell,
  BellOff,
  BellRing,
  CheckCircle2,
  Clock,
  Flame,
  Siren,
  Ticket,
} from 'lucide-react';
import { InteractiveLab } from '../../components/LearningBlocks';

type SloOption = 99.9 | 99.95 | 99.99;

const SLO_OPTIONS: { value: SloOption; label: string; budgetPct: string }[] = [
  { value: 99.9, label: '99.9%', budgetPct: '0.10% error budget' },
  { value: 99.95, label: '99.95%', budgetPct: '0.05% error budget' },
  { value: 99.99, label: '99.99%', budgetPct: '0.01% error budget' },
];

const QUICK_SCENARIOS = [
  { label: 'Calm Day', err: 0.04, desc: 'Normal background noise' },
  { label: 'Slow Leak', err: 0.18, desc: 'Ticket-worthy drift' },
  { label: 'Cache Degraded', err: 0.75, desc: 'Medium burn page' },
  { label: 'Checkout Outage', err: 2.2, desc: 'Fast burn P1 page' },
  { label: 'Total DB Down', err: 18.0, desc: 'Extreme catastrophe' },
];

function formatHoursToExhaust(hours: number): string {
  if (!Number.isFinite(hours) || hours > 8760) return '> 1 year (Safe)';
  if (hours >= 720) {
    const days = hours / 24;
    return `${days.toFixed(0)} days`;
  }
  if (hours >= 48) {
    const days = Math.floor(hours / 24);
    const remHours = Math.round(hours % 24);
    return remHours > 0 ? `${days}d ${remHours}h` : `${days} days`;
  }
  if (hours >= 1) {
    const wholeH = Math.floor(hours);
    const mins = Math.round((hours - wholeH) * 60);
    return mins > 0 ? `${wholeH}h ${mins}m` : `${wholeH}h`;
  }
  const mins = hours * 60;
  if (mins >= 1) return `${mins.toFixed(1)} min`;
  return `${Math.max(1, Math.round(mins * 60))} sec`;
}

export function BurnRateAlertLab() {
  const [sloTarget, setSloTarget] = useState<SloOption>(99.9);
  const [errorRatePct, setErrorRatePct] = useState<number>(1.8); // 0 - 25%
  const [justMitigated, setJustMitigated] = useState<boolean>(false);

  const errorBudgetPct = Number((100 - sloTarget).toFixed(4)); // e.g., 0.1 for 99.9%
  const burnRate = errorRatePct / errorBudgetPct;
  const effectiveShortBurn = justMitigated ? 0 : burnRate;
  const hoursToExhaust = burnRate > 0 ? 720 / burnRate : Infinity;
  const pctConsumedIn1h = Math.min(100, (burnRate / 720) * 100);

  const activeTier = useMemo(() => {
    if (justMitigated) {
      return 'resolved' as const;
    }
    if (burnRate >= 14.4) return 'fast' as const;
    if (burnRate >= 6) return 'medium' as const;
    if (burnRate >= 1) return 'slow' as const;
    return 'healthy' as const;
  }, [burnRate, justMitigated]);

  const tiers = [
    {
      id: 'fast' as const,
      name: 'Fast Burn',
      threshold: '≥ 14.4×',
      windows: '1h long + 5m short',
      budgetImpact: '2% of 30d budget in 1h',
      action: 'PAGE NOW (P1)',
      Icon: Siren,
      longActive: burnRate >= 14.4,
      shortActive: effectiveShortBurn >= 14.4,
      activeBorder: 'border-rose-500 ring-2 ring-rose-500/25 bg-rose-50/90 dark:bg-rose-950/45',
      badge: 'bg-rose-600 text-white',
    },
    {
      id: 'medium' as const,
      name: 'Medium Burn',
      threshold: '≥ 6×',
      windows: '6h long + 30m short',
      budgetImpact: '5% of 30d budget in 6h',
      action: 'PAGE (P2)',
      Icon: BellRing,
      longActive: burnRate >= 6 && burnRate < 14.4,
      shortActive: effectiveShortBurn >= 6 && effectiveShortBurn < 14.4,
      activeBorder: 'border-orange-500 ring-2 ring-orange-500/25 bg-orange-50/90 dark:bg-orange-950/45',
      badge: 'bg-orange-500 text-white',
    },
    {
      id: 'slow' as const,
      name: 'Slow Burn',
      threshold: '≥ 1×',
      windows: '3d long + 6h short',
      budgetImpact: '10% of 30d budget in 3d',
      action: 'TICKET (Queue)',
      Icon: Ticket,
      longActive: burnRate >= 1 && burnRate < 6,
      shortActive: effectiveShortBurn >= 1 && effectiveShortBurn < 6,
      activeBorder: 'border-amber-500 ring-2 ring-amber-500/25 bg-amber-50/90 dark:bg-amber-950/40',
      badge: 'bg-amber-500 text-slate-950',
    },
    {
      id: 'healthy' as const,
      name: 'Healthy',
      threshold: '< 1×',
      windows: 'All windows nominal',
      budgetImpact: 'Sustainable all month',
      action: 'SILENT (No Alert)',
      Icon: CheckCircle2,
      longActive: burnRate < 1,
      shortActive: effectiveShortBurn < 1,
      activeBorder:
        'border-emerald-500 ring-2 ring-emerald-500/20 bg-emerald-50/85 dark:bg-emerald-950/35',
      badge: 'bg-emerald-600 text-white',
    },
  ];

  // Visual gauge fill speed (clamped visual width showing urgency of depletion)
  const exhaustionUrgencyPct =
    burnRate <= 0 ? 0 : Math.min(100, Math.max(4, (Math.log10(burnRate + 1) / Math.log10(250)) * 100));

  const handleReset = () => {
    setSloTarget(99.9);
    setErrorRatePct(1.8);
    setJustMitigated(false);
  };

  return (
    <InteractiveLab
      title="Multi-Window Burn-Rate Alert Simulator"
      subtitle="Tune your SLO target and inject an outage error rate to see how Google SRE multi-window alerts separate 3 AM emergencies from daytime tickets."
      badge="Lab 2 · Burn-Rate Alerts"
      onReset={handleReset}
    >
      {/* Controls Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left: Sliders & Presets */}
        <div className="lg:col-span-7 rounded-xl border border-zinc-200/90 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-4 space-y-4">
          {/* SLO Selector */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                1. Select Service SLO Target
              </span>
              <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
                Allowed Errors: <strong className="text-slate-900 dark:text-white">{errorBudgetPct}%</strong>
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {SLO_OPTIONS.map((opt) => {
                const selected = sloTarget === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setSloTarget(opt.value)}
                    className={`rounded-xl border px-3 py-2 text-left transition cursor-pointer ${
                      selected
                        ? 'border-rose-500 bg-rose-500/10 text-rose-700 dark:text-rose-300'
                        : 'border-zinc-200 dark:border-slate-700 bg-zinc-50 dark:bg-slate-800/70 text-slate-700 dark:text-slate-300 hover:border-rose-400'
                    }`}
                  >
                    <div className="font-mono text-sm font-extrabold">{opt.label}</div>
                    <div className="text-[10.5px] opacity-80">{opt.budgetPct}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Error Rate Slider */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                2. Current Outage Error Rate (0% – 25%)
              </span>
              <span className="font-mono text-base font-extrabold text-rose-600 dark:text-rose-400">
                {errorRatePct.toFixed(2)}% HTTP 5xx
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={25}
              step={0.05}
              value={errorRatePct}
              onChange={(e) => {
                setErrorRatePct(parseFloat(e.target.value));
                setJustMitigated(false);
              }}
              aria-label="Current outage error rate percentage"
              className="unpack-slider w-full"
            />
            <div className="mt-1 flex justify-between font-mono text-[10px] text-slate-400">
              <span>0%</span>
              <span>1.44% (14.4× @ 99.9%)</span>
              <span>10%</span>
              <span>25%</span>
            </div>
          </div>

          {/* Scenario Presets */}
          <div>
            <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
              Quick Failure Presets:
            </div>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_SCENARIOS.map((sc) => (
                <button
                  key={sc.label}
                  type="button"
                  onClick={() => {
                    setErrorRatePct(sc.err);
                    setJustMitigated(false);
                  }}
                  className="rounded-lg border border-zinc-200 dark:border-slate-700 bg-zinc-50 dark:bg-slate-800 px-2.5 py-1 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:border-rose-400 transition cursor-pointer"
                >
                  {sc.label} ({sc.err}%)
                </button>
              ))}
            </div>
          </div>

          {/* Short-Window Reset Demo Toggle */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-zinc-200/80 dark:border-slate-800 bg-zinc-50/80 dark:bg-slate-950/60 px-3 py-2.5">
            <div className="min-w-0 flex-1">
              <div className="text-xs font-bold text-slate-900 dark:text-white">
                Test Short-Window Auto-Reset (5m window = 0%)
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                Simulate fixing the outage right now: the 1h average is still high, but the 5m window clears!
              </div>
            </div>
            <button
              type="button"
              onClick={() => setJustMitigated((v) => !v)}
              disabled={burnRate < 1}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer disabled:opacity-40 ${
                justMitigated
                  ? 'bg-emerald-600 text-white'
                  : 'border border-zinc-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-zinc-100'
              }`}
            >
              {justMitigated ? 'Fix Applied (5m Clear ✓)' : 'Simulate Fix'}
            </button>
          </div>
        </div>

        {/* Right: Live Burn Multiplier & Time to Exhaustion Readout */}
        <div className="lg:col-span-5 rounded-xl border border-zinc-200/90 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-4 flex flex-col justify-between gap-3">
          <div>
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
                Live Burn-Rate Telemetry
              </span>
              <span className="inline-flex items-center gap-1 font-mono text-[11px] font-bold text-slate-600 dark:text-slate-300">
                <Activity className="h-3.5 w-3.5 text-rose-500" />
                30d Window (720h)
              </span>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-zinc-50 dark:bg-slate-950/70 border border-zinc-200/70 dark:border-slate-800 p-3">
                <div className="text-[11px] text-slate-500 dark:text-slate-400">Burn Rate</div>
                <motion.div
                  key={burnRate.toFixed(1)}
                  initial={{ scale: 0.94, opacity: 0.6 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className={`mt-1 font-mono text-2xl font-extrabold ${
                    justMitigated
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : burnRate >= 14.4
                        ? 'text-rose-600 dark:text-rose-400'
                        : burnRate >= 6
                          ? 'text-orange-600 dark:text-orange-400'
                          : burnRate >= 1
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-emerald-600 dark:text-emerald-400'
                  }`}
                >
                  {burnRate >= 100 ? `${burnRate.toFixed(0)}×` : `${burnRate.toFixed(1)}×`}
                </motion.div>
                <div className="mt-0.5 font-mono text-[10px] text-slate-400">
                  {errorRatePct.toFixed(2)}% ÷ {errorBudgetPct}%
                </div>
              </div>

              <div className="rounded-xl bg-zinc-50 dark:bg-slate-950/70 border border-zinc-200/70 dark:border-slate-800 p-3">
                <div className="flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
                  <Clock className="h-3 w-3" />
                  Budget Gone In
                </div>
                <div className="mt-1 font-mono text-xl font-extrabold text-slate-900 dark:text-white">
                  {justMitigated ? 'Stopped ✓' : formatHoursToExhaust(hoursToExhaust)}
                </div>
                <div className="mt-0.5 font-mono text-[10px] text-slate-400">
                  {justMitigated
                    ? 'Short window = 0%'
                    : `${pctConsumedIn1h.toFixed(2)}% burned / hour`}
                </div>
              </div>
            </div>
          </div>

          {/* Animated Burn Speed Bar */}
          <div className="rounded-xl border border-zinc-200/70 dark:border-slate-800 bg-zinc-50/70 dark:bg-slate-950/70 p-3">
            <div className="flex items-center justify-between text-[11px] mb-1.5">
              <span className="font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <Flame
                  className={`h-3.5 w-3.5 ${
                    !justMitigated && burnRate >= 6 ? 'text-rose-500 animate-pulse' : 'text-slate-400'
                  }`}
                />
                Budget Depletion Velocity
              </span>
              <span className="font-mono text-[10.5px] font-bold text-slate-500 dark:text-slate-400">
                1× = 30 days
              </span>
            </div>
            <div className="relative h-3 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-slate-800">
              <motion.div
                className="h-full rounded-full"
                animate={{
                  width: `${justMitigated ? 0 : exhaustionUrgencyPct}%`,
                  backgroundColor:
                    burnRate >= 14.4
                      ? '#e11d48'
                      : burnRate >= 6
                        ? '#f97316'
                        : burnRate >= 1
                          ? '#f59e0b'
                          : '#10b981',
                }}
                transition={{ type: 'spring', stiffness: 140, damping: 20 }}
              />
            </div>

            {/* Active Alert Verdict Banner */}
            <div className="mt-3 flex items-center gap-2 text-xs">
              {activeTier === 'resolved' ? (
                <>
                  <BellOff className="h-4 w-4 text-emerald-500 shrink-0" />
                  <span className="text-emerald-700 dark:text-emerald-300 font-semibold">
                    Alert auto-resolved! Long window (1h) is still elevated, but Short window (5m) dropped to 0%.
                  </span>
                </>
              ) : activeTier === 'fast' ? (
                <>
                  <Siren className="h-4 w-4 text-rose-500 animate-pulse shrink-0" />
                  <span className="text-rose-700 dark:text-rose-300 font-semibold">
                    P1 Page Triggered! At {burnRate.toFixed(1)}× burn, you&apos;ll burn through your whole month in {formatHoursToExhaust(hoursToExhaust)}.
                  </span>
                </>
              ) : activeTier === 'medium' ? (
                <>
                  <Bell className="h-4 w-4 text-orange-500 shrink-0" />
                  <span className="text-orange-700 dark:text-orange-300 font-semibold">
                    P2 Page Triggered! Sustained elevated errors will wipe out 5%+ of monthly budget in 6 hours.
                  </span>
                </>
              ) : activeTier === 'slow' ? (
                <>
                  <Ticket className="h-4 w-4 text-amber-500 shrink-0" />
                  <span className="text-amber-800 dark:text-amber-300 font-semibold">
                    Do NOT wake anyone at 3 AM! Create a ticket for business hours — plenty of runway left.
                  </span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                  <span className="text-emerald-700 dark:text-emerald-300 font-semibold">
                    Nominal operation. Error rate is below your {errorBudgetPct}% monthly budget pace.
                  </span>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Google SRE Multi-Window Alert Tiers Matrix */}
      <div className="mt-4">
        <div className="flex items-center justify-between mb-2">
          <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Google SRE Multi-Window Alert Tiers (Long Window AND Short Window)
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {tiers.map((tier) => {
            const TierIcon = tier.Icon;
            const isFiring = activeTier === tier.id;
            const longOnly = justMitigated && tier.longActive && !tier.shortActive;

            return (
              <motion.div
                key={tier.id}
                animate={{ scale: isFiring ? 1.02 : 1 }}
                transition={{ duration: 0.2 }}
                className={`rounded-xl border p-3.5 transition-all ${
                  isFiring
                    ? tier.activeBorder
                    : 'border-zinc-200/90 dark:border-slate-800 bg-white/80 dark:bg-slate-900/60 opacity-75'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-1.5">
                    <TierIcon
                      className={`h-4 w-4 ${
                        isFiring ? 'text-slate-900 dark:text-white' : 'text-slate-400'
                      }`}
                    />
                    <span className="text-xs font-extrabold text-slate-900 dark:text-white">
                      {tier.name}
                    </span>
                  </div>
                  <span className="font-mono text-xs font-bold text-slate-700 dark:text-slate-200">
                    {tier.threshold}
                  </span>
                </div>

                <div className="font-mono text-[11px] text-slate-600 dark:text-slate-300">
                  {tier.windows}
                </div>
                <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                  {tier.budgetImpact}
                </div>

                <div className="mt-3 flex items-center justify-between gap-1.5 pt-2.5 border-t border-zinc-200/70 dark:border-slate-800">
                  <span
                    className={`rounded-md px-2 py-0.5 font-mono text-[10px] font-extrabold ${
                      isFiring
                        ? tier.badge
                        : 'bg-zinc-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {tier.action}
                  </span>
                  {isFiring && (
                    <span className="font-mono text-[10px] font-bold uppercase text-rose-600 dark:text-rose-400 animate-pulse">
                      ACTIVE
                    </span>
                  )}
                  {longOnly && (
                    <span className="font-mono text-[9.5px] font-bold text-emerald-600 dark:text-emerald-400">
                      5m Cleared ✓
                    </span>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </InteractiveLab>
  );
}
