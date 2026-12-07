import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  BarChart3,
  Gauge as GaugeIcon,
  Layers,
  RotateCw,
  Terminal,
  TrendingUp,
  Zap,
} from 'lucide-react';
import { InteractiveLab } from '../../components/LearningBlocks';

const BUCKET_BOUNDS = [0.1, 0.25, 0.5, 1.0] as const;

const INITIAL_OBSERVATIONS_SEC = [
  0.038, 0.045, 0.052, 0.041, 0.068, 0.049, 0.044, 0.061, 0.047, 0.055, 0.042, 0.073,
  0.18, 0.21, 0.42, 0.39, 0.44, 0.85,
];

function computeHistogramQuantile(q: number, observations: number[]): number {
  const total = observations.length;
  if (total === 0) return 0;
  const rank = q * total;
  const cumCounts = BUCKET_BOUNDS.map(
    (b) => observations.filter((v) => v <= b).length,
  );
  let prevBound = 0;
  let prevCount = 0;
  for (let i = 0; i < BUCKET_BOUNDS.length; i++) {
    const bound = BUCKET_BOUNDS[i];
    const count = cumCounts[i];
    if (count >= rank) {
      const bucketCount = count - prevCount;
      if (bucketCount <= 0) return bound;
      return prevBound + ((rank - prevCount) / bucketCount) * (bound - prevBound);
    }
    prevBound = bound;
    prevCount = count;
  }
  return 1.0;
}

function computeExactQuantile(q: number, observations: number[]): number {
  if (observations.length === 0) return 0;
  const sorted = [...observations].sort((a, b) => a - b);
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.ceil(q * sorted.length) - 1));
  return sorted[idx];
}

