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
import { Lab1ScrapeLoop } from './Lab1ScrapeLoop';
import { Lab2MetricTypes } from './Lab2MetricTypes';
import { Lab3PromQLPlayground } from './Lab3PromQLPlayground';
import { Lab4TsdbEngine } from './Lab4TsdbEngine';
import { Lab5AlertmanagerCardinality } from './Lab5AlertmanagerCardinality';
import { PrometheusHeroVisual } from './PrometheusHeroVisual';

const CHAPTERS: ChapterMeta[] = [
  {
    id: 'pull-architecture',
    number: '01',
    title: 'Pull-Based Scraping & Service Discovery',
    difficulty: 'Beginner',
    readTime: '6 min',
  },
  {
    id: 'metric-types',
    number: '02',
    title: 'The 4 Metric Types (Counter, Gauge, Histogram, Summary)',
    difficulty: 'Beginner',
    readTime: '7 min',
  },
  {
    id: 'promql',
    number: '03',
    title: 'Mastering PromQL: Vectors, rate() & Quantiles',
    difficulty: 'Intermediate',
    readTime: '7 min',
  },
  {
    id: 'tsdb-internals',
    number: '04',
    title: 'TSDB Internals: WAL, Head Block & Compaction',
    difficulty: 'Intermediate',
    readTime: '6 min',
  },
  {
    id: 'alertmanager-cardinality',
    number: '05',
    title: 'Alertmanager Routing & Label Cardinality',
    difficulty: 'Advanced',
    readTime: '6 min',
  },
  {
    id: 'scaling-otel',
    number: '06',
    title: 'Scaling Prometheus: Recording Rules, Remote Write & OTel',
    difficulty: 'Advanced',
    readTime: '5 min',
  },
];

