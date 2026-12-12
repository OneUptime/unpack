import React, { useState } from 'react';
import {
  Activity,
  Box,
  Cloud,
  Code2,
  CreditCard,
  Database,
  Globe,
  Puzzle,
  ScrollText,
  ShoppingCart,
  Waypoints,
  Workflow,
  Wrench,
} from 'lucide-react';
import {
  Analogy,
  Arrow,
  BarChart,
  Brick,
  Chip,
  CodeBlock,
  CodeCard,
  Col,
  Controls,
  Deeper,
  Figure,
  Group,
  InProduction,
  KV,
  Lead,
  Node,
  Note,
  Quiz,
  Row,
  Segmented,
  Stat,
  Table,
  Takeaways,
  Term,
  Waterfall,
} from '../../../learn';

const SERVICES = [
  { key: 'frontend', icon: Globe, lang: 'Node.js' },
  { key: 'checkout', icon: ShoppingCart, lang: 'Python' },
  { key: 'payments', icon: CreditCard, lang: 'Java' },
];

/* ------------------------------------------------------------------ */
/* Figure 1: switching backends, with and without OpenTelemetry        */
/* ------------------------------------------------------------------ */

type Mode = 'agents' | 'otel';
type Dest = 'a' | 'b' | 'both';

const BASE_CONFIG = `exporters:
  otlp_http/vendor-a:
    endpoint: https://otlp.vendor-a.example

service:
  pipelines:
    traces:
      receivers: [otlp]
      exporters: [otlp_http/vendor-a]`;

const SWAP_CONFIG = ` exporters:
-  otlp_http/vendor-a:
-    endpoint: https://otlp.vendor-a.example
+  otlp_http/vendor-b:
+    endpoint: https://otlp.vendor-b.example

 service:
   pipelines:
     traces:
       receivers: [otlp]
-      exporters: [otlp_http/vendor-a]
+      exporters: [otlp_http/vendor-b]`;

const ADD_CONFIG = ` exporters:
   otlp_http/vendor-a:
     endpoint: https://otlp.vendor-a.example
+  otlp_http/vendor-b:
+    endpoint: https://otlp.vendor-b.example

 service:
   pipelines:
     traces:
       receivers: [otlp]
-      exporters: [otlp_http/vendor-a]
+      exporters: [otlp_http/vendor-a, otlp_http/vendor-b]`;

const AGENT_WORK: Record<Dest, React.ReactNode[]> = {
  a: ['Nothing yet: this is the setup you have today.'],
  b: [
    'Remove Vendor A’s agent from all three services.',
    'Install Vendor B’s agent three times: for Node.js, Python and Java.',
    'Re-test and redeploy every service.',
  ],
  both: [
    'Run two agents inside every service, both hooking the same libraries.',
    'Pay the overhead twice, and hope the agents don’t clash.',
    'Keep two proprietary setups working forever.',
  ],
};

