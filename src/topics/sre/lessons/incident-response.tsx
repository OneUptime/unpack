import React, { useState } from 'react';
import { BellRing, Crown, Globe, Megaphone, User, Wrench } from 'lucide-react';
import {
  Arrow,
  CodeBlock,
  Controls,
  Deeper,
  Figure,
  Group,
  InProduction,
  Lead,
  Node,
  Quiz,
  Col,
  SceneLabel,
  Segmented,
  Stat,
  Table,
  Takeaways,
  Term,
  Warning,
  Waterfall,
  type WaterfallSpan,
} from '../../../learn';

/* ------------------------------------------------------------------ */
/* Figure 1: who does what                                             */
/* ------------------------------------------------------------------ */

const roleSteps = [
  <>
    A burn-rate alert <b>pages</b> the on-call engineer. They acknowledge within minutes and take a look: 30% of checkouts are
    failing.
  </>,
  <>
    That’s real, so they <b>declare an incident</b>: open a channel, set the severity to SEV2, and act as{' '}
    <b>incident commander</b> for now.
  </>,
  <>
    The commander coordinates, decides and delegates. They don’t debug. An <b>operations lead</b> works the problem hands-on.
  </>,
  <>
    A <b>communications lead</b> posts to the status page and keeps support updated, so the engineers can focus.
  </>,
  <>
    The ops lead <b>rolls back</b> the last deploy and errors drop to normal: mitigated. The root cause can wait for a calm
    postmortem.
  </>,
];

// Arrows that point down on narrow screens and right on wide ones (the row needs ~860 px).
function Link({ label, active, flow }: { label: string; active: boolean; flow: boolean }) {
  return (
    <>
      <div className="lg:hidden">
        <Arrow dir="down" length={28} label={label} active={active} flow={flow} />
      </div>
      <div className="hidden w-[92px] shrink-0 self-stretch lg:flex">
        <Arrow dir="right" label={label} active={active} flow={flow} className="flex-1" />
      </div>
    </>
  );
}

