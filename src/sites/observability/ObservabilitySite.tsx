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
        subtitle="Why a completely green monitoring dashboard can still hide a catastrophic outage — and how observability lets you ask brand-new questions on the fly."
        difficulty="Beginner"
        readTime="6 min"
      >
        <p>
          For decades, operations teams relied on <strong>traditional monitoring</strong>: you
          guess ahead of time what might break (&ldquo;What if disk space hits 90%?&rdquo; or
          &ldquo;What if global error rate exceeds 5%?&rdquo;), build a dashboard panel for each
          guess, and wire up an alert. That works wonderfully for{' '}
          <strong>known-unknowns</strong> — failure modes you already expected.
        </p>

        <p>
          Modern distributed systems, however, rarely fail in neat, predictable ways. They fail
          through weird, multi-factor <strong>unknown-unknowns</strong>: a specific iOS version
          interacting with a European currency format and a brand-new promo code, affecting only
          1.8% of traffic globally — yet <strong>100%</strong> of those specific customers.
        </p>

        <Callout type="analogy" title="Everyday Analogy: Car Dashboard vs OBD-II Diagnostic Explorer">
          <strong>Monitoring</strong> is your car&apos;s dashboard warning lights. Engineers
          pre-wired lights for a short list of predicted failures (low fuel, high engine
          temperature, low oil). If a light turns on, you know <em>something</em> is wrong — but if
          your car only shudders when turning left uphill in rain above 45 mph, every single
          dashboard light stays green.
          <br />
          <br />
          <strong>Observability</strong> is plugging in a live <strong>OBD-II diagnostic
          explorer</strong> recording every sensor (fuel injection timing, wheel slip, throttle
          angle, transmission gear) so you can slice the raw data and ask brand-new questions you
          never anticipated when the car left the factory — without tearing open the engine!
        </Callout>

        <ConceptGrid
          cols={2}
          items={[
            {
              title: 'Traditional Monitoring',
              badge: 'Known-Unknowns',
              description:
                'Answers "Is the system up?" using pre-aggregated averages and fixed thresholds. Fast and cheap, but blind to subtle cohorts buried inside global averages.',
            },
            {
              title: 'Modern Observability',
              badge: 'Unknown-Unknowns',
              description:
                'Answers "Why is this weird thing happening right now?" by letting you iteratively slice, filter, and correlate rich high-context telemetry without shipping new debug code.',
            },
          ]}
        />

        <p>
          Try it yourself in the live production checkout scenario below. First observe why a
          traditional monitoring dashboard stays completely green, then switch to{' '}
          <strong>Observability Slice &amp; Dice</strong> to track down the 100% failing cohort.
        </p>

        <UnknownUnknownsLab />

        <Callout type="takeaway" title="You Don't Replace Monitoring — You Level Up Beyond It">
          Observability is not an anti-monitoring movement. You still want fast uptime checks and
          high-level health dashboards — observability is the superpower that lets you explain{' '}
          <em>any</em> bizarre internal state strictly from the telemetry your system emits,
          without SSHing into production servers or redeploying extra{' '}
          <code className="font-mono text-xs">console.log()</code> statements.
        </Callout>

        <QuickCheck
          question="Your global API error rate is 1.8% (well below your 5% static alert threshold), yet European iOS shoppers report checkout fails every single time. Why did traditional monitoring miss this?"
          options={[
            'Because traditional monitoring cannot collect HTTP status codes.',
            'Because pre-aggregated global averages hide localized 100% failures affecting small user cohorts.',
            'Because iOS devices do not send HTTP requests through API gateways.',
            'Because 1.8% error rates are always caused by DNS misconfiguration.',
          ]}
          correctIndex={1}
          explanation="Global averages dilute small cohorts! When a 3-way combination (eu-west + iOS + SPRING25) represents only 1.8% of total traffic, 100% of those users fail while global dashboards remain peacefully green."
        />
      </ChapterSection>

      {/* =================================================================== */}
      {/* CHAPTER 02: THE 5 PILLARS CONNECTED                                 */}
      {/* =================================================================== */}
      <ChapterSection
        id="five-pillars-connected"
        number="02"
        title="The 5 Pillars Connected: Logs, Metrics, Traces, Profiling & RUM"
        subtitle="Why modern observability outgrew the classic '3 pillars' — and how connecting all 5 signals takes you from alert to exact buggy line of code in seconds."
        difficulty="Beginner"
        readTime="7 min"
      >
        <p>
          For years, conference talks repeated the mantra of &ldquo;the three pillars of
          observability: Logs, Metrics, and Traces.&rdquo; Those three are essential, yet in real
          production incidents they leave two massive blind spots:
        </p>

        <ul className="list-disc pl-6 space-y-2">
          <li>
            <strong>Blind Spot 1 — Inside the Slow Span:</strong> A trace tells you{' '}
            <code className="font-mono text-xs">report-worker.exportCSV()</code> took 2.1 seconds,
            but <em>which exact function and line of code</em> burned that CPU? That&apos;s what{' '}
            <strong>Continuous Profiling (CPU &amp; Memory Flamegraphs)</strong> reveals.
          </li>
          <li>
            <strong>Blind Spot 2 — Outside Your Servers:</strong> Your backend can return HTTP 200
            in 40ms while a broken JavaScript bundle freezes a customer&apos;s iPhone browser for 4
            seconds. <strong>Real User Monitoring (RUM) &amp; Exception Tracking</strong> show what
            actual humans experience on real devices.
          </li>
        </ul>

        <Callout type="analogy" title="Analogy: A Hospital Diagnostic Team">
          Think of a patient arriving at the ER: <strong>Metrics</strong> are the bedside heart-rate
          and blood-pressure monitors (<em>something is wrong</em>). <strong>Traces</strong> are a
          full-body dye scan showing exactly which artery is blocked (<em>where the slowdown is</em>
          ). <strong>Logs</strong> are the timestamped medical chart notes (<em>what happened</em>).{' '}
          <strong>Continuous Profiling</strong> is the microscope zooming down to the exact rogue
          cell (<em>which function line burned CPU</em>). And <strong>RUM</strong> is actually
          asking the patient how they feel!
        </Callout>

        <ConceptGrid
          cols={3}
          items={[
            {
              title: '1. Metrics',
              badge: 'What & How Much',
              description:
                'Compact numerical measurements over time (req/s, p99 latency, CPU %). Cheap to store for months and ideal for alerting.',
            },
            {
              title: '2. Distributed Traces',
              badge: 'Where Time Went',
              description:
                'End-to-end waterfall of spans following a single request across gateways, microservices, queues, and databases.',
            },
            {
              title: '3. Structured Logs',
              badge: 'Exact Event Context',
              description:
                'Timestamped JSON records carrying rich fields (user_id, query params, error message) linked by trace_id.',
            },
            {
              title: '4. Continuous Profiling',
              badge: 'Exact Function Line',
              description:
                'Always-on CPU & heap flamegraphs sampled via eBPF so you can zoom directly into hot functions and GC pauses.',
            },
            {
              title: '5. RUM & Exceptions',
              badge: 'Real User Impact',
              description:
                'Frontend Core Web Vitals (LCP, INP, CLS), rage clicks, session timelines, and grouped exception stack traces.',
            },
            {
              title: 'Shared Glue',
              badge: 'trace_id',
              description:
                'Pillars stored in silos are useless. Sharing trace_id, span_id, and service.version turns 5 tools into 1 cohesive lens.',
            },
          ]}
        />

        <p>
          Step into the live <strong>5-Pillar War Room</strong> below. A production endpoint{' '}
          <code className="font-mono text-xs">GET /api/reports/export</code> just spiked to 2.48
          seconds and returned HTTP 500. Click the hot span, inspect correlated JSON logs, zoom
          into the interactive <strong>CPU Flamegraph</strong>, and check the real customer&apos;s
          browser experience!
        </p>

        <FivePillarWarRoomLab />

        <DeepDive title="How Continuous Profiling Works with <1% Overhead (eBPF)">
          <p>
            Older profilers forced you to attach heavy debuggers in staging or slow your app down by
            30–50%. Modern continuous profilers use <strong>eBPF</strong> (Extended Berkeley Packet
            Filter) right inside the Linux kernel.
          </p>
          <p>
            Instead of intercepting every function call, eBPF wakes up at a gentle sampling frequency
            (typically <strong>19Hz to 99Hz</strong> — 99 snapshots per second), grabs the active
            call stack in microseconds, and increments a compact counter in kernel memory. Because
            hot loops appear in far more snapshots than fast functions, stacking those samples builds
            an accurate <strong>Flamegraph</strong> across your entire production fleet at under{' '}
            <strong>1% CPU overhead</strong> — with zero code changes or restarts!
          </p>
        </DeepDive>
      </ChapterSection>

      {/* =================================================================== */}
      {/* CHAPTER 03: GOLDEN SIGNALS, RED & USE METHODS                       */}
      {/* =================================================================== */}
      <ChapterSection
        id="golden-signals-red-use"
        number="03"
        title="Golden Signals, RED & USE Methods"
        subtitle="Stop building cluttered 80-chart dashboards nobody reads. Three battle-tested frameworks tell you 95% of what matters for every service and server."
        difficulty="Intermediate"
        readTime="7 min"
      >
        <p>
          When engineers build their first dashboard, they often dump every metric they can find
          onto one huge wall of graphs. During a real 2 AM incident, 80 squiggly lines create panic,
          not clarity. Senior reliability engineers rely on three clean mental models instead:
        </p>

        <ConceptGrid
          cols={3}
          items={[
            {
              title: 'Four Golden Signals',
              badge: 'Google SRE',
              description:
                'Latency (how slow, especially p95/p99), Traffic (demand), Errors (explicit & implicit failures), and Saturation (how "full" queues/resources are).',
            },
            {
              title: 'RED Method',
              badge: 'For Services',
              description:
                'Coined by Tom Wilkie for request-driven APIs & microservices: Rate (req/s), Errors (failed req/s), and Duration (latency distribution).',
            },
            {
              title: 'USE Method',
              badge: 'For Infrastructure',
              description:
                'Coined by Brendan Gregg for hardware & queues (CPU, RAM, Disk, DB Pools): Utilization (% busy), Saturation (queued work), and Errors.',
            },
          ]}
        />

        <Callout type="tip" title="The Mental Model: Outside-In (RED) + Inside-Out (USE)">
          <strong>RED</strong> measures how happy your <em>callers</em> are (looking from the
          outside in). <strong>USE</strong> measures how stressed your <em>infrastructure</em> is
          (looking from the inside out). Putting them side by side immediately exposes tricky
          failure modes — like a database lock where latency explodes while CPU sits completely
          idle!
        </Callout>

        <p>
          Inject all five real-world failure scenarios in the live simulator below. Pay close
          attention to the counter-intuitive patterns in <strong>Postgres Row Lock</strong> and{' '}
          <strong>Downstream 503</strong>!
        </p>

        <RedUseSimulatorLab />

        <DeepDive title="Why Averages Lie & How Exemplars Bridge Metrics to Traces">
          <p>
            <strong>Never trust average latency alone.</strong> Suppose 99 requests finish in 20ms
            and 1 unlucky customer waits 10,000ms (10 seconds). The average looks harmless at
            ~120ms, completely masking a 10-second freeze! Always track{' '}
            <strong>percentiles</strong>: <code className="font-mono text-xs">p50</code> (median),{' '}
            <code className="font-mono text-xs">p95</code>, and{' '}
            <code className="font-mono text-xs">p99</code> (tail latency — which hits your biggest,
            most active users every single day).
          </p>
          <p>
            Even better: modern OpenTelemetry and Prometheus histograms support{' '}
            <strong>Exemplars</strong> — tiny metadata pointers storing one real{' '}
            <code className="font-mono text-xs">trace_id</code> inside a latency bucket. When you
            see a sudden <code className="font-mono text-xs">p99</code> spike on a RED dashboard,
            you click the glowing exemplar dot and teleport straight into the exact slow distributed
            trace!
          </p>
        </DeepDive>

        <QuickCheck
          question="During an incident, your RED dashboard shows p95 Latency skyrocketed from 80ms to 3,400ms and timeouts are climbing — yet your USE dashboard shows API Server CPU dropped from 35% to 14%. What is the most likely culprit?"
          options={[
            'The API servers need twice as many CPU cores immediately.',
            'Workers are blocked waiting on I/O, a database row lock, or an exhausted connection pool — not computing on CPU.',
            'A downstream API is returning instant 503 fast failures.',
            'Your Prometheus server ran out of disk space.',
          ]}
          correctIndex={1}
          explanation="High latency paired with LOW CPU is the classic signature of waiting! Threads are asleep waiting on database locks, connection pools, or slow upstream I/O. Adding more app CPU won't unlock the database row — and can even worsen contention."
        />
      </ChapterSection>

      {/* =================================================================== */}
      {/* CHAPTER 04: HIGH CARDINALITY & STRUCTURED TELEMETRY                 */}
      {/* =================================================================== */}
      <ChapterSection
        id="high-cardinality-structured-telemetry"
        number="04"
        title="High Cardinality & Structured Telemetry (Wide Events)"
        subtitle="Why high-cardinality dimensions are a superpower in Traces and Wide-Event Logs — yet an instant OOM killer inside traditional Metrics."
        difficulty="Intermediate"
        readTime="6 min"
      >
        <p>
          <strong>Cardinality</strong> simply means the number of unique values a field can hold.{' '}
          <code className="font-mono text-xs">http_method</code> has tiny cardinality (~5 values:{' '}
          <code className="font-mono text-xs">GET</code>,{' '}
          <code className="font-mono text-xs">POST</code>, etc.).{' '}
          <code className="font-mono text-xs">customer_id</code> or{' '}
          <code className="font-mono text-xs">request_id</code> has{' '}
          <strong>high (or unbounded) cardinality</strong> — tens of thousands to billions of
          unique values.
        </p>

        <p>
          In a Time-Series Database (TSDB) like Prometheus, every unique{' '}
          <em>combination</em> of label values creates a brand-new active time series in memory.
          Labels don&apos;t add — they <strong>multiply</strong> (a Cartesian product!). Accidentally
          attaching <code className="font-mono text-xs">customer_id</code> or{' '}
          <code className="font-mono text-xs">request_id</code> to a metric can turn 60 safe series
          into 240,000,000+ series and OOM-crash your monitoring stack overnight.
        </p>

        <Callout type="warning" title="The Golden Split: Low Cardinality in Metrics, High Cardinality in Traces & Logs">
          Never strip away high-cardinality business context altogether — remember Chapter 01? You{' '}
          <em>need</em> <code className="font-mono text-xs">customer_id</code>,{' '}
          <code className="font-mono text-xs">promo_code</code>, and{' '}
          <code className="font-mono text-xs">order_id</code> to solve unknown-unknowns! Just put
          them in the right storage engine: <strong>bounded low-cardinality labels</strong> in
          Metrics, and <strong>unlimited high-cardinality attributes</strong> in Distributed Traces
          &amp; Wide-Event Structured Logs (backed by columnar engines like ClickHouse).
        </Callout>

        <CardinalityLab />

        <p>
          How should your application emit telemetry so it&apos;s both cheap and effortlessly
          queryable? Compare the three patterns below:
        </p>

        <CodeBlock
          tabs={[
            {
              label: 'Wide Event / Canonical Log (Best)',
              language: 'json',
              code: `{
  "timestamp": "2026-06-14T14:22:10.480Z",
  "event": "http.request.completed",
  "service.name": "checkout-api",
  "service.version": "v4.12.1",
  "trace_id": "7f9c2a1b8e4d03c6a42b",
  "span_id": "sp_04",
  "http.route": "/api/v2/checkout",
  "http.status_code": 500,
  "duration_ms": 1842,
  "region": "eu-west",
  "client_os": "iOS",
  "locale": "de-DE",
  "customer_id": "cust_88421",
  "customer_tier": "enterprise",
  "promo_code": "SPRING25",
  "db_queries": 4,
  "db_duration_ms": 38,
  "error.type": "DecimalParseError",
  "error.message": "Invalid float '25,00' for EUR discount"
}`,
            },
            {
              label: 'Safe OTel Metric + Exemplar (Best)',
              language: 'typescript',
              code: `// LOW-CARDINALITY metric labels only (service, route, status_class, region)
// High-cardinality fields (customer_id, promo_code) live on the active Span!
httpDurationHistogram.record(durationMs, {
  'http.route': '/api/v2/checkout',   // Template route, NEVER raw /users/88421!
  'http.status_class': '5xx',         // Grouped 2xx/4xx/5xx (4 values)
  'cloud.region': 'eu-west',          // Bounded region list
});
// OpenTelemetry automatically attaches the active trace_id as an Exemplar!`,
            },
            {
              label: 'Unstructured Logs (Avoid)',
              language: 'text',
              code: `// Hard to parse, scattered across 20 lines, zero shared trace_id!
[INFO] Starting checkout...
[INFO] Loaded user 88421
[INFO] Applying promo SPRING25
[ERROR] Something went wrong parsing discount for user 88421!`,
            },
          ]}
        />

        <DeepDive title="Wide Events (Canonical Log Lines): 1 Rich Event Beats 25 Noisy Logs">
          <p>
            Instead of sprinkling 25 tiny <code className="font-mono text-xs">logger.info()</code>{' '}
            calls across a single HTTP request (which interleave randomly under concurrency and cost
            a fortune in log ingestion!), accumulate rich context onto a single request-scoped object
            and emit <strong>one Wide Event (Canonical Log Line)</strong> right as the request
            completes.
          </p>
          <p>
            That single JSON record holds everything — latency, DB query count, feature flags,
            customer tier, promo code, error stack, and{' '}
            <code className="font-mono text-xs">trace_id</code> — making arbitrary slice-and-dice
            queries (like Lab 01!) instant and trivial to query in SQL or ClickHouse.
          </p>
        </DeepDive>
      </ChapterSection>

      {/* =================================================================== */}
      {/* CHAPTER 05: CALM ALERTING VS ALERT FATIGUE                          */}
      {/* =================================================================== */}
      <ChapterSection
        id="calm-alerting"
        number="05"
        title="Calm Alerting: Eliminating 3 AM Alert Fatigue"
        subtitle="Why paging on raw CPU thresholds burns out your best engineers and makes real outages take longer to fix — and how symptom-based SLO alerts bring peace back to on-call."
        difficulty="Advanced"
        readTime="5 min"
      >
        <p>
          There are two philosophies for wiring alerts:
        </p>

        <ul className="list-disc pl-6 space-y-2">
          <li>
            <strong>Cause-Based Alerting (Noisy):</strong> Page whenever a low-level component looks
            busy — <code className="font-mono text-xs">CPU &gt; 70%</code>,{' '}
            <code className="font-mono text-xs">Memory &gt; 80%</code>,{' '}
            <code className="font-mono text-xs">Pod Restart &gt; 0</code>. Most of these resolve
            themselves via autoscaling, caching, or retries while customers feel{' '}
            <em>absolutely nothing</em>.
          </li>
          <li>
            <strong>Symptom &amp; SLO-Based Alerting (Calm):</strong> Page a human{' '}
            <strong>only</strong> when real users are experiencing pain (errors, timeouts, slow
            checkouts) fast enough to threaten your Service Level Objective (SLO) — and attach
            correlated cause telemetry right inside that single incident!
          </li>
        </ul>

        <Callout type="warning" title="Alert Fatigue Causes Real Outages">
          Every false-alarm 3 AM page doesn&apos;t just steal sleep — it trains engineers to ignore
          their pager (&ldquo;normalization of deviance&rdquo;). When a real P1 outage finally
          strikes, it gets buried inside 10 cascading duplicate alerts, turning an 8-minute fix into
          a chaotic 47-minute war room.
        </Callout>

        <AlertFatigueLab />

        <CodeBlock
          tabs={[
            {
              label: 'SLO Symptom Alert (Calm & Actionable)',
              language: 'yaml',
              code: `# Page ONLY when checkout error budget burns 14.4x faster than allowed
# (consumes 2% of a 30-day 99.9% SLO budget in just 1 hour!)
alert: CheckoutSLOFastBurn
expr: |
  (
    sum(rate(http_requests_total{service="checkout",status=~"5.."}[5m]))
    / sum(rate(http_requests_total{service="checkout"}[5m]))
  ) > (14.4 * 0.001)
  and
  (
    sum(rate(http_requests_total{service="checkout",status=~"5.."}[1h]))
    / sum(rate(http_requests_total{service="checkout"}[1h]))
  ) > (14.4 * 0.001)
severity: P1-Page
annotations:
  summary: "Checkout SLO burning fast — real users failing!"
  runbook: "https://oneuptime.com/runbooks/checkout-slo"
  traces: "https://oneuptime.com/traces?service=checkout&status=ERROR"`,
            },
            {
              label: 'Brittle Cause Alert (Noisy — Avoid Paging!)',
              language: 'yaml',
              code: `# ANTI-PATTERN: Wakes up engineers at 3 AM for nightly backup crons
# and autoscaler warmups even when 0.0% of customers are impacted!
alert: HighCpuUsage
expr: avg(rate(container_cpu_usage_seconds_total[2m])) > 0.70
severity: P1-Page # <-- Should be a dashboard chart or low-priority ticket, NOT a page!`,
            },
          ]}
        />

        <QuickCheck
          question="Your nightly database backup runs at 01:15 AM and pushes DB CPU to 84% for four minutes. Customer checkout latency stays at 70ms with 0% errors. What should happen?"
          options={[
            'Page the primary and secondary on-call engineers immediately.',
            'Log the CPU spike on your USE dashboard for capacity planning, with ZERO pages sent.',
            'Restart the database automatically every time CPU crosses 80%.',
            'Delete your CPU metrics completely so nobody sees the spike.',
          ]}
          correctIndex={1}
          explanation="Keep collecting CPU metrics (USE is vital for debugging and capacity planning!), but reserve waking up humans strictly for user-facing symptoms or imminent exhaustion — never transient healthy background work."
        />
      </ChapterSection>

      {/* =================================================================== */}
      {/* CHAPTER 06: SIGNAL CORRELATION & UNIFIED PLATFORMS                  */}
      {/* =================================================================== */}
      <ChapterSection
        id="signal-correlation-unified-platforms"
        number="06"
        title="Signal Correlation, Unified Platforms & Production Rollout"
        subtitle="Eliminating the 'Swivel-Chair Tax' of 6 fragmented monitoring vendors by stitching every signal together with OpenTelemetry in one unified platform."
        difficulty="Advanced"
        readTime="5 min"
      >
        <p>
          Many engineering teams accidentally end up with <strong>tool sprawl</strong>: one vendor
          for uptime checks, a second for metrics, a third for logs, a fourth for traces, a fifth
          for error tracking, a sixth for on-call paging, and a seventh for public status pages.
          Even if each individual tool looks shiny, your team pays a brutal{' '}
          <strong>Swivel-Chair Tax</strong> during every outage — manually copying timestamps,
          service names, and trace IDs across 6 disconnected browser tabs while customers wait.
        </p>

        <p>
          When you standardize telemetry on <strong>OpenTelemetry</strong> and stream all signals
          into a single open-source unified platform (like{' '}
          <strong>OneUptime</strong>), shared semantic attributes (
          <code className="font-mono text-xs">trace_id</code>,{' '}
          <code className="font-mono text-xs">span_id</code>,{' '}
          <code className="font-mono text-xs">service.name</code>,{' '}
          <code className="font-mono text-xs">service.version</code>,{' '}
          <code className="font-mono text-xs">k8s.pod.name</code>) turn every alert into a
          one-click investigation trail.
        </p>

        <SignalCorrelationMap />

        <CodeBlock
          filename="otel-correlation-env.sh"
          language="bash"
          code={`# Standardize Resource Attributes across every service, container & agent
# so Logs, Metrics, Traces, Profiles, and Incidents correlate automatically:
export OTEL_SERVICE_NAME="checkout-api"
export OTEL_RESOURCE_ATTRIBUTES="service.version=v4.14.2,deployment.environment=production,cloud.region=eu-west"
export OTEL_EXPORTER_OTLP_ENDPOINT="https://oneuptime.com/otlp"
export OTEL_EXPORTER_OTLP_HEADERS="x-oneuptime-token=$ONEUPTIME_INGEST_TOKEN"

# Result: Every metric exemplar, trace span, wide-event log, exception,
# and eBPF profile shares identical join keys out of the box!`}
        />

        <ConceptGrid
          cols={2}
          items={[
            {
              title: 'Stage 1: User-Facing Golden Signals',
              badge: 'Week 1',
              description:
                'Instrument RED metrics + synthetic uptime probes on your top 3 revenue-critical user journeys. Set realistic SLOs and silence noisy CPU pages.',
            },
            {
              title: 'Stage 2: Auto-Instrumented Tracing',
              badge: 'Week 2',
              description:
                'Drop in OpenTelemetry auto-instrumentation so W3C traceparent headers flow automatically from browser RUM through gateways, services, and SQL queries.',
            },
            {
              title: 'Stage 3: Structured Wide Events',
              badge: 'Week 3–4',
              description:
                'Replace noisy unstructured log lines with one rich JSON canonical event per request carrying trace_id, tenant, feature flags, and high-cardinality business fields.',
            },
            {
              title: 'Stage 4: Profiles & Unified Incident Ops',
              badge: 'Month 2+',
              description:
                'Enable eBPF continuous profiling (<1% overhead) and tie SLO burn alerts straight to correlated incidents, on-call escalations, and live customer status pages.',
            },
          ]}
        />

        <Callout type="takeaway" title="You've Unpacked Modern Observability!">
          You now hold the complete production playbook: move beyond static monitoring into
          high-cardinality exploration, connect all 5 telemetry signals via shared{' '}
          <code className="font-mono text-xs">trace_id</code> keys, pair RED + USE to diagnose any
          bottleneck in seconds, protect your TSDB from cardinality explosions, and replace 3 AM
          alert fatigue with calm SLO-driven incident response.
        </Callout>
      </ChapterSection>
    </SiteLayout>
  );
}
