import React from 'react';
import { motion } from 'framer-motion';
import { BellRing, Flame } from 'lucide-react';
import { Chip, CodeCard, Figure, Group, StatusDot } from '../../../learn';
import { FlowArrow, SampleChart } from './parts';

// One gauge, scraped every 15 seconds for four minutes.
const VALUES = [12, 14, 13, 17, 16, 21, 24, 23, 28, 31, 37, 45, 53, 58, 61, 58];
const SAMPLES = VALUES.map((v, i) => ({ x: i / (VALUES.length - 1), v }));
// How many samples Prometheus has stored at each step.
const SHOWN = [0, 1, 10, 16];

const steps = [
  <>
    Your service lists its current numbers on a plain-text page at <b>/metrics</b>.
  </>,
  <>
    Every <b>15 seconds</b>, Prometheus fetches that page. Nothing is pushed: Prometheus <b>pulls</b>. Each fetch is a{' '}
    <b>scrape</b>.
  </>,
  <>
    Each scrape adds a timestamped <b>sample</b> to a <b>time series</b>. Scrape by scrape, a graph appears.
  </>,
  <>
    When the line stays above the <b>threshold</b>, an alert rule <b>fires</b> and someone gets paged.
  </>,
];

/** The /metrics page at the moment of the latest scrape. */
function page(step: number) {
  const i = Math.max(0, SHOWN[step] - 1);
  return [`orders_waiting ${VALUES[i]}`, `orders_total ${4127 + i * 23}`, `cpu_seconds_total ${(81.4 + i * 0.7).toFixed(1)}`].join(
    '\n',
  );
}

export function Hero() {
  return (
    <Figure variant="hero" steps={steps} autoplay loop>
      {(step) => {
        const shown = SHOWN[step];
        const firing = step === 3;
        return (
          <div className="grid items-center gap-3 sm:grid-cols-[minmax(0,0.92fr)_76px_minmax(0,1.3fr)] sm:gap-1">
            <div className="min-w-0">
              <div className="mb-1.5 flex items-center gap-2 font-mono text-[10.5px] uppercase tracking-[0.08em] text-ink-3">
                <StatusDot status="ok" /> checkout service
              </div>
              <CodeCard
                title="checkout:8080/metrics"
                lang="promql"
                code={page(step)}
                highlight={step === 0 ? [1, 2, 3] : [1]}
                dim={step === 0 ? [] : [2, 3]}
              />
            </div>

            <FlowArrow label="scrape · 15 s" flow={step >= 1} active={step >= 1} />

            <Group label="Prometheus" icon={Flame} active={step >= 1} dashed={false} fill className="min-w-0">
              <div className="mb-2 flex items-baseline justify-between gap-3 font-mono text-[11px]">
                <span className="truncate text-ink-2">orders_waiting</span>
                <span className="tabular shrink-0 text-ink-4">
                  {shown} {shown === 1 ? 'sample' : 'samples'}
                </span>
              </div>
              <SampleChart
                samples={SAMPLES}
                shown={shown}
                yMax={75}
                yTicks={[0, 25, 50, 75]}
                height={118}
                threshold={{ value: 50, label: 'alert > 50' }}
                xLabels={['4 min ago', 'now']}
              />
              <div className="mt-3 flex min-h-[24px] flex-wrap items-center gap-x-2 gap-y-1">
                <motion.span
                  key={firing ? 'firing' : 'quiet'}
                  initial={{ opacity: 0, scale: 0.92 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ type: 'spring', stiffness: 380, damping: 24 }}
                >
                  <Chip tone={firing ? 'bad' : 'neutral'} solid={firing} icon={BellRing}>
                    OrdersBackingUp · {firing ? 'firing' : 'inactive'}
                  </Chip>
                </motion.span>
                {firing && (
                  <motion.span
                    initial={{ opacity: 0, x: -4 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.3 }}
                    className="font-mono text-[11px] text-bad"
                  >
                    → paging on-call
                  </motion.span>
                )}
              </div>
            </Group>
          </div>
        );
      }}
    </Figure>
  );
}
