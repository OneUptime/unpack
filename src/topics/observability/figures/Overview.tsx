import React from 'react';
import {
  Activity,
  BellOff,
  BellRing,
  CreditCard,
  Database,
  Eye,
  Flame,
  LayoutDashboard,
  MessageSquare,
  ScrollText,
  Server,
  ShoppingCart,
  Smartphone,
  Waypoints,
} from 'lucide-react';
import {
  Arrow,
  Brick,
  Chip,
  Col,
  Figure,
  Group,
  Meter,
  Node,
  Row,
  SceneNote,
  Sparkline,
  StatusDot,
  Waterfall,
} from '../../../learn';
import { LogList, Panel, SHORT_TRACE } from './parts';

const steps = [
  <>
    In production you can’t pause your app or step through it with a debugger. All you can see is the data it{' '}
    <b>sends out</b> about itself.
  </>,
  <>
    <b>Monitoring</b> watches numbers you picked in advance, like error rate or CPU, and alerts when one crosses a line.
    It answers the questions you <b>predicted</b>.
  </>,
  <>
    But the worst problems are often ones nobody predicted. Every chart is green, yet checkout hangs for some
    customers. Which ones, and why?
  </>,
  <>
    <b>Observability</b> means that data is rich enough to answer <b>new</b> questions. It comes as{' '}
    <b>metrics</b>, <b>logs</b> and <b>traces</b>, with profiles joining them.
  </>,
  <>
    Every event carries <b>context</b>: region, app version, device. Group by any of it and the odd one out appears:{' '}
    <b>v5.2 in eu-west</b>.
  </>,
  <>
    The signals share a <b>trace ID</b>, so you can jump from the slow metric to one slow request’s trace, then to the
    log line that explains it.
  </>,
  <>
    Finally, <b>alert on what users feel</b>, like failed or slow checkouts, not on every CPU spike. Fewer pages, and
    each one matters.
  </>,
];

/* ------------------------------------------------------------------ */
/* Steps 1 and 4: production, from the outside                         */
/* ------------------------------------------------------------------ */

function Production({ emitting }: { emitting: boolean }) {
  return (
    <Row gap={4}>
      <Node icon={Smartphone} label="Customers" sub="800 checkouts/min" size="sm" />
      <Arrow flow />
      <Group label="production" icon={Server} className="w-full max-w-[210px]">
        <Col gap={1} align="stretch">
          <Node icon={ShoppingCart} label="checkout" size="sm" dim={!emitting} />
          <Arrow flow length={20} />
          <Node icon={CreditCard} label="payments" size="sm" dim={!emitting} />
          <Arrow flow length={20} />
          <Node icon={Database} label="database" size="sm" dim={!emitting} />
        </Col>
      </Group>
      <Arrow
        label={emitting ? 'telemetry' : 'only what it sends'}
        dashed={!emitting}
        flow={emitting}
        active={emitting}
      />
      {emitting ? (
        <Col gap={2} align="stretch">
          <Node icon={Activity} label="Metrics" sub="numbers over time" size="sm" active />
          <Node icon={ScrollText} label="Logs" sub="a record of each event" size="sm" active />
          <Node icon={Waypoints} label="Traces" sub="each request’s journey" size="sm" active />
          <Node icon={Flame} label="Profiles" sub="where CPU time goes" size="sm" ghost />
        </Col>
      ) : (
        <Node icon={Eye} label="You" sub="outside, looking in" active />
      )}
    </Row>
  );
}

/* ------------------------------------------------------------------ */
/* Steps 2 and 3: the dashboard you built in advance                   */
/* ------------------------------------------------------------------ */

const FLAT_A = [3, 4, 3, 3, 5, 3, 4, 3, 3, 4, 3, 3];
const FLAT_B = [3.4, 3.6, 3.3, 3.5, 3.7, 3.4, 3.5, 3.6, 3.4, 3.5, 3.3, 3.5];
const FLAT_C = [40, 42, 39, 44, 41, 40, 43, 41, 40, 42, 41, 41];

function Tile({ label, value, points, note }: { label: string; value: string; points: number[]; note?: string }) {
  return (
    <div className="min-w-0 rounded-xl border border-line-2 bg-surface p-2.5 shadow-xs">
      <div className="flex items-center justify-between gap-2 text-[11px] text-ink-3">
        <span className="leading-tight">{label}</span>
        <StatusDot status="ok" />
      </div>
      <div className="tabular mt-1 text-[19px] font-semibold leading-none tracking-[-0.02em] text-ink">{value}</div>
      <div className="mt-2 overflow-hidden">
        <Sparkline points={points} tone="ok" width={72} height={24} min={0} max={Math.max(...points) * 1.6} />
      </div>
      {note && <div className="mt-1 font-mono text-[10px] leading-tight text-ink-4">{note}</div>}
    </div>
  );
}

