import {
  Callout,
  ChapterSection,
  CodeBlock,
  ConceptGrid,
  DeepDive,
  KeyPoints,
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

const PROD_COLLECTOR_YAML = `receivers:
  otlp: { protocols: { grpc: {}, http: {} } }
processors:
  memory_limiter: { check_interval: 1s, limit_mib: 1024 }
  batch: { send_batch_size: 1024, timeout: 5s }
exporters:
  otlphttp/oneuptime:
    endpoint: "https://oneuptime.com/otlp"
    headers: { x-oneuptime-token: "\${env:ONEUPTIME_INGEST_TOKEN}" }`;

const DOCKER_COMPOSE_CODE = `services:
  checkout-api:
    image: acme/checkout-api:2.4.0
    environment:
      OTEL_SERVICE_NAME: checkout-api
      OTEL_EXPORTER_OTLP_ENDPOINT: http://otel-collector:4318
  otel-collector:
    image: otel/opentelemetry-collector-contrib:0.120.0
    environment: { ONEUPTIME_INGEST_TOKEN: "\${ONEUPTIME_INGEST_TOKEN}" }`;

const K8S_HELM_CODE = `helm repo add open-telemetry https://open-telemetry.github.io/opentelemetry-helm-charts
kubectl create secret generic oneuptime-otel-secret \\
  -n observability --from-literal=token="YOUR_ONEUPTIME_INGEST_TOKEN"

helm upgrade --install otel-gateway open-telemetry/opentelemetry-collector \\
  -n observability --set mode=deployment --set replicaCount=3 \\
  --set config.exporters.otlphttp/oneuptime.endpoint=https://oneuptime.com/otlp`;

const APP_ENV_VARS = `OTEL_SERVICE_NAME="checkout-service"
OTEL_RESOURCE_ATTRIBUTES="service.version=2.4.0,deployment.environment.name=production"
OTEL_EXPORTER_OTLP_PROTOCOL="http/protobuf"

# Point at your local Collector (or directly to https://oneuptime.com/otlp)
OTEL_EXPORTER_OTLP_ENDPOINT="http://otel-collector.observability.svc:4318"
OTEL_EXPORTER_OTLP_HEADERS="x-oneuptime-token=YOUR_ONEUPTIME_INGEST_TOKEN"`;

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
        subtitle="One open CNCF standard for generating, correlating, and shipping traces, metrics, and logs anywhere."
        difficulty="Beginner"
        readTime="6 min"
      >
        <KeyPoints
          title="The Core Idea"
          points={[
            {
              lead: 'Instrument once.',
              text: 'Write vendor-neutral telemetry code once and switch backends by changing one config line.',
            },
            {
              lead: 'Not a database.',
              text: 'OpenTelemetry creates and ships signals while backends like OneUptime store, search, and alert.',
            },
            {
              lead: 'Three linked signals.',
              text: 'Traces, metrics, and logs share identity so failures connect across every microservice automatically.',
            },
            {
              lead: 'Four clean pieces.',
              text: 'Every rollout combines the API, language SDK, OTLP wire protocol, and optional Collector.',
            },
          ]}
        />

        <UnifiedSignalsLab />

        <ConceptGrid
          cols={3}
          items={[
            {
              title: 'Traces',
              badge: 'The Journey',
              description:
                'Follows one request end to end across microservices, queues, and SQL queries.',
            },
            {
              title: 'Metrics',
              badge: 'The Vitals',
              description:
                'Compact numeric aggregates over time built for fast dashboards and SLO alerts.',
            },
            {
              title: 'Logs',
              badge: 'The Story',
              description:
                'Structured event records automatically stamped with trace_id and span_id for correlation.',
            },
          ]}
        />

        <Callout type="analogy" title="USB-C for Telemetry">
          Wire your app once with open OTel APIs and the <strong>OTLP</strong> wire protocol. Plug
          that stream into OneUptime, Jaeger, or Prometheus with zero code rewrites and zero vendor
          lock-in.
        </Callout>

        <QuickCheck
          question="Your team adopts OpenTelemetry across 12 microservices. What does OpenTelemetry actually provide?"
          options={[
            'A time-series database and dashboard UI replacing Prometheus and Jaeger.',
            'Vendor-neutral APIs, SDKs, the OTLP wire protocol, and the Collector to generate and ship telemetry.',
            'A proprietary kernel agent locked to one cloud provider.',
            'A logging replacement that removes structured logs completely.',
          ]}
          correctIndex={1}
          explanation="OpenTelemetry stops at generation, processing, and transport (API, SDK, OTLP, Collector). Storage, querying, dashboards, and alerting live in your backend (such as OneUptime)."
        />
      </ChapterSection>

      {/* =====================================================================
          CHAPTER 02 (BEGINNER)
      ===================================================================== */}
      <ChapterSection
        id="traces-spans-context"
        number="02"
        title="Traces, Spans & Context Propagation (traceparent)"
        subtitle="Stitch parallel microservice calls into one waterfall using a single 55-character HTTP header."
        difficulty="Beginner"
        readTime="7 min"
      >
        <KeyPoints
          title="How Distributed Context Flows"
          points={[
            {
              lead: 'Traces are trees.',
              text: 'One trace captures a request’s full journey as a tree of timed spans.',
            },
            {
              lead: 'Shared trace passport.',
              text: 'Every service in the request carries the exact same 128-bit trace_id.',
            },
            {
              lead: 'Parent chains hops.',
              text: 'Each span mints its own span_id and records its caller as parent_span_id.',
            },
            {
              lead: 'One W3C header.',
              text: 'Services propagate trace_id, parent_span_id, and sampling flags via the traceparent HTTP header.',
            },
          ]}
        />

        <TraceparentPropagationLab />

        {/* Visual Anatomy Strip of W3C traceparent */}
        <div className="my-5 rounded-2xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 p-4 sm:p-5">
          <div className="font-mono text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-3">
            Anatomy of a W3C traceparent HTTP Header
          </div>
          <div className="overflow-x-auto rounded-xl bg-[#14161c] px-4 py-3 font-mono text-xs sm:text-sm text-slate-200">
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
                W3C spec version (always 00)
              </div>
            </div>
            <div className="rounded-lg bg-violet-50/60 dark:bg-violet-950/25 border border-violet-200/80 dark:border-violet-800/50 p-2.5">
              <div className="font-mono font-bold text-violet-700 dark:text-violet-300">
                trace-id
              </div>
              <div className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">
                Identical across every hop
              </div>
            </div>
            <div className="rounded-lg bg-sky-50/60 dark:bg-sky-950/25 border border-sky-200/80 dark:border-sky-800/50 p-2.5">
              <div className="font-mono font-bold text-sky-700 dark:text-sky-300">
                parent-id
              </div>
              <div className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">
                Caller’s span_id (changes per hop)
              </div>
            </div>
            <div className="rounded-lg bg-emerald-50/60 dark:bg-emerald-950/25 border border-emerald-200/80 dark:border-emerald-800/50 p-2.5">
              <div className="font-mono font-bold text-emerald-700 dark:text-emerald-300">
                01 (flags)
              </div>
              <div className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">
                <code className="font-mono">01</code> sampled ·{' '}
                <code className="font-mono">00</code> unsampled
              </div>
            </div>
          </div>
        </div>

        <ConceptGrid
          cols={3}
          items={[
            {
              title: 'Trace ID (128-bit)',
              badge: '32 hex chars',
              description:
                'Shared request passport copied identically across every microservice and database span.',
            },
            {
              title: 'Span ID & Parent ID',
              badge: '16 hex chars',
              description:
                'Links each timed operation back to its caller, forming a clear waterfall tree.',
            },
            {
              title: 'Attributes & Events',
              badge: 'Rich Context',
              description:
                'Key-value tags, timestamped milestones, and OK or ERROR status attached to spans.',
            },
          ]}
        />

        <Callout type="warning" title="Where Context Breaks Most Often">
          Standard HTTP and gRPC propagate automatically, but message queues, detached goroutines,
          and header-stripping gateways often drop <code className="font-mono">traceparent</code>.
          Always inject and extract context explicitly across async boundaries.
        </Callout>

        <DeepDive title="Baggage vs Span Attributes">
          <ul className="list-disc pl-5 space-y-2">
            <li>
              <strong>Span Attributes stay local:</strong> Setting{' '}
              <code className="font-mono">customer.tier</code> on API Gateway stays on that span
              unless forwarded explicitly.
            </li>
            <li>
              <strong>Baggage crosses hops:</strong> The W3C{' '}
              <code className="font-mono">baggage</code> header flows automatically downstream for
              tenant or canary context.
            </li>
            <li>
              <strong>Security rule:</strong> Never place PII, passwords, or JWTs in Baggage, and
              strip internal Baggage on external API calls.
            </li>
          </ul>
        </DeepDive>
      </ChapterSection>

      {/* =====================================================================
          CHAPTER 03 (INTERMEDIATE)
      ===================================================================== */}
      <ChapterSection
        id="instrumentation-semconv"
        number="03"
        title="Auto vs Manual Instrumentation & Semantic Conventions"
        subtitle="Capture 80% of tracing with zero-code loaders, then add business attributes for instant clarity."
        difficulty="Intermediate"
        readTime="7 min"
      >
        <KeyPoints
          title="Two Layers That Work Together"
          points={[
            {
              lead: 'Zero-code auto-instrumentation.',
              text: 'Runtime loaders or eBPF automatically trace HTTP routes, gRPC calls, caches, and SQL queries.',
            },
            {
              lead: 'Manual business enrichment.',
              text: 'Add a few lines for domain fields like order.value_usd, customer.tier, and caught exceptions.',
            },
            {
              lead: 'Semantic Conventions (SemConv).',
              text: 'Shared attribute names like http.request.method keep dashboards identical across Go, Node, and Python.',
            },
          ]}
        />

        <InstrumentationExplorerLab />

        <ConceptGrid
          cols={2}
          items={[
            {
              title: 'Zero-Code Auto-Instrumentation',
              badge: 'Day 1 · 80% Value',
              description:
                'Hooks frameworks, HTTP clients, and SQL drivers via runtime flags or Linux eBPF.',
            },
            {
              title: 'Manual SDK Enrichment',
              badge: 'Business Clarity',
              description:
                'Attaches domain tags to the active span and records handled exceptions explicitly.',
            },
          ]}
        />

        <Callout type="analogy" title="Dashcam Footage vs Director’s Commentary">
          Auto-instrumentation is a dashcam capturing every route, call, and SQL query with one
          flag. Manual instrumentation is the director’s commentary adding business context only
          your code knows.
        </Callout>

        <DeepDive title="Exemplars: Jump Straight from Metric Spikes to Slow Traces">
          <ul className="list-disc pl-5 space-y-2">
            <li>
              <strong>Bridge the signal gap:</strong> Metrics tell you <em>when</em> p99 latency
              spiked, while traces reveal <em>why</em>.
            </li>
            <li>
              <strong>Attach trace pointers:</strong> Histogram buckets store a lightweight{' '}
              <code className="font-mono">trace_id</code> and{' '}
              <code className="font-mono">span_id</code> sample automatically.
            </li>
            <li>
              <strong>One-click triage:</strong> Hovering over a latency spike lets you jump
              straight into the exact slow waterfall.
            </li>
          </ul>
        </DeepDive>

        <QuickCheck
          question="Zero-Code Auto-Instrumentation is already running on your checkout API. What is the BEST reason to add 5 lines of Manual Instrumentation?"
          options={[
            'Auto-instrumentation cannot capture HTTP status codes or SQL timing.',
            'To attach domain attributes (order.value_usd, customer.tier) and record handled exceptions onto the active span.',
            'Because OpenTelemetry requires manual code to emit W3C traceparent headers.',
            'To write metrics directly to a relational database without OTLP.',
          ]}
          correctIndex={1}
          explanation="Auto-instrumentation already captures routes, status codes, traceparent propagation, and SQL timing. Manual lines add business context and explicitly record caught exceptions."
        />
      </ChapterSection>

      {/* =====================================================================
          CHAPTER 04 (INTERMEDIATE)
      ===================================================================== */}
      <ChapterSection
        id="collector-pipeline"
        number="04"
        title="The OpenTelemetry Collector Pipeline"
        subtitle="Offload retries, PII scrubbing, sampling, and backend routing to OTel’s fast telemetry router."
        difficulty="Intermediate"
        readTime="7 min"
      >
        <KeyPoints
          title="Why Run a Collector"
          points={[
            {
              lead: 'Three pluggable stages.',
              text: 'Receivers ingest telemetry, processors clean and batch it, and exporters ship it downstream.',
            },
            {
              lead: 'Protect app performance.',
              text: 'Apps flush OTLP locally in under a millisecond while the Collector handles retries.',
            },
            {
              lead: 'Two deployment modes.',
              text: 'Run Agents close to apps for enrichment and Gateways centrally for cluster-wide policy.',
            },
            {
              lead: 'Processor order matters.',
              text: 'Always put memory_limiter first to prevent OOMKills and batch last before export.',
            },
          ]}
        />

        <CollectorPipelineLab />

        <ConceptGrid
          cols={2}
          items={[
            {
              title: 'Agent Mode (DaemonSet / Sidecar)',
              badge: 'Close to Apps',
              description:
                'Runs per host to handle localhost flushes, gzip compression, and Kubernetes pod metadata.',
            },
            {
              title: 'Gateway Mode (Central Fleet)',
              badge: 'Cluster Control',
              description:
                'Enforces org-wide PII redaction, API key management, fan-out routing, and tail sampling.',
            },
          ]}
        />

        <Callout type="warning" title="Processor Order Is Execution Order">
          Always place <code className="font-mono">memory_limiter</code> first so traffic spikes
          trigger backpressure before an OOMKill. Put <code className="font-mono">batch</code> after
          PII scrubbing and <code className="font-mono">tail_sampling</code> so you never batch
          dropped spans.
        </Callout>

        <DeepDive title="OTLP gRPC (:4317) vs HTTP/protobuf (:4318)">
          <ul className="list-disc pl-5 space-y-2">
            <li>
              <strong>OTLP/gRPC (4317):</strong> Multiplexed HTTP/2 streams built for high-throughput
              internal service-to-Collector and Agent-to-Gateway hops.
            </li>
            <li>
              <strong>OTLP/HTTP protobuf (4318):</strong> Same compact payload over standard POST
              endpoints (<code className="font-mono">/v1/traces</code>,{' '}
              <code className="font-mono">/v1/metrics</code>,{' '}
              <code className="font-mono">/v1/logs</code>).
            </li>
            <li>
              <strong>Rule of thumb:</strong> Use <code className="font-mono">http/protobuf</code>{' '}
              across internet edges, serverless functions, and standard L7 load balancers.
            </li>
          </ul>
        </DeepDive>
      </ChapterSection>

      {/* =====================================================================
          CHAPTER 05 (ADVANCED)
      ===================================================================== */}
      <ChapterSection
        id="sampling-cost-control"
        number="05"
        title="Sampling Strategies (Head vs Tail) & Cost Control"
        subtitle="Cut trace storage by 90% without ever losing a single outage or slow request."
        difficulty="Advanced"
        readTime="8 min"
      >
        <KeyPoints
          title="Smart Sampling at Scale"
          points={[
            {
              lead: 'Noise dominates volume.',
              text: 'High-traffic services emit billions of spans where 95% are identical fast 200 responses.',
            },
            {
              lead: 'Head sampling gambles.',
              text: 'Deciding at request start saves RAM but randomly drops 95% of production errors.',
            },
            {
              lead: 'Tail sampling keeps signal.',
              text: 'Collectors buffer finished traces to keep 100% of errors, slow requests, plus a baseline.',
            },
            {
              lead: 'Measure before sampling.',
              text: 'Emit SDK metrics or run spanmetrics before tail_sampling so SLO charts stay accurate.',
            },
          ]}
        />

        <SamplingSimulatorLab />

        <ConceptGrid
          cols={3}
          items={[
            {
              title: 'No Sampling (100%)',
              badge: 'Max Cost',
              description:
                'Stores every span; useful in staging but inflates observability bills fast under load.',
            },
            {
              title: 'Head Sampling',
              badge: 'Decide at Start',
              description:
                'Flips a coin at the root span; zero buffering overhead, but misses failures.',
            },
            {
              title: 'Tail Sampling',
              badge: 'Decide at End',
              description:
                'Inspects completed traces to retain every error, slow outlier, and small healthy baseline.',
            },
          ]}
        />

        <Callout type="takeaway" title="Derive Metrics Before Sampling Traces">
          Never compute SLO error rates from 5%-sampled traces alone. Emit metrics directly from
          your SDK or run the Collector’s <code className="font-mono">spanmetrics</code> connector
          before <code className="font-mono">tail_sampling</code>.
        </Callout>

        <DeepDive title="Two Production Traps: Multi-Node Tail Sampling & Cardinality">
          <ul className="list-disc pl-5 space-y-2">
            <li>
              <strong>Consistent trace routing:</strong> Every span sharing a{' '}
              <code className="font-mono">trace_id</code> must arrive at the same tail-sampling
              Collector replica.
            </li>
            <li>
              <strong>Add a routing tier:</strong> Place the{' '}
              <code className="font-mono">loadbalancing</code> exporter with{' '}
              <code className="font-mono">routing_key: traceID</code> ahead of multi-pod Gateways.
            </li>
            <li>
              <strong>High-cardinality split:</strong> Keep <code className="font-mono">user_id</code>{' '}
              and <code className="font-mono">order_id</code> on Traces and Logs; use route
              templates like <code className="font-mono">/orders/:id</code> on Metrics.
            </li>
          </ul>
        </DeepDive>

        <QuickCheck
          question="You scale your tail-sampling Collector Gateway to 4 replicas and traces suddenly show missing child spans. What went wrong?"
          options={[
            'tail_sampling only accepts OTLP/HTTP and rejects gRPC.',
            'Round-robin balancing scattered spans from the same trace_id across different replicas so none saw the full trace.',
            'memory_limiter deleted child spans to stay below 1 GB.',
            'W3C traceparent headers cannot cross more than 3 pods.',
          ]}
          correctIndex={1}
          explanation="Tail sampling requires all spans for a trace_id to land on the same Collector replica. Add the loadbalancing exporter with routing_key: traceID ahead of your tail-sampling tier."
        />
      </ChapterSection>

      {/* =====================================================================
          CHAPTER 06 (ADVANCED)
      ===================================================================== */}
      <ChapterSection
        id="production-oneuptime"
        number="06"
        title="Sending OpenTelemetry to OneUptime in Production"
        subtitle="Ship traces, metrics, and logs directly into OneUptime over OTLP with zero proprietary agents."
        difficulty="Advanced"
        readTime="6 min"
      >
        <KeyPoints
          title="Production Rollout Essentials"
          points={[
            {
              lead: 'Native OTLP ingestion.',
              text: 'OneUptime speaks standard OTLP directly using one auth header: x-oneuptime-token.',
            },
            {
              lead: 'Standardize resource tags.',
              text: 'Set service.name, service.version, and deployment.environment.name so every signal correlates cleanly.',
            },
            {
              lead: 'Scrub before export.',
              text: 'Run a Collector to redact PII, compress payloads, and load tokens from Secrets.',
            },
          ]}
        />

        <ConceptGrid
          cols={2}
          items={[
            {
              title: '1. Resource Attributes',
              badge: 'Identity',
              description:
                'Tag service.name, service.version, and environment to group signals by service and release.',
            },
            {
              title: '2. Local Collector Tier',
              badge: 'Resilience',
              description:
                'Export locally on :4317 or :4318 while Collectors handle gzip, retries, and limits.',
            },
            {
              title: '3. PII & Secret Hygiene',
              badge: 'Security',
              description:
                'Redact emails and auth headers in processors; inject ingest tokens from cluster Secrets.',
            },
            {
              title: '4. Wire to SLOs & On-Call',
              badge: 'Action',
              description:
                'Turn OTel error spikes into automated incidents, timelines, and live status page updates.',
            },
          ]}
        />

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
              language: 'bash',
            },
            {
              label: 'App Env Vars',
              code: APP_ENV_VARS,
              language: 'bash',
            },
          ]}
        />

        <DeepDive title="Production Hardening Checklist (Pipelines, Retries & Probes)">
          <ul className="list-disc pl-5 space-y-2">
            <li>
              <strong>Wire all three pipelines:</strong> Route traces, metrics, and logs through{' '}
              <code className="font-mono">[memory_limiter, resourcedetection, attributes/pii, batch]</code>{' '}
              to <code className="font-mono">otlphttp/oneuptime</code>.
            </li>
            <li>
              <strong>Enable gzip &amp; retries:</strong> Set{' '}
              <code className="font-mono">compression: gzip</code> and{' '}
              <code className="font-mono">retry_on_failure.enabled: true</code> so network blips
              never drop telemetry.
            </li>
            <li>
              <strong>Expose health checks:</strong> Enable the{' '}
              <code className="font-mono">health_check</code> extension on port{' '}
              <code className="font-mono">13133</code> for Kubernetes liveness and readiness probes.
            </li>
          </ul>
        </DeepDive>

        <Callout type="tip" title="Verify Your First Trace in 60 Seconds">
          Copy your <code className="font-mono">x-oneuptime-token</code> from{' '}
          <strong>Project Settings → Telemetry Ingestion Keys</strong> and point OTLP at{' '}
          <code className="font-mono">https://oneuptime.com/otlp</code>. Fire one request to watch
          your trace waterfall, correlated logs, and service map appear immediately.
        </Callout>
      </ChapterSection>
    </SiteLayout>
  );
}
