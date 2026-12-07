import {
  CheckCircle2,
  GitBranch,
  Layers,
  Server,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import {
  Callout,
  ChapterSection,
  CodeBlock,
  ConceptGrid,
  DeepDive,
  QuickCheck,
} from '../../components/LearningBlocks';
import { SiteLayout } from '../../components/SiteLayout';
import { SITES, type ChapterMeta, type SiteSlug } from '../../data/sites';
import { CollectorPipelineLab } from './CollectorPipelineLab';
import { HeroTraceWidget } from './HeroTraceWidget';
import { InstrumentationExplorerLab } from './InstrumentationExplorerLab';
import { SamplingSimulatorLab } from './SamplingSimulatorLab';
import { TraceparentPropagationLab } from './TraceparentPropagationLab';
import { UnifiedSignalsLab } from './UnifiedSignalsLab';

const CHAPTERS: ChapterMeta[] = [
  {
    id: 'what-is-opentelemetry',
    number: '01',
    title: 'What Is OpenTelemetry & Why Vendor-Neutral Matters',
    difficulty: 'Beginner',
    readTime: '6 min',
  },
  {
    id: 'traces-spans-context',
    number: '02',
    title: 'Traces, Spans & Context Propagation (traceparent)',
    difficulty: 'Beginner',
    readTime: '7 min',
  },
  {
    id: 'instrumentation-semconv',
    number: '03',
    title: 'Auto vs Manual Instrumentation & Semantic Conventions',
    difficulty: 'Intermediate',
    readTime: '7 min',
  },
  {
    id: 'collector-pipeline',
    number: '04',
    title: 'The OpenTelemetry Collector Pipeline',
    difficulty: 'Intermediate',
    readTime: '7 min',
  },
  {
    id: 'sampling-cost-control',
    number: '05',
    title: 'Sampling Strategies (Head vs Tail) & Cost Control',
    difficulty: 'Advanced',
    readTime: '8 min',
  },
  {
    id: 'production-oneuptime',
    number: '06',
    title: 'Sending OpenTelemetry to OneUptime in Production',
    difficulty: 'Advanced',
    readTime: '6 min',
  },
];

const DOCKER_COMPOSE_CODE = `services:
  checkout-api:
    image: acme/checkout-api:2.4.0
    environment:
      OTEL_SERVICE_NAME: checkout-api
      OTEL_RESOURCE_ATTRIBUTES: service.version=2.4.0,deployment.environment.name=production
      # Send all OTLP telemetry to the local Collector, never directly to the internet
      OTEL_EXPORTER_OTLP_ENDPOINT: http://otel-collector:4318
      OTEL_EXPORTER_OTLP_PROTOCOL: http/protobuf
    depends_on:
      - otel-collector

  otel-collector:
    image: otel/opentelemetry-collector-contrib:0.120.0
    command: ["--config=/etc/otelcol/config.yaml"]
    volumes:
      - ./otel-collector-config.yaml:/etc/otelcol/config.yaml:ro
    environment:
      ONEUPTIME_INGEST_TOKEN: \${ONEUPTIME_INGEST_TOKEN}
    ports:
      - "4317:4317" # OTLP gRPC
      - "4318:4318" # OTLP HTTP/protobuf`;

const K8S_HELM_CODE = `# Install the official OpenTelemetry Collector Helm chart in Gateway mode
helm repo add open-telemetry https://open-telemetry.github.io/opentelemetry-helm-charts
helm repo update

# Store your OneUptime ingest token safely in a Kubernetes Secret
kubectl create secret generic oneuptime-otel-secret \\
  --namespace observability \\
  --from-literal=token="YOUR_ONEUPTIME_INGEST_TOKEN"

# values.yaml for production Kubernetes deployment
# helm upgrade --install otel-gateway open-telemetry/opentelemetry-collector \\
#   -n observability -f values.yaml
mode: deployment
replicaCount: 3
image:
  repository: otel/opentelemetry-collector-contrib
extraEnvsFrom:
  - secretRef:
      name: oneuptime-otel-secret
resources:
  limits:
    cpu: 1000m
    memory: 1536Mi
config:
  receivers:
    otlp:
      protocols:
        grpc: { endpoint: 0.0.0.0:4317 }
        http: { endpoint: 0.0.0.0:4318 }
  processors:
    memory_limiter:
      check_interval: 1s
      limit_mib: 1200
      spike_limit_mib: 256
    k8sattributes: {}
    batch:
      send_batch_size: 1024
      timeout: 5s
  exporters:
    otlphttp/oneuptime:
      endpoint: "https://oneuptime.com/otlp"
      compression: gzip
      headers:
        x-oneuptime-token: "\${env:token}"
  service:
    pipelines:
      traces:  { receivers: [otlp], processors: [memory_limiter, k8sattributes, batch], exporters: [otlphttp/oneuptime] }
      metrics: { receivers: [otlp], processors: [memory_limiter, k8sattributes, batch], exporters: [otlphttp/oneuptime] }
      logs:    { receivers: [otlp], processors: [memory_limiter, k8sattributes, batch], exporters: [otlphttp/oneuptime] }`;

const PROD_COLLECTOR_YAML = `receivers:
  otlp:
    protocols:
      grpc:
        endpoint: 0.0.0.0:4317
      http:
        endpoint: 0.0.0.0:4318

processors:
  # 1. Always FIRST: protects Collector pods from OOMKill under traffic spikes
  memory_limiter:
    check_interval: 1s
    limit_mib: 1024
    spike_limit_mib: 256

  # 2. Enrich with cloud / host metadata automatically
  resourcedetection:
    detectors: [env, system, ec2, gcp, azure]
    timeout: 2s

  # 3. Scrub PII & auth secrets before telemetry leaves your VPC
  attributes/pii:
    actions:
      - key: user.email
        value: "[REDACTED]"
        action: update
      - key: http.request.header.authorization
        action: delete

  # 4. Smart cost control: keep 100% errors + slow requests + 5% healthy baseline
  tail_sampling:
    decision_wait: 10s
    num_traces: 100000
    policies:
      - name: errors-policy
        type: status_code
        status_code: { status_codes: [ERROR] }
      - name: latency-policy
        type: latency
        latency: { threshold_ms: 500 }
      - name: baseline-policy
        type: probabilistic
        probabilistic: { sampling_percentage: 5 }

  # 5. Always LAST before export: compress & group spans into fewer RPCs
  batch:
    send_batch_size: 1024
    timeout: 5s

exporters:
  otlphttp/oneuptime:
    endpoint: "https://oneuptime.com/otlp"
    compression: gzip
    retry_on_failure:
      enabled: true
      initial_interval: 5s
      max_elapsed_time: 300s
    headers:
      x-oneuptime-token: "\${env:ONEUPTIME_INGEST_TOKEN}"

extensions:
  health_check:
    endpoint: 0.0.0.0:13133

service:
  extensions: [health_check]
  pipelines:
    traces:
      receivers: [otlp]
      processors: [memory_limiter, resourcedetection, attributes/pii, tail_sampling, batch]
      exporters: [otlphttp/oneuptime]
    metrics:
      receivers: [otlp]
      processors: [memory_limiter, resourcedetection, batch]
      exporters: [otlphttp/oneuptime]
    logs:
      receivers: [otlp]
      processors: [memory_limiter, resourcedetection, attributes/pii, batch]
      exporters: [otlphttp/oneuptime]`;

const APP_ENV_VARS = `# Standard OpenTelemetry environment variables — supported by Node.js, Python, Go, Java & .NET!
OTEL_SERVICE_NAME="checkout-service"
OTEL_RESOURCE_ATTRIBUTES="service.version=2.4.0,service.namespace=commerce,deployment.environment.name=production"

# Option A (Recommended): Point apps at your in-cluster / sidecar OTel Collector
OTEL_EXPORTER_OTLP_ENDPOINT="http://otel-collector.observability.svc:4318"
OTEL_EXPORTER_OTLP_PROTOCOL="http/protobuf"

# Option B (Quickstart / Serverless): Ship OTLP directly to OneUptime Cloud
# OTEL_EXPORTER_OTLP_ENDPOINT="https://oneuptime.com/otlp"
# OTEL_EXPORTER_OTLP_HEADERS="x-oneuptime-token=YOUR_ONEUPTIME_INGEST_TOKEN"
# OTEL_EXPORTER_OTLP_COMPRESSION="gzip"`;

export default function OpenTelemetrySite({
  onNavigateSite,
}: {
  onNavigateSite?: (slug: SiteSlug) => void;
}) {
  return (
    <SiteLayout
      site={SITES.opentelemetry}
      chapters={CHAPTERS}
      heroVisual={<HeroTraceWidget />}
      onNavigateSite={onNavigateSite}
    >
      {/* =====================================================================
          CHAPTER 01 (BEGINNER)
      ===================================================================== */}
      <ChapterSection
        id="what-is-opentelemetry"
        number="01"
        title="What Is OpenTelemetry & Why Vendor-Neutral Matters"
        subtitle="Understand why the entire cloud-native industry converged on one open standard for generating, correlating, and shipping traces, metrics, and logs."
        difficulty="Beginner"
        readTime="6 min"
      >
        <p>
          Imagine a customer clicks <strong>Pay Now</strong> on your site and sees an ugly{' '}
          <code className="font-mono text-sm px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-slate-800 text-rose-600 dark:text-rose-400">
            503 Service Unavailable
          </code>{' '}
          error. Behind that single button click, their request hopped through an API Gateway, an
          Auth service, a Checkout microservice, a Postgres database, and an external Stripe API.
          How do you know <em>which</em> hop failed, <em>why</em> it failed, and <em>how many</em>{' '}
          other users are hitting the same bug right now?
        </p>

        <p>
          Years ago, every monitoring vendor forced you to install their own proprietary SDK and
          proprietary background agent. Switching vendors meant ripping instrumentation code out of
          dozens of repositories. <strong>OpenTelemetry (OTel)</strong> — a graduated CNCF
          open-source project formed by merging OpenTracing and OpenCensus — solved that permanently.
        </p>

        <Callout type="analogy" title="Think of OpenTelemetry as USB-C for Telemetry">
          Before USB-C, every phone and laptop needed its own proprietary charger cable. With
          OpenTelemetry, you wire your application <strong>once</strong> using open APIs and a
          standard wire protocol (<strong>OTLP</strong>). Then you can plug that telemetry stream
          into <strong>any</strong> compatible backend — OneUptime, Jaeger, Prometheus, ClickHouse,
          or two backends simultaneously — just by changing one config line, with zero code rewrites
          and zero vendor lock-in.
        </Callout>

        <p>
          One crucial distinction trips up almost every beginner: <strong>OpenTelemetry is NOT a
          database or dashboard UI.</strong> It does not store your logs or render charts. Instead,
          OTel provides the standardized plumbing that <em>creates</em>, <em>correlates</em>, and{' '}
          <em>delivers</em> your telemetry to an observability backend (such as OneUptime) that
          stores, searches, visualizes, and alerts on it.
        </p>

        <ConceptGrid
          cols={3}
          items={[
            {
              title: 'Traces',
              badge: 'The Journey',
              description:
                'Follow a single request end to end across every microservice, queue, and SQL query — showing exact timing waterfalls and where errors began.',
            },
            {
              title: 'Metrics',
              badge: 'The Vitals',
              description:
                'Lightweight numeric aggregates over time (requests/sec, error rates, CPU %, p99 latency histograms) ideal for dashboards and SLO alerts.',
            },
            {
              title: 'Logs',
              badge: 'The Story',
              description:
                'Timestamped structured event records. When emitted through OTel, every log automatically carries trace_id and span_id for instant correlation.',
            },
          ]}
        />

        <p>
          The real magic happens when all three signals share the same identity. Try firing real
          requests in the interactive simulator below and watch how a single failing checkout lights
          up the <strong>Trace Waterfall</strong>, filters the <strong>Structured Logs</strong>, and
          moves the <strong>Latency Histogram &amp; Error Counters</strong> simultaneously:
        </p>

        <UnifiedSignalsLab />

        <Callout type="takeaway" title="The 4 Building Blocks of OpenTelemetry">
          Every OTel deployment consists of four clean pieces: (1) the <strong>API</strong> (tiny
          interfaces your code calls), (2) the <strong>SDK</strong> (the language implementation
          that creates spans/metrics and batches them), (3) <strong>OTLP</strong> (the open wire
          protocol over gRPC or HTTP/protobuf), and (4) the <strong>Collector</strong> (an optional
          proxy pipeline that filters, redacts, samples, and exports telemetry).
        </Callout>

        <QuickCheck
          question="Your team decides to adopt OpenTelemetry across 12 microservices. Which statement accurately describes what OpenTelemetry provides?"
          options={[
            'A time-series database and web dashboard that replaces Prometheus and Jaeger.',
            'Vendor-neutral APIs, SDKs, the OTLP wire protocol, and the Collector to generate and ship telemetry to any backend you choose.',
            'A proprietary kernel agent that only works with a single cloud provider.',
            'A logging framework that replaces structured logs so you never emit logs again.',
          ]}
          correctIndex={1}
          explanation="OpenTelemetry deliberately stops at telemetry generation, processing, and transport (API, SDK, OTLP, Collector). Storage, querying, dashboards, and incident alerting live in your observability backend (like OneUptime)."
        />
      </ChapterSection>

      {/* =====================================================================
          CHAPTER 02 (BEGINNER)
      ===================================================================== */}
      <ChapterSection
        id="traces-spans-context"
        number="02"
        title="Traces, Spans & Context Propagation (traceparent)"
        subtitle="See how independent servers stitch thousands of parallel requests into one coherent waterfall using a single 55-character HTTP header."
        difficulty="Beginner"
        readTime="7 min"
      >
        <p>
          A <strong>Trace</strong> represents the complete journey of one request through your
          system. A trace is a tree made of smaller timed units of work called{' '}
          <strong>Spans</strong> — one for an incoming HTTP handler, one for a Redis cache check,
          one for an outbound payment call, and one for a SQL query.
        </p>

        <ConceptGrid
          cols={3}
          items={[
            {
              title: 'Trace ID (128-bit)',
              badge: '32 hex chars',
              description:
                'The shared passport number for the entire request. Every service and every span in that request tree carries the exact same trace_id.',
            },
            {
              title: 'Span ID & Parent ID',
              badge: '16 hex chars',
              description:
                'Each unit of work mints its own unique span_id and records its caller’s span_id as parent_span_id. The first span has parent_span_id = null (root span).',
            },
            {
              title: 'Attributes, Events & Status',
              badge: 'Rich Context',
              description:
                'Key-value tags (http.route, db.system), timestamped milestones inside a span (like retries or exceptions), and OK / ERROR status.',
            },
          ]}
        />

        <p>
          Wait: if <strong>Order Service</strong> runs on Server A in Virginia and{' '}
          <strong>Payment Service</strong> runs on Server B in Frankfurt, how does Server B know
          which <code className="font-mono text-sm">trace_id</code> and{' '}
          <code className="font-mono text-sm">parent_span_id</code> it belongs to? Through{' '}
          <strong>Context Propagation</strong> — specifically the open{' '}
          <strong>W3C Trace Context</strong> standard, which sends one tiny HTTP header called{' '}
          <code className="font-mono text-sm px-1.5 py-0.5 rounded bg-violet-500/12 text-violet-700 dark:text-violet-300">
            traceparent
          </code>
          :
        </p>

        {/* Visual Anatomy Strip of W3C traceparent */}
        <div className="my-5 rounded-2xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 p-4 sm:p-5">
          <div className="font-mono text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-3">
            Anatomy of a W3C traceparent HTTP Header
          </div>
          <div className="overflow-x-auto rounded-xl bg-[#0d1117] px-4 py-3 font-mono text-xs sm:text-sm text-slate-200">
            <span className="text-slate-400">traceparent: </span>
            <span className="rounded bg-slate-800 px-1.5 py-0.5 text-slate-200">00</span>
            <span className="text-slate-500">-</span>
            <span className="rounded bg-violet-500/25 px-1.5 py-0.5 text-violet-300 font-bold">
              4bf92f3577b34da6a3ce929d0e0e4736
            </span>
            <span className="text-slate-500">-</span>
            <span className="rounded bg-sky-500/25 px-1.5 py-0.5 text-sky-300 font-bold">
              00f067aa0ba902b7
            </span>
            <span className="text-slate-500">-</span>
            <span className="rounded bg-emerald-500/25 px-1.5 py-0.5 text-emerald-300 font-bold">
              01
            </span>
          </div>
          <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
            <div className="rounded-lg bg-zinc-50 dark:bg-slate-950/70 border border-zinc-200/80 dark:border-slate-800 p-2.5">
              <div className="font-mono font-bold text-slate-700 dark:text-slate-200">00</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                W3C spec version (always 00 today)
              </div>
            </div>
            <div className="rounded-lg bg-violet-50/60 dark:bg-violet-950/25 border border-violet-200/80 dark:border-violet-800/50 p-2.5">
              <div className="font-mono font-bold text-violet-700 dark:text-violet-300">
                trace-id
              </div>
              <div className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">
                Stays <strong>identical</strong> across every service hop
              </div>
            </div>
            <div className="rounded-lg bg-sky-50/60 dark:bg-sky-950/25 border border-sky-200/80 dark:border-sky-800/50 p-2.5">
              <div className="font-mono font-bold text-sky-700 dark:text-sky-300">
                parent-id
              </div>
              <div className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">
                Caller’s span_id — <strong>changes</strong> on every hop
              </div>
            </div>
            <div className="rounded-lg bg-emerald-50/60 dark:bg-emerald-950/25 border border-emerald-200/80 dark:border-emerald-800/50 p-2.5">
              <div className="font-mono font-bold text-emerald-700 dark:text-emerald-300">
                01 (flags)
              </div>
              <div className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">
                Bitmask: <code className="font-mono">01</code> = sampled, <code className="font-mono">00</code> = not sampled
              </div>
            </div>
          </div>
        </div>

        <p>
          Step through the live animation below — then click{' '}
          <strong>Break Propagation (Drop Header)</strong> to see the #1 bug teams hit when rolling
          out distributed tracing for the first time:
        </p>

        <TraceparentPropagationLab />

        <DeepDive title="Baggage vs Span Attributes: When to Propagate Data Across Services">
          <p>
            <strong>Span Attributes</strong> stay local to the single span where you set them. If
            API Gateway sets <code className="font-mono">customer.tier=&quot;enterprise&quot;</code>{' '}
            as a span attribute, downstream Payment Service cannot read it unless you pass it
            explicitly.
          </p>
          <p>
            <strong>OpenTelemetry Baggage</strong> is a companion W3C HTTP header (
            <code className="font-mono">baggage: tenant.id=acme,canary=true</code>) that flows
            automatically across every downstream service hop — letting deep internal services stamp
            tenant or canary context onto their own spans or routing logic.
          </p>
          <p className="text-amber-700 dark:text-amber-300 font-medium">
            <strong>Security caution:</strong> Baggage travels in plaintext HTTP headers across
            every internal (and potentially third-party!) outbound call. Never store passwords,
            PII, JWTs, or large payloads in Baggage, and configure your outbound HTTP clients not to
            leak internal Baggage to external SaaS domains.
          </p>
        </DeepDive>

        <Callout type="warning" title="Where Context Propagation Breaks Most Often in Real Life">
          Auto-instrumentation handles standard HTTP/gRPC calls automatically, but context often
          gets dropped across: (1) <strong>message queues</strong> (Kafka, RabbitMQ, SQS) where you
          must inject <code className="font-mono">traceparent</code> into message headers and
          extract it in the consumer, (2) <strong>background threads / Go goroutines</strong> that
          start with <code className="font-mono">context.Background()</code> instead of inheriting
          the request context, and (3) <strong>API Gateways or CDNs</strong> configured to strip
          unknown HTTP headers.
        </Callout>
      </ChapterSection>

      {/* =====================================================================
          CHAPTER 03 (INTERMEDIATE)
      ===================================================================== */}
      <ChapterSection
        id="instrumentation-semconv"
        number="03"
        title="Auto vs Manual Instrumentation & Semantic Conventions"
        subtitle="Get 80% of your tracing coverage in five minutes with zero-code auto-instrumentation — then add the 20% of business context that makes incidents effortless to debug."
        difficulty="Intermediate"
        readTime="7 min"
      >
        <p>
          When engineers hear they need to instrument 20 services, they worry about rewriting
          thousands of functions. In practice, production OTel teams combine two complementary
          layers:
        </p>

        <Callout type="analogy" title="Dashcam Footage vs Director’s Commentary">
          <strong>Zero-Code Auto-Instrumentation</strong> is like mounting a dashcam in your car:
          with one startup flag (or eBPF agent), OpenTelemetry hooks into Express, FastAPI,
          Spring Boot, <code className="font-mono">pg</code>, Redis, and HTTP clients to record
          every incoming route, outgoing call, and SQL query automatically.{' '}
          <strong>Manual Instrumentation</strong> is the director’s commentary: a handful of custom
          lines that add business meaning only your code knows — like{' '}
          <code className="font-mono">order.value_usd</code>,{' '}
          <code className="font-mono">customer.tier</code>, or a custom span around your pricing
          engine.
        </Callout>

        <p>
          Why are the attribute names in OpenTelemetry so oddly specific — like{' '}
          <code className="font-mono text-sm">http.request.method</code> instead of{' '}
          <code className="font-mono text-sm">method</code>, or{' '}
          <code className="font-mono text-sm">db.system</code> instead of{' '}
          <code className="font-mono text-sm">database_type</code>? That’s{' '}
          <strong>OpenTelemetry Semantic Conventions (SemConv)</strong>. Because Node.js, Go,
          Python, Rust, and Java libraries all agree on the exact same attribute names, a single
          observability dashboard or alert rule in OneUptime works identically across your entire
          polyglot fleet.
        </p>

        <ConceptGrid
          cols={2}
          items={[
            {
              title: 'Zero-Code Auto-Instrumentation',
              badge: 'Day 1 · 80% Value',
              description:
                'Hooks HTTP servers/clients, gRPC, SQL drivers, and caches via runtime loaders (Node --require, Python opentelemetry-instrument, Java -javaagent) or Linux eBPF.',
            },
            {
              title: 'Manual SDK Enrichment',
              badge: 'Business Clarity',
              description:
                'Call trace.getActiveSpan() to attach domain attributes (order.id, plan.tier), wrap critical workflows in custom spans, and call span.recordException(err) on failures.',
            },
          ]}
        />

        <p>
          Experiment below! Switch between <strong>Node.js</strong>, <strong>Go</strong>, and{' '}
          <strong>Python</strong> and toggle each layer on or off to see the exact code changes and
          the resulting OTLP Span JSON emitted over the wire:
        </p>

        <InstrumentationExplorerLab />

        <DeepDive title="Exemplars: Jumping Straight from a Metric Spike to the Exact Slow Trace">
          <p>
            Metrics tell you <em>something</em> is slow (&quot;checkout p99 latency jumped from
            140ms to 1,400ms at 14:22&quot;), while traces tell you <em>why</em>. Historically, you
            had to manually search traces by timestamp and guess which one caused the spike.
          </p>
          <p>
            <strong>OpenTelemetry Exemplars</strong> bridge both signals directly. When your SDK
            records a measurement into a Histogram bucket (for example, a 1,240ms checkout request),
            it attaches a lightweight sample pointer containing the active{' '}
            <code className="font-mono">trace_id</code> and <code className="font-mono">span_id</code>{' '}
            to that bucket. In your backend, hovering over the latency spike shows clickable
            exemplar dots that jump you straight into the exact offending trace waterfall!
          </p>
        </DeepDive>

        <QuickCheck
          question="You already enabled Zero-Code Auto-Instrumentation on your checkout API. What is the BEST reason to add 5 lines of Manual Instrumentation inside the checkout handler?"
          options={[
            'Auto-instrumentation cannot capture HTTP status codes or SQL query timing.',
            'To attach high-value domain attributes (like order.value_usd or customer.tier) and record handled business exceptions onto the active span.',
            'Because OpenTelemetry requires manual code to generate W3C traceparent headers on Express/FastAPI.',
            'To send metrics directly to a relational database without using OTLP.',
          ]}
          correctIndex={1}
          explanation="Auto-instrumentation already handles HTTP routes, status codes, traceparent propagation, and DB timing. Manual instrumentation shines when enriching spans with domain context (order values, customer tiers, feature flags) and explicitly recording caught exceptions."
        />
      </ChapterSection>

      {/* =====================================================================
          CHAPTER 04 (INTERMEDIATE)
      ===================================================================== */}
      <ChapterSection
        id="collector-pipeline"
        number="04"
        title="The OpenTelemetry Collector Pipeline"
        subtitle="Decouple your apps from network retries, PII leaks, and backend switches using OTel’s high-performance telemetry router."
        difficulty="Intermediate"
        readTime="7 min"
      >
        <p>
          Can your application SDK export OTLP straight to OneUptime? Yes — for local development or
          tiny serverless functions, direct export works great. In production, however, almost every
          team places the <strong>OpenTelemetry Collector</strong> between their applications and
          their observability backend.
        </p>

        <p>
          Written in Go for tiny CPU and memory overhead, the Collector acts like an airport sorting
          hub with three pluggable stages: <strong>Receivers</strong> (how data enters),{' '}
          <strong>Processors</strong> (how data is cleaned, protected, sampled, and batched), and{' '}
          <strong>Exporters</strong> (where data ships).
        </p>

        <ConceptGrid
          cols={2}
          items={[
            {
              title: 'Agent Mode (DaemonSet / Sidecar)',
              badge: 'Close to Apps',
              description:
                'Runs on every host or Kubernetes node. Apps flush telemetry to localhost in <1ms, offloading retries, gzip compression, host metrics, and k8s pod metadata enrichment.',
            },
            {
              title: 'Gateway Mode (Central Fleet)',
              badge: 'Cluster-Wide Control',
              description:
                'A scalable stateless/routed cluster tier that enforces org-wide PII scrubbing, API key management, multi-backend fan-out, and cluster-wide Tail Sampling.',
            },
          ]}
        />

        <p>
          Build a real Collector pipeline interactively below. Toggle receivers, processors, and
          exporters to watch the live stream adapt, inspect raw PII getting redacted into{' '}
          <code className="font-mono text-sm text-emerald-600 dark:text-emerald-400">[REDACTED]</code>
          , and generate a valid, ready-to-run{' '}
          <code className="font-mono text-sm">otel-collector-config.yaml</code>:
        </p>

        <CollectorPipelineLab />

        <Callout type="warning" title="Processor Order Matters More Than You Think!">
          The order listed under <code className="font-mono">service.pipelines.&lt;signal&gt;.processors</code>{' '}
          is the exact execution order! Always place <code className="font-mono">memory_limiter</code>{' '}
          <strong>first</strong> so sudden traffic spikes apply backpressure before buffering
          causes an OOMKill, and place <code className="font-mono">batch</code> <strong>after</strong>{' '}
          filtering, PII scrubbing, and <code className="font-mono">tail_sampling</code> — otherwise
          you waste CPU batching spans you are about to drop.
        </Callout>

        <DeepDive title="OTLP gRPC (:4317) vs HTTP/protobuf (:4318) — Which Should You Pick?">
          <p>
            OTLP supports two standard transports carrying the exact same compact Protocol Buffers
            payload:
          </p>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>
              <strong>OTLP/gRPC (port 4317):</strong> Uses multiplexed HTTP/2 streams with persistent
              connections. Best for high-throughput internal service-to-Collector and
              Agent-to-Gateway hops where your load balancer natively supports HTTP/2 gRPC load
              balancing (e.g., Envoy, Kubernetes headless service, or ALB with gRPC).
            </li>
            <li>
              <strong>OTLP/HTTP with Protobuf (port 4318):</strong> Uses standard HTTP/1.1 or HTTP/2
              POST requests (<code className="font-mono">/v1/traces</code>,{' '}
              <code className="font-mono">/v1/metrics</code>,{' '}
              <code className="font-mono">/v1/logs</code>) with gzip compression. Nearly identical
              wire size to gRPC, works seamlessly through every corporate proxy, AWS Lambda /
              serverless runtime, browser RUM SDK, and L7 load balancer without gRPC sticky-connection
              pitfalls.
            </li>
          </ul>
          <p>
            <strong>Rule of thumb:</strong> Use <code className="font-mono">http/protobuf</code>{' '}
            when crossing internet boundaries, serverless functions, or standard load balancers (such
            as shipping to <code className="font-mono">https://oneuptime.com/otlp</code>); use gRPC
            on fast internal networks when pushing tens of thousands of spans per second.
          </p>
        </DeepDive>
      </ChapterSection>

      {/* =====================================================================
          CHAPTER 05 (ADVANCED)
      ===================================================================== */}
      <ChapterSection
        id="sampling-cost-control"
        number="05"
        title="Sampling Strategies (Head vs Tail) & Cost Control"
        subtitle="Stop paying to store millions of identical 200 OK health checks — without ever losing a single outage or slow-tail trace."
        difficulty="Advanced"
        readTime="8 min"
      >
        <p>
          At 20 requests per second in staging, storing 100% of every trace is cheap and effortless.
          At 2,000 requests per second in production across 6 spans per request, your system emits{' '}
          <strong>31 billion spans per month</strong> — tens of terabytes of telemetry where 95% are
          boring, fast, identical <code className="font-mono text-sm">200 OK</code> responses.
        </p>

        <p>
          <strong>Sampling</strong> lets you keep a smart subset of traces while preserving complete
          visibility into failures. The catch is <em>when</em> you make the keep-or-drop decision:
        </p>

        <ConceptGrid
          cols={3}
          items={[
            {
              title: 'No Sampling (100%)',
              badge: 'Max Cost',
              description:
                'Every span is stored. Great for low-volume services or short debugging windows, but scales linearly with traffic and inflates observability bills fast.',
            },
            {
              title: 'Head Sampling',
              badge: 'Decide at Start',
              description:
                'The root service flips a weighted coin (e.g., 5%) when the request arrives and sets traceparent flags=01 or 00. Zero RAM overhead — but drops 95% of errors!',
            },
            {
              title: 'Tail Sampling',
              badge: 'Decide at End',
              description:
                'The Collector buffers a trace for a few seconds until it completes, then keeps 100% of errors, 100% of slow traces (>500ms), and only 5% of healthy traffic.',
            },
          ]}
        />

        <p>
          Drag the traffic, error, and latency sliders below — and hit{' '}
          <strong>Error Spike</strong> while toggling between <strong>Head Sampling</strong> and{' '}
          <strong>Tail Sampling</strong> to watch why Tail Sampling wins in production:
        </p>

        <SamplingSimulatorLab />

        <div className="my-6 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900/75 p-4">
            <div className="flex items-center gap-2 mb-2">
              <GitBranch className="h-4 w-4 text-violet-500" />
              <h4 className="font-bold text-sm text-slate-900 dark:text-white">
                Multi-Node Tail Sampling Catch
              </h4>
            </div>
            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              Because Tail Sampling inspects the <em>whole</em> trace before deciding, every span
              sharing a <code className="font-mono">trace_id</code> must arrive at the{' '}
              <strong>same Collector replica</strong>. If you scale Gateway Collectors beyond 1 pod,
              place a lightweight routing layer in front using the Collector’s{' '}
              <code className="font-mono text-violet-600 dark:text-violet-400">
                loadbalancing
              </code>{' '}
              exporter with <code className="font-mono">routing_key: traceID</code>!
            </p>
          </div>

          <div className="rounded-xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900/75 p-4">
            <div className="flex items-center gap-2 mb-2">
              <Layers className="h-4 w-4 text-amber-500" />
              <h4 className="font-bold text-sm text-slate-900 dark:text-white">
                Metric Cardinality vs Trace Attributes
              </h4>
            </div>
            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              High-cardinality values like <code className="font-mono">user_id</code>,{' '}
              <code className="font-mono">order_id</code>, or raw URL paths with UUIDs are{' '}
              <strong>fantastic on Trace Spans and Logs</strong> — they help you pinpoint exact
              customers. Never put unbounded IDs on <strong>Metrics</strong>! Each unique label
              combination spawns a new time series in your TSDB. Always use route templates like{' '}
              <code className="font-mono">/orders/:id</code> on metrics.
            </p>
          </div>
        </div>

        <Callout type="takeaway" title="Pro Pattern: Derive Metrics BEFORE Sampling Traces">
          If you drop 95% of healthy traces, you must not compute request-rate or error-rate SLOs
          from sampled spans alone. Always emit OTel Metrics directly from your SDK — or run the
          Collector’s <code className="font-mono">spanmetrics</code> connector <em>before</em>{' '}
          <code className="font-mono">tail_sampling</code> so your RED dashboards stay 100%
          accurate while trace storage drops by 85–90%.
        </Callout>

        <QuickCheck
          question="You scale your OpenTelemetry Collector Gateway to 4 replicas with tail_sampling enabled, and suddenly traces look broken with missing child spans. What is the root cause?"
          options={[
            'tail_sampling only works with OTLP/HTTP and refuses gRPC traffic.',
            'Standard round-robin load balancing sent spans from the same trace_id to different Collector replicas, so no single replica saw the complete trace.',
            'The memory_limiter processor deleted child spans to stay under 1 GB.',
            'W3C traceparent headers cannot cross more than 3 pods.',
          ]}
          correctIndex={1}
          explanation="Tail sampling requires all spans belonging to a given trace_id to land on the same Collector node. Use the OpenTelemetry loadbalancing exporter configured with routing_key: traceID ahead of your tail-sampling tier so spans are consistently hashed by trace_id."
        />
      </ChapterSection>

      {/* =====================================================================
          CHAPTER 06 (ADVANCED)
      ===================================================================== */}
      <ChapterSection
        id="production-oneuptime"
        number="06"
        title="Sending OpenTelemetry to OneUptime in Production"
        subtitle="A clean, battle-tested checklist and copy-ready Docker Compose, Kubernetes Helm, and Collector configs to ship OTLP telemetry into OneUptime."
        difficulty="Advanced"
        readTime="6 min"
      >
        <p>
          Because <strong>OneUptime</strong> is natively built on OpenTelemetry from the ground up,
          you never need proprietary agents, custom log shippers, or vendor-locked SDK forks. Every
          trace waterfall, structured log stream, metric histogram, and exception you explored in
          this guide streams straight into OneUptime over standard OTLP with a single header:{' '}
          <code className="font-mono text-sm px-1.5 py-0.5 rounded bg-emerald-500/12 text-emerald-700 dark:text-emerald-300">
            x-oneuptime-token
          </code>
          .
        </p>

        {/* Production Readiness Checklist Grid */}
        <div className="my-6 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {[
            {
              icon: Sparkles,
              title: '1. Standardize Resource Attributes',
              body: 'Set service.name, service.version, and deployment.environment.name on every workload so traces, logs, and metrics group cleanly by service and release.',
            },
            {
              icon: Server,
              title: '2. Run Local Collector + Gateway',
              body: 'Keep application exports fast over localhost/in-cluster (:4317/:4318), while the Collector handles gzip compression, exponential retries, and memory limits.',
            },
            {
              icon: ShieldCheck,
              title: '3. Scrub PII & Protect Secrets',
              body: 'Redact emails, tokens, and payment headers inside Collector processors, and inject ONEUPTIME_INGEST_TOKEN from Kubernetes Secrets or a vault — never hardcoded in git.',
            },
            {
              icon: CheckCircle2,
              title: '4. Wire Telemetry to SLOs & On-Call',
              body: 'Turn live OTel error spikes and latency regressions into automated OneUptime alerts, incident timelines, AI root-cause investigation, and customer status page updates.',
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="rounded-xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900/75 p-4"
              >
                <div className="flex items-center gap-2 mb-1.5">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-violet-500/12 text-violet-600 dark:text-violet-400">
                    <Icon className="h-4 w-4" />
                  </span>
                  <h4 className="font-bold text-sm text-slate-900 dark:text-white">
                    {item.title}
                  </h4>
                </div>
                <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  {item.body}
                </p>
              </div>
            );
          })}
        </div>

        <p>
          Copy any of the ready-to-run production configurations below to start ingesting traces,
          metrics, and logs into OneUptime in minutes:
        </p>

        <CodeBlock
          tabs={[
            {
              label: 'otel-collector-config.yaml',
              code: PROD_COLLECTOR_YAML,
              language: 'yaml',
            },
            {
              label: 'docker-compose.yml',
              code: DOCKER_COMPOSE_CODE,
              language: 'yaml',
            },
            {
              label: 'Kubernetes Helm',
              code: K8S_HELM_CODE,
              language: 'yaml',
            },
            {
              label: 'App Env Vars',
              code: APP_ENV_VARS,
              language: 'bash',
            },
          ]}
        />

        <Callout type="tip" title="Verify Your First Trace in Under 60 Seconds">
          In OneUptime, open <strong>Project Settings → Telemetry Ingestion Keys</strong> to copy your{' '}
          <code className="font-mono">x-oneuptime-token</code>. Point your Collector (or app env
          vars) at <code className="font-mono">https://oneuptime.com/otlp</code> (or your
          self-hosted OneUptime URL + <code className="font-mono">/otlp</code>), fire a single
          request, and watch your live service map, trace waterfall, correlated logs, and metrics
          appear together with zero proprietary agents.
        </Callout>
      </ChapterSection>
    </SiteLayout>
  );
}
