import type { TopicMeta } from '../../content/types.ts';

export const observability: TopicMeta = {
  slug: 'observability',
  headline: 'Observability, unpacked.',
  next: ['sre', 'opentelemetry'],
  lessons: [
    {
      id: 'monitoring-vs-observability',
      title: 'What is the difference between monitoring and observability?',
      short: 'Why observability',
      summary:
        'Monitoring tells you when something you predicted goes wrong; observability lets you ask new questions about problems you never predicted.',
      level: 'Beginner',
      minutes: 6,
      keywords: ['monitoring', 'unknown unknowns', 'dashboards', 'debugging'],
    },
    {
      id: 'signals',
      title: 'Logs, metrics, traces — which one tells you what?',
      short: 'The signals',
      summary:
        'Metrics tell you something is wrong, traces tell you where, and logs tell you why — linking them is what makes debugging fast.',
      level: 'Beginner',
      minutes: 8,
      keywords: ['logs', 'metrics', 'traces', 'profiles', 'correlation', 'trace id'],
    },
    {
      id: 'percentiles',
      title: 'Why are averages lying to you?',
      short: 'Percentiles',
      summary:
        'An average hides your slowest requests; percentiles like p95 and p99 show what your unluckiest users actually experience.',
      level: 'Beginner',
      minutes: 7,
      keywords: ['p99', 'p95', 'median', 'latency', 'long tail', 'histogram'],
    },
    {
      id: 'golden-signals',
      title: 'What should you measure first?',
      short: 'Golden signals',
      summary:
        'Latency, traffic, errors and saturation cover most problems; RED applies them to services and USE applies them to resources.',
      level: 'Intermediate',
      minutes: 7,
      keywords: ['four golden signals', 'red method', 'use method', 'saturation', 'dashboards'],
    },
    {
      id: 'cardinality',
      title: 'Why can’t I just add user_id to my metrics?',
      short: 'Cardinality',
      summary:
        'Every unique label value creates a new time series; high-cardinality detail belongs in traces and wide events, not in metric labels.',
      level: 'Intermediate',
      minutes: 7,
      keywords: ['cardinality', 'labels', 'wide events', 'structured logs', 'cost'],
    },
    {
      id: 'alerting',
      title: 'How do you alert without burning out your team?',
      short: 'Calm alerting',
      summary:
        'Alert on symptoms users feel, not on every possible cause; every page should be urgent, actionable and rare.',
      level: 'Advanced',
      minutes: 7,
      keywords: ['alert fatigue', 'symptom-based alerting', 'paging', 'runbooks', 'noise'],
    },
    {
      id: 'investigating-the-unknown',
      title: 'How do you debug a problem you’ve never seen before?',
      short: 'Investigating',
      summary:
        'Start from the symptom, compare the requests that have it with the ones that don’t until you find what they share, then follow one example trace to its logs to see why.',
      level: 'Advanced',
      minutes: 9,
      keywords: ['debugging', 'core analysis loop', 'high cardinality', 'baseline', 'exemplars', 'incident investigation', 'unknown unknowns'],
    },
  ],
  outcomes: [
    'Explain how monitoring differs from observability, and why per-request attributes let you answer questions nobody thought to ask.',
    'Use metrics to spot a problem, traces to locate it and logs to explain it, then link all three with one trace ID.',
    'Judge latency by p50, p95 and p99 instead of the average, and merge histogram buckets — never percentiles — across servers.',
    'Build a first dashboard from the four golden signals, with RED for each service and USE for the resources it depends on.',
    'Calculate how many time series a metric’s labels will create, and move high-cardinality details such as user IDs into traces and wide events.',
    'Design alerts that page only on symptoms users feel, tuned with thresholds and `for` durations so every page is urgent, actionable and real.',
  ],
  glossary: [
    {
      term: 'Observability',
      def: 'The ability to answer new questions about a running system from the data it already sends out, without shipping new code. Monitoring, by contrast, checks numbers chosen in advance.',
      lesson: 'monitoring-vs-observability',
    },
    {
      term: 'Attribute',
      def: 'A key–value detail attached to an event or span, such as `region=eu-west` or `app_version=5.2.0`. Also called a tag, field or dimension; attributes let you slice data after the fact.',
      lesson: 'monitoring-vs-observability',
    },
    {
      term: 'Metric',
      def: 'A number measured over time, such as requests per second or p99 latency. It summarises many events, so it stays cheap at any traffic but can’t show which requests were affected.',
      lesson: 'signals',
    },
    {
      term: 'Trace',
      def: 'The path of one request through every service it touches, recorded as a tree of spans: timed pieces of work such as an HTTP call or a database query.',
      lesson: 'signals',
    },
    {
      term: 'Trace ID',
      def: 'A random 128-bit ID shared by every span of one request and passed between services in the `traceparent` header. Written into log lines and kept on metrics as exemplars, it ties the signals together.',
      lesson: 'signals',
    },
    {
      term: 'Structured log',
      def: 'A log line written as JSON or key=value pairs with consistent field names, such as `trace_id` and `user_id`, so you can filter, group and join on any field instead of searching free text.',
      lesson: 'signals',
    },
    {
      term: 'Percentile',
      def: 'The value below which a given share of measurements fall. A p99 latency of 2 s means 99% of requests finished within 2 s; p50, the median, is the typical request.',
      lesson: 'percentiles',
    },
    {
      term: 'Histogram',
      def: 'Counts of measurements per range, or bucket, such as 0–100 ms and 100–250 ms. Counts from many servers add up correctly, so you can compute one percentile for the whole service.',
      lesson: 'percentiles',
    },
    {
      term: 'Four golden signals',
      def: 'Latency, traffic, errors and saturation: the four things Google’s SRE book says to measure first on any user-facing service. Together they catch most problems users can feel.',
      lesson: 'golden-signals',
    },
    {
      term: 'RED and USE',
      def: 'Two checklists that turn the golden signals into a routine. RED (rate, errors, duration) is for anything that serves requests; USE (utilisation, saturation, errors) is for the resources underneath, such as CPU, memory, disks and connection pools.',
      lesson: 'golden-signals',
    },
    {
      term: 'Saturation',
      def: 'How full a service is, measured on whatever runs out first: CPU, memory, threads, a connection pool or a queue. It rises before latency and errors do, which makes it the early warning.',
      lesson: 'golden-signals',
    },
    {
      term: 'Time series',
      def: 'One stream of values over time, identified by a metric name plus one exact set of label values. Change any label value and you get a different series, stored and indexed on its own.',
      lesson: 'cardinality',
    },
    {
      term: 'Cardinality',
      def: 'The number of distinct values a label can take. Multiply the cardinalities of a metric’s labels to get its worst-case number of series: 4 methods × 5 statuses × 25 routes = 500.',
      lesson: 'cardinality',
    },
    {
      term: 'Wide event',
      def: 'One structured record per request, or per span, with dozens of attributes such as user, customer, region and app version. Its cost grows with traffic, not with how many distinct values there are.',
      lesson: 'cardinality',
    },
    {
      term: 'Page',
      def: 'An alert that interrupts a person right away, by phone call, push notification or SMS, at any hour. It should fire only when users are hurting now and a human needs to act.',
      lesson: 'alerting',
    },
    {
      term: 'Core analysis loop',
      def: 'A repeatable way to debug from data: select the requests that look wrong, compare them with the rest on every attribute, narrow down to what differs, and repeat until you reach a cause.',
      lesson: 'investigating-the-unknown',
    },
  ],
  faq: [
    {
      q: 'Is observability just monitoring with a new name?',
      a: 'No. Monitoring watches numbers you chose in advance, like the error rate, and alerts when one crosses a line, so it catches the failures you predicted. Observability is being able to answer new questions from the data your system already sends, such as which customers are slow and what they share, without shipping new code. You need both: monitoring tells you that something is wrong, and rich, sliceable data tells you who is affected and why.',
    },
    {
      q: 'What is the difference between logs, metrics and traces?',
      a: 'Metrics tell you something is wrong, traces tell you where, and logs tell you why. A metric is a number over time, such as requests per second, and costs the same at any traffic. A trace follows one request through every service as a tree of timed spans. A log is a record of one event, written by your code, ideally as structured JSON that carries the trace ID so you can jump between all three.',
    },
    {
      q: 'Should I track average latency or p99?',
      a: 'Track percentiles, not the average. An average blends fast and slow requests into one number that describes almost nobody, and it hides the slow tail users remember. Use p50 for the typical request and p95 or p99 for your unluckiest users: at 1,000 requests a minute, the slowest 1% is ten requests every minute. And never average percentiles across servers; add up histogram buckets, then compute the percentile once.',
    },
    {
      q: 'What is the difference between OpenTelemetry and Prometheus?',
      a: 'They do different jobs, and many teams use both. OpenTelemetry is an open standard, with libraries for most languages, for producing traces, metrics and logs and sending them to any compatible backend; it doesn’t store or graph anything itself. Prometheus is a metrics system: it collects metrics from your services, stores them as time series and lets you query them with PromQL. A common setup instruments code with OpenTelemetry and sends its metrics to Prometheus.',
    },
    {
      q: 'Why can’t I put user IDs in my metric labels?',
      a: 'Because every combination of label values is its own time series, and labels multiply. Add a `user_id` label to a metric with 120 series and 5,000 users can turn it into 600,000, each using memory whether anyone queries it or not, which slows dashboards and, on many hosted services, raises the bill. Keep labels small and bounded, like method, status and route template, and put IDs on span attributes or wide events instead.',
    },
    {
      q: 'What should I alert on?',
      a: 'Page on symptoms users feel right now, such as failing checkouts or slow page loads, because one symptom alert catches every cause, including ones nobody predicted. Causes like a busy CPU, a restarted pod or a slowly filling disk often affect nobody, so they belong in tickets and dashboards. Add a `for` duration so short blips don’t page, and review every page weekly: if it needed no action, change the alert.',
    },
  ],
  cheatsheet: {
    title: 'Rules of thumb worth memorising',
    items: [
      { cmd: 'Latency · Traffic · Errors · Saturation', does: 'The four golden signals — watch these first' },
      { cmd: 'RED = Rate, Errors, Duration', does: 'For every service: how busy, how broken, how slow' },
      { cmd: 'USE = Utilization, Saturation, Errors', does: 'For every resource: CPU, memory, disk, network' },
      { cmd: 'p50 · p95 · p99', does: 'Typical, slow and worst-case experience — never just the average' },
      { cmd: 'series = metric × every label value combination', does: 'Why one unbounded label can explode your bill' },
      { cmd: 'trace_id in every log line', does: 'So you can jump from a log to the request that wrote it' },
      { cmd: 'Alert on symptoms, investigate causes', does: 'Page for user pain; graph everything else' },
      { cmd: 'Compare bad requests with the rest', does: 'A value is a clue only if its share differs between the two groups' },
      { cmd: 'Every page: urgent · actionable · real', does: 'If an alert fails one of these, it should not wake anyone' },
    ],
  },
};