function SwitchBackends() {
  const [mode, setMode] = useState<Mode>('agents');
  const [dest, setDest] = useState<Dest>('a');
  const otel = mode === 'otel';
  const toA = dest !== 'b';
  const toB = dest !== 'a';
  const changed = !otel && dest !== 'a' ? 3 : 0;

  const chips = otel ? (
    <Chip tone="accent">OTel SDK</Chip>
  ) : (
    <>
      {toA && <Chip>Vendor A agent</Chip>}
      {toB && (
        <Chip tone="warn" icon={Wrench}>
          Vendor B agent
        </Chip>
      )}
    </>
  );

  return (
    <Figure
      title="Move three services to a new backend"
      kind="play"
      onReset={() => {
        setMode('agents');
        setDest('a');
      }}
      controls={
        <Controls>
          <Segmented
            label="The services are instrumented with"
            options={[
              { value: 'agents', label: 'Vendor agents' },
              { value: 'otel', label: 'OpenTelemetry' },
            ]}
            value={mode}
            onChange={setMode}
          />
          <Segmented
            label="Send telemetry to"
            options={[
              { value: 'a', label: 'Vendor A' },
              { value: 'b', label: 'Vendor B' },
              { value: 'both', label: 'Both' },
            ]}
            value={dest}
            onChange={setDest}
          />
        </Controls>
      }
    >
      <div className="grid items-center gap-10 lg:grid-cols-[1.25fr_1fr] lg:gap-8">
        <Row gap={3}>
          <Col gap={3} align="stretch" className="w-full max-w-[220px]">
            {SERVICES.map((s) => (
              <Node key={s.key} icon={s.icon} label={s.key} sub={s.lang} size="sm">
                <span className="flex flex-wrap gap-1">{chips}</span>
              </Node>
            ))}
          </Col>
          <Arrow
            label={otel ? 'OTLP' : dest === 'both' ? 'two formats' : dest === 'a' ? 'A’s format' : 'B’s format'}
            flow
          />
          {otel && (
            <>
              <Node icon={Workflow} label="Collector" size="sm" stacked active />
              <Arrow flow />
            </>
          )}
          <Col gap={3} align="stretch" className="w-full max-w-[170px]">
            <Node icon={Cloud} label="Vendor A" size="sm" active={toA} dim={!toA} status={toA ? 'ok' : undefined} />
            <Node icon={Cloud} label="Vendor B" size="sm" active={toB} dim={!toB} status={toB ? 'ok' : undefined} />
          </Col>
        </Row>

        <div className="min-w-0">
          <div className="eyebrow mb-3 text-ink-3">What you have to change</div>
          <Stat
            value={`${changed} of 3`}
            label={changed ? 'services to re-instrument and redeploy' : 'services touched'}
            tone={changed ? 'bad' : 'ok'}
          />
          <div className="mt-4 min-h-[190px]">
            {otel ? (
              <>
                <CodeCard
                  title={dest === 'a' ? 'collector.yaml' : 'collector.yaml: the only change'}
                  lang={dest === 'a' ? 'yaml' : 'diff'}
                  code={dest === 'a' ? BASE_CONFIG : dest === 'b' ? SWAP_CONFIG : ADD_CONFIG}
                />
              </>
            ) : (
              <ul className="grid gap-2">
                {AGENT_WORK[dest].map((item, i) => (
                  <li key={i} className="flex gap-2.5 text-[14px] leading-snug text-ink-2">
                    <span
                      className={`mt-[7px] size-1.5 shrink-0 rounded-full ${dest === 'a' ? 'bg-ink-4' : 'bg-bad'}`}
                    />
                    {item}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 2: the pieces, from a line of code to a backend              */
/* ------------------------------------------------------------------ */

const pieceSteps = [
  <>
    Your code calls the <b>API</b>: “start a span here”, “count this request”. With nothing else installed, every call is
    a cheap no-op.
  </>,
  <>
    <b>Instrumentation libraries</b> make the same API calls for you, inside the libraries you already use: web
    frameworks, HTTP clients, database drivers, queues.
  </>,
  <>
    At startup you install the <b>SDK</b>. Now those calls produce real spans, metrics and logs, which the SDK samples
    and batches.
  </>,
  <>
    An <b>exporter</b> ships each batch out of the process, usually over <b>OTLP</b>: gRPC on port 4317, or HTTP on port
    4318.
  </>,
  <>
    A <b>Collector</b> (optional) receives OTLP from many services, cleans it up, and forwards it wherever you choose.
  </>,
  <>
    A <b>backend</b> stores the data so you can search it, chart it and alert on it. OpenTelemetry stops right before this
    box.
  </>,
];

function Pieces() {
  return (
    <Figure title="From a line of code to a backend" steps={pieceSteps}>
      {(step) => {
        const brick = (at: number) => (step === at ? 'active' : step < at ? 'dim' : 'normal');
        const node = (at: number) => ({ active: step === at, dim: step < at });
        return (
          <Row gap={3}>
            <Group label="your service" icon={Box} dashed={false} className="w-full max-w-[300px]">
              <Col gap={2} align="stretch">
                <div className="grid grid-cols-2 gap-2">
                  <Node icon={Code2} label="your code" sub="business logic" size="sm" stacked active={step === 0} />
                  <Node icon={Puzzle} label="libraries" sub="HTTP, SQL, queues" size="sm" stacked {...node(1)} />
                </div>
                <Arrow dir="down" length={22} active={step <= 1} />
                <Brick label="OpenTelemetry API" meta="interfaces" size="sm" state={step <= 1 ? 'active' : 'normal'} />
                <Brick label="OpenTelemetry SDK" meta="the engine" size="sm" state={brick(2)} />
                <Brick label="OTLP exporter" meta="ships batches" size="sm" state={brick(3)} />
              </Col>
            </Group>
            <Arrow label="OTLP" flow={step >= 3} active={step >= 3} />
            <Node icon={Workflow} label="Collector" sub="optional" stacked {...node(4)} />
            <Arrow flow={step >= 4} active={step >= 4} />
            <Node icon={Database} label="Backend" sub="store, search, alert" stacked {...node(5)} />
          </Row>
        );
      }}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 3: one request, three signals, one shared context            */
/* ------------------------------------------------------------------ */

const signalSteps = [
  <>
    A <b>trace</b> records one request’s path: which services it touched, in what order, and how long each took. Here,
    payments failed.
  </>,
  <>
    A <b>metric</b> folds the same request into running totals, such as a latency histogram. Cheap to keep for months,
    but it can’t tell requests apart.
  </>,
  <>
    A <b>log</b> records one detailed event. Because it was written inside the payments span, it carries that span’s{' '}
    <b>trace ID</b> and <b>span ID</b>.
  </>,
  <>
    The three share <b>context</b>, so you can jump between them: from a slow bucket in the metric to an example trace,
    and from the trace to its logs.
  </>,
];

const SIGNAL_TRACE = [
  { key: 'f', label: 'frontend', start: 0, end: 420, depth: 0 },
  { key: 'c', label: 'checkout', start: 30, end: 410, depth: 1 },
  { key: 'p', label: 'payments', start: 80, end: 400, depth: 2, tone: 'bad' as const },
];

const BUCKETS = [
  { label: '≤0.1s', value: 1840 },
  { label: '≤0.25s', value: 960 },
  { label: '≤0.5s', value: 214 },
  { label: '≤1s', value: 41 },
  { label: '>1s', value: 9 },
];

function OneRequestThreeSignals() {
  return (
    <Figure title="One failing request, three signals" steps={signalSteps}>
      {(step) => {
        const linked = step === 3;
        const card = (i: number) => ({ active: step === i, dim: !linked && step !== i });
        return (
          <div className="grid gap-8 md:grid-cols-3 md:gap-4">
            <Group label="trace" icon={Waypoints} dashed={false} {...card(0)}>
              <Waterfall spans={SIGNAL_TRACE} total={420} ticks={2} labelWidth="40%" />
              <div className="mt-3 flex flex-wrap items-center gap-1.5">
                <Chip tone={linked ? 'accent' : 'neutral'}>trace_id 4bf9…4736</Chip>
                <Chip tone="bad">payments: error</Chip>
              </div>
            </Group>

            <Group label="metric" icon={Activity} dashed={false} {...card(1)}>
              <div className="truncate font-mono text-[11.5px] font-medium text-ink">http.server.request.duration</div>
              <div className="mb-2 truncate font-mono text-[10.5px] text-ink-3">frontend · http.route=/checkout</div>
              <BarChart
                height={80}
                bars={BUCKETS.map((b, i) => ({ ...b, highlight: i === 2 && step >= 1 }))}
                format={(v) => v.toLocaleString('en-US')}
              />
              <div className="mt-2 flex h-6 items-center">
                {linked ? (
                  <Chip tone="accent">exemplar → trace 4bf9…4736</Chip>
                ) : (
                  <span className="font-mono text-[10.5px] text-ink-3">this request: +1 in ≤0.5s</span>
                )}
              </div>
            </Group>

            <Group label="log" icon={ScrollText} dashed={false} {...card(2)}>
              <KV
                rows={[
                  ['time', '09:26:53.392'],
                  ['severity', <span className="text-bad">ERROR</span>],
                  ['body', 'card network timeout'],
                  ['trace_id', '4bf9…4736'],
                  ['span_id', '7a08…c6d2'],
                  ['service.name', 'payments'],
                ]}
                highlight={step === 2 ? [3, 4] : linked ? [3, 5] : []}
              />
            </Group>
          </div>
        );
      }}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* The lesson                                                          */
/* ------------------------------------------------------------------ */

export default function WhatIsOpenTelemetry() {
  return (
    <>
      <Lead>
        Every monitoring tool needs the same raw material: data about what your code is doing. For years, each vendor
        collected it with its own agent and its own format, so the instrumentation in your code belonged to them.
        OpenTelemetry turns that layer into an open standard, so it belongs to you.
      </Lead>

      <h2>The old way: one agent per vendor, per language</h2>
      <p>
        To understand software in production, it has to emit{' '}
        <Term def="Data a program produces about its own behaviour: how long requests take, which calls they make, what went wrong.">
          telemetry
        </Term>
        : how long each request took, which calls it made, what went wrong. Something inside your process has to produce
        that data.
      </p>
      <p>
        For a long time, that something was a vendor’s agent. Each monitoring company wrote an agent for Java, another for
        Python, another for Node.js, and each sent data in the company’s own format. Your instrumentation was welded to one
        vendor. Leaving meant re-instrumenting every service, so most teams never left.
      </p>
      <p>Try it: move three services from Vendor A to Vendor B, first with vendor agents, then with OpenTelemetry.</p>

      <SwitchBackends />

      <p>
        With OpenTelemetry the services never change. They all speak one open format, and the question “where does the
        data go?” moves out of your code and into configuration. The same split frees library authors: a database driver
        can ship OpenTelemetry instrumentation once, and it works with every backend.
      </p>

      <Analogy title="One plug for every charger">
        Before USB-C, every phone came with its own charger, and a new phone meant a drawer full of useless cables.
        OpenTelemetry does for telemetry what USB-C did for chargers: one standard plug on the app side, and any backend
        that speaks the standard fits.
      </Analogy>

      <h2>The pieces, from your code to a backend</h2>
      <p>
        “OpenTelemetry” is not one program. It is a set of specifications, plus code in each language that implements
        them. Each piece has one job. Step through the path a single span takes.
      </p>

      <Pieces />

      <p>Two of those pieces are easy to mix up:</p>
      <ul>
        <li>
          The <b>API</b> is a thin set of interfaces, such as <code>startSpan</code> or <code>counter.add</code>. Libraries
          can depend on it safely, because without an SDK it does nothing.
        </li>
        <li>
          The <b>SDK</b> is the implementation you install once, when your app starts. It decides what to record, what to
          keep (that’s sampling, a later lesson), and where to send it.
        </li>
      </ul>
      <p>
        Holding it together are two shared agreements. <b>OTLP</b>, the OpenTelemetry Protocol, is one wire format for
        every signal. <b>Semantic conventions</b> are agreed names, such as <code>http.request.method</code>, so a Java
        service and a Python service describe the same thing the same way. Even the configuration is standard: these
        environment variables mean the same thing to every language’s SDK.
      </p>

      <CodeBlock
        title="any service, any language"
        lang="bash"
        code={`export OTEL_SERVICE_NAME=checkout
export OTEL_EXPORTER_OTLP_ENDPOINT=http://collector:4318
export OTEL_EXPORTER_OTLP_PROTOCOL=http/protobuf`}
      />

      <h2>Three signals, one standard</h2>
      <p>
        OpenTelemetry produces three kinds of telemetry, called <b>signals</b>. Each one answers a different question:
      </p>

      <Table
        head={['Signal', 'Answers', 'Example']}
        rows={[
          ['Traces', 'Where did the time go in this one request?', 'payments took 320 ms of a 420 ms checkout'],
          ['Metrics', 'How much, how often, over time?', '340 requests/s, 99th percentile at 480 ms'],
          ['Logs', 'What exactly happened at this moment?', 'ERROR card network timeout'],
        ]}
      />

      <p>
        A fourth signal, profiles (which functions burn CPU and memory), is newer and less widely supported. The real win
        is not any single signal but that they share context. Watch one failing request produce all three.
      </p>

      <OneRequestThreeSignals />

      <p>
        Every signal carries the same <b>resource</b> attributes, such as <code>service.name</code>, and logs written
        during a request carry its trace ID. Metrics can point at traces too, through{' '}
        <Term def="A sample measurement stored with a metric, tagged with the trace ID of the request that produced it.">
          exemplars
        </Term>
        . That is what lets a backend link a latency spike to a specific trace, and that trace to its log lines.
      </p>

      <h2>What OpenTelemetry is not</h2>
      <p>OpenTelemetry produces telemetry and moves it. It deliberately stops there:</p>
      <ul>
        <li>
          <b>Not a database.</b> It keeps data only briefly, in memory, on its way somewhere else.
        </li>
        <li>
          <b>Not a user interface.</b> No dashboards, no search, no alerts.
        </li>
        <li>
          <b>Not a vendor.</b> Nobody sells “OpenTelemetry”. It is open source and governed in the open.
        </li>
      </ul>
      <p>
        For storage and analysis you choose a <b>backend</b>: open-source projects such as Jaeger or Grafana Tempo for
        traces and Prometheus for metrics; open-source platforms such as OneUptime that take all three signals over OTLP
        natively; or a commercial vendor. Because your instrumentation is standard, you can change your mind later.
      </p>

      <Note title="Where it came from">
        OpenTelemetry formed in 2019 from the merger of two earlier open-source projects, OpenTracing and OpenCensus. It is
        part of the Cloud Native Computing Foundation (CNCF), the home of Kubernetes, and the large monitoring vendors
        both contribute to it and accept its data.
      </Note>

      <InProduction title="Start with zero code changes">
        Most teams begin by switching on auto-instrumentation (an agent or a startup hook, covered two lessons from now)
        in every service, all pointed at a Collector. That yields traces and metrics for HTTP, gRPC and database calls on
        day one. Hand-written spans come later, where they pay off.
      </InProduction>

      <Deeper title="Why split the API from the SDK?">
        <p>
          Picture yourself maintaining a popular database driver. You want your users to get a span for every query, but
          you can’t force them to adopt a particular telemetry stack.
        </p>
        <p>
          So the driver depends only on the OpenTelemetry API, which is small and very stable. If the application
          installs no SDK, every API call is a no-op that costs almost nothing. If it does install one, the same calls
          produce real spans, sent wherever that application configured. The driver never needs to know which.
        </p>
        <p>
          The split also lets the API stay stable for years while SDKs keep improving: new exporters, better batching,
          new sampling strategies, all without touching code that is already instrumented.
        </p>
      </Deeper>

      <Quiz
        question="Your services use OpenTelemetry and send everything through a Collector. You move from Vendor A to Vendor B. What has to change?"
        options={[
          'The instrumentation code in every service',
          'The Collector’s exporter configuration',
          'The version of OTLP your services speak',
          'Nothing: backends discover the data on their own',
        ]}
        answer={1}
        explain="Instrumentation and the wire format are vendor-neutral, so the services stay exactly as they are. Only the Collector’s exporter changes to point at Vendor B. (Your dashboards still need rebuilding in the new tool: OpenTelemetry standardises the data, not the UI.)"
      />

      <Takeaways
        items={[
          <>
            OpenTelemetry is an <b>open standard for producing telemetry</b>: an API, SDKs, instrumentation libraries, the
            OTLP protocol and the Collector.
          </>,
          <>
            It covers <b>traces, metrics and logs</b> with shared context, so one signal leads you to the others.
          </>,
          <>
            It is <b>not a backend</b>. You instrument once, and send the data to any tool that speaks OTLP.
          </>,
        ]}
      />
    </>
  );
}
