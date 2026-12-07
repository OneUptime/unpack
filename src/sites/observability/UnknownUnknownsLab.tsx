import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  CheckCircle2,
  Filter,
  Layers,
  Search,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { InteractiveLab } from '../../components/LearningBlocks';

type Dimension = 'region' | 'client_os' | 'promo_code' | 'deploy_version';
type Mode = 'monitoring' | 'observability';

interface Bucket {
  region: 'us-east' | 'us-west' | 'eu-west' | 'ap-south';
  client_os: 'iOS' | 'Android' | 'Web';
  promo_code: 'NONE' | 'SPRING25' | 'WELCOME10' | 'VIP50';
  deploy_version: 'v4.12.1' | 'v4.12.0';
  requests: number;
  errors: number;
}

const DIMENSIONS: { key: Dimension; label: string; hint: string }[] = [
  { key: 'region', label: 'region', hint: 'Data center / geography' },
  { key: 'client_os', label: 'client_os', hint: 'Mobile / web client' },
  { key: 'promo_code', label: 'promo_code', hint: 'Applied coupon code' },
  { key: 'deploy_version', label: 'deploy_version', hint: 'Running release build' },
];

// Deterministic exact 10,000-request dataset where 100% of errors (180/10,000 = 1.80%)
// happen exclusively on region=eu-west + client_os=iOS + promo_code=SPRING25
function buildCheckoutDataset(): Bucket[] {
  const buckets: Bucket[] = [];

  const regionTotals: Record<Bucket['region'], number> = {
    'us-east': 4500,
    'us-west': 3000,
    'eu-west': 1500,
    'ap-south': 1000,
  };

  const osRatios: { os: Bucket['client_os']; ratio: number }[] = [
    { os: 'iOS', ratio: 0.4 },
    { os: 'Android', ratio: 0.35 },
    { os: 'Web', ratio: 0.25 },
  ];

  const promoSplitsEu: { code: Bucket['promo_code']; ratio: number }[] = [
    { code: 'SPRING25', ratio: 0.3 },
    { code: 'NONE', ratio: 0.5 },
    { code: 'WELCOME10', ratio: 0.1333333 },
    { code: 'VIP50', ratio: 0.0666667 },
  ];

  const promoSplitsOther: { code: Bucket['promo_code']; ratio: number }[] = [
    { code: 'NONE', ratio: 0.65 },
    { code: 'SPRING25', ratio: 0.15 },
    { code: 'WELCOME10', ratio: 0.14 },
    { code: 'VIP50', ratio: 0.06 },
  ];

  (Object.keys(regionTotals) as Bucket['region'][]).forEach((region) => {
    const regTotal = regionTotals[region];
    let regRemaining = regTotal;

    osRatios.forEach((osEntry, osIdx) => {
      const osTotal =
        osIdx === osRatios.length - 1
          ? regRemaining
          : Math.round(regTotal * osEntry.ratio);
      regRemaining -= osTotal;

      const splits = region === 'eu-west' ? promoSplitsEu : promoSplitsOther;
      let osRemaining = osTotal;

      splits.forEach((promoEntry, pIdx) => {
        const promoTotal =
          pIdx === splits.length - 1
            ? osRemaining
            : Math.round(osTotal * promoEntry.ratio);
        osRemaining -= promoTotal;

        const vNew = Math.round(promoTotal * 0.8);
        const vOld = promoTotal - vNew;

        const isFaultyCohort =
          region === 'eu-west' &&
          osEntry.os === 'iOS' &&
          promoEntry.code === 'SPRING25';

        buckets.push({
          region,
          client_os: osEntry.os,
          promo_code: promoEntry.code,
          deploy_version: 'v4.12.1',
          requests: vNew,
          errors: isFaultyCohort ? vNew : 0,
        });
        buckets.push({
          region,
          client_os: osEntry.os,
          promo_code: promoEntry.code,
          deploy_version: 'v4.12.0',
          requests: vOld,
          errors: isFaultyCohort ? vOld : 0,
        });
      });
    });
  });

  return buckets;
}

const DATASET = buildCheckoutDataset();

