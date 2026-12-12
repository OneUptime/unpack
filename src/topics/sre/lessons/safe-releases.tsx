import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Flag, X } from 'lucide-react';
import {
  Cells,
  Chip,
  CodeBlock,
  CodeTabs,
  Controls,
  Deeper,
  Figure,
  InProduction,
  KV,
  Lead,
  Meter,
  Quiz,
  SceneLabel,
  Segmented,
  Stat,
  Table,
  Takeaways,
  Term,
  Warning,
  type Tone,
} from '../../../learn';

/* ------------------------------------------------------------------ */
/* Figure 1: a canary rollout                                          */
/* ------------------------------------------------------------------ */

type Version = 'good' | 'bad';
type Verdict = 'watching' | 'pass' | 'fail' | 'rolledback' | 'done';

interface Frame {
  weight: number;
  stage: number;
  canaryErr: number;
  verdict: Verdict;
}

const STAGES = [1, 10, 50, 100];
const BASELINE_ERR = 0.1;

const FRAMES: Record<Version, Frame[]> = {
  good: [
    { weight: 1, stage: 0, canaryErr: 0.1, verdict: 'watching' },
    { weight: 1, stage: 0, canaryErr: 0.1, verdict: 'pass' },
    { weight: 10, stage: 1, canaryErr: 0.11, verdict: 'pass' },
    { weight: 50, stage: 2, canaryErr: 0.1, verdict: 'pass' },
    { weight: 100, stage: 3, canaryErr: 0.1, verdict: 'done' },
  ],
  bad: [
    { weight: 1, stage: 0, canaryErr: 1.2, verdict: 'watching' },
    { weight: 1, stage: 0, canaryErr: 5, verdict: 'fail' },
    { weight: 0, stage: 0, canaryErr: 5, verdict: 'rolledback' },
    { weight: 0, stage: 0, canaryErr: 5, verdict: 'rolledback' },
    { weight: 0, stage: 0, canaryErr: 5, verdict: 'rolledback' },
  ],
};

const STEPS: Record<Version, React.ReactNode[]> = {
  good: [
    <>
      Version <b>1.9</b> goes live for <b>1%</b> of traffic: the canary. The other 99% stay on 1.8, the baseline.
    </>,
    <>
      For 10 minutes an automated check compares the two: error rate 0.10% vs 0.10%, latency the same. <b>Pass.</b>
    </>,
    <>
      Promote to <b>10%</b>. The check runs again: both versions see the same minutes and the same kind of traffic, so any
      difference comes from the new code.
    </>,
    <>
      <b>50%</b>, still healthy. Each step exposes more users only after the last one proved itself.
    </>,
    <>
      <b>100%</b>: 1.9 is the new stable version. Nobody had to watch dashboards; the rollout watched itself.
    </>,
  ],
  bad: [
    <>
      Version <b>1.9</b> goes live for <b>1%</b> of traffic: the canary. The other 99% stay on 1.8, the baseline.
    </>,
    <>
      The check sees trouble: the canary fails <b>5%</b> of requests, the baseline 0.1%. <b>Fail.</b>
    </>,
    <>
      The rollout <b>aborts on its own</b> and traffic shifts back to 1.8 within seconds. No human had to notice first.
    </>,
    <>
      Blast radius: 1% of 1,000 requests a second, for 10 minutes at most: <b>300 failed requests</b> at most. Shipped to
      everyone, the bug fails 3,000 a minute.
    </>,
    <>
      The team investigates 1.9 in working hours. No page, no incident, and almost none of the error budget spent.
    </>,
  ],
};

const VERDICT: Record<Verdict, { label: string; tone: Tone; solid?: boolean }> = {
  watching: { label: 'analysing…', tone: 'neutral' },
  pass: { label: 'pass: promote', tone: 'ok', solid: true },
  fail: { label: 'fail: abort', tone: 'bad', solid: true },
  rolledback: { label: 'rolled back to 1.8', tone: 'bad' },
  done: { label: 'promoted: 1.9 is stable', tone: 'ok', solid: true },
};

