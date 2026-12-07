import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  Flame,
  RotateCcw,
  ShieldCheck,
  Zap,
} from 'lucide-react';

const MONTHLY_BUDGET_MIN = 21.9; // 99.95% SLO over avg month (43,830 min * 0.0005 = 21.915 min)
const OUTAGE_STEP_MIN = 4.0;

const SIMULATED_INCIDENTS = [
  'Primary DB failover stall',
  'Bad config push to edge LB',
  'Payment gateway timeout spike',
  'TLS cert renewal hiccup',
  'Redis cluster split-brain',
  'Region ingress packet drop',
];

export function HeroErrorBudgetWidget() {
  const [consumedMin, setConsumedMin] = useState<number>(3.5);
  const [incidentLog, setIncidentLog] = useState<{ id: number; label: string; mins: number }[]>([
    { id: 1, label: 'Minor API latency spike (Day 6)', mins: 3.5 },
  ]);
  const [lastShake, setLastShake] = useState<number>(0);

  const remainingMin = Math.max(0, Number((MONTHLY_BUDGET_MIN - consumedMin).toFixed(1)));
  const remainingPct = Math.max(0, Math.min(100, (remainingMin / MONTHLY_BUDGET_MIN) * 100));

  const status =
    remainingMin <= 0
      ? {
          label: 'Budget Exhausted — Deploy Freeze!',
          short: 'FREEZE',
          tone: 'rose' as const,
          Icon: AlertOctagon,
          barColor: '#e11d48',
          badgeClass:
            'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/35',
          policy: 'Non-emergency feature releases halted. All focus on reliability fixes.',
        }
      : remainingPct < 25
        ? {
            label: 'Critical Burn — Prioritize Reliability',
            short: 'CRITICAL',
            tone: 'orange' as const,
            Icon: Flame,
            barColor: '#f97316',
            badgeClass:
              'bg-orange-500/15 text-orange-700 dark:text-orange-300 border-orange-500/35',
            policy: 'Pause risky migrations. Dedicate sprint capacity to hardening.',
          }
        : remainingPct < 55
          ? {
              label: 'Caution — Watch Burn Rate Closely',
              short: 'CAUTION',
              tone: 'amber' as const,
              Icon: AlertTriangle,
              barColor: '#f59e0b',
              badgeClass:
                'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/35',
              policy: 'Use canary rollouts and extra guardrails on upcoming deploys.',
            }
          : {
              label: 'Healthy — Ship Features Fast',
              short: 'HEALTHY',
              tone: 'emerald' as const,
              Icon: CheckCircle2,
              barColor: '#10b981',
              badgeClass:
                'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/35',
              policy: 'Plenty of error budget left. Keep shipping product improvements!',
            };

  const StatusIcon = status.Icon;

  const handleSimulateOutage = () => {
    if (remainingMin <= 0) return;
    const nextIdx = incidentLog.length % SIMULATED_INCIDENTS.length;
    const applied = Math.min(OUTAGE_STEP_MIN, remainingMin);
    setConsumedMin((prev) => Number(Math.min(MONTHLY_BUDGET_MIN, prev + OUTAGE_STEP_MIN).toFixed(1)));
    setIncidentLog((prev) => [
      { id: Date.now(), label: SIMULATED_INCIDENTS[nextIdx], mins: Number(applied.toFixed(1)) },
      ...prev.slice(0, 2),
    ]);
    setLastShake((n) => n + 1);
  };

  const handleReset = () => {
    setConsumedMin(0);
    setIncidentLog([]);
    setLastShake(0);
  };

  return (
    <motion.div
      key={lastShake > 0 ? `shake-${lastShake}` : 'idle'}
      animate={lastShake > 0 ? { x: [0, -4, 4, -2, 2, 0] } : undefined}
      transition={{ duration: 0.35 }}
      className="relative overflow-hidden rounded-2xl border border-zinc-200/90 dark:border-slate-800 bg-white/95 dark:bg-slate-900/90 p-5 shadow-xl backdrop-blur-sm"
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2 pb-3.5 border-b border-zinc-100 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-rose-500/12 text-rose-600 dark:text-rose-400">
            <ShieldCheck className="h-4 w-4" />
          </div>
          <div>
            <div className="text-xs font-bold text-slate-900 dark:text-white leading-tight">
              Checkout API · Error Budget Tank
            </div>
            <div className="font-mono text-[10.5px] text-slate-500 dark:text-slate-400">
              SLO Target: 99.95% · 21.9 min / month
            </div>
          </div>
        </div>
        <span
          className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[10px] font-bold ${status.badgeClass}`}
        >
          <StatusIcon className="h-3 w-3" />
          {status.short}
        </span>
      </div>

      {/* Tank Visualization */}
      <div className="mt-4 grid grid-cols-12 gap-4 items-center">
        {/* Animated Vertical Fluid Tank */}
        <div className="col-span-5 flex flex-col items-center">
          <div className="relative h-36 w-full max-w-[126px] overflow-hidden rounded-2xl border-2 border-zinc-200 dark:border-slate-700 bg-zinc-100/80 dark:bg-slate-950/90 p-1.5 shadow-inner">
            {/* Scale tick marks */}
            <div className="pointer-events-none absolute inset-y-2 right-2 z-20 flex flex-col justify-between text-[9px] font-mono text-slate-400 dark:text-slate-500">
              <span>100%</span>
              <span>50%</span>
              <span>25%</span>
              <span>0%</span>
            </div>

            {/* 25% policy threshold line */}
            <div
              className="pointer-events-none absolute left-1.5 right-1.5 z-20 border-t border-dashed border-amber-500/70"
              style={{ bottom: '25%' }}
            />

            {/* Fluid Container */}
            <div className="relative h-full w-full overflow-hidden rounded-xl bg-zinc-200/50 dark:bg-slate-900">
              <motion.div
                className="absolute bottom-0 left-0 right-0 rounded-b-xl"
                initial={false}
                animate={{
                  height: `${remainingPct}%`,
                  backgroundColor: status.barColor,
                }}
                transition={{ type: 'spring', stiffness: 120, damping: 18 }}
              >
                {/* Animated fluid crest */}
                <motion.div
                  className="absolute -top-1.5 left-0 right-0 h-3 opacity-50 bg-white/40 blur-[1px]"
                  animate={{ y: [0, 2, 0] }}
                  transition={{ repeat: Infinity, duration: 2.2, ease: 'easeInOut' }}
                />
              </motion.div>

              {/* Center numeric readout */}
              <div className="absolute inset-0 z-10 flex flex-col items-center justify-center text-center px-1">
                <span className="font-mono text-xl font-extrabold text-slate-900 dark:text-white drop-shadow-xs">
                  {Math.round(remainingPct)}%
                </span>
                <span className="font-mono text-[10px] font-semibold text-slate-700 dark:text-slate-200">
                  {remainingMin.toFixed(1)}m left
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Live Telemetry Readout */}
        <div className="col-span-7 space-y-2.5">
          <div className="rounded-xl border border-zinc-200/80 dark:border-slate-800 bg-zinc-50/80 dark:bg-slate-950/60 p-3">
            <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
              <span>Downtime Burned</span>
              <span className="font-mono font-bold text-slate-900 dark:text-white">
                {consumedMin.toFixed(1)}m / {MONTHLY_BUDGET_MIN}m
              </span>
            </div>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-slate-800">
              <motion.div
                className="h-full rounded-full"
                initial={false}
                animate={{
                  width: `${100 - remainingPct}%`,
                  backgroundColor: status.barColor,
                }}
                transition={{ duration: 0.35 }}
              />
            </div>
            <p className="mt-2 text-[11.5px] leading-snug text-slate-600 dark:text-slate-300">
              {status.policy}
            </p>
          </div>

          {/* Mini Incident Feed */}
          <div className="min-h-[58px] rounded-xl border border-zinc-200/70 dark:border-slate-800 bg-white dark:bg-slate-950/40 px-2.5 py-2">
            <div className="font-mono text-[9.5px] font-bold uppercase tracking-wider text-slate-400 mb-1">
              Recent Budget Events
            </div>
            <AnimatePresence initial={false} mode="popLayout">
              {incidentLog.length === 0 ? (
                <motion.div
                  key="empty"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium"
                >
                  Zero outages this month — 100% budget intact!
                </motion.div>
              ) : (
                incidentLog.slice(0, 2).map((evt) => (
                  <motion.div
                    key={evt.id}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0 }}
                    className="flex items-center justify-between gap-2 text-[11px] py-0.5"
                  >
                    <span className="truncate text-slate-600 dark:text-slate-300">
                      • {evt.label}
                    </span>
                    <span className="font-mono text-[10.5px] font-bold text-rose-600 dark:text-rose-400 shrink-0">
                      -{evt.mins.toFixed(1)}m
                    </span>
                  </motion.div>
                ))
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* Interactive Controls */}
      <div className="mt-4 flex items-center gap-2 pt-3 border-t border-zinc-100 dark:border-slate-800">
        <button
          type="button"
          onClick={handleSimulateOutage}
          disabled={remainingMin <= 0}
          className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-rose-600 to-orange-500 px-3.5 py-2 text-xs font-bold text-white shadow-sm transition hover:opacity-95 active:scale-[0.98] disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
        >
          <Zap className="h-3.5 w-3.5" />
          {remainingMin <= 0 ? 'Budget Empty (Frozen)' : 'Simulate 4-Min Outage'}
        </button>
        <button
          type="button"
          onClick={handleReset}
          aria-label="Refill error budget"
          className="inline-flex items-center gap-1 rounded-xl border border-zinc-200 dark:border-slate-700 bg-zinc-50 dark:bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-zinc-100 dark:hover:bg-slate-700 transition cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Refill
        </button>
      </div>
    </motion.div>
  );
}
