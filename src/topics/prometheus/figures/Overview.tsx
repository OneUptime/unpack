import React from 'react';
import { motion } from 'framer-motion';
import {
  BellRing,
  Boxes,
  Database,
  Flame,
  HardDrive,
  MemoryStick,
  MessageSquare,
  Server,
  Siren,
  Smartphone,
  Trash2,
} from 'lucide-react';
import { CodeCard, Col, Figure, Group, Layers, LineChart, Node, Stat, Token } from '../../../learn';
import { FlowArrow } from './parts';

const steps = [
  <>
    Prometheus <b>pulls</b>. Every 15 seconds it calls each of your services at <code>/metrics</code> and asks for its
    current numbers. The services never send anything on their own.
  </>,
  <>
    Each service answers with a <b>plain-text page</b>: one line per number, with a metric <b>name</b>, optional{' '}
    <b>labels</b> in braces, and the current <b>value</b>.
  </>,
  <>
    Every unique combination of name and labels is a <b>time series</b>. Each scrape appends one <b>sample</b> to it: a
    timestamp and a value.
  </>,
  <>
    Prometheus keeps the series in its own <b>time-series database</b> on local disk, squeezing each sample to about{' '}
    <b>1–2 bytes</b>. By default it keeps <b>15 days</b>.
  </>,
  <>
    You ask questions in <b>PromQL</b>. <code>rate()</code> turns a counter that only ever grows into{' '}
    <b>requests per second</b>, ready to graph.
  </>,
  <>
    <b>Alert rules</b> are PromQL conditions checked on a timer. When one stays true long enough, here <b>5 minutes</b>,
    the alert <b>fires</b>.
  </>,
  <>
    Firing alerts go to <b>Alertmanager</b>. It groups related alerts, drops duplicates and sends each one to the right
    people: a pager, Slack or email.
  </>,
];

const SERVICES = [
  { key: 'api', label: 'api', sub: ':8080/metrics', icon: Server },
  { key: 'checkout', label: 'checkout', sub: ':8080/metrics', icon: Server },
  { key: 'postgres', label: 'postgres', sub: 'exporter :9187', icon: Database },
];

/* ------------------------------------------------------------------ */
/* 1–2: pull, and the plain-text answer                                */
/* ------------------------------------------------------------------ */

function Services({ compact = false }: { compact?: boolean }) {
  return (
    <Group label="your services" icon={Boxes} className="w-full">
      <Col gap={compact ? 1 : 2} align="stretch">
        {SERVICES.map((s) => (
          <Node key={s.key} layoutId={`ov-svc-${s.key}`} icon={s.icon} label={s.label} sub={s.sub} size="sm" status="ok" />
        ))}
      </Col>
    </Group>
  );
}

function Pull() {
  return (
    <div className="grid w-full max-w-[720px] items-center gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,0.85fr)_minmax(0,0.9fr)]">
      <Services />
      <FlowArrow dir="left" label="GET /metrics" flow active />
      <div className="flex justify-center">
        <Node layoutId="ov-prom" icon={Flame} label="Prometheus" sub="every 15 s" size="lg" active />
      </div>
    </div>
  );
}

const PAGE = `# TYPE http_requests_total counter
http_requests_total{status="200"} 1027
http_requests_total{status="500"} 3
# TYPE orders_waiting gauge
orders_waiting 12`;

