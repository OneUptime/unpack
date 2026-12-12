import React, { useState } from 'react';
import { Box, Boxes, Database, Server, Workflow } from 'lucide-react';
import {
  Arrow,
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
  Lead,
  Meter,
  Node,
  Note,
  Quiz,
  Row,
  SceneLabel,
  Segmented,
  Stat,
  Takeaways,
  Toggle,
  Warning,
  type BrickState,
} from '../../../learn';

/* ------------------------------------------------------------------ */
/* Figure 1: receivers → processors → exporters, and the YAML for it   */
/* ------------------------------------------------------------------ */

const CONFIG = `receivers:
  otlp:
    protocols:
      grpc: { endpoint: 0.0.0.0:4317 }
      http: { endpoint: 0.0.0.0:4318 }

processors:
  memory_limiter:
    check_interval: 1s
    limit_percentage: 80
    spike_limit_percentage: 15
  attributes/scrub:
    actions:
      - { key: user.email, action: delete }

exporters:
  otlp_http:
    endpoint: https://otlp.example.com
    sending_queue:
      batch: {}

service:
  pipelines:
    traces:
      receivers: [otlp]
      processors: [memory_limiter, attributes/scrub]
      exporters: [otlp_http]`;

const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const SECTIONS = [range(1, 5), range(7, 14), range(16, 20), range(22, 27)];
const ALL_LINES = range(1, 27);

const anatomySteps = [
  <>
    <b>Receivers</b> are the way in. The <code>otlp</code> receiver listens for data from your SDKs on port 4317 (gRPC)
    and 4318 (HTTP).
  </>,
  <>
    <b>Processors</b> work on the data in order. Here: refuse data before memory runs out, then delete an attribute that
    holds personal data.
  </>,
  <>
    <b>Exporters</b> are the way out. This one batches data and sends it to a backend over OTLP/HTTP.
  </>,
  <>
    Nothing runs until a <b>pipeline</b> under <code>service</code> wires the parts together, one pipeline per signal:
    traces, metrics, logs.
  </>,
];

function Stage({ title, state, children }: { title: string; state: BrickState; children: React.ReactNode }) {
  return (
    <div>
      <div
        className={`eyebrow mb-1.5 !text-[10px] transition-colors ${state === 'active' ? 'text-accent-ink' : 'text-ink-3'}`}
      >
        {title}
      </div>
      <div className="grid gap-1.5">{children}</div>
    </div>
  );
}

