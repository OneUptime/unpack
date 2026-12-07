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
import { BurnRateAlertLab } from './BurnRateAlertLab';
import { CanaryDeploymentLab } from './CanaryDeploymentLab';
import { DependencyMathExplorer } from './DependencyMathExplorer';
import { HeroErrorBudgetWidget } from './HeroErrorBudgetWidget';
import { IncidentCommandLab } from './IncidentCommandLab';
import { OnCallEscalationLab } from './OnCallEscalationLab';
import { PostmortemFiveWhysLab } from './PostmortemFiveWhysLab';
import { SloErrorBudgetLab } from './SloErrorBudgetLab';

const CHAPTERS: ChapterMeta[] = [
  {
    id: 'what-is-sre',
    number: '01',
    title: 'What Is SRE? Reliability & Error Budgets',
    difficulty: 'Beginner',
    readTime: '6 min',
  },
  {
    id: 'slis-and-burn-rates',
    number: '02',
    title: 'SLIs & Multi-Window Burn-Rate Alerting',
    difficulty: 'Beginner',
    readTime: '7 min',
  },
  {
    id: 'incident-command',
    number: '03',
    title: 'Incident Command & Lifecycle Under Pressure',
    difficulty: 'Intermediate',
    readTime: '6 min',
  },
  {
    id: 'sustainable-on-call',
    number: '04',
    title: 'Sustainable On-Call & Escalation Policies',
    difficulty: 'Intermediate',
    readTime: '6 min',
  },
  {
    id: 'safe-deployments',
    number: '05',
    title: 'Safe Deployments & Canary Rollbacks',
    difficulty: 'Intermediate',
    readTime: '6 min',
  },
  {
    id: 'blameless-postmortems',
    number: '06',
    title: 'Blameless Postmortems & Toil Elimination',
    difficulty: 'Advanced',
    readTime: '5 min',
  },
  {
    id: 'reliability-architecture',
    number: '07',
    title: 'Dependency Math, Load Shedding & Chaos',
    difficulty: 'Advanced',
    readTime: '5 min',
  },
];

const SLO_YAML_TABS = [
  {
    label: 'checkout-slo.yaml (OpenSLO)',
    language: 'yaml',
    code: `apiVersion: openslo/v1
kind: SLO
metadata:
  name: checkout-availability
  displayName: Checkout API Availability (99.95%)
spec:
  service: checkout-api
  description: "99.95% of valid checkout requests succeed with non-5xx over 30d"
  indicator:
    metadata:
      name: checkout-good-requests
    spec:
      ratioMetric:
        good:
          metricSource:
            type: Prometheus
            spec:
              query: sum(rate(http_requests_total{service="checkout",status!~"5.."}[5m]))
        total:
          metricSource:
            type: Prometheus
            spec:
              query: sum(rate(http_requests_total{service="checkout"}[5m]))
  timeWindow:
    - duration: 30d
      isRolling: true
  budgetingMethod: Occurrences
  objectives:
    - displayName: Monthly Reliability Target
      target: 0.9995 # Allows 0.05% errors (~21.6m / 30d)`,
  },
  {
    label: 'burn-rate-alerts.yaml (PromQL)',
    language: 'yaml',
    code: `groups:
  - name: checkout_slo_burn_rates
    rules:
      # Tier 1: Fast Burn (14.4x) -> Consumes 2% of 30d budget in 1 hour
      # Checks BOTH 1h (sustained impact) AND 5m (still happening right now)
      - alert: CheckoutSLOFastBurn
        expr: |
          (
            checkout:sli_error_ratio:rate1h > (14.4 * 0.0005)
            and
            checkout:sli_error_ratio:rate5m > (14.4 * 0.0005)
          )
        labels:
          severity: page-p1
          service: checkout-api
        annotations:
          summary: "Checkout API burning 99.95% SLO at >=14.4x (budget gone in <50h)"

      # Tier 2: Medium Burn (6x) -> Consumes 5% of 30d budget in 6 hours
      - alert: CheckoutSLOMediumBurn
        expr: |
          (
            checkout:sli_error_ratio:rate6h > (6 * 0.0005)
            and
            checkout:sli_error_ratio:rate30m > (6 * 0.0005)
          )
        labels:
          severity: page-p2
          service: checkout-api

      # Tier 3: Slow Burn (1x) -> Open a ticket, do NOT wake anyone at 3 AM
      - alert: CheckoutSLOSlowBurn
        expr: |
          (
            checkout:sli_error_ratio:rate3d > (1 * 0.0005)
            and
            checkout:sli_error_ratio:rate6h > (1 * 0.0005)
          )
        labels:
          severity: ticket`,
  },
];

