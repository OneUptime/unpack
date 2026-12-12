import React from 'react';
import { Activity, ScrollText, Waypoints } from 'lucide-react';
import { Chip, Figure, LineChart, Waterfall, type WaterfallSpan } from '../../../learn';
import { ChartDots, EmptyState, LogList, Panel, SHORT_TRACE, type ChartDot, type LogLineData } from './parts';

const steps = [
  <>
    Checkout’s p99 latency jumps from 0.3 s to 2.4 s. The graph says something is wrong, but not why.
  </>,
  <>
    Click a point on the spike. It links to one real slow request, recorded as a <b>trace</b>.
  </>,
  <>
    The trace shows <b>where</b>: 2.2 of the 2.4 seconds are spent inside the payments service.
  </>,
  <>
    Its <b>logs</b>, found by the same trace ID, say <b>why</b>: payments waited 2 s for a free database connection.
  </>,
  <>
    The spike began with <b>deploy v2.4</b>, which cut the connection pool from 50 to 10. Cause found.
  </>,
];

// p99 latency for checkout, one point a minute (seconds).
const P99 = [
  0.31, 0.29, 0.33, 0.3, 0.32, 0.28, 0.31, 0.34, 0.3, 0.29, 0.32, 0.3, 0.33, 0.31, 0.3, 0.32, 2.21, 2.45, 2.32, 2.4, 2.36,
  2.43, 2.33, 2.41,
];
const CHART_H = 64;
const Y_MAX = 3;
const DEPLOY_AT = 15.5 / (P99.length - 1);

const fmt = (v: number) => (v === 0 ? '0' : v >= 1 ? `${+v.toFixed(1)} s` : `${Math.round(v * 1000)} ms`);

function spans(step: number): WaterfallSpan[] {
  const slow = step >= 2;
  return [
    { key: 'checkout', label: 'checkout', start: 0, end: 2.4, tone: 'neutral' },
    { key: 'cart', label: 'cart', start: 0.05, end: 0.14, depth: 1, tone: 'neutral' },
    {
      key: 'payments',
      label: 'payments',
      start: 0.18,
      end: 2.36,
      depth: 1,
      tone: slow ? 'bad' : 'neutral',
      state: step === 2 ? 'active' : 'normal',
    },
  ];
}

function logs(step: number): LogLineData[] {
  const why = step === 3 ? 'active' : 'normal';
  return [
    { key: 'a', level: 'INFO', msg: 'charge started' },
    { key: 'b', level: 'WARN', msg: 'db pool full: 10/10 busy', state: why },
    { key: 'c', level: 'WARN', msg: 'waited 2.04 s for a connection', state: why },
    { key: 'd', level: 'INFO', msg: 'charge ok' },
  ];
}

export function Hero() {
  return (
    <Figure variant="hero" steps={steps} autoplay loop>
      {(step) => {
        const dots: ChartDot[] =
          step >= 1
            ? [
                { key: 'e1', index: 4, value: 0.32 },
                { key: 'e2', index: 11, value: 0.3 },
                {
                  key: 'e3',
                  index: 19,
                  value: 2.4,
                  active: true,
                  label: step === 1 ? `trace ${SHORT_TRACE}` : undefined,
                },
              ]
            : [];
        return (
          <div className="grid gap-3">
            <Panel
              icon={Activity}
              title="metric"
              active={step === 0 || step === 1 || step === 4}
              meta={
                <>
                  <span className="truncate">checkout · p99 latency</span>
                  <Chip tone="bad">alert</Chip>
                </>
              }
              bodyClassName="px-3 pb-2.5 pt-5"
            >
              <div className="relative">
                <LineChart
                  series={[{ key: 'p99', points: P99, tone: 'accent', area: true }]}
                  yMax={Y_MAX}
                  yTicks={[0, 1, 2, 3]}
                  yFormat={(v) => (v === 0 ? '0' : `${v}s`)}
                  height={CHART_H}
                  legend={false}
                  markers={step === 4 ? [{ at: DEPLOY_AT, label: 'deploy v2.4', tone: 'accent' }] : []}
                />
                <ChartDots dots={dots} count={P99.length} yMax={Y_MAX} height={CHART_H} />
              </div>
            </Panel>

            <div className="grid gap-3 sm:grid-cols-[1.12fr_1fr]">
              <Panel
                icon={Waypoints}
                title="trace"
                active={step === 2}
                dim={step === 0}
                meta={step >= 1 ? `${SHORT_TRACE} · 2.4 s` : undefined}
                bodyClassName="px-2.5 pb-2 pt-1"
              >
                {step >= 1 ? (
                  <Waterfall spans={spans(step)} total={2.4} ticks={2} labelWidth="40%" format={fmt} />
                ) : (
                  <EmptyState className="h-[118px]">pick a point on the graph</EmptyState>
                )}
              </Panel>
              <Panel
                icon={ScrollText}
                title="logs"
                active={step === 3}
                dim={step <= 2}
                meta={step >= 3 ? `trace_id = ${SHORT_TRACE}` : undefined}
                bodyClassName="px-1.5 py-2"
              >
                {step >= 3 ? (
                  <LogList lines={logs(step)} />
                ) : (
                  <EmptyState className="h-[96px]">filter logs by trace ID</EmptyState>
                )}
              </Panel>
            </div>
          </div>
        );
      }}
    </Figure>
  );
}