export function Lab2MetricTypes() {
  const [okCount, setOkCount] = useState(17);
  const [errCount, setErrCount] = useState(1);
  const [counterHistory, setCounterHistory] = useState<number[]>([4, 7, 10, 13, 15, 18]);
  const [activeConnections, setActiveConnections] = useState(24);
  const [gaugeHistory, setGaugeHistory] = useState<number[]>([18, 22, 31, 19, 27, 24]);
  const [observations, setObservations] = useState<number[]>(INITIAL_OBSERVATIONS_SEC);
  const [cumulativeView, setCumulativeView] = useState(true);
  const [lastEvent, setLastEvent] = useState<{
    label: string;
    tone: 'fast' | 'slow' | 'error' | 'reset';
    id: number;
  } | null>(null);
  const [restartCount, setRestartCount] = useState(0);

  const totalRequests = okCount + errCount;

  const fireRequest = (durationSec: number, status: 200 | 500, label: string, tone: 'fast' | 'slow' | 'error') => {
    const nextTotal = totalRequests + 1;
    if (status === 200) {
      setOkCount((c) => c + 1);
    } else {
      setErrCount((c) => c + 1);
    }
    setCounterHistory((prev) => [...prev.slice(-11), nextTotal]);
    setObservations((prev) => [...prev, durationSec]);
    setLastEvent({ label, tone, id: Date.now() });
  };

  const handleRestartPod = () => {
    setOkCount(0);
    setErrCount(0);
    setCounterHistory((prev) => [...prev.slice(-11), 0]);
    setActiveConnections(0);
    setGaugeHistory((prev) => [...prev.slice(-11), 0]);
    setObservations([]);
    setRestartCount((r) => r + 1);
    setLastEvent({
      label: 'Pod restarted! Counter & Histogram buckets reset to 0.',
      tone: 'reset',
      id: Date.now(),
    });
  };

  const handleConnectionsChange = (val: number) => {
    setActiveConnections(val);
    setGaugeHistory((prev) => [...prev.slice(-11), val]);
  };

  const handleReset = () => {
    setOkCount(17);
    setErrCount(1);
    setCounterHistory([4, 7, 10, 13, 15, 18]);
    setActiveConnections(24);
    setGaugeHistory([18, 22, 31, 19, 27, 24]);
    setObservations(INITIAL_OBSERVATIONS_SEC);
    setCumulativeView(true);
    setLastEvent(null);
    setRestartCount(0);
  };

  // Compute Histogram stats
  const histogramData = useMemo(() => {
    const total = observations.length;
    const sum = observations.reduce((acc, v) => acc + v, 0);
    const bounds: { le: string; upper: number; cumCount: number; nonCumCount: number }[] = [];
    let prevCum = 0;
    for (const b of BUCKET_BOUNDS) {
      const cum = observations.filter((v) => v <= b).length;
      bounds.push({
        le: b.toFixed(2).replace(/0$/, ''),
        upper: b,
        cumCount: cum,
        nonCumCount: cum - prevCum,
      });
      prevCum = cum;
    }
    bounds.push({
      le: '+Inf',
      upper: Infinity,
      cumCount: total,
      nonCumCount: total - prevCum,
    });
    const histP95 = computeHistogramQuantile(0.95, observations);
    return { bounds, total, sum, histP95 };
  }, [observations]);

  // Compute Summary stats
  const summaryStats = useMemo(() => {
    return {
      p50: computeExactQuantile(0.5, observations),
      p95: computeExactQuantile(0.95, observations),
      p99: computeExactQuantile(0.99, observations),
    };
  }, [observations]);

  // Counter sparkline coordinates
  const counterSpark = useMemo(() => {
    const maxV = Math.max(20, ...counterHistory);
    return counterHistory
      .map((val, idx) => {
        const x = (idx / Math.max(1, counterHistory.length - 1)) * 180;
        const y = 38 - (val / maxV) * 32;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  }, [counterHistory]);

  // Gauge arc math (semi-circle)
  const gaugePct = Math.min(1, Math.max(0, activeConnections / 100));
  const gaugeArcLength = 157; // pi * r (r=50)
  const gaugeDashOffset = gaugeArcLength * (1 - gaugePct);

  const expositionText = useMemo(() => {
    const bucketLines = histogramData.bounds
      .map((b) => `http_request_duration_seconds_bucket{le="${b.le}"} ${b.cumCount}`)
      .join('\n');

    return `# TYPE http_requests_total counter
http_requests_total{status="200"} ${okCount}
http_requests_total{status="500"} ${errCount}

# TYPE in_flight_requests gauge
in_flight_requests ${activeConnections}

# TYPE http_request_duration_seconds histogram
${bucketLines}
http_request_duration_seconds_sum ${histogramData.sum.toFixed(3)}
http_request_duration_seconds_count ${histogramData.total}

# TYPE http_request_latency_summary summary
http_request_latency_summary{quantile="0.5"} ${summaryStats.p50.toFixed(3)}
http_request_latency_summary{quantile="0.95"} ${summaryStats.p95.toFixed(3)}
http_request_latency_summary{quantile="0.99"} ${summaryStats.p99.toFixed(3)}
http_request_latency_summary_sum ${histogramData.sum.toFixed(3)}
http_request_latency_summary_count ${histogramData.total}`;
  }, [okCount, errCount, activeConnections, histogramData, summaryStats]);

  const maxBarCount = Math.max(
    1,
    ...histogramData.bounds.map((b) => (cumulativeView ? b.cumCount : b.nonCumCount)),
  );

  return (
    <InteractiveLab
      title="Live 4-Metric-Types Request Playground"
      subtitle="Fire simulated HTTP requests, adjust active connections, or restart the pod to watch all 4 metric types & raw /metrics text update simultaneously."
      badge="Lab 02"
      onReset={handleReset}
    >
      {/* Controls Bar */}
      <div className="rounded-xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-3.5 mb-5 space-y-3.5">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => fireRequest(0.045, 200, 'Fast Request: 45ms · HTTP 200', 'fast')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 px-3 py-2 text-xs font-bold text-white shadow-xs transition cursor-pointer active:scale-95"
          >
            <Zap className="h-3.5 w-3.5" />
            Fast Request (45ms · 200)
          </button>
          <button
            type="button"
            onClick={() => fireRequest(0.42, 200, 'Slow Request: 420ms · HTTP 200', 'slow')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 hover:bg-amber-500 px-3 py-2 text-xs font-bold text-white shadow-xs transition cursor-pointer active:scale-95"
          >
            <Zap className="h-3.5 w-3.5" />
            Slow Request (420ms · 200)
          </button>
          <button
            type="button"
            onClick={() => fireRequest(0.85, 500, 'Failed Request: 850ms · HTTP 500', 'error')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 px-3 py-2 text-xs font-bold text-white shadow-xs transition cursor-pointer active:scale-95"
          >
            <AlertTriangle className="h-3.5 w-3.5" />
            Failed Request (850ms · 500)
          </button>
          <button
            type="button"
            onClick={handleRestartPod}
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-900/50 px-3 py-2 text-xs font-bold text-rose-700 dark:text-rose-300 transition cursor-pointer active:scale-95"
          >
            <RotateCw className="h-3.5 w-3.5" />
            Restart Pod (Counter Reset!)
          </button>
        </div>

        {/* Active Connections Slider (drives Gauge) */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 pt-2 border-t border-zinc-100 dark:border-slate-800">
          <div className="flex items-center gap-2 shrink-0">
            <GaugeIcon className="h-4 w-4 text-sky-500" />
            <label
              htmlFor="prom-active-conns"
              className="text-xs font-bold text-slate-800 dark:text-slate-200"
            >
              Active Connections (Gauge):
            </label>
            <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-sky-500/15 text-sky-700 dark:text-sky-300">
              {activeConnections}
            </span>
          </div>
          <input
            id="prom-active-conns"
            type="range"
            min={0}
            max={100}
            value={activeConnections}
            onChange={(e) => handleConnectionsChange(Number(e.target.value))}
            className="unpack-slider flex-1"
          />
          <span className="font-mono text-[10.5px] text-slate-500 dark:text-slate-400 shrink-0">
            0 → 100 in-flight
          </span>
        </div>

        {/* Event Banner */}
        <AnimatePresence mode="wait">
          {lastEvent && (
            <motion.div
              key={lastEvent.id}
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className={`rounded-lg px-3 py-1.5 font-mono text-[11px] font-semibold flex items-center justify-between ${
                lastEvent.tone === 'reset'
                  ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/30'
                  : lastEvent.tone === 'error'
                    ? 'bg-rose-500/10 text-rose-700 dark:text-rose-300'
                    : lastEvent.tone === 'slow'
                      ? 'bg-amber-500/12 text-amber-800 dark:text-amber-300'
                      : 'bg-emerald-500/12 text-emerald-800 dark:text-emerald-300'
              }`}
            >
              <span>{lastEvent.label}</span>
              {lastEvent.tone === 'reset' && (
                <span className="text-[10px] uppercase">Restarts: {restartCount}</span>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* 4 Live Visual Metric Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-5">
        {/* 1. COUNTER */}
        <div className="rounded-xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-4">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-orange-500/15 text-orange-600 dark:text-orange-400">
                <TrendingUp className="h-4 w-4" />
              </div>
              <div>
                <h4 className="text-xs font-extrabold text-slate-900 dark:text-white">
                  1. Counter
                </h4>
                <div className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
                  http_requests_total
                </div>
              </div>
            </div>
            <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded-full bg-orange-500/12 text-orange-700 dark:text-orange-300">
              Only increases / resets
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2.5 my-3">
            <div className="rounded-lg border border-zinc-200/80 dark:border-slate-800 bg-zinc-50 dark:bg-slate-950/70 p-2.5">
              <div className="font-mono text-[10px] text-emerald-600 dark:text-emerald-400">
                status=&quot;200&quot;
              </div>
              <motion.div
                key={okCount}
                initial={{ scale: 1.15 }}
                animate={{ scale: 1 }}
                className="font-mono text-2xl font-extrabold text-slate-900 dark:text-white mt-0.5"
              >
                {okCount}
              </motion.div>
            </div>
            <div className="rounded-lg border border-zinc-200/80 dark:border-slate-800 bg-zinc-50 dark:bg-slate-950/70 p-2.5">
              <div className="font-mono text-[10px] text-rose-600 dark:text-rose-400">
                status=&quot;500&quot;
              </div>
              <motion.div
                key={errCount}
                initial={{ scale: 1.15 }}
                animate={{ scale: 1 }}
                className="font-mono text-2xl font-extrabold text-slate-900 dark:text-white mt-0.5"
              >
                {errCount}
              </motion.div>
            </div>
          </div>

          <div className="rounded-lg bg-zinc-50 dark:bg-slate-950/70 border border-zinc-200/70 dark:border-slate-800 p-2">
            <div className="flex justify-between font-mono text-[10px] text-slate-500 dark:text-slate-400 mb-1">
              <span>Monotonic Odometer Curve</span>
              <span>total={totalRequests}</span>
            </div>
            <svg viewBox="0 0 180 42" className="w-full h-10 overflow-visible">
              <polyline
                fill="none"
                stroke="#ea580c"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={counterSpark}
              />
            </svg>
          </div>
        </div>

        {/* 2. GAUGE */}
        <div className="rounded-xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-4">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-sky-500/15 text-sky-600 dark:text-sky-400">
                <GaugeIcon className="h-4 w-4" />
              </div>
              <div>
                <h4 className="text-xs font-extrabold text-slate-900 dark:text-white">
                  2. Gauge
                </h4>
                <div className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
                  in_flight_requests
                </div>
              </div>
            </div>
            <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded-full bg-sky-500/12 text-sky-700 dark:text-sky-300">
              Goes up &amp; down
            </span>
          </div>

          <div className="flex items-center justify-around gap-4 my-2">
            <svg viewBox="0 0 120 72" className="w-32 h-20 overflow-visible">
              <path
                d="M 10 62 A 50 50 0 0 1 110 62"
                fill="none"
                strokeWidth="10"
                strokeLinecap="round"
                className="stroke-zinc-200 dark:stroke-slate-800"
              />
              <motion.path
                d="M 10 62 A 50 50 0 0 1 110 62"
                fill="none"
                strokeWidth="10"
                strokeLinecap="round"
                stroke={
                  activeConnections > 75
                    ? '#f43f5e'
                    : activeConnections > 45
                      ? '#f59e0b'
                      : '#0284c7'
                }
                strokeDasharray={gaugeArcLength}
                animate={{ strokeDashoffset: gaugeDashOffset }}
                transition={{ type: 'spring', stiffness: 160, damping: 20 }}
              />
              <text
                x="60"
                y="54"
                textAnchor="middle"
                className="fill-slate-900 dark:fill-white font-mono text-lg font-extrabold"
              >
                {activeConnections}
              </text>
              <text
                x="60"
                y="67"
                textAnchor="middle"
                className="fill-slate-500 dark:fill-slate-400 font-mono text-[8.5px]"
              >
                CONNS
              </text>
            </svg>

            <div className="flex-1 space-y-1.5">
              <div className="text-xs text-slate-600 dark:text-slate-400 leading-snug">
                Snapshots a current value like RAM, temperature, or active connections.
              </div>
              <div className="flex items-end gap-1 h-9 pt-1">
                {gaugeHistory.slice(-10).map((v, i) => (
                  <motion.div
                    key={`${i}-${v}`}
                    layout
                    animate={{ height: `${Math.max(10, v)}%` }}
                    className="flex-1 rounded-t bg-sky-500/70 dark:bg-sky-400/70"
                  />
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* 3. HISTOGRAM */}
        <div className="rounded-xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-4">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-violet-500/15 text-violet-600 dark:text-violet-400">
                <BarChart3 className="h-4 w-4" />
              </div>
              <div>
                <h4 className="text-xs font-extrabold text-slate-900 dark:text-white">
                  3. Histogram
                </h4>
                <div className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
                  _bucket · _sum · _count
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setCumulativeView((v) => !v)}
              className="font-mono text-[10px] font-bold px-2 py-0.5 rounded-lg border border-violet-300 dark:border-violet-800 bg-violet-50 dark:bg-violet-950/40 text-violet-700 dark:text-violet-300 cursor-pointer"
            >
              {cumulativeView ? 'Cumulative (Prom)' : 'Per-Bucket'}
            </button>
          </div>

          <div className="space-y-2 mb-3">
            {histogramData.bounds.map((bucket) => {
              const value = cumulativeView ? bucket.cumCount : bucket.nonCumCount;
              const pct = (value / maxBarCount) * 100;
              return (
                <div key={bucket.le} className="flex items-center gap-2 font-mono text-[11px]">
                  <span className="w-16 text-right text-slate-500 dark:text-slate-400 shrink-0">
                    le=&quot;{bucket.le}&quot;
                  </span>
                  <div className="flex-1 h-4 rounded-md bg-zinc-100 dark:bg-slate-800 overflow-hidden">
                    <motion.div
                      animate={{ width: `${pct}%` }}
                      transition={{ type: 'spring', stiffness: 200, damping: 24 }}
                      className="h-full rounded-md bg-gradient-to-r from-violet-500 to-fuchsia-500"
                    />
                  </div>
                  <span className="w-7 text-right font-bold text-slate-900 dark:text-white shrink-0">
                    {value}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-between rounded-lg bg-violet-500/10 border border-violet-500/20 px-3 py-2 font-mono text-[11px]">
            <span className="text-violet-900 dark:text-violet-200 font-semibold">
              Estimated p95 (histogram_quantile):
            </span>
            <span className="font-extrabold text-violet-700 dark:text-violet-300">
              {histogramData.total === 0 ? 'NaN' : `${Math.round(histogramData.histP95 * 1000)} ms`}
            </span>
          </div>
          <div className="mt-2 font-mono text-[10px] text-emerald-700 dark:text-emerald-400">
            ✓ Aggregatable across pods via sum by (le) (...)
          </div>
        </div>

        {/* 4. SUMMARY */}
        <div className="rounded-xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-500/15 text-amber-600 dark:text-amber-400">
                  <Layers className="h-4 w-4" />
                </div>
                <div>
                  <h4 className="text-xs font-extrabold text-slate-900 dark:text-white">
                    4. Summary
                  </h4>
                  <div className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
                    Client-side quantiles
                  </div>
                </div>
              </div>
              <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/12 text-amber-700 dark:text-amber-300">
                Single-pod only
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 mb-3">
              {[
                { label: 'p50', val: summaryStats.p50 },
                { label: 'p95', val: summaryStats.p95 },
                { label: 'p99', val: summaryStats.p99 },
              ].map((q) => (
                <div
                  key={q.label}
                  className="rounded-lg border border-zinc-200 dark:border-slate-800 bg-zinc-50 dark:bg-slate-950/70 p-2.5 text-center"
                >
                  <div className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
                    quantile=&quot;{q.label === 'p50' ? '0.5' : q.label === 'p95' ? '0.95' : '0.99'}&quot;
                  </div>
                  <div className="font-mono text-base font-extrabold text-slate-900 dark:text-white mt-0.5">
                    {observations.length === 0 ? 'NaN' : `${Math.round(q.val * 1000)}ms`}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-lg border border-amber-300/80 dark:border-amber-800/70 bg-amber-50/80 dark:bg-amber-950/30 p-2.5 text-[11.5px] leading-snug text-amber-950 dark:text-amber-200">
            <strong className="font-bold">Why Histograms win in clusters:</strong> Summary quantiles are pre-calculated on each pod. You mathematically <em>cannot</em> average Pod A&apos;s p95 with Pod B&apos;s p95 — use Histograms whenever you run &gt;1 replica!
          </div>
        </div>
      </div>

      {/* Live Synchronized /metrics Raw Exposition Text */}
      <div className="overflow-hidden rounded-xl border border-slate-800 bg-[#0d1117] text-slate-100">
        <div className="flex items-center justify-between gap-2 border-b border-slate-800 bg-slate-900/90 px-3.5 py-2">
          <div className="flex items-center gap-2 font-mono text-xs">
            <Terminal className="h-3.5 w-3.5 text-orange-400" />
            <span className="text-slate-200 font-semibold">
              Live Prometheus Exposition Text (/metrics)
            </span>
          </div>
          <span className="font-mono text-[10px] text-emerald-400">
            Synced live · {observations.length} observations
          </span>
        </div>
        <pre className="p-3.5 font-mono text-[11.5px] leading-5 overflow-x-auto text-slate-200">
          <code>{expositionText}</code>
        </pre>
      </div>
    </InteractiveLab>
  );
}
