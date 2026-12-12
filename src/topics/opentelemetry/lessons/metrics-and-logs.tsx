import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Activity, ArrowRight, CodeXml, Cpu, ScrollText, Send, Waypoints, type LucideIcon } from 'lucide-react';
import {
  Arrow,
  BarChart,
  Chip,
  CodeCard,
  CodeTabs,
  Controls,
  Deeper,
  Figure,
  Group,
  InProduction,
  KV,
  Lead,
  LineChart,
  Note,
  Quiz,
  SceneLabel,
  Table,
  Takeaways,
  Term,
  Toggle,
  TONES,
  Warning,
  Waterfall,
  yAxisGutter,
  type WaterfallSpan,
} from '../../../learn';

const commas = (n: number) => Math.round(n).toLocaleString('en-US');
const secs = (v: number) => (v === 0 ? '0' : `${+v.toFixed(2)} s`);

/* ------------------------------------------------------------------ */
/* Figure 1: what the SDK does with each measurement                   */
/* ------------------------------------------------------------------ */

const BUCKETS = ['≤0.1', '≤0.25', '≤0.5', '≤1', '≤2.5', '>2.5'];

interface Agg {
  counts: number[];
  /** Sum of all recorded values, in seconds. */
  sum: number;
}

const countOf = (a: Agg) => a.counts.reduce((n, c) => n + c, 0);
const fmtSum = (v: number) => (v >= 100 ? `${commas(v)} s` : `${+v.toFixed(v < 1 ? 3 : 1)} s`);

// What the SDK holds for each series, step by step.
const PRO: (Agg | null)[] = [
  null,
  { counts: [0, 1, 0, 0, 0, 0], sum: 0.182 },
  { counts: [588, 2312, 873, 236, 61, 10], sum: 1022 },
  { counts: [588, 2312, 873, 236, 61, 10], sum: 1022 },
  { counts: [661, 2598, 981, 265, 69, 11], sum: 1149 },
];
const ENTERPRISE: (Agg | null)[] = [
  null,
  null,
  null,
  { counts: [0, 0, 0, 1, 0, 0], sum: 0.64 },
  { counts: [2, 9, 16, 11, 3, 0], sum: 19.4 },
];
const EXPORTED = countOf(PRO[4]!) + countOf(ENTERPRISE[4]!);

const FEED: { key: string; value: string; tier: string }[][] = [
  [{ key: 'a', value: '0.182 s', tier: 'pro' }],
  [{ key: 'a', value: '0.182 s', tier: 'pro' }],
  [
    { key: 'b', value: '0.211 s', tier: 'pro' },
    { key: 'c', value: '0.097 s', tier: 'pro' },
    { key: 'd', value: '0.164 s', tier: 'pro' },
    { key: 'e', value: '0.420 s', tier: 'pro' },
  ],
  [{ key: 'f', value: '0.640 s', tier: 'enterprise' }],
  [],
];

const aggSteps = [
  <>
    Each checkout calls <code>duration.record()</code> with its time in seconds and{' '}
    <code>app.customer.tier="pro"</code>. The call returns at once. Nothing has left the process.
  </>,
  <>
    The SDK finds the <b>series</b> for those exact attributes, creating it if needed. The value lands in the 0.1–0.25 s
    bucket and is added to the count and sum.
  </>,
  <>
    Thousands more checkouts arrive. Each one only bumps a few numbers, so the series stays the same size however busy
    the service gets.
  </>,
  <>
    An enterprise customer checks out: a <b>new attribute value</b>, so the SDK starts a second series with its own
    buckets. Memory grows with series, not with traffic.
  </>,
  <>
    After 60 s the <b>reader</b> collects every series, and the exporter sends <b>one data point per series</b> over
    OTLP: 2 data points for {commas(EXPORTED)} checkouts.
  </>,
];

function SeriesCard({ tier, agg, fresh, highlight }: { tier: string; agg: Agg | null; fresh: boolean; highlight?: number }) {
  if (!agg) {
    return (
      <div className="grid min-h-[156px] place-items-center rounded-xl border border-dashed border-line-2 px-3 text-center font-mono text-[11px] text-ink-4">
        no series for {tier} yet
      </div>
    );
  }
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      className={[
        'min-w-0 rounded-xl border bg-surface p-3 transition-[border-color,box-shadow] duration-300',
        fresh ? `${TONES.accent.border} ${TONES.accent.ring}` : 'border-line-2 shadow-xs',
      ].join(' ')}
    >
      <div className="mb-2 truncate font-mono text-[11px] text-ink-3">
        app.customer.tier=<span className="font-semibold text-ink">{tier}</span>
      </div>
      <BarChart
        height={60}
        max={Math.max(1, ...agg.counts)}
        format={(v) => (v ? commas(v) : '')}
        bars={BUCKETS.map((label, i) => ({ key: label, label, value: agg.counts[i], highlight: i === highlight }))}
      />
      <div className="mt-2 flex justify-between gap-2 font-mono text-[11px] text-ink-3">
        <span>
          count <b className="tabular font-semibold text-ink">{commas(countOf(agg))}</b>
        </span>
        <span>
          sum <b className="tabular font-semibold text-ink">{fmtSum(agg.sum)}</b>
        </span>
      </div>
    </motion.div>
  );
}