const ONCALL_POLICY_YAML = `# Declarative Follow-the-Sun Escalation Policy
policy: checkout-critical-p1
schedule:
  mode: follow-the-sun
  rotations:
    - name: apac-tokyo
      utc_window: "00:00-08:00"   # 09:00-17:00 JST (Daytime)
      members: [kenji, mei, haruto]
    - name: eu-london
      utc_window: "08:00-16:00"   # 08:00-16:00 GMT (Daytime)
      members: [priya, lukas, sofia]
    - name: us-west
      utc_window: "16:00-24:00"   # 09:00-17:00 PDT (Daytime)
      members: [elena, marcus, devon]

escalation_layers:
  - layer: 1
    target: active_rotation.primary
    channels: [push_critical, sms, voice_call]
    timeout: 5m
  - layer: 2
    target: active_rotation.secondary
    channels: [push_critical, sms, voice_call]
    timeout: 10m
  - layer: 3
    target: engineering_manager_oncall
    channels: [voice_call, sms, slack_incidents]
    repeat_every: 15m`;

const CANARY_ROLLOUT_YAML = `apiVersion: argoproj.io/v1alpha1
kind: Rollout
metadata:
  name: checkout-api
spec:
  replicas: 20
  strategy:
    canary:
      analysis:
        templates:
          - templateName: checkout-error-rate-gate # Auto-abort if 5xx > 1.0%
        startingStep: 1
      steps:
        - setWeight: 5      # Step 1: Expose only 5% of users to v2
        - pause: { duration: 10m }
        - setWeight: 25     # Step 2: Promote only if 5% canary stayed green
        - pause: { duration: 15m }
        - setWeight: 100    # Step 3: Full rollout!`;

const POSTMORTEM_TEMPLATE_MD = `# Postmortem: INC-4821 — Checkout API Elevated HTTP 500s
**Date:** 2026-05-14  |  **Severity:** SEV-1  |  **Duration:** 18 minutes  |  **Status:** Reviewed

## 1. Customer Impact
Between 14:00 and 14:18 UTC, 12.4% of checkout requests returned HTTP 500 due to PostgreSQL
connection pool exhaustion. Approximately 1,420 shoppers experienced a failed payment attempt.
Error budget consumed: 18.0 min of 21.9 min monthly 99.95% SLO budget (82%).

## 2. Contributing Factors (Blameless)
- Release \`v2.14.3\` introduced a query on \`orders(customer_email)\` without an index.
- Staging contained only 100 rows, where sequential scans completed in <1ms and passed CI.
- \`checkout-api\` deployed 100% at once instead of using a 5% automated Canary gate.

## 3. Timeline (UTC)
- **14:00** — Multi-window 14.4x burn-rate alert fired; incident #INC-4821 opened.
- **14:02** — Primary on-call acknowledged page and took Incident Commander (IC) role.
- **14:04** — SEV-1 declared; Comms Lead published "Investigating" banner on Status Page.
- **14:08** — OpenTelemetry trace waterfall isolated 30s DB pool waits introduced in \`v2.14.3\`.
- **14:13** — IC authorized immediate rollback to \`v2.14.2\` (mitigate first, debug later).
- **14:18** — 5m error rate returned to 0.01%; Status Page marked Resolved.

## 4. What Went Well / Where We Got Lucky
- Burn-rate alert detected the outage in <2 minutes with zero false alarms.
- Early Status Page update reduced inbound support volume by ~70%.

## 5. Action Items (Trackable & Owner-Assigned)
| Priority | Action | Owner | Due Date | Ticket |
|----------|--------|-------|----------|--------|
| **P0**   | Roll out 5%->25%->100% Canary gate (auto-rollback >1% 5xx) | Platform SRE | 2026-05-19 | SRE-412 |
| **P1**   | Add CI SQL migration & EXPLAIN linter blocking unindexed scans | Data Eng | 2026-05-28 | DATA-209 |
| **P1**   | Seed 1M anonymized rows into nightly staging load-test DB | Checkout | 2026-06-04 | CHK-887 |`;

