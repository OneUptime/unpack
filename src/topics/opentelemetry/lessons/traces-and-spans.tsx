import React, { useState } from 'react';
import {
  CodeBlock,
  Controls,
  Deeper,
  Figure,
  InProduction,
  Insight,
  KV,
  Lead,
  Quiz,
  SceneLabel,
  Segmented,
  Stat,
  Takeaways,
  Term,
  Toggle,
  Warning,
  Waterfall,
  type WaterfallSpan,
} from '../../../learn';

const TRACE_ID = '4bf92f3577b34da6a3ce929d0e0e4736';

/** Milliseconds as the waterfall axis shows them: 320ms, 1.2s. */
const fmt = (v: number) => (v >= 1000 ? `${(v / 1000).toFixed(1)}s` : `${Math.round(v)}ms`);

/* ------------------------------------------------------------------ */
/* Figure 1: how spans become a trace                                  */
/* ------------------------------------------------------------------ */

interface SpanDef {
  key: string;
  service: string;
  name: string;
  start: number;
  end: number;
  depth: number;
  id: string;
  parent?: string;
  attrs: string[];
  events?: string;
}

const ROOT_ID = '00f067aa0ba902b7';
const ORDER_ID = 'b7ad6b7169203331';

const CHECKOUT: SpanDef[] = [
  {
    key: 'root',
    service: 'frontend',
    name: 'POST /checkout',
    start: 0,
    end: 320,
    depth: 0,
    id: ROOT_ID,
    attrs: ['http.request.method=POST', 'http.route=/checkout', 'http.response.status_code=200'],
  },
  {
    key: 'order',
    service: 'checkout',
    name: 'POST /orders',
    start: 10,
    end: 310,
    depth: 1,
    id: ORDER_ID,
    parent: ROOT_ID,
    attrs: ['http.request.method=POST', 'http.route=/orders', 'http.response.status_code=201'],
  },
  {
    key: 'cart',
    service: 'checkout',
    name: 'SELECT cart_items',
    start: 20,
    end: 45,
    depth: 2,
    id: 'e457b5a2e4d86bd1',
    parent: ORDER_ID,
    attrs: ['db.system.name=postgresql', 'db.operation.name=SELECT', 'db.collection.name=cart_items'],
  },
  {
    key: 'stock',
    service: 'inventory',
    name: 'GET /stock',
    start: 50,
    end: 150,
    depth: 2,
    id: '9f1ce6c2a35b8d04',
    parent: ORDER_ID,
    attrs: ['http.request.method=GET', 'http.route=/stock', 'http.response.status_code=200'],
  },
  {
    key: 'price',
    service: 'pricing',
    name: 'GET /quote',
    start: 50,
    end: 110,
    depth: 2,
    id: '27d1b48e0c6af935',
    parent: ORDER_ID,
    attrs: ['http.request.method=GET', 'http.route=/quote', 'http.response.status_code=200'],
  },
  {
    key: 'charge',
    service: 'payments',
    name: 'POST /charge',
    start: 155,
    end: 285,
    depth: 2,
    id: '7a085853722dc6d2',
    parent: ORDER_ID,
    attrs: ['http.request.method=POST', 'http.route=/charge', 'http.response.status_code=200', 'app.payment.method=card'],
    events: 'card authorized · +118 ms',
  },
  {
    key: 'save',
    service: 'checkout',
    name: 'INSERT orders',
    start: 290,
    end: 305,
    depth: 2,
    id: 'c4b8e3f1d2a09e57',
    parent: ORDER_ID,
    attrs: ['db.system.name=postgresql', 'db.operation.name=INSERT', 'db.collection.name=orders'],
  },
];

const buildSteps = [
  <>
    The first span is the <b>root span</b>. It covers the whole request, gets a brand-new <b>trace ID</b>, and has no
    parent.
  </>,
  <>
    frontend calls checkout. checkout’s span keeps the <b>same trace ID</b> and records the root’s span ID as its{' '}
    <b>parent</b>.
  </>,
  <>
    Inside checkout: a quick query, then two calls that ran <b>in parallel</b>. Overlapping bars mean the work happened
    at the same time.
  </>,
  <>
    Then the charge and the final insert. A bar’s position says <b>when</b> the work happened; its length says{' '}
    <b>how long</b> it took.
  </>,
  <>
    Each span also carries <b>attributes</b> (key–value details), a <b>status</b>, and timestamped <b>events</b>. That
    is a span’s whole anatomy.
  </>,
];

