import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Activity, ScrollText, ShoppingCart, Waypoints } from 'lucide-react';
import {
  Arrow,
  Chip,
  CodeTabs,
  Controls,
  Deeper,
  Figure,
  InProduction,
  Lead,
  LineChart,
  Meter,
  Node,
  Note,
  Quiz,
  SceneLabel,
  Slider,
  Sparkline,
  Table,
  Takeaways,
  Term,
  Toggle,
  Warning,
  Waterfall,
  type WaterfallSpan,
} from '../../../learn';
import {
  ChartDots,
  EmptyState,
  LogList,
  Panel,
  SHORT_TRACE,
  TRACE_ID,
  commas,
  type ChartDot,
  type LogLineData,
} from '../figures/parts';

/* ------------------------------------------------------------------ */
/* The request used in every figure                                    */
/* ------------------------------------------------------------------ */

// One checkout that took 2.4 s: the fraud check timed out twice (800 ms each) before a
// third attempt worked.
const secs = (v: number) => (v === 0 ? '0' : v >= 1 ? `${+v.toFixed(2)} s` : `${Math.round(v * 1000)} ms`);

function traceSpans(opts: { services: boolean; focus: boolean }): WaterfallSpan[] {
  const { services, focus } = opts;
  const svc = (s: string) => (services ? s : undefined);
  const slow = focus ? 'active' : 'normal';
  return [
    { key: 'root', service: svc('checkout'), label: services ? 'POST /checkout' : 'checkout', start: 0, end: 2.4, tone: 'neutral' },
    { key: 'cart', service: svc('cart'), label: services ? 'GET /cart' : 'cart', start: 0.02, end: 0.09, depth: 1, tone: 'neutral' },
    {
      key: 'f1',
      service: svc('fraud'),
      label: services ? 'POST /score' : 'fraud',
      start: 0.1,
      end: 0.9,
      depth: 1,
      tone: 'warn',
      state: slow,
      note: 'timeout',
    },
    {
      key: 'f2',
      service: svc('fraud'),
      label: services ? 'POST /score' : 'fraud',
      start: 0.92,
      end: 1.72,
      depth: 1,
      tone: 'warn',
      state: slow,
      note: 'timeout',
    },
    { key: 'f3', service: svc('fraud'), label: services ? 'POST /score' : 'fraud', start: 1.74, end: 1.98, depth: 1, tone: 'neutral' },
    { key: 'pay', service: svc('payments'), label: services ? 'POST /charge' : 'payments', start: 2.0, end: 2.36, depth: 1, tone: 'neutral' },
  ];
}

/* ------------------------------------------------------------------ */
/* Figure 1: one checkout, three signals                               */
/* ------------------------------------------------------------------ */

const threeSteps = [
  <>
    A customer checks out. The request takes 2.4 s instead of the usual 0.3 s, because a fraud check times out twice
    before it succeeds.
  </>,
  <>
    As a <b>metric</b>, it becomes numbers: one more request, one more slow one. Tiny and cheap, but it can’t say which
    request.
  </>,
  <>
    As a <b>trace</b>, it becomes a timeline of <b>spans</b>, one per piece of work. The two slow fraud checks stand out
    at a glance.
  </>,
  <>
    As <b>logs</b>, it leaves timestamped lines in the code’s own words, with details like the order ID and the
    timeout.
  </>,
  <>
    One request, three views. The metric says <b>something</b> is slow, the trace says <b>where</b>, and the logs say{' '}
    <b>why</b>.
  </>,
];

// Requests per minute over the last 15 minutes.
const RATE_15M = [812, 795, 806, 821, 788, 803, 815, 798, 809, 792, 818, 805, 811, 799, 807];

function Verdict({ show, children }: { show: boolean; children: React.ReactNode }) {
  return (
    <motion.div
      initial={false}
      animate={{ opacity: show ? 1 : 0 }}
      transition={{ duration: 0.3 }}
      className="rich mt-2.5 border-t border-line pt-2 text-[12.5px] leading-snug text-ink-2"
      aria-hidden={!show}
    >
      {children}
    </motion.div>
  );
}

