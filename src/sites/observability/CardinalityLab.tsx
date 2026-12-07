import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Database,
  DollarSign,
  Flame,
  ServerCrash,
} from 'lucide-react';
import { InteractiveLab } from '../../components/LearningBlocks';

interface LabelOption {
  key: string;
  uniqueValues: number;
  examples: string;
  tier: 'safe' | 'caution' | 'danger' | 'catastrophic';
  belongsIn: 'Metrics + Traces + Logs' | 'Metrics (Watch Churn)' | 'Traces & Wide-Event Logs ONLY';
  reason: string;
}

const LABELS: LabelOption[] = [
  {
    key: 'service',
    uniqueValues: 5,
    examples: 'checkout, auth, billing, search, catalog',
    tier: 'safe',
    belongsIn: 'Metrics + Traces + Logs',
    reason: 'Bounded small set — ideal for service-level RED dashboards.',
  },
  {
    key: 'status_code',
    uniqueValues: 4,
    examples: '2xx, 3xx, 4xx, 5xx (grouped)',
    tier: 'safe',
    belongsIn: 'Metrics + Traces + Logs',
    reason: 'Low, fixed cardinality — essential for error-rate SLOs.',
  },
  {
    key: 'region',
    uniqueValues: 3,
    examples: 'us-east, eu-west, ap-south',
    tier: 'safe',
    belongsIn: 'Metrics + Traces + Logs',
    reason: 'Very low cardinality — great for regional failover alerts.',
  },
  {
    key: 'pod_name',
    uniqueValues: 40,
    examples: 'checkout-7f9b8c-xk2p9 (changes every deploy!)',
    tier: 'caution',
    belongsIn: 'Metrics (Watch Churn)',
    reason: 'Manageable at 40 pods, but every rolling deploy creates brand-new series (churn).',
  },
  {
    key: 'customer_id',
    uniqueValues: 10_000,
    examples: 'cust_00001 … cust_10000',
    tier: 'danger',
    belongsIn: 'Traces & Wide-Event Logs ONLY',
    reason: 'High cardinality multiplies every other label by 10,000× — wrecks TSDB memory!',
  },
  {
    key: 'request_id',
    uniqueValues: 1_000_000,
    examples: 'req_9f8e7d6c5b4a (unique per HTTP call!)',
    tier: 'catastrophic',
    belongsIn: 'Traces & Wide-Event Logs ONLY',
    reason: 'Unbounded cardinality! Every single request spawns an orphaned time series forever.',
  },
];

function formatSeriesCount(n: number): string {
  if (n >= 1_000_000_000_000) return `${(n / 1_000_000_000_000).toFixed(1)}T`;
  if (n >= 1_000_000_000) return `${(n / 1_000_000_000).toFixed(1)}B`;
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  return n.toLocaleString();
}

function formatRamBytes(series: number): string {
  // ~3.5 KB per active series in Prometheus TSDB head block
  const bytes = series * 3500;
  if (bytes >= 1e12) return `${(bytes / 1e12).toFixed(1)} TB (OOM!)`;
  if (bytes >= 1e9) return `${(bytes / 1e9).toFixed(1)} GB`;
  if (bytes >= 1e6) return `${(bytes / 1e6).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1e3))} KB`;
}

function formatMonthlyCost(series: number): string {
  // Realistic proprietary SaaS custom-metric bill (~$0.05/series/mo beyond base)
  const cost = series * 0.05;
  if (cost >= 1_000_000) return `$${(cost / 1_000_000).toFixed(1)}M+ / mo`;
  if (cost >= 1_000) return `$${Math.round(cost).toLocaleString()} / mo`;
  if (cost < 1) return '< $1 / mo';
  return `$${cost.toFixed(0)} / mo`;
}