export default function SreSite({
  onNavigateSite,
}: {
  onNavigateSite?: (slug: SiteSlug) => void;
}) {
  return (
    <SiteLayout
      site={SITES.sre}
      chapters={CHAPTERS}
      heroVisual={<HeroErrorBudgetWidget />}
      onNavigateSite={onNavigateSite}
    >
      {/* =================================================================== */}
      {/* CHAPTER 01: What Is SRE?                                            */}
      {/* =================================================================== */}
      <ChapterSection
        id="what-is-sre"
        number="01"
        title="What Is SRE? Reliability as a Feature, Not 100% Perfection"
        subtitle="Why aiming for 100% uptime actually hurts your users — and how Site Reliability Engineering turns reliability into a measurable engineering budget."
        difficulty="Beginner"
        readTime="6 min"
      >
        <p>
          If you&apos;ve ever watched a team argue over whether to ship a shiny new product feature
          or stop and fix flaky infrastructure, you&apos;ve already seen the exact problem{' '}
          <strong className="text-slate-900 dark:text-white">
            Site Reliability Engineering (SRE)
          </strong>{' '}
          was invented to solve. Coined at Google by Ben Treynor Sloss, SRE starts with a radical
          sentence: <em>&ldquo;SRE is what happens when you ask a software engineer to design an
          operations team.&rdquo;</em>
        </p>

        <p>
          Traditional operations teams were incentivized to resist change (because changes cause
          outages), while product developers were incentivized to ship as fast as possible. SRE
          eliminates that tug-of-war with two foundational rules:
        </p>

        <ConceptGrid
          cols={2}
          items={[
            {
              title: '100% Is the Wrong Target',
              badge: 'Economics',
              description:
                'Every extra "nine" of uptime (99.9% → 99.99% → 99.999%) multiplies infrastructure complexity and cost roughly 10× while freezing shipping velocity. Worse, your user’s phone or Wi-Fi is only ~99% reliable anyway!',
            },
            {
              title: 'Error Budgets Align Everyone',
              badge: 'Shared Math',
              description:
                'An Error Budget is simply (100% − your SLO). If your target is 99.95% availability, you explicitly budget 0.05% (~21.6 min/month) for deploys, experiments, and inevitable hiccups.',
            },
            {
              title: 'Cap Toil at 50% of Time',
              badge: 'Automation',
              description:
                'SREs spend at most 50% of their week on manual operational work (tickets, restarts, pages). The other 50%+ MUST go into writing software that eliminates future manual work permanently.',
            },
            {
              title: 'Reliability Is a Product Feature',
              badge: 'User-Centric',
              description:
                'If a site is down, none of its features matter. If a site never ships because it fears downtime, users leave for faster competitors. SRE balances speed and stability objectively.',
            },
          ]}
        />

        <Callout type="analogy" title="Everyday Analogy: Your Monthly Fun Money Budget">
          Think of an <strong>Error Budget</strong> like a household budget. You don&apos;t try to
          spend $0.00 every month — that would mean sitting in the dark eating plain rice. Instead,
          you agree on a sensible limit: <em>&ldquo;We can spend up to $400 this month on dinners
          and trips.&rdquo;</em> As long as money remains in the envelope, you enjoy life freely
          (ship product features!). If an unexpected car repair wipes out the envelope early, you
          pause restaurants until next month (pause risky releases and harden the system!).
        </Callout>

        <p>
          Before touching a single alert rule, every SRE masters three closely related acronyms:{' '}
          <strong className="text-slate-900 dark:text-white">SLI</strong> (the exact metric you
          measure), <strong className="text-slate-900 dark:text-white">SLO</strong> (the internal
          reliability goal your team commits to), and{' '}
          <strong className="text-slate-900 dark:text-white">SLA</strong> (the looser external
          legal contract with financial refunds). Explore how the math changes across the
          &ldquo;nines&rdquo; below:
        </p>

        <SloErrorBudgetLab />

        <Callout type="takeaway" title="Key Takeaway: Don't Waste Your Error Budget by Leaving It at 100%">
          A service running at 100.000% reliability for six straight months isn&apos;t necessarily
          healthy — it often means you overbuilt expensive redundancy or shipped too slowly! Spend
          leftover error budget wisely on faster release velocity, infrastructure upgrades, and
          controlled Chaos Engineering tests.
        </Callout>
      </ChapterSection>

      {/* =================================================================== */}
      {/* CHAPTER 02: SLIs & Multi-Window Burn-Rate Alerting                  */}
      {/* =================================================================== */}
      <ChapterSection
        id="slis-and-burn-rates"
        number="02"
        title="Measuring Reliability with SLIs & Burn-Rate Alerting"
        subtitle="Why static CPU and error-threshold alerts cause 3 AM pager burnout — and how multi-window burn-rate alerts wake you up only when user happiness is truly threatened."
        difficulty="Beginner"
        readTime="7 min"
      >
        <p>
          A great <strong className="text-slate-900 dark:text-white">Service Level Indicator (SLI)</strong>{' '}
          measures reliability from the <em>user&apos;s</em> perspective, never just from a server
          gauge. Users don&apos;t care if one pod hit 92% CPU — they care whether clicking{' '}
          <em>&ldquo;Pay Now&rdquo;</em> succeeded quickly and accurately. Almost every production
          SLI boils down to one crystal-clear fraction:
        </p>

        <div className="my-4 rounded-xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 px-5 py-4 text-center shadow-xs">
          <div className="font-mono text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
            SLI ={' '}
            <span className="text-emerald-600 dark:text-emerald-400">Good Events</span> ÷{' '}
            <span className="text-sky-600 dark:text-sky-400">Valid Events</span> × 100%
          </div>
          <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
            Example: HTTP requests returning non-5xx in &lt; 300ms ÷ total non-bot checkout requests
          </p>
        </div>

        <p>
          Once you measure an SLI against a 30-day SLO, how should you alert on it? Naive teams write
          rules like <em>&ldquo;Page on-call if error rate &gt; 1% for 5 minutes.&rdquo;</em> That
          breaks in two opposite ways: a tiny 0.3% slow leak silently blows your entire 99.9%
          monthly budget without ever paging, while a harmless 6-minute blip during low overnight
          traffic wakes up an engineer for 3 failed requests!
        </p>

        <p>
          Google SRE solved this with{' '}
          <strong className="text-slate-900 dark:text-white">Multi-Window Burn-Rate Alerting</strong>.
          A <strong className="text-slate-900 dark:text-white">Burn Rate</strong> tells you how fast
          you are consuming your 30-day error budget relative to a sustainable pace:
        </p>

        <ConceptGrid
          cols={3}
          items={[
            {
              title: '1× Burn Rate',
              badge: '30 Days',
              description:
                'Consuming exactly 100% of your monthly error budget over 30 days. Worth a business-hours ticket if sustained — never a 3 AM wake-up call.',
            },
            {
              title: '6× Burn Rate',
              badge: '5 Days',
              description:
                'Burns 5% of your entire monthly budget in 6 hours. Checked over a 6h long window AND 30m short window → Pages on-call (P2).',
            },
            {
              title: '14.4× Burn Rate',
              badge: '50 Hours',
              description:
                'Burns 2% of your monthly budget in just 1 hour! Checked over 1h long AND 5m short windows → Immediate P1 Page!',
            },
          ]}
        />

        <BurnRateAlertLab />

        <Callout type="tip" title="Why Check BOTH a Long Window (1h) and a Short Window (5m)?">
          If you only checked a 1-hour average, an outage that lasted 10 minutes and got fixed
          immediately would keep firing a &ldquo;red&rdquo; alert for the next 50 minutes! Adding
          an <code className="font-mono text-xs">AND short_window (5m)</code> condition guarantees
          the alert clears automatically within 5 minutes of recovery — eliminating noisy lingering
          pages.
        </Callout>

        <p>
          Here is how modern SRE teams declare SLOs and multi-window burn-rate alerts as version-controlled
          code using OpenSLO and Prometheus recording rules:
        </p>

        <CodeBlock tabs={SLO_YAML_TABS} />

        <QuickCheck
          question="Your Checkout service has a 99.9% monthly SLO (0.1% error budget). Suddenly, a bug causes 1.44% of requests to fail. What is your burn rate, and what should happen?"
          options={[
            '1.44× burn rate — create a low-priority ticket for next week.',
            '14.4× burn rate — 2% of your 30-day budget burns every hour, triggering an immediate P1 page!',
            '144× burn rate — your entire monthly budget is gone in 2 minutes.',
            '0.14× burn rate — totally healthy, ignore it.',
          ]}
          correctIndex={1}
          explanation="Burn rate = Current Error Rate ÷ Allowed Error Budget = 1.44% ÷ 0.1% = 14.4×. Over a 720-hour (30-day) month, burning at 14.4× consumes 14.4 ÷ 720 = 2% of your entire month every single hour — exhausting the whole month in just 50 hours!"
        />
      </ChapterSection>

      {/* =================================================================== */}
      {/* CHAPTER 03: Incident Command & Lifecycle Under Pressure             */}
      {/* =================================================================== */}
      <ChapterSection
        id="incident-command"
        number="03"
        title="Incident Command & Lifecycle Under Pressure"
        subtitle="How high-performing SRE teams turn chaotic 2 AM war rooms into calm, structured, fast recoveries using firefighter-proven Incident Command roles."
        difficulty="Intermediate"
        readTime="6 min"
      >
        <p>
          When production breaks and revenue is dropping every second, the biggest enemy isn&apos;t
          the bug — it&apos;s <strong className="text-slate-900 dark:text-white">uncoordinated chaos</strong>.
          Five engineers run conflicting commands on the same database while executives keep pinging
          them in DMs asking &ldquo;Is it fixed yet?&rdquo;
        </p>

        <p>
          To keep heads cool, SRE borrows the{' '}
          <strong className="text-slate-900 dark:text-white">Incident Command System (ICS)</strong>{' '}
          created by wildland firefighters. Instead of one hero doing everything, four explicit
          roles divide cognitive load cleanly:
        </p>

        <ConceptGrid
          cols={2}
          items={[
            {
              title: 'Incident Commander (IC)',
              badge: 'Orchestrator',
              description:
                'Holds ultimate decision authority during the incident, delegates tasks, calls rollbacks, and keeps time. Crucially, the IC stays out of terminals so they keep the big picture.',
            },
            {
              title: 'Operations Lead (Ops)',
              badge: 'Hands on Keyboard',
              description:
                'Investigates telemetry (traces, logs, deploy markers), forms hypotheses, and executes mitigations like rollbacks, feature-flag kills, or traffic drains.',
            },
            {
              title: 'Communications Lead',
              badge: 'Shield & Voice',
              description:
                'Updates the public Status Page, briefs customer support and executives every 15 minutes, and shields technical responders from status-update interruptions.',
            },
            {
              title: 'Scribe',
              badge: 'Memory',
              description:
                'Captures timestamps, key graphs, hypotheses tested, and decisions made in real time — turning tomorrow’s postmortem from guesswork into a 10-minute copy-paste.',
            },
          ]}
        />

        <p>
          Teams also standardize severity levels so nobody debates urgency during an outage:{' '}
          <strong className="text-rose-600 dark:text-rose-400">SEV-1</strong> (complete or major
          customer-facing outage, all hands + Status Page),{' '}
          <strong className="text-orange-600 dark:text-orange-400">SEV-2</strong> (significant
          degradation or workaround required),{' '}
          <strong className="text-amber-600 dark:text-amber-400">SEV-3</strong> (minor or
          internal impact), and <strong className="text-slate-600 dark:text-slate-400">SEV-4</strong>{' '}
          (cosmetic / ticket). Step into the Incident Commander seat in the live simulation below:
        </p>

        <IncidentCommandLab />

        <Callout type="warning" title="Golden Rule of Incident Response: Mitigate First, Debug Later!">
          Never hold customers hostage while you try to understand every line of a bug in live
          production. If rolling back a recent deploy, flipping a feature flag, or shifting traffic
          away from a bad region restores users in 2 minutes, <strong>do that immediately</strong>.
          You can inspect captured traces and heap dumps peacefully once the bleeding has stopped!
        </Callout>
      </ChapterSection>

      {/* =================================================================== */}
      {/* CHAPTER 04: Sustainable On-Call & Escalation Policies               */}
      {/* =================================================================== */}
      <ChapterSection
        id="sustainable-on-call"
        number="04"
        title="Sustainable On-Call & Escalation Policies"
        subtitle="Designing humane rotations, automated escalation ladders, and follow-the-sun schedules so reliability never burns out your best engineers."
        difficulty="Intermediate"
        readTime="6 min"
      >
        <p>
          Bad on-call culture destroys engineering teams faster than almost any technical bug. If an
          engineer gets paged six times a night for noisy disk-space warnings with no backup
          escalation, they stop trusting alerts, sleep through real emergencies, and eventually
          quit.
        </p>

        <p>
          Healthy SRE organizations treat{' '}
          <strong className="text-slate-900 dark:text-white">on-call health as an internal SLO</strong>:
          Google&apos;s benchmark is a maximum of{' '}
          <strong className="text-slate-900 dark:text-white">
            2 actionable pages per 12-hour shift
          </strong>
          . Every single page must satisfy three criteria — it must be{' '}
          <em>urgent</em> (cannot wait until morning), <em>actionable</em> (a human must actually
          do something), and <em>real</em> (impacting users or burning SLO budget).
        </p>

        <Callout type="analogy" title="Everyday Analogy: Hospital ER Shifts vs. One Tired Doctor">
          You would never ask one surgeon to stay awake 24 hours a day, 7 days a week without a
          backup doctor on call. Great SRE rotations work the same way: layered{' '}
          <strong>Escalation Policies</strong> guarantee a single missed phone buzz never becomes a
          1-hour outage, and <strong>Follow-the-Sun</strong> handoffs across Tokyo, London, and San
          Francisco let engineers handle alerts wide awake during normal daytime hours!
        </Callout>

        <OnCallEscalationLab />

        <p>
          In modern SRE tooling like OneUptime, escalation policies and follow-the-sun schedules are
          codified cleanly and reviewed in weekly operational reviews:
        </p>

        <CodeBlock code={ONCALL_POLICY_YAML} filename="escalation-policy.yaml" language="yaml" />

        <QuickCheck
          question="Your team’s on-call engineer received 14 alerts last night — 11 of them auto-resolved within 3 minutes before the engineer could even open their laptop. What is the BEST SRE fix?"
          options={[
            'Add a 3rd backup engineer to the escalation ladder so pages get acknowledged faster.',
            'Delete or convert those transient threshold alerts into multi-window SLO burn-rate alerts so only sustained user impact pages a human.',
            'Ask engineers to sleep with louder ringtones and acknowledge within 30 seconds.',
            'Disable all nighttime alerting entirely.',
          ]}
          correctIndex={1}
          explanation="Auto-resolving blips are classic alert noise that cause burnout and desensitization. Adding more people to a noisy pager only burns out more engineers! Converting noisy threshold rules into SLO burn-rate alerts ensures pages only fire when user experience is genuinely at risk."
        />
      </ChapterSection>

      {/* =================================================================== */}
      {/* CHAPTER 05: Safe Deployments & Canary Rollbacks                     */}
      {/* =================================================================== */}
      <ChapterSection
        id="safe-deployments"
        number="05"
        title="Safe Deployments: Rolling, Blue-Green, Canary & Feature Flags"
        subtitle="Since ~70% of production outages are triggered by changes, mastering blast-radius control is the single highest-leverage reliability skill you can learn."
        difficulty="Intermediate"
        readTime="6 min"
      >
        <p>
          A surprising truth across almost every major tech company:{' '}
          <strong className="text-slate-900 dark:text-white">
            the #1 cause of production outages isn&apos;t failing hardware — it&apos;s software and
            config changes
          </strong>
          . You can&apos;t stop shipping code, so how do SREs ship 50 times a day without breaking
          checkout for millions of users?
        </p>

        <p>
          The secret is to{' '}
          <strong className="text-slate-900 dark:text-white">
            decouple Deployment from Release
          </strong>
          . <em>Deployment</em> simply means placing new binaries onto servers. <em>Release</em>{' '}
          means exposing live user traffic to that new behavior. Separating the two lets you shrink
          the <strong className="text-slate-900 dark:text-white">blast radius</strong> of any
          hidden bug from 100% of users down to 1–5% — and revert in seconds!
        </p>

        <ConceptGrid
          cols={2}
          items={[
            {
              title: 'Rolling Deployment',
              badge: 'Default K8s',
              description:
                'Replaces pods gradually in batches (e.g., 25% at a time). Zero downtime during healthy deploys, but slow to unwind if a subtle bug slips past readiness probes.',
            },
            {
              title: 'Blue-Green Deployment',
              badge: 'Instant Revert',
              description:
                'Runs two identical fleets: live Blue (v1) and idle Green (v2). Flip the load balancer to Green in 1 second — and flip straight back to warm Blue if anything goes wrong.',
            },
            {
              title: 'Canary Release (5% → 25% → 100%)',
              badge: 'Gold Standard',
              description:
                'Shifts a tiny sliver (1–5%) of real traffic to v2 and compares error rates & latency against v1 automatically. Auto-aborts before 95% of users are ever touched!',
            },
            {
              title: 'Feature Flags',
              badge: 'Zero-Deploy Kill Switch',
              description:
                'Deploy new code disabled behind a runtime flag. Turn it on for internal staff → 1% beta → 100% globally, and disable a broken feature in milliseconds without redeploying!',
            },
          ]}
        />

        <Callout type="analogy" title="Everyday Analogy: The Coal Mine Canary & Dimmer Switch">
          Before modern sensors, miners carried a canary into tunnels to detect invisible gas long
          before the whole crew was endangered. A <strong>Canary Release</strong> acts like a
          dimmer switch with an automatic safety breaker: turn the dial to 5%, watch the metrics,
          and snap it straight back to 0% the moment an error rate crosses 1%.
        </Callout>

        <CanaryDeploymentLab />

        <p>
          Modern progressive delivery controllers (such as Argo Rollouts or Flagger in Kubernetes)
          automate this exact 5% → 25% → 100% verification loop with zero human babysitting:
        </p>

        <CodeBlock code={CANARY_ROLLOUT_YAML} filename="checkout-canary-rollout.yaml" language="yaml" />
      </ChapterSection>

      {/* =================================================================== */}
      {/* CHAPTER 06: Blameless Postmortems & Toil Elimination                */}
      {/* =================================================================== */}
      <ChapterSection
        id="blameless-postmortems"
        number="06"
        title="Blameless Postmortems & Toil Elimination"
        subtitle="Why 'human error' is always a symptom rather than a root cause — and how psychological safety turns painful outages into permanent engineering immunity."
        difficulty="Advanced"
        readTime="5 min"
      >
        <p>
          After every significant outage, a team stands at a cultural crossroads. One path asks:{' '}
          <em>&ldquo;Who broke production, and why weren&apos;t they more careful?&rdquo;</em> That
          blameful path feels momentarily satisfying — and guarantees the outage will happen again.
          When engineers fear punishment, they hide near-misses, hesitate to escalate early, and
          write vague incident notes to cover their tracks.
        </p>

        <p>
          SRE chooses the opposite path:{' '}
          <strong className="text-slate-900 dark:text-white">Blameless Postmortems</strong>. We
          assume every engineer came to work wanting to do a good job with the information and
          tools available to them at that moment. If one human typo or overlooked flag can drop
          checkout globally, <em>the system itself has a design bug</em> — it lacks guardrails,
          automated checks, or blast-radius limits.
        </p>

        <Callout type="takeaway" title="You Cannot Fix Humans — You CAN Fix Systems">
          &ldquo;Be more careful next time&rdquo; is not an engineering action item. Replace human
          memory with software guardrails: CI linters, dry-run diffs, automated canary gates, and
          self-healing scripts.
        </Callout>

        <PostmortemFiveWhysLab />

        <p>
          Alongside postmortems, SREs ruthlessly hunt down{' '}
          <strong className="text-slate-900 dark:text-white">Toil</strong> — operational work that
          is <em>manual, repetitive, automatable, devoid of enduring value, and scales linearly</em>{' '}
          as your traffic grows (like manually renewing TLS certificates, restarting wedged
          workers, or provisioning accounts by hand). Every hour spent automating toil pays
          compound interest forever.
        </p>

        <p>
          Steal this battle-tested, blameless postmortem template for your own engineering team:
        </p>

        <CodeBlock
          code={POSTMORTEM_TEMPLATE_MD}
          filename="blameless-postmortem-template.md"
          language="markdown"
        />
      </ChapterSection>

      {/* =================================================================== */}
      {/* CHAPTER 07: Reliability Architecture, Dependency Math & Chaos       */}
      {/* =================================================================== */}
      <ChapterSection
        id="reliability-architecture"
        number="07"
        title="Reliability Architecture: Dependency Math, Load Shedding & Chaos"
        subtitle="Why chaining five 99.9% microservices drops you to 99.5% — plus how capacity planning, load shedding, and Chaos Engineering prove resilience before real failures strike."
        difficulty="Advanced"
        readTime="5 min"
      >
        <p>
          At advanced scale, reliability is won or lost on the whiteboard long before code hits
          production. One of the sneakiest traps in microservice architectures is{' '}
          <strong className="text-slate-900 dark:text-white">serial dependency math</strong>: if
          your checkout request synchronously calls Auth → Inventory → Payments → Tax → Ledger, and
          every single one requires the others to succeed, their failure probabilities{' '}
          <em>add up</em>!
        </p>

        <p>
          Even two critical dependencies at <code className="font-mono text-xs">99.9%</code> each
          in series only yield{' '}
          <strong className="text-rose-600 dark:text-rose-400 font-mono">
            99.9% × 99.9% = 99.8%
          </strong>{' '}
          — doubling your downtime! Conversely, running independent replicas in{' '}
          <strong className="text-emerald-600 dark:text-emerald-400">parallel redundancy</strong>{' '}
          multiplies reliability dramatically. Experiment with both topologies interactively:
        </p>

        <DependencyMathExplorer />

        <DeepDive title="Availability Math: Serial vs. Parallel Dependencies & The Rule of the Extra Nine">
          <p>
            <strong>1. Serial Dependencies (All must be UP):</strong> Total availability equals the
            product of every critical hop:{' '}
            <code className="font-mono text-xs">A_total = A₁ × A₂ × ... × Aₙ</code>. Two 99.9%
            services in series give <code className="font-mono text-xs">0.999 × 0.999 = 0.998001 (99.8%)</code>.
            Five 99.9% services in series collapse to <code className="font-mono text-xs">99.5%</code>!
          </p>
          <p>
            <strong>2. Parallel Redundancy (At least one must be UP):</strong> The system only
            fails when <em>all</em> independent replicas fail simultaneously:{' '}
            <code className="font-mono text-xs">A_total = 1 − (1 − A₁) × (1 − A₂)</code>. Two truly
            independent 99.9% regions theoretically reach <code className="font-mono text-xs">99.9999%</code>.
          </p>
          <p>
            <strong>3. The Correlated Failure Caveat:</strong> Parallel math assumes failures are
            independent — but a bad global config push, shared DNS provider, or buggy database
            migration can knock out <em>both</em> replicas at once! That&apos;s why SREs isolate
            rollouts cell-by-cell and follow the <strong>Rule of the Extra Nine</strong>: every
            critical hard dependency should be roughly 10× more reliable (one extra nine) than the
            service depending on it — OR your service must degrade gracefully when that dependency
            is down!
          </p>
        </DeepDive>

        <DeepDive title="Capacity Planning, Load Shedding & Stopping Retry Storms">
          <p>
            <strong>N+2 Capacity Headroom:</strong> Never run production clusters at 90% CPU.
            Size fleets to survive losing one full zone/region (<em>N+1</em>) <strong>plus</strong>{' '}
            a simultaneous maintenance window or deploy spike (<em>N+2</em>).
          </p>
          <p>
            <strong>Graceful Degradation &amp; Load Shedding:</strong> When Black Friday traffic
            hits 3× normal peak, don&apos;t let every request time out together (total meltdown).
            Instead, classify traffic by business criticality: shed low-priority requests first
            (analytics pings, personalized recommendation carousels, avatar uploads) with fast HTTP
            429/503 responses so core <em>Add-to-Cart &amp; Checkout</em> stay fast and green at
            100% capacity!
          </p>
          <p>
            <strong>Beware Retry Storms:</strong> When a downstream database slows down, naive
            clients immediately retry 3–5×, amplifying load by 500% and turning a tiny hiccup into
            a multi-hour collapse. Always pair retries with{' '}
            <strong>exponential backoff + random jitter</strong> and strict{' '}
            <strong>circuit breakers / retry budgets</strong> (cap retries at ≤10% of total
            traffic).
          </p>
        </DeepDive>

        <p>
          Finally, how do you know your failover, load shedding, and alerting actually work{' '}
          <em>before</em> a real disaster hits?{' '}
          <strong className="text-slate-900 dark:text-white">Chaos Engineering</strong> — the
          discipline of deliberately injecting small, controlled failures (killing a pod, adding
          200ms latency to a dependency, failing over a database replica) during business hours
          with engineers watching!
        </p>

        <ConceptGrid
          cols={3}
          items={[
            {
              title: '1. Define Steady State',
              badge: 'Baseline',
              description:
                'Pick a concrete SLI (e.g., Checkout success > 99.95%, p99 < 250ms) that proves normal user health.',
            },
            {
              title: '2. Inject Small Faults',
              badge: 'GameDay',
              description:
                'Terminate one AZ, throttle a non-critical dependency, or simulate a cache flush with an instant abort switch ready.',
            },
            {
              title: '3. Find & Fix Weaknesses',
              badge: 'Harden',
              description:
                'Every surprise you uncover at 2 PM on Tuesday is a SEV-1 outage you prevented at 3 AM on Saturday!',
            },
          ]}
        />

        <QuickCheck
          question="Your Checkout API depends synchronously on TWO critical downstream services (Inventory and Payments), each running at 99.9% availability. Neither has a fallback. What is the maximum theoretical availability of Checkout?"
          options={[
            '99.9% — it matches the slowest dependency.',
            '99.8% — serial dependencies multiply (0.999 × 0.999 = 0.998001), doubling downtime!',
            '99.9999% — having two services creates redundancy.',
            '99.95% — the average of both services.',
          ]}
          correctIndex={1}
          explanation="Because BOTH Inventory AND Payments must succeed for Checkout to work, they are in series: 0.999 × 0.999 = 0.998001 (99.8%). To achieve a 99.95% Checkout SLO, either each hard dependency needs ~99.99% reliability OR you must decouple non-critical calls with queues/graceful degradation!"
        />

        <Callout type="takeaway" title="You've Unpacked Modern SRE!">
          Reliability isn&apos;t magic heroics at 3 AM — it&apos;s an intentional engineering loop:
          set user-centric <strong>SLOs</strong>, guard them with{' '}
          <strong>multi-window burn-rate alerts</strong>, respond calmly with{' '}
          <strong>Incident Command</strong> and <strong>humane on-call</strong>, ship safely with{' '}
          <strong>Canaries</strong>, learn via <strong>blameless postmortems</strong>, and verify
          resilience proactively with <strong>Chaos GameDays</strong>.
        </Callout>
      </ChapterSection>
    </SiteLayout>
  );
}
