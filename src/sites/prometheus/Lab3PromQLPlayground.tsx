import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Code2,
  Layers,
  Play,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import { InteractiveLab } from '../../components/LearningBlocks';

type QueryId = 'raw-vs-rate' | 'error-ratio' | 'p95-latency' | 'sum-by' | 'counter-reset';
type RangeWindow = '1m' | '5m' | '15m';
type GroupByMode = 'region' | 'instance' | 'none';

interface SeriesLine {
  id: string;
  label: string;
  color: string;
  dashed?: boolean;
  values: number[];
  unit: string;
  secondaryAxis?: boolean;
}

interface EvalStep {
  step: string;
  operator: string;
  inputType: string;
  detail: string;
}

const TIMESTAMPS = Array.from({ length: 25 }, (_, i) => {
  const min = String(i).padStart(2, '0');
  return `10:${min}`;
});

// Underlying per-minute request increments (simulate realistic traffic + spike at 10:16 + pod restart at 10:12)
const US_POD1_RATE = [
  42, 44, 41, 46, 48, 45, 50, 47, 52, 49, 55, 51,
  54, 58, 62, 78, 118, 126, 94, 72, 61, 56, 53, 50, 48,
];
const US_POD2_RATE = [
  39, 41, 43, 40, 44, 46, 45, 48, 49, 47, 50, 52,
  49, 55, 60, 74, 110, 119, 88, 68, 59, 54, 50, 49, 46,
];
const EU_POD1_RATE = [
  28, 30, 27, 29, 31, 33, 30, 32, 34, 31, 33, 35,
  34, 36, 39, 42, 48, 46, 41, 37, 35, 33, 32, 30, 31,
];
const AP_POD1_RATE = [
  16, 18, 17, 19, 18, 21, 20, 19, 22, 23, 21, 20,
  22, 24, 25, 29, 34, 32, 27, 24, 23, 21, 20, 19, 18,
];

// Error rates per minute (5xx burst in us-east around 10:15 - 10:18)
const US_ERR_PCT = [
  0.4, 0.5, 0.3, 0.4, 0.6, 0.5, 0.4, 0.7, 0.5, 0.4, 0.6, 0.5,
  0.8, 1.1, 2.4, 6.8, 11.4, 9.6, 4.9, 2.1, 1.0, 0.7, 0.5, 0.4, 0.5,
];
const EU_ERR_PCT = [
  0.3, 0.2, 0.4, 0.3, 0.2, 0.3, 0.4, 0.3, 0.2, 0.3, 0.4, 0.3,
  0.3, 0.5, 0.6, 0.9, 1.4, 1.2, 0.7, 0.4, 0.3, 0.3, 0.2, 0.3, 0.2,
];

// Latency p95 in ms per minute
const US_P95_MS = [
  68, 72, 65, 74, 70, 78, 71, 69, 76, 73, 82, 79,
  96, 118, 165, 290, 480, 440, 260, 142, 98, 84, 77, 74, 70,
];
const EU_P95_MS = [
  58, 61, 56, 60, 62, 59, 64, 61, 63, 60, 65, 62,
  68, 72, 79, 95, 116, 108, 86, 74, 66, 62, 60, 59, 57,
];

function rollingAverage(arr: number[], windowPoints: number): number[] {
  return arr.map((_, idx) => {
    const start = Math.max(0, idx - windowPoints + 1);
    const slice = arr.slice(start, idx + 1);
    const avg = slice.reduce((a, b) => a + b, 0) / slice.length;
    return Number(avg.toFixed(1));
  });
}

function buildRawCounterWithReset(rates: number[], resetIdx: number): number[] {
  let acc = 1200;
  return rates.map((r, i) => {
    if (i === resetIdx) {
      acc = 30; // Pod restarted! Counter drops to ~0
    } else {
      acc += r * 12;
    }
    return acc;
  });
}

