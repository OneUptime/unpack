import type { TopicMeta } from '../../content/types.ts';

export const prometheus: TopicMeta = {
  slug: 'prometheus',
  headline: 'Prometheus, unpacked.',
  next: ['observability', 'sre'],
  lessons: [
    {
      id: 'how-prometheus-works',
      title: 'How does Prometheus collect metrics?',
      short: 'The pull model',
      summary:
        'Prometheus visits each target’s /metrics page every few seconds, stores the numbers it finds as time series, and lets you query them.',
      level: 'Beginner',
      minutes: 7,
      keywords: ['scrape', 'pull model', '/metrics', 'exporter', 'target', 'service discovery'],
    },
    {
      id: 'metric-types',
      title: 'Counter, gauge or histogram — which one do I need?',
      short: 'Metric types',
      summary:
        'Counters only go up, gauges go up and down, and histograms sort observations into buckets so you can work out percentiles later.',
      level: 'Beginner',
      minutes: 8,
      keywords: ['counter', 'gauge', 'histogram', 'summary', 'buckets'],
    },
    {
      id: 'labels-and-series',
      title: 'What is a time series, and why do labels matter?',
      short: 'Labels & series',
      summary:
        'Every unique combination of metric name and labels is its own time series — which makes labels powerful, and also the easiest way to overload Prometheus.',
      level: 'Intermediate',
      minutes: 7,
      keywords: ['labels', 'time series', 'cardinality', 'exposition format'],
    },
    {
      id: 'instrumenting-your-app',
      title: 'How do you add metrics to your own code?',
      short: 'Instrumenting',
      summary:
        'A client library keeps metrics in your process; count requests and errors, time them with a histogram in seconds, and only use labels whose values you could list by hand.',
      level: 'Intermediate',
      minutes: 9,
      keywords: [
        'instrumentation',
        'client library',
        'RED method',
        'metric naming',
        'base units',
        'prom-client',
        'prometheus_client',
        'default metrics',
        'middleware',
        'promtool',
      ],
    },
    {
      id: 'promql',
      title: 'How do you ask questions with PromQL?',
      short: 'PromQL',
      summary:
        'PromQL selects series by label, turns counters into rates and aggregates them — rate(), sum by and histogram_quantile answer most real questions.',
      level: 'Intermediate',
      minutes: 9,
      keywords: ['promql', 'rate', 'sum by', 'histogram_quantile', 'range vector', 'instant vector'],
    },
    {
      id: 'alerting',
      title: 'How does Prometheus decide to wake someone up?',
      short: 'Alerting',
      summary:
        'Alert rules are PromQL conditions that must stay true for a while; Alertmanager then groups, deduplicates and routes them to people.',
      level: 'Intermediate',
      minutes: 7,
      keywords: ['alert rules', 'for', 'pending', 'firing', 'alertmanager', 'grouping', 'silences'],
    },
    {
      id: 'storage',
      title: 'How does Prometheus store millions of samples?',
      short: 'Storage',
      summary:
        'New samples land in memory and a write-ahead log, get packed into compressed two-hour blocks, and are merged and eventually deleted by retention.',
      level: 'Advanced',
      minutes: 7,
      keywords: ['tsdb', 'head block', 'wal', 'compaction', 'retention', 'chunks'],
    },
  ],
  outcomes: [
    'Explain how Prometheus pulls metrics by scraping each target’s `/metrics` page, and use `up` to see which targets it can’t reach.',
    'Choose between a counter, a gauge and a histogram for anything you measure, and query each one the right way.',
    'Predict how many time series a new label will create, and find the metrics whose cardinality is eating Prometheus’s memory.',
    'Write the PromQL behind most dashboards: request rates, error ratios and percentiles, with `rate()`, `sum by` and `histogram_quantile()`.',
    'Set up alert rules that page for real outages but not for short blips, and route, group and silence them with Alertmanager.',
    'Estimate the disk Prometheus needs from your series count and retention, and decide when to add a long-term store with `remote_write`.',
  ],
  glossary: [
    {
      term: 'Scrape',
      def: 'Prometheus fetching the `/metrics` page of a target, such as an app or an exporter, and storing every value on it with a timestamp. Most setups scrape each target every 15 to 60 seconds.',
      lesson: 'how-prometheus-works',
    },
    {
      term: 'Exporter',
      def: 'A small program that reads numbers from software you can’t change, such as Linux, a database or a load balancer, and serves them on `/metrics` in Prometheus’s format. `node_exporter` does this for a Linux machine.',
      lesson: 'how-prometheus-works',
    },
    {
      term: 'Counter',
      def: 'A number that only goes up, such as requests served or errors, and starts again from zero when the process restarts. By convention its name ends in `_total`, and you query it with `rate()`.',
      lesson: 'metric-types',
    },
    {
      term: 'Gauge',
      def: 'A reading of a current level that can go up and down, such as memory in use or jobs waiting in a queue. You graph its value as it is, never through `rate()`.',
      lesson: 'metric-types',
    },
    {
      term: 'Histogram',
      def: 'A set of counters, called buckets, that sort observations such as request durations by size. Each bucket counts everything at or below its bound, the `le` label, so percentiles can be estimated afterwards.',
      lesson: 'metric-types',
    },
    {
      term: 'Label',
      def: 'A key–value pair, such as `status="500"`, that splits one metric into separate series by method, status code, server and so on. Prometheus adds `job` and `instance` labels to everything it scrapes.',
      lesson: 'labels-and-series',
    },
    {
      term: 'Time series',
      def: 'One stream of timestamped samples, identified by a metric name plus an exact set of label values. Change any label value and you have a different series.',
      lesson: 'labels-and-series',
    },
    {
      term: 'Cardinality',
      def: 'The number of time series a metric produces across all its label combinations. Every series costs memory, so a single label holding user IDs can exhaust a server’s RAM.',
      lesson: 'labels-and-series',
    },
    {
      term: 'RED method',
      def: 'Three numbers to record for every service that handles requests: the Rate of requests, how many are Errors, and their Duration. One counter and one histogram cover all three.',
      lesson: 'instrumenting-your-app',
    },
    {
      term: 'Range vector',
      def: 'For each series, every sample inside a time window, written as a duration in square brackets, such as `[5m]`. Functions like `rate()` boil each window down to one value again.',
      lesson: 'promql',
    },
    {
      term: 'rate()',
      def: 'The PromQL function that turns a counter into its average per-second increase over a window, as in `rate(http_requests_total[5m])`. It treats any drop as a restart, not as negative traffic.',
      lesson: 'promql',
    },
    {
      term: 'Alert rule',
      def: 'A PromQL expression that returns the series in trouble, plus a `for` duration. The alert is pending while the expression is true, and fires once it has stayed true that long.',
      lesson: 'alerting',
    },
    {
      term: 'Alertmanager',
      def: 'The separate service that receives firing alerts from Prometheus and decides who hears about them. It groups, deduplicates, routes and silences them, then sends the page, chat message or email.',
      lesson: 'alerting',
    },
    {
      term: 'Head block',
      def: 'The in-memory part of Prometheus’s database, where new samples land, protected by a write-ahead log on disk. Every two hours its oldest data is written out as an immutable block.',
      lesson: 'storage',
    },
    {
      term: 'Retention',
      def: 'How long Prometheus keeps data before deleting it, a whole block at a time: 15 days by default. Set it with `--storage.tsdb.retention.time`, and cap disk use with `--storage.tsdb.retention.size`.',
      lesson: 'storage',
    },
    {
      term: 'remote_write',
      def: 'The setting that makes Prometheus stream every sample it collects to another system, such as Grafana Mimir, VictoriaMetrics or a hosted backend, for long-term storage or one view across many servers.',
      lesson: 'storage',
    },
  ],
  faq: [
    {
      q: 'Can I push metrics to Prometheus instead of having it scrape them?',
      a: 'Only through side doors, because pull is the design. A failed scrape tells Prometheus a target is down or unreachable (`up` drops to 0), while an app that pushes and then goes quiet could be idle or dead. Short batch jobs that exit before any scrape push their final numbers to the Pushgateway, which Prometheus scrapes. Prometheus can also accept pushed samples over `remote_write` or OTLP, once those receivers are switched on.',
    },
    {
      q: 'What is the difference between Prometheus and Grafana?',
      a: 'Prometheus collects and stores metrics, answers PromQL queries and evaluates alert rules. Grafana draws dashboards and stores no metrics of its own: it queries data sources, and Prometheus is one of the most common. Most teams run both, with Prometheus as the database and Grafana as the screen. Prometheus’s own web UI is fine for trying queries, but it isn’t built for dashboards.',
    },
    {
      q: 'Why is Prometheus using so much memory?',
      a: 'Usually because of too many time series, not too much traffic. Every unique combination of label values is its own series, and each active one costs memory, so a label holding user IDs, request IDs or raw URL paths can multiply a metric by thousands. Find the biggest metrics on the TSDB Status page or with `topk(10, count by (__name__) ({__name__=~".+"}))`, then drop or fix the offending label.',
    },
    {
      q: 'How do I get 95th or 99th percentile latency from Prometheus?',
      a: 'Expose durations as a histogram, not a summary: a summary’s percentiles can’t be combined across servers, but histogram buckets can. Then query `histogram_quantile(0.95, sum by (le) (rate(http_request_duration_seconds_bucket[5m])))`, using `0.99` for the 99th. Read it inside out: `rate()` gives each bucket’s per-second count, `sum by (le)` adds up the servers but keeps the bucket bounds, and `histogram_quantile()` estimates the value. Bucket bounds near your target make it sharper.',
    },
    {
      q: 'Why didn’t my Prometheus alert fire?',
      a: 'Usually because the condition didn’t stay true for the whole `for` duration: a rule with `for: 10m` stays pending through a seven-minute problem and never fires. The other classic is a missing series: `up == 0` can’t fire for a target that has vanished from service discovery, because then no `up` series exists at all. Add `absent(up{job="checkout"})` for jobs that must exist, and test rules with `promtool test rules` before you trust them.',
    },
    {
      q: 'How long does Prometheus keep data, and how do I keep it longer?',
      a: 'Fifteen days, by default. Raise it with `--storage.tsdb.retention.time` and budget disk as series ÷ scrape interval × retention × 1–2 bytes. For months or years of history, or one view across many servers, add a long-term store such as Thanos, Grafana Mimir or VictoriaMetrics, usually fed with `remote_write`. Prometheus keeps its local copy as well, so alerts keep working when the remote store is slow.',
    },
  ],
  cheatsheet: {
    title: 'PromQL you will reach for every week',
    items: [
      { cmd: 'up == 0', does: 'Targets Prometheus could not scrape' },
      { cmd: 'rate(http_requests_total[5m])', does: 'Requests per second, averaged over 5 minutes' },
      { cmd: 'sum by (status) (rate(http_requests_total[5m]))', does: 'Request rate split by status code' },
      { cmd: 'sum(rate(http_requests_total{status=~"5.."}[5m])) / sum(rate(http_requests_total[5m]))', does: 'Fraction of requests that fail' },
      { cmd: 'histogram_quantile(0.99, sum by (le) (rate(http_request_duration_seconds_bucket[5m])))', does: '99th percentile latency' },
      { cmd: 'increase(http_requests_total[1h])', does: 'How many requests arrived in the last hour' },
      { cmd: 'topk(5, sum by (pod) (rate(container_cpu_usage_seconds_total[5m])))', does: 'The five busiest pods' },
      { cmd: 'predict_linear(node_filesystem_avail_bytes[6h], 4 * 3600) < 0', does: 'Disks that will fill up within four hours' },
      { cmd: 'count by (__name__) ({__name__=~".+"})', does: 'Series per metric — find cardinality problems' },
      { cmd: 'absent(up{job="api"})', does: 'Alert when a job disappears entirely' },
    ],
  },
};
