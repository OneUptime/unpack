import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Check, X } from 'lucide-react';
import {
  Chip,
  CodeBlock,
  CodeTabs,
  Controls,
  Deeper,
  Figure,
  InProduction,
  KV,
  Lead,
  Quiz,
  SceneLabel,
  Segmented,
  Stat,
  Table,
  Takeaways,
  Term,
  Toggle,
  Warning,
  Waterfall,
  type WaterfallSpan,
} from '../../../learn';

/* ------------------------------------------------------------------ */
/* Figure 1: what the agent sees, and what only you can add            */
/* ------------------------------------------------------------------ */

const gapSteps = [
  <>
    Zero-code instrumentation gives you the server span, every SQL query and the outgoing HTTP call, without touching
    your code.
  </>,
  <>
    But look at the <b>gap</b>: for half a second, no child span at all. The agent knows libraries, not your own
    functions.
  </>,
  <>
    Wrap that code in a <b>manual span</b> called <code>apply-discounts</code>, and the gap gets a name and a duration.
  </>,
  <>
    Then add <b>attributes</b> only your code knows. Now you can see why: this cart has 48 items, and big carts are the
    slow ones.
  </>,
];

const AUTO = [
  { key: 'server', label: 'POST /checkout', start: 0, end: 900, depth: 0 },
  { key: 'select', label: 'SELECT cart_items', start: 15, end: 40, depth: 1 },
  { key: 'charge', label: 'POST /charge', start: 565, end: 860, depth: 1 },
  { key: 'insert', label: 'INSERT orders', start: 865, end: 890, depth: 1 },
];

function gapSpans(step: number): WaterfallSpan[] {
  const auto: WaterfallSpan[] = AUTO.map((s) => ({ ...s, tone: 'neutral' }));
  const middle: WaterfallSpan =
    step === 1
      ? { key: 'gap', label: '(no spans)', start: 45, end: 555, depth: 1, state: 'ghost', note: '510ms gap' }
      : { key: 'gap', label: 'apply-discounts', start: 45, end: 555, depth: 1, tone: 'accent', state: 'active' };
  if (step === 0) return auto;
  return [auto[0], auto[1], middle, auto[2], auto[3]];
}

function GapDetails({ step }: { step: number }) {
  if (step === 0) {
    return (
      <KV
        highlight={[1]}
        rows={[
          ['span', 'POST /checkout'],
          ['made by', 'auto-instrumentation'],
          [
            'attributes',
            <span className="flex flex-col">
              <span>http.request.method=POST</span>
              <span>http.route=/checkout</span>
              <span>http.response.status_code=200</span>
            </span>,
          ],
        ]}
      />
    );
  }
  if (step === 1) {
    return (
      <KV
        highlight={[0]}
        rows={[
          ['span', <span className="text-warn">none</span>],
          ['time', '45 → 555 ms'],
          ['inside', 'your own code: invisible to the agent'],
        ]}
      />
    );
  }
  return (
    <KV
      highlight={step === 3 ? [2] : [1]}
      rows={[
        ['span', 'apply-discounts'],
        ['made by', 'you: three lines of code'],
        [
          'attributes',
          step === 3 ? (
            <span className="flex flex-col">
              <span className="font-semibold">app.cart.items=48</span>
              <span>app.customer.tier=gold</span>
              <span>app.coupon.code=SPRING</span>
            </span>
          ) : (
            <span className="text-ink-3">none yet</span>
          ),
        ],
      ]}
    />
  );
}