/** Per step: how many spans exist, which are in focus, which one the table shows, which rows to highlight. */
const BUILD = [
  { show: 1, focus: ['root'], select: 'root', rows: [2, 4] },
  { show: 2, focus: ['order'], select: 'order', rows: [2, 4] },
  { show: 5, focus: ['stock', 'price'], select: 'stock', rows: [5, 6] },
  { show: 7, focus: ['charge', 'save'], select: 'charge', rows: [5, 6] },
  { show: 7, focus: ['charge'], select: 'charge', rows: [7, 8, 9] },
];

function SpanTable({ span, rows }: { span: SpanDef; rows: number[] }) {
  return (
    <KV
      highlight={rows}
      rows={[
        ['name', span.name],
        ['service', span.service],
        ['trace_id', TRACE_ID],
        ['span_id', span.id],
        ['parent_id', span.parent ?? <span className="text-ink-3">none: this is the root</span>],
        ['start', `+${span.start} ms`],
        ['duration', `${span.end - span.start} ms`],
        [
          'attributes',
          <span className="flex flex-col">
            {span.attrs.map((a) => (
              <span key={a}>{a}</span>
            ))}
          </span>,
        ],
        ['status', 'Unset (no error)'],
        ['events', span.events ?? <span className="text-ink-3">none</span>],
      ]}
    />
  );
}