const QUERY_TABS: { id: QueryId; label: string; short: string }[] = [
  { id: 'raw-vs-rate', label: 'Raw Counter vs rate()', short: 'Raw vs rate()' },
  { id: 'error-ratio', label: 'Error Ratio %', short: 'Error Ratio %' },
  { id: 'p95-latency', label: 'p95 Latency (histogram_quantile)', short: 'p95 Latency' },
  { id: 'sum-by', label: 'sum by (region)', short: 'sum by (...)' },
  { id: 'counter-reset', label: 'Detect Counter Reset', short: 'resets() & irate()' },
];

const WINDOW_POINTS: Record<RangeWindow, number> = {
  '1m': 1,
  '5m': 4,
  '15m': 9,
};

export function Lab3PromQLPlayground() {
  const [queryId, setQueryId] = useState<QueryId>('raw-vs-rate');
  const [rangeWindow, setRangeWindow] = useState<RangeWindow>('5m');
  const [groupBy, setGroupBy] = useState<GroupByMode>('region');
  const [hoverIdx, setHoverIdx] = useState<number | null>(16);

  const wPts = WINDOW_POINTS[rangeWindow];

  const evaluation = useMemo<{
    promql: string;
    series: SeriesLine[];
    unit: string;
    annotation: { idx: number; label: string; color: string };
    steps: EvalStep[];
    supportsGroupBy: boolean;
  }>(() => {
    if (queryId === 'raw-vs-rate') {
      const rawCounter = buildRawCounterWithReset(US_POD1_RATE, 12);
      const rateSmooth = rollingAverage(US_POD1_RATE, wPts);
      // Scale raw counter onto comparable visual percentage or plot normalized with dual legend
      return {
        promql: `# Compare raw counter against reset-safe rate()\nrate(http_requests_total{instance="us-pod-1"}[${rangeWindow}])`,
        series: [
          {
            id: 'rate',
            label: `rate()[${rangeWindow}] (req/s)`,
            color: '#ea580c',
            values: rateSmooth,
            unit: 'req/s',
          },
          {
            id: 'raw',
            label: 'Raw Counter (÷100, drops at restart!)',
            color: '#64748b',
            dashed: true,
            values: rawCounter.map((v) => Number((v / 100).toFixed(1))),
            unit: '×100 total',
          },
        ],
        unit: 'req/s (or ×100 raw)',
        annotation: { idx: 12, label: 'Pod Restart (Counter → 0)', color: '#f43f5e' },
        supportsGroupBy: false,
        steps: [
          {
            step: '01',
            operator: 'http_requests_total{instance="us-pod-1"}',
            inputType: 'Instant Vector',
            detail: 'Selects the raw monotonically increasing odometer series. Notice the cliff drop to 0 at 10:12 when the pod restarts.',
          },
          {
            step: '02',
            operator: `[${rangeWindow}] Range Selector`,
            inputType: 'Range Vector (Matrix)',
            detail: `Gathers all raw samples scraped within the trailing ${rangeWindow} lookback window for each point on the chart.`,
          },
          {
            step: '03',
            operator: 'rate(...)',
            inputType: 'Instant Vector (req/s)',
            detail:
              'Detects the counter drop at 10:12 (new sample < previous sample), adds back the pre-reset value automatically, and outputs smooth per-second throughput!',
          },
        ],
      };
    }

    if (queryId === 'error-ratio') {
      const usErr = rollingAverage(US_ERR_PCT, wPts);
      const euErr = rollingAverage(EU_ERR_PCT, wPts);
      const globalErr = usErr.map((v, i) => Number(((v * 0.65 + euErr[i] * 0.35)).toFixed(2)));
      const byClause = groupBy === 'none' ? '' : ` by (${groupBy})`;

      const series: SeriesLine[] =
        groupBy === 'region'
          ? [
              { id: 'us', label: 'region="us-east"', color: '#f43f5e', values: usErr, unit: '%' },
              { id: 'eu', label: 'region="eu-west"', color: '#3b82f6', values: euErr, unit: '%' },
            ]
          : groupBy === 'instance'
            ? [
                { id: 'us1', label: 'us-pod-1', color: '#f43f5e', values: usErr, unit: '%' },
                {
                  id: 'us2',
                  label: 'us-pod-2',
                  color: '#fb923c',
                  values: usErr.map((v) => Number((v * 0.86).toFixed(2))),
                  unit: '%',
                },
                { id: 'eu1', label: 'eu-pod-1', color: '#3b82f6', values: euErr, unit: '%' },
              ]
            : [{ id: 'all', label: 'Global Fleet Error %', color: '#f43f5e', values: globalErr, unit: '%' }];

      return {
        promql: `sum${byClause}(rate(http_requests_total{status=~"5.."}[${rangeWindow}]))\n  / sum${byClause}(rate(http_requests_total[${rangeWindow}])) * 100`,
        series,
        unit: '%',
        annotation: { idx: 16, label: 'us-east DB Pool Exhausted', color: '#f43f5e' },
        supportsGroupBy: true,
        steps: [
          {
            step: '01',
            operator: '{status=~"5.."} Regex Matcher',
            inputType: 'Filtered Range Vector',
            detail: 'Matches all 500, 502, 503, and 504 server error counters in the numerator while keeping all requests in the denominator.',
          },
          {
            step: '02',
            operator: `rate(...[${rangeWindow}])`,
            inputType: 'Per-second rates',
            detail: `Converts both counters into requests/second over a ${rangeWindow} window (${rangeWindow === '1m' ? 'sharp & fast' : rangeWindow === '15m' ? 'heavily smoothed' : 'balanced for alerts'}).`,
          },
          {
            step: '03',
            operator: `sum${byClause} / sum${byClause} * 100`,
            inputType: 'Vector Matching',
            detail:
              groupBy === 'none'
                ? 'Collapses all pods into one global fleet error ratio — notice how eu-west hides the severity of the us-east outage!'
                : `Aligns numerator and denominator labels by (${groupBy}), immediately isolating us-east as the broken region!`,
          },
        ],
      };
    }

    if (queryId === 'p95-latency') {
      const usP95 = rollingAverage(US_P95_MS, wPts);
      const euP95 = rollingAverage(EU_P95_MS, wPts);
      const allP95 = usP95.map((v, i) => Math.round(v * 0.72 + euP95[i] * 0.28));
      const leGroup = groupBy === 'none' ? 'by (le)' : `by (le, ${groupBy})`;

      const series: SeriesLine[] =
        groupBy === 'none'
          ? [{ id: 'global', label: 'Fleet p95 Latency', color: '#8b5cf6', values: allP95, unit: 'ms' }]
          : groupBy === 'region'
            ? [
                { id: 'us', label: 'p95 · us-east', color: '#8b5cf6', values: usP95, unit: 'ms' },
                { id: 'eu', label: 'p95 · eu-west', color: '#10b981', values: euP95, unit: 'ms' },
              ]
            : [
                { id: 'us1', label: 'p95 · us-pod-1', color: '#8b5cf6', values: usP95, unit: 'ms' },
                {
                  id: 'us2',
                  label: 'p95 · us-pod-2',
                  color: '#f59e0b',
                  values: usP95.map((v) => Math.round(v * 0.88)),
                  unit: 'ms',
                },
                { id: 'eu1', label: 'p95 · eu-pod-1', color: '#10b981', values: euP95, unit: 'ms' },
              ];

      return {
        promql: `histogram_quantile(\n  0.95,\n  sum ${leGroup} (rate(http_request_duration_seconds_bucket[${rangeWindow}]))\n) * 1000`,
        series,
        unit: 'ms',
        annotation: { idx: 16, label: 'Tail Latency Spike (480ms)', color: '#8b5cf6' },
        supportsGroupBy: true,
        steps: [
          {
            step: '01',
            operator: `rate(..._bucket[${rangeWindow}])`,
            inputType: 'Per-bucket rates',
            detail: 'Turns cumulative histogram buckets into how many observations entered each latency bucket per second.',
          },
          {
            step: '02',
            operator: `sum ${leGroup}`,
            inputType: 'Aggregated Histogram',
            detail:
              'CRITICAL: You must ALWAYS preserve the "le" label inside sum by (le, ...)! Merging bucket counts across pods is mathematically exact.',
          },
          {
            step: '03',
            operator: 'histogram_quantile(0.95, ...)',
            inputType: 'Interpolated p95',
            detail:
              'Finds the bucket containing the 95th percentile observation and linearly interpolates between its lower and upper bounds.',
          },
        ],
      };
    }

    if (queryId === 'sum-by') {
      const us1 = rollingAverage(US_POD1_RATE, wPts);
      const us2 = rollingAverage(US_POD2_RATE, wPts);
      const eu1 = rollingAverage(EU_POD1_RATE, wPts);
      const ap1 = rollingAverage(AP_POD1_RATE, wPts);
      const usSum = us1.map((v, i) => Number((v + us2[i]).toFixed(1)));
      const total = usSum.map((v, i) => Number((v + eu1[i] + ap1[i]).toFixed(1)));

      const byExpr = groupBy === 'none' ? '' : ` by (${groupBy})`;
      const series: SeriesLine[] =
        groupBy === 'region'
          ? [
              { id: 'us', label: 'region="us-east" (2 pods)', color: '#ea580c', values: usSum, unit: 'req/s' },
              { id: 'eu', label: 'region="eu-west" (1 pod)', color: '#0284c7', values: eu1, unit: 'req/s' },
              { id: 'ap', label: 'region="ap-south" (1 pod)', color: '#10b981', values: ap1, unit: 'req/s' },
            ]
          : groupBy === 'instance'
            ? [
                { id: 'us1', label: 'us-pod-1', color: '#ea580c', values: us1, unit: 'req/s' },
                { id: 'us2', label: 'us-pod-2', color: '#f59e0b', values: us2, unit: 'req/s' },
                { id: 'eu1', label: 'eu-pod-1', color: '#0284c7', values: eu1, unit: 'req/s' },
                { id: 'ap1', label: 'ap-pod-1', color: '#10b981', values: ap1, unit: 'req/s' },
              ]
            : [{ id: 'total', label: 'Total Cluster RPS', color: '#ea580c', values: total, unit: 'req/s' }];

      return {
        promql: `sum${byExpr} (rate(http_requests_total[${rangeWindow}]))`,
        series,
        unit: 'req/s',
        annotation: { idx: 17, label: 'US Traffic Surge', color: '#ea580c' },
        supportsGroupBy: true,
        steps: [
          {
            step: '01',
            operator: `rate(http_requests_total[${rangeWindow}])`,
            inputType: '4 Pod Time Series',
            detail: 'Computes per-second request rate individually for each pod (us-pod-1, us-pod-2, eu-pod-1, ap-pod-1).',
          },
          {
            step: '02',
            operator: groupBy === 'none' ? 'sum(...)' : `sum by (${groupBy}) (...)`,
            inputType:
              groupBy === 'region'
                ? '3 Regional Series'
                : groupBy === 'instance'
                  ? '4 Instance Series'
                  : '1 Scalar-like Series',
            detail:
              groupBy === 'region'
                ? 'Drops pod-level labels and sums us-pod-1 + us-pod-2 into a single us-east regional line.'
                : groupBy === 'instance'
                  ? 'Preserves each individual pod so you can inspect load-balancer skew.'
                  : 'Aggregates all labels away into one global cluster throughput curve.',
          },
        ],
      };
    }

    // counter-reset: resets() + irate() vs rate()
    const rateSeries = rollingAverage(US_POD1_RATE, wPts);
    const irateSeries = US_POD1_RATE.map((v, i) => {
      // Simulate sharper instant 2-sample rate jitter
      const jitter = i % 2 === 0 ? 7 : -6;
      return Number(Math.max(10, v + jitter).toFixed(1));
    });
    const resetPulse = TIMESTAMPS.map((_, i) => (i >= 12 && i < 12 + wPts ? 90 : 0));

    return {
      promql: `# Compare irate() vs rate() & detect pod restart with resets()\nresets(http_requests_total{instance="us-pod-1"}[${rangeWindow}])`,
      series: [
        { id: 'irate', label: `irate()[${rangeWindow}] (last 2 pts, spiky)`, color: '#f59e0b', values: irateSeries, unit: 'req/s' },
        { id: 'rate', label: `rate()[${rangeWindow}] (smoothed avg)`, color: '#ea580c', values: rateSeries, unit: 'req/s' },
        { id: 'resets', label: 'resets() > 0 window (1 reset)', color: '#f43f5e', dashed: true, values: resetPulse, unit: 'flag' },
      ],
      unit: 'req/s',
      annotation: { idx: 12, label: 'resets() == 1 detected!', color: '#f43f5e' },
      supportsGroupBy: false,
      steps: [
        {
          step: '01',
          operator: `resets(...[${rangeWindow}])`,
          inputType: 'Reset Count',
          detail: `Counts how many times the counter value decreased within [${rangeWindow}]. Stays at 1 for ${rangeWindow} after the 10:12 pod crash!`,
        },
        {
          step: '02',
          operator: `irate(...[${rangeWindow}])`,
          inputType: 'Instant 2-Sample Rate',
          detail: 'Uses ONLY the last two data points in the window — great for spotting micro-bursts on dashboards, terrible for alerting (too noisy!).',
        },
        {
          step: '03',
          operator: `rate(...[${rangeWindow}])`,
          inputType: 'Window Average Rate',
          detail: 'Averages over the entire window. Always use rate() in alert rules and SLO calculations so short blips do not page on-call.',
        },
      ],
    };
  }, [queryId, rangeWindow, groupBy, wPts]);

  // SVG chart dimensions
  const chartW = 640;
  const chartH = 220;
  const padL = 44;
  const padR = 16;
  const padT = 22;
  const padB = 28;
  const plotW = chartW - padL - padR;
  const plotH = chartH - padT - padB;

  const maxY = useMemo(() => {
    const rawMax = Math.max(
      1,
      ...evaluation.series.flatMap((s) => s.values),
    );
    return Math.ceil(rawMax * 1.15);
  }, [evaluation.series]);

  const xFor = (idx: number) => padL + (idx / (TIMESTAMPS.length - 1)) * plotW;
  const yFor = (val: number) => padT + plotH - (val / maxY) * plotH;

  const activeHoverIdx = hoverIdx ?? 16;

  return (
    <InteractiveLab
      title="Interactive PromQL Query Playground"
      subtitle="Run real PromQL patterns, adjust [range] windows and sum by() groupings, and trace how Prometheus evaluates each step."
      badge="Lab 03"
      onReset={() => {
        setQueryId('raw-vs-rate');
        setRangeWindow('5m');
        setGroupBy('region');
        setHoverIdx(16);
      }}
    >
      {/* Curated Query Pills */}
      <div className="flex flex-wrap gap-2 mb-4">
        {QUERY_TABS.map((tab) => {
          const active = tab.id === queryId;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setQueryId(tab.id)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition cursor-pointer border ${
                active
                  ? 'bg-orange-600 text-white border-orange-600 shadow-sm'
                  : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-zinc-200 dark:border-slate-800 hover:border-orange-400/60'
              }`}
            >
              <Play className="h-3 w-3" />
              {tab.short}
            </button>
          );
        })}
      </div>

      {/* Expression Editor Display + Range/Group Controls */}
      <div className="rounded-xl border border-slate-800 bg-[#0d1117] text-slate-100 overflow-hidden mb-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-900/90 px-3.5 py-2.5">
          <div className="flex items-center gap-2 font-mono text-xs text-orange-400 font-bold">
            <Code2 className="h-3.5 w-3.5" />
            PromQL Expression
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Range Window Picker */}
            <div className="flex items-center gap-1.5">
              <span className="font-mono text-[10.5px] text-slate-400 flex items-center gap-1">
                <SlidersHorizontal className="h-3 w-3" />
                Range:
              </span>
              <div className="inline-flex rounded-lg bg-slate-800 p-0.5">
                {(['1m', '5m', '15m'] as RangeWindow[]).map((w) => (
                  <button
                    key={w}
                    type="button"
                    onClick={() => setRangeWindow(w)}
                    className={`rounded-md px-2 py-0.5 font-mono text-[11px] font-bold transition cursor-pointer ${
                      rangeWindow === w
                        ? 'bg-orange-600 text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    [{w}]
                  </button>
                ))}
              </div>
            </div>

            {/* Grouping Picker */}
            {evaluation.supportsGroupBy && (
              <div className="flex items-center gap-1.5">
                <span className="font-mono text-[10.5px] text-slate-400 flex items-center gap-1">
                  <Layers className="h-3 w-3" />
                  Group:
                </span>
                <div className="inline-flex rounded-lg bg-slate-800 p-0.5">
                  {(
                    [
                      { id: 'region', label: 'by (region)' },
                      { id: 'instance', label: 'by (instance)' },
                      { id: 'none', label: 'All' },
                    ] as { id: GroupByMode; label: string }[]
                  ).map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => setGroupBy(g.id)}
                      className={`rounded-md px-2 py-0.5 font-mono text-[11px] font-bold transition cursor-pointer ${
                        groupBy === g.id
                          ? 'bg-amber-600 text-white'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {g.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        <pre className="p-3.5 font-mono text-xs sm:text-[13px] leading-6 text-amber-200 overflow-x-auto">
          <code>{evaluation.promql}</code>
        </pre>
      </div>

      {/* Animated SVG Time-Series Chart */}
      <div className="rounded-xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900/95 p-4 mb-4">
        {/* Legend + Hovered Sample Readout */}
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex flex-wrap items-center gap-3">
            {evaluation.series.map((s) => (
              <div key={s.id} className="flex items-center gap-1.5 font-mono text-[11px]">
                <span
                  className="inline-block h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: s.color }}
                />
                <span className="text-slate-700 dark:text-slate-300 font-semibold">{s.label}</span>
                <span className="font-bold text-slate-900 dark:text-white">
                  {s.values[activeHoverIdx]}
                  {s.unit === '%' || s.unit === 'ms' ? s.unit : ` ${s.unit}`}
                </span>
              </div>
            ))}
          </div>
          <span className="font-mono text-[10.5px] px-2 py-0.5 rounded bg-zinc-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
            t = {TIMESTAMPS[activeHoverIdx]} (hover chart to inspect)
          </span>
        </div>

        <div className="w-full overflow-x-auto">
          <svg
            viewBox={`0 0 ${chartW} ${chartH}`}
            className="w-full min-w-[480px] h-auto select-none"
            onMouseLeave={() => setHoverIdx(16)}
          >
            {/* Horizontal Y-gridlines */}
            {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
              const val = Math.round(maxY * ratio);
              const y = yFor(val);
              return (
                <g key={ratio}>
                  <line
                    x1={padL}
                    x2={chartW - padR}
                    y1={y}
                    y2={y}
                    strokeWidth="1"
                    className="stroke-zinc-200 dark:stroke-slate-800"
                    strokeDasharray={ratio === 0 ? undefined : '3 3'}
                  />
                  <text
                    x={padL - 8}
                    y={y + 3.5}
                    textAnchor="end"
                    className="fill-slate-400 dark:fill-slate-500 font-mono text-[10px]"
                  >
                    {val}
                  </text>
                </g>
              );
            })}

            {/* Event Annotation Vertical Line */}
            <g>
              <line
                x1={xFor(evaluation.annotation.idx)}
                x2={xFor(evaluation.annotation.idx)}
                y1={padT}
                y2={padT + plotH}
                stroke={evaluation.annotation.color}
                strokeWidth="1.5"
                strokeDasharray="4 3"
                opacity="0.7"
              />
              <rect
                x={Math.min(chartW - 175, Math.max(padL, xFor(evaluation.annotation.idx) - 72))}
                y={2}
                width="154"
                height="16"
                rx="4"
                fill={evaluation.annotation.color}
                opacity="0.14"
              />
              <text
                x={Math.min(chartW - 98, Math.max(padL + 77, xFor(evaluation.annotation.idx) + 5))}
                y={13}
                textAnchor="middle"
                fill={evaluation.annotation.color}
                className="font-mono text-[9.5px] font-bold"
              >
                {evaluation.annotation.label}
              </text>
            </g>

            {/* Hover vertical guide */}
            <line
              x1={xFor(activeHoverIdx)}
              x2={xFor(activeHoverIdx)}
              y1={padT}
              y2={padT + plotH}
              strokeWidth="1"
              className="stroke-slate-400 dark:stroke-slate-500"
              opacity="0.6"
            />

            {/* Plotted Series Paths */}
            {evaluation.series.map((s) => {
              const d = s.values
                .map((v, i) => `${i === 0 ? 'M' : 'L'} ${xFor(i).toFixed(1)} ${yFor(v).toFixed(1)}`)
                .join(' ');
              return (
                <g key={`${queryId}-${rangeWindow}-${groupBy}-${s.id}`}>
                  <motion.path
                    d={d}
                    fill="none"
                    stroke={s.color}
                    strokeWidth={s.dashed ? 2 : 2.6}
                    strokeDasharray={s.dashed ? '5 4' : undefined}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    initial={{ pathLength: 0, opacity: 0.4 }}
                    animate={{ pathLength: 1, opacity: 1 }}
                    transition={{ duration: 0.55, ease: 'easeOut' }}
                  />
                  <circle
                    cx={xFor(activeHoverIdx)}
                    cy={yFor(s.values[activeHoverIdx])}
                    r="4.5"
                    fill={s.color}
                    stroke="#ffffff"
                    strokeWidth="2"
                  />
                </g>
              );
            })}

            {/* X-axis ticks */}
            {[0, 4, 8, 12, 16, 20, 24].map((idx) => (
              <text
                key={idx}
                x={xFor(idx)}
                y={chartH - 7}
                textAnchor="middle"
                className="fill-slate-400 dark:fill-slate-500 font-mono text-[10px]"
              >
                {TIMESTAMPS[idx]}
              </text>
            ))}

            {/* Interactive Hover Hit Columns */}
            {TIMESTAMPS.map((ts, idx) => {
              const colW = plotW / TIMESTAMPS.length;
              return (
                <rect
                  key={ts}
                  x={xFor(idx) - colW / 2}
                  y={padT}
                  width={colW}
                  height={plotH}
                  fill="transparent"
                  className="cursor-crosshair"
                  onMouseEnter={() => setHoverIdx(idx)}
                  onClick={() => setHoverIdx(idx)}
                />
              );
            })}
          </svg>
        </div>
      </div>

      {/* Step-by-Step PromQL Evaluation Breakdown */}
      <div className="rounded-xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-4">
        <div className="flex items-center gap-2 mb-3">
          <Sparkles className="h-4 w-4 text-orange-500" />
          <span className="font-display text-xs font-extrabold uppercase tracking-wider text-slate-700 dark:text-slate-200">
            Step-by-Step PromQL Evaluation Engine
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {evaluation.steps.map((s, idx) => (
            <div
              key={s.step}
              className="relative rounded-xl border border-zinc-200/80 dark:border-slate-800 bg-zinc-50/80 dark:bg-slate-950/60 p-3"
            >
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-orange-500/15 text-orange-700 dark:text-orange-300">
                  STEP {s.step}
                </span>
                <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
                  {s.inputType}
                </span>
              </div>
              <div className="font-mono text-xs font-bold text-slate-900 dark:text-white mb-1.5 break-all">
                {s.operator}
              </div>
              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                {s.detail}
              </p>
              {idx < evaluation.steps.length - 1 && (
                <ArrowRight className="hidden md:block absolute -right-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-orange-500/70 z-10 bg-white dark:bg-slate-900 rounded-full" />
              )}
            </div>
          ))}
        </div>
      </div>
    </InteractiveLab>
  );
}
