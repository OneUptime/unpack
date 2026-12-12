import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Activity, Rows3 } from 'lucide-react';
import {
  Chip,
  CodeBlock,
  CodeTabs,
  Controls,
  Deeper,
  Figure,
  InProduction,
  Lead,
  Meter,
  Quiz,
  SceneLabel,
  Segmented,
  Sparkline,
  Stat,
  Takeaways,
  Term,
  Toggle,
  Warning,
  type Tone,
} from '../../../learn';
import { Panel, TRACE_ID, commas } from '../figures/parts';

/* ------------------------------------------------------------------ */
/* Shared bits                                                         */
/* ------------------------------------------------------------------ */

type ChipTone = 'neutral' | 'accent' | 'bad';

const CHIP_CLASSES: Record<ChipTone, string> = {
  neutral: 'border-line-2 bg-surface-2 text-ink-2',
  accent: 'border-accent-line bg-accent-soft text-accent-ink',
  bad: 'border-bad-line bg-bad-soft text-bad',
};

interface LabelSpec {
  name: string;
  /** Number of distinct values; null means unbounded. */
  count: number | null;
  tone: ChipTone;
}

function MetricLine({ labels, className = '' }: { labels: LabelSpec[]; className?: string }) {
  return (
    <div className={`flex flex-wrap items-center gap-1.5 font-mono text-[12.5px] ${className}`}>
      <span className="font-semibold text-ink">http_requests_total</span>
      {labels.length > 0 && <span className="-mx-0.5 text-ink-4">{'{'}</span>}
      {labels.map((l) => (
        <motion.span
          key={l.name}
          initial={{ opacity: 0, scale: 0.85 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.2 }}
          className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[12px] transition-colors duration-300 ${CHIP_CLASSES[l.tone]}`}
        >
          {l.name}
          <span className="opacity-70">{l.count === null ? '×∞' : `×${commas(l.count)}`}</span>
        </motion.span>
      ))}
      {labels.length > 0 && <span className="-mx-0.5 text-ink-4">{'}'}</span>}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 1: how one metric becomes 100 million series                 */
/* ------------------------------------------------------------------ */

const LABELS = [
  { name: 'method', count: 4 },
  { name: 'status', count: 5 },
  { name: 'route', count: 25 },
  { name: 'user_id', count: 200000 },
];
const METHODS = ['GET', 'POST', 'PUT', 'DELETE'];
const STATUSES = ['200', '201', '400', '404', '500'];
const RISE = [2, 4, 5, 8, 10, 13, 15, 17, 21, 24, 26, 30];
const SLOPES = [1, 0.6, 0.25, 0.1];
const WALL = 192;

const explodeSteps = [
  <>
    A metric with no labels is <b>one time series</b>: one number, recorded again and again over time. Here, the count
    of HTTP requests.
  </>,
  <>
    Add a <code>method</code> label. GET, POST, PUT and DELETE are now counted separately: <b>4 series</b>, one per
    value.
  </>,
  <>
    Add <code>status</code>, with 5 possible codes. Any method can pair with any status, so 4 × 5 = <b>20 series</b>.
  </>,
  <>
    Add <code>route</code>, with 25 API routes: 4 × 5 × 25 = <b>500 series</b>, from one line of code. Still perfectly
    fine.
  </>,
  <>
    Now add <code>user_id</code>, with 200,000 users. Each square is one user’s own 500 series: <b>100 million</b> in
    all, hundreds of gigabytes of memory.
  </>,
];

function SeriesTile({ title, slope, width }: { title: string; slope: number; width: number }) {
  return (
    <div className="rounded-xl border border-accent-line bg-surface px-3 py-2 shadow-sm">
      <div className="truncate font-mono text-[11px] text-ink-2">{title}</div>
      <div className="mt-1.5">
        <Sparkline points={RISE.map((v) => v * slope)} tone="accent" width={width} height={28} min={0} max={32} />
      </div>
    </div>
  );
}

function ExplodeScene({ step }: { step: number }) {
  if (step === 0) {
    return (
      <div className="flex flex-col items-center gap-2">
        <SeriesTile title="http_requests_total" slope={1} width={200} />
        <span className="font-mono text-[10.5px] text-ink-3">one series = one line on a graph</span>
      </div>
    );
  }
  if (step === 1) {
    return (
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {METHODS.map((m, i) => (
          <SeriesTile key={m} title={`method="${m}"`} slope={SLOPES[i]} width={108} />
        ))}
      </div>
    );
  }
  if (step === 2) {
    return (
      <div className="grid grid-cols-[auto_repeat(5,34px)] items-center gap-1.5 font-mono text-[10.5px] text-ink-3">
        <span />
        {STATUSES.map((s) => (
          <span key={s} className="text-center">
            {s}
          </span>
        ))}
        {METHODS.map((m) => (
          <React.Fragment key={m}>
            <span className="pr-1.5 text-right">{m}</span>
            {STATUSES.map((s) => (
              <span key={s} className="h-[34px] rounded-md border border-accent-line bg-accent-soft" />
            ))}
          </React.Fragment>
        ))}
      </div>
    );
  }
  if (step === 3) {
    return (
      <div className="flex flex-col items-center">
        <div className="grid gap-[2px]" style={{ gridTemplateColumns: 'repeat(25, 7px)' }}>
          {Array.from({ length: 500 }, (_, i) => (
            <span key={i} className="size-[7px] rounded-[1.5px] bg-accent-line" />
          ))}
        </div>
        <span className="mt-2 font-mono text-[10.5px] text-ink-3">25 routes × 20 method + status pairs</span>
      </div>
    );
  }
  const fade = 'linear-gradient(to bottom, #000 40%, transparent)';
  return (
    <div className="flex flex-col items-center">
      <div className="mb-2 flex items-center gap-2 font-mono text-[10.5px] text-ink-2">
        <span className="size-3 rounded-[3px] bg-accent" />= one user’s 500 series
      </div>
      <div
        className="grid gap-[3px]"
        style={{ gridTemplateColumns: 'repeat(16, 12px)', maskImage: fade, WebkitMaskImage: fade }}
      >
        {Array.from({ length: WALL }, (_, i) => (
          <span key={i} className={`size-3 rounded-[3px] ${i === 0 ? 'bg-accent' : 'bg-bad-line'}`} />
        ))}
      </div>
      <span className="-mt-3 font-mono text-[11px] font-semibold text-bad">… × 200,000 users</span>
    </div>
  );
}

function SeriesExplosion() {
  return (
    <Figure title="How one metric becomes 100 million series" steps={explodeSteps}>
      {(step) => {
        const used = LABELS.slice(0, step);
        const series = used.reduce((a, l) => a * l.count, 1);
        return (
          <div className="mx-auto grid max-w-[720px] gap-5">
            <MetricLine
              className="justify-center"
              labels={used.map((l, i) => ({
                name: l.name,
                count: l.count,
                tone: l.name === 'user_id' ? 'bad' : i === step - 1 ? 'accent' : 'neutral',
              }))}
            />
            <div className="grid min-h-[236px] place-items-center">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={step}
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.98 }}
                  transition={{ duration: 0.25 }}
                >
                  <ExplodeScene step={step} />
                </motion.div>
              </AnimatePresence>
            </div>
            <div className="flex flex-wrap items-baseline justify-center gap-x-4 gap-y-1">
              <Stat
                value={commas(series)}
                label={series === 1 ? 'time series' : 'time series in total'}
                tone={step === 4 ? 'bad' : 'neutral'}
                size="lg"
                className="items-center"
              />
              {step >= 2 && (
                <span className="font-mono text-[13px] text-ink-3">= {used.map((l) => commas(l.count)).join(' × ')}</span>
              )}
            </div>
          </div>
        );
      }}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 2: labels multiply, attributes add                           */
/* ------------------------------------------------------------------ */

const BOUNDED = [
  { key: 'method', count: 4, value: 'POST' as string | number },
  { key: 'status_code', count: 5, value: 200 },
  { key: 'route', count: 25, value: '/checkout' },
  { key: 'region', count: 3, value: 'eu-west' },
  { key: 'pod', count: 40, value: 'checkout-7d9f8-x2p4q' },
];

type IdLabel = 'none' | 'customer_id' | 'user_id' | 'request_id';

const ID_LABELS: Record<Exclude<IdLabel, 'none'>, { count: number | null; value: string }> = {
  customer_id: { count: 5000, value: 'acme-corp' },
  user_id: { count: 200000, value: '81723' },
  request_id: { count: null, value: 'a3f7c2e19b04d8f1' },
};

const DEFAULT_ON: Record<string, boolean> = { method: true, status_code: true, route: true, region: false, pod: false };
const KB_PER_SERIES = 4;

function bigCount(n: number): string {
  if (n < 1e6) return commas(n);
  const units: [number, string][] = [
    [1e12, 'trillion'],
    [1e9, 'billion'],
    [1e6, 'million'],
  ];
  for (const [v, word] of units) {
    if (n >= v) {
      const x = n / v;
      return `${x >= 100 ? Math.round(x) : +x.toFixed(1)} ${word}`;
    }
  }
  return commas(n);
}

function memory(kb: number): string {
  const units = ['KB', 'MB', 'GB', 'TB', 'PB'];
  let v = kb;
  let i = 0;
  while (v >= 1000 && i < units.length - 1) {
    v /= 1000;
    i++;
  }
  return `${v >= 100 ? Math.round(v) : +v.toFixed(1)} ${units[i]}`;
}

function verdictFor(series: number | null): { tone: Tone; label: string } {
  if (series === null) return { tone: 'bad', label: 'unbounded' };
  if (series <= 10000) return { tone: 'ok', label: 'fine' };
  if (series <= 1000000) return { tone: 'warn', label: 'heavy' };
  return { tone: 'bad', label: 'too many' };
}

function LabelsVsAttributes() {
  const [on, setOn] = useState<Record<string, boolean>>(DEFAULT_ON);
  const [id, setId] = useState<IdLabel>('none');

  const chosen = BOUNDED.filter((b) => on[b.key]);
  const idSpec = id === 'none' ? null : ID_LABELS[id];
  const boundedProduct = chosen.reduce((a, b) => a * b.count, 1);
  const series: number | null = idSpec ? (idSpec.count === null ? null : boundedProduct * idSpec.count) : boundedProduct;
  const verdict = verdictFor(series);

  const labels: LabelSpec[] = [
    ...chosen.map((b) => ({ name: b.key, count: b.count, tone: 'neutral' as const })),
    ...(idSpec ? [{ name: id, count: idSpec.count, tone: 'bad' as const }] : []),
  ];

  const fields: { key: string; value: string | number; isId: boolean }[] = [
    ...chosen.map((b) => ({ key: b.key, value: b.value, isId: false })),
    ...(idSpec ? [{ key: id, value: idSpec.value, isId: true }] : []),
  ];
  const event: Record<string, string | number> = {
    timestamp: '2026-03-14T14:02:09.410Z',
    service: 'checkout',
    duration_ms: 412,
    trace_id: TRACE_ID,
  };
  for (const f of fields) event[f.key] = f.value;
  const eventBytes = JSON.stringify(event).length;

  let hint: React.ReactNode;
  if (id === 'request_id')
    hint = (
      <>
        Every request has a new ID, so every request creates a brand-new series that is never updated again. The count
        grows until the metrics server runs out of memory. On the event, it is one more field.
      </>
    );
  else if (idSpec && idSpec.count !== null)
    hint = (
      <>
        <code>{id}</code> multiplies the series by {commas(idSpec.count)}. On the event it is one extra field, a few
        bytes, and a new {id === 'user_id' ? 'user' : 'customer'} costs nothing extra.
      </>
    );
  else if (on.pod)
    hint = (
      <>
        <code>pod</code> has 40 values today, but every deploy brings 40 new pod names. Over a week of deploys, the real
        number of series is many times higher.
      </>
    );
  else if (series === 1)
    hint = <>No labels: one series. You can count requests, but you can’t split them by anything.</>;
  else
    hint = (
      <>
        {commas(series ?? 0)} series. Small, bounded labels like these are cheap and answer the everyday questions: which
        route, which status, which region.
      </>
    );

  return (
    <Figure
      title="Labels multiply, attributes add"
      kind="play"
      onReset={() => {
        setOn(DEFAULT_ON);
        setId('none');
      }}
      controls={
        <Controls>
          {BOUNDED.map((b) => (
            <Toggle
              key={b.key}
              label={
                <span>
                  <span className="font-mono">{b.key}</span> <span className="text-ink-4">×{b.count}</span>
                </span>
              }
              checked={!!on[b.key]}
              onChange={(v) => setOn((o) => ({ ...o, [b.key]: v }))}
            />
          ))}
          <Segmented
            label="Add an ID"
            value={id}
            onChange={setId}
            size="sm"
            options={[
              { value: 'none', label: 'none' },
              { value: 'customer_id', label: 'customer_id' },
              { value: 'user_id', label: 'user_id' },
              { value: 'request_id', label: 'request_id' },
            ]}
          />
        </Controls>
      }
    >
      <div className="mx-auto grid max-w-[860px] gap-4">
        <div className="grid gap-4 md:grid-cols-2">
          <Panel icon={Activity} title="as metric labels" meta="one series per combination" bodyClassName="p-4">
            <MetricLine labels={labels} />
            <div className="mt-5 flex flex-wrap items-end justify-between gap-3">
              <Stat
                value={series === null ? '∞' : bigCount(series)}
                label="time series, worst case"
                tone={verdict.tone === 'ok' ? 'neutral' : verdict.tone}
                size="md"
              />
              <Chip tone={verdict.tone}>{verdict.label}</Chip>
            </div>
            <div className="mt-4">
              <Meter
                value={series === null ? 9 : Math.min(9, Math.log10(series))}
                max={9}
                tone={verdict.tone}
                height={8}
              />
              <div className="mt-1.5 flex justify-between font-mono text-[10px] text-ink-4">
                <span>1</span>
                <span>1K</span>
                <span>1M</span>
                <span>1B</span>
              </div>
            </div>
            <div className="mt-3 text-[12.5px] text-ink-3">
              Memory in Prometheus:{' '}
              <b className="text-ink">{series === null ? 'keeps growing' : `≈ ${memory(series * KB_PER_SERIES)}`}</b>
            </div>
          </Panel>

          <Panel icon={Rows3} title="as event attributes" meta="one event per request" bodyClassName="p-4">
            <div className="rounded-lg border border-line bg-surface-2 px-3 py-2.5 font-mono text-[12px] leading-[1.7]">
              <div className="text-ink-4">{'{'}</div>
              {fields.length === 0 && <div className="pl-4 text-ink-4">no extra fields</div>}
              {fields.map((f) => (
                <motion.div
                  key={f.key}
                  initial={{ opacity: 0, x: -4 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.2 }}
                  className={`truncate rounded pl-4 ${f.isId ? 'bg-accent-soft' : ''}`}
                >
                  <span className="text-ink-2">"{f.key}"</span>
                  <span className="text-ink-4">: </span>
                  <span className="text-ink">{typeof f.value === 'number' ? f.value : `"${f.value}"`}</span>
                </motion.div>
              ))}
              <div className="pl-4 text-ink-4 [overflow-wrap:anywhere]">+ timestamp, duration_ms, trace_id</div>
              <div className="text-ink-4">{'}'}</div>
            </div>
            <div className="mt-5 flex flex-wrap items-end justify-between gap-3">
              <Stat value={`${eventBytes} bytes`} label="per request, whatever the values" size="md" />
              <Chip tone="ok">follows traffic</Chip>
            </div>
          </Panel>
        </div>
        <SceneLabel className="!mt-0 min-h-[3em] !text-[13.5px]">{hint}</SceneLabel>
        <p className="text-center text-[11.5px] leading-snug text-ink-4">
          Series counts are the worst case: every possible combination. Memory assumes about {KB_PER_SERIES} KB per
          series, a rough figure. Event size is the JSON shown, before compression.
        </p>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Code                                                                */
/* ------------------------------------------------------------------ */

const CODE_METRIC = `import client from 'prom-client';

const requests = new client.Counter({
  name: 'http_requests_total',
  help: 'HTTP requests handled',
  labelNames: ['method', 'route', 'status'],
});

// Use the route template, never the raw path:
// "/users/:id", not "/users/81723"
requests.inc({ method: 'GET', route: '/users/:id', status: '200' });`;

const CODE_SPAN = `import { trace } from '@opentelemetry/api';

// Inside the checkout handler. Attributes cost the same
// whether you have ten users or ten million.
trace.getActiveSpan()?.setAttributes({
  'user.id': user.id,
  'customer.id': user.customerId,
  'cart.items': cart.items.length,
  'payment.method': payment.method,
});`;

const CODE_EVENT = `{
  "timestamp": "2026-03-14T14:02:09.410Z",
  "service": "checkout",
  "route": "/checkout",
  "status": 200,
  "duration_ms": 2412,
  "user_id": "81723",
  "customer_id": "acme-corp",
  "region": "eu-west",
  "app_version": "5.2.0",
  "cart_items": 3,
  "payment_method": "card",
  "fraud_retries": 2,
  "trace_id": "${TRACE_ID}"
}`;

const CODE_FIND = `# The 10 metric names with the most series
topk(10, count by (__name__) ({__name__=~".+"}))

# How many distinct values does a suspect label have?
count(count by (user_id) (http_requests_total))`;

/* ------------------------------------------------------------------ */
/* The lesson                                                          */
/* ------------------------------------------------------------------ */

export default function Cardinality() {
  return (
    <>
      <Lead>
        Labels make a metric useful: they let you split requests by route, by status code or by region. But every label
        multiplies the number of time series you store, and one careless label can multiply it by a million.
      </Lead>

      <h2>Every combination is a new series</h2>
      <p>
        A{' '}
        <Term def="One stream of values over time, identified by a metric name plus one exact set of label values.">
          time series
        </Term>{' '}
        is one stream of numbers over time, identified by a metric name and an exact set of label values.{' '}
        <code>http_requests_total{'{'}method="GET", status="200"{'}'}</code> is one series. Change any value and it is a
        different series, stored and indexed on its own. So a metric has one series for every combination of label
        values that actually occurs.
      </p>

      <SeriesExplosion />

      <p>
        The number of distinct values a label can take is its <b>cardinality</b>. <code>method</code> has a cardinality
        of 4; <code>user_id</code> has 200,000. Multiply the cardinalities of a metric’s labels and you get its worst
        case. Histograms multiply once more: a latency histogram with 12 buckets stores 14 series for every combination,
        one per bucket plus a sum and a count.
      </p>

      <CodeBlock code={CODE_METRIC} lang="ts" title="A well-behaved metric (Node.js, prom-client)" highlight={[6, 11]} />

      <h2>Labels multiply, attributes add</h2>
      <p>
        Some details really are worth having for every user or every request: which customer hit the error, which user
        saw the slow checkout. The mistake is putting them in metric labels. Build a metric below, and watch what the
        same fields cost on an event, one record per request, alongside it.
      </p>

      <LabelsVsAttributes />

      <p>
        On the left, each label multiplies the series count, and every series costs memory for as long as it exists,
        whether anyone queries it or not. On the right, the same fields are attributes of one event per request. A new
        field adds a few bytes; a new user adds nothing at all. The cost of events follows your traffic, not the number
        of distinct values.
      </p>

      <Warning title="Unbounded labels sneak in">
        The most dangerous labels don’t look dangerous in a code review: raw URL paths (<code>/users/81723</code> instead
        of <code>/users/:id</code>), error messages, email addresses, timestamps and IDs of any kind. Each one grows the
        series count with your traffic, forever. Turn paths into route templates, map errors to a short list of types,
        and keep IDs out of metric labels.
      </Warning>

      <h2>Where the detail goes instead</h2>
      <p>
        Keep metrics for the questions you ask all the time, with small, bounded labels: method, status code, route
        template, region. Put high-cardinality detail on{' '}
        <Term def="A span is one timed operation inside a trace. Its attributes are key-value pairs attached to it, such as user.id or http.route.">
          span attributes
        </Term>
        , or into one wide, structured event per request with as many fields as you like. Many trace and event backends
        store these in columnar databases, so grouping by any field at query time is fast.
      </p>

      <CodeTabs
        tabs={[
          { label: 'OpenTelemetry span attributes', lang: 'ts', code: CODE_SPAN, highlight: [6, 7] },
          { label: 'one wide event per request', lang: 'json', code: CODE_EVENT, highlight: [7, 8] },
        ]}
      />

      <p>
        The two work together. The metric tells you checkout errors doubled at 14:02. The events tell you it was only
        customer <code>acme-corp</code>, only on app version 5.2. That is exactly the kind of slicing by an unplanned
        dimension that observability is about.
      </p>

      <p>
        When a metrics server’s memory suddenly climbs, the usual suspect is a new high-cardinality label. In
        Prometheus, the <b>TSDB Status</b> page of the web UI (TSDB is short for time series database) lists the metrics
        and labels with the most series, or you can ask directly:
      </p>

      <CodeBlock code={CODE_FIND} lang="promql" title="Find the biggest metrics in Prometheus" />

      <InProduction title="Guard rails">
        Teams that run large metrics systems put limits in place before they need them. Prometheus’s{' '}
        <code>sample_limit</code> makes a scrape fail when a target suddenly exposes too many samples, so one bad deploy
        can’t flood the server. An OpenTelemetry Collector can drop or rewrite attributes on metrics before they are
        exported. Many hosted metrics services charge per active series, which makes a runaway label a billing
        problem too.
      </InProduction>

      <Deeper title="Why is every series so expensive?">
        <p>
          Prometheus keeps every active series in memory: its labels, a place in an index that maps each label value to
          the series that have it, and a buffer of recent samples. That costs a few kilobytes per series, whether the
          series gets one new sample a minute or a thousand.
        </p>
        <p>
          On disk, samples compress very well, to about 1–2 bytes each, so storage is rarely the bottleneck. Memory, index
          size and query time are. A query such as <code>sum by (route) (…)</code> has to read every matching series, so
          a metric with millions of series makes every dashboard that uses it slow.
        </p>
      </Deeper>

      <Quiz
        question="A metric has 120 series. You add a customer_id label, and all 5,000 of your customers use every part of the service. How many series can the metric now have?"
        options={['5,120', '120', '600,000', '5,000']}
        answer={2}
        explain="Labels multiply. Each of the 120 existing combinations can now appear once for every customer: 120 × 5,000 = 600,000 series."
      />

      <Takeaways
        items={[
          <>
            Every unique combination of label values is its own time series, so labels <b>multiply</b>: 4 × 5 × 25 =
            500.
          </>,
          <>
            Keep metric labels small and bounded, such as method, status, route template and region. Never IDs, raw URLs
            or error text.
          </>,
          <>
            Put high-cardinality detail on <b>spans and wide events</b>: attributes add a few bytes instead of
            multiplying series, and you can still group by them.
          </>,
        ]}
      />
    </>
  );
}
