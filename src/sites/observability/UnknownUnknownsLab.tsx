import { useState } from 'react';
import { motion } from 'framer-motion';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { InteractiveLab } from '../../components/LearningBlocks';
import { useTheme } from '../../utils/theme';

interface ChartBar {
  id: string;
  label: string;
  sublabel: string;
  ms: number;
  tone: 'safe' | 'warn' | 'breach';
}

const MAX_MS = 2600;
const ALERT_THRESHOLD_MS = 500;

export function UnknownUnknownsLab() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const [filterEuWest, setFilterEuWest] = useState(false);
  const [filterV24, setFilterV24] = useState(false);

  const isIsolated = filterEuWest && filterV24;

  const sliceLabel =
    filterEuWest && filterV24
      ? 'eu-west · v2.4'
      : filterEuWest
        ? 'eu-west (all versions)'
        : filterV24
          ? 'v2.4 (all regions)'
          : 'All Traffic';

  const sliceSublabel =
    filterEuWest && filterV24
      ? 'eu-west · v2.4'
      : filterEuWest
        ? 'eu-west · all'
        : filterV24
          ? 'v2.4 · all'
          : 'All traffic';

  const sliceAvgMs = isIsolated ? 1840 : filterEuWest ? 192 : filterV24 ? 126 : 78;
  const sliceP95Ms = isIsolated ? 2180 : filterEuWest ? 410 : filterV24 ? 235 : 118;
  const sliceP99Ms = isIsolated ? 2460 : filterEuWest ? 920 : filterV24 ? 460 : 175;

  const bars: ChartBar[] = [
    {
      id: 'global-avg',
      label: 'Global Avg',
      sublabel: 'All users',
      ms: 78,
      tone: 'safe',
    },
    {
      id: 'slice-avg',
      label: 'Slice Avg',
      sublabel: sliceSublabel,
      ms: sliceAvgMs,
      tone: sliceAvgMs >= ALERT_THRESHOLD_MS ? 'breach' : sliceAvgMs > 110 ? 'warn' : 'safe',
    },
    {
      id: 'slice-p95',
      label: 'Slice p95',
      sublabel: 'Slowest 5%',
      ms: sliceP95Ms,
      tone: sliceP95Ms >= ALERT_THRESHOLD_MS ? 'breach' : sliceP95Ms > 200 ? 'warn' : 'safe',
    },
    {
      id: 'slice-p99',
      label: 'Slice p99',
      sublabel: 'Slowest 1%',
      ms: sliceP99Ms,
      tone: sliceP99Ms >= ALERT_THRESHOLD_MS ? 'breach' : sliceP99Ms > 300 ? 'warn' : 'safe',
    },
  ];

  const handleReset = () => {
    setFilterEuWest(false);
    setFilterV24(false);
  };

  // SVG layout geometry
  const chartTop = 36;
  const chartBottom = 224;
  const chartHeight = chartBottom - chartTop;
  const thresholdY = chartBottom - (ALERT_THRESHOLD_MS / MAX_MS) * chartHeight;

  const ink = isDark ? '#f4f4f5' : '#0f172a';
  const muted = isDark ? '#94a3b8' : '#71717a';
  const gridStroke = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.07)';
  const safeColor = isDark ? '#34d399' : '#059669';
  const warnColor = isDark ? '#fbbf24' : '#d97706';
  const breachColor = isDark ? '#fb7185' : '#e11d48';

  const getBarColor = (tone: ChartBar['tone']) =>
    tone === 'breach' ? breachColor : tone === 'warn' ? warnColor : safeColor;

  return (
    <InteractiveLab
      title="Slice & Dice: Uncover the Hidden Outage"
      subtitle="Global averages look calm even when a real cohort is broken. Toggle both filters to isolate the failing slice."
      onReset={handleReset}
      controls={
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setFilterEuWest((v) => !v)}
            className={`inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-xs sm:text-sm font-medium transition cursor-pointer ${
              filterEuWest
                ? 'border-violet-600 bg-violet-600 text-white shadow-xs'
                : 'border-zinc-900/12 dark:border-white/12 bg-white dark:bg-[#151821] text-zinc-700 dark:text-zinc-300 hover:border-violet-400'
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                filterEuWest ? 'bg-white' : 'bg-zinc-300 dark:bg-zinc-600'
              }`}
            />
            Filter: eu-west
          </button>

          <button
            type="button"
            onClick={() => setFilterV24((v) => !v)}
            className={`inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-xs sm:text-sm font-medium transition cursor-pointer ${
              filterV24
                ? 'border-violet-600 bg-violet-600 text-white shadow-xs'
                : 'border-zinc-900/12 dark:border-white/12 bg-white dark:bg-[#151821] text-zinc-700 dark:text-zinc-300 hover:border-violet-400'
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                filterV24 ? 'bg-white' : 'bg-zinc-300 dark:bg-zinc-600'
              }`}
            />
            Filter: v2.4
          </button>
        </div>
      }
    >
      {/* Single Luminous Centerpiece Surface */}
      <div className="rounded-3xl border border-zinc-900/8 dark:border-white/10 bg-white dark:bg-[#151821] p-6 sm:p-8 shadow-[0_16px_44px_-22px_rgba(15,23,42,0.13)] dark:shadow-[0_20px_50px_-22px_rgba(0,0,0,0.68)]">
        {/* Top Contrast Strip: Deceptive Global Avg vs Live Filtered Slice */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pb-6 mb-6 border-b border-zinc-900/6 dark:border-white/8">
          <div className="rounded-2xl border border-emerald-500/20 bg-emerald-50/50 dark:bg-emerald-500/8 px-5 py-4 flex items-center justify-between gap-4">
            <div>
              <div className="text-sm font-medium text-zinc-600 dark:text-zinc-400">
                Global Average (Monitoring)
              </div>
              <div className="mt-1 font-mono text-3xl font-bold text-zinc-950 dark:text-white tabular-nums">
                78 ms
              </div>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1 font-mono text-xs font-semibold text-emerald-700 dark:text-emerald-300 shrink-0">
              <CheckCircle2 className="h-3.5 w-3.5" />
              ALL OK
            </span>
          </div>

          <div
            className={`rounded-2xl border px-5 py-4 flex items-center justify-between gap-4 transition-colors ${
              isIsolated
                ? 'border-rose-500/35 bg-rose-50/65 dark:bg-rose-500/12'
                : filterEuWest || filterV24
                  ? 'border-amber-500/30 bg-amber-50/55 dark:bg-amber-500/10'
                  : 'border-zinc-900/8 dark:border-white/10 bg-zinc-50/75 dark:bg-white/[0.03]'
            }`}
          >
            <div>
              <div className="text-sm font-medium text-zinc-600 dark:text-zinc-400">
                Filtered Slice ({sliceLabel})
              </div>
              <motion.div
                key={sliceAvgMs}
                initial={{ opacity: 0.4, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25 }}
                className={`mt-1 font-mono text-3xl font-bold tabular-nums ${
                  isIsolated
                    ? 'text-rose-600 dark:text-rose-400'
                    : filterEuWest || filterV24
                      ? 'text-amber-600 dark:text-amber-400'
                      : 'text-zinc-950 dark:text-white'
                }`}
              >
                {sliceAvgMs.toLocaleString()} ms
              </motion.div>
            </div>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-xs font-semibold shrink-0 ${
                isIsolated
                  ? 'bg-rose-600 text-white'
                  : filterEuWest || filterV24
                    ? 'bg-amber-500/20 text-amber-800 dark:text-amber-300'
                    : 'bg-zinc-200/80 dark:bg-white/10 text-zinc-600 dark:text-zinc-300'
              }`}
            >
              {isIsolated ? (
                <>
                  <AlertCircle className="h-3.5 w-3.5" />
                  24× SLOWER
                </>
              ) : filterEuWest || filterV24 ? (
                'GETTING WARMER'
              ) : (
                'UNFILTERED'
              )}
            </span>
          </div>
        </div>

        {/* Clean Sculptural SVG Bar Chart */}
        <svg
          viewBox="0 0 760 284"
          className="w-full h-auto select-none"
          role="img"
          aria-label={`Latency comparison bar chart for ${sliceLabel}: global average 78 ms versus slice average ${sliceAvgMs} ms`}
        >
          {/* Subtle Horizontal Reference Gridlines */}
          {[1000, 2000].map((tick) => {
            const y = chartBottom - (tick / MAX_MS) * chartHeight;
            return (
              <g key={tick}>
                <line
                  x1="64"
                  y1={y}
                  x2="720"
                  y2={y}
                  stroke={gridStroke}
                  strokeWidth="1"
                />
                <text
                  x="52"
                  y={y + 4}
                  textAnchor="end"
                  fontSize="11.5"
                  fontFamily="JetBrains Mono, monospace"
                  fill={muted}
                >
                  {`${tick / 1000}s`}
                </text>
              </g>
            );
          })}

          {/* Baseline Axis */}
          <line
            x1="64"
            y1={chartBottom}
            x2="720"
            y2={chartBottom}
            stroke={gridStroke}
            strokeWidth="1.5"
          />

          {/* 500 ms Alert Threshold Dashed Line */}
          <line
            x1="64"
            y1={thresholdY}
            x2="720"
            y2={thresholdY}
            stroke={breachColor}
            strokeOpacity="0.55"
            strokeWidth="1.5"
            strokeDasharray="6 5"
          />
          <text
            x="720"
            y={thresholdY - 8}
            textAnchor="end"
            fontSize="11.5"
            fontFamily="JetBrains Mono, monospace"
            fontWeight="600"
            fill={breachColor}
          >
            500 ms alert limit
          </text>

          {/* 4 Clean Animated Bars */}
          {bars.map((bar, idx) => {
            const centerX = 148 + idx * 164;
            const barWidth = 88;
            const barHeight = Math.max(14, (bar.ms / MAX_MS) * chartHeight);
            const barY = chartBottom - barHeight;
            const fill = getBarColor(bar.tone);

            return (
              <g key={bar.id}>
                {/* Animated Bar Column */}
                <motion.rect
                  initial={false}
                  x={centerX - barWidth / 2}
                  width={barWidth}
                  rx="10"
                  animate={{ y: barY, height: barHeight, fill }}
                  transition={{ type: 'spring', stiffness: 190, damping: 24 }}
                />

                {/* Headline Millisecond Value Floating Above Bar */}
                <motion.text
                  initial={false}
                  x={centerX}
                  animate={{ y: barY - 12, fill: bar.tone === 'breach' ? breachColor : ink }}
                  transition={{ type: 'spring', stiffness: 190, damping: 24 }}
                  textAnchor="middle"
                  fontSize="16"
                  fontFamily="JetBrains Mono, monospace"
                  fontWeight="700"
                >
                  {`${bar.ms.toLocaleString()} ms`}
                </motion.text>

                {/* X-axis Labels */}
                <text
                  x={centerX}
                  y={chartBottom + 26}
                  textAnchor="middle"
                  fontSize="14"
                  fontFamily="Inter, sans-serif"
                  fontWeight="600"
                  fill={ink}
                >
                  {bar.label}
                </text>
                <text
                  x={centerX}
                  y={chartBottom + 46}
                  textAnchor="middle"
                  fontSize="12"
                  fontFamily="JetBrains Mono, monospace"
                  fill={muted}
                >
                  {bar.sublabel}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Crisp Plain-English Takeaway */}
      <div className="mt-6 rounded-2xl border border-zinc-900/8 dark:border-white/10 bg-white dark:bg-[#151821] px-6 py-4 text-center text-sm sm:text-base text-zinc-700 dark:text-zinc-300">
        {isIsolated
          ? 'Mystery solved: the global average stayed a deceptive 78 ms, while shoppers on eu-west + v2.4 waited 1,840 ms — an unknown-unknown only high-cardinality slicing reveals.'
          : filterEuWest || filterV24
            ? 'One filter reveals a hint of trouble, but healthy traffic still dilutes the average — click the second filter pill to isolate the broken cohort.'
            : 'Every global alert is green at 78 ms, yet European users are stuck waiting — click Filter: eu-west and Filter: v2.4 above to expose the hidden outage.'}
      </div>
    </InteractiveLab>
  );
}
