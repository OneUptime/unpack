import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { CreditCard, Globe, Inbox, PackageCheck, ShoppingCart } from 'lucide-react';
import {
  Arrow,
  Chip,
  CodeBlock,
  CodeTabs,
  Controls,
  Deeper,
  Figure,
  Group,
  InProduction,
  KV,
  Lead,
  Node,
  Quiz,
  Row,
  SceneLabel,
  Sequence,
  Takeaways,
  Term,
  Toggle,
  Warning,
  Waterfall,
  type SeqActor,
  type SeqMessage,
  type WaterfallSpan,
} from '../../../learn';

const TRACE_ID = '4bf92f3577b34da6a3ce929d0e0e4736';
const FRONTEND_SPAN = '00f067aa0ba902b7';
const CHECKOUT_SPAN = 'b7ad6b7169203331';
const PAYMENTS_SPAN = '7a085853722dc6d2';

const short = (id: string, n = 4) => `${id.slice(0, n)}…${id.slice(-n)}`;

/* ------------------------------------------------------------------ */
/* Figure 1: following traceparent from service to service             */
/* ------------------------------------------------------------------ */

const ACTORS: SeqActor[] = [
  { key: 'frontend', label: 'frontend', icon: Globe },
  { key: 'checkout', label: 'checkout', icon: ShoppingCart },
  { key: 'payments', label: 'payments', icon: CreditCard },
];

const MESSAGES: SeqMessage[] = [
  { from: 'frontend', to: 'checkout', label: 'POST /orders', sub: '+ traceparent' },
  { from: 'checkout', to: 'payments', label: 'POST /charge', sub: '+ traceparent' },
  { from: 'payments', to: 'checkout', label: '200 OK', reply: true },
  { from: 'checkout', to: 'frontend', label: '201 Created', reply: true },
];

const propSteps = [
  <>
    frontend starts a trace with a random <b>trace ID</b>. Before calling checkout, it <b>injects</b> the trace context
    into a <code>traceparent</code> header.
  </>,
  <>
    checkout <b>extracts</b> the header. Its new span reuses the trace ID and records frontend’s span ID as its{' '}
    <b>parent</b>. Only its own span ID is new.
  </>,
  <>
    When checkout calls payments, the trace ID stays the same, but the parent field now carries <b>checkout’s</b> span
    ID.
  </>,
  <>
    The last field holds <b>flags</b>. <code>01</code> means “sampled”: the caller is recording this trace, so services
    downstream should record it too.
  </>,
  <>
    Responses need no header. Every span already knows its trace and its parent, so the backend can rebuild the whole
    tree.
  </>,
];

type Field = 'version' | 'trace' | 'parent' | 'flags';

const PROP = [
  { msg: 0, parent: FRONTEND_SPAN, focus: 'trace', span: 'frontend' },
  { msg: 0, parent: FRONTEND_SPAN, focus: 'parent', span: 'checkout' },
  { msg: 1, parent: CHECKOUT_SPAN, focus: 'parent', span: 'payments' },
  { msg: 1, parent: CHECKOUT_SPAN, focus: 'flags', span: 'payments' },
  { msg: 3, parent: CHECKOUT_SPAN, focus: null, span: 'payments' },
] as const;

const NEW_SPANS: Record<string, { trace: string; parent: string | null; id: string }> = {
  frontend: { trace: 'new, random', parent: null, id: FRONTEND_SPAN },
  checkout: { trace: 'from header', parent: FRONTEND_SPAN, id: CHECKOUT_SPAN },
  payments: { trace: 'from header', parent: CHECKOUT_SPAN, id: PAYMENTS_SPAN },
};