function ExportedPoints({ sent }: { sent: boolean }) {
  if (!sent) {
    return (
      <div className="grid min-h-[72px] place-items-center rounded-xl border border-dashed border-line-2 px-3 text-center font-mono text-[11px] text-ink-4">
        nothing sent yet: the reader collects once a minute
      </div>
    );
  }
  const points = [
    { tier: 'pro', agg: PRO[4]! },
    { tier: 'enterprise', agg: ENTERPRISE[4]! },
  ];
  return (
    <div className="grid min-h-[72px] content-center gap-1.5">
      {points.map((p, i) => (
        <motion.div
          key={p.tier}
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: i * 0.12 }}
          className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 rounded-lg bg-accent-soft px-3 py-1.5 font-mono text-[11px]"
        >
          <span className="min-w-0 text-ink">
            app.checkout.duration <span className="text-accent-ink">{`{app.customer.tier=${p.tier}}`}</span>
          </span>
          <span className="tabular text-ink-2">
            count {commas(countOf(p.agg))} · sum {fmtSum(p.agg.sum)}
          </span>
        </motion.div>
      ))}
    </div>
  );
}

function AggregationFigure() {
  return (
    <Figure title="What the SDK does with each measurement" steps={aggSteps}>
      {(step) => {
        const series = (PRO[step] ? 1 : 0) + (ENTERPRISE[step] ? 1 : 0);
        return (
          <div className="mx-auto grid max-w-[660px]">
            <Group label="your code" icon={CodeXml} dashed={false} active={step === 0}>
              <div className="font-mono text-[11.5px] text-ink-3">duration.record(seconds, attributes)</div>
              <div className="mt-2 flex min-h-[24px] flex-wrap items-center gap-1.5">
                {FEED[step].map((m, i) => (
                  <Chip key={m.key} tone={i === 0 && (step === 0 || step === 3) ? 'accent' : 'neutral'}>
                    {m.value} · {m.tier}
                  </Chip>
                ))}
                {step === 2 && <span className="font-mono text-[11px] text-ink-4">+ 4,075 more</span>}
                {step === 4 && (
                  <span className="font-mono text-[11px] text-ink-4">{commas(EXPORTED)} measurements this minute</span>
                )}
              </div>
            </Group>

            <div className="flex justify-center py-1.5">
              <Arrow dir="down" length={30} flow={step <= 3} active={step <= 3} />
            </div>

            <Group label="SDK memory" icon={Cpu} dashed={false} active={step >= 1 && step <= 3}>
              <div className="grid gap-3 sm:grid-cols-2">
                <SeriesCard tier="pro" agg={PRO[step]} fresh={step === 1} highlight={step === 1 ? 1 : undefined} />
                <SeriesCard
                  tier="enterprise"
                  agg={ENTERPRISE[step]}
                  fresh={step === 3}
                  highlight={step === 3 ? 3 : undefined}
                />
              </div>
              <div className="mt-3 font-mono text-[11px] text-ink-3">
                {series === 0 ? 'nothing in memory yet' : `${series} series in memory`}
              </div>
            </Group>

            <div className="flex justify-center py-1.5">
              <Arrow dir="down" length={30} label="every 60 s" flow={step === 4} active={step === 4} />
            </div>

            <Group label="exported over OTLP" icon={Send} dashed={false} active={step === 4}>
              <ExportedPoints sent={step === 4} />
            </Group>
          </div>
        );
      }}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 2: one log call, through the bridge                          */
/* ------------------------------------------------------------------ */

const PAYMENTS_PY = `log = logging.getLogger("payments")

@app.post("/charge")
def charge(req: ChargeRequest):
    try:
        return gateway.charge(req)
    except GatewayTimeout:
        log.error("card network timeout",
            extra={"order_id": req.order_id})
        raise`;

const bridgeSteps = [
  <>
    Inside the <code>POST /charge</code> span, the code logs with Python’s standard <code>logging</code> module,
    exactly as it did before OpenTelemetry.
  </>,
  <>
    <code>logging</code> builds its usual record and hands it to every handler. OpenTelemetry’s instrumentation
    installed one of them: the <b>bridge</b>.
  </>,
  <>
    The bridge maps it to an OpenTelemetry <b>log record</b>: timestamp, severity (ERROR is 17 on a 1–24 scale), the
    message as the body, extra fields as attributes.
  </>,
  <>
    It reads the <b>active span</b>, still open around this code, and copies its <code>trace_id</code> and{' '}
    <code>span_id</code> onto the record.
  </>,
  <>
    The SDK adds the <b>resource</b>, the same <code>service.name</code> as every span and metric from this process,
    then batches records and exports them over OTLP.
  </>,
  <>
    The backend files the line under its span. From the trace you see what was logged; from the log line, one click
    opens the whole trace.
  </>,
];

const STAGES = ['your code', 'logging', 'bridge', 'SDK', 'backend'];
const STAGE_AT = [0, 1, 2, 2, 3, 4];

function StageStrip({ step }: { step: number }) {
  return (
    <div className="mb-3 flex flex-wrap items-center gap-1">
      {STAGES.map((s, i) => (
        <React.Fragment key={s}>
          {i > 0 && <ArrowRight className="size-3 text-ink-4" />}
          <Chip tone={STAGE_AT[step] === i ? 'accent' : 'neutral'} solid={STAGE_AT[step] === i}>
            {s}
          </Chip>
        </React.Fragment>
      ))}
    </div>
  );
}

function RecordView({ step }: { step: number }) {
  if (step === 0) {
    return (
      <div className="grid min-h-[200px] place-items-center rounded-xl border border-dashed border-line-2 px-3 text-center font-mono text-[11px] text-ink-4">
        no record yet
      </div>
    );
  }
  if (step === 1) {
    return (
      <>
        <div className="eyebrow mb-2 !text-[10.5px] text-ink-3">Python LogRecord</div>
        <KV
          rows={[
            ['levelname', 'ERROR'],
            ['msg', 'card network timeout'],
            ['order_id', 'ord_8f2k1'],
            ['created', '1773480413.392'],
          ]}
        />
      </>
    );
  }
  const rows: [React.ReactNode, React.ReactNode][] = [
    ['timestamp', '09:26:53.392'],
    ['severity', 'ERROR (17)'],
    ['body', 'card network timeout'],
    ['attributes', 'order_id=ord_8f2k1'],
  ];
  if (step >= 3) rows.push(['trace_id', '4bf92f…4736'], ['span_id', '7a0858…c6d2']);
  if (step >= 4)
    rows.push([
      'resource',
      <span key="r" className="flex flex-col">
        <span>service.name=payments</span>
        <span>service.version=2.3.0</span>
      </span>,
    ]);
  const highlight = step === 2 ? [0, 1, 2, 3] : step === 3 || step === 5 ? [4, 5] : step === 4 ? [6] : [];
  return (
    <>
      <div className="eyebrow mb-2 !text-[10.5px] text-ink-3">OpenTelemetry log record</div>
      <KV rows={rows} highlight={highlight} />
    </>
  );
}

function bridgeTrace(step: number): WaterfallSpan[] {
  const focus = step === 0 || step === 3 || step === 5;
  return [
    { key: 'checkout', service: 'checkout', label: 'POST /checkout', start: 0, end: 420, tone: 'neutral' },
    { key: 'cart', service: 'checkout', label: 'SELECT cart', start: 25, end: 60, depth: 1, tone: 'neutral' },
    {
      key: 'charge',
      service: 'payments',
      label: 'POST /charge',
      start: 80,
      end: 400,
      depth: 1,
      tone: step === 5 ? 'bad' : 'accent',
      state: focus ? 'active' : 'normal',
      note: step === 5 ? '1 log · ERROR' : undefined,
    },
  ];
}

function BridgeFigure() {
  return (
    <Figure title="One log call, through the bridge" steps={bridgeSteps}>
      {(step) => (
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <div className="grid min-w-0 gap-4">
            <CodeCard title="payments.py" lang="python" code={PAYMENTS_PY} highlight={step <= 1 ? [8, 9] : []} />
            <motion.div
              initial={false}
              animate={{ opacity: step === 0 || step === 3 || step === 5 ? 1 : 0.4 }}
              className="rounded-2xl border border-line-2 bg-surface px-3 pb-2 pt-2.5"
            >
              <div className="flex items-center gap-1.5 font-mono text-[10.5px] font-medium uppercase tracking-[0.08em] text-ink-3">
                <Waypoints className="size-3.5" /> trace 4bf92f…
              </div>
              <Waterfall spans={bridgeTrace(step)} total={420} ticks={2} layout="stacked" format={(v) => `${v} ms`} />
            </motion.div>
          </div>
          <div className="min-h-[300px] min-w-0">
            <StageStrip step={step} />
            <RecordView step={step} />
          </div>
        </div>
      )}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 3: break a link, lose a jump                                 */
/* ------------------------------------------------------------------ */

// Checkout's p99 latency, one point a minute from 13:55 to 14:15, in seconds.
const P99 = [
  0.31, 0.3, 0.33, 0.32, 0.3, 0.34, 0.31, 2.21, 2.4, 2.36, 2.3, 2.44, 2.38, 0.37, 0.33, 0.31, 0.32, 0.3, 0.33, 0.31, 0.32,
];
const P99_H = 96;
const Y_MAX = 3.5;
const Y_TICKS = [0, 1, 2, 3];
const yFmt = (v: number) => (v === 0 ? '0' : `${v} s`);
const EXEMPLARS = [
  { i: 3, v: 0.31 },
  { i: 7, v: 2.41, main: true },
  { i: 11, v: 2.2 },
  { i: 17, v: 0.29 },
];
const SPIKE_TRACE = 'e3b7c2…';

function ExemplarDots() {
  const gutter = yAxisGutter(Y_TICKS.map(yFmt));
  return (
    <div className="pointer-events-none absolute right-0 top-0" style={{ left: gutter, height: P99_H }}>
      {EXEMPLARS.map((d) => (
        <span
          key={d.i}
          className="absolute -translate-x-1/2 -translate-y-1/2"
          style={{ left: `${(d.i / (P99.length - 1)) * 100}%`, top: `${100 - (d.v / Y_MAX) * 100}%` }}
        >
          <motion.span
            initial={{ scale: 0, rotate: 45 }}
            animate={{ scale: d.main ? 1.25 : 1, rotate: 45 }}
            className={[
              'block size-2.5 rounded-[2px] border-[1.5px] border-surface',
              d.main ? 'bg-accent shadow-[0_0_0_4px_var(--accent-soft)]' : 'bg-ink-3',
            ].join(' ')}
          />
          {d.main && (
            <span className="absolute bottom-full left-1/2 mb-1.5 -translate-x-1/2 whitespace-nowrap rounded-full bg-accent px-1.5 py-0.5 font-mono text-[10px] font-semibold leading-none text-on-accent">
              trace {SPIKE_TRACE}
            </span>
          )}
        </span>
      ))}
    </div>
  );
}

const LINK_TRACE: WaterfallSpan[] = [
  { key: 'root', service: 'checkout', label: 'POST /checkout', start: 0, end: 2.41, tone: 'neutral' },
  { key: 'cart', service: 'cart', label: 'GET /cart', start: 0.03, end: 0.08, depth: 1, tone: 'neutral' },
  { key: 'pay', service: 'payments', label: 'POST /charge', start: 0.1, end: 2.36, depth: 1, tone: 'bad', state: 'active', note: 'timeout' },
];

type Level = 'INFO' | 'WARN' | 'ERROR';
interface Line {
  key: string;
  time: string;
  level: Level;
  service: string;
  msg: string;
  mark?: boolean;
}

const LEVEL_CLS: Record<Level, string> = { INFO: 'text-info', WARN: 'text-warn', ERROR: 'text-bad' };

const LINKED_LOGS: Line[] = [
  { key: 'a', time: '14:02:07.12', level: 'INFO', service: 'checkout', msg: 'checkout started, order 7731' },
  { key: 'b', time: '14:02:09.46', level: 'ERROR', service: 'payments', msg: 'card network timeout', mark: true },
  { key: 'c', time: '14:02:09.51', level: 'WARN', service: 'checkout', msg: 'payment failed, order 7731' },
];

const UNLINKED_LOGS: Line[] = [
  { key: 'a', time: '14:02:07.12', level: 'INFO', service: 'checkout', msg: 'checkout started, order 7731' },
  { key: 'd', time: '14:02:07.13', level: 'INFO', service: 'checkout', msg: 'checkout started, order 7732' },
  { key: 'b', time: '14:02:09.46', level: 'ERROR', service: 'payments', msg: 'card network timeout' },
  { key: 'f', time: '14:02:09.48', level: 'ERROR', service: 'payments', msg: 'card network timeout' },
];

function LogLines({ lines }: { lines: Line[] }) {
  return (
    <div className="grid min-h-[156px] content-start gap-0.5 font-mono text-[11px] leading-[1.4]">
      {lines.map((l) => (
        <motion.div
          key={l.key}
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          className={`min-w-0 rounded-md px-1.5 py-[3px] ${l.mark ? 'bg-accent-soft' : ''}`}
        >
          <div className="flex flex-wrap gap-x-2 text-[10.5px]">
            <span className="tabular text-ink-4">{l.time}</span>
            <span className={`font-semibold ${LEVEL_CLS[l.level]}`}>{l.level}</span>
            <span className="text-ink-3">{l.service}</span>
          </div>
          <div className={`break-words ${l.mark ? 'font-medium text-ink' : 'text-ink-2'}`}>{l.msg}</div>
        </motion.div>
      ))}
    </div>
  );
}

function SignalPane({
  icon: Icon,
  title,
  meta,
  dim = false,
  children,
}: {
  icon: LucideIcon;
  title: string;
  meta?: React.ReactNode;
  dim?: boolean;
  children: React.ReactNode;
}) {
  return (
    <motion.div
      initial={false}
      animate={{ opacity: dim ? 0.5 : 1 }}
      className="min-w-0 overflow-hidden rounded-2xl border border-line-2 bg-surface shadow-sm"
    >
      <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5 border-b border-line bg-surface-2/60 px-3 py-1.5">
        <Icon className="size-3.5 shrink-0 text-ink-3" />
        <span className="font-mono text-[10.5px] font-medium uppercase tracking-[0.08em] text-ink-3">{title}</span>
        {meta && <span className="ml-auto flex min-w-0 items-center font-mono text-[10.5px] text-ink-3">{meta}</span>}
      </div>
      <div className="p-3">{children}</div>
    </motion.div>
  );
}

function SignalLink({ on, label, both = false }: { on: boolean; label: string; both?: boolean }) {
  const props = {
    label: on ? label : 'no link',
    tone: on ? ('accent' as const) : ('bad' as const),
    dashed: !on,
    flow: on,
    both,
  };
  return (
    <div className="flex items-center justify-center">
      <div className="py-1 lg:hidden">
        <Arrow dir="down" length={34} {...props} />
      </div>
      <div className="hidden w-full lg:flex">
        <Arrow dir="right" {...props} />
      </div>
    </div>
  );
}

function ResourceBar({ on }: { on: boolean }) {
  return (
    <div
      className={`mt-4 flex flex-wrap items-center gap-x-2 gap-y-1.5 rounded-2xl border bg-surface px-3.5 py-2.5 transition-colors duration-300 ${on ? 'border-accent-line' : 'border-bad-line'}`}
    >
      <span className="mr-1 font-mono text-[10.5px] font-medium uppercase tracking-[0.08em] text-ink-3">
        checkout’s resource
      </span>
      {on ? (
        <>
          <Chip tone="accent">service.name=checkout</Chip>
          <Chip tone="accent">service.version=1.4.2</Chip>
          <Chip tone="accent">k8s.pod.name=checkout-7d9f-x2k4p</Chip>
          <span className="text-[12px] text-ink-3">identical on its metrics, spans and logs</span>
        </>
      ) : (
        <>
          <Chip tone="bad">metric: service.name=checkout</Chip>
          <Chip tone="bad">trace: service.name=checkout-api</Chip>
          <Chip tone="bad">logs: app=checkout-svc</Chip>
        </>
      )}
    </div>
  );
}

function linkSummary(exemplars: boolean, logContext: boolean, resource: boolean): React.ReactNode {
  if (exemplars && logContext && resource) {
    return (
      <>
        Every jump is one click: from the spike to a <b>trace</b> inside it, from the trace to the <b>log lines</b> it
        wrote, and from any of them to everything else from checkout 1.4.2 on that pod.
      </>
    );
  }
  return (
    <>
      {!exemplars && <>No exemplars: the spike can’t name a request, so you search that minute’s traces by hand. </>}
      {!logContext && (
        <>No trace context: logs match only by time, and those 2.4 s hold about 1,200 lines from dozens of requests. </>
      )}
      {!resource && (
        <>
          No shared name: each signal calls the service something different, so a filter on one name finds one signal
          and misses the other two.
        </>
      )}
    </>
  );
}

function LinksPlayground() {
  const [exemplars, setExemplars] = useState(true);
  const [logContext, setLogContext] = useState(true);
  const [resource, setResource] = useState(true);

  return (
    <Figure
      title="Break a link, lose a jump"
      kind="play"
      onReset={() => {
        setExemplars(true);
        setLogContext(true);
        setResource(true);
      }}
      controls={
        <Controls>
          <Toggle label="Metrics keep exemplars" checked={exemplars} onChange={setExemplars} />
          <Toggle label="Logs carry trace context" checked={logContext} onChange={setLogContext} />
          <Toggle label="One service.name everywhere" checked={resource} onChange={setResource} />
        </Controls>
      }
    >
      <div className="grid items-stretch gap-1 lg:grid-cols-[minmax(0,1fr)_76px_minmax(0,1fr)_76px_minmax(0,1fr)] lg:gap-0">
        <SignalPane icon={Activity} title="metric" meta="checkout · p99">
          <div className="relative">
            <LineChart
              series={[{ key: 'p99', points: P99, tone: 'accent', area: true }]}
              yMax={Y_MAX}
              yTicks={Y_TICKS}
              yFormat={yFmt}
              height={P99_H}
              legend={false}
              xLabels={['13:55', '14:05', '14:15']}
            />
            {exemplars && <ExemplarDots />}
          </div>
        </SignalPane>

        <SignalLink on={exemplars} label="exemplar" />

        <SignalPane
          icon={Waypoints}
          title="trace"
          meta={exemplars ? `${SPIKE_TRACE} · 2.4 s` : 'which one?'}
          dim={!exemplars}
        >
          <Waterfall spans={LINK_TRACE} total={2.5} ticks={2} layout="stacked" format={secs} />
          <div className={`mt-1 font-mono text-[10.5px] ${exemplars ? 'text-ink-3' : 'text-bad'}`}>
            {exemplars ? 'opened from the exemplar' : 'one of 2,140 checkouts that minute'}
          </div>
        </SignalPane>

        <SignalLink on={logContext} label="trace_id" both />

        <SignalPane
          icon={ScrollText}
          title="logs"
          meta={logContext ? <Chip tone="accent">trace_id = {SPIKE_TRACE}</Chip> : '14:02:07–09'}
        >
          <LogLines lines={logContext ? LINKED_LOGS : UNLINKED_LOGS} />
          <div className={`mt-1.5 px-1.5 font-mono text-[10.5px] ${logContext ? 'text-ink-3' : 'text-bad'}`}>
            {logContext ? 'every line this trace wrote, from 2 services' : '+ 1,190 more lines in those 2.4 s'}
          </div>
        </SignalPane>
      </div>

      <ResourceBar on={resource} />

      <SceneLabel className="min-h-[3em] !text-[13.5px]">{linkSummary(exemplars, logContext, resource)}</SceneLabel>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Code                                                                */
/* ------------------------------------------------------------------ */

const METRICS_PY = `import time
from opentelemetry import metrics

meter = metrics.get_meter("checkout")

orders = meter.create_counter("app.orders.placed", unit="{order}")
active = meter.create_up_down_counter("app.checkouts.active", unit="{checkout}")
duration = meter.create_histogram("app.checkout.duration", unit="s")
meter.create_observable_gauge(
    "app.jobs.queued", unit="{job}",
    callbacks=[lambda options: [metrics.Observation(len(job_queue))]],
)

def checkout(cart):
    tier = {"app.customer.tier": cart.customer.tier}
    active.add(1)
    start = time.monotonic()
    try:
        place_order(cart)
        orders.add(1, tier)
    finally:
        active.add(-1)
        duration.record(time.monotonic() - start, tier)`;

const METRICS_TS = `import { metrics } from '@opentelemetry/api';

const meter = metrics.getMeter('checkout');

const orders = meter.createCounter('app.orders.placed', { unit: '{order}' });
const active = meter.createUpDownCounter('app.checkouts.active', { unit: '{checkout}' });
const duration = meter.createHistogram('app.checkout.duration', { unit: 's' });
meter
  .createObservableGauge('app.jobs.queued', { unit: '{job}' })
  .addCallback((result) => result.observe(jobQueue.length));

export async function checkout(cart: Cart) {
  const tier = { 'app.customer.tier': cart.customer.tier };
  active.add(1);
  const start = performance.now();
  try {
    await placeOrder(cart);
    orders.add(1, tier);
  } finally {
    active.add(-1);
    duration.record((performance.now() - start) / 1000, tier);
  }
}`;

const LOGS_RUN = `pip install opentelemetry-distro opentelemetry-exporter-otlp \\
  opentelemetry-instrumentation-logging

export OTEL_SERVICE_NAME=payments
export OTEL_LOGS_EXPORTER=otlp
# Older SDK releases also need:
#   export OTEL_PYTHON_LOGGING_AUTO_INSTRUMENTATION_ENABLED=true
opentelemetry-instrument python app.py`;

const LOG_RECORD = `{
  "timestamp": "2026-03-14T09:26:53.392Z",
  "severityText": "ERROR",
  "severityNumber": 17,
  "body": "card network timeout",
  "attributes": { "order_id": "ord_8f2k1" },
  "traceId": "4bf92f3577b34da6a3ce929d0e0e4736",
  "spanId": "7a085853722dc6d2",
  "resource": {
    "service.name": "payments",
    "service.version": "2.3.0"
  }
}`;

/* ------------------------------------------------------------------ */
/* The lesson                                                          */
/* ------------------------------------------------------------------ */

export default function MetricsAndLogs() {
  return (
    <>
      <Lead>
        Traces get most of the attention, but dashboards and alerts run on metrics, and most investigations still end
        at a log line. OpenTelemetry handles both with the same SDK, the same OTLP pipeline and the same resource as your
        spans. That shared plumbing is what lets one signal lead you straight to the others.
      </Lead>

      <h2>Four instruments, one meter</h2>
      <p>
        Metrics start the way spans do. Where tracing has a tracer, metrics have a{' '}
        <Term def="The object that creates instruments. You get one per library or module, named after it, the same way you get a tracer.">
          meter
        </Term>
        , and from it you create <b>instruments</b>, once, when your code starts. Each instrument has a name, a unit and
        a kind. The kind decides what you can record and how the SDK adds it up:
      </p>

      <Table
        head={['Instrument', 'Use it for', 'Example', 'What the SDK keeps']}
        rows={[
          ['Counter', 'Things that only add up', 'requests served, bytes sent', 'A running total'],
          ['UpDownCounter', 'Amounts that rise and fall', 'jobs in a queue, open connections', 'A running total that can drop'],
          ['Histogram', 'Values whose spread matters', 'request durations, payload sizes', 'A count per bucket, plus count, sum, min and max'],
          ['Gauge', 'A reading you take', 'memory in use, CPU temperature', 'The last value'],
        ]}
      />

      <p>
        Counters, up-down counters and gauges also come in an <b>observable</b> form: instead of calling them where
        things happen, you register a callback, and the SDK calls it each time it collects. That suits values you read
        rather than events you count. If you know Prometheus, both an up-down counter and a gauge end up as what it
        calls a gauge; the difference is whether you add to the value or read it. The Prometheus course’s “Counter,
        gauge or histogram — which one do I need?” goes deeper on choosing.
      </p>

      <CodeTabs
        tabs={[
          { label: 'Python', lang: 'python', code: METRICS_PY, highlight: [6, 7, 8, 9] },
          { label: 'Node.js', lang: 'ts', code: METRICS_TS, highlight: [5, 6, 7, 9] },
        ]}
      />

      <p>
        Notice what that code never does: send anything. Like the tracing API, the metrics API does nothing until an SDK
        is installed, and even then each call only updates a number in memory.
      </p>

      <h2>The SDK adds up before it exports</h2>
      <p>
        A busy service records a duration thousands of times a second. Exporting each measurement on its own would
        flood the network and the backend. So the SDK <b>aggregates</b>: it keeps one small summary for each combination
        of instrument and attribute values, and ships only the summaries.
      </p>

      <AggregationFigure />

      <p>
        Each of those summaries is a{' '}
        <Term def="One stream of data points: one instrument plus one exact set of attribute values, such as app.checkout.duration with app.customer.tier=pro.">
          series
        </Term>
        , and series are what metrics cost: memory in your process, storage in the backend. Traffic hardly matters;
        distinct attribute values do. That is why the attribute check in “How do you get telemetry out of your code?”
        kept IDs off metrics: every new value is one more series for the SDK to hold.
      </p>
      <p>
        A <b>periodic reader</b> collects every series once a minute by default. To change that, set{' '}
        <code>OTEL_METRIC_EXPORT_INTERVAL</code>, in milliseconds; many teams use 10 to 30 seconds so their charts
        react faster.
      </p>

      <Warning title="The default histogram buckets assume milliseconds">
        Unless told otherwise, the SDK sorts histogram values into buckets with boundaries at 0, 5, 10, 25, 50, 75, 100,
        250, 500, 750, 1,000, 2,500, 5,000, 7,500 and 10,000. Record durations in seconds, as the semantic conventions
        recommend, and almost every request lands in the same 0–5 bucket, so every percentile is a guess. Give your own
        histograms boundaries that fit their unit, as the figure above did, with a View in the SDK or the bucket advice
        newer APIs accept when you create the instrument. Instrumentation that follows the current HTTP conventions
        already does this.
      </Warning>

      <h2>Logs: keep your logger, add context</h2>
      <p>
        Logs are different. Every codebase already logs, through Log4j, Python’s <code>logging</code>, pino, slog or{' '}
        <code>ILogger</code>, and nobody is going to rewrite millions of log calls for a new API. So OpenTelemetry
        doesn’t ask you to. Its logs API is meant mainly for logging libraries: a <b>bridge</b>, also called an appender
        or handler, plugs into the library you already use, turns each record into an OpenTelemetry{' '}
        <Term def="OpenTelemetry’s shape for one log entry: timestamp, severity, body and attributes, plus the trace and span IDs and the resource of the code that wrote it.">
          log record
        </Term>{' '}
        and sends it down the same pipeline as your spans and metrics.
      </p>

      <BridgeFigure />

      <p>
        You rarely wire the bridge by hand. Zero-code instrumentation does it: Java’s agent captures Logback, Log4j and{' '}
        <code>java.util.logging</code>; Node.js has instrumentations for pino, winston and bunyan; and Python’s
        logging instrumentation attaches a handler to the root logger. The code above stays exactly as it is:
      </p>

      <CodeTabs
        tabs={[
          { label: 'run it', lang: 'bash', code: LOGS_RUN, highlight: [8] },
          { label: 'what the backend receives (simplified)', lang: 'json', code: LOG_RECORD, highlight: [7, 8] },
        ]}
      />

      <p>
        On the wire it is protobuf, with timestamps in nanoseconds and the resource sent once per batch rather than on
        every record, but those are the fields.
      </p>

      <Note title="Or let the Collector read your log files">
        You can also keep writing logs to stdout or files and have a Collector read them with its{' '}
        <code>filelog</code> receiver. That works for any app in any language, with no code change. But the Collector
        only knows what is in the text: if a line carries no trace ID, nothing can add one later. Most logging
        instrumentations can also write the IDs into your log format, for exactly this case.
      </Note>

      <h2>The payoff: one click between signals</h2>
      <p>
        Sending all three signals through one SDK pays off during an incident. Three things, filled in automatically,
        connect them:
      </p>
      <ul>
        <li>
          <b>The resource.</b> <code>service.name</code>, <code>service.version</code> and the pod or host are the same on
          every span, metric and log from a process, so “checkout 1.4.2 on pod x2k4p, 14:02 to 14:05” is one filter in
          any signal. Leave <code>service.name</code> unset and you get a placeholder starting with{' '}
          <code>unknown_service</code>.
        </li>
        <li>
          <b>Trace context on logs.</b> A record’s <code>trace_id</code> and <code>span_id</code> take you from a span to
          the exact lines it wrote, and from an error line back to its trace.
        </li>
        <li>
          <b>Exemplars on metrics.</b> Many SDKs keep a few sample measurements with each data point, along with the
          trace and span that were active when they were recorded. By default only measurements made inside sampled
          spans qualify, so an exemplar points at a trace that was actually kept.
        </li>
      </ul>
      <p>Switch each link off and see which jump you lose.</p>

      <LinksPlayground />

      <p>
        Each link fails silently, like a broken <code>traceparent</code>: nothing errors, you just end up searching by
        timestamp. The Observability course’s lesson “Logs, metrics, traces — which one tells you what?” walks one
        investigation across all three signals.
      </p>

      <InProduction title="Switch them on together">
        Most teams start with zero-code instrumentation for traces and the standard HTTP and runtime metrics, the logging
        bridge for logs, one <code>OTEL_SERVICE_NAME</code> and <code>OTEL_RESOURCE_ATTRIBUTES</code> per deployment,
        and one OTLP endpoint, usually a Collector, for all three. Hand-written instruments come later, for the numbers
        only your code knows: orders placed, payments declined, jobs waiting.
      </InProduction>

      <Deeper title="Cumulative or delta, and what stops a runaway attribute?">
        <p>
          Each export can report totals since the process started (<b>cumulative</b>) or only what happened since the
          previous export (<b>delta</b>). OTLP exporters default to cumulative, which is forgiving: if one export is
          lost, the next total still includes everything. Some backends prefer delta, which can also save memory in the
          SDK. Set <code>OTEL_EXPORTER_OTLP_METRICS_TEMPORALITY_PREFERENCE</code> to <code>delta</code> or{' '}
          <code>lowmemory</code>. The backend ends up with the same rates either way; only the arithmetic moves.
        </p>
        <p>
          SDKs that follow the specification also cap each metric at 2,000 series by default. Measurements with new attribute
          values beyond that are added to a single overflow series marked <code>otel.metric.overflow=true</code>, so a
          stray user ID can’t eat all your memory. You lose detail, not data: the totals still add up.
        </p>
      </Deeper>

      <Quiz
        question="A service handles about 6,000 checkouts a minute and records each one’s duration in a histogram with one attribute, app.customer.tier, which has 3 values. With the default settings, how many histogram data points does it export each minute?"
        options={['About 6,000: one per checkout', '3: one per tier', '1: one per instrument', 'About 18,000: one per checkout and tier']}
        answer={1}
        explain="The SDK aggregates in memory: one series per distinct set of attribute values, each holding bucket counts, a count and a sum. Every export sends one data point per series, however many measurements went in. Add a customer ID attribute and it becomes one per customer."
      />

      <Takeaways
        items={[
          <>
            Code records metrics with <b>instruments</b> from a meter: counters, up-down counters, histograms and
            gauges, called inline or read through callbacks.
          </>,
          <>
            The SDK <b>aggregates</b> every measurement into one series per attribute set and exports them on a timer,
            60 s by default. Cost follows series, not traffic.
          </>,
          <>
            Logs keep your logging library: a <b>bridge</b> adds the trace and span IDs and the shared resource. With
            exemplars on metrics, every signal links to the others.
          </>,
        ]}
      />
    </>
  );
}