export function CardinalityLab() {
  const [selected, setSelected] = useState<string[]>([
    'service',
    'status_code',
    'region',
  ]);

  const toggleLabel = (key: string) => {
    setSelected((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key],
    );
  };

  const activeLabels = useMemo(
    () => LABELS.filter((l) => selected.includes(l.key)),
    [selected],
  );

  const totalSeries = useMemo(() => {
    if (activeLabels.length === 0) return 1;
    return activeLabels.reduce((acc, item) => acc * item.uniqueValues, 1);
  }, [activeLabels]);

  // Logarithmic fill from 1 (10^0) to 10^10 (10B)
  const logPct = useMemo(() => {
    const logVal = Math.log10(Math.max(1, totalSeries));
    return Math.min(100, Math.max(4, (logVal / 10) * 100));
  }, [totalSeries]);

  const status = useMemo(() => {
    if (totalSeries <= 1_000) {
      return {
        level: 'SAFE' as const,
        title: 'Healthy Low-Cardinality Metric',
        detail:
          'Fast PromQL queries, tiny TSDB memory footprint, zero risk of scrape timeouts.',
        barClass: 'from-emerald-500 to-teal-500',
        badgeClass:
          'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
        boxClass:
          'border-emerald-300/80 dark:border-emerald-800/70 bg-emerald-50/70 dark:bg-emerald-950/30',
      };
    }
    if (totalSeries <= 50_000) {
      return {
        level: 'CAUTION' as const,
        title: 'Moderate Cardinality — Monitor Deploy Churn',
        detail:
          'Still safe for a single metric, but multiply across 200 metrics or frequent K8s pod rollouts and TSDB head memory grows quickly.',
        barClass: 'from-amber-400 to-orange-500',
        badgeClass:
          'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/30',
        boxClass:
          'border-amber-300/80 dark:border-amber-800/70 bg-amber-50/70 dark:bg-amber-950/30',
      };
    }
    if (totalSeries <= 5_000_000) {
      return {
        level: 'DANGER' as const,
        title: 'Cardinality Explosion! TSDB Struggling',
        detail:
          'Queries time out, Prometheus WAL compaction falls behind, and cloud metric bills spike dramatically. Move high-cardinality IDs to Traces & Logs!',
        barClass: 'from-orange-500 to-rose-600',
        badgeClass:
          'bg-orange-500/15 text-orange-800 dark:text-orange-300 border-orange-500/30',
        boxClass:
          'border-orange-300/80 dark:border-orange-800/70 bg-orange-50/70 dark:bg-orange-950/30',
      };
    }
    return {
      level: 'OOM MELTDOWN' as const,
      title: 'CATASTROPHIC OOM MELTDOWN — Prometheus Crashes!',
      detail:
        'Unbounded labels create tens of millions to trillions of orphaned time series! Prometheus runs out of RAM (OOMKilled) and monitoring goes dark right when you need it most.',
      barClass: 'from-rose-600 via-red-600 to-fuchsia-600',
      badgeClass:
        'bg-rose-600 text-white border-rose-500 animate-pulse',
      boxClass:
        'border-rose-500 bg-rose-50/90 dark:bg-rose-950/45',
    };
  }, [totalSeries]);

  const handleReset = () => {
    setSelected(['service', 'status_code', 'region']);
  };

  return (
    <InteractiveLab
      title="Cardinality Explosion & Cost Calculator"
      subtitle="Toggle labels on http_requests_total to see how multiplying unique values explodes TSDB RAM and cloud billing."
      badge="Lab 04 · Interactive Calculator"
      onReset={handleReset}
      controls={
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { label: 'Safe (60)', keys: ['service', 'status_code', 'region'] },
            { label: '+ Pods (2.4K)', keys: ['service', 'status_code', 'region', 'pod_name'] },
            {
              label: '+ Customer ID',
              keys: ['service', 'status_code', 'region', 'pod_name', 'customer_id'],
            },
            {
              label: '+ Request UUID',
              keys: ['service', 'status_code', 'region', 'pod_name', 'customer_id', 'request_id'],
            },
          ].map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => setSelected(preset.keys)}
              className="rounded-lg border border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 py-1 text-[11px] font-semibold text-slate-700 dark:text-slate-300 hover:border-violet-400 transition cursor-pointer"
            >
              {preset.label}
            </button>
          ))}
        </div>
      }
    >
      {/* Label Checkbox Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 mb-5">
        {LABELS.map((item) => {
          const checked = selected.includes(item.key);
          const tierPill =
            item.tier === 'safe'
              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
              : item.tier === 'caution'
                ? 'bg-amber-500/15 text-amber-800 dark:text-amber-300'
                : 'bg-rose-500/15 text-rose-700 dark:text-rose-300';

          return (
            <button
              key={item.key}
              type="button"
              onClick={() => toggleLabel(item.key)}
              className={`text-left rounded-xl border p-3 transition cursor-pointer ${
                checked
                  ? item.tier === 'danger' || item.tier === 'catastrophic'
                    ? 'border-rose-500 bg-rose-50/70 dark:bg-rose-950/30 ring-1 ring-rose-500/30'
                    : 'border-violet-500 bg-violet-50/70 dark:bg-violet-950/30 ring-1 ring-violet-500/30'
                  : 'border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-950 hover:border-zinc-300 dark:hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-1">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border transition ${
                      checked
                        ? item.tier === 'danger' || item.tier === 'catastrophic'
                          ? 'border-rose-600 bg-rose-600 text-white'
                          : 'border-violet-600 bg-violet-600 text-white'
                        : 'border-zinc-300 dark:border-slate-600 bg-white dark:bg-slate-900'
                    }`}
                  >
                    {checked && <Check className="h-3 w-3" />}
                  </span>
                  <span className="font-mono text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
                    {item.key}
                  </span>
                </div>
                <span className={`font-mono text-[10.5px] font-bold px-1.5 py-0.5 rounded shrink-0 ${tierPill}`}>
                  ×{item.uniqueValues.toLocaleString()}
                </span>
              </div>
              <div className="font-mono text-[10.5px] text-slate-500 dark:text-slate-400 truncate mb-1.5">
                {item.examples}
              </div>
              <div className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                Best in:{' '}
                <span
                  className={
                    item.tier === 'safe'
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : item.tier === 'caution'
                        ? 'text-amber-700 dark:text-amber-400'
                        : 'text-rose-600 dark:text-rose-400'
                  }
                >
                  {item.belongsIn}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Live Formula & Readout Panel */}
      <div className="rounded-xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-4 space-y-4">
        {/* Multiplicative Formula Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-zinc-100 dark:border-slate-800">
          <div className="font-mono text-xs text-slate-600 dark:text-slate-300 overflow-x-auto">
            <span className="text-slate-400">http_requests_total</span>
            {' {'}
            {activeLabels.length === 0 ? (
              <span className="text-emerald-500">no labels → 1 series</span>
            ) : (
              activeLabels.map((l, idx) => (
                <span key={l.key}>
                  <span className="text-violet-600 dark:text-violet-400 font-bold">{l.key}</span>
                  <span className="text-slate-400">({l.uniqueValues.toLocaleString()})</span>
                  {idx < activeLabels.length - 1 ? ' × ' : ''}
                </span>
              ))
            )}
            {'} '}
            ={' '}
            <strong className="text-slate-900 dark:text-white">
              {formatSeriesCount(totalSeries)} series
            </strong>
          </div>
          <span
            className={`font-mono text-[10.5px] font-extrabold uppercase px-2.5 py-0.5 rounded-full border ${status.badgeClass}`}
          >
            {status.level}
          </span>
        </div>

        {/* Animated Logarithmic Danger Bar */}
        <div>
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="font-semibold text-slate-700 dark:text-slate-300">
              Cardinality Pressure (Logarithmic Scale: 10⁰ → 10¹⁰)
            </span>
            <span className="font-mono font-bold text-slate-900 dark:text-white">
              {totalSeries >= 1_000_000_000
                ? '240,000,000+ active (unbounded!)'
                : `${totalSeries.toLocaleString()} active series`}
            </span>
          </div>
          <div className="relative h-5 w-full rounded-full bg-zinc-100 dark:bg-slate-800 overflow-hidden p-0.5">
            <motion.div
              animate={{ width: `${logPct}%` }}
              transition={{ type: 'spring', stiffness: 140, damping: 20 }}
              className={`h-full rounded-full bg-gradient-to-r ${status.barClass}`}
            />
          </div>
          <div className="mt-1.5 flex items-center justify-between font-mono text-[10px] text-slate-400">
            <span>1</span>
            <span>100</span>
            <span>10K</span>
            <span className="text-amber-500">1M</span>
            <span className="text-rose-500 font-bold">100M+ OOM</span>
          </div>
        </div>

        {/* 3 Impact Metrics */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="rounded-xl border border-zinc-200/80 dark:border-slate-800 bg-zinc-50/70 dark:bg-slate-900/70 p-3">
            <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
              <Database className="h-3.5 w-3.5 text-violet-500" />
              Active Time Series
            </div>
            <div className="mt-1 font-mono text-xl font-extrabold text-slate-900 dark:text-white">
              {formatSeriesCount(totalSeries)}
            </div>
            <div className="text-[10.5px] text-slate-500 dark:text-slate-400">
              For a single metric name!
            </div>
          </div>

          <div className="rounded-xl border border-zinc-200/80 dark:border-slate-800 bg-zinc-50/70 dark:bg-slate-900/70 p-3">
            <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
              <ServerCrash className="h-3.5 w-3.5 text-rose-500" />
              Est. TSDB Head RAM
            </div>
            <div
              className={`mt-1 font-mono text-xl font-extrabold ${
                totalSeries > 5_000_000
                  ? 'text-rose-600 dark:text-rose-400'
                  : totalSeries > 50_000
                    ? 'text-amber-600 dark:text-amber-400'
                    : 'text-emerald-600 dark:text-emerald-400'
              }`}
            >
              {formatRamBytes(totalSeries)}
            </div>
            <div className="text-[10.5px] text-slate-500 dark:text-slate-400">
              ~3.5 KB RAM per active series
            </div>
          </div>

          <div className="rounded-xl border border-zinc-200/80 dark:border-slate-800 bg-zinc-50/70 dark:bg-slate-900/70 p-3">
            <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
              <DollarSign className="h-3.5 w-3.5 text-amber-500" />
              Est. Proprietary SaaS Bill
            </div>
            <div
              className={`mt-1 font-mono text-xl font-extrabold ${
                totalSeries > 50_000
                  ? 'text-rose-600 dark:text-rose-400'
                  : 'text-slate-900 dark:text-white'
              }`}
            >
              {formatMonthlyCost(totalSeries)}
            </div>
            <div className="text-[10.5px] text-slate-500 dark:text-slate-400">
              At ~$0.05/custom series/mo
            </div>
          </div>
        </div>

        {/* Verdict Banner */}
        <div className={`rounded-xl border p-3.5 flex items-start gap-3 ${status.boxClass}`}>
          {status.level === 'SAFE' ? (
            <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
          ) : status.level === 'OOM MELTDOWN' ? (
            <Flame className="h-5 w-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
          ) : (
            <AlertTriangle className="h-5 w-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          )}
          <div className="text-xs sm:text-sm">
            <div className="font-extrabold text-slate-900 dark:text-white">{status.title}</div>
            <p className="mt-0.5 text-slate-700 dark:text-slate-300 leading-relaxed">
              {status.detail}
            </p>
          </div>
        </div>
      </div>
    </InteractiveLab>
  );
}