function OneRequestThreeSignals() {
  return (
    <Figure title="One checkout, three signals" steps={threeSteps}>
      {(step) => {
        const summary = step === 4;
        const logLines: LogLineData[] = [
          { key: 'a', time: '14:02:07', level: 'INFO', msg: 'checkout started, order 7731' },
          { key: 'b', time: '14:02:07', level: 'WARN', msg: 'fraud check timed out after 800 ms (1/3)', state: step === 3 ? 'active' : 'normal' },
          { key: 'c', time: '14:02:08', level: 'WARN', msg: 'fraud check timed out after 800 ms (2/3)', state: step === 3 ? 'active' : 'normal' },
          { key: 'd', time: '14:02:09', level: 'INFO', msg: 'order 7731 paid in 2.4 s' },
        ];
        return (
          <div className="mx-auto max-w-[980px]">
            <div className="flex justify-center">
              <Node icon={ShoppingCart} label="POST /checkout" sub="order 7731 · 2.4 s" active={step === 0} />
            </div>
            <div className="my-2 flex justify-center">
              <Arrow dir="down" length={30} flow={step >= 1 && step <= 3} active={step >= 1} />
            </div>
            <div className="grid gap-4 lg:grid-cols-3">
              <Panel icon={Activity} title="metric" meta="checkout" active={step === 1} dim={step === 0}>
                <div className="flex flex-col items-center gap-1">
                  <Sparkline points={RATE_15M} tone="accent" width={220} height={40} min={0} max={1200} />
                  <span className="font-mono text-[10px] text-ink-4">requests per minute · last 15 min</span>
                </div>
                <div className="mt-2 grid gap-1 font-mono text-[11.5px]">
                  {[
                    { k: 'requests_total', a: 48211 },
                    { k: 'slow_requests_total', a: 1671 },
                  ].map((r) => (
                    <div key={r.k} className="flex items-center justify-between gap-2">
                      <span className="truncate text-ink-3">{r.k}</span>
                      <span className="flex items-center gap-1.5">
                        {step === 1 && <Chip tone="accent">+1</Chip>}
                        <span className="tabular text-ink">{commas(step >= 1 ? r.a + 1 : r.a)}</span>
                      </span>
                    </div>
                  ))}
                </div>
                <Verdict show={summary}>
                  <b>What:</b> one more slow checkout, but not which one.
                </Verdict>
              </Panel>

              <Panel
                icon={Waypoints}
                title="trace"
                meta={`${SHORT_TRACE} · 2.4 s`}
                active={step === 2}
                dim={step < 2}
                bodyClassName="px-2.5 pb-3 pt-1"
              >
                <Waterfall spans={traceSpans({ services: false, focus: step === 2 })} total={2.4} ticks={2} labelWidth="34%" format={secs} />
                <Verdict show={summary}>
                  <b>Where:</b> two fraud checks, 1.6 s lost.
                </Verdict>
              </Panel>

              <Panel icon={ScrollText} title="logs" meta="checkout" active={step === 3} dim={step < 3} bodyClassName="px-1.5 pb-3 pt-2">
                <LogList lines={logLines} wrap />
                <div className="px-1.5">
                  <Verdict show={summary}>
                    <b>Why:</b> the fraud service didn’t answer within 800 ms.
                  </Verdict>
                </div>
              </Panel>
            </div>
          </div>
        );
      }}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 2: what each signal costs                                    */
/* ------------------------------------------------------------------ */

// Raw data per day, before compression. Rough but realistic assumptions:
const METRIC_SERIES = 1000; // time series exported by the service
const SCRAPE_SECONDS = 15;
const BYTES_PER_SAMPLE = 16; // timestamp + value
const LOG_LINES = 5;
const BYTES_PER_LINE = 300;
const SPANS = 8;
const BYTES_PER_SPAN = 400;
const DAY = 86400;

function bytes(n: number): string {
  const units = ['B', 'KB', 'MB', 'GB', 'TB', 'PB'];
  let i = 0;
  let v = n;
  while (v >= 1000 && i < units.length - 1) {
    v /= 1000;
    i++;
  }
  return `${v >= 100 ? Math.round(v) : +v.toFixed(1)} ${units[i]}`;
}

const sig2 = (n: number) => {
  if (n < 100) return Math.round(n);
  const p = Math.pow(10, Math.floor(Math.log10(n)) - 1);
  return Math.round(n / p) * p;
};

function SignalCost() {
  const [exp, setExp] = useState(2);
  const [sampled, setSampled] = useState(false);
  const rps = sig2(Math.pow(10, exp));
  const metrics = METRIC_SERIES * (DAY / SCRAPE_SECONDS) * BYTES_PER_SAMPLE;
  const logs = rps * DAY * LOG_LINES * BYTES_PER_LINE;
  const traces = rps * DAY * SPANS * BYTES_PER_SPAN * (sampled ? 0.1 : 1);
  // Log scale from 10 MB to 10 TB, so a 1,000× difference still fits on screen.
  const scale = (b: number) => Math.max(0, Math.min(6, Math.log10(b) - 7));

  const rows = [
    { key: 'm', icon: Activity, name: 'Metrics', sub: 'totals only, no single request', value: metrics, tone: 'ok' as const },
    { key: 'l', icon: ScrollText, name: 'Logs', sub: '5 lines for every request', value: logs, tone: 'accent' as const },
    {
      key: 't',
      icon: Waypoints,
      name: 'Traces',
      sub: sampled ? '1 request in 10, every span' : 'every request, every span',
      value: traces,
      tone: 'accent' as const,
    },
  ];

  return (
    <Figure
      title="What does each signal cost per day?"
      kind="play"
      onReset={() => {
        setExp(2);
        setSampled(false);
      }}
      controls={
        <Controls>
          <Slider
            label="Traffic"
            value={exp}
            min={1}
            max={4}
            step={0.25}
            onChange={setExp}
            format={() => `${commas(rps)} requests/s`}
          />
          <Toggle label="Keep 1 trace in 10 (sampling)" checked={sampled} onChange={setSampled} />
        </Controls>
      }
    >
      <div className="mx-auto grid max-w-[680px] gap-5">
        {rows.map((r) => {
          const Icon = r.icon;
          return (
            <div key={r.key} className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-x-4 gap-y-2">
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-surface-2 text-ink-2">
                  <Icon className="size-4" />
                </span>
                <span className="min-w-0">
                  <span className="block text-[14px] font-semibold text-ink">{r.name}</span>
                  <span className="block text-[12px] leading-snug text-ink-3">{r.sub}</span>
                </span>
              </div>
              <div className="tabular text-right text-[22px] font-semibold leading-none tracking-[-0.02em] text-ink">
                {bytes(r.value)}
                <span className="ml-1 text-[12px] font-medium tracking-normal text-ink-3">/ day</span>
              </div>
              <div className="col-span-2">
                <Meter value={scale(r.value)} max={6} tone={r.tone} height={10} />
              </div>
            </div>
          );
        })}
        <div className="-mt-2 flex justify-between font-mono text-[10px] text-ink-4">
          <span>10 MB</span>
          <span>1 GB</span>
          <span>100 GB</span>
          <span>10 TB</span>
        </div>
        <SceneLabel className="!mt-0 !text-[13.5px]">
          At {commas(rps)} requests a second, logs and traces add up to <b>{commas((logs + traces) / metrics)}×</b> the
          metrics. Drag the slider: the metrics don’t grow at all, because they count requests instead of storing them.
        </SceneLabel>
        <p className="text-center text-[11.5px] leading-snug text-ink-4">
          Raw size before compression. Assumes {commas(METRIC_SERIES)} metric series sampled every {SCRAPE_SECONDS} s,{' '}
          {LOG_LINES} log lines of {BYTES_PER_LINE} bytes and {SPANS} spans of {BYTES_PER_SPAN} bytes per request. The bar
          scale grows 10× per step.
        </p>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 3: follow one trace ID                                       */
/* ------------------------------------------------------------------ */

const followSteps = [
  <>
    Checkout’s p99 latency jumps at 14:02. That is all a metric can say: something got slow, and roughly when.
  </>,
  <>
    Many metric backends keep <b>exemplars</b>: a few real requests pinned to the graph, each with its <b>trace ID</b>.
    Pick one from the spike.
  </>,
  <>
    The <b>trace</b> with that ID shows where the 2.4 s went: two calls to the fraud service timed out at 800 ms before
    a third one worked.
  </>,
  <>
    Now the logs. Your log store holds lines from every request and every service at once, all mixed together…
  </>,
  <>
    …so filter by the same <b>trace_id</b>. Seven lines from three services remain, and the fraud service says{' '}
    <b>why</b>: it was reloading its model.
  </>,
];

// p99 latency, one point a minute from 13:46 to 14:15 (seconds).
const P99 = [
  0.33, 0.31, 0.35, 0.32, 0.3, 0.34, 0.33, 0.31, 0.32, 0.35, 0.33, 0.3, 0.32, 0.34, 0.31, 0.33, 2.12, 2.41, 2.36, 2.29,
  2.44, 2.38, 2.31, 2.4, 2.35, 0.42, 0.34, 0.32, 0.33, 0.31,
];
const P99_H = 120;

const ALL_LOGS: LogLineData[] = [
  { key: 'l1', time: '14:02:07', service: 'checkout', level: 'INFO', msg: 'checkout started, order 7731', trace: '4bf92f' },
  { key: 'l2', time: '14:02:07', service: 'cart', level: 'INFO', msg: 'cart loaded, 3 items', trace: '9e1c04' },
  { key: 'l3', time: '14:02:07', service: 'fraud', level: 'WARN', msg: 'reloading model, request queued', trace: '4bf92f' },
  { key: 'l4', time: '14:02:07', service: 'checkout', level: 'INFO', msg: 'checkout started, order 7732', trace: 'a3f7c2' },
  { key: 'l5', time: '14:02:07', service: 'checkout', level: 'WARN', msg: 'fraud check timed out (1/3)', trace: '4bf92f' },
  { key: 'l6', time: '14:02:08', service: 'payments', level: 'INFO', msg: 'charge ok, order 7729', trace: '9e1c04' },
  { key: 'l7', time: '14:02:08', service: 'checkout', level: 'WARN', msg: 'fraud check timed out (2/3)', trace: '4bf92f' },
  { key: 'l8', time: '14:02:08', service: 'checkout', level: 'WARN', msg: 'fraud check timed out (1/3)', trace: 'a3f7c2' },
  { key: 'l9', time: '14:02:09', service: 'fraud', level: 'INFO', msg: 'scored order 7731: low risk', trace: '4bf92f' },
  { key: 'l10', time: '14:02:09', service: 'payments', level: 'INFO', msg: 'charge ok, order 7731', trace: '4bf92f' },
  { key: 'l11', time: '14:02:09', service: 'checkout', level: 'INFO', msg: 'order 7731 paid in 2.4 s', trace: '4bf92f' },
];

function FollowTheTraceId() {
  return (
    <Figure title="Follow one trace ID" steps={followSteps}>
      {(step) => {
        const dots: ChartDot[] =
          step >= 1
            ? [
                { key: 'x1', index: 5, value: 0.34 },
                { key: 'x2', index: 12, value: 0.31 },
                { key: 'x3', index: 16, value: 2.4, active: true, label: step === 1 ? `trace ${SHORT_TRACE}` : undefined },
                { key: 'x4', index: 23, value: 1.9 },
                { key: 'x5', index: 27, value: 0.29 },
              ]
            : [];
        const filtered = step === 4;
        const lines = (filtered ? ALL_LOGS.filter((l) => l.trace === '4bf92f') : ALL_LOGS).map((l) => ({
          ...l,
          state: filtered && l.key === 'l3' ? ('active' as const) : ('normal' as const),
        }));
        return (
          <div className="grid gap-4 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
            <div className="grid content-start gap-4">
              <Panel
                icon={Activity}
                title="metric"
                meta="checkout · p99 latency"
                active={step <= 1}
                bodyClassName="px-3 pb-2 pt-4"
              >
                <div className="relative">
                  <LineChart
                    series={[{ key: 'p99', points: P99, tone: 'accent', area: true }]}
                    yMax={3}
                    yTicks={[0, 1, 2, 3]}
                    yFormat={(v) => (v === 0 ? '0' : `${v}s`)}
                    height={P99_H}
                    legend={false}
                    xLabels={['13:46', '14:00', '14:15']}
                  />
                  <ChartDots dots={dots} count={P99.length} yMax={3} height={P99_H} />
                </div>
              </Panel>
              <Panel
                icon={Waypoints}
                title="trace"
                meta={step >= 2 ? `${SHORT_TRACE} · 2.4 s` : undefined}
                active={step === 2}
                dim={step < 2}
                bodyClassName="px-2.5 pb-2 pt-1"
              >
                {step >= 2 ? (
                  <Waterfall spans={traceSpans({ services: true, focus: step === 2 })} total={2.4} ticks={4} labelWidth="46%" format={secs} />
                ) : (
                  <EmptyState className="h-[206px]">pick an exemplar on the graph</EmptyState>
                )}
              </Panel>
            </div>
            <Panel
              icon={ScrollText}
              title="logs"
              meta={
                step === 4 ? (
                  <Chip tone="accent">trace_id = {SHORT_TRACE}</Chip>
                ) : step === 3 ? (
                  'all services · 14:02'
                ) : undefined
              }
              active={step >= 3}
              dim={step < 3}
              bodyClassName="px-1.5 py-2"
            >
              {step >= 3 ? (
                <LogList lines={lines} wrap />
              ) : (
                <EmptyState className="h-[240px]">search the logs</EmptyState>
              )}
            </Panel>
          </div>
        );
      }}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Code                                                                */
/* ------------------------------------------------------------------ */

const CODE_TS = `import pino from 'pino';
import { trace } from '@opentelemetry/api';

const logger = pino({
  base: { service: 'checkout' },
  formatters: { level: (label) => ({ level: label }) },
  timestamp: pino.stdTimeFunctions.isoTime,
});

// Inside a request handler, while OpenTelemetry has a span open:
const ctx = trace.getActiveSpan()?.spanContext();

logger.warn(
  { order_id: 7731, attempt: 1, trace_id: ctx?.traceId, span_id: ctx?.spanId },
  'fraud check timed out after 800 ms',
);`;

const CODE_LOG = `{
  "level": "warn",
  "time": "2026-03-14T14:02:07.951Z",
  "service": "checkout",
  "order_id": 7731,
  "attempt": 1,
  "trace_id": "${TRACE_ID}",
  "span_id": "00f067aa0ba902b7",
  "msg": "fraud check timed out after 800 ms"
}`;

const CODE_EXEMPLAR = `# One bucket of a latency histogram, in OpenMetrics text format.
# After the "#": an exemplar, i.e. one real request that landed in this bucket.
http_request_duration_seconds_bucket{le="2.5"} 1437 # {trace_id="${TRACE_ID}"} 2.41 1773496929.46`;

/* ------------------------------------------------------------------ */
/* The lesson                                                          */
/* ------------------------------------------------------------------ */

export default function Signals() {
  return (
    <>
      <Lead>
        A running system can describe itself in three main ways: with numbers, with records of what happened and with
        the path each request took. Each answers a different question at a different price, and the real power comes
        from linking them together.
      </Lead>

      <h2>One request, three signals</h2>
      <p>
        These three kinds of data are called <b>signals</b>, and together they are known as{' '}
        <Term def="Data a system sends out about itself so you can see what it is doing: metrics, logs, traces and profiles.">
          telemetry
        </Term>
        :
      </p>
      <ul>
        <li>
          A <b>metric</b> is a number measured over time: requests per second, p99 latency, memory in use. It adds up
          many events into one value.
        </li>
        <li>
          A <b>log</b> is a timestamped record of one event, written by your code: “fraud check timed out after 800 ms”.
        </li>
        <li>
          A <b>trace</b> follows one request through every service it touches. It is a tree of{' '}
          <Term def="One timed piece of work inside a trace, such as an HTTP call or a database query. Each span records its start, its duration, its parent and any attributes you add.">
            spans
          </Term>
          , one for each piece of work, with a start time and a duration.
        </li>
      </ul>
      <p>Here is what one slow checkout looks like through each of them.</p>

      <OneRequestThreeSignals />

      <p>
        The metric is the cheapest and the least detailed: it can tell you that 3% of checkouts are slow, but not which
        ones. The trace is the best map: it shows which service ate the time. The logs carry the reasons, in words a
        developer chose when writing the code.
      </p>

      <h2>What each one costs</h2>
      <p>
        Detail is not free. A metric is a counter or a histogram that your service keeps in memory and reports every few
        seconds. Ten requests or ten thousand, it is the same handful of numbers. Logs and traces are different: every
        request adds more of them. Drag the traffic up and watch.
      </p>

      <SignalCost />

      <p>
        That is why teams keep logs lean and{' '}
        <Term def="Keeping only some traces. Head sampling decides at the start of a request (for example, keep 1 in 10). Tail sampling waits until the trace is finished, so it can keep every slow or failed one.">
          sample
        </Term>{' '}
        traces at high traffic: they keep, say, one request in ten, plus every request that failed or was slow. Metrics
        can stay on for everything, all the time.
      </p>

      <Table
        head={['Signal', 'What it is', 'Best answers', 'Cost grows with']}
        rows={[
          ['Metrics', 'Numbers over time', 'Is something wrong? How much? Since when?', 'Number of series, not traffic'],
          ['Traces', 'One request’s path, as timed spans', 'Where did the time go? Which service failed?', 'Traffic (so you sample)'],
          ['Logs', 'Timestamped records of events', 'Why did it happen? What exactly was the error?', 'Traffic × how chatty your code is'],
        ]}
      />

      <Note title="A fourth signal: profiles">
        A <b>profile</b> records which functions in your code are using CPU or memory, sampled continuously while the
        program runs. It answers a question the other three can’t: which function is burning the CPU.{' '}
        <Term def="An open standard, with libraries for most languages, for producing telemetry (traces, metrics, logs and profiles) and sending it to any compatible backend.">
          OpenTelemetry
        </Term>{' '}
        added profiles as its fourth signal; it entered public alpha in 2026.
      </Note>

      <h2>The trace ID ties it all together</h2>
      <p>
        Every trace gets a{' '}
        <Term def="A random 128-bit ID, written as 32 hex characters, shared by every span of one request. Services pass it to each other in the traceparent HTTP header.">
          trace ID
        </Term>
        , and every service the request passes through learns it. If your code also writes that ID into each log line,
        and your metrics keep a few example trace IDs next to their numbers, you can hop from one signal to the next in
        seconds. Those example IDs on a metric are called{' '}
        <Term def="A sample request attached to a metric value, identified by its trace ID, so a graph can link to a real example of what it is counting.">
          exemplars
        </Term>
        .
      </p>

      <FollowTheTraceId />

      <p>
        Without the shared ID, that investigation is a search through millions of log lines for anything that looks
        related, guessing by timestamp. With it, it is three clicks. You don’t even need to add it by hand: OpenTelemetry
        integrations for most logging libraries can inject it for you. The manual version shows what happens:
      </p>

      <CodeTabs
        tabs={[
          { label: 'Node.js: log with the trace ID', lang: 'ts', code: CODE_TS, highlight: [11, 14] },
          { label: 'the line it writes (formatted)', lang: 'json', code: CODE_LOG, highlight: [7, 8] },
          { label: 'a metric with an exemplar', lang: 'text', code: CODE_EXEMPLAR, highlight: [3] },
        ]}
      />

      <Warning title="Free-text logs can’t be joined">
        A line like <code>Payment failed for user 81723 after retry</code> is easy to write and hard to use: to find it
        again you need a regular expression and luck. Write <b>structured logs</b> instead, as JSON or key=value pairs
        with consistent names like <code>user_id</code> and <code>trace_id</code>, so you can filter, group and join on
        any field.
      </Warning>

      <InProduction title="One place for all three">
        Correlation works best when one backend stores all the signals and understands trace IDs, so clicking an
        exemplar opens the trace and clicking a span opens its logs. Most teams send OpenTelemetry data to such a
        backend: Grafana’s stack (Prometheus or Mimir, Tempo and Loki) works this way, and so does OneUptime, the
        open-source platform behind this site.
      </InProduction>

      <Deeper title="Are there really three different things?">
        <p>
          Look closely and all three are views of the same thing: an <b>event</b>, something that happened at a moment,
          with details attached. A log line is an event. A span is an event with a duration and a parent. A metric is
          what you get when you count or summarise many events ahead of time and throw the individual ones away.
        </p>
        <p>
          That is why some teams now record one wide, structured event per request, or per span, with dozens of
          attributes, and derive metrics from it later. The trade-off is cost: events grow with traffic, while
          pre-computed metrics don’t.
        </p>
      </Deeper>

      <Quiz
        question="Users say checkout is slow, and your p99 latency graph confirms it. What is the fastest next step?"
        options={[
          'Search every log file for the word “slow”',
          'Open an example trace from the spike to see which service took the time',
          'Add more metrics and wait for it to happen again',
          'Restart the checkout service and watch the graph',
        ]}
        answer={1}
        explain="The metric told you that something is slow. A trace from the spike shows where the time went; then its trace ID takes you straight to the log lines that explain why."
      />

      <Takeaways
        items={[
          <>
            <b>Metrics</b> say something is wrong, <b>traces</b> say where, <b>logs</b> say why.
          </>,
          <>
            Metrics cost the same at any traffic; logs and traces grow with every request, so keep logs structured and
            lean, and sample traces.
          </>,
          <>
            Put the <b>trace ID</b> on every log line and keep exemplars on metrics, so you can jump from a spike to a
            trace to its logs in seconds.
          </>,
        ]}
      />
    </>
  );
}