function Dashboard({ complaint }: { complaint: boolean }) {
  return (
    <Row gap={6}>
      <Group label="checkout dashboard" icon={LayoutDashboard} dashed={false} active={!complaint} className="w-full max-w-[400px]">
        <div className="grid grid-cols-3 gap-2">
          <Tile label="errors" value="0.3%" points={FLAT_A} />
          <Tile label="slow > 3 s" value="3.5%" points={FLAT_B} note="alert at 5%" />
          <Tile label="CPU" value="41%" points={FLAT_C} />
        </div>
        <div className="mt-3 flex items-center gap-2 text-[12px] text-ink-3">
          <StatusDot status="ok" /> All alerts quiet
        </div>
      </Group>
      {complaint && (
        <Col gap={3}>
          <SceneNote tone="bad" icon={MessageSquare}>
            “Checkout just spins and spins.”
          </SceneNote>
          <Node icon={Smartphone} label="Some customers" sub="which ones? why?" tone="bad" status="bad" active />
        </Col>
      )}
    </Row>
  );
}

/* ------------------------------------------------------------------ */
/* Step 5: slice by context                                            */
/* ------------------------------------------------------------------ */

const SLICES = [
  { key: 'eu52', label: 'eu-west · v5.2', value: 80, share: '3% of traffic' },
  { key: 'ap51', label: 'ap-south · v5.1', value: 3, share: '18%' },
  { key: 'ap52', label: 'ap-south · v5.2', value: 3, share: '2%' },
  { key: 'eu51', label: 'eu-west · v5.1', value: 0.8, share: '27%' },
  { key: 'us51', label: 'us-east · v5.1', value: 0.5, share: '45%' },
];

function Slice() {
  return (
    <div className="w-full max-w-[480px]">
      <div className="mb-4 flex flex-wrap items-center gap-1.5 text-[12.5px] text-ink-3">
        Slow checkouts, grouped by <Chip tone="accent">region</Chip>
        <Chip tone="accent">app_version</Chip>
      </div>
      <div className="grid gap-3.5">
        {SLICES.map((s) => (
          <Meter
            key={s.key}
            label={
              <span className="font-mono text-ink-2">
                {s.label} <span className="text-ink-4">· {s.share}</span>
              </span>
            }
            value={s.value}
            max={100}
            thresholds={{ warn: 5, bad: 20 }}
            format={(v) => `${v}% slow`}
          />
        ))}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Step 6: follow one trace ID                                         */
/* ------------------------------------------------------------------ */

const SPIKE = [0.3, 0.32, 0.29, 0.31, 0.3, 0.33, 0.31, 2.4, 6.8, 7.9, 7.6, 8.1];

function Correlate() {
  return (
    <Row gap={3}>
      <Panel icon={Activity} title="metric" meta="checkout p99" className="w-full max-w-[200px]">
        <div className="flex h-[96px] items-center justify-center">
          <Sparkline points={SPIKE} tone="accent" width={150} height={60} min={0} />
        </div>
      </Panel>
      <Arrow label="exemplar" flow active />
      <Panel icon={Waypoints} title="trace" meta={SHORT_TRACE} className="w-full max-w-[250px]" bodyClassName="px-2.5 pb-2 pt-1">
        <Waterfall
          total={8.4}
          ticks={2}
          layout="stacked"
          format={(v) => (v === 0 ? '0' : `${+v.toFixed(1)} s`)}
          spans={[
            { key: 'c', label: 'checkout', start: 0, end: 8.4, tone: 'neutral' },
            { key: 'p', label: 'payments', start: 0.1, end: 8.3, depth: 1, tone: 'neutral' },
            { key: 'b', label: 'bank-eu', start: 0.2, end: 8.1, depth: 2, tone: 'bad', state: 'active' },
          ]}
        />
      </Panel>
      <Arrow label="trace_id" flow active />
      <Panel icon={ScrollText} title="logs" meta={SHORT_TRACE} className="w-full max-w-[220px]" bodyClassName="px-1.5 py-2">
        <LogList
          wrap
          lines={[
            { key: 'a', level: 'INFO', msg: 'v5.2 flow: card via bank-eu' },
            { key: 'b', level: 'WARN', msg: 'bank-eu replied after 7.9 s', state: 'active' },
          ]}
        />
      </Panel>
    </Row>
  );
}

/* ------------------------------------------------------------------ */
/* Step 7: page on symptoms                                            */
/* ------------------------------------------------------------------ */

function Alerting() {
  return (
    <Row gap={6}>
      <Group label="causes: graph them" icon={LayoutDashboard} className="w-full max-w-[230px]">
        <Col gap={2} align="stretch">
          <Brick icon={BellOff} label="CPU 92% on pod-7" size="sm" state="dim" />
          <Brick icon={BellOff} label="disk 78% full" size="sm" state="dim" />
          <Brick icon={BellOff} label="pod restarted" size="sm" state="dim" />
        </Col>
      </Group>
      <Col gap={1}>
        <Node icon={BellRing} label="Checkout failing" sub="6% of customers · 10 min" tone="bad" status="bad" active />
        <Arrow dir="down" label="page" flow length={34} />
        <Node icon={Smartphone} label="On-call engineer" sub="woken for a real reason" />
      </Col>
    </Row>
  );
}

export function Overview() {
  return (
    <Figure title="Observability in 60 seconds" steps={steps}>
      {(step) => (
        <div className="flex min-h-[320px] items-center justify-center">
          {step === 0 || step === 3 ? (
            <Production emitting={step === 3} />
          ) : step <= 2 ? (
            <Dashboard complaint={step === 2} />
          ) : step === 4 ? (
            <Slice />
          ) : step === 5 ? (
            <Correlate />
          ) : (
            <Alerting />
          )}
        </div>
      )}
    </Figure>
  );
}