function TraceBuild() {
  return (
    <Figure title="How spans become a trace" steps={buildSteps}>
      {(step) => {
        const b = BUILD[step];
        const spans: WaterfallSpan[] = CHECKOUT.slice(0, b.show).map((s) => ({
          key: s.key,
          service: s.service,
          label: s.name,
          start: s.start,
          end: s.end,
          depth: s.depth,
          state: b.focus.includes(s.key) ? 'active' : 'normal',
        }));
        const selected = CHECKOUT.find((s) => s.key === b.select)!;
        return (
          <div className="grid items-start gap-8 lg:grid-cols-[1.2fr_1fr] lg:gap-6">
            <div className="min-w-0">
              <div className="mb-2 flex items-center gap-2 font-mono text-[11px] text-ink-3">
                <span className="eyebrow !text-[10.5px]">Trace</span>
                {TRACE_ID.slice(0, 8)}…{TRACE_ID.slice(-6)}
                <span className="ml-auto">
                  {b.show} span{b.show === 1 ? '' : 's'}
                </span>
              </div>
              <div className="min-h-[240px]">
                <Waterfall spans={spans} total={320} ticks={4} labelWidth="46%" format={fmt} />
              </div>
            </div>
            <div className="min-w-0">
              <div className="eyebrow mb-2 !text-[10.5px] text-ink-3">Span: {selected.name}</div>
              <SpanTable span={selected} rows={b.rows} />
            </div>
          </div>
        );
      }}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 2: spot the problem in a waterfall                           */
/* ------------------------------------------------------------------ */

type Scenario = 'healthy' | 'slow' | 'n1' | 'error';

interface PSpan {
  key: string;
  service: string;
  name: string;
  start: number;
  end: number;
  depth: number;
  error?: boolean;
}

const sp = (
  key: string,
  service: string,
  name: string,
  start: number,
  end: number,
  depth: number,
  error = false,
): PSpan => ({ key, service, name, start, end, depth, error });

const SCENARIOS: Record<
  Scenario,
  { spans: PSpan[]; critical: string[]; axis: number; ticks: number; note: React.ReactNode }
> = {
  healthy: {
    spans: [
      sp('root', 'frontend', 'POST /checkout', 0, 320, 0),
      sp('order', 'checkout', 'POST /orders', 10, 310, 1),
      sp('cart', 'checkout', 'SELECT cart_items', 20, 45, 2),
      sp('stock', 'inventory', 'GET /stock', 50, 150, 2),
      sp('price', 'pricing', 'GET /quote', 50, 110, 2),
      sp('charge', 'payments', 'POST /charge', 155, 285, 2),
      sp('save', 'checkout', 'INSERT orders', 290, 305, 2),
    ],
    critical: ['root', 'order', 'cart', 'stock', 'charge', 'save'],
    axis: 400,
    ticks: 4,
    note: (
      <>
        Healthy: 320 ms end to end. Inventory and pricing run side by side, so only the slower one,{' '}
        <b>GET /stock</b>, holds the request up. Making pricing faster would save nothing.
      </>
    ),
  },
  slow: {
    spans: [
      sp('root', 'frontend', 'POST /checkout', 0, 1495, 0),
      sp('order', 'checkout', 'POST /orders', 10, 1485, 1),
      sp('cart', 'checkout', 'SELECT cart_items', 20, 1220, 2),
      sp('stock', 'inventory', 'GET /stock', 1225, 1325, 2),
      sp('price', 'pricing', 'GET /quote', 1225, 1285, 2),
      sp('charge', 'payments', 'POST /charge', 1330, 1460, 2),
      sp('save', 'checkout', 'INSERT orders', 1465, 1480, 2),
    ],
    critical: ['root', 'order', 'cart', 'stock', 'charge', 'save'],
    axis: 1600,
    ticks: 4,
    note: (
      <>
        One query, <b>SELECT cart_items</b>, takes 1.2 s of the 1.5 s. Everything after it simply waits. A missing index is
        the usual suspect.
      </>
    ),
  },
  n1: {
    spans: [
      sp('root', 'frontend', 'POST /checkout', 0, 455, 0),
      sp('order', 'checkout', 'POST /orders', 10, 445, 1),
      sp('cart', 'checkout', 'SELECT cart_items', 20, 32, 2),
      sp('q1', 'checkout', 'SELECT products', 35, 61, 2),
      sp('q2', 'checkout', 'SELECT products', 65, 91, 2),
      sp('q3', 'checkout', 'SELECT products', 95, 121, 2),
      sp('q4', 'checkout', 'SELECT products', 125, 151, 2),
      sp('q5', 'checkout', 'SELECT products', 155, 181, 2),
      sp('stock', 'inventory', 'GET /stock', 185, 285, 2),
      sp('price', 'pricing', 'GET /quote', 185, 245, 2),
      sp('charge', 'payments', 'POST /charge', 290, 420, 2),
      sp('save', 'checkout', 'INSERT orders', 425, 440, 2),
    ],
    critical: ['root', 'order', 'cart', 'q1', 'q2', 'q3', 'q4', 'q5', 'stock', 'charge', 'save'],
    axis: 500,
    ticks: 5,
    note: (
      <>
        A <b>staircase</b> of identical queries, one per item in the cart. Each one is quick; together they add about
        135 ms. One query that fetches all five products would do.
      </>
    ),
  },
  error: {
    spans: [
      sp('root', 'frontend', 'POST /checkout', 0, 232, 0, true),
      sp('order', 'checkout', 'POST /orders', 10, 222, 1, true),
      sp('cart', 'checkout', 'SELECT cart_items', 20, 45, 2),
      sp('stock', 'inventory', 'GET /stock', 50, 150, 2),
      sp('price', 'pricing', 'GET /quote', 50, 110, 2),
      sp('charge', 'payments', 'POST /charge', 155, 215, 2, true),
    ],
    critical: ['root', 'order', 'cart', 'stock', 'charge'],
    axis: 300,
    ticks: 3,
    note: (
      <>
        <b>POST /charge</b> failed after 60 ms, and each caller marked its own span as an error too. Follow the red down to
        the deepest span: that is where the trouble started.
      </>
    ),
  },
};

function SpotTheProblem() {
  const [scenario, setScenario] = useState<Scenario>('healthy');
  const [critical, setCritical] = useState(false);
  const s = SCENARIOS[scenario];
  const root = s.spans[0];
  const total = root.end - root.start;
  const errors = s.spans.filter((x) => x.error).length;

  const spans: WaterfallSpan[] = s.spans.map((x) => ({
    key: x.key,
    service: x.service,
    label: x.name,
    start: x.start,
    end: x.end,
    depth: x.depth,
    tone: x.error ? 'bad' : 'accent',
    state: critical ? (s.critical.includes(x.key) ? 'active' : 'dim') : 'normal',
    note: x.error ? `${fmt(x.end - x.start)} · error` : undefined,
  }));

  return (
    <Figure
      title="Find where the time went"
      kind="play"
      onReset={() => {
        setScenario('healthy');
        setCritical(false);
      }}
      controls={
        <Controls>
          <Segmented
            label="What happened to this request?"
            options={[
              { value: 'healthy', label: 'Healthy' },
              { value: 'slow', label: 'Slow query' },
              { value: 'n1', label: 'N+1 queries' },
              { value: 'error', label: 'Failing call' },
            ]}
            value={scenario}
            onChange={setScenario}
          />
          <Toggle label="Highlight the critical path" checked={critical} onChange={setCritical} />
        </Controls>
      }
    >
      <div className="grid gap-6">
        <div className="grid max-w-[460px] grid-cols-3 gap-4">
          <Stat value={fmt(total)} label="end to end" tone={total > 1000 ? 'bad' : total > 400 ? 'warn' : 'neutral'} />
          <Stat value={s.spans.length} label="spans" />
          <Stat value={errors} label="spans with errors" tone={errors ? 'bad' : 'neutral'} />
        </div>
        <Waterfall spans={spans} total={s.axis} ticks={s.ticks} labelWidth="40%" format={fmt} />
        <SceneLabel className="!mt-0 min-h-[3.2em] !text-[14px]">{s.note}</SceneLabel>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* The lesson                                                          */
/* ------------------------------------------------------------------ */

const SPAN_JSON = `{
  "name": "POST /charge",
  "kind": "SERVER",
  "traceId": "4bf92f3577b34da6a3ce929d0e0e4736",
  "spanId": "7a085853722dc6d2",
  "parentSpanId": "b7ad6b7169203331",
  "startTime": "2026-03-14T09:26:53.155Z",
  "endTime": "2026-03-14T09:26:53.285Z",
  "attributes": {
    "http.request.method": "POST",
    "http.route": "/charge",
    "http.response.status_code": 200
  },
  "status": { "code": "UNSET" },
  "resource": { "service.name": "payments" }
}`;

export default function TracesAndSpans() {
  return (
    <>
      <Lead>
        A customer says checkout took four seconds. Your logs confirm the request happened, and a metric shows latency went
        up. Only a trace shows where those four seconds actually went: which service, which call, which query.
      </Lead>

      <h2>A trace is a tree of spans</h2>
      <p>
        A <b>span</b> is one timed piece of work: handling an HTTP request, running a SQL query, calling another service.
        It has a name, a start time and an end time.
      </p>
      <p>
        A <b>trace</b> is every span created for one request, across every service it touched. All of them share one{' '}
        <b>trace ID</b>. Every span except the first also records its <b>parent</b>: the span whose work caused it. Parents
        and children form a tree, and drawn on a timeline, that tree becomes a{' '}
        <Term def="A chart with one bar per span. A bar’s position shows when the work started, its length how long it took, and its indent which span called it.">
          waterfall
        </Term>
        .
      </p>

      <TraceBuild />

      <p>
        Notice what the backend needs to draw this: nothing but the IDs. Each service sends its own spans, separately and
        in no particular order. The backend groups them by trace ID and hangs each span under its parent. How the trace ID
        travels from one service to the next is the subject of the next lesson.
      </p>

      <h2>What’s inside a span?</h2>
      <p>Here is the payments span from that trace, roughly as a backend receives it:</p>

      <CodeBlock
        title="one span, slightly simplified"
        lang="json"
        code={SPAN_JSON}
        caption="On the wire (OTLP) the same fields travel as protobuf, with timestamps in nanoseconds."
      />

      <ul>
        <li>
          <b>Identity.</b> <code>traceId</code> says which request the span belongs to, <code>spanId</code> names this
          span, and <code>parentSpanId</code> points at the span that caused it.
        </li>
        <li>
          <b>Timing.</b> A start and an end timestamp. The duration is simply the difference.
        </li>
        <li>
          <b>Kind.</b> <code>SERVER</code> for handling an incoming request, <code>CLIENT</code> for making an outgoing
          one, <code>INTERNAL</code> for work inside a process. Queues add <code>PRODUCER</code> and{' '}
          <code>CONSUMER</code>.
        </li>
        <li>
          <b>Attributes.</b> Key–value details. Standard names, such as <code>http.response.status_code</code>, mean every
          tool knows what they hold.
        </li>
        <li>
          <b>Status.</b> <code>UNSET</code> by default, <code>ERROR</code> when the work failed. <code>OK</code> exists
          for when a developer explicitly marks success.
        </li>
        <li>
          <b>Resource.</b> Who produced the span, such as <code>service.name</code>. Every span from the same process
          shares it.
        </li>
      </ul>
      <p>
        Spans can also carry <b>events</b>, timestamped notes such as a retry or an exception, and <b>links</b> to spans in
        other traces. Newer OpenTelemetry guidance records events as logs attached to the span instead; trace views show
        them either way.
      </p>

      <h2>Reading a waterfall</h2>
      <p>
        Once you can read the shape of a waterfall, most performance problems jump out at you. Three patterns explain a
        large share of real incidents:
      </p>
      <ul>
        <li>
          <b>One long bar:</b> a single slow operation, often a database query or a third-party API.
        </li>
        <li>
          <b>A staircase:</b> many small, identical calls in a row, usually a loop that should have been one call.
        </li>
        <li>
          <b>Red bars:</b> spans with an error status. The deepest red span is usually where the failure began.
        </li>
      </ul>
      <p>Pick a scenario, find the problem, then switch on the critical path.</p>

      <SpotTheProblem />

      <Insight title="Only the critical path matters">
        The <b>critical path</b> is the chain of spans that decided the total duration. Work that ran in parallel and
        finished early is off it. Making pricing 50 ms faster changes nothing, because the request was waiting for the
        slower inventory call anyway.
      </Insight>

      <Warning title="Gaps are clues too">
        Time inside a span that no child span covers is either work done by that span itself (CPU, waiting on a lock) or
        a call nobody instrumented. If a gap is large, add a span there and find out which.
      </Warning>

      <InProduction title="Name spans for the kind of work, not the instance">
        Keep span names low-cardinality: <code>GET /orders/:id</code>, not <code>GET /orders/8172</code>. Backends group
        and compare spans by name, and a million unique names means a million groups of one. The specific order ID belongs
        in an attribute.
      </InProduction>

      <Deeper title="Why do calls between services often show up twice?">
        <p>
          In a real trace, one call between services usually produces two spans. The caller records a <code>CLIENT</code>{' '}
          span covering the whole round trip; the callee records a <code>SERVER</code> span covering only the handling.
          The difference between the two is time spent on the network and in queues.
        </p>
        <p>
          The figures in this lesson hide the client spans to keep the picture small. In a real trace view, checkout’s
          server span would hang under frontend’s client span, which in turn hangs under the root. Expect real traces to
          have roughly twice the spans you would guess.
        </p>
      </Deeper>

      <Quiz
        question="checkout calls inventory (140 ms) and pricing (60 ms) at the same time, then calls payments (130 ms). Which change makes the whole request faster?"
        options={[
          'Make pricing 50 ms faster',
          'Make inventory 50 ms faster',
          'Add more attributes to every span',
          'Make the root span shorter',
        ]}
        answer={1}
        explain="Pricing finishes long before inventory, so it is not on the critical path: the request waits for inventory either way. Cutting 50 ms from inventory cuts 50 ms from the whole request."
      />

      <Takeaways
        items={[
          <>
            A <b>span</b> is one timed operation. A <b>trace</b> is every span of one request, sharing a trace ID and
            linked by parent IDs into a tree.
          </>,
          <>
            A <b>waterfall</b> shows when (position), how long (length) and who called whom (indent). Long bars,
            staircases and red bars are the usual suspects.
          </>,
          <>
            Speed up the <b>critical path</b>. Work that ran in parallel and finished early doesn’t change the total.
          </>,
        ]}
      />
    </>
  );
}
