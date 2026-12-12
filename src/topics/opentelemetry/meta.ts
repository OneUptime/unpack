import type { TopicMeta } from '../../content/types.ts';

export const opentelemetry: TopicMeta = {
  slug: 'opentelemetry',
  headline: 'OpenTelemetry, unpacked.',
  next: ['prometheus', 'observability'],
  lessons: [
    {
      id: 'what-is-opentelemetry',
      title: 'What is OpenTelemetry, and why does everyone use it?',
      short: 'Why OpenTelemetry',
      summary:
        'OpenTelemetry is one open standard for producing traces, metrics and logs, so you instrument your code once and send the data anywhere.',
      level: 'Beginner',
      minutes: 6,
      keywords: ['otel', 'vendor neutral', 'otlp', 'sdk', 'api', 'telemetry'],
    },
    {
      id: 'traces-and-spans',
      title: 'What is a trace?',
      short: 'Traces & spans',
      summary:
        'A trace is the story of one request: a tree of timed spans, one for each piece of work, that shows exactly where the time went.',
      level: 'Beginner',
      minutes: 7,
      keywords: ['span', 'trace id', 'parent span', 'waterfall', 'attributes', 'events'],
    },
    {
      id: 'context-propagation',
      title: 'How does a trace follow a request across services?',
      short: 'Context propagation',
      summary:
        'Each service passes the trace ID and its own span ID to the next one in a traceparent header, so every span joins the same trace.',
      level: 'Intermediate',
      minutes: 7,
      keywords: ['traceparent', 'w3c trace context', 'baggage', 'broken trace', 'propagator'],
    },
    {
      id: 'instrumentation',
      title: 'How do you get telemetry out of your code?',
      short: 'Instrumentation',
      summary:
        'Auto-instrumentation captures common libraries with no code changes; manual spans and attributes add the business details only you know.',
      level: 'Intermediate',
      minutes: 7,
      keywords: ['auto-instrumentation', 'manual instrumentation', 'semantic conventions', 'resource attributes'],
    },
    {
      id: 'metrics-and-logs',
      title: 'How do metrics and logs fit into OpenTelemetry?',
      short: 'Metrics & logs',
      summary:
        'The SDK adds up metric measurements in memory before exporting them, and a bridge turns the log lines you already write into records stamped with the current trace ID.',
      level: 'Intermediate',
      minutes: 8,
      keywords: ['meter', 'counter', 'histogram', 'gauge', 'aggregation', 'logs bridge', 'log correlation', 'exemplars'],
    },
    {
      id: 'collector',
      title: 'What does the OpenTelemetry Collector do?',
      short: 'The Collector',
      summary:
        'The Collector receives telemetry, processes it — batching, filtering, redacting — and exports it to one or more backends, all configured in YAML.',
      level: 'Intermediate',
      minutes: 8,
      keywords: ['receivers', 'processors', 'exporters', 'pipeline', 'agent', 'gateway'],
    },
    {
      id: 'sampling',
      title: 'How do you keep the useful traces without paying for all of them?',
      short: 'Sampling',
      summary:
        'Head sampling decides up front and is cheap; tail sampling waits for the whole trace so it can keep every error and every slow request.',
      level: 'Advanced',
      minutes: 7,
      keywords: ['head sampling', 'tail sampling', 'probabilistic', 'cost', 'parentbased'],
    },
  ],
  outcomes: [
    'Explain what OpenTelemetry is made of — the API, SDKs, OTLP and the Collector — and what it deliberately leaves to a backend.',
    'Read a trace waterfall to find the slow call, the staircase of repeated calls, and the critical path that sets the total time.',
    'Decode a `traceparent` header, and find the queue, proxy or thread pool that silently splits one trace into two.',
    'Turn on zero-code instrumentation in Node.js, Python or Java, then add the manual spans and attributes that only your code knows about.',
    'Configure a Collector pipeline of receivers, processors and exporters that drops noise, redacts personal data and sends the rest to any backend.',
    'Choose between head and tail sampling, and keep every error and slow request while storing only a fraction of normal traces.',
  ],
  glossary: [
    {
      term: 'Telemetry',
      def: 'Data a program emits about its own behaviour while it runs: how long requests took, which calls they made, what went wrong. OpenTelemetry handles three kinds, called signals: traces, metrics and logs.',
      lesson: 'what-is-opentelemetry',
    },
    {
      term: 'API',
      def: 'The thin set of interfaces that code calls to record telemetry, such as `startSpan` or `counter.add`. With no SDK installed every call does nothing, so libraries can depend on it safely.',
      lesson: 'what-is-opentelemetry',
    },
    {
      term: 'SDK',
      def: 'The implementation an application installs once, at startup. It turns API calls into real spans, metrics and logs, decides which to keep, batches them and hands them to an exporter.',
      lesson: 'what-is-opentelemetry',
    },
    {
      term: 'OTLP',
      def: 'The OpenTelemetry Protocol: one wire format for traces, metrics and logs, sent over gRPC on port 4317 or HTTP on port 4318. The Collector and many backends accept it directly.',
      lesson: 'what-is-opentelemetry',
    },
    {
      term: 'Span',
      def: 'One timed piece of work, such as handling a request or running a query, with a name, start and end times, attributes and a status. Every span except the first records its parent.',
      lesson: 'traces-and-spans',
    },
    {
      term: 'Trace',
      def: 'Every span created for one request, across every service it touched. The spans share one trace ID, and their parent links form a tree, drawn on a timeline as a waterfall.',
      lesson: 'traces-and-spans',
    },
    {
      term: 'Context propagation',
      def: 'Passing the trace ID, the current span ID and the trace flags along with every call, so the next service’s spans join the same trace instead of starting a new one.',
      lesson: 'context-propagation',
    },
    {
      term: 'traceparent',
      def: 'The W3C Trace Context header that carries trace context between services: a version, the 16-byte trace ID, the caller’s 8-byte span ID and flags such as “sampled”, separated by dashes.',
      lesson: 'context-propagation',
    },
    {
      term: 'Baggage',
      def: 'Your own key–value pairs, such as `tenant.id=acme`, carried in a second W3C header to every service downstream. They travel in plain text, even to third-party APIs, so keep secrets and personal data out.',
      lesson: 'context-propagation',
    },
    {
      term: 'Zero-code instrumentation',
      def: 'Also called auto-instrumentation: an agent or startup hook that wraps well-known libraries, such as web frameworks, HTTP clients and database drivers, so every call through them becomes a span with no code changes.',
      lesson: 'instrumentation',
    },
    {
      term: 'Semantic conventions',
      def: 'OpenTelemetry’s agreed names for attributes, such as `http.request.method` or `service.name`, so a Java service and a Python service describe the same thing the same way and backends know what each field means.',
      lesson: 'instrumentation',
    },
    {
      term: 'Resource',
      def: 'Attributes that describe the process producing the telemetry, such as `service.name`, `service.version` and the deployment environment. The SDK attaches them to every span, metric and log the process emits.',
      lesson: 'instrumentation',
    },
    {
      term: 'Exemplar',
      def: 'A sample measurement kept with a metric data point, carrying the trace ID of the request it came from, so you can jump from a spike on a chart to a trace that caused it.',
      lesson: 'metrics-and-logs',
    },
    {
      term: 'Log record',
      def: 'OpenTelemetry’s shape for one log entry: timestamp, severity, body and attributes, plus the trace and span IDs and the resource of the code that wrote it.',
      lesson: 'metrics-and-logs',
    },
    {
      term: 'Collector',
      def: 'A separate program that receives telemetry, processes it and exports it to one or more backends. Its receivers, processors and exporters are wired into pipelines in a single YAML file.',
      lesson: 'collector',
    },
    {
      term: 'Head sampling',
      def: 'Deciding whether to keep a trace when it starts, at the root span, from its trace ID. It’s cheap, but blind: requests that will fail are dropped as often as any other.',
      lesson: 'sampling',
    },
    {
      term: 'Tail sampling',
      def: 'Deciding after a trace is complete, in a Collector, so rules can keep every error and slow request. Every span of a trace must reach the same Collector and wait in memory until then.',
      lesson: 'sampling',
    },
  ],
  faq: [
    {
      q: 'Is OpenTelemetry a monitoring tool?',
      a: 'Not on its own. It produces telemetry and moves it — APIs, SDKs, instrumentation, the OTLP protocol and the Collector — but has no database, dashboards or alerts. For those you choose a backend: Jaeger or Grafana Tempo for traces, Prometheus for metrics, or a platform that takes all three signals. Because the instrumentation is standard, switching backends later is a configuration change.',
    },
    {
      q: 'Is OpenTelemetry a replacement for Prometheus?',
      a: 'No. They do different jobs and work well together. Prometheus is a backend that scrapes, stores and queries metrics and evaluates alerts; OpenTelemetry produces and moves telemetry, traces and logs included, and stores nothing. An OpenTelemetry SDK can expose metrics for Prometheus to scrape, the Collector can scrape Prometheus endpoints, and recent Prometheus versions can receive OTLP metrics directly once that receiver is switched on.',
    },
    {
      q: 'Why is my trace split into several short traces?',
      a: 'Because some hop dropped the trace context. A service joins a trace only if the incoming request carries a `traceparent` header, and queues, scheduled jobs, home-grown RPC and header-stripping proxies all break the chain silently. Use instrumentation for your queue client, or inject the context into message headers and extract it on the consumer side. Also check that neighbouring services agree on one header format, such as W3C or B3.',
    },
    {
      q: 'How do I add OpenTelemetry to an app without changing its code?',
      a: 'Use zero-code instrumentation. With the agent or packages for your language installed, start Java with `-javaagent:opentelemetry-javaagent.jar`, Python under `opentelemetry-instrument`, or Node.js with `--require @opentelemetry/auto-instrumentations-node/register`. Set `OTEL_SERVICE_NAME` and `OTEL_EXPORTER_OTLP_ENDPOINT`, and calls through well-known libraries, such as incoming requests, database queries and outgoing HTTP, become spans. Add manual spans later, where the waterfall shows gaps.',
    },
    {
      q: 'Do I need the OpenTelemetry Collector, or can I send data straight to my backend?',
      a: 'You can export straight from each SDK, and for a small setup that is fine. A Collector pays off as you grow: apps hand off data quickly to a nearby process, while retries, batching, redaction, sampling and backend credentials move into one config file you can change without redeploying a service. OpenTelemetry’s tail sampling also runs in a Collector, so you need one for that.',
    },
    {
      q: 'Will sampling traces make me miss errors?',
      a: 'With head sampling, yes: the decision is made when a request starts, before anyone knows it will fail, so errors are dropped at the same rate as everything else. Tail sampling in a Collector waits for each trace to finish, so it can keep every error and slow request plus a few percent of the rest. Either way, count requests and errors with metrics, which OpenTelemetry doesn’t sample.',
    },
  ],
  cheatsheet: {
    title: 'Setting up OpenTelemetry in practice',
    items: [
      { cmd: 'export OTEL_SERVICE_NAME=checkout', does: 'Name the service every signal comes from' },
      { cmd: 'export OTEL_EXPORTER_OTLP_ENDPOINT=http://localhost:4318', does: 'Where to send telemetry (OTLP over HTTP)' },
      { cmd: 'export OTEL_RESOURCE_ATTRIBUTES=deployment.environment.name=production,service.version=1.4.2', does: 'Attach environment and version to everything' },
      { cmd: 'node --require @opentelemetry/auto-instrumentations-node/register app.js', does: 'Auto-instrument a Node.js app with no code changes' },
      { cmd: 'opentelemetry-instrument python app.py', does: 'Auto-instrument a Python app' },
      { cmd: 'java -javaagent:opentelemetry-javaagent.jar -jar app.jar', does: 'Auto-instrument a Java app' },
      { cmd: 'export OTEL_TRACES_SAMPLER=parentbased_traceidratio OTEL_TRACES_SAMPLER_ARG=0.1', does: 'Keep about 10% of new traces, respecting the caller’s decision' },
      { cmd: 'export OTEL_METRIC_EXPORT_INTERVAL=15000', does: 'Export metrics every 15 s instead of the default 60 s' },
      { cmd: 'export OTEL_LOGS_EXPORTER=otlp', does: 'Export log records over OTLP, next to traces and metrics' },
      { cmd: 'docker run -p 4317:4317 -p 4318:4318 otel/opentelemetry-collector-contrib', does: 'Run a Collector locally' },
      { cmd: 'traceparent: 00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01', does: 'The header that carries trace context between services' },
    ],
  },
};
