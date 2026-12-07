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
        subtitle="Why Prometheus actively fetches metrics over HTTP instead of waiting for servers to push them — and how it tracks thousands of ephemeral containers automatically."
        difficulty="Beginner"
        readTime="6 min"
      >
        <p>
          Most traditional monitoring agents work on a <strong>push model</strong>: every server
          periodically blasts its metrics to a central collector. Prometheus flips that design
          upside down. Your services simply expose a lightweight plain-text HTTP endpoint—usually{' '}
          <code className="font-mono text-sm px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-slate-800">
            /metrics
          </code>
          —and Prometheus actively <strong>scrapes (pulls)</strong> them on a fixed timer called{' '}
          <code className="font-mono text-sm px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-slate-800">
            scrape_interval
          </code>{' '}
          (commonly 15 seconds).
        </p>

        <Callout type="analogy" title="Everyday Analogy: The Health Inspector vs. Megaphones">
          Imagine a busy factory floor with 200 workstations. In a <strong>push system</strong>,
          every worker yells their status into a megaphone toward one manager—if a traffic jam hits
          or 50 machines panic at once, the manager gets drowned out, and when a worker faints
          silently, nobody notices right away. In <strong>Prometheus&apos;s pull model</strong>, a
          calm health inspector walks the floor every 15 seconds reading a clipboard posted at each
          station. The inspector sets the pace, never gets overwhelmed, and if a station&apos;s
          door is locked or nobody answers, the inspector immediately writes{' '}
          <code className="font-mono font-bold">up = 0</code> on the sheet!
        </Callout>

        <ConceptGrid
          cols={3}
          items={[
            {
              title: 'Instant Down Detection',
              badge: 'up == 0',
              description:
                'Every scrape automatically synthesizes a metric called up. If HTTP GET /metrics succeeds, Prometheus records up=1; if it times out or refuses connection, Prometheus writes up=0.',
            },
            {
              title: 'Zero Push-Storm Backpressure',
              badge: 'Resilient',
              description:
                'Because Prometheus controls the scrape schedule, misbehaving apps cannot DDoS your monitoring server by spamming metric packets during an incident.',
            },
            {
              title: 'Dynamic Service Discovery',
              badge: 'K8s / Cloud',
              description:
                'You never hardcode pod IPs in production. Prometheus watches Kubernetes, EC2, Consul, or DNS APIs to discover new targets seconds after they boot.',
            },
          ]}
        />

        <p>
          Try it live below. Adjust the scrape interval, watch Kubernetes Service Discovery register
          brand-new dynamic pods, or crash any target to inspect the exact HTTP{' '}
          <code className="font-mono text-sm px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-slate-800">
            /metrics
          </code>{' '}
          exposition payload and synthetic <code className="font-mono text-sm">up</code> series.
        </p>

        <Lab1ScrapeLoop />

        <CodeBlock
          tabs={[
            {
              label: 'prometheus.yml (Kubernetes SD)',
              language: 'yaml',
              code: `global:
  scrape_interval: 15s     # Pull every target every 15 seconds
  scrape_timeout: 10s      # Fail scrape & set up=0 if target hangs >10s
  evaluation_interval: 15s # Evaluate alerting & recording rules

scrape_configs:
  - job_name: 'kubernetes-pods'
    kubernetes_sd_configs:
      - role: pod
    relabel_configs:
      # Only scrape pods annotated with prometheus.io/scrape: "true"
      - source_labels: [__meta_kubernetes_pod_annotation_prometheus_io_scrape]
        action: keep
        regex: true
      # Attach clean namespace & pod labels to every scraped sample
      - source_labels: [__meta_kubernetes_namespace]
        target_label: namespace
      - source_labels: [__meta_kubernetes_pod_name]
        target_label: instance`,
            },
            {
              label: 'prometheus.yml (Static Targets)',
              language: 'yaml',
              code: `global:
  scrape_interval: 15s

scrape_configs:
  - job_name: 'frontend-api'
    metrics_path: /metrics
    static_configs:
      - targets: ['10.244.1.12:8080', '10.244.1.18:8080']
        labels:
          env: 'production'
          region: 'us-east'

  - job_name: 'postgres-exporter'
    static_configs:
      - targets: ['10.244.3.04:9187']`,
            },
          ]}
        />

        <DeepDive title="Staleness Handling & Scrape Timeouts (What happens when a pod vanishes?)">
          <p>
            A subtle superpower of Prometheus is distinguishing between a{' '}
            <strong>crashed pod</strong> and a <strong>gracefully terminated pod</strong>:
          </p>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>
              <strong>Target crashes but stays in Service Discovery:</strong> The scrape fails,
              Prometheus writes <code className="font-mono">up == 0</code>, and any custom series
              that were previously scraped from that target receive a special IEEE-754{' '}
              <strong>StaleNaN</strong> marker so graphs stop drawing flat zombie lines immediately.
            </li>
            <li>
              <strong>Target disappears from Service Discovery (e.g., K8s scale-down):</strong>{' '}
              Prometheus detects the target removal and writes a <strong>StaleNaN</strong> marker
              for every series that target exposed—including <code className="font-mono">up</code>.
              Queries immediately stop returning the terminated pod instead of waiting out the
              default 5-minute <em>lookback delta</em>!
            </li>
            <li>
              <strong>Scrape Timeout Rule:</strong> Always keep{' '}
              <code className="font-mono">scrape_timeout</code> strictly less than{' '}
              <code className="font-mono">scrape_interval</code> (e.g., 10s timeout on a 15s
              interval), otherwise slow exporters cause overlapping backlogged scrapes.
            </li>
          </ul>
        </DeepDive>

        <QuickCheck
          question="In a pull-based Prometheus setup, a production API container suddenly freezes and stops responding to HTTP connections. How does Prometheus detect the outage?"
          options={[
            'The frozen container sends an emergency UDP distress packet to Alertmanager.',
            'Prometheus attempts GET /metrics on the next scrape_interval, hits a connection/timeout error, and automatically writes up{instance="..."} 0.',
            'Kubernetes deletes the container’s historical metrics from Prometheus TSDB.',
            'Prometheus waits 15 minutes until a human runs a health check command.',
          ]}
          correctIndex={1}
          explanation="Because Prometheus initiates every scrape itself, it never relies on a broken process to report its own death. Any failed HTTP scrape immediately writes a synthetic up=0 sample into TSDB, which can trigger an InstanceDown alert."
        />
      </ChapterSection>

      {/* =====================================================================
          CHAPTER 02: THE 4 METRIC TYPES
      ====================================================================== */}
      <ChapterSection
        id="metric-types"
        number="02"
        title="The 4 Metric Types: Counter, Gauge, Histogram & Summary"
        subtitle="Every number in Prometheus is stored as a 64-bit float—but choosing the right metric type determines whether your latency and throughput math is accurate or silently broken."
        difficulty="Beginner"
        readTime="7 min"
      >
        <p>
          Inside the TSDB storage engine, Prometheus treats all metrics as timestamped{' '}
          <code className="font-mono text-sm">float64</code> samples. The four metric types exist in
          client libraries and the <code className="font-mono text-sm"># TYPE</code> header to
          communicate <em>how a number behaves over time</em>—and which PromQL functions are valid
          to run on it.
        </p>

        <ConceptGrid
          cols={2}
          items={[
            {
              title: '1. Counter (Car Odometer)',
              badge: '_total',
              description:
                'A cumulative number that ONLY goes up—or resets to 0 when the process restarts. Perfect for total HTTP requests, completed jobs, errors, or bytes sent. Always query with rate() or increase().',
            },
            {
              title: '2. Gauge (Speedometer / Fuel Gauge)',
              badge: 'Up & Down',
              description:
                'A snapshot value that can arbitrarily rise or fall. Use gauges for current memory usage, active connections, CPU temperature, or queue depth. Query directly or with avg_over_time().',
            },
            {
              title: '3. Histogram (Bucketed Distribution)',
              badge: '_bucket + _sum + _count',
              description:
                'Counts observations into configurable cumulative buckets (le="0.1", le="0.5", le="+Inf"). Because buckets are just counters, you can sum them across 100 pods and compute true fleet-wide p95/p99 latency!',
            },
            {
              title: '4. Summary (Client-Side Quantiles)',
              badge: 'quantile="0.95"',
              description:
                'Calculates exact streaming percentiles inside the application process itself. Low series count per pod, but mathematically IMPOSSIBLE to aggregate across multiple replicas.',
            },
          ]}
        />

        <p>
          Experiment with all four types side by side below. Fire fast, slow, and failing HTTP
          requests, drag the <strong>Active Connections</strong> slider, and click{' '}
          <strong>Restart Pod</strong> to see how counters reset while raw exposition text stays in
          lockstep.
        </p>

        <Lab2MetricTypes />

        <Callout type="warning" title="Production Pitfall: You Can NEVER Average Percentiles">
          Suppose <strong>Pod A</strong> handled 10 requests with a p95 latency of{' '}
          <strong>50ms</strong>, while <strong>Pod B</strong> handled 10,000 requests with a p95
          latency of <strong>900ms</strong>. If you export a Summary and run{' '}
          <code className="font-mono">avg(latency&#123;quantile=&quot;0.95&quot;&#125;)</code>,
          you&apos;ll get <strong>475ms</strong>—completely hiding a catastrophic outage affecting
          99.9% of your users! Always use <strong>Histograms</strong> for distributed services so
          Prometheus can sum raw buckets first and compute the true cluster-wide p95 via{' '}
          <code className="font-mono">histogram_quantile()</code>.
        </Callout>

        <DeepDive title="Native Histograms: The Future Beyond Fixed Buckets">
          <p>
            Classic Prometheus histograms have two annoying trade-offs: you must guess bucket
            boundaries up front (if latency jumps from 1s to 12s and your top bucket is{' '}
            <code className="font-mono">le=&quot;1.0&quot;</code>, you lose all resolution!), and
            every bucket creates a separate time series (12 buckets × 50 routes = 600 series per
            pod).
          </p>
          <p>
            <strong>Native Histograms</strong> (introduced in Prometheus 2.40+ and matured in
            Prometheus 3.0) solve both problems at once:
          </p>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>
              <strong>Dynamic sparse exponential buckets:</strong> Buckets grow automatically at
              configurable resolution (e.g., 5% relative error across microseconds to minutes)—zero
              manual boundary tuning!
            </li>
            <li>
              <strong>Single time series per histogram:</strong> Instead of 12+ separate{' '}
              <code className="font-mono">_bucket</code> series, the entire sparse bucket layout is
              stored inside <em>one</em> native histogram sample—dramatically cutting TSDB
              cardinality and RAM.
            </li>
            <li>
              <strong>Fully aggregatable:</strong> Because native histograms share a consistent
              exponential schema, <code className="font-mono">sum(rate(metric[5m]))</code> merges
              them across pods seamlessly!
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
        subtitle="PromQL is Prometheus’s expressive functional query language. Learn how selectors, range windows, rate(), sum by(), and histogram_quantile() fit together."
        difficulty="Intermediate"
        readTime="7 min"
      >
        <p>
          Beginners often stumble on PromQL for one simple reason: confusing{' '}
          <strong>Instant Vectors</strong> with <strong>Range Vectors</strong>. Think of an{' '}
          <strong>Instant Vector</strong> (like{' '}
          <code className="font-mono text-sm">http_requests_total&#123;job=&quot;api&quot;&#125;</code>
          ) as a single snapshot value per time series at the current timestamp. Adding a square
          bracket duration like{' '}
          <code className="font-mono text-sm">[5m]</code> turns it into a{' '}
          <strong>Range Vector</strong>—a list of every sample scraped over the last 5 minutes for
          each series.
        </p>

        <Callout type="analogy" title="Everyday Analogy: Photo vs. 5-Minute Video Clip">
          An <strong>Instant Vector</strong> is a single photograph of your car&apos;s odometer
          reading <em>48,210 miles</em>—you cannot tell how fast the car is moving from one photo! A{' '}
          <strong>Range Vector</strong> <code className="font-mono">[5m]</code> is a 5-minute video
          clip of the odometer. Functions like <code className="font-mono">rate()</code> watch that
          clip, measure the distance covered divided by elapsed seconds (even if the odometer reset
          to 0 mid-trip!), and hand you back a clean Instant Vector of <strong>speed</strong> that
          you can graph or alert on.
        </Callout>

        <ConceptGrid
          cols={3}
          items={[
            {
              title: 'Label Selectors',
              badge: '=  !=  =~  !~',
              description:
                'Filter series precisely: {job="api", status=~"5.."} matches 500–599 errors via RE2 regex, while != and !~ exclude noisy environments or health checks.',
            },
            {
              title: 'rate() vs. irate()',
              badge: 'Counters',
              description:
                'rate()[5m] calculates smooth per-second average across the whole window (best for alerts & SLOs). irate()[5m] uses only the last 2 samples—great for spotting spiky micro-bursts on dashboards.',
            },
            {
              title: 'sum by (...) / without (...)',
              badge: 'Aggregation',
              description:
                'Roll up individual pod series into clean service or regional views. Always keep the "le" label inside sum by (le, ...) before calling histogram_quantile()!',
            },
          ]}
        />

        <Lab3PromQLPlayground />

        <CodeBlock
          tabs={[
            {
              label: 'RED Method Queries',
              language: 'promql',
              code: `# 1. RATE: Total requests per second grouped by service
sum by (service) (
  rate(http_requests_total[5m])
)

# 2. ERRORS: Percentage of 5xx errors per region
sum by (region) (rate(http_requests_total{status=~"5.."}[5m]))
  / sum by (region) (rate(http_requests_total[5m])) * 100

# 3. DURATION: Cluster-wide 95th percentile latency (seconds)
histogram_quantile(
  0.95,
  sum by (le, service) (
    rate(http_request_duration_seconds_bucket[5m])
  )
)`,
            },
            {
              label: 'Alerting & Forecasting',
              language: 'promql',
              code: `# Alert if a target has been unreachable for > 2m
up{job="checkout-api"} == 0

# Alert if an entire critical metric vanishes completely
absent(up{job="payments-worker"}) == 1

# Predict if disk will hit 0 bytes free within the next 4 hours
predict_linear(node_filesystem_avail_bytes{mountpoint="/"}[1h], 4 * 3600) < 0

# Detect pod crash-looping via counter resets in last 15m
resets(http_requests_total[15m]) > 2`,
            },
          ]}
        />

        <DeepDive title="rate() Extrapolation, Counter Resets & the 4× Scrape Interval Rule">
          <p>
            Ever wondered why <code className="font-mono">increase(errors_total[5m])</code> returns{' '}
            <code className="font-mono">1.07</code> instead of an exact integer <code className="font-mono">1</code>?
          </p>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>
              <strong>Boundary Extrapolation:</strong> Because scrapes occur every 15s, the first
              and last samples inside a <code className="font-mono">[5m]</code> window almost
              never land on the exact start and end millisecond of the window. Prometheus
              extrapolates the measured slope slightly out to the window edges so{' '}
              <code className="font-mono">rate()</code> stays consistent across misaligned scrape
              times.
            </li>
            <li>
              <strong>Counter Reset Compensation:</strong> As <code className="font-mono">rate()</code>{' '}
              walks through samples in the range vector, whenever{' '}
              <code className="font-mono">sample[i] &lt; sample[i-1]</code>, it assumes a counter
              reset occurred and adds <code className="font-mono">sample[i-1]</code> into a running
              offset so the calculated rate never dips negative!
            </li>
            <li>
              <strong>The 4× Scrape Interval Rule:</strong> Always make your range vector at least{' '}
              <strong>4× your scrape_interval</strong> (e.g., <code className="font-mono">[1m]</code>{' '}
              minimum for a 15s scrape interval, ideally <code className="font-mono">[5m]</code>).
              With fewer than 2 samples in the window—say after one dropped scrape—
              <code className="font-mono">rate()</code> returns nothing!
            </li>
          </ul>
        </DeepDive>

        <QuickCheck
          question="You want to graph the 95th percentile HTTP latency across 12 replicas of your checkout service. Which PromQL query is mathematically correct?"
          options={[
            'avg(histogram_quantile(0.95, rate(http_request_duration_seconds_bucket[5m])))',
            'histogram_quantile(0.95, sum by (le) (rate(http_request_duration_seconds_bucket[5m])))',
            'histogram_quantile(0.95, sum(rate(http_request_duration_seconds_bucket[5m])))',
            'rate(http_request_duration_seconds_bucket{le="0.95"}[5m])',
          ]}
          correctIndex={1}
          explanation="You must apply rate() to the cumulative buckets first, sum them across replicas while preserving the 'le' bucket label with sum by (le), and ONLY THEN call histogram_quantile(0.95, ...). Dropping 'le' breaks quantile calculation, and averaging per-pod quantiles is statistically invalid."
        />
      </ChapterSection>

      {/* =====================================================================
          CHAPTER 04: TSDB INTERNALS
      ====================================================================== */}
      <ChapterSection
        id="tsdb-internals"
        number="04"
        title="TSDB Internals: Head Block, WAL, Chunks & Compaction"
        subtitle="How a single Prometheus server ingests millions of samples per second using ~1.37 bytes per sample while staying crash-safe and queryable in milliseconds."
        difficulty="Intermediate"
        readTime="6 min"
      >
        <p>
          General-purpose row databases struggle with time-series telemetry because writing millions
          of tiny timestamped numbers per second causes random disk I/O storms. Prometheus ships
          with a purpose-built, LSM-inspired <strong>Time Series Database (TSDB)</strong> designed
          around sequential writes, immutable time-partitioned blocks, and bit-level compression.
        </p>

        <Callout type="analogy" title="Everyday Analogy: Cash Register, Receipt Tape & Bank Vault">
          Think of Prometheus TSDB like a high-volume retail store. As customers pay (scraped
          samples), every transaction is immediately printed onto a continuous paper{' '}
          <strong>Receipt Tape (WAL)</strong> so nothing is lost if the power cuts out, while the
          cash sits in the active <strong>Cash Drawer (In-Memory Head Block)</strong> for instant
          change (fast recent queries). Every 2 hours, a manager seals the drawer into a tamper-proof{' '}
          <strong>Bank Bag (Immutable 2h Disk Block)</strong> and shreds the old receipt tape.
          Overnight, an armored truck merges multiple small bags into neat{' '}
          <strong>Weekly Vault Bundles (Compaction)</strong> so audits run in seconds.
        </Callout>

        <ConceptGrid
          cols={2}
          items={[
            {
              title: 'Gorilla XOR & Delta-of-Delta',
              badge: '~1.37 B/sample',
              description:
                'Instead of 16 raw bytes (8B timestamp + 8B float), regular 15s timestamps have Δ(Δt) = 0 and compress into a SINGLE BIT! Float values are XORed with the previous sample, shrinking data ~11.7×.',
            },
            {
              title: 'Write-Ahead Log (WAL)',
              badge: 'Crash Safety',
              description:
                'Active Head Block chunks live in RAM. Every ingested sample is first appended sequentially to WAL segments on disk. After an OOM or kernel crash, Prometheus replays the WAL with zero data loss.',
            },
            {
              title: 'Immutable 2-Hour Blocks',
              badge: 'ULID Dirs',
              description:
                'Every 2 hours the Head flushes to a self-contained directory on disk (chunks/, index, meta.json, tombstones). Immutability eliminates write locks and makes queries & backups rock solid.',
            },
            {
              title: 'Inverted Label Index',
              badge: 'Fast Lookups',
              description:
                'Just like a book’s back index, TSDB maps each label pair (status="500") to a sorted list of Series IDs (postings). Multi-label queries intersect postings lists in microseconds!',
            },
          ]}
        />

        <p>
          Operate the TSDB storage engine yourself below: ingest sample batches, flush the Head
          Block to 2-hour disk blocks, run background compaction, and simulate a sudden{' '}
          <code className="font-mono text-sm">SIGKILL</code> crash to watch WAL recovery restore
          memory live.
        </p>

        <Lab4TsdbEngine />

        <CodeBlock
          tabs={[
            {
              label: 'TSDB On-Disk Layout',
              language: 'bash',
              code: `$ tree /var/lib/prometheus
/var/lib/prometheus/
├── wal/                       # Sequential Write-Ahead Log segments
│   ├── checkpoint.000042/     # Compacted checkpoint of older WAL segments
│   ├── 00000043
│   └── 00000044
├── chunks_head/               # Memory-mapped completed Head chunks (caps RAM!)
│   └── 000001
├── 01J9PROM01.../             # Immutable 2h block (ULID-named)
│   ├── chunks/000001          # Gorilla XOR-compressed sample chunks
│   ├── index                  # Inverted postings index for this 2h window
│   ├── meta.json              # Min/max time, sample count, compaction level
│   └── tombstones             # Soft-delete markers
└── 01J9COMP00.../             # Compacted 6h/18h long-term block`,
            },
            {
              label: 'promtool tsdb analyze',
              language: 'bash',
              code: `# Inspect active series, highest cardinality metrics & memory hogs!
$ promtool tsdb analyze /var/lib/prometheus

Block ID: 01J9PROM01K8A2B3C4D5E6F7G8
Duration: 2h0m0s
Total Series: 184,210
Label names: 42

Highest cardinality metric names:
  124,800  http_request_duration_seconds_bucket
   31,200  http_requests_total
   14,900  container_cpu_usage_seconds_total

Highest cardinality labels:
   18,450  pod
    4,120  le`,
            },
          ]}
        />

        <Callout type="takeaway" title="Why promtool tsdb analyze Is Your Secret Debugging Weapon">
          Whenever a Prometheus instance starts using unexpected RAM or slow query times, run{' '}
          <code className="font-mono">promtool tsdb analyze</code> (or inspect the built-in{' '}
          <code className="font-mono">/tsdb-status</code> web UI page). In seconds, it reveals the
          exact metric names and label keys dominating your inverted postings index.
        </Callout>
      </ChapterSection>

      {/* =====================================================================
          CHAPTER 05: ALERTMANAGER ROUTING & LABEL CARDINALITY
      ====================================================================== */}
      <ChapterSection
        id="alertmanager-cardinality"
        number="05"
        title="Alertmanager Routing & Label Cardinality Discipline"
        subtitle="Two production skills that separate peaceful 3 AM on-call shifts from pager storms and OOMKilled Prometheus pods."
        difficulty="Advanced"
        readTime="6 min"
      >
        <p>
          Once Prometheus runs in production, two operational realities appear quickly:{' '}
          <strong>alert storms</strong> (when one dead rack triggers dozens of cascading alerts) and{' '}
          <strong>cardinality explosions</strong> (when one careless developer attaches an unbounded
          ID to a metric label).
        </p>

        <p>
          Prometheus deliberately separates <strong>alert evaluation</strong> from{' '}
          <strong>notification delivery</strong>. Prometheus evaluates PromQL rules in{' '}
          <code className="font-mono text-sm">alert_rules.yml</code>, moves matching alerts from{' '}
          <em>Inactive</em> → <em>Pending</em> (waiting out the{' '}
          <code className="font-mono text-sm">for:</code> debounce window) → <em>Firing</em>, and
          forwards firing alerts to <strong>Alertmanager</strong>. Alertmanager then runs every
          firing alert through three noise-crushing filters: <strong>Grouping</strong>,{' '}
          <strong>Inhibition</strong>, and <strong>Silencing</strong>.
        </p>

        <p>
          Meanwhile, inside TSDB, every <em>unique combination</em> of metric name + label key/value
          pairs creates a brand-new time series in RAM and the inverted index. Cardinality is{' '}
          <strong>multiplicative</strong>: adding just one unbounded label like{' '}
          <code className="font-mono text-sm">user_id</code> or{' '}
          <code className="font-mono text-sm">trace_id</code> multiplies your active series count by
          50,000×–1,000,000× and crashes Prometheus instantly.
        </p>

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
        for: 2m               # Avoid flapping on 1 transient scrape failure
        labels:
          severity: critical
        annotations:
          summary: "Node {{ $labels.instance }} is unreachable"

      - alert: HighErrorRate
        expr: |
          sum by (service, rack) (rate(http_requests_total{status=~"5.."}[5m]))
            / sum by (service, rack) (rate(http_requests_total[5m])) > 0.05
        for: 5m
        labels:
          severity: warning
        annotations:
          summary: "{{ $labels.service }} 5xx error rate > 5%"`,
            },
            {
              label: 'alertmanager.yml',
              language: 'yaml',
              code: `route:
  receiver: 'oneuptime-oncall'
  group_by: ['cluster', 'rack']   # Collapse rack-wide storms into 1 bundle
  group_wait: 30s                 # Wait 30s to batch related alerts
  group_interval: 5m
  repeat_interval: 4h

inhibit_rules:
  # If NodeDown is firing on a rack, suppress downstream PodDown & HighErrorRate
  - source_matchers:
      - alertname="NodeDown"
    target_matchers:
      - alertname=~"PodDown|HighErrorRate"
    equal: ['cluster', 'rack']

receivers:
  - name: 'oneuptime-oncall'
    webhook_configs:
      - url: 'https://oneuptime.com/api/alertmanager/webhook'
        send_resolved: true`,
            },
          ]}
        />

        <QuickCheck
          question="An engineer adds user_id as a Prometheus label on http_requests_total to debug slow checkouts for VIP customers. Your app has 100,000 daily active users. What happens—and what is the right fix?"
          options={[
            'Prometheus automatically hashes user_id into 10 buckets so RAM stays flat.',
            'Active time series multiply by ~100,000×, bloating the Head Block & inverted index until Prometheus OOMKills; move user_id to OpenTelemetry Traces/Logs or attach trace_id as an Exemplar.',
            'Only Summary metrics are affected; Counters ignore label cardinality.',
            'Reducing scrape_interval from 15s to 5s resolves the memory spike.',
          ]}
          correctIndex={1}
          explanation="Every unique label tuple spawns a dedicated time series in memory and in the inverted postings index. High-cardinality fields like user_id, email, IP, or trace_id belong in logs, distributed traces, or Prometheus Exemplars—never metric labels!"
        />
      </ChapterSection>

      {/* =====================================================================
          CHAPTER 06: SCALING PROMETHEUS, REMOTE WRITE & OPENTELEMETRY
      ====================================================================== */}
      <ChapterSection
        id="scaling-otel"
        number="06"
        title="Scaling Prometheus: Recording Rules, Remote Write & OpenTelemetry"
        subtitle="Taking Prometheus from one local binary to multi-cluster, multi-year global observability without sacrificing reliability."
        difficulty="Advanced"
        readTime="5 min"
      >
        <p>
          A single Prometheus server is remarkably simple and resilient—deliberately avoiding
          distributed consensus like Raft so monitoring keeps working even when your network
          partitions. When you grow to dozens of clusters, heavy executive dashboards, or 1-year
          compliance retention, Prometheus scales cleanly through four complementary patterns:
        </p>

        <ConceptGrid
          cols={2}
          items={[
            {
              title: 'Recording Rules',
              badge: 'Fast Dashboards',
              description:
                'Pre-compute expensive PromQL aggregations (like cluster-wide p95 latency across 500 pods) every 15s and store the result as a brand-new lightweight metric. Dashboards drop from 12s load times to 8ms.',
            },
            {
              title: 'High Availability (HA) Pairs',
              badge: 'Zero Clustering',
              description:
                'Run two identical Prometheus servers scraping the exact same targets independently. Alertmanager deduplicates their duplicate alerts automatically—zero split-brain bugs!',
            },
            {
              title: 'Remote Write 2.0 & Long-Term Storage',
              badge: 'Multi-Year Scale',
              description:
                'Stream scraped samples out of Prometheus via HTTP remote_write into scalable backends (Thanos, Grafana Mimir, VictoriaMetrics, or OneUptime) for global queries and multi-year retention.',
            },
            {
              title: 'OpenTelemetry & Exemplars',
              badge: 'OTLP + Traces',
              description:
                'Enable --web.enable-otlp-receiver to ingest OpenTelemetry metrics natively—and attach trace_id Exemplars onto Histogram buckets so clicking a latency spike jumps straight into the exact slow distributed trace!',
            },
          ]}
        />

        <CodeBlock
          tabs={[
            {
              label: 'recording_rules.yml',
              language: 'yaml',
              code: `# Naming convention: level:metric:operations
groups:
  - name: api_slo_recordings
    interval: 15s
    rules:
      - record: job:http_requests:rate5m
        expr: sum by (job) (rate(http_requests_total[5m]))

      - record: job:http_errors:ratio_rate5m
        expr: |
          sum by (job) (rate(http_requests_total{status=~"5.."}[5m]))
            / job:http_requests:rate5m

      - record: job:http_request_duration_seconds:p95_5m
        expr: |
          histogram_quantile(
            0.95,
            sum by (le, job) (rate(http_request_duration_seconds_bucket[5m]))
          )`,
            },
            {
              label: 'prometheus-remote-write.yml',
              language: 'yaml',
              code: `global:
  scrape_interval: 15s
  external_labels:
    cluster: 'prod-us-east-1'
    replica: 'prom-a'     # Deduplicated with prom-b downstream

# Stream samples reliably using WAL-backed Remote Write queues
remote_write:
  - url: 'https://oneuptime.com/otlp/v1/metrics'
    queue_config:
      max_samples_per_send: 2000
      capacity: 10000
      max_shards: 20
    write_relabel_configs:
      # Drop noisy debug metrics before paying network egress
      - source_labels: [__name__]
        regex: 'go_gc_.*'
        action: drop`,
            },
            {
              label: 'otel-collector-prom.yaml',
              language: 'yaml',
              code: `# Modern hybrid pattern: OTel Collector scrapes Prometheus /metrics
# and exports unified OTLP metrics + traces + logs to OneUptime
receivers:
  prometheus:
    config:
      scrape_configs:
        - job_name: 'checkout-api'
          scrape_interval: 15s
          static_configs:
            - targets: ['checkout-api:8080']

processors:
  batch:
    timeout: 10s

exporters:
  otlphttp:
    endpoint: 'https://oneuptime.com/otlp'
    headers:
      x-oneuptime-token: '\${ONEUPTIME_TELEMETRY_TOKEN}'

service:
  pipelines:
    metrics:
      receivers: [prometheus]
      processors: [batch]
      exporters: [otlphttp]`,
            },
          ]}
        />

        <Callout type="takeaway" title="The Production Prometheus Checklist">
          <ul className="list-disc pl-5 space-y-1.5 mt-1">
            <li>
              <strong>Prefer Pull + Service Discovery</strong> with <code className="font-mono">scrape_interval: 15s</code> and alert on <code className="font-mono">up == 0</code> for <code className="font-mono">for: 2m</code>.
            </li>
            <li>
              <strong>Use Counters + Histograms</strong> for RED metrics—never average Summary quantiles across multiple pods.
            </li>
            <li>
              <strong>Keep rate() windows ≥ 4× scrape_interval</strong> (<code className="font-mono">[1m]</code> or <code className="font-mono">[5m]</code>) and always preserve <code className="font-mono">le</code> in <code className="font-mono">sum by (le)</code>.
            </li>
            <li>
              <strong>Guard Cardinality ruthlessly:</strong> keep metric labels strictly bounded and put <code className="font-mono">user_id</code> / <code className="font-mono">trace_id</code> into OpenTelemetry Logs, Traces, or Histogram Exemplars.
            </li>
            <li>
              <strong>Pair Alertmanager Grouping + Inhibition</strong> with Recording Rules and Remote Write / OTLP for calm on-call shifts and multi-year retention.
            </li>
          </ul>
        </Callout>
      </ChapterSection>
    </SiteLayout>
  );
}