function FillTheGaps() {
  return (
    <Figure title="What the agent sees, and what only you can add" steps={gapSteps}>
      {(step) => (
        <div className="grid items-start gap-8 lg:grid-cols-[1.3fr_1fr] lg:gap-6">
          <div className="min-w-0">
            <div className="min-h-[190px]">
              <Waterfall spans={gapSpans(step)} total={900} ticks={3} labelWidth="40%" />
            </div>
            <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-[12px] text-ink-3">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-4 rounded-[4px] border border-line-3 bg-surface-3" /> automatic
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-4 rounded-[4px] bg-accent" /> added by you
              </span>
            </div>
          </div>
          <div className="min-w-0">
            <div className="eyebrow mb-2 !text-[10.5px] text-ink-3">{step === 1 ? 'The gap' : 'Selected span'}</div>
            <GapDetails step={step} />
            {step === 3 && (
              <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="mt-3">
                <SceneLabel className="!mt-0 !text-left">
                  Group by <code>app.cart.items</code>: carts of 3 items spend about 30 ms here, carts of 48 about
                  500 ms.
                </SceneLabel>
              </motion.div>
            )}
          </div>
        </div>
      )}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 2: is this a good attribute?                                 */
/* ------------------------------------------------------------------ */

type Target = 'span' | 'metric';
type AttrKey = 'route' | 'tier' | 'order' | 'email';

const ATTRS: {
  key: AttrKey;
  name: string;
  example: string;
  values: number;
  span: [boolean, string];
  metric: [boolean, string];
}[] = [
  {
    key: 'route',
    name: 'http.route',
    example: '/checkout',
    values: 12,
    span: [true, 'Standard name, few values: ideal for grouping.'],
    metric: [true, 'About 12 routes: cheap to split a chart by.'],
  },
  {
    key: 'tier',
    name: 'app.customer.tier',
    example: 'gold',
    values: 3,
    span: [true, 'Business context only your code knows.'],
    metric: [true, '3 tiers: compare them on one dashboard.'],
  },
  {
    key: 'order',
    name: 'app.order.id',
    example: 'ord_8f2k1',
    values: 1_000_000,
    span: [true, 'Unique per request, and that’s fine on a span: you can find one exact order.'],
    metric: [false, 'A new time series for every order. Memory and cost explode.'],
  },
  {
    key: 'email',
    name: 'user.email',
    example: 'ana@example.com',
    values: 200_000,
    span: [false, 'Personal data, now stored for weeks. Use an opaque user ID, or delete it in the Collector.'],
    metric: [false, 'Personal data, and one time series per customer.'],
  },
];

function formatCount(n: number) {
  if (n >= 1e12) return `${+(n / 1e12).toFixed(1)} trillion`;
  if (n >= 1e9) return `${+(n / 1e9).toFixed(1)} billion`;
  if (n >= 1e6) return `${+(n / 1e6).toFixed(1)} million`;
  return n.toLocaleString('en-US');
}

function AttributeCheck() {
  const [target, setTarget] = useState<Target>('span');
  const [on, setOn] = useState<Record<AttrKey, boolean>>({ route: true, tier: true, order: true, email: false });
  const chosen = ATTRS.filter((a) => on[a.key]);
  const series = chosen.reduce((n, a) => n * a.values, 1);
  const seriesTone = series <= 1000 ? 'ok' : series <= 100_000 ? 'warn' : 'bad';

  return (
    <Figure
      title="Is this a good attribute?"
      kind="play"
      onReset={() => {
        setTarget('span');
        setOn({ route: true, tier: true, order: true, email: false });
      }}
      controls={
        <Controls>
          <Segmented
            label="Attach the attributes to"
            options={[
              { value: 'span', label: 'Each span' },
              { value: 'metric', label: 'A metric' },
            ]}
            value={target}
            onChange={setTarget}
          />
          <div className="flex flex-wrap gap-x-5 gap-y-3">
            {ATTRS.map((a) => (
              <Toggle
                key={a.key}
                label={<span className="font-mono text-[12.5px]">{a.name}</span>}
                checked={on[a.key]}
                onChange={(v) => setOn((o) => ({ ...o, [a.key]: v }))}
              />
            ))}
          </div>
        </Controls>
      }
    >
      <div className="mx-auto grid max-w-[880px] items-start gap-8 md:grid-cols-2">
        <div className="min-w-0">
          {target === 'span' ? (
            <>
              <div className="eyebrow mb-2 !text-[10.5px] text-ink-3">One span</div>
              <KV
                rows={[
                  ['name', 'POST /checkout'],
                  ...chosen.map(
                    (a): [React.ReactNode, React.ReactNode] => [
                      a.name,
                      <span className={a.key === 'email' ? 'text-bad' : ''}>{a.example}</span>,
                    ],
                  ),
                ]}
              />
              <p className="mt-3 text-[13px] leading-snug text-ink-3">
                Every span is stored as its own event, so each one can carry its own values.
              </p>
            </>
          ) : (
            <>
              <div className="eyebrow mb-2 !text-[10.5px] text-ink-3">One metric</div>
              <div className="rounded-xl border border-line-2 bg-surface p-3.5">
                <div className="font-mono text-[12px] font-medium text-ink">http.server.request.duration</div>
                <div className="mt-1 text-[12px] text-ink-3">One time series per unique combination of:</div>
                <div className="mt-2 flex min-h-[22px] flex-wrap gap-1">
                  {chosen.length ? (
                    chosen.map((a) => (
                      <Chip key={a.key} tone={a.metric[0] ? 'neutral' : 'bad'}>
                        {a.name}
                      </Chip>
                    ))
                  ) : (
                    <span className="font-mono text-[11px] text-ink-4">no attributes</span>
                  )}
                </div>
              </div>
              <Stat className="mt-4" value={formatCount(series)} label="time series, worst case" tone={seriesTone} />
            </>
          )}
        </div>

        <div className="min-w-0">
          <div className="eyebrow mb-2 !text-[10.5px] text-ink-3">Verdict</div>
          {chosen.length === 0 && <p className="text-[13.5px] text-ink-3">Switch on an attribute to judge it.</p>}
          <ul className="grid gap-3">
            {chosen.map((a) => {
              const [good, why] = a[target];
              return (
                <motion.li
                  key={`${a.key}-${target}`}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex gap-2.5"
                >
                  <span
                    className={`mt-0.5 grid size-5 shrink-0 place-items-center rounded-full ${good ? 'bg-ok-soft text-ok' : 'bg-bad-soft text-bad'}`}
                  >
                    {good ? <Check className="size-3.5" /> : <X className="size-3.5" />}
                  </span>
                  <span className="flex min-w-0 flex-col gap-0.5 text-[13.5px] leading-snug text-ink-2">
                    <span className="font-mono text-[12.5px] font-medium text-ink">{a.name}</span>
                    <span>{why}</span>
                  </span>
                </motion.li>
              );
            })}
          </ul>
        </div>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* The lesson                                                          */
/* ------------------------------------------------------------------ */

const ZERO_NODE = `npm install @opentelemetry/api @opentelemetry/auto-instrumentations-node

export OTEL_SERVICE_NAME=checkout
node --require @opentelemetry/auto-instrumentations-node/register app.js`;

const ZERO_PY = `pip install opentelemetry-distro opentelemetry-exporter-otlp
opentelemetry-bootstrap -a install   # adds instrumentation for the libraries you use

export OTEL_SERVICE_NAME=checkout
opentelemetry-instrument python app.py`;

const ZERO_JAVA = `curl -LO https://github.com/open-telemetry/opentelemetry-java-instrumentation/releases/latest/download/opentelemetry-javaagent.jar

export OTEL_SERVICE_NAME=checkout
java -javaagent:opentelemetry-javaagent.jar -jar app.jar`;

const MANUAL_NODE = `import { trace, SpanStatusCode } from '@opentelemetry/api';

const tracer = trace.getTracer('checkout');

export async function applyDiscounts(cart: Cart) {
  return tracer.startActiveSpan('apply-discounts', async (span) => {
    span.setAttribute('app.cart.items', cart.items.length);
    span.setAttribute('app.customer.tier', cart.customer.tier);
    try {
      return await discounts.apply(cart);
    } catch (err) {
      span.setStatus({ code: SpanStatusCode.ERROR, message: String(err) });
      throw err;
    } finally {
      span.end();
    }
  });
}`;

const MANUAL_PY = `from opentelemetry import trace

tracer = trace.get_tracer("checkout")

def apply_discounts(cart):
    # The with-block ends the span for you, and marks it
    # as an error if an exception escapes.
    with tracer.start_as_current_span("apply-discounts") as span:
        span.set_attribute("app.cart.items", len(cart.items))
        span.set_attribute("app.customer.tier", cart.customer.tier)
        return discounts.apply(cart)`;

export default function Instrumentation() {
  return (
    <>
      <Lead>
        Most of a trace can come for free: switch on an agent and every HTTP request and SQL query appears. But the free
        spans can’t know what your code means: which customer, which cart, which discount rule. That part you add by hand,
        and it is often the part that explains the incident.
      </Lead>

      <h2>Zero-code: let an agent do it</h2>
      <p>
        <b>Zero-code instrumentation</b>, also called auto-instrumentation, starts before your application and wraps the
        libraries it recognises: the web framework, the HTTP client, the database driver, gRPC, Kafka. Every call through
        them becomes a span with standard attributes, and context propagation comes along for free.
      </p>
      <p>
        How it hooks in depends on the language. Java uses an agent that rewrites classes as they load; Python and Node.js
        patch the libraries’ functions as your app starts. Either way, setup is a couple of commands:
      </p>

      <CodeTabs
        tabs={[
          { label: 'Node.js', lang: 'bash', code: ZERO_NODE },
          { label: 'Python', lang: 'bash', code: ZERO_PY },
          { label: 'Java', lang: 'bash', code: ZERO_JAVA },
        ]}
      />

      <p>
        All three send OTLP to a Collector on <code>localhost</code> by default. Set{' '}
        <code>OTEL_EXPORTER_OTLP_ENDPOINT</code> to send it somewhere else.
      </p>

      <h2>What the agent can’t see</h2>
      <p>
        The agent only knows libraries. Your own functions, such as pricing rules, fraud checks or a slow loop, are
        invisible to it. In a waterfall, they show up as gaps.
      </p>

      <FillTheGaps />

      <h2>Adding your own spans</h2>
      <p>
        A manual span takes a few lines: get a{' '}
        <Term def="The object that creates spans. You get one per library or module, named after it, and reuse it.">
          tracer
        </Term>{' '}
        once, start a span around the work, add attributes, and make sure the span ends, even when the code throws.
      </p>

      <CodeTabs
        tabs={[
          { label: 'Node.js', lang: 'ts', code: MANUAL_NODE },
          { label: 'Python', lang: 'python', code: MANUAL_PY },
        ]}
      />

      <p>Two details matter:</p>
      <ul>
        <li>
          Start it as the <b>active</b> span (<code>startActiveSpan</code>, <code>start_as_current_span</code>). Then
          everything it calls, including auto-instrumented queries, nests underneath it.
        </li>
        <li>
          Mark failures with an <b>error status</b>. For the details, log the exception: logs sent through OpenTelemetry
          carry the current trace and span IDs. (Attaching exceptions to the span itself as span events is the older approach, and is
          being phased out in favour of these logs.)
        </li>
      </ul>

      <h2>Semantic conventions: everyone spells it the same way</h2>
      <p>
        An attribute is only useful if tools know what it means. OpenTelemetry’s <b>semantic conventions</b> define
        standard names for common operations, so an HTTP span from a Java service and one from a Python service look the
        same to your backend, and its built-in dashboards just work. The HTTP and database names were renamed when they
        became stable, so you will meet both:
      </p>

      <Table
        head={['What it holds', 'Older name', 'Current, stable name']}
        highlightCol={2}
        rows={[
          ['HTTP method', <code>http.method</code>, <code>http.request.method</code>],
          ['Response status', <code>http.status_code</code>, <code>http.response.status_code</code>],
          ['Full URL (client)', <code>http.url</code>, <code>url.full</code>],
          ['Host being called', <code>net.peer.name</code>, <code>server.address</code>],
          ['Database product', <code>db.system</code>, <code>db.system.name</code>],
          ['Query text', <code>db.statement</code>, <code>db.query.text</code>],
        ]}
      />

      <p>
        Conventions also cover the{' '}
        <Term def="Attributes that describe the process producing the telemetry, such as its service name and version. They are attached to every span, metric and log it emits.">
          resource
        </Term>
        : the attributes that describe the process itself and are attached to every signal it emits. Set them once,
        through the environment:
      </p>

      <CodeBlock
        lang="bash"
        code={`export OTEL_SERVICE_NAME=checkout
export OTEL_RESOURCE_ATTRIBUTES=service.version=1.4.2,deployment.environment.name=production`}
      />

      <Warning title="Old names and new names, side by side">
        A dashboard that filters on <code>http.status_code</code> silently misses spans that say{' '}
        <code>http.response.status_code</code>. While you migrate, many instrumentations can emit both names: set{' '}
        <code>OTEL_SEMCONV_STABILITY_OPT_IN=http/dup</code>, update the dashboards, then switch to <code>http</code>.
      </Warning>

      <h2>What makes a good attribute?</h2>
      <p>
        Good attributes answer the questions people ask during an incident: which customer? which plan? which feature flag?
        But where an attribute goes changes what “good” means. Switch between a span and a metric and watch the verdicts
        flip.
      </p>

      <AttributeCheck />

      <ul>
        <li>
          Use a <b>standard name</b> when one exists. Prefix your own with a namespace, such as <code>app.</code> or your
          company’s name.
        </li>
        <li>
          On spans, <b>high cardinality is fine</b>: each span is a single event, and a unique order ID makes it findable.
        </li>
        <li>
          On metrics, keep values to a <b>small, fixed set</b>. Every new combination is another time series to store.
        </li>
        <li>
          <b>No personal data or secrets</b>, and keep values short: an ID, not a request body.
        </li>
      </ul>

      <InProduction title="Instrument in layers">
        Start with zero-code instrumentation everywhere. Then read real traces, find the gaps that matter, and add manual
        spans there. Last, add the handful of business attributes your on-call engineers keep asking for. Most services
        need only a few manual spans.
      </InProduction>

      <Deeper title="Libraries that instrument themselves">
        <p>
          A growing number of libraries call the OpenTelemetry API directly, so their spans and metrics appear with no
          agent or plugin at all. Because the API does nothing until an SDK is installed, users who don’t use OpenTelemetry
          pay almost nothing for it.
        </p>
        <p>
          When a library offers this native instrumentation, prefer it over a separate instrumentation package: it is
          maintained by the people who know the library best, and it can’t fall behind the library’s own releases.
        </p>
      </Deeper>

      <Quiz
        question="Auto-instrumentation is on, yet the waterfall shows a 400 ms gap inside POST /orders with no child spans. What is the best next step?"
        options={[
          'Switch to a different backend',
          'Add a manual span around the code that runs during that gap',
          'Raise the sampling rate to 100%',
          'Add the customer’s email as an attribute',
        ]}
        answer={1}
        explain="The agent only sees the libraries it knows. A gap means your own code (or an unknown library) ran there, so wrapping that code in a manual span, ideally with a few attributes, shows what is taking the time."
      />

      <Takeaways
        items={[
          <>
            <b>Zero-code instrumentation</b> wraps well-known libraries at startup: web frameworks, HTTP clients,
            databases, queues. Turn it on first, everywhere.
          </>,
          <>
            <b>Manual spans</b> cover your own code, and <b>attributes</b> add the business context that explains what
            you see.
          </>,
          <>
            Use <b>semantic convention</b> names, keep metric attributes low-cardinality, and never record personal data
            or secrets.
          </>,
        ]}
      />
    </>
  );
}