export default function PrometheusSite({
  onNavigateSite,
}: {
  onNavigateSite?: (slug: SiteSlug) => void;
}) {
  const site = SITES.prometheus;

  return (
    <SiteLayout
      site={site}
      chapters={CHAPTERS}
      heroVisual={<PrometheusHeroVisual />}
      onNavigateSite={onNavigateSite}
    >
      {/* =====================================================================
          CHAPTER 01: PULL-BASED ARCHITECTURE & SERVICE DISCOVERY
      ====================================================================== */}
      <ChapterSection
        id="pull-architecture"
        number="01"
        title="Pull-Based Architecture & Service Discovery"
        subtitle="Why Prometheus scrapes HTTP /metrics endpoints and discovers ephemeral pods automatically."
        difficulty="Beginner"
        readTime="6 min"
      >
        <KeyPoints
          title="Why Pull Beats Push"
          points={[
            {
              lead: 'HTTP scrape loop.',
              text: 'Services expose plain-text /metrics endpoints that Prometheus pulls on every scrape_interval.',
            },
            {
              lead: 'Automatic down detection.',
              text: 'Failed or timed-out scrapes immediately record a synthetic up == 0 metric.',
            },
            {
              lead: 'Zero push storms.',
              text: 'Prometheus controls scrape pacing so panicking apps cannot flood your monitoring server.',
            },
            {
              lead: 'Dynamic service discovery.',
              text: 'Prometheus watches Kubernetes, EC2, or DNS APIs to scrape new pods automatically.',
            },
          ]}
        />

        <Lab1ScrapeLoop />

        <ConceptGrid
          cols={3}
          items={[
            {
              title: 'Instant Down Detection',
              badge: 'up == 0',
              description:
                'Writes up=1 on healthy scrapes and up=0 immediately on timeouts or refused connections.',
            },
            {
              title: 'Controlled Backpressure',
              badge: 'Resilient',
              description:
                'Pull pacing prevents misbehaving workloads from DDoSing your monitoring server during outages.',
            },
            {
              title: 'Dynamic Discovery',
              badge: 'K8s / Cloud',
              description:
                'Discovers ephemeral container IPs from Kubernetes, EC2, Consul, or DNS within seconds.',
            },
          ]}
        />

        <Callout type="analogy" title="Health Inspector vs Megaphones">
          Push systems act like 200 workers shouting into megaphones until one manager gets drowned
          out. Prometheus acts like a calm inspector checking clipboards every 15 seconds and
          marking <code className="font-mono font-bold">up = 0</code> when nobody answers.
        </Callout>

        <CodeBlock
          tabs={[
            {
              label: 'prometheus.yml (Kubernetes SD)',
              language: 'yaml',
              code: `global:
  scrape_interval: 15s
  scrape_timeout: 10s
scrape_configs:
  - job_name: 'kubernetes-pods'
    kubernetes_sd_configs: [{ role: pod }]
    relabel_configs:
      - source_labels: [__meta_kubernetes_pod_annotation_prometheus_io_scrape]
        action: keep`,
            },
            {
              label: 'prometheus.yml (Static Targets)',
              language: 'yaml',
              code: `global:
  scrape_interval: 15s
scrape_configs:
  - job_name: 'frontend-api'
    static_configs:
      - targets: ['10.244.1.12:8080', '10.244.1.18:8080']
        labels: { env: 'production', region: 'us-east' }`,
            },
          ]}
        />

        <DeepDive title="Staleness Markers (StaleNaN) & Scrape Timeouts">
          <ul className="list-disc pl-5 space-y-2">
            <li>
              <strong>Crashed pod still discovered:</strong> Failed scrapes write{' '}
              <code className="font-mono">up == 0</code> and mark prior series with{' '}
              <strong>StaleNaN</strong> so graphs stop drawing zombie flat lines.
            </li>
            <li>
              <strong>Graceful scale-down:</strong> Removed targets immediately receive{' '}
              <strong>StaleNaN</strong> across all series instead of lingering for 5 minutes.
            </li>
            <li>
              <strong>Timeout rule:</strong> Keep <code className="font-mono">scrape_timeout</code>{' '}
              strictly below <code className="font-mono">scrape_interval</code> (e.g., 10s vs 15s)
              to avoid overlapping scrapes.
            </li>
          </ul>
        </DeepDive>

        <QuickCheck
          question="A production API container freezes and stops answering HTTP connections. How does Prometheus detect the outage?"
          options={[
            'The frozen container sends a UDP distress packet to Alertmanager.',
            'Prometheus runs GET /metrics on the next scrape_interval, hits a timeout/error, and writes up{instance="..."} 0.',
            'Kubernetes deletes the container’s historical metrics from TSDB.',
            'Prometheus waits 15 minutes for a manual health check.',
          ]}
          correctIndex={1}
          explanation="Because Prometheus initiates every scrape itself, any failed HTTP scrape immediately writes a synthetic up=0 sample into TSDB to trigger InstanceDown alerts."
        />
      </ChapterSection>

      {/* =====================================================================
          CHAPTER 02: THE 4 METRIC TYPES
      ====================================================================== */}
      <ChapterSection
        id="metric-types"
        number="02"
        title="The 4 Metric Types: Counter, Gauge, Histogram & Summary"
        subtitle="Choose the right float64 metric type so your throughput and latency math stays accurate."
        difficulty="Beginner"
        readTime="7 min"
      >
        <KeyPoints
          title="Picking the Right Type"
          points={[
            {
              lead: 'Counters only rise.',
              text: 'Track cumulative totals like requests or errors and always query with rate().',
            },
            {
              lead: 'Gauges move freely.',
              text: 'Capture point-in-time snapshots like memory usage, queue depth, or active connections.',
            },
            {
              lead: 'Histograms aggregate cleanly.',
              text: 'Cumulative buckets sum across replicas so you can compute true fleet-wide p95 latency.',
            },
            {
              lead: 'Summaries stay local.',
              text: 'Client-side quantiles save series per pod but can never be averaged across pods.',
            },
          ]}
        />

        <Lab2MetricTypes />

        <ConceptGrid
          cols={2}
          items={[
            {
              title: '1. Counter (Odometer)',
              badge: '_total',
              description:
                'Cumulative total that only increments or resets on restart; query with rate().',
            },
            {
              title: '2. Gauge (Speedometer)',
              badge: 'Up & Down',
              description:
                'Current snapshot value that rises or falls freely, like RAM or queue depth.',
            },
            {
              title: '3. Histogram (Buckets)',
              badge: '_bucket + _sum',
              description:
                'Counts values in cumulative le buckets that aggregate accurately across entire fleets.',
            },
            {
              title: '4. Summary (Local Quantiles)',
              badge: 'quantile="0.95"',
              description:
                'Computes exact percentiles inside one process, making multi-pod aggregation mathematically invalid.',
            },
          ]}
        />

        <Callout type="warning" title="Never Average Percentiles Across Pods">
          Averaging a 50ms p95 on a quiet pod with a 900ms p95 on a busy pod yields a misleading
          475ms. Always export <strong>Histograms</strong> so Prometheus sums raw buckets first via{' '}
          <code className="font-mono">histogram_quantile()</code>.
        </Callout>

        <DeepDive title="Native Histograms: Dynamic Buckets in One Series">
          <ul className="list-disc pl-5 space-y-2">
            <li>
              <strong>Zero manual bucket tuning:</strong> Sparse exponential buckets auto-scale from
              microseconds to minutes at ~5% relative error.
            </li>
            <li>
              <strong>Single time series:</strong> Replaces 12+ classic{' '}
              <code className="font-mono">_bucket</code> series with one native sample, slashing
              TSDB RAM.
            </li>
            <li>
              <strong>Fleet-aggregatable:</strong>{' '}
              <code className="font-mono">sum(rate(metric[5m]))</code> merges native histograms
              seamlessly across pods.
            </li>
          </ul>
        </DeepDive>
      </ChapterSection>

      {/* =====================================================================
          CHAPTER 03: MASTERING PROMQL
      ====================================================================== */}
      <ChapterSection
        id="promql"
        number="03"
        title="Mastering PromQL: Instant Vectors, Range Vectors & Functions"
        subtitle="Master selectors, range windows, rate(), sum by(), and histogram_quantile() with confidence."
        difficulty="Intermediate"
        readTime="7 min"
      >
        <KeyPoints
          title="PromQL Mental Model"
          points={[
            {
              lead: 'Instant vs Range.',
              text: 'Instant vectors hold one current value per series; [5m] turns them into sample lists.',
            },
            {
              lead: 'rate() needs ranges.',
              text: 'rate() computes per-second counter speed across a window and automatically handles process restarts.',
            },
            {
              lead: 'Filter with matchers.',
              text: 'Use =, !=, =~, and !~ inside curly braces to narrow series precisely.',
            },
            {
              lead: 'Preserve le buckets.',
              text: 'Always sum by (le, ...) before calling histogram_quantile() for accurate cluster percentiles.',
            },
          ]}
        />

        <Lab3PromQLPlayground />

        <ConceptGrid
          cols={3}
          items={[
            {
              title: 'Label Selectors',
              badge: '=  !=  =~  !~',
              description:
                'Matches exact labels or RE2 patterns like {status=~"5.."} while excluding noise.',
            },
            {
              title: 'rate() vs irate()',
              badge: 'Counters',
              description:
                'rate() averages smoothly for alerts; irate() uses only two samples for sharp bursts.',
            },
            {
              title: 'sum by (...)',
              badge: 'Aggregation',
              description:
                'Rolls up pod metrics by service or region; always keep le for histograms.',
            },
          ]}
        />

        <Callout type="analogy" title="Photo vs 5-Minute Video Clip">
          An <strong>Instant Vector</strong> is one odometer photo — you cannot tell your speed from
          a single reading. A <strong>Range Vector</strong> <code className="font-mono">[5m]</code>{' '}
          is a 5-minute clip that <code className="font-mono">rate()</code> turns into speed even
          across restarts.
        </Callout>

        <CodeBlock
          tabs={[
            {
              label: 'RED Method Queries',
              language: 'promql',
              code: `# Rate: requests/sec by service
sum by (service) (rate(http_requests_total[5m]))

# Errors: 5xx percentage by region
sum by (region) (rate(http_requests_total{status=~"5.."}[5m]))
  / sum by (region) (rate(http_requests_total[5m])) * 100

# Duration: cluster-wide p95 latency
histogram_quantile(0.95, sum by (le, service) (rate(http_request_duration_seconds_bucket[5m])))`,
            },
            {
              label: 'Alerting & Forecasting',
              language: 'promql',
              code: `# Target unreachable or critical metric vanished
up{job="checkout-api"} == 0
absent(up{job="payments-worker"}) == 1

# Predict disk exhaustion within 4 hours
predict_linear(node_filesystem_avail_bytes{mountpoint="/"}[1h], 4 * 3600) < 0

# Detect pod crash-looping via counter resets
resets(http_requests_total[15m]) > 2`,
            },
          ]}
        />

        <DeepDive title="rate() Extrapolation, Counter Resets & the 4× Rule">
          <ul className="list-disc pl-5 space-y-2">
            <li>
              <strong>Boundary extrapolation:</strong> <code className="font-mono">rate()</code> and{' '}
              <code className="font-mono">increase()</code> extrapolate slightly to window edges,
              which is why counts can look like <code className="font-mono">1.07</code>.
            </li>
            <li>
              <strong>Reset compensation:</strong> Whenever{' '}
              <code className="font-mono">sample[i] &lt; sample[i-1]</code>, Prometheus assumes a
              restart and keeps rates non-negative.
            </li>
            <li>
              <strong>The 4× rule:</strong> Keep range windows at least 4×{' '}
              <code className="font-mono">scrape_interval</code> (e.g.,{' '}
              <code className="font-mono">[1m]</code> or <code className="font-mono">[5m]</code>)
              so one dropped scrape never blanks charts.
            </li>
          </ul>
        </DeepDive>

        <QuickCheck
          question="You want the 95th percentile HTTP latency across 12 checkout replicas. Which PromQL query is mathematically correct?"
          options={[
            'avg(histogram_quantile(0.95, rate(http_request_duration_seconds_bucket[5m])))',
            'histogram_quantile(0.95, sum by (le) (rate(http_request_duration_seconds_bucket[5m])))',
            'histogram_quantile(0.95, sum(rate(http_request_duration_seconds_bucket[5m])))',
            'rate(http_request_duration_seconds_bucket{le="0.95"}[5m])',
          ]}
          correctIndex={1}
          explanation="Apply rate() to cumulative buckets first, sum across replicas while preserving the 'le' label via sum by (le), and then call histogram_quantile(0.95, ...)."
        />
      </ChapterSection>

      {/* =====================================================================
          CHAPTER 04: TSDB INTERNALS
      ====================================================================== */}
      <ChapterSection
        id="tsdb-internals"
        number="04"
        title="TSDB Internals: Head Block, WAL, Chunks & Compaction"
        subtitle="How Prometheus stores millions of samples per second at ~1.37 bytes each safely."
        difficulty="Intermediate"
        readTime="6 min"
      >
        <KeyPoints
          title="Inside the Storage Engine"
          points={[
            {
              lead: 'Bit-level compression.',
              text: 'Delta-of-delta timestamps and Gorilla XOR floats shrink 16-byte samples down to ~1.37 bytes.',
            },
            {
              lead: 'WAL protects memory.',
              text: 'Recent samples live in the RAM Head Block while sequential WAL segments guarantee recovery.',
            },
            {
              lead: 'Immutable 2h blocks.',
              text: 'Every two hours Prometheus flushes lock-free disk blocks and later compacts them together.',
            },
            {
              lead: 'Inverted label index.',
              text: 'Label pairs map to sorted series ID lists so multi-label queries intersect in microseconds.',
            },
          ]}
        />

        <Lab4TsdbEngine />

        <ConceptGrid
          cols={2}
          items={[
            {
              title: 'Gorilla XOR Compression',
              badge: '~1.37 B/sample',
              description:
                'Compresses steady 15s timestamps to one bit and XORs floats for ~11.7× savings.',
            },
            {
              title: 'Write-Ahead Log (WAL)',
              badge: 'Crash Safety',
              description:
                'Appends every incoming sample sequentially to disk for zero-loss replay after crashes.',
            },
            {
              title: 'Immutable 2h Blocks',
              badge: 'ULID Dirs',
              description:
                'Flushes self-contained chunks, indexes, and metadata every two hours without write locks.',
            },
            {
              title: 'Inverted Label Index',
              badge: 'Fast Lookups',
              description:
                'Maps each label pair to sorted postings lists for microsecond multi-label intersections.',
            },
          ]}
        />

        <Callout type="analogy" title="Cash Drawer, Receipt Tape & Bank Vault">
          Incoming samples print onto <strong>Receipt Tape (WAL)</strong> while staying fast inside
          the <strong>Cash Drawer (Head Block)</strong>. Every two hours the drawer seals into a{' '}
          <strong>Bank Bag (2h block)</strong> and merges into Vault Bundles during compaction.
        </Callout>

        <CodeBlock
          tabs={[
            {
              label: 'TSDB On-Disk Layout',
              language: 'bash',
              code: `/var/lib/prometheus/
├── wal/                 # Sequential Write-Ahead Log + checkpoints
├── chunks_head/         # Memory-mapped completed Head chunks
├── 01J9PROM01.../       # Immutable 2-hour ULID block
│   ├── chunks/000001    # Gorilla XOR-compressed sample chunks
│   ├── index            # Inverted postings index
│   └── meta.json        # Time range, sample count & level
└── 01J9COMP00.../       # Compacted multi-hour block`,
            },
            {
              label: 'promtool tsdb analyze',
              language: 'bash',
              code: `$ promtool tsdb analyze /var/lib/prometheus
Total Series: 184,210  |  Label names: 42

Highest cardinality metric names:
  124,800  http_request_duration_seconds_bucket
   31,200  http_requests_total
Highest cardinality labels:
   18,450  pod   |   4,120  le`,
            },
          ]}
        />

        <Callout type="takeaway" title="Debug RAM Spikes with promtool">
          Whenever Prometheus RAM climbs unexpectedly, run{' '}
          <code className="font-mono">promtool tsdb analyze</code> or open{' '}
          <code className="font-mono">/tsdb-status</code>. It immediately reveals the exact metrics
          and label keys bloating your inverted index.
        </Callout>
      </ChapterSection>

      {/* =====================================================================
          CHAPTER 05: ALERTMANAGER ROUTING & LABEL CARDINALITY
      ====================================================================== */}
      <ChapterSection
        id="alertmanager-cardinality"
        number="05"
        title="Alertmanager Routing & Label Cardinality Discipline"
        subtitle="Tame cascading pager storms with Alertmanager and prevent OOMKills with strict label hygiene."
        difficulty="Advanced"
        readTime="6 min"
      >
        <KeyPoints
          title="Two Production Survival Rules"
          points={[
            {
              lead: 'Debounce before paging.',
              text: 'Prometheus holds rules in Pending for the for: duration before firing to Alertmanager.',
            },
            {
              lead: 'Crush alert storms.',
              text: 'Alertmanager groups related alerts, inhibits downstream noise, and silences planned maintenance windows.',
            },
            {
              lead: 'Cardinality multiplies RAM.',
              text: 'Every unique label combination spawns a new series in the Head Block and index.',
            },
            {
              lead: 'Ban unbounded labels.',
              text: 'Never attach user_id, email, or trace_id to metrics; put them in traces or logs.',
            },
          ]}
        />

        <Lab5AlertmanagerCardinality />

        <CodeBlock
          tabs={[
            {
              label: 'alert_rules.yml',
              language: 'yaml',
              code: `groups:
  - name: infrastructure-alerts
    rules:
      - alert: NodeDown
        expr: up{job="node-exporter"} == 0
        for: 2m # Avoid flapping on one dropped scrape
        labels: { severity: critical }
        annotations:
          summary: "Node {{ $labels.instance }} is unreachable"`,
            },
            {
              label: 'alertmanager.yml',
              language: 'yaml',
              code: `route:
  receiver: 'oneuptime-oncall'
  group_by: ['cluster', 'rack']
  group_wait: 30s
inhibit_rules:
  - source_matchers: ['alertname="NodeDown"']
    target_matchers: ['alertname=~"PodDown|HighErrorRate"']
    equal: ['cluster', 'rack']
receivers: [{ name: 'oneuptime-oncall', webhook_configs: [{ url: 'https://oneuptime.com/api/alertmanager/webhook' }] }]`,
            },
          ]}
        />

        <QuickCheck
          question="An engineer adds user_id as a label on http_requests_total for 100,000 daily active users. What happens — and what is the right fix?"
          options={[
            'Prometheus hashes user_id into 10 buckets so RAM stays flat.',
            'Active series multiply by ~100,000× until Prometheus OOMKills; move user_id to Traces/Logs or attach trace_id as an Exemplar.',
            'Only Summary metrics are affected; Counters ignore cardinality.',
            'Lowering scrape_interval from 15s to 5s fixes the memory spike.',
          ]}
          correctIndex={1}
          explanation="Every unique label tuple spawns a dedicated series in memory and the inverted index. High-cardinality fields like user_id or trace_id belong in logs, traces, or Exemplars."
        />
      </ChapterSection>

      {/* =====================================================================
          CHAPTER 06: SCALING PROMETHEUS, REMOTE WRITE & OPENTELEMETRY
      ====================================================================== */}
      <ChapterSection
        id="scaling-otel"
        number="06"
        title="Scaling Prometheus: Recording Rules, Remote Write & OpenTelemetry"
        subtitle="Scale from one resilient binary to multi-cluster, multi-year observability without distributed headaches."
        difficulty="Advanced"
        readTime="5 min"
      >
        <KeyPoints
          title="Four Scaling Patterns"
          points={[
            {
              lead: 'Pre-compute hot queries.',
              text: 'Recording rules cache expensive fleet aggregations every 15s so dashboards load in milliseconds.',
            },
            {
              lead: 'Simple HA pairs.',
              text: 'Run two identical Prometheus servers independently; Alertmanager deduplicates alerts with zero consensus complexity.',
            },
            {
              lead: 'Stream long-term storage.',
              text: 'Remote Write ships samples to Thanos, Mimir, or OneUptime for multi-year global queries.',
            },
            {
              lead: 'Bridge with OpenTelemetry.',
              text: 'Ingest OTLP directly and attach trace_id Exemplars so latency spikes link to traces.',
            },
          ]}
        />

        <ConceptGrid
          cols={2}
          items={[
            {
              title: 'Recording Rules',
              badge: 'Fast Dashboards',
              description:
                'Pre-computes heavy fleet PromQL every 15s to drop dashboard loads to milliseconds.',
            },
            {
              title: 'HA Server Pairs',
              badge: 'Zero Clustering',
              description:
                'Runs two independent scrapers while Alertmanager deduplicates alerts without split-brain bugs.',
            },
            {
              title: 'Remote Write 2.0',
              badge: 'Multi-Year Scale',
              description:
                'Streams samples into Thanos, Mimir, or OneUptime for global queries and retention.',
            },
            {
              title: 'OTLP & Exemplars',
              badge: 'Unified Signals',
              description:
                'Accepts OpenTelemetry metrics natively and attaches trace_id pointers onto histogram buckets.',
            },
          ]}
        />

        <CodeBlock
          tabs={[
            {
              label: 'recording_rules.yml',
              language: 'yaml',
              code: `groups:
  - name: api_slo_recordings
    interval: 15s
    rules:
      - record: job:http_requests:rate5m
        expr: sum by (job) (rate(http_requests_total[5m]))
      - record: job:http_request_duration_seconds:p95_5m
        expr: histogram_quantile(0.95, sum by (le, job) (rate(http_request_duration_seconds_bucket[5m])))`,
            },
            {
              label: 'prometheus-remote-write.yml',
              language: 'yaml',
              code: `global:
  scrape_interval: 15s
  external_labels: { cluster: 'prod-us-east-1', replica: 'prom-a' }
remote_write:
  - url: 'https://oneuptime.com/otlp/v1/metrics'
    queue_config: { max_samples_per_send: 2000, max_shards: 20 }
    write_relabel_configs:
      - { source_labels: [__name__], regex: 'go_gc_.*', action: drop }`,
            },
            {
              label: 'otel-collector-prom.yaml',
              language: 'yaml',
              code: `receivers:
  prometheus:
    config:
      scrape_configs:
        - { job_name: 'checkout-api', static_configs: [{ targets: ['checkout-api:8080'] }] }
exporters:
  otlphttp:
    endpoint: 'https://oneuptime.com/otlp'
    headers: { x-oneuptime-token: '\${ONEUPTIME_TELEMETRY_TOKEN}' }`,
            },
          ]}
        />

        <DeepDive title="The Production Prometheus Checklist">
          <ul className="list-disc pl-5 space-y-2">
            <li>
              <strong>Pull + Service Discovery:</strong> Scrape every 15s and alert on{' '}
              <code className="font-mono">up == 0</code> with{' '}
              <code className="font-mono">for: 2m</code>.
            </li>
            <li>
              <strong>Counters + Histograms:</strong> Use both for RED metrics; never average
              Summary quantiles across pods.
            </li>
            <li>
              <strong>Safe PromQL windows:</strong> Keep <code className="font-mono">rate()</code>{' '}
              windows ≥ 4× <code className="font-mono">scrape_interval</code> and preserve{' '}
              <code className="font-mono">le</code> in <code className="font-mono">sum by (le)</code>.
            </li>
            <li>
              <strong>Guard cardinality:</strong> Keep metric labels bounded; move{' '}
              <code className="font-mono">user_id</code> and{' '}
              <code className="font-mono">trace_id</code> into logs, traces, or Exemplars.
            </li>
            <li>
              <strong>Calm scale:</strong> Combine Alertmanager grouping/inhibition with recording
              rules and Remote Write or OTLP.
            </li>
          </ul>
        </DeepDive>

        <Callout type="takeaway" title="You've Unpacked Prometheus!">
          Pair pull-based scraping, bounded Histograms, and solid PromQL with Alertmanager grouping
          and Remote Write. You now have everything needed to run calm, multi-year metrics at scale.
        </Callout>
      </ChapterSection>
    </SiteLayout>
  );
}
