import type { TopicMeta } from '../../content/types.ts';

export const sre: TopicMeta = {
  slug: 'sre',
  headline: 'SRE, unpacked.',
  next: ['observability', 'mcp'],
  lessons: [
    {
      id: 'slis-and-slos',
      title: 'How do you measure reliability?',
      short: 'SLIs & SLOs',
      summary:
        'An SLI measures what users experience, an SLO sets a target for it, and an SLA is a promise with consequences if you miss it.',
      level: 'Beginner',
      minutes: 7,
      keywords: ['sli', 'slo', 'sla', 'availability', 'good events', 'reliability target'],
    },
    {
      id: 'error-budgets',
      title: 'How much downtime is 99.9%?',
      short: 'Error budgets',
      summary:
        'Any SLO below 100% leaves an error budget — a precise amount of allowed failure you can spend on shipping faster.',
      level: 'Beginner',
      minutes: 7,
      keywords: ['error budget', 'nines', 'downtime', 'release velocity', 'budget policy'],
    },
    {
      id: 'burn-rate-alerts',
      title: 'When should an SLO page someone?',
      short: 'Burn-rate alerts',
      summary:
        'Burn rate measures how fast you are spending the error budget; alerting on fast and sustained burns catches real problems without noise.',
      level: 'Intermediate',
      minutes: 8,
      keywords: ['burn rate', 'multi-window', 'multi-burn-rate', 'alerting', 'paging'],
    },
    {
      id: 'dependencies',
      title: 'Why do more dependencies mean less reliability?',
      short: 'Dependency math',
      summary:
        'Availability multiplies across things you call one after another, so five 99.9% services in a row give you only about 99.5%.',
      level: 'Intermediate',
      minutes: 6,
      keywords: ['availability math', 'serial', 'parallel', 'redundancy', 'critical path'],
    },
    {
      id: 'incident-response',
      title: 'What happens in the first hour of an incident?',
      short: 'Incidents',
      summary:
        'Clear roles, one place to talk and a habit of mitigating first turn a chaotic outage into a calm, coordinated response.',
      level: 'Intermediate',
      minutes: 8,
      keywords: ['incident commander', 'severity', 'mitigation', 'status page', 'on-call'],
    },
    {
      id: 'safe-releases',
      title: 'How do you ship changes without breaking things?',
      short: 'Safe releases',
      summary:
        'Canary releases expose a new version to a small slice of traffic first, and automatic rollback stops a bad change before most users see it.',
      level: 'Advanced',
      minutes: 7,
      keywords: ['canary', 'progressive delivery', 'feature flags', 'rollback', 'blue green'],
    },
    {
      id: 'postmortems',
      title: 'How do teams learn from failure?',
      short: 'Postmortems',
      summary:
        'A blameless postmortem looks for the conditions that let a mistake become an outage, and turns them into fixes that stop it happening again.',
      level: 'Advanced',
      minutes: 6,
      keywords: ['blameless', 'postmortem', 'root cause', 'contributing factors', 'action items'],
    },
  ],
  cheatsheet: {
    title: 'The numbers and formulas behind SRE',
    items: [
      { cmd: 'SLI = good events ÷ valid events', does: 'Reliability measured the way users feel it' },
      { cmd: 'error budget = 1 − SLO', does: 'The failure you are allowed to spend' },
      { cmd: '99.9% over 30 days = 43 min 12 s', does: 'Three nines of downtime per month' },
      { cmd: '99.99% over 30 days = 4 min 19 s', does: 'Four nines of downtime per month' },
      { cmd: 'burn rate = error rate ÷ (1 − SLO)', does: '1 means you will spend the budget exactly on time' },
      { cmd: 'page when burn rate > 14.4 over 1 h (and 5 min)', does: 'Spending 2% of a month’s budget in an hour' },
      { cmd: 'serial availability = A × B × C', does: 'Every dependency in the path lowers the total' },
      { cmd: 'redundant availability = 1 − (1 − A) × (1 − B)', does: 'Two copies fail only if both fail' },
      { cmd: 'Mitigate first, fix later', does: 'Stop the bleeding before hunting for the root cause' },
    ],
  },
};