export function UnknownUnknownsLab() {
  const [mode, setMode] = useState<Mode>('monitoring');
  const [groupBy, setGroupBy] = useState<Dimension>('region');
  const [filters, setFilters] = useState<Partial<Record<Dimension, string>>>({});

  const filteredBuckets = useMemo(() => {
    return DATASET.filter((row) =>
      (Object.entries(filters) as [Dimension, string][]).every(
        ([dim, val]) => row[dim] === val,
      ),
    );
  }, [filters]);

  const summary = useMemo(() => {
    const totalReqs = filteredBuckets.reduce((acc, b) => acc + b.requests, 0);
    const totalErrs = filteredBuckets.reduce((acc, b) => acc + b.errors, 0);
    const errorRate = totalReqs > 0 ? (totalErrs / totalReqs) * 100 : 0;
    return { totalReqs, totalErrs, errorRate };
  }, [filteredBuckets]);

  const groupedBars = useMemo(() => {
    const map = new Map<string, { requests: number; errors: number }>();
    for (const row of filteredBuckets) {
      const key = row[groupBy];
      const existing = map.get(key) ?? { requests: 0, errors: 0 };
      existing.requests += row.requests;
      existing.errors += row.errors;
      map.set(key, existing);
    }

    return Array.from(map.entries())
      .map(([value, stats]) => ({
        value,
        requests: stats.requests,
        errors: stats.errors,
        errorRate: stats.requests > 0 ? (stats.errors / stats.requests) * 100 : 0,
      }))
      .sort((a, b) => b.errorRate - a.errorRate || b.requests - a.requests);
  }, [filteredBuckets, groupBy]);

  const isSolved =
    filters.region === 'eu-west' &&
    filters.client_os === 'iOS' &&
    filters.promo_code === 'SPRING25';

  const handleReset = () => {
    setFilters({});
    setGroupBy('region');
  };

  const handleAddFilter = (dim: Dimension, value: string) => {
    const nextFilters = { ...filters, [dim]: value };
    setFilters(nextFilters);

    // Automatically advance groupBy to the next un-filtered dimension
    const order: Dimension[] = ['region', 'client_os', 'promo_code', 'deploy_version'];
    const nextUnfiltered = order.find((d) => !nextFilters[d]);
    if (nextUnfiltered) {
      setGroupBy(nextUnfiltered);
    }
  };

  const handleRemoveFilter = (dim: Dimension) => {
    const next = { ...filters };
    delete next[dim];
    setFilters(next);
    setGroupBy(dim);
  };

  const handleGuidedStep = () => {
    setMode('observability');
    if (filters.region !== 'eu-west') {
      setFilters({ region: 'eu-west' });
      setGroupBy('client_os');
      return;
    }
    if (filters.client_os !== 'iOS') {
      setFilters({ region: 'eu-west', client_os: 'iOS' });
      setGroupBy('promo_code');
      return;
    }
    if (filters.promo_code !== 'SPRING25') {
      setFilters({
        region: 'eu-west',
        client_os: 'iOS',
        promo_code: 'SPRING25',
      });
      setGroupBy('deploy_version');
    }
  };

  const filterEntries = Object.entries(filters) as [Dimension, string][];
  const whereSql =
    filterEntries.length > 0
      ? `WHERE ${filterEntries.map(([k, v]) => `${k} = '${v}'`).join(' AND ')}`
      : 'WHERE service = \'checkout-api\'';

  return (
    <InteractiveLab
      title="Unknown-Unknowns Live Bug Detective"
      subtitle="Checkout overall error rate is only 1.8% (below a 5% alert!). Slice & dice raw telemetry to expose the 100% failing cohort."
      badge="Lab 01 · Interactive Detective"
      onReset={handleReset}
      controls={
        <div className="inline-flex rounded-lg border border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-0.5">
          <button
            type="button"
            onClick={() => setMode('monitoring')}
            className={`rounded-md px-2.5 py-1 text-xs font-semibold transition cursor-pointer ${
              mode === 'monitoring'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Traditional Monitoring
          </button>
          <button
            type="button"
            onClick={() => setMode('observability')}
            className={`rounded-md px-2.5 py-1 text-xs font-semibold transition cursor-pointer ${
              mode === 'observability'
                ? 'bg-violet-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Observability Slice &amp; Dice
          </button>
        </div>
      }
    >
      <AnimatePresence mode="wait">
        {mode === 'monitoring' ? (
          <motion.div
            key="monitoring"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22 }}
            className="space-y-4"
          >
            {/* Deceptively Green Banner */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-300/90 dark:border-emerald-800/70 bg-emerald-50/90 dark:bg-emerald-950/35 px-4 py-3">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="h-5 w-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <div>
                  <div className="text-sm font-extrabold text-emerald-900 dark:text-emerald-200">
                    ALL SYSTEMS OK — 0 Alerts Firing
                  </div>
                  <div className="text-xs text-emerald-800/80 dark:text-emerald-300/80">
                    Static dashboard checks pre-aggregated global averages every 60s.
                  </div>
                </div>
              </div>
              <span className="font-mono text-xs font-bold px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-800 dark:text-emerald-300">
                HTTP 5xx: 1.8% &lt; 5.0%
              </span>
            </div>

            {/* 3 Static Pre-Aggregated Monitoring Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              {/* Error Rate Gauge */}
              <div className="rounded-xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-4">
                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-1">
                  <span>Global Error Rate</span>
                  <span className="font-mono text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                    PASS
                  </span>
                </div>
                <div className="font-display text-2xl font-extrabold text-slate-900 dark:text-white">
                  1.80%
                </div>
                <div className="mt-3 relative h-3 w-full rounded-full bg-zinc-100 dark:bg-slate-800 overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: '18%' }}
                    transition={{ duration: 0.6 }}
                    className="h-full rounded-full bg-emerald-500"
                  />
                  {/* Static 5% threshold line (at 50% of 10% scale) */}
                  <div
                    className="absolute top-0 bottom-0 w-0.5 bg-rose-500"
                    style={{ left: '50%' }}
                    title="Alert threshold: 5.0%"
                  />
                </div>
                <div className="mt-1.5 flex items-center justify-between font-mono text-[10px] text-slate-400">
                  <span>0%</span>
                  <span className="text-rose-500 font-semibold">Alert @ 5.0%</span>
                  <span>10%</span>
                </div>
              </div>

              {/* Median Latency */}
              <div className="rounded-xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-4">
                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-1">
                  <span>Avg Checkout Latency</span>
                  <span className="font-mono text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                    PASS
                  </span>
                </div>
                <div className="font-display text-2xl font-extrabold text-slate-900 dark:text-white">
                  64 ms
                </div>
                <div className="mt-3 h-3 w-full rounded-full bg-zinc-100 dark:bg-slate-800 overflow-hidden">
                  <div className="h-full w-[13%] rounded-full bg-emerald-500" />
                </div>
                <div className="mt-1.5 font-mono text-[10px] text-slate-400">
                  Threshold: 500 ms · 10,000 req/min
                </div>
              </div>

              {/* Server CPU */}
              <div className="rounded-xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-4">
                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-1">
                  <span>Cluster CPU Usage</span>
                  <span className="font-mono text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                    PASS
                  </span>
                </div>
                <div className="font-display text-2xl font-extrabold text-slate-900 dark:text-white">
                  38%
                </div>
                <div className="mt-3 h-3 w-full rounded-full bg-zinc-100 dark:bg-slate-800 overflow-hidden">
                  <div className="h-full w-[38%] rounded-full bg-emerald-500" />
                </div>
                <div className="mt-1.5 font-mono text-[10px] text-slate-400">
                  Threshold: 80% · 12 healthy pods
                </div>
              </div>
            </div>

            {/* Angry Customer Support Ticket contrasting the green dashboard */}
            <div className="rounded-xl border border-amber-300/90 dark:border-amber-700/70 bg-amber-50/80 dark:bg-amber-950/30 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <AlertCircle className="h-5 w-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                <div className="text-xs sm:text-sm text-amber-950 dark:text-amber-200">
                  <span className="font-bold block">
                    Meanwhile, in #customer-support…
                  </span>
                  &ldquo;Checkout is completely broken for European shoppers using our Spring promo!
                  Orders are failing nonstop, yet every monitoring dashboard says{' '}
                  <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400">
                    ALL OK
                  </span>
                  !&rdquo;
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMode('observability')}
                className="shrink-0 inline-flex items-center justify-center gap-1.5 rounded-xl bg-violet-600 hover:bg-violet-700 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition cursor-pointer"
              >
                <Search className="h-3.5 w-3.5" />
                Switch to Slice &amp; Dice →
              </button>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="observability"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22 }}
            className="space-y-4"
          >
            {/* Live Telemetry Query Bar */}
            <div className="rounded-xl border border-slate-800 bg-[#0d1117] px-3.5 py-2.5 font-mono text-xs text-slate-300 flex flex-wrap items-center justify-between gap-2">
              <div className="overflow-x-auto">
                <span className="text-violet-400 font-bold">SELECT</span>{' '}
                <span className="text-sky-300">error_rate</span>{' '}
                <span className="text-violet-400 font-bold">FROM</span> checkout_events{' '}
                <span className="text-emerald-400">{whereSql}</span>{' '}
                <span className="text-violet-400 font-bold">GROUP BY</span>{' '}
                <span className="text-amber-300 font-bold">{groupBy}</span>
              </div>
              {!isSolved && (
                <button
                  type="button"
                  onClick={handleGuidedStep}
                  className="inline-flex items-center gap-1 rounded-lg bg-violet-600/25 border border-violet-500/40 px-2.5 py-1 text-[11px] font-sans font-semibold text-violet-200 hover:bg-violet-600/40 transition cursor-pointer shrink-0"
                >
                  <Sparkles className="h-3 w-3" />
                  Next Detective Step
                </button>
              )}
            </div>

            {/* Top Metrics Strip for Current Slice */}
            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-3.5 py-2.5">
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  Filtered Requests
                </div>
                <div className="font-mono text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white">
                  {summary.totalReqs.toLocaleString()}
                </div>
              </div>
              <div className="rounded-xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-3.5 py-2.5">
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  Failed Requests
                </div>
                <div className="font-mono text-lg sm:text-xl font-extrabold text-rose-600 dark:text-rose-400">
                  {summary.totalErrs.toLocaleString()}
                </div>
              </div>
              <div
                className={`rounded-xl border px-3.5 py-2.5 transition ${
                  summary.errorRate >= 99
                    ? 'border-rose-500 bg-rose-50 dark:bg-rose-950/40'
                    : summary.errorRate >= 10
                      ? 'border-amber-400/80 bg-amber-50/70 dark:bg-amber-950/30'
                      : 'border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-950'
                }`}
              >
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  Slice Error Rate
                </div>
                <div
                  className={`font-mono text-lg sm:text-xl font-extrabold ${
                    summary.errorRate >= 99
                      ? 'text-rose-600 dark:text-rose-400'
                      : summary.errorRate >= 10
                        ? 'text-amber-600 dark:text-amber-400'
                        : 'text-slate-900 dark:text-white'
                  }`}
                >
                  {summary.errorRate.toFixed(1)}%
                </div>
              </div>
            </div>

            {/* Active Filters + Group-By Controls */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-600 dark:text-slate-300">
                  <Layers className="h-3.5 w-3.5 text-violet-600 dark:text-violet-400" />
                  Group By:
                </span>
                {DIMENSIONS.map((d) => {
                  const active = groupBy === d.key;
                  const alreadyFiltered = Boolean(filters[d.key]);
                  return (
                    <button
                      key={d.key}
                      type="button"
                      onClick={() => setGroupBy(d.key)}
                      className={`rounded-lg border px-2.5 py-1 font-mono text-xs font-semibold transition cursor-pointer ${
                        active
                          ? 'border-violet-600 bg-violet-600 text-white shadow-xs'
                          : alreadyFiltered
                            ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50/60 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300'
                            : 'border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:border-violet-400'
                      }`}
                    >
                      {d.label}
                    </button>
                  );
                })}
              </div>

              {filterEntries.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500">
                    <Filter className="h-3 w-3" />
                    Active Filters:
                  </span>
                  {filterEntries.map(([dim, val]) => (
                    <button
                      key={dim}
                      type="button"
                      onClick={() => handleRemoveFilter(dim)}
                      className="inline-flex items-center gap-1 rounded-full bg-violet-600/15 border border-violet-500/30 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-violet-800 dark:text-violet-300 hover:bg-violet-600/25 transition cursor-pointer"
                    >
                      {dim}={val}
                      <X className="h-3 w-3" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Dynamic Bar Chart */}
            <div className="rounded-xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-4 space-y-3">
              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>
                  Error rate grouped by{' '}
                  <strong className="font-mono text-slate-900 dark:text-white">
                    {groupBy}
                  </strong>
                </span>
                <span className="text-[11px] text-violet-600 dark:text-violet-400 font-medium">
                  Click any bar to filter &amp; drill down ↓
                </span>
              </div>

              <div className="space-y-2.5">
                {groupedBars.map((bar) => {
                  const isFiltered = filters[groupBy] === bar.value;
                  const barTone =
                    bar.errorRate >= 99
                      ? 'from-rose-600 to-rose-500'
                      : bar.errorRate >= 20
                        ? 'from-orange-500 to-rose-500'
                        : bar.errorRate > 0
                          ? 'from-amber-500 to-orange-500'
                          : 'from-emerald-500 to-teal-500';

                  return (
                    <button
                      key={bar.value}
                      type="button"
                      onClick={() => handleAddFilter(groupBy, bar.value)}
                      className={`group w-full text-left rounded-xl border p-2.5 transition cursor-pointer ${
                        isFiltered
                          ? 'border-violet-500 bg-violet-50/70 dark:bg-violet-950/30'
                          : 'border-zinc-100 dark:border-slate-800/80 hover:border-violet-400/70 hover:bg-zinc-50 dark:hover:bg-slate-900/70'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-mono text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                            {bar.value}
                          </span>
                          <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                            ({bar.errors.toLocaleString()} / {bar.requests.toLocaleString()} reqs)
                          </span>
                        </div>
                        <span
                          className={`font-mono text-xs font-extrabold ${
                            bar.errorRate >= 99
                              ? 'text-rose-600 dark:text-rose-400'
                              : bar.errorRate > 0
                                ? 'text-amber-600 dark:text-amber-400'
                                : 'text-emerald-600 dark:text-emerald-400'
                          }`}
                        >
                          {bar.errorRate.toFixed(1)}% err
                        </span>
                      </div>
                      <div className="h-3 w-full rounded-full bg-zinc-100 dark:bg-slate-800 overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{
                            width: `${Math.max(bar.errorRate, bar.errorRate > 0 ? 4 : 1.5)}%`,
                          }}
                          transition={{ type: 'spring', stiffness: 180, damping: 24 }}
                          className={`h-full rounded-full bg-gradient-to-r ${barTone}`}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>

              {groupBy === 'deploy_version' && !isSolved && (
                <p className="text-xs text-slate-500 dark:text-slate-400 pt-1">
                  Notice how <strong>both</strong> <code className="font-mono">v4.12.1</code> and{' '}
                  <code className="font-mono">v4.12.0</code> fail at the exact same rate! That rules
                  out a bad deploy — try slicing by <code className="font-mono">region</code>,{' '}
                  <code className="font-mono">client_os</code>, and{' '}
                  <code className="font-mono">promo_code</code>.
                </p>
              )}
            </div>

            {/* Solved Celebration Banner */}
            <AnimatePresence>
              {isSolved && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.97, y: 8 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.97 }}
                  className="rounded-xl border border-emerald-400/80 dark:border-emerald-700 bg-gradient-to-r from-emerald-50 via-teal-50/80 to-violet-50/70 dark:from-emerald-950/50 dark:via-teal-950/35 dark:to-violet-950/40 p-4 shadow-sm"
                >
                  <div className="flex items-start gap-3">
                    <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <div className="text-sm font-extrabold text-slate-900 dark:text-white">
                        Case Solved! Unknown-Unknown Isolated (180 / 180 = 100.0% Error Rate)
                      </div>
                      <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                        Every single failure occurs exclusively on{' '}
                        <code className="font-mono font-bold text-rose-600 dark:text-rose-400">
                          region=eu-west
                        </code>{' '}
                        +{' '}
                        <code className="font-mono font-bold text-rose-600 dark:text-rose-400">
                          client_os=iOS
                        </code>{' '}
                        +{' '}
                        <code className="font-mono font-bold text-rose-600 dark:text-rose-400">
                          promo_code=SPRING25
                        </code>
                        . Root cause: iOS Apple Pay sends European EUR discounts with a comma decimal
                        (<code className="font-mono">&quot;25,00&quot;</code>), crashing the promo
                        parser — a 3-way combination nobody ever wrote a pre-built monitor for!
                      </p>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>
    </InteractiveLab>
  );
}