function WhoDoesWhat() {
  return (
    <Figure title="Who does what in an incident" steps={roleSteps}>
      {(step) => {
        const declared = step >= 1;
        const fixed = step === 4;
        return (
          <div className="flex flex-col items-center gap-3 lg:flex-row lg:justify-center">
            <Node
              icon={BellRing}
              label="Burn-rate alert"
              sub={fixed ? 'back to normal' : 'checkout · 300×'}
              tone={fixed ? 'ok' : 'bad'}
              status={fixed ? 'ok' : 'bad'}
              active={step === 0}
              size="sm"
              className="w-[200px] shrink-0 lg:w-[178px]"
            />
            <Link label="pages" active={step === 0} flow={step === 0} />
            <Group
              label={declared ? '#inc-2318 · SEV2' : 'no incident yet'}
              tone={fixed ? 'ok' : declared ? 'accent' : 'neutral'}
              dashed={!declared}
              className="w-full max-w-[280px] shrink-0 lg:w-[260px]"
            >
              <Col gap={2} align="stretch">
                <Node
                  icon={declared ? Crown : User}
                  label={declared ? 'Incident commander' : 'On-call engineer'}
                  sub={declared ? 'coordinates, decides' : 'acknowledged the page'}
                  active={step === 0 || step === 1}
                  size="sm"
                />
                <Node
                  icon={Wrench}
                  label="Operations lead"
                  sub={step < 2 ? 'not assigned yet' : fixed ? 'rolled back the deploy' : 'works the problem'}
                  ghost={step < 2}
                  tone={fixed ? 'ok' : 'neutral'}
                  active={step === 2 || step === 4}
                  size="sm"
                />
                <Node
                  icon={Megaphone}
                  label="Comms lead"
                  sub={step < 3 ? 'not assigned yet' : 'updates customers'}
                  ghost={step < 3}
                  active={step === 3}
                  size="sm"
                />
              </Col>
            </Group>
            <Link label="updates" active={step >= 3} flow={step === 3} />
            <Node
              icon={Globe}
              label="Status page"
              sub={step < 3 ? 'still all green' : fixed ? 'Monitoring' : 'Investigating'}
              status={step < 3 ? 'idle' : fixed ? 'ok' : 'warn'}
              active={step === 3}
              size="sm"
              className="w-[200px] shrink-0 lg:w-[178px]"
            />
          </div>
        );
      }}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 2: run the first hour                                        */
/* ------------------------------------------------------------------ */

type Detect = 'alert' | 'customer';
type Move = 'rollback' | 'debug';

const DETECT_MIN: Record<Detect, number> = { alert: 4, customer: 22 };
const ACK_MIN = 3;
const MOVES: Record<Move, { diagnose: string; diagnoseMin: number; act: string; actMin: number }> = {
  rollback: { diagnose: 'What changed?', diagnoseMin: 3, act: 'Roll back', actMin: 4 },
  debug: { diagnose: 'Find the bug', diagnoseMin: 25, act: 'Ship a fix', actMin: 22 },
};
const FAILED_PER_MIN = 300; // 30% of ~1,000 checkout attempts a minute
const BUDGET_MIN = 43.2; // 99.9% over 30 days

function FirstHour() {
  const [detect, setDetect] = useState<Detect>('alert');
  const [move, setMove] = useState<Move>('rollback');
  const m = MOVES[move];
  const d = DETECT_MIN[detect];
  const ack = d + ACK_MIN;
  const diagnosed = ack + m.diagnoseMin;
  const mitigated = diagnosed + m.actMin;
  const budgetPct = Math.round(((0.3 * mitigated) / BUDGET_MIN) * 100);
  const tone = mitigated <= 15 ? 'ok' : mitigated <= 35 ? 'warn' : 'bad';

  const spans: WaterfallSpan[] = [
    { key: 'impact', label: 'Users affected', start: 0, end: mitigated, tone: 'bad' },
    { key: 'detect', label: detect === 'alert' ? 'Alert fires' : 'Customer calls', start: 0, end: d, tone: 'info' },
    { key: 'ack', label: 'Acknowledge', start: d, end: ack, tone: 'info' },
    { key: 'diagnose', label: m.diagnose, start: ack, end: diagnosed, tone: 'warn' },
    { key: 'act', label: m.act, start: diagnosed, end: mitigated, tone: 'ok', state: 'active' },
  ];
  if (move === 'rollback') {
    spans.push({ key: 'later', label: 'Root-cause fix', start: mitigated, end: 80, tone: 'neutral', state: 'ghost', note: 'tomorrow, calmly' });
  }

  return (
    <Figure
      title="Run the first hour"
      onReset={() => {
        setDetect('alert');
        setMove('rollback');
      }}
      kind="sim"
      controls={
        <Controls>
          <Segmented<Detect>
            label="Who notices first?"
            value={detect}
            onChange={setDetect}
            options={[
              { value: 'alert', label: 'A burn-rate alert' },
              { value: 'customer', label: 'A customer' },
            ]}
          />
          <Segmented<Move>
            label="First move"
            value={move}
            onChange={setMove}
            options={[
              { value: 'rollback', label: 'Roll back the deploy' },
              { value: 'debug', label: 'Debug the code' },
            ]}
          />
        </Controls>
      }
    >
      <div className="mx-auto grid max-w-[760px] gap-7">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <Stat size="sm" value={`${d} min`} label="time to detect" tone={detect === 'alert' ? 'ok' : 'warn'} />
          <Stat size="sm" value={`${ACK_MIN} min`} label="time to acknowledge" />
          <Stat size="sm" value={`${mitigated} min`} label="time to mitigate" tone={tone} />
          <Stat size="sm" value={(FAILED_PER_MIN * mitigated).toLocaleString('en-US')} label="failed checkouts" tone={tone} />
        </div>
        <Waterfall spans={spans} total={80} ticks={4} labelWidth="40%" format={(v) => `${Math.round(v)} min`} />
        <SceneLabel className="!mt-0 !text-[14px]">
          A bad deploy makes 30% of checkouts fail. Users are hurt for <b>{mitigated} minutes</b>, which spends{' '}
          <b>{budgetPct}%</b> of the month’s error budget
          {move === 'rollback' ? '. The bug gets fixed tomorrow, without anyone watching the clock.' : ', all of it while someone debugs under pressure.'}
        </SceneLabel>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* The lesson                                                          */
/* ------------------------------------------------------------------ */

const ROLLBACK = `$ kubectl rollout history deployment/checkout
deployment.apps/checkout
REVISION  CHANGE-CAUSE
41        <none>
42        <none>

$ kubectl rollout undo deployment/checkout
deployment.apps/checkout rolled back

$ kubectl rollout status deployment/checkout
Waiting for deployment "checkout" rollout to finish: 2 of 3 updated replicas are available...
deployment "checkout" successfully rolled out`;

const STATUS = `Investigating · 14:12 UTC
Some customers can't complete checkout. We're investigating and will update by 14:45.

Identified · 14:20 UTC
The cause is a change we deployed at 14:05. We're rolling it back now.

Monitoring · 14:27 UTC
Checkout is working again. We're watching closely to make sure it stays that way.

Resolved · 15:05 UTC
Between 14:06 and 14:24 UTC about 30% of checkout attempts failed. We'll publish a
full review of what happened and what we're changing.`;

export default function IncidentResponse() {
  return (
    <>
      <Lead>
        Most outages aren’t made worse by the bug. They’re made worse by confusion: five people debugging the same thing, nobody
        telling customers, and nobody sure who decides. A good incident response is calm on purpose, and its first hour follows a
        script.
      </Lead>

      <h2>Minute zero: someone has to notice</h2>
      <p>
        An incident starts when users start hurting, not when you find out. The gap between the two is your{' '}
        <b>time to detect</b>. With burn-rate alerts it’s minutes. Without them it’s however long an annoyed customer takes to
        reach support, and support to reach an engineer.
      </p>
      <p>
        The alert pages the{' '}
        <Term def="The engineer whose turn it is to answer alerts, day or night, usually for a week at a time.">on-call</Term>{' '}
        engineer, who acknowledges it, which stops it escalating to the next person, and takes a first look. If users really are
        affected, they don’t quietly start fixing. They <b>declare an incident</b>.
      </p>

      <h2>Clear roles, one channel</h2>
      <p>Declaring an incident sets up a small, temporary team with three roles that cover almost everything:</p>
      <ul>
        <li>
          <b>Incident commander (IC).</b> Coordinates, decides and delegates, and keeps the big picture. Does <i>not</i> debug.
          The first responder holds the role until they hand it over.
        </li>
        <li>
          <b>Operations lead.</b> Works the problem hands-on: dashboards, logs, rollbacks. Big incidents have several, each on one
          thread of work.
        </li>
        <li>
          <b>Communications lead.</b> Updates the status page, support and leadership on a fixed rhythm, so engineers aren’t
          interrupted every five minutes.
        </li>
      </ul>
      <p>
        In a small team one person may hold two roles. What matters is that everyone knows who holds which. Everyone works in
        one channel, such as <code>#inc-2318-checkout</code>, so the timeline writes itself as people talk.
      </p>

      <WhoDoesWhat />

      <p>
        The severity decides how loud the response is. Names vary between companies, but most use three or four levels, and the
        rule of thumb is to declare high and downgrade later: closing a small incident early is cheap, starting a big one late is
        not.
      </p>

      <Table
        head={['Level', 'What it means', 'Example', 'Response']}
        rows={[
          ['SEV1', 'Most users can’t use a core feature', 'Checkout down for everyone', 'Page now, all hands, public updates every 30 min'],
          ['SEV2', 'A core feature is degraded, or some users are blocked', 'Checkout failing for 30% of users', 'Page on-call, update the status page'],
          ['SEV3', 'Limited impact, and a workaround exists', 'One payment method failing', 'Fix in working hours'],
        ]}
      />

      <h2>Mitigate first, fix later</h2>
      <p>
        The most important habit in incident response: <b>stop the bleeding before you look for the cause</b>. If errors started
        right after a deploy, roll it back, even if you’re not sure it’s the culprit. If one region is sick, move traffic away.
        Understanding can wait until users are fine.
      </p>
      <p>
        That feels backwards to engineers, who want to understand first. Run the same incident both ways:
      </p>

      <FirstHour />

      <p>
        Rolling back first turns a 54-minute problem into a 14-minute one, and a good alert saves another 18 minutes over waiting
        for a customer to tell you. Most of the difference is diagnosis: finding a bug under pressure is slow, while asking
        “what changed in the last hour?” takes seconds. On Kubernetes the rollback itself is one command:
      </p>

      <CodeBlock lang="bash" title="roll back the last deploy" code={ROLLBACK} highlight={[7]} />

      <p>
        Averaged over many incidents, those times become <b>MTTD</b> (mean time to detect), <b>MTTA</b> (to acknowledge) and{' '}
        <b>MTTR</b>. Watch the R: teams use it for recover, restore, repair or resolve, which can be hours apart. Write down which
        one you mean.
      </p>

      <Warning title="Don’t fix forward under pressure">
        A hot fix written in a hurry, reviewed by nobody and shipped mid-incident can stack a second bug on the first. Go back to
        a known-good state instead: roll back, fail over, or switch the feature flag off.
      </Warning>

      <h2>Tell people what’s happening</h2>
      <p>
        Silence is the worst status update. Customers who see errors next to an all-green status page assume you don’t know or
        don’t care. Post early, even if all you know is that you’re investigating, and always promise when the next update will
        come.
      </p>

      <CodeBlock lang="text" title="status page updates" code={STATUS} />

      <p>
        Host the status page apart from your product so it stays up when you’re down. OneUptime, the company behind Unpack,
        runs on-call schedules and hosted status pages, and several other tools do the same.
      </p>
      <p>
        An incident isn’t over when the graphs turn green. Mitigated means users are fine for now; resolved means you’re
        confident it won’t come straight back. Keep watching for a while, post the final update, then close the incident and
        schedule the postmortem while everyone still remembers the details.
      </p>

      <InProduction title="Hand over, don’t burn out">
        Long incidents rotate the commander every few hours with an explicit handover: “You are now IC. Here’s what we know, what
        we’re trying, and the next update is due at 15:30.” Tired people make bad calls, and everyone should know who is in
        charge right now.
      </InProduction>

      <Deeper title="Why MTTR is a slippery number">
        <p>
          Incidents vary wildly. A two-minute blip and a nine-hour data-corruption saga average into a number that describes
          neither, and with only a handful of serious incidents a quarter the average swings on luck.
        </p>
        <p>
          Many teams look instead at each serious incident’s timeline, at the spread of times rather than the mean, and at user
          impact: how many requests failed and how much error budget went with them.
        </p>
      </Deeper>

      <Quiz
        question="Errors spiked ten minutes ago, right after a deploy, and checkout is failing for many users. What’s the best first move?"
        options={[
          'Read the new code until you find the bug',
          'Roll back the deploy, then investigate',
          'Wait 15 minutes to see if it recovers on its own',
          'Call a meeting with the whole team to discuss',
        ]}
        answer={1}
        explain="Mitigate first. Going back to the last known-good version takes minutes and ends the user impact before you even know the cause. Debugging can happen once users are fine."
      />

      <Takeaways
        items={[
          <>
            Declare early and assign <b>roles</b>: a commander who coordinates, an operations lead who fixes, a communications
            lead who updates.
          </>,
          <>
            <b>Mitigate first</b>: roll back, fail over or flip the flag. The root cause can wait until users are fine.
          </>,
          <>
            Communicate on a <b>rhythm</b>: status page early, next update time promised, a public review afterwards.
          </>,
        ]}
      />
    </>
  );
}