function TraceparentCard({ parent, focus, hop }: { parent: string; focus: Field | null; hop: string }) {
  const parts: { key: Field; value: string; label: string }[] = [
    { key: 'version', value: '00', label: 'version' },
    { key: 'trace', value: TRACE_ID, label: 'trace ID · 16 bytes' },
    { key: 'parent', value: parent, label: 'parent span ID · 8 bytes' },
    { key: 'flags', value: '01', label: 'flags' },
  ];
  return (
    <div className="min-w-0 rounded-2xl border border-line-2 bg-surface p-4 shadow-sm">
      <div className="mb-2.5 flex items-center justify-between gap-3 font-mono text-[11px] text-ink-3">
        <span>traceparent</span>
        <span className="truncate">{hop}</span>
      </div>
      <div className="flex flex-wrap items-start gap-x-1 gap-y-2 font-mono text-[12.5px] leading-tight">
        {parts.map((p, i) => (
          <React.Fragment key={p.key}>
            {i > 0 && <span className="py-1 text-ink-4">-</span>}
            <span className="flex min-w-0 flex-col">
              <motion.span
                key={p.value}
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                className={[
                  'break-all rounded-md px-1.5 py-1 transition-colors duration-300',
                  focus === p.key ? 'bg-accent-soft font-semibold text-accent-ink' : 'text-ink',
                ].join(' ')}
              >
                {p.value}
              </motion.span>
              <span className={`mt-1 px-1.5 text-[10px] ${focus === p.key ? 'text-accent-ink' : 'text-ink-3'}`}>
                {p.label}
              </span>
            </span>
          </React.Fragment>
        ))}
      </div>
    </div>
  );
}