function StageTrack({ frame }: { frame: Frame }) {
  const aborted = frame.verdict === 'fail' || frame.verdict === 'rolledback';
  return (
    <div className="flex items-center justify-center gap-1.5 sm:gap-2">
      {STAGES.map((s, i) => {
        const done = !aborted && (i < frame.stage || (i === frame.stage && (frame.verdict === 'pass' || frame.verdict === 'done')));
        const current = i === frame.stage;
        const failed = aborted && current;
        return (
          <React.Fragment key={s}>
            {i > 0 && <span className={`h-[2px] w-4 rounded-full sm:w-8 ${i <= frame.stage && !aborted ? 'bg-accent' : 'bg-line-2'}`} />}
            <motion.span
              initial={false}
              animate={{ scale: current ? 1.06 : 1, opacity: current || done ? 1 : 0.45 }}
              className={[
                'inline-flex items-center gap-1 rounded-full border px-2.5 py-1 font-mono text-[12px] font-semibold transition-colors duration-300',
                failed
                  ? 'border-bad-line bg-bad-soft text-bad'
                  : done
                    ? 'border-ok-line bg-ok-soft text-ok'
                    : current
                      ? 'border-accent-line bg-accent-soft text-accent-ink'
                      : 'border-line-2 bg-surface text-ink-3',
              ].join(' ')}
            >
              {failed ? <X className="size-3" /> : done ? <Check className="size-3" /> : null}
              {s}%
            </motion.span>
          </React.Fragment>
        );
      })}
    </div>
  );
}

function CanaryScene({ frame, showBlast }: { frame: Frame; showBlast: boolean }) {
  const v = VERDICT[frame.verdict];
  const canaryTone: Tone = frame.canaryErr > 1 ? 'bad' : 'ok';
  const canaryWidth = frame.weight === 0 ? 0 : Math.max(frame.weight, 2.5);
  return (
    <div className="mx-auto grid w-full max-w-[640px] gap-7">
      <StageTrack frame={frame} />

      <div>
        <div className="flex h-11 w-full overflow-hidden rounded-xl border border-line-2 bg-surface-2">
          <motion.div
            className="flex h-full shrink-0 items-center justify-center overflow-hidden whitespace-nowrap bg-surface-3 font-mono text-[11.5px] font-medium text-ink-2"
            initial={false}
            animate={{ width: `${100 - canaryWidth}%` }}
            transition={{ type: 'spring', stiffness: 150, damping: 24 }}
          >
            {frame.weight < 85 && <>1.8 · {100 - frame.weight}%</>}
          </motion.div>
          <motion.div
            className="flex h-full shrink-0 items-center justify-center overflow-hidden whitespace-nowrap border-l-2 border-surface bg-accent font-mono text-[11.5px] font-semibold text-on-accent"
            initial={false}
            animate={{ width: `${canaryWidth}%` }}
            transition={{ type: 'spring', stiffness: 150, damping: 24 }}
          >
            {frame.weight >= 15 && <>1.9 · {frame.weight}%</>}
          </motion.div>
        </div>
        <div className="mt-1.5 flex justify-between font-mono text-[11px] text-ink-3">
          <span>stable 1.8</span>
          <span className={frame.weight > 0 ? 'text-accent-ink' : 'text-ink-4'}>canary 1.9 · {frame.weight}% of traffic</span>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-line-2 bg-surface p-4 shadow-xs">
          <Meter label="baseline 1.8 · error rate" value={BASELINE_ERR} max={6} tone="ok" format={(x) => `${x.toFixed(2)}%`} />
        </div>
        <div
          className={`rounded-2xl border bg-surface p-4 shadow-xs transition-colors duration-300 ${frame.weight === 0 ? 'border-line opacity-60' : canaryTone === 'bad' ? 'border-bad-line' : 'border-line-2'}`}
        >
          <Meter label="canary 1.9 · error rate" value={frame.canaryErr} max={6} tone={canaryTone} format={(x) => `${x.toFixed(2)}%`} />
        </div>
      </div>

      <div className="flex justify-center">
        <Chip tone={v.tone} solid={v.solid}>
          {v.label}
        </Chip>
      </div>

      {showBlast && (
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          className="grid grid-cols-2 gap-4 border-t border-line pt-5"
        >
          <Stat value="≤ 300" label="failed requests with the canary" tone="ok" />
          <Stat value="3,000 a min" label="if shipped to everyone" tone="bad" />
        </motion.div>
      )}
    </div>
  );
}

