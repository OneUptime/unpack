import {
  Callout,
  ChapterSection,
  CodeBlock,
  ConceptGrid,
  DeepDive,
  KeyPoints,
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
spec:
  service: checkout-api
  timeWindow: [{ duration: 30d, isRolling: true }]
  objectives:
    - target: 0.9995 # 0.05% error budget (~21.6m / 30d)`,
  },
  {
    label: 'burn-rate-alerts.yaml (PromQL)',
    language: 'yaml',
    code: `# Tier 1 Fast Burn (14.4x): 2% of 30d budget gone in 1h
- alert: CheckoutSLOFastBurn
  expr: |
    checkout:sli_error_ratio:rate1h > (14.4 * 0.0005)
    and checkout:sli_error_ratio:rate5m > (14.4 * 0.0005)
  labels: { severity: page-p1 }
# Tier 2 Medium (6x): 6h AND 30m -> page-p2
# Tier 3 Slow (1x):   3d AND 6h  -> daytime ticket`,
  },
];

const ONCALL_POLICY_YAML = `policy: checkout-critical-p1
schedule: follow-the-sun   # APAC -> EU -> US daytime handoffs
escalation_layers:
  - { layer: 1, target: rotation.primary,   timeout: 5m }
  - { layer: 2, target: rotation.secondary, timeout: 10m }
  - { layer: 3, target: eng_manager_oncall, repeat: 15m }`;

const CANARY_ROLLOUT_YAML = `apiVersion: argoproj.io/v1alpha1
kind: Rollout
metadata: { name: checkout-api }
spec:
  strategy:
    canary:
      analysis: { templates: [{ templateName: error-rate-gate }] }
      steps:
        - { setWeight: 5 }  # Pause 10m -> 25% -> 100% (auto-abort >1% 5xx)`;

