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
import { AlertFatigueLab } from './AlertFatigueLab';
import { CardinalityLab } from './CardinalityLab';
import { FivePillarWarRoomLab } from './FivePillarWarRoomLab';
import { HeroObservabilityLens } from './HeroObservabilityLens';
import { RedUseSimulatorLab } from './RedUseSimulatorLab';
import { SignalCorrelationMap } from './SignalCorrelationMap';
import { UnknownUnknownsLab } from './UnknownUnknownsLab';

const CHAPTERS: ChapterMeta[] = [
  {
    id: 'monitoring-vs-observability',
    number: '01',
    title: 'Monitoring vs Observability',
    difficulty: 'Beginner',
    readTime: '6 min',
  },
  {
    id: 'five-pillars-connected',
    number: '02',
    title: 'The 5 Pillars Connected',
    difficulty: 'Beginner',
    readTime: '7 min',
  },
  {
    id: 'golden-signals-red-use',
    number: '03',
    title: 'Golden Signals, RED & USE',
    difficulty: 'Intermediate',
    readTime: '7 min',
  },
  {
    id: 'high-cardinality-structured-telemetry',
    number: '04',
    title: 'High Cardinality & Wide Events',
    difficulty: 'Intermediate',
    readTime: '6 min',
  },
  {
    id: 'calm-alerting',
    number: '05',
    title: 'Calm Alerting vs Alert Fatigue',
    difficulty: 'Advanced',
    readTime: '5 min',
  },
  {
    id: 'signal-correlation-unified-platforms',
    number: '06',
    title: 'Signal Correlation & Unified Platforms',
    difficulty: 'Advanced',
    readTime: '5 min',
  },
];

