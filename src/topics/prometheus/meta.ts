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