function CanaryRollout() {
  const [version, setVersion] = useState<Version>('good');
  return (
    <Figure
      key={version}
      title="A canary rollout that checks itself"
      onReset={() => setVersion('good')}
      kind="sim"
      steps={STEPS[version]}
      controls={
        <Controls>
          <Segmented<Version>
            label="Version 1.9 is secretly…"
            value={version}
            onChange={setVersion}
            options={[
              { value: 'good', label: 'Healthy' },
              { value: 'bad', label: 'Buggy' },
            ]}
          />
        </Controls>
      }
    >
      {(step) => <CanaryScene frame={FRAMES[version][step]} showBlast={version === 'bad' && step >= 3} />}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 2: feature flags                                             */
/* ------------------------------------------------------------------ */

const EMPLOYEES = new Set([12, 37, 64, 88]);
const FIVE_PERCENT = new Set([5, 23, 46, 71, 95]);

type FlagState = { employees: boolean; customers: number; killed?: boolean };

const FLAG_FRAMES: FlagState[] = [
  { employees: false, customers: 0 },
  { employees: true, customers: 0 },
  { employees: true, customers: 5 },
  { employees: false, customers: 0, killed: true },
  { employees: true, customers: 100 },
];

const flagSteps = [
  <>
    The new checkout code is <b>deployed</b> to every server, but switched off. Nobody sees it yet.
  </>,
  <>
    Turn it on for <b>employees</b> first. They use the real product, and they’ll say what’s broken.
  </>,
  <>
    Then <b>5% of customers</b>, picked at random but sticky: the same person always gets the same answer.
  </>,
  <>
    Errors climb? Flip the <b>kill switch</b>. Everyone is back on the old checkout in seconds: no build, no deploy.
  </>,
  <>
    Fixed and healthy, ramp up to <b>100%</b>. Then delete the flag, so dead switches don’t pile up in your code.
  </>,
];

function FeatureFlag() {
  return (
    <Figure title="Deploy is not release: a feature flag" steps={flagSteps}>
      {(step) => {
        const f = FLAG_FRAMES[step];
        const on = (i: number) => f.customers === 100 || (f.employees && EMPLOYEES.has(i)) || (f.customers === 5 && FIVE_PERCENT.has(i));
        const count = Array.from({ length: 100 }, (_, i) => i).filter(on).length;
        return (
          <div className="mx-auto grid max-w-[680px] items-center justify-items-center gap-8 sm:grid-cols-[auto_1fr]">
            <div>
              <Cells
                cols={10}
                size={24}
                items={Array.from({ length: 100 }, (_, i) => ({
                  key: String(i),
                  tone: on(i) ? 'accent' : undefined,
                  label: EMPLOYEES.has(i) && step >= 1 && step <= 2 ? 'E' : undefined,
                }))}
              />
              <div className="mt-2 text-center font-mono text-[11px] text-ink-3">
                100 users · <span className="text-accent-ink">{count} see the new checkout</span>
              </div>
            </div>
            <div className="flex w-full max-w-[300px] flex-col gap-3">
              <div className="flex items-center gap-2">
                <Flag className="size-4 text-ink-3" />
                <span className="font-mono text-[13px] font-semibold text-ink">new-checkout</span>
                <Chip tone={f.killed ? 'bad' : count > 0 ? 'ok' : 'neutral'} solid={!!f.killed}>
                  {f.killed ? 'killed' : count > 0 ? 'on' : 'off'}
                </Chip>
              </div>
              <KV
                rows={[
                  ['deployed to', 'every server'],
                  ['employees', f.employees ? 'on' : 'off'],
                  ['customers', `${f.customers}%`],
                ]}
                highlight={step === 1 ? [1] : step === 2 || step === 4 ? [2] : step === 3 ? [1, 2] : [0]}
              />
            </div>
          </div>
        );
      }}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* The lesson                                                          */
/* ------------------------------------------------------------------ */

const ROLLOUT = `apiVersion: argoproj.io/v1alpha1
kind: Rollout
metadata:
  name: checkout
spec:
  replicas: 10
  strategy:
    canary:
      canaryService: checkout-canary # Services for the canary and stable pods
      stableService: checkout-stable
      trafficRouting:
        nginx:
          stableIngress: checkout # NGINX splits requests, so 1% really is 1%
      canaryMetadata:
        labels: { track: canary }
      stableMetadata:
        labels: { track: stable }
      analysis:
        templates:
          - templateName: canary-vs-stable
      steps:
        - setWeight: 1
        - pause: { duration: 10m }
        - setWeight: 10
        - pause: { duration: 10m }
        - setWeight: 50
        - pause: { duration: 10m }
  # selector and pod template: the same as in a Deployment`;

const ANALYSIS = `apiVersion: argoproj.io/v1alpha1
kind: AnalysisTemplate
metadata:
  name: canary-vs-stable
spec:
  metrics:
    - name: extra-error-rate
      interval: 1m
      failureLimit: 2
      # pass while the canary fails at most 0.5 percentage points more often than stable
      successCondition: result[0] < 0.005
      provider:
        prometheus:
          address: http://prometheus.monitoring:9090
          # assumes Prometheus copies each pod's track label onto its metrics
          query: |
            (
              sum(rate(http_requests_total{app="checkout", track="canary", code=~"5.."}[5m]))
              / sum(rate(http_requests_total{app="checkout", track="canary"}[5m]))
            )
            -
            (
              sum(rate(http_requests_total{app="checkout", track="stable", code=~"5.."}[5m]))
              / sum(rate(http_requests_total{app="checkout", track="stable"}[5m]))
            )`;

const FLAG_CODE = `import { OpenFeature } from '@openfeature/server-sdk';

// A provider (flagd, LaunchDarkly, Unleash…) is registered once at startup.
const flags = OpenFeature.getClient();

app.post('/checkout', async (req, res) => {
  // Off unless the flag service says otherwise for this user.
  const useNewCheckout = await flags.getBooleanValue('new-checkout', false, {
    targetingKey: req.user.id,
  });
  return useNewCheckout ? newCheckout(req, res) : oldCheckout(req, res);
});`;

export default function SafeReleases() {
  return (
    <>
      <Lead>
        Most outages start with a change: a deploy, a config push, a flag flipped. Google’s SRE book puts it at roughly 70%. You
        can’t stop changing things, so make every change small, reversible and seen by a few users before it reaches everyone.
      </Lead>

      <h2>How many users can a bad change reach?</h2>
      <p>
        Every release is a bet that the new version works. SRE doesn’t ask “will it break?” but “if it breaks, how many people
        notice, and for how long?” That’s the <b>blast radius</b>: the share of users exposed, times how long they’re exposed.
      </p>
      <p>
        A big-bang deploy puts everyone on the new version within minutes. If it’s bad, everyone has a bad time until someone
        notices and rolls back, and the last lesson showed how long noticing can take. Two levers shrink the blast radius:
        expose fewer users at first, and notice sooner. A canary pulls both.
      </p>

      <h2>Canary: let 1% find the bug</h2>
      <p>
        A{' '}
        <Term def="Named after the canaries coal miners took underground: the bird reacted to bad air before the miners did.">
          canary release
        </Term>{' '}
        sends a small slice of traffic, say 1%, to the new version while everyone else stays on the old one. An automated check
        compares the two over the same minutes, so any difference in errors or latency comes from the new version. Pass, and the
        slice grows: 10%, 50%, 100%. Fail, and traffic snaps back on its own.
      </p>
      <p>Run the same rollout twice: once with a healthy version, once with a buggy one.</p>

      <CanaryRollout />

      <p>
        In both runs nobody stared at a dashboard. The buggy version reached 1% of traffic and stopped itself: a few hundred
        failed requests instead of tens of thousands, and an error budget that barely moved.
      </p>
      <p>
        Here is that plan in Argo Rollouts, a Kubernetes controller for progressive delivery: traffic steps with pauses, plus a
        Prometheus query that fails the rollout if the canary errors more than the stable version.
      </p>

      <CodeTabs
        tabs={[
          { label: 'rollout.yaml', lang: 'yaml', code: ROLLOUT, highlight: [22, 24, 26] },
          { label: 'analysis.yaml', lang: 'yaml', code: ANALYSIS, highlight: [11] },
        ]}
      />

      <Warning title="1% needs a traffic router">
        Without a service mesh or a smart ingress, a rollout can only split traffic by counting pods. With 10 replicas the
        smallest canary is one pod: about 10% of traffic. A true 1% canary needs something that splits individual requests,
        such as NGINX in the example above, Istio or a cloud load balancer.
      </Warning>

      <h2>Separate deploy from release</h2>
      <p>
        A <b>feature flag</b> is an <code>if</code> statement you can change without deploying. The new code ships to every
        server switched off, and you turn it on later, for chosen users, from a dashboard. <i>Deploying</i> (putting code on
        servers) and <i>releasing</i> (letting users see it) become two separate decisions.
      </p>

      <FeatureFlag />

      <p>
        In code, a flag check is one call. OpenFeature is a vendor-neutral API for this, so the flag service behind it can
        change without touching the code:
      </p>

      <CodeBlock lang="ts" title="checkout.ts" code={FLAG_CODE} highlight={[8, 9, 10]} />

      <p>
        Flags give you the fastest rollback there is: no build, no deploy, just a switch. The price is clutter, because every
        flag is a branch in your code. Delete each one once its rollout is done.
      </p>

      <h2>Rolling, blue/green, canary: which when?</h2>
      <Table
        head={['Strategy', 'How it works', 'Undo', 'Who a bad version reaches']}
        rows={[
          ['Rolling update', 'Replace old instances with new ones, a few at a time', 'Another rollout: minutes', 'Everyone, eventually'],
          ['Blue/green', 'Start the new version (green) beside the old (blue), then switch all traffic at once', 'Switch back: seconds', 'Everyone, until you switch back'],
          ['Canary', 'Send a small, growing share of traffic to the new version, checking at each step', 'Shift traffic back: seconds', 'Only the canary slice'],
          ['Feature flag', 'Ship the code dark, then turn it on per user or per percentage', 'Flip the flag: seconds', 'Only the users it’s on for'],
        ]}
      />
      <p>
        They combine well. A common setup ships every deploy as a canary and puts big features behind flags, so most bad
        changes get two chances to be caught while they’re still small.
      </p>
      <p>
        All of these assume you can go back. Code is easy to roll back; data is not. If version 1.9 renames a database column,
        rolling back to 1.8 breaks, because 1.8 still looks for the old name. Careful teams split such a change into steps that
        each work with both versions, often called <b>expand and contract</b>: add the new column, ship code that writes both,
        move reads over, and drop the old column only once nothing uses it.
      </p>

      <InProduction title="Config is code too">
        Many famous outages came from configuration, not code: a bad routing rule, a mistyped limit, a flag switched on for
        everyone at once. Mature teams push config through the same staged rollout as code, one region or one percent at a time.
      </InProduction>

      <Deeper title="Why compare with the baseline, not a fixed number?">
        <p>
          Error rates move with time of day, traffic mix and outside services. If a payment provider is slow and both versions
          see 0.3% errors, that isn’t the canary’s fault. Comparing the canary with the stable version over the same minutes
          cancels those effects out.
        </p>
        <p>
          Automated canary analysis tools, such as Kayenta for Spinnaker, go further: they compare many metrics at once with a
          statistical test and score how closely the canary matches the baseline.
        </p>
      </Deeper>

      <Quiz
        question="A new version fails 5% of requests. It goes out as a canary on 1% of traffic, and automated analysis rolls it back after 10 minutes. Compared with deploying it to everyone, what did the canary achieve?"
        options={[
          'Nothing: the bug still reached production',
          'It made the bug impossible',
          'It cut the number of failed requests by roughly 100 times or more',
          'It made the rollback slower',
        ]}
        answer={2}
        explain="Canaries don’t prevent bugs; they shrink the blast radius. 1% of traffic for ten minutes, instead of 100% until someone notices, means a tiny fraction of the failures and almost no error budget spent."
      />

      <Takeaways
        items={[
          <>
            Most outages start with a change, so make changes <b>small, gradual and reversible</b>.
          </>,
          <>
            A <b>canary</b> exposes 1% first and compares it with the old version automatically, so a bad release rolls itself
            back while the blast radius is tiny.
          </>,
          <>
            <b>Feature flags</b> separate deploy from release: code ships dark, and a switch turns it on, or off, in seconds.
          </>,
        ]}
      />
    </>
  );
}
