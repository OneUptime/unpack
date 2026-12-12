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
      id: 'on-call',
      title: 'How do you run a humane on-call rotation?',
      short: 'On-call',
      summary:
        'Share the pager across enough people, route every alert to the team that owns it, escalate when nobody answers, and treat every page that didn’t need a human as a bug.',
      level: 'Intermediate',
      minutes: 8,
      keywords: ['on-call', 'rotation', 'escalation policy', 'follow the sun', 'alert routing', 'pager load', 'handoff'],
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
  outcomes: [
    'Define SLIs that measure what users feel, as good events ÷ valid events, and set SLOs that are stricter than any SLA you sign.',
    'Calculate the error budget any SLO leaves — about 43 minutes in 30 days at 99.9% — and agree what happens when it runs out.',
    'Design burn-rate alerts that page on fast burns, open tickets for slow ones, and stop firing minutes after the fix.',
    'Work out the availability your dependencies allow, and protect your service with redundancy, timeouts, retries with jitter, circuit breakers and fallbacks.',
    'Run the first hour of an incident: declare it, assign roles, mitigate before you debug, and keep the status page updated.',
    'Ship changes as canaries and behind feature flags, and write blameless postmortems that fix the system rather than blame a person.',
  ],
  glossary: [
    {
      term: 'SLI',
      def: 'Service level indicator: a measure of what users experience, almost always good events ÷ valid events, such as the share of checkouts that succeed in under 300 ms.',
      lesson: 'slis-and-slos',
    },
    {
      term: 'SLO',
      def: 'Service level objective: a target for an SLI over a time window, such as 99.9% of checkout requests being good over a rolling 30 days.',
      lesson: 'slis-and-slos',
    },
    {
      term: 'SLA',
      def: 'Service level agreement: a contract that promises customers a level of reliability, with a penalty, usually service credits, if you miss it. It is kept looser than the SLO, so the team hears the alarm first.',
      lesson: 'slis-and-slos',
    },
    {
      term: 'Error budget',
      def: 'The failure an SLO allows: 1 − SLO. At 99.9% over 30 days, that is 43 minutes 12 seconds of full outage, or 0.1% of all requests.',
      lesson: 'error-budgets',
    },
    {
      term: 'Error budget policy',
      def: 'An agreement, made before it’s needed, about what the team does as the budget runs low: smaller changes first, then only low-risk ones, then a freeze on feature releases once it is gone.',
      lesson: 'error-budgets',
    },
    {
      term: 'Burn rate',
      def: 'How fast you are spending the error budget: error rate ÷ (1 − SLO). At 1, the budget lasts exactly the window; at 14.4, a 30-day budget is gone in about two days.',
      lesson: 'burn-rate-alerts',
    },
    {
      term: 'Multiwindow burn-rate alert',
      def: 'A burn-rate alert that fires only while two windows both burn too fast: a long one, such as 1 hour, proves the problem is real; a short one, 1/12 as long, lets it stop soon after the fix.',
      lesson: 'burn-rate-alerts',
    },
    {
      term: 'Hard dependency',
      def: 'A dependency whose failure makes your request fail too, such as payments for checkout. A soft dependency, such as recommendations, can fail while the request still succeeds with less.',
      lesson: 'dependencies',
    },
    {
      term: 'Circuit breaker',
      def: 'A guard around calls to a dependency. After repeated failures it opens and calls fail fast instead of waiting; after a pause it lets a few trial calls through and closes once they succeed.',
      lesson: 'dependencies',
    },
    {
      term: 'Idempotency key',
      def: 'A unique ID sent with a request so the server can recognise a repeat and do the work only once. It is what makes retrying a write, such as a payment, safe.',
      lesson: 'dependencies',
    },
    {
      term: 'Escalation policy',
      def: 'The rule for who is paged next when the person on call doesn’t acknowledge in time, usually the secondary and then a team lead, so a missed page still reaches a human.',
      lesson: 'on-call',
    },
    {
      term: 'Incident commander',
      def: 'The person who coordinates an incident: sets priorities, delegates and keeps the big picture, but doesn’t debug. Whoever responds first holds the role until they hand it over.',
      lesson: 'incident-response',
    },
    {
      term: 'Mitigation',
      def: 'Stopping the harm to users before you know the cause, for example by rolling back, failing over or switching off a feature flag. The root cause can wait until users are fine.',
      lesson: 'incident-response',
    },
    {
      term: 'Canary release',
      def: 'Sending a small slice of traffic, such as 1%, to a new version while everyone else stays on the old one. An automated check compares the two and rolls back if the new version does worse.',
      lesson: 'safe-releases',
    },
    {
      term: 'Feature flag',
      def: 'An `if` statement you can flip without deploying. New code ships switched off and is turned on later for chosen users, so deploying and releasing become separate decisions.',
      lesson: 'safe-releases',
    },
    {
      term: 'Blameless postmortem',
      def: 'A written review of an incident that asks why each action made sense at the time instead of who is to blame, and lists the contributing factors that let one slip reach users.',
      lesson: 'postmortems',
    },
  ],
  faq: [
    {
      q: 'What is the difference between an SLI, an SLO and an SLA?',
      a: 'An SLI measures what users experience, usually as good events ÷ valid events, such as the share of checkouts that succeed in under 300 ms. An SLO is your target for it over a window, such as 99.9% over 30 days. An SLA is a contract with customers that costs money, usually service credits, if you miss it. Keep it looser than the SLO, so the team is warned long before anyone owes money.',
    },
    {
      q: 'How much downtime does 99.9% uptime allow?',
      a: 'About 43 minutes in 30 days (43 min 12 s), or about 8 hours 46 minutes a year. Each extra nine divides that by ten: 99.99% allows about 4 minutes 19 seconds in 30 days, too short for a person to notice and fix most problems, and 99.999% about 26 seconds. Partial failures count in proportion, so 5% of requests failing for an hour costs the same as 3 minutes of full outage.',
    },
    {
      q: 'What is the difference between SRE and DevOps?',
      a: 'DevOps is a broad culture in which the people who build software also share responsibility for running it, without one fixed set of practices. SRE is a specific way to do that, started at Google: engineers treat operations as a software problem, and SLOs and error budgets decide when to ship and when to fix reliability. Google describes SRE as one implementation of DevOps, so the two fit together rather than compete.',
    },
    {
      q: 'Should my SLO be 100%?',
      a: 'No. Nothing reaches 100%, and each extra nine costs far more than the last: more redundancy, slower releases, more people on call. Users rarely notice the difference between 99.99% and 100% anyway, because their own Wi-Fi and phones fail far more often. Set the SLO where users are happy, not at last quarter’s lucky best, and treat the gap as an error budget to spend on shipping.',
    },
    {
      q: 'Why not just page when more than 1% of requests fail?',
      a: 'Because a fixed threshold gets both kinds of problem wrong. With a 99.9% SLO, a five-minute blip at 2% uses about 0.2% of a 30-day error budget and isn’t worth waking anyone for, while a steady 0.5% never trips the alert yet empties the budget in six days. Burn-rate alerts measure how fast the budget is going instead: they page on fast burns and open tickets for slow ones.',
    },
    {
      q: 'What is a blameless postmortem?',
      a: 'It is a written review of an incident that asks why each action made sense at the time, not who made the mistake, and looks for the weak spots that let one slip reach users. It doesn’t remove accountability: every action item still gets an owner and a due date. It removes punishment for honest mistakes, because people who expect blame leave out the details you need to fix the system.',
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
      { cmd: 'on call ≤ 25% of the time = 8 people at one site', does: 'Minimum for a weekly primary + secondary rotation' },
      { cmd: '≤ 2 incidents per 12-hour shift, median 0', does: 'A pager load people can sustain' },
    ],
  },
};