const POSTMORTEM_TEMPLATE_MD = `# Postmortem: INC-4821 — Checkout HTTP 500s (SEV-1 · 18m)
- Impact: 12.4% failed checkouts; 82% of monthly 99.95% budget spent.
- Cause: v2.14.3 ran an unindexed query; staging only held 100 rows.
- Timeline: 14:00 Burn alert -> 14:04 SEV-1 -> 14:13 Rollback -> 14:18 Clear.
- P0 Action: Add 5%->25%->100% Canary gate with >1% auto-rollback (SRE-412).
- P1 Action: Block unindexed SQL scans in CI migration linter (DATA-209).`;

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
        subtitle="SRE replaces speed-versus-stability arguments with a measurable reliability budget built for real users."
        difficulty="Beginner"
        readTime="6 min"
      >
        <KeyPoints
          title="Core Idea"
          points={[
            {
              lead: 'Software runs operations.',
              text: 'SRE applies engineering to operations and caps manual toil at half your week.',
            },
            {
              lead: '100% hurts velocity.',
              text: 'Every extra nine multiplies cost tenfold while freezing the product releases users want.',
            },
            {
              lead: 'Error budgets align teams.',
              text: 'Subtract your SLO from 100% to budget safe room for deploys and experiments.',
            },
            {
              lead: 'SLI, SLO, and SLA.',
              text: 'Measure health with SLIs, target internal SLOs, and sign looser external SLAs.',
            },
          ]}
        />

        <SloErrorBudgetLab />

        <ConceptGrid
          cols={2}
          items={[
            {
              title: '100% Is Too Expensive',
              badge: 'Economics',
              description:
                'Each extra nine multiplies infrastructure complexity tenfold, while user Wi-Fi stays ~99% reliable.',
            },
            {
              title: 'Error Budgets Guide Speed',
              badge: 'Shared Math',
              description:
                'A 99.95% SLO grants 21.6 monthly minutes for deploys, upgrades, and small hiccups.',
            },
            {
              title: 'Cap Toil at 50%',
              badge: 'Automation',
              description:
                'Spend at least half your week writing automation that permanently eliminates repetitive operational work.',
            },
            {
              title: 'Reliability Is a Feature',
              badge: 'User-Centric',
              description:
                'SRE balances uptime and shipping pace objectively so users get fast, dependable products.',
            },
          ]}
        />

        <Callout type="analogy" title="Analogy: Your Monthly Fun-Money Envelope">
          You don&apos;t spend $0 every month—you agree on a sensible limit for dinners and trips.
          Ship freely while the envelope has budget, and pause risky releases to harden systems if
          an outage drains it.
        </Callout>

        <Callout type="takeaway" title="Don't Hoard 100% Uptime">
          Six months at 100% often signals overbuilt infrastructure or sluggish shipping. Spend
          leftover error budget on faster releases, upgrades, and controlled Chaos GameDays.
        </Callout>
      </ChapterSection>

      {/* =================================================================== */}
      {/* CHAPTER 02: SLIs & Multi-Window Burn-Rate Alerting                  */}
      {/* =================================================================== */}
      <ChapterSection
        id="slis-and-burn-rates"
        number="02"
        title="Measuring Reliability with SLIs & Burn-Rate Alerting"
        subtitle="Alert on how fast you burn user error budget, not noisy CPU spikes."
        difficulty="Beginner"
        readTime="7 min"
      >
        <KeyPoints
          title="How It Works"
          points={[
            {
              lead: 'Measure user journeys.',
              text: 'An SLI divides good events by valid events to capture real customer experience.',
            },
            {
              lead: 'Static thresholds fail.',
              text: 'Fixed error limits miss slow leaks while paging engineers for harmless overnight blips.',
            },
            {
              lead: 'Burn rates measure urgency.',
              text: 'Burn rate compares your current error pace against a sustainable 30-day budget.',
            },
            {
              lead: 'Pair two time windows.',
              text: 'Require both a long and short window to fire so resolved alerts clear fast.',
            },
          ]}
        />

        <BurnRateAlertLab />

        <ConceptGrid
          cols={3}
          items={[
            {
              title: '1× Burn Rate',
              badge: '30 Days',
              description:
                'Drains 100% of monthly budget in 30 days; file a daytime ticket, never page.',
            },
            {
              title: '6× Burn Rate',
              badge: '5 Days',
              description:
                'Drains 5% of budget in 6 hours; 6h and 30m windows trigger P2.',
            },
            {
              title: '14.4× Burn Rate',
              badge: '50 Hours',
              description:
                'Drains 2% of budget in 1 hour; 1h and 5m windows page P1.',
            },
          ]}
        />

        <Callout type="tip" title="Why Check Both 1h and 5m Windows?">
          A 1-hour average stays red for 50 minutes even after a 10-minute outage is fixed. Adding
          an <code className="font-mono text-xs">AND 5m</code> check clears the page within five
          minutes of recovery.
        </Callout>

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
          explanation="Burn rate = Current Error Rate ÷ Allowed Error Budget = 1.44% ÷ 0.1% = 14.4×. Over a 720-hour (30-day) month, 14.4× consumes 2% of your entire monthly budget every hour—exhausting it in 50 hours."
        />
      </ChapterSection>

      {/* =================================================================== */}
      {/* CHAPTER 03: Incident Command & Lifecycle Under Pressure             */}
      {/* =================================================================== */}
      <ChapterSection
        id="incident-command"
        number="03"
        title="Incident Command & Lifecycle Under Pressure"
        subtitle="Replace 2 AM war-room chaos with clear, firefighter-proven roles that restore users fast."
        difficulty="Intermediate"
        readTime="6 min"
      >
        <KeyPoints
          title="Calm Under Fire"
          points={[
            {
              lead: 'Chaos beats bugs.',
              text: 'Uncoordinated commands and constant status DMs slow recovery more than the underlying outage.',
            },
            {
              lead: 'Split four clear roles.',
              text: 'Separate Command, Operations, Communications, and Scribe so nobody carries the entire incident alone.',
            },
            {
              lead: 'Standardize severity tiers.',
              text: 'Use SEV-1 through SEV-4 so everyone agrees on urgency and Status Page escalation immediately.',
            },
            {
              lead: 'Mitigate before debugging.',
              text: 'Roll back or shift traffic first to stop customer pain, then investigate root causes.',
            },
          ]}
        />

        <IncidentCommandLab />

        <ConceptGrid
          cols={2}
          items={[
            {
              title: 'Incident Commander (IC)',
              badge: 'Orchestrator',
              description:
                'Holds decision authority, delegates tasks, and stays out of terminals to see everything.',
            },
            {
              title: 'Operations Lead (Ops)',
              badge: 'Hands on Keyboard',
              description:
                'Inspects telemetry, tests hypotheses, and executes rollbacks, flag kills, or traffic drains.',
            },
            {
              title: 'Communications Lead',
              badge: 'Shield & Voice',
              description:
                'Updates the Status Page and stakeholders every 15 minutes, shielding responders from interruptions.',
            },
            {
              title: 'Scribe',
              badge: 'Memory',
              description:
                'Records timestamps, graphs, and decisions live so tomorrow’s postmortem writes itself effortlessly.',
            },
          ]}
        />

        <Callout type="warning" title="Golden Rule: Mitigate First, Debug Later">
          Never hold customers hostage while diagnosing code in live production. Roll back, flip a
          feature flag, or drain traffic first, then inspect captured traces calmly.
        </Callout>
      </ChapterSection>

      {/* =================================================================== */}
      {/* CHAPTER 04: Sustainable On-Call & Escalation Policies               */}
      {/* =================================================================== */}
      <ChapterSection
        id="sustainable-on-call"
        number="04"
        title="Sustainable On-Call & Escalation Policies"
        subtitle="Humane rotations and automated escalation ladders keep systems reliable without burning out engineers."
        difficulty="Intermediate"
        readTime="6 min"
      >
        <KeyPoints
          title="Healthy On-Call"
          points={[
            {
              lead: 'Noise breeds burnout.',
              text: 'Six meaningless nightly pages teach engineers to ignore real emergencies and eventually quit.',
            },
            {
              lead: 'Cap pages per shift.',
              text: 'Treat on-call health as an SLO targeting at most two actionable pages per shift.',
            },
            {
              lead: 'Earn every wake-up.',
              text: 'Every page must be urgent, require human action, and threaten live user reliability.',
            },
            {
              lead: 'Build safety nets.',
              text: 'Automated escalation ladders and follow-the-sun handoffs prevent missed pages and night-shift fatigue.',
            },
          ]}
        />

        <OnCallEscalationLab />

        <Callout type="analogy" title="Analogy: ER Shifts vs. One Exhausted Surgeon">
          No hospital asks one surgeon to work 24/7 with zero backup. Escalation layers catch
          missed alerts automatically, while follow-the-sun handoffs keep responders awake during
          daytime hours.
        </Callout>

        <CodeBlock code={ONCALL_POLICY_YAML} filename="escalation-policy.yaml" language="yaml" />

        <QuickCheck
          question="Your team’s on-call engineer received 14 alerts last night — 11 auto-resolved within 3 minutes before they opened their laptop. What is the BEST SRE fix?"
          options={[
            'Add a 3rd backup engineer to the escalation ladder so pages get acknowledged faster.',
            'Delete or convert those transient threshold alerts into multi-window SLO burn-rate alerts so only sustained user impact pages a human.',
            'Ask engineers to sleep with louder ringtones and acknowledge within 30 seconds.',
            'Disable all nighttime alerting entirely.',
          ]}
          correctIndex={1}
          explanation="Auto-resolving blips are alert noise that causes burnout and desensitization. Converting threshold rules into multi-window SLO burn-rate alerts ensures pages fire only when user experience is genuinely at risk."
        />
      </ChapterSection>

      {/* =================================================================== */}
      {/* CHAPTER 05: Safe Deployments & Canary Rollbacks                     */}
      {/* =================================================================== */}
      <ChapterSection
        id="safe-deployments"
        number="05"
        title="Safe Deployments: Rolling, Blue-Green, Canary & Feature Flags"
        subtitle="Most outages start with a change, so shrink every rollout's blast radius first."
        difficulty="Intermediate"
        readTime="6 min"
      >
        <KeyPoints
          title="Blast-Radius Control"
          points={[
            {
              lead: 'Changes cause outages.',
              text: 'Roughly 70% of production incidents come from software or config changes, not hardware.',
            },
            {
              lead: 'Separate deploy from release.',
              text: 'Deploy new binaries quietly, then release live traffic gradually to limit user impact.',
            },
            {
              lead: 'Automate canary gates.',
              text: 'Send 5% of traffic to v2 and auto-abort if error rates climb above thresholds.',
            },
            {
              lead: 'Kill switches beat redeploys.',
              text: 'Feature flags turn broken behavior off in milliseconds without waiting for new builds.',
            },
          ]}
        />

        <CanaryDeploymentLab />

        <ConceptGrid
          cols={2}
          items={[
            {
              title: 'Rolling Deployment',
              badge: 'Default K8s',
              description:
                'Replaces pods in small batches; zero downtime, but slower to unwind subtle bugs.',
            },
            {
              title: 'Blue-Green Deployment',
              badge: 'Instant Revert',
              description:
                'Runs parallel v1 and v2 fleets so one load-balancer flip reverts traffic instantly.',
            },
            {
              title: 'Canary Release (5% → 100%)',
              badge: 'Gold Standard',
              description:
                'Tests v2 on 1–5% of traffic and auto-aborts before most users notice.',
            },
            {
              title: 'Feature Flags',
              badge: 'Zero-Deploy Kill',
              description:
                'Ships code dark behind a runtime toggle you can kill in milliseconds.',
            },
          ]}
        />

        <Callout type="analogy" title="Analogy: The Coal Mine Canary & Dimmer Switch">
          A Canary release is a dimmer switch wired to an automatic circuit breaker. Dial traffic
          to 5%, watch error rates, and snap back to 0% automatically on danger.
        </Callout>

        <CodeBlock code={CANARY_ROLLOUT_YAML} filename="checkout-canary-rollout.yaml" language="yaml" />
      </ChapterSection>

      {/* =================================================================== */}
      {/* CHAPTER 06: Blameless Postmortems & Toil Elimination                */}
      {/* =================================================================== */}
      <ChapterSection
        id="blameless-postmortems"
        number="06"
        title="Blameless Postmortems & Toil Elimination"
        subtitle="Human error is always a symptom—fix missing guardrails and automate repetitive toil instead."
        difficulty="Advanced"
        readTime="5 min"
      >
        <KeyPoints
          title="Learn Without Blame"
          points={[
            {
              lead: 'Blame hides risk.',
              text: 'Punishing mistakes makes engineers conceal near-misses, guaranteeing the exact same outage returns.',
            },
            {
              lead: 'Assume good intent.',
              text: 'If one typo drops production, the system lacks guardrails, checks, or blast-radius limits.',
            },
            {
              lead: 'Ship software guardrails.',
              text: 'Replace "be careful" promises with CI linters, canary gates, and owner-assigned action tickets.',
            },
            {
              lead: 'Automate repetitive toil.',
              text: 'Eliminate manual, automatable work that scales with traffic so reliability compounds over time.',
            },
          ]}
        />

        <PostmortemFiveWhysLab />

        <Callout type="takeaway" title="You Cannot Fix Humans — You Can Fix Systems">
          &ldquo;Be more careful&rdquo; is never a real action item. Replace human memory with CI
          checks, dry-run diffs, canary gates, and self-healing automation.
        </Callout>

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
        subtitle="Chaining services multiplies failure risk, while redundancy, load shedding, and Chaos build resilience."
        difficulty="Advanced"
        readTime="5 min"
      >
        <KeyPoints
          title="Design for Failure"
          points={[
            {
              lead: 'Serial hops multiply risk.',
              text: 'Chaining five 99.9% dependencies in series drops combined availability down to 99.5%.',
            },
            {
              lead: 'Redundancy multiplies uptime.',
              text: 'Independent parallel replicas fail only when every replica goes down at the same time.',
            },
            {
              lead: 'Shed low-priority load.',
              text: 'Drop analytics or recommendations fast during spikes so core checkout stays completely green.',
            },
            {
              lead: 'Test failures on purpose.',
              text: 'Chaos GameDays inject small faults during business hours to expose weaknesses before disasters.',
            },
          ]}
        />

        <DependencyMathExplorer />

        <DeepDive title="Availability Math: Serial vs. Parallel & The Extra Nine">
          <ul className="list-disc pl-5 space-y-2">
            <li>
              <strong>Serial dependencies:</strong> Multiply each hop (
              <code className="font-mono text-xs">A₁ × A₂ × ... × Aₙ</code>)—two 99.9% services
              drop to <code className="font-mono text-xs">99.8%</code>, doubling downtime.
            </li>
            <li>
              <strong>Parallel redundancy:</strong> Combine independent replicas (
              <code className="font-mono text-xs">1 − (1 − A₁)(1 − A₂)</code>)—two isolated 99.9%
              regions approach <code className="font-mono text-xs">99.9999%</code>.
            </li>
            <li>
              <strong>Correlated failures:</strong> Shared DNS, global config pushes, or DB
              migrations can break both replicas at once—isolate rollouts cell by cell.
            </li>
            <li>
              <strong>Rule of the Extra Nine:</strong> Make hard dependencies 10× more reliable
              than their caller, or degrade gracefully when they fail.
            </li>
          </ul>
        </DeepDive>

        <DeepDive title="Capacity Headroom, Load Shedding & Retry Storms">
          <ul className="list-disc pl-5 space-y-2">
            <li>
              <strong>N+2 headroom:</strong> Size clusters to survive losing one full zone (
              <em>N+1</em>) plus a simultaneous deploy or maintenance spike.
            </li>
            <li>
              <strong>Graceful degradation:</strong> Return fast HTTP 429/503 for non-critical
              traffic during peaks so checkout keeps 100% capacity.
            </li>
            <li>
              <strong>Stop retry storms:</strong> Pair retries with exponential backoff, random
              jitter, and retry budgets capped at ≤10% of traffic.
            </li>
          </ul>
        </DeepDive>

        <ConceptGrid
          cols={3}
          items={[
            {
              title: '1. Define Steady State',
              badge: 'Baseline',
              description:
                'Pick a user SLI like Checkout > 99.95% that proves normal health.',
            },
            {
              title: '2. Inject Small Faults',
              badge: 'GameDay',
              description:
                'Kill a pod, throttle a dependency, or fail over with an abort switch.',
            },
            {
              title: '3. Fix Before 3 AM',
              badge: 'Harden',
              description:
                'Every weakness caught Tuesday afternoon prevents a painful weekend SEV-1 outage.',
            },
          ]}
        />

        <QuickCheck
          question="Your Checkout API depends synchronously on TWO critical downstream services (Inventory and Payments), each running at 99.9% availability with no fallback. What is Checkout's maximum theoretical availability?"
          options={[
            '99.9% — it matches the slowest dependency.',
            '99.8% — serial dependencies multiply (0.999 × 0.999 = 0.998001), doubling downtime!',
            '99.9999% — having two services creates redundancy.',
            '99.95% — the average of both services.',
          ]}
          correctIndex={1}
          explanation="Because both Inventory and Payments must succeed, they sit in series: 0.999 × 0.999 = 0.998001 (99.8%). Reaching 99.95% requires ~99.99% hard dependencies or graceful degradation."
        />

        <Callout type="takeaway" title="You've Unpacked Modern SRE">
          Reliability is an engineering loop: set user SLOs, alert on burn rate, run calm Incident
          Command, ship via Canaries, learn blamelessly, and verify resilience with Chaos GameDays.
        </Callout>
      </ChapterSection>
    </SiteLayout>
  );
}