function FollowTheHeader() {
  return (
    <Figure title="Following traceparent from service to service" steps={propSteps}>
      {(step) => {
        const p = PROP[step];
        const span = NEW_SPANS[p.span];
        const hop = p.msg === 0 ? 'frontend → checkout' : 'checkout → payments';
        return (
          <div className="mx-auto grid max-w-[860px] gap-7">
            <Sequence actors={ACTORS} messages={MESSAGES} step={p.msg} />
            <div className="grid items-start gap-4 md:grid-cols-[1.45fr_1fr]">
              <TraceparentCard parent={p.parent} focus={p.focus} hop={hop} />
              <div className="min-w-0">
                <div className="eyebrow mb-2 !text-[10.5px] text-ink-3">New span in {p.span}</div>
                <KV
                  highlight={step === 1 || step === 2 ? [0, 1] : []}
                  rows={[
                    [
                      'trace_id',
                      <span className="flex flex-wrap items-center gap-1.5">
                        {short(TRACE_ID)}
                        <Chip tone={span.parent ? 'accent' : 'neutral'}>{span.trace}</Chip>
                      </span>,
                    ],
                    [
                      'parent',
                      span.parent ? (
                        <span className="flex flex-wrap items-center gap-1.5">
                          {short(span.parent)}
                          <Chip tone="accent">from header</Chip>
                        </span>
                      ) : (
                        <span className="text-ink-3">none: root span</span>
                      ),
                    ],
                    [
                      'span_id',
                      <span className="flex flex-wrap items-center gap-1.5">
                        {short(span.id)}
                        <Chip>new</Chip>
                      </span>,
                    ],
                  ]}
                />
              </div>
            </div>
          </div>
        );
      }}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 2: break the chain at a queue                                */
/* ------------------------------------------------------------------ */

const PUBLISH_SPAN = '3e1d9b07a5c4f218';

const FIRST_HALF: WaterfallSpan[] = [
  { key: 'f', service: 'frontend', label: 'POST /checkout', start: 0, end: 180, depth: 0 },
  { key: 'c', service: 'checkout', label: 'POST /orders', start: 10, end: 170, depth: 1 },
  { key: 'p', service: 'checkout', label: 'publish order-placed', start: 120, end: 135, depth: 2 },
];

const SECOND_HALF = (connected: boolean): WaterfallSpan[] => [
  {
    key: 'w',
    service: 'worker',
    label: 'process order-placed',
    start: 420,
    end: 640,
    depth: connected ? 3 : 0,
    tone: connected ? 'accent' : 'warn',
  },
  {
    key: 'e',
    service: 'email',
    label: 'POST /send',
    start: 470,
    end: 610,
    depth: connected ? 4 : 1,
    tone: connected ? 'accent' : 'warn',
  },
];

function TraceCard({
  id,
  spans,
  tone,
  tag,
}: {
  id: string;
  spans: WaterfallSpan[];
  tone: 'accent' | 'warn';
  tag: React.ReactNode;
}) {
  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-2xl border border-line-2 bg-surface px-3 pb-2 pt-2.5 shadow-sm sm:px-4"
    >
      <div className="mb-1 flex flex-wrap items-center gap-2 font-mono text-[11px] text-ink-3">
        <span className="eyebrow !text-[10.5px]">Trace</span>
        <span className="text-ink">{short(id, 6)}</span>
        <span>
          · {spans.length} span{spans.length === 1 ? '' : 's'}
        </span>
        <span className="ml-auto">
          <Chip tone={tone === 'warn' ? 'warn' : 'ok'}>{tag}</Chip>
        </span>
      </div>
      <Waterfall spans={spans} total={800} ticks={4} labelWidth="42%" />
    </motion.div>
  );
}

function BreakTheChain() {
  const [propagate, setPropagate] = useState(true);
  return (
    <Figure
      title="One trace, or two? Follow an order through a queue"
      kind="play"
      onReset={() => setPropagate(true)}
      controls={
        <Controls>
          <Toggle label="Copy the trace context into message headers" checked={propagate} onChange={setPropagate} />
        </Controls>
      }
    >
      <div className="grid gap-8">
        <Row gap={3}>
          <Node icon={ShoppingCart} label="checkout" sub="producer" size="sm" />
          <Arrow label="publish" flow />
          <Group label="queue · order-placed" icon={Inbox} dashed={false} className="w-full max-w-[330px]">
            <KV
              highlight={propagate ? [2] : []}
              rows={[
                ['body', '{"orderId":"ord_8f2k"}'],
                ['content-type', 'application/json'],
                [
                  'traceparent',
                  propagate ? (
                    <span>
                      00-{short(TRACE_ID)}-{short(PUBLISH_SPAN)}-01
                    </span>
                  ) : (
                    <span className="text-bad">missing</span>
                  ),
                ],
              ]}
            />
          </Group>
          <Arrow label="consume" flow />
          <Node
            icon={PackageCheck}
            label="worker"
            sub={propagate ? 'continues trace' : 'starts a new one'}
            size="sm"
            tone={propagate ? 'neutral' : 'warn'}
            status={propagate ? 'ok' : 'warn'}
          />
        </Row>

        <div className="grid min-h-[300px] content-start gap-3">
          {propagate ? (
            <TraceCard
              key="one"
              id={TRACE_ID}
              spans={[...FIRST_HALF, ...SECOND_HALF(true)]}
              tone="accent"
              tag="one connected trace"
            />
          ) : (
            <>
              <TraceCard key="a" id={TRACE_ID} spans={FIRST_HALF} tone="accent" tag="ends at the queue" />
              <TraceCard
                key="b"
                id="e1c7a6d0f3b2489c9d5e7f1a2b3c9a02"
                spans={SECOND_HALF(false)}
                tone="warn"
                tag="new root, no parent"
              />
            </>
          )}
          <SceneLabel className="!mt-1 !text-[14px]">
            {propagate ? (
              <>
                One trace from the click to the email. The worker read <code>traceparent</code> from the message and
                continued the same trace, even though it ran after the HTTP response had gone back.
              </>
            ) : (
              <>
                Two traces that nothing connects. The worker found no context, so it started a new trace, and the email
                can’t be traced back to the order that caused it.
              </>
            )}
          </SceneLabel>
        </div>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* The lesson                                                          */
/* ------------------------------------------------------------------ */

const NODE_QUEUE = `import { context, propagation, trace, SpanKind } from '@opentelemetry/api';

const tracer = trace.getTracer('orders');

// Producer: write the current trace context into the message headers
const headers: Record<string, string> = {};
propagation.inject(context.active(), headers);
await queue.publish('order-placed', { body: order, headers });

// Consumer: read it back, then start a span inside that context
const parent = propagation.extract(context.active(), message.headers);
await tracer.startActiveSpan('process order-placed', { kind: SpanKind.CONSUMER }, parent, async (span) => {
  await handle(message.body);
  span.end();
});`;

const PY_QUEUE = `from opentelemetry import trace
from opentelemetry.propagate import extract, inject
from opentelemetry.trace import SpanKind

tracer = trace.get_tracer("orders")

# Producer: write the current trace context into the message headers
headers = {}
inject(headers)
queue.publish("order-placed", body=order, headers=headers)

# Consumer: read it back, then start a span inside that context
ctx = extract(message.headers)
with tracer.start_as_current_span("process order-placed", context=ctx, kind=SpanKind.CONSUMER):
    handle(message.body)`;

export default function ContextPropagation() {
  return (
    <>
      <Lead>
        Every service creates its own spans, in its own process, with no shared memory. Yet the backend shows them as one
        connected trace. The trick is one small HTTP header that each service reads on the way in and writes on the way
        out.
      </Lead>

      <h2>Each service only knows its own spans</h2>
      <p>
        Look at a request from checkout’s point of view. A request arrives, checkout does some work, and its spans go off
        to a Collector. It has no idea that frontend started this request, or that frontend’s spans are already on their
        way to the same backend.
      </p>
      <p>
        Left alone, checkout would start a brand-new trace for every request, and the backend would show three unrelated
        fragments instead of one story. To join them up, each service must tell the next one two things: which trace this
        is, and which span made the call. Those IDs, plus a few flags, are the{' '}
        <Term def="The identifiers that tie a piece of work to a trace: the trace ID, the current span ID and the trace flags.">
          trace context
        </Term>
        , and passing them along is called <b>context propagation</b>.
      </p>

      <h2>The traceparent header</h2>
      <p>
        There is a W3C standard for this, called Trace Context, and OpenTelemetry uses it by default. It defines one header,{' '}
        <code>traceparent</code>, made of four fields separated by dashes. Step through a checkout and watch it change at
        every hop.
      </p>

      <FollowTheHeader />

      <p>
        Two verbs do all the work. Before an outgoing call, a{' '}
        <Term def="The component that knows a header format. It writes the current context into a request (inject) and reads it back out of one (extract).">
          propagator
        </Term>{' '}
        <b>injects</b> the current context into the request’s headers. When a request arrives, it <b>extracts</b> the
        context and makes it the parent of the new span. With auto-instrumentation, both happen inside your HTTP and gRPC
        libraries; you never touch the header yourself.
      </p>

      <h2>Where traces break</h2>
      <p>
        Propagation fails silently. Nothing crashes; you just get two short traces where there should be one long one. The
        usual culprit is a hop that isn’t plain HTTP: a message queue, a scheduled job, a home-grown RPC library, or a
        proxy that drops headers it doesn’t recognise. Try it with a queue.
      </p>

      <BreakTheChain />

      <p>
        Instrumentation for popular queue clients, such as Kafka, RabbitMQ and Amazon SQS, copies the context into message
        headers for you. For anything custom, use the propagation API yourself: inject on the producer side, extract on the
        consumer side.
      </p>

      <CodeTabs
        tabs={[
          { label: 'Node.js', lang: 'ts', code: NODE_QUEUE },
          { label: 'Python', lang: 'python', code: PY_QUEUE },
        ]}
      />

      <p>
        Inside one process, context travels differently. The SDK keeps the current span in a context object: a thread-local
        in Java, <code>contextvars</code> in Python, <code>AsyncLocalStorage</code> in Node.js. New spans take their parent
        from it automatically. It can get lost when work jumps to a thread pool or a callback the instrumentation doesn’t
        know about, and in Go there is no magic at all: you pass a <code>ctx</code> argument through every call.
      </p>

      <h2>Baggage: your own values, along for the ride</h2>
      <p>
        Sometimes a service deep in the call chain needs a fact that only the edge knows, such as the customer’s tenant or
        which checkout variant they are seeing. <b>Baggage</b> is a second W3C header that carries your own key–value pairs
        next to the trace context:
      </p>

      <CodeBlock
        title="an outgoing request from checkout"
        lang="http"
        code={`POST /charge HTTP/1.1
Host: payments.internal
traceparent: 00-4bf92f3577b34da6a3ce929d0e0e4736-b7ad6b7169203331-01
baggage: tenant.id=acme,checkout.variant=express`}
      />

      <p>
        Any service downstream can read <code>tenant.id</code> and act on it: tag its spans, pick a database shard, apply a
        feature flag. Baggage is not copied onto spans automatically; you read the values you want and set them as
        attributes, or add a span processor that does it for you.
      </p>

      <Warning title="Baggage leaves the building">
        Baggage rides, in plain text, on every outgoing request your instrumented code makes, including calls to
        third-party APIs. Never put personal data, tokens or secrets in it, and keep it small.
      </Warning>

      <InProduction title="Mixed header formats">
        Older systems often use Zipkin’s B3 headers or a cloud provider’s own format instead of <code>traceparent</code>.
        Where two neighbours disagree, the trace breaks at their border. During a migration, configure both, for example{' '}
        <code>OTEL_PROPAGATORS=tracecontext,baggage,b3</code>. At the public edge, some teams also ignore incoming trace
        headers, so outside callers can’t pick your trace IDs or force sampling.
      </InProduction>

      <Deeper title="What else travels: tracestate, and the parent you don’t see">
        <p>
          Next to <code>traceparent</code>, the standard defines <code>tracestate</code>: a list of vendor-specific values,
          such as <code>tracestate: congo=t61rcWkgMzE</code>, that different tools can carry without clashing.
          OpenTelemetry itself uses an entry there, under the key <code>ot</code>, for details such as sampling
          thresholds.
        </p>
        <p>
          The parent ID in the header is also usually not the caller’s main span. Instrumented HTTP clients wrap each
          outgoing call in its own <code>CLIENT</code> span, and that span’s ID is what travels. So in a full trace view,
          checkout’s server span hangs under frontend’s client span, which hangs under frontend’s server span.
        </p>
      </Deeper>

      <Quiz
        question="checkout receives traceparent: 00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01. What does its new span look like?"
        options={[
          'A new random trace ID, and no parent',
          'Trace ID 4bf92f35…4736, parent 00f067aa0ba902b7, and a new span ID of its own',
          'Trace ID 00f067aa0ba902b7, with parent 4bf92f35…4736',
          'Span ID 00f067aa0ba902b7, the same as the caller’s',
        ]}
        answer={1}
        explain="The trace ID is copied so the span joins the same trace, and the incoming span ID becomes its parent. The span gets a fresh span ID of its own, which is what it will send in the next traceparent."
      />

      <Takeaways
        items={[
          <>
            Services share no memory, so the <b>trace context</b> travels with each request: the trace ID, the caller’s
            span ID and the flags.
          </>,
          <>
            Over HTTP it rides in the W3C <code>traceparent</code> header: <b>injected</b> on the way out,{' '}
            <b>extracted</b> on the way in. Instrumentation libraries do both for you.
          </>,
          <>
            Any hop that drops the context (a queue, a proxy, an uninstrumented service) <b>splits the trace</b> in two.
            Baggage travels the same way, so keep secrets out of it.
          </>,
        ]}
      />
    </>
  );
}