function CollectorAnatomy() {
  return (
    <Figure title="Inside the Collector, next to its config" steps={anatomySteps}>
      {(step) => {
        const wired = step === 3;
        const st = (i: number): BrickState => (step === i ? 'active' : wired || step > i ? 'normal' : 'dim');
        return (
          <div className="grid items-center gap-8 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
            <Col gap={0} align="stretch" className="mx-auto w-full max-w-[320px]">
              <Node icon={Boxes} label="your services" sub="SDKs export OTLP" size="sm" />
              <Arrow dir="down" length={30} flow={step === 0 || wired} active={step === 0 || wired} />
              <Group label="Collector" icon={Workflow} dashed={false} active={wired}>
                <Col gap={1} align="stretch">
                  <Stage title="receivers" state={st(0)}>
                    <Brick label="otlp" meta=":4317 · :4318" size="sm" state={st(0)} />
                  </Stage>
                  <Arrow dir="down" length={22} flow={wired} />
                  <Stage title="processors" state={st(1)}>
                    <Brick label="memory_limiter" meta="1st" size="sm" state={st(1)} />
                    <Brick label="attributes/scrub" meta="2nd" size="sm" state={st(1)} />
                  </Stage>
                  <Arrow dir="down" length={22} flow={wired} />
                  <Stage title="exporters" state={st(2)}>
                    <Brick label="otlp_http" meta="batches" size="sm" state={st(2)} />
                  </Stage>
                </Col>
              </Group>
              <Arrow dir="down" length={30} flow={step === 2 || wired} active={step === 2 || wired} />
              <Node icon={Database} label="backend" sub="otlp.example.com" size="sm" />
            </Col>
            <CodeCard
              title="collector.yaml"
              lang="yaml"
              code={CONFIG}
              highlight={SECTIONS[step]}
              dim={ALL_LINES.filter((n) => !SECTIONS[step].includes(n))}
            />
          </div>
        );
      }}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 2: processor playground                                      */
/* ------------------------------------------------------------------ */

type Kind = 'ok' | 'error' | 'slow';
const ERRORS = new Set([6, 27]);
const SLOW = new Set([3, 14, 33]);
/** Ordinary traces that win tail sampling’s 10% random draw. */
const LUCKY = new Set([9, 17, 22, 38]);
const PER_REQUEST = 4;

const kindOf = (i: number): Kind => (ERRORS.has(i) ? 'error' : SLOW.has(i) ? 'slow' : 'ok');

function chunk(ids: number[], size: number) {
  const out: number[][] = [];
  for (let i = 0; i < ids.length; i += size) out.push(ids.slice(i, i + size));
  return out;
}

function TraceCell({ id }: { id: number }) {
  const k = kindOf(id);
  const cls = k === 'error' ? 'bg-bad' : k === 'slow' ? 'bg-warn' : 'bg-ink-4/45';
  return <span className={`size-3.5 rounded-[4px] ${cls}`} />;
}

function RequestBox({ ids, refused }: { ids: number[]; refused?: boolean }) {
  return (
    <span
      className={[
        'inline-flex max-w-full flex-wrap gap-1 rounded-lg border p-1.5 transition-opacity',
        refused ? 'border-dashed border-warn-line opacity-45' : 'border-line-2 bg-surface shadow-xs',
      ].join(' ')}
    >
      {ids.map((id) => (
        <TraceCell key={id} id={id} />
      ))}
    </span>
  );
}

function Panel({ title, chip, children }: { title: React.ReactNode; chip?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="w-full max-w-[250px]">
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <span className="eyebrow !text-[10px] text-ink-3">{title}</span>
        {chip}
      </div>
      <div className="flex min-h-[80px] flex-wrap content-start gap-1.5">{children}</div>
    </div>
  );
}

function ProcessorLab() {
  const [limiter, setLimiter] = useState(true);
  const [scrub, setScrub] = useState(false);
  const [tail, setTail] = useState(false);
  const [batching, setBatching] = useState(false);
  const [traffic, setTraffic] = useState<'normal' | 'spike'>('normal');

  const spike = traffic === 'spike';
  const incoming = Array.from({ length: spike ? 40 : 20 }, (_, i) => i);
  const requests = chunk(incoming, PER_REQUEST);
  const crashed = spike && !limiter;
  const acceptedRequests = spike && limiter ? requests.slice(0, 7) : requests;
  const refused = spike && limiter ? requests.length - acceptedRequests.length : 0;
  const kept = (id: number) => !tail || kindOf(id) !== 'ok' || LUCKY.has(id);

  let out: number[][] = [];
  if (!crashed) {
    const delivered = acceptedRequests.flat().filter(kept);
    if (batching) out = delivered.length ? [delivered] : [];
    else if (tail) out = delivered.map((id) => [id]);
    else out = acceptedRequests;
  }
  const deliveredCount = out.flat().length;
  const memory = crashed ? 100 : spike ? 72 : tail ? 45 : 25;

  const brick = (on: boolean): BrickState => (on ? 'normal' : 'ghost');

  return (
    <Figure
      title="What the processors do to your data"
      kind="sim"
      onReset={() => {
        setLimiter(true);
        setScrub(false);
        setTail(false);
        setBatching(false);
        setTraffic('normal');
      }}
      controls={
        <Controls>
          <div className="flex flex-wrap gap-x-5 gap-y-3">
            <Toggle label={<span className="font-mono text-[12.5px]">memory_limiter</span>} checked={limiter} onChange={setLimiter} />
            <Toggle label={<span className="font-mono text-[12.5px]">attributes/scrub</span>} checked={scrub} onChange={setScrub} />
            <Toggle label={<span className="font-mono text-[12.5px]">tail_sampling</span>} checked={tail} onChange={setTail} />
            <Toggle label="Batch in the exporter" checked={batching} onChange={setBatching} />
          </div>
          <Segmented
            label="Traffic"
            size="sm"
            options={[
              { value: 'normal', label: 'Normal' },
              { value: 'spike', label: 'Spike ×2' },
            ]}
            value={traffic}
            onChange={setTraffic}
          />
        </Controls>
      }
    >
      <div className="grid gap-8">
        <Row gap={3}>
          <Panel title={`In · ${incoming.length} traces`} chip={<Chip tone="bad">user.email</Chip>}>
            {requests.map((ids, i) => (
              <RequestBox key={i} ids={ids} refused={spike && limiter && i >= acceptedRequests.length} />
            ))}
          </Panel>
          <Arrow label={refused ? `${refused} refused` : undefined} flow={!crashed} tone={crashed ? 'bad' : undefined} />
          <Group
            label={crashed ? 'OOM-killed' : 'Collector'}
            icon={Workflow}
            tone={crashed ? 'bad' : 'neutral'}
            dashed={false}
            className="w-full max-w-[220px]"
          >
            <Col gap={1} align="stretch">
              <Brick label="otlp" meta="receiver" size="sm" />
              <Brick
                label="memory_limiter"
                size="sm"
                state={spike && limiter ? 'active' : brick(limiter)}
                tone={spike && limiter ? 'warn' : 'neutral'}
                meta={spike && limiter ? 'refusing' : undefined}
              />
              <Brick label="attributes/scrub" size="sm" state={brick(scrub)} />
              <Brick label="tail_sampling" size="sm" state={brick(tail)} />
              <Brick label="otlp_http" meta={batching ? 'batches' : 'exporter'} size="sm" />
            </Col>
          </Group>
          <Arrow flow={!crashed && out.length > 0} />
          <Panel
            title={`Out · ${deliveredCount} traces`}
            chip={
              crashed ? undefined : scrub ? (
                <Chip tone="ok">no emails</Chip>
              ) : (
                <Chip tone="bad">user.email</Chip>
              )
            }
          >
            {crashed ? (
              <span className="font-mono text-[11.5px] text-bad">nothing: the data in memory is gone</span>
            ) : (
              out.map((ids, i) => <RequestBox key={i} ids={ids} />)
            )}
          </Panel>
        </Row>

        <div className="mx-auto grid w-full max-w-[760px] grid-cols-2 items-end gap-5 sm:grid-cols-4">
          <Stat value={`${deliveredCount}/${incoming.length}`} label="traces delivered" tone={crashed ? 'bad' : 'neutral'} />
          <Stat value={out.length} label="export requests" />
          <Stat value={crashed ? '–' : scrub ? 'none' : 'emails'} label="personal data sent" tone={scrub || crashed ? 'neutral' : 'bad'} />
          <Meter
            label="Collector memory"
            value={memory}
            thresholds={{ warn: 60, bad: 90 }}
            format={(v) => (crashed ? 'killed' : `${v}%`)}
          />
        </div>

        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-[12px] text-ink-3">
          <span className="inline-flex items-center gap-1.5">
            <span className="size-3 rounded-[4px] bg-bad" /> error
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-3 rounded-[4px] bg-warn" /> slow
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-3 rounded-[4px] bg-ink-4/45" /> ordinary trace
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-5 rounded-[4px] border border-line-2 bg-surface" /> one request
          </span>
        </div>

        <SceneLabel className="!mt-0 min-h-[3em] !text-[14px]">
          {crashed ? (
            <>
              Without <code>memory_limiter</code>, the spike pushed the Collector past its memory limit and the operating
              system killed it. Everything it was holding is lost.
            </>
          ) : spike ? (
            <>
              <code>memory_limiter</code> refused {refused} requests instead of crashing. Senders can retry them later, and
              the Collector stays up.
            </>
          ) : (
            <>
              {tail
                ? 'Tail sampling kept every error and slow trace, plus a random 10% of the rest. '
                : 'Every trace goes through. '}
              {batching
                ? 'The exporter packs them into one request.'
                : tail
                  ? 'Without batching, each kept trace leaves in its own tiny request.'
                  : 'Without batching, they leave in the same small requests they arrived in.'}
              {scrub ? ' No email addresses leave the building.' : ' And every span still carries user.email.'}
            </>
          )}
        </SceneLabel>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 3: where Collectors run                                      */
/* ------------------------------------------------------------------ */

const deploySteps = [
  <>
    <b>No Collector.</b> Each SDK exports straight to the backend. Simple, but every service needs the backend’s address
    and credentials.
  </>,
  <>
    <b>Agent.</b> A Collector runs on every node, for example as a Kubernetes DaemonSet. Apps send to it locally; it adds
    host metadata and retries for them.
  </>,
  <>
    <b>Gateway.</b> A shared pool of Collectors behind a load balancer. One place for credentials, redaction and sampling
    decisions.
  </>,
  <>
    <b>Both.</b> Agents collect and enrich on each node, then forward to the gateway pool. A common shape for larger
    clusters.
  </>,
];

function Deployments() {
  return (
    <Figure title="Where Collectors run" steps={deploySteps}>
      {(step) => {
        const agent = step === 1 || step === 3;
        const gateway = step >= 2;
        return (
          <Row gap={3}>
            <Col gap={5} align="stretch" className="w-full max-w-[260px]">
              {['node 1', 'node 2'].map((n) => (
                <Group key={n} label={n} icon={Server} className="w-full">
                  <div className="grid grid-cols-2 gap-2">
                    <Node icon={Box} label="app" size="sm" />
                    <Node icon={Box} label="app" size="sm" />
                  </div>
                  <Brick
                    className="mt-2"
                    icon={Workflow}
                    label="Collector agent"
                    size="sm"
                    state={agent ? (step === 1 ? 'active' : 'normal') : 'ghost'}
                  />
                </Group>
              ))}
            </Col>
            <Arrow label="OTLP" flow />
            <Group
              label="gateway pool"
              icon={Workflow}
              dashed={!gateway}
              active={step === 2}
              dim={!gateway}
              className="w-full max-w-[190px]"
            >
              <Col gap={2} align="stretch">
                <Node icon={Workflow} label="Collector" size="sm" ghost={!gateway} />
                <Node icon={Workflow} label="Collector" size="sm" ghost={!gateway} />
              </Col>
            </Group>
            <Arrow flow />
            <Node icon={Database} label="backend" stacked active={step === 0} />
          </Row>
        );
      }}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* The lesson                                                          */
/* ------------------------------------------------------------------ */

export default function Collector() {
  return (
    <>
      <Lead>
        You could send telemetry straight from every service to your backend. Most production setups add one hop in
        between: the OpenTelemetry Collector, a small, vendor-neutral program that receives telemetry, cleans it up and
        sends it on.
      </Lead>

      <h2>Receivers, processors, exporters</h2>
      <p>
        The Collector is a pipeline built from three kinds of parts. Each is picked from a large catalogue and configured
        in one YAML file:
      </p>
      <ul>
        <li>
          <b>Receivers</b> take data in: OTLP from your SDKs, but also Prometheus scrapes, log files, Kafka topics and
          dozens of other formats.
        </li>
        <li>
          <b>Processors</b> change data in flight: drop it, sample it, add metadata, delete sensitive fields.
        </li>
        <li>
          <b>Exporters</b> send data out: OTLP to a backend, or a vendor’s own format.
        </li>
      </ul>
      <p>Step through a small but realistic configuration, part by part.</p>

      <CollectorAnatomy />

      <p>
        Processors run in the order the pipeline lists them, each handing its output to the next. Put{' '}
        <code>memory_limiter</code> first, so the Collector can refuse data before it runs out of memory, and put anything
        that drops data, such as filtering or sampling, early, so later steps do less work. To try this configuration,
        save it as <code>collector.yaml</code> and run the Collector in Docker:
      </p>

      <CodeBlock
        lang="bash"
        code={`docker run --rm -p 4317:4317 -p 4318:4318 \\
  -v "$(pwd)/collector.yaml:/etc/otelcol-contrib/config.yaml" \\
  otel/opentelemetry-collector-contrib:latest`}
      />

      <p>
        Your services then need one setting, <code>OTEL_EXPORTER_OTLP_ENDPOINT</code>, pointing at the Collector: port
        4318 for OTLP over HTTP, or 4317 for gRPC.
      </p>

      <Note title="Reading older configs">
        Many examples use a <code>batch</code> processor and exporters named <code>otlp</code> and{' '}
        <code>otlphttp</code>. Since Collector v0.144.0 those exporters are called <code>otlp_grpc</code> and{' '}
        <code>otlp_http</code> (the old names still work, for now), and the batch processor is deprecated in favour of
        batching inside the exporter: the <code>sending_queue</code> setting above. On an older Collector, use the old
        exporter names.
      </Note>

      <h2>Why add another hop?</h2>
      <ul>
        <li>
          <b>Your apps hand off fast.</b> Sending to a nearby Collector is quick; retries, queueing and slow backends
          become the Collector’s problem instead of your request path’s.
        </li>
        <li>
          <b>One place to change things.</b> Switch or add backends, rotate credentials or change sampling without
          redeploying a single service.
        </li>
        <li>
          <b>Clean data before it leaves.</b> Redact personal data, drop noisy health checks, and stamp every signal with
          Kubernetes metadata such as pod, namespace and node.
        </li>
        <li>
          <b>Many formats in, one format out.</b> Scrape Prometheus endpoints, tail log files, accept Zipkin spans, and
          export everything as OTLP.
        </li>
      </ul>
      <p>Switch the processors on and off and watch what reaches the backend. Then send a traffic spike.</p>

      <ProcessorLab />

      <Warning title="A component does nothing until a pipeline uses it">
        Defining a processor under <code>processors:</code> only configures it. If it isn’t listed in a pipeline under{' '}
        <code>service:</code>, the Collector ignores it, and your redaction rule silently never runs. When a setting seems
        to have no effect, check the pipeline lists first.
      </Warning>

      <p>Beyond the ones in the playground, a few more processors appear in most production configs:</p>
      <ul>
        <li>
          <code>k8sattributes</code> and <code>resourcedetection</code> stamp data with where it came from: pod,
          namespace, node, cloud region.
        </li>
        <li>
          <code>filter</code> drops data you never want to pay for, such as health-check spans.
        </li>
        <li>
          <code>transform</code> rewrites data with small statements: rename an attribute, hash an ID, shorten a long
          value.
        </li>
      </ul>

      <h2>Agent, gateway, or both?</h2>
      <p>There are two common places to run Collectors, and many teams use both.</p>

      <Deployments />

      <p>
        <b>Agents</b> sit close to the apps: one per host, a Kubernetes DaemonSet, or a sidecar container next to each pod.
        They are good at local jobs, such as reading host metrics and log files and recording where data came from.{' '}
        <b>Gateways</b> are central and scale on their own. They hold the backend credentials and run the expensive
        processing, such as tail sampling.
      </p>

      <InProduction title="Tail sampling needs a whole trace in one place">
        A gateway pool behind an ordinary load balancer scatters each trace’s spans across Collectors, so none of them
        sees the whole trace. Put a first tier in front that uses the <code>loadbalancing</code> exporter: it routes by
        trace ID, so every span of a trace lands on the same Collector. The next lesson shows why that matters.
      </InProduction>

      <Deeper title="Which Collector should you run?">
        <p>
          The project publishes several distributions. The core one, <code>otelcol</code>, holds a handful of essential
          components. <code>otelcol-contrib</code> holds hundreds, including the tail sampler and the Kubernetes
          processors; it is what most tutorials use.
        </p>
        <p>
          In production, many teams build a slim distribution of their own with the OpenTelemetry Collector Builder (
          <code>ocb</code>), containing only the components they use: a smaller binary, with less to patch.
        </p>
        <p>
          There is also a fourth kind of part, the <b>connector</b>, which joins two pipelines. The{' '}
          <code>spanmetrics</code> connector, for example, reads spans from a traces pipeline and feeds request-count and
          duration metrics into a metrics pipeline.
        </p>
      </Deeper>

      <Quiz
        question="You add an attributes/scrub processor to collector.yaml to delete user.email, but emails still reach the backend. What is the most likely cause?"
        options={[
          'Processors only work on metrics, not traces',
          'The processor isn’t listed in the traces pipeline under service',
          'The Collector needs a batch processor before any other processor',
          'Attributes can only be removed by tail sampling',
        ]}
        answer={1}
        explain="Configuring a component only defines it. The Collector runs exactly what each pipeline under service.pipelines lists, in that order, so a processor missing from the list never sees any data."
      />

      <Takeaways
        items={[
          <>
            The Collector is a pipeline: <b>receivers</b> take data in, <b>processors</b> change it in order, and{' '}
            <b>exporters</b> send it out, wired together under <code>service.pipelines</code>.
          </>,
          <>
            It lets apps hand off telemetry quickly, and moves backend choice, credentials, redaction and sampling into{' '}
            <b>one config file</b>.
          </>,
          <>
            Run it as an <b>agent</b> beside your apps, as a central <b>gateway</b> pool, or both. Put{' '}
            <code>memory_limiter</code> first.
          </>,
        ]}
      />
    </>
  );
}
