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
      { cmd: 'Every page: urgent · actionable · real', does: 'If an alert fails one of these, it should not wake anyone' },
    ],
  },
};
