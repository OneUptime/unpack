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
      { cmd: 'docker run -p 4317:4317 -p 4318:4318 otel/opentelemetry-collector-contrib', does: 'Run a Collector locally' },
      { cmd: 'traceparent: 00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01', does: 'The header that carries trace context between services' },
    ],
  },
};