export default function ObservabilitySite({
  onNavigateSite,
}: {
  onNavigateSite?: (slug: SiteSlug) => void;
}) {
  return (
    <SiteLayout
      site={SITES.observability}
      chapters={CHAPTERS}
      heroVisual={<HeroObservabilityLens />}
      onNavigateSite={onNavigateSite}
    >
      {/* =================================================================== */}
      {/* CHAPTER 01: MONITORING VS OBSERVABILITY                             */}
      {/* =================================================================== */}
      <ChapterSection
        id="monitoring-vs-observability"
        number="01"
        title="Monitoring vs Observability: Known-Unknowns vs Unknown-Unknowns"
        subtitle="Why green dashboards hide real outages — and how observability answers brand-new questions live."
        difficulty="Beginner"
        readTime="6 min"
      >
        <KeyPoints
          title="The Shift in Mindset"
          points={[
            {
              lead: 'Monitoring checks guesses.',
              text: 'Fixed thresholds and global averages catch known-unknowns you already expected to fail.',
            },
            {
              lead: 'Averages hide cohorts.',
              text: 'A 1.8% global error rate can mask 100% failure for one region or device.',
            },
            {
              lead: 'Observability slices live.',
              text: 'Rich telemetry lets you ask brand-new questions without shipping extra debug code.',
            },
            {
              lead: 'Both work together.',
              text: 'Keep fast uptime monitors for symptoms and use observability to pinpoint root cause.',
            },
          ]}
        />

        <UnknownUnknownsLab />

        <ConceptGrid
          cols={2}
          items={[
            {
              title: 'Traditional Monitoring',
              badge: 'Known-Unknowns',
              description:
                'Checks pre-built thresholds and averages to answer whether the system looks up.',
            },
            {
              title: 'Modern Observability',
              badge: 'Unknown-Unknowns',
              description:
                'Slices high-context telemetry interactively to explain weird failures without redeploying code.',
            },
          ]}
        />

        <Callout type="analogy" title="Car Dashboard Lights vs OBD-II Explorer">
          Monitoring is dashboard warning lights pre-wired for predicted failures like low fuel or
          overheating. Observability is an <strong>OBD-II explorer</strong> streaming every sensor
          so you can debug multi-factor faults without tearing open the engine.
        </Callout>

        <QuickCheck
          question="Your global API error rate is 1.8% (below your 5% threshold), yet European iOS shoppers fail every time. Why did traditional monitoring miss it?"
          options={[
            'Traditional monitoring cannot collect HTTP status codes.',
            'Pre-aggregated global averages hide localized 100% failures affecting small user cohorts.',
            'iOS devices bypass API gateways during checkout.',
            'A 1.8% error rate is always a DNS misconfiguration.',
          ]}
          correctIndex={1}
          explanation="Global averages dilute small cohorts. When eu-west + iOS + SPRING25 is only 1.8% of total traffic, 100% of those users fail while global dashboards stay green."
        />
      </ChapterSection>

      {/* =================================================================== */}
      {/* CHAPTER 02: THE 5 PILLARS CONNECTED                                 */}
      {/* =================================================================== */}
      <ChapterSection
        id="five-pillars-connected"
        number="02"
        title="The 5 Pillars Connected: Logs, Metrics, Traces, Profiling & RUM"
        subtitle="Connect all five telemetry signals so every alert leads to the exact buggy line."
        difficulty="Beginner"
        readTime="7 min"
      >
        <KeyPoints
          title="Beyond the 3 Pillars"
          points={[
            {
              lead: 'Classic three pillars.',
              text: 'Metrics detect anomalies, traces pinpoint slow hops, and structured logs capture exact context.',
            },
            {
              lead: 'Profiling opens spans.',
              text: 'Continuous CPU and memory flamegraphs reveal which exact function line burned execution time.',
            },
            {
              lead: 'RUM sees users.',
              text: 'Real User Monitoring exposes browser freezes and JS errors invisible to backend HTTP 200s.',
            },
            {
              lead: 'Shared glue matters.',
              text: 'Linking all five signals with trace_id turns disconnected tools into one coherent lens.',
            },
          ]}
        />

        <FivePillarWarRoomLab />

        <ConceptGrid
          cols={3}
          items={[
            {
              title: '1. Metrics',
              badge: 'What & How Much',
              description:
                'Compact numeric series over time built for fast alerts and long-term trend charts.',
            },
            {
              title: '2. Distributed Traces',
              badge: 'Where Time Went',
              description:
                'End-to-end span waterfalls tracking one request across gateways, services, queues, and databases.',
            },
            {
              title: '3. Structured Logs',
              badge: 'Exact Event Context',
              description:
                'Timestamped JSON records holding detailed error fields linked directly by trace_id.',
            },
            {
              title: '4. Continuous Profiling',
              badge: 'Exact Function Line',
              description:
                'Always-on eBPF CPU and heap flamegraphs highlighting hot functions and GC pauses.',
            },
            {
              title: '5. RUM & Exceptions',
              badge: 'Real User Impact',
              description:
                'Browser Core Web Vitals, rage clicks, session timelines, and grouped exception stack traces.',
            },
            {
              title: 'Shared Glue',
              badge: 'trace_id',
              description:
                'Consistent trace_id, span_id, and service.version keys connect every signal in one click.',
            },
          ]}
        />

        <Callout type="analogy" title="A Hospital Diagnostic Team">
          Metrics are bedside vitals, traces are the dye scan, and logs are chart notes. Continuous
          profiling is the microscope on rogue cells, and RUM asks how the patient actually feels.
        </Callout>

        <DeepDive title="How Continuous Profiling Runs Under 1% Overhead (eBPF)">
          <ul className="list-disc pl-5 space-y-2">
            <li>
              <strong>Kernel-level sampling:</strong> Linux eBPF samples active call stacks at
              19–99 Hz instead of intercepting every function call.
            </li>
            <li>
              <strong>Zero code changes:</strong> Counters aggregate in kernel memory across your
              entire fleet without heavy debuggers or restarts.
            </li>
            <li>
              <strong>Accurate flamegraphs:</strong> Hot loops appear in far more snapshots,
              exposing bottlenecks at under 1% CPU overhead.
            </li>
          </ul>
        </DeepDive>
      </ChapterSection>

      {/* =================================================================== */}
      {/* CHAPTER 03: GOLDEN SIGNALS, RED & USE METHODS                       */}
      {/* =================================================================== */}
      <ChapterSection
        id="golden-signals-red-use"
        number="03"
        title="Golden Signals, RED & USE Methods"
        subtitle="Replace cluttered 80-chart dashboards with three frameworks covering every service and server."
        difficulty="Intermediate"
        readTime="7 min"
      >
        <KeyPoints
          title="Three Signal Frameworks"
          points={[
            {
              lead: 'Four Golden Signals.',
              text: 'Track Latency, Traffic, Errors, and Saturation to capture overall service health clearly.',
            },
            {
              lead: 'RED for services.',
              text: 'Measure Rate, Errors, and Duration from the outside in to reflect caller happiness.',
            },
            {
              lead: 'USE for infrastructure.',
              text: 'Measure Utilization, Saturation, and Errors inside CPUs, disks, and database connection pools.',
            },
            {
              lead: 'Pair both views.',
              text: 'High RED latency with idle USE CPU immediately points to locks or upstream waits.',
            },
          ]}
        />

        <RedUseSimulatorLab />

        <ConceptGrid
          cols={3}
          items={[
            {
              title: 'Four Golden Signals',
              badge: 'Google SRE',
              description:
                'Monitors Latency, Traffic, Errors, and Saturation across user-facing systems and queues.',
            },
            {
              title: 'RED Method',
              badge: 'For Services',
              description:
                'Tracks Request Rate, Errors, and Duration percentiles for APIs and microservices.',
            },
            {
              title: 'USE Method',
              badge: 'For Infrastructure',
              description:
                'Tracks Utilization, Saturation queues, and Errors on CPU, RAM, disk, and pools.',
            },
          ]}
        />

        <Callout type="tip" title="Outside-In (RED) + Inside-Out (USE)">
          <strong>RED</strong> measures caller happiness while <strong>USE</strong> measures
          infrastructure stress. Pairing them exposes tricky bottlenecks like database locks where
          latency explodes while CPU sits idle.
        </Callout>

        <DeepDive title="Why Averages Lie & How Exemplars Bridge to Traces">
          <ul className="list-disc pl-5 space-y-2">
            <li>
              <strong>Averages hide tail pain:</strong> One 10-second freeze amid 99 fast 20ms calls
              averages to a misleading 120ms.
            </li>
            <li>
              <strong>Track percentiles:</strong> Always graph and alert on{' '}
              <code className="font-mono text-xs">p50</code>,{' '}
              <code className="font-mono text-xs">p95</code>, and{' '}
              <code className="font-mono text-xs">p99</code> tail latency.
            </li>
            <li>
              <strong>Click into Exemplars:</strong> Histogram buckets carry a real{' '}
              <code className="font-mono text-xs">trace_id</code> pointer so spikes jump straight to
              slow traces.
            </li>
          </ul>
        </DeepDive>

        <QuickCheck
          question="Your RED dashboard shows p95 latency jumped to 3,400ms with rising timeouts, yet USE shows API CPU dropped from 35% to 14%. What is the likely culprit?"
          options={[
            'API servers need twice as many CPU cores immediately.',
            'Workers are blocked waiting on I/O, a database lock, or an exhausted connection pool.',
            'A downstream API is returning instant 503 fast failures.',
            'Your Prometheus server ran out of disk space.',
          ]}
          correctIndex={1}
          explanation="High latency paired with low CPU is the classic signature of waiting. Threads are blocked on locks, pools, or slow upstream I/O — adding app CPU will not unlock the database."
        />
      </ChapterSection>

      {/* =================================================================== */}
      {/* CHAPTER 04: HIGH CARDINALITY & STRUCTURED TELEMETRY                 */}
      {/* =================================================================== */}
      <ChapterSection
        id="high-cardinality-structured-telemetry"
        number="04"
        title="High Cardinality & Structured Telemetry (Wide Events)"
        subtitle="Keep unbounded IDs in traces and wide-event logs — never inside time-series metric labels."
        difficulty="Intermediate"
        readTime="6 min"
      >
        <KeyPoints
          title="The Golden Cardinality Split"
          points={[
            {
              lead: 'Labels multiply fast.',
              text: 'Every unique combination of metric labels creates a brand-new active series in RAM.',
            },
            {
              lead: 'Bound metric dimensions.',
              text: 'Keep low-cardinality tags like route templates, status class, and region on Prometheus metrics.',
            },
            {
              lead: 'Keep rich context.',
              text: 'Put customer_id, order_id, and promo_code on traces and wide-event structured logs instead.',
            },
            {
              lead: 'Emit one wide event.',
              text: 'One rich JSON canonical log per request beats 25 fragmented, interleaved log lines.',
            },
          ]}
        />

        <CardinalityLab />

        <Callout
          type="warning"
          title="Low Cardinality in Metrics, High Cardinality in Traces & Logs"
        >
          Never strip away <code className="font-mono text-xs">customer_id</code> or{' '}
          <code className="font-mono text-xs">promo_code</code> — you need them to solve
          unknown-unknowns. Store bounded labels in metrics and unlimited attributes in columnar
          trace and wide-event log engines.
        </Callout>

        <CodeBlock
          tabs={[
            {
              label: 'Wide Event / Canonical Log (Best)',
              language: 'json',
              code: `{
  "event": "http.request.completed",
  "trace_id": "7f9c2a1b8e4d03c6a42b",
  "http.route": "/api/v2/checkout",
  "http.status_code": 500,
  "duration_ms": 1842,
  "customer_id": "cust_88421",
  "error.type": "DecimalParseError"
}`,
            },
            {
              label: 'Safe OTel Metric + Exemplar (Best)',
              language: 'typescript',
              code: `// Low-cardinality labels only; customer_id stays on the active Span
httpDurationHistogram.record(durationMs, {
  'http.route': '/api/v2/checkout', // Template route, never raw IDs
  'http.status_class': '5xx',       // Bounded 2xx/4xx/5xx values
  'cloud.region': 'eu-west',
});
// OTel attaches the active trace_id automatically as an Exemplar`,
            },
            {
              label: 'Unstructured Logs (Avoid)',
              language: 'text',
              code: `# Scattered across lines with zero trace_id or queryable fields
[INFO] Starting checkout...
[INFO] Loaded user 88421
[INFO] Applying promo SPRING25
[ERROR] Discount parse failed for user 88421`,
            },
          ]}
        />

        <DeepDive title="Why Wide Events (Canonical Log Lines) Beat Noisy Logs">
          <ul className="list-disc pl-5 space-y-2">
            <li>
              <strong>Accumulate per request:</strong> Collect latency, DB counts, feature flags,
              tenant, and errors on one request-scoped object.
            </li>
            <li>
              <strong>Flush once at completion:</strong> Emit one rich JSON event carrying{' '}
              <code className="font-mono text-xs">trace_id</code> instead of 25 interleaved lines.
            </li>
            <li>
              <strong>Fast arbitrary queries:</strong> Columnar stores like ClickHouse slice wide
              events across any dimension combination in milliseconds.
            </li>
          </ul>
        </DeepDive>
      </ChapterSection>

      {/* =================================================================== */}
      {/* CHAPTER 05: CALM ALERTING VS ALERT FATIGUE                          */}
      {/* =================================================================== */}
      <ChapterSection
        id="calm-alerting"
        number="05"
        title="Calm Alerting: Eliminating 3 AM Alert Fatigue"
        subtitle="Page humans only for user-facing SLO burn — never transient CPU spikes or self-healing blips."
        difficulty="Advanced"
        readTime="5 min"
      >
        <KeyPoints
          title="Symptom vs Cause Alerting"
          points={[
            {
              lead: 'Stop paging on causes.',
              text: 'Alerts on raw CPU or single pod restarts fire even when zero users suffer.',
            },
            {
              lead: 'Page on user symptoms.',
              text: 'Wake engineers only when error rates or latency threaten your Service Level Objective.',
            },
            {
              lead: 'Attach cause context.',
              text: 'Keep USE dashboards and correlated trace links inside the incident for fast diagnosis.',
            },
          ]}
        />

        <AlertFatigueLab />

        <Callout type="warning" title="Alert Fatigue Causes Real Outages">
          Every 3 AM false alarm trains engineers to tune out their pager. When a real P1 hits,
          cascading duplicate alerts turn an 8-minute fix into a chaotic 47-minute war room.
        </Callout>

        <CodeBlock
          tabs={[
            {
              label: 'SLO Symptom Alert (Calm)',
              language: 'yaml',
              code: `# Page when 5xx burn exceeds 14.4x on both 5m and 1h windows
alert: CheckoutSLOFastBurn
expr: |
  (sum(rate(http_requests_total{status=~"5.."}[5m])) / sum(rate(http_requests_total[5m]))) > 0.0144
  and
  (sum(rate(http_requests_total{status=~"5.."}[1h])) / sum(rate(http_requests_total[1h]))) > 0.0144
labels: { severity: P1-Page }
annotations:
  runbook: "https://oneuptime.com/runbooks/checkout-slo"`,
            },
            {
              label: 'Brittle Cause Alert (Avoid)',
              language: 'yaml',
              code: `# Anti-pattern: wakes on-call for backups when 0% of users fail
alert: HighCpuUsage
expr: avg(rate(container_cpu_usage_seconds_total[2m])) > 0.70
labels:
  severity: P1-Page # Keep on a dashboard, never page!`,
            },
          ]}
        />

        <QuickCheck
          question="Your nightly backup at 01:15 AM pushes DB CPU to 84% for four minutes while checkout stays at 70ms with 0% errors. What should happen?"
          options={[
            'Page primary and secondary on-call engineers immediately.',
            'Record the CPU spike on your USE dashboard for capacity planning, with zero pages.',
            'Restart the database automatically above 80% CPU.',
            'Delete CPU metrics so nobody sees the spike.',
          ]}
          correctIndex={1}
          explanation="Keep collecting CPU metrics for capacity planning and debugging, but reserve human pages strictly for user-facing symptoms or imminent resource exhaustion."
        />
      </ChapterSection>

      {/* =================================================================== */}
      {/* CHAPTER 06: SIGNAL CORRELATION & UNIFIED PLATFORMS                  */}
      {/* =================================================================== */}
      <ChapterSection
        id="signal-correlation-unified-platforms"
        number="06"
        title="Signal Correlation, Unified Platforms & Production Rollout"
        subtitle="End the swivel-chair tax by unifying OpenTelemetry signals inside one correlated platform."
        difficulty="Advanced"
        readTime="5 min"
      >
        <KeyPoints
          title="One Investigation Trail"
          points={[
            {
              lead: 'Kill tool sprawl.',
              text: 'Copy-pasting timestamps across six disconnected vendors wastes critical minutes during every outage.',
            },
            {
              lead: 'Standardize join keys.',
              text: 'Shared trace_id, service.name, and service.version tags link every alert straight to root cause.',
            },
            {
              lead: 'Roll out iteratively.',
              text: 'Start with Golden Signals, add auto-tracing, adopt wide events, then enable eBPF profiling.',
            },
          ]}
        />

        <SignalCorrelationMap />

        <CodeBlock
          filename="otel-correlation-env.sh"
          language="bash"
          code={`# Standardize OTel join keys across every service, container, and agent
export OTEL_SERVICE_NAME="checkout-api"
export OTEL_RESOURCE_ATTRIBUTES="service.version=v4.14.2,deployment.environment=production"
export OTEL_EXPORTER_OTLP_ENDPOINT="https://oneuptime.com/otlp"
export OTEL_EXPORTER_OTLP_HEADERS="x-oneuptime-token=$ONEUPTIME_INGEST_TOKEN"`}
        />

        <ConceptGrid
          cols={2}
          items={[
            {
              title: 'Stage 1: Golden Signals',
              badge: 'Week 1',
              description:
                'Add RED metrics, uptime probes, and SLO burn alerts on top user journeys.',
            },
            {
              title: 'Stage 2: Auto-Tracing',
              badge: 'Week 2',
              description:
                'Enable OpenTelemetry auto-instrumentation so traceparent flows from browsers through SQL queries.',
            },
            {
              title: 'Stage 3: Wide Events',
              badge: 'Week 3–4',
              description:
                'Replace noisy logs with one rich JSON event per request carrying trace_id.',
            },
            {
              title: 'Stage 4: Profiles & Ops',
              badge: 'Month 2+',
              description:
                'Turn on eBPF continuous profiling and wire SLO alerts to incidents and status pages.',
            },
          ]}
        />

        <Callout type="takeaway" title="You've Unpacked Modern Observability!">
          Pair high-cardinality exploration with all five correlated signals, RED + USE dashboards,
          and calm SLO burn alerts. You now have the complete playbook to debug any outage in
          minutes.
        </Callout>
      </ChapterSection>
    </SiteLayout>
  );
}