function Answer() {
  return (
    <div className="grid w-full max-w-[760px] items-center gap-3 sm:grid-cols-[minmax(0,1.5fr)_minmax(0,0.55fr)_minmax(0,0.75fr)]">
      <div className="min-w-0">
        <div className="mb-1.5 flex items-center gap-1.5 font-mono text-[10.5px] uppercase tracking-[0.08em] text-ink-3">
          <Server className="size-3" /> checkout answers
        </div>
        <CodeCard title="checkout:8080/metrics" lang="promql" code={PAGE} highlight={[2]} />
      </div>
      <FlowArrow label="plain text" flow active />
      <div className="flex justify-center">
        <Node layoutId="ov-prom" icon={Flame} label="Prometheus" sub="reads every line" size="lg" active />
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 3: series                                                           */
/* ------------------------------------------------------------------ */

const TIMES = ['12:00:00', '12:00:15', '12:00:30'];
const SERIES = [
  { name: 'http_requests_total', labels: '{status="200"}', values: [1003, 1015, 1027] },
  { name: 'http_requests_total', labels: '{status="500"}', values: [2, 3, 3] },
  { name: 'orders_waiting', labels: '', values: [10, 11, 12] },
];

function Series() {
  return (
    <Group label="Prometheus · 3 time series" icon={Flame} layoutId="ov-prom-box" dashed={false} className="w-full max-w-[640px]">
      <div className="grid gap-3.5">
        {SERIES.map((s, si) => (
          <div key={si} className="grid items-center gap-x-4 gap-y-1.5 sm:grid-cols-[minmax(0,1fr)_auto]">
            <span className="truncate font-mono text-[12px] text-ink-2">
              {s.name}
              <span className="text-accent-ink">{s.labels}</span>
            </span>
            <div className="flex gap-1.5">
              {s.values.map((v, i) => {
                const newest = i === s.values.length - 1;
                return (
                  <motion.div
                    key={i}
                    initial={newest ? { opacity: 0, x: 14 } : false}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ type: 'spring', stiffness: 300, damping: 26, delay: newest ? 0.35 + si * 0.15 : 0 }}
                    className={[
                      'flex w-[70px] flex-col items-center rounded-lg border px-1.5 py-1',
                      newest ? 'border-accent-line bg-accent-soft' : 'border-line-2 bg-surface',
                    ].join(' ')}
                  >
                    <span className={`tabular font-mono text-[12.5px] font-semibold ${newest ? 'text-accent-ink' : 'text-ink'}`}>
                      {v}
                    </span>
                    <span className="tabular font-mono text-[9.5px] text-ink-4">{TIMES[i]}</span>
                  </motion.div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
      <div className="mt-4 text-right font-mono text-[10.5px] text-ink-4">older → newest (this scrape)</div>
    </Group>
  );
}

/* ------------------------------------------------------------------ */
/* 4: local storage                                                    */
/* ------------------------------------------------------------------ */

function Storage() {
  return (
    <Group label="Prometheus · local disk" icon={Flame} layoutId="ov-prom-box" dashed={false} className="w-full max-w-[640px]">
      <div className="grid items-center gap-6 sm:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <Layers
          stagger={0.12}
          items={[
            { key: 'head', label: 'newest ~2 h · in memory', icon: MemoryStick, state: 'active' },
            { key: 'blocks', label: 'older · 2 h blocks on disk', icon: HardDrive },
            { key: 'gone', label: 'after 15 days · deleted', icon: Trash2, state: 'ghost' },
          ]}
        />
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-1">
          <Stat value="1–2 bytes" label="per sample, squeezed from 16" tone="accent" />
          <Stat value="15 days" label="kept by default" />
        </div>
      </div>
    </Group>
  );
}

/* ------------------------------------------------------------------ */
/* 5: PromQL                                                           */
/* ------------------------------------------------------------------ */

const RATE = Array.from({ length: 61 }, (_, i) => 17 + 3 * Math.sin(i / 7) + 1.1 * Math.sin(i * 1.7));
const RAW = RATE.reduce<number[]>((acc, r) => [...acc, (acc[acc.length - 1] ?? 52000) + r * 60], []);

function Query() {
  return (
    <Col gap={4} align="stretch" className="w-full max-w-[760px]">
      <CodeCard title="PromQL" lang="promql" code="rate(http_requests_total[5m])" highlight={[1]} />
      <div className="grid items-center gap-3 sm:grid-cols-[minmax(0,1fr)_64px_minmax(0,1fr)]">
        <div className="min-w-0 rounded-2xl border border-line-2 bg-surface p-3.5 shadow-sm">
          <div className="mb-2 font-mono text-[11px] text-ink-3">http_requests_total · raw</div>
          <LineChart
            series={[{ key: 'raw', points: RAW, tone: 'neutral' }]}
            yMax={120000}
            yTicks={[0, 60000, 120000]}
            yFormat={(v) => (v === 0 ? '0' : `${v / 1000}k`)}
            height={110}
            xLabels={['−1 h', 'now']}
          />
        </div>
        <FlowArrow label="rate()" flow active />
        <div className="min-w-0 rounded-2xl border border-accent-line bg-surface p-3.5 shadow-sm">
          <div className="mb-2 font-mono text-[11px] text-accent-ink">requests per second</div>
          <LineChart
            series={[{ key: 'rate', points: RATE, tone: 'accent', area: true }]}
            yMax={25}
            yTicks={[0, 10, 20]}
            yFormat={(v) => `${v}/s`}
            height={110}
            xLabels={['−1 h', 'now']}
          />
        </div>
      </div>
    </Col>
  );
}

/* ------------------------------------------------------------------ */
/* 6: an alert rule                                                    */
/* ------------------------------------------------------------------ */

const RULE = `- alert: TooManyErrors
  expr: rate(http_requests_total{status="500"}[5m]) > 1
  for: 5m`;

const ERRORS = [
  0.3, 0.25, 0.35, 0.3, 0.28, 0.4, 0.32, 0.3, 0.36, 0.3, 0.34, 0.5, 0.8, 1.3, 1.6, 1.9, 1.8, 2.1, 2.0, 1.9, 2.2, 2.0,
  2.1, 1.95, 2.05, 2.1, 2.0, 1.9, 2.0, 2.1, 1.95,
];

function Rule() {
  return (
    <Col gap={4} align="stretch" className="w-full max-w-[600px]">
      <CodeCard title="alerts.yml" lang="yaml" code={RULE} highlight={[2, 3]} />
      <div className="rounded-2xl border border-line-2 bg-surface p-3.5 pt-8 shadow-sm">
        <LineChart
          series={[{ key: 'err', points: ERRORS, tone: 'accent' }]}
          yMax={2.5}
          yTicks={[0, 1, 2]}
          yFormat={(v) => `${v}/s`}
          height={120}
          threshold={{ value: 1, label: '> 1/s' }}
          band={{ from: 13 / 30, to: 18 / 30, tone: 'warn', label: 'true for 5m' }}
          markers={[{ at: 18 / 30, label: 'firing', tone: 'bad' }]}
          xLabels={['−30 min', 'now']}
        />
      </div>
    </Col>
  );
}

/* ------------------------------------------------------------------ */
/* 7: Alertmanager, and the whole picture                              */
/* ------------------------------------------------------------------ */

function Everything() {
  return (
    <div className="grid w-full items-center gap-3 lg:grid-cols-[minmax(0,0.9fr)_60px_minmax(0,0.95fr)_60px_minmax(0,1fr)_52px_minmax(0,0.9fr)] lg:gap-1.5">
      <div className="mx-auto w-full max-w-[360px] lg:max-w-none">
        <Services compact />
      </div>
      <FlowArrow dir="left" at="lg" label="pull" flow />
      <Group label="Prometheus" icon={Flame} layoutId="ov-prom-box" dashed={false} className="mx-auto w-full max-w-[360px] lg:max-w-none">
        <Col gap={2} align="stretch">
          <Node icon={Database} label="time series" sub="15 days, local" size="sm" />
          <Node icon={Siren} label="alert rules" sub="1 firing" size="sm" tone="bad" status="bad" />
        </Col>
      </Group>
      <FlowArrow at="lg" label="alerts" flow active />
      <div className="flex justify-center">
        <Node
          icon={BellRing}
          label="Alertmanager"
          sub="groups · routes"
          active
          slot={<Token tone="bad">TooManyErrors</Token>}
        />
      </div>
      <FlowArrow at="lg" flow active />
      <Col gap={2} align="stretch" className="mx-auto w-full max-w-[240px]">
        <Node icon={Smartphone} label="on-call" sub="paged" size="sm" status="bad" />
        <Node icon={MessageSquare} label="#checkout" sub="Slack" size="sm" />
      </Col>
    </div>
  );
}

export function Overview() {
  return (
    <Figure title="Prometheus in 60 seconds" steps={steps}>
      {(step) => (
        <div className="flex min-h-[340px] items-center justify-center">
          {step === 0 ? (
            <Pull />
          ) : step === 1 ? (
            <Answer />
          ) : step === 2 ? (
            <Series />
          ) : step === 3 ? (
            <Storage />
          ) : step === 4 ? (
            <Query />
          ) : step === 5 ? (
            <Rule />
          ) : (
            <Everything />
          )}
        </div>
      )}
    </Figure>
  );
}
