import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, FileWarning, PenLine, Users } from 'lucide-react';
import {
  Analogy,
  Button,
  Chip,
  CodeBlock,
  Controls,
  Deeper,
  Figure,
  InProduction,
  Lead,
  Quiz,
  SceneLabel,
  Takeaways,
  Term,
  Warning,
} from '../../../learn';

/* ------------------------------------------------------------------ */
/* Figure 1: the Swiss cheese model                                    */
/* ------------------------------------------------------------------ */

const H = 176; // height of a slice, px
const HOLE = 34;
const MID = H / 2;

const LAYERS = [
  { key: 'review', label: 'Review', x: 22, hole: 36 },
  { key: 'tests', label: 'Tests', x: 40, hole: 138 },
  { key: 'staging', label: 'Staging', x: 58, hole: 46 },
  { key: 'rollout', label: 'Rollout', x: 76, hole: 132 },
];

type LayerState = 'idle' | 'missed' | 'plugged';

const spring = { type: 'spring', stiffness: 140, damping: 22 } as const;

function Slice({ x, hole, state, label }: { x: number; hole: number; state: LayerState; label: string }) {
  const top = hole - HOLE / 2;
  const bottom = H - (hole + HOLE / 2);
  const part = 'absolute inset-x-0 overflow-hidden rounded-[9px] border bg-surface transition-colors duration-300';
  const edge = state === 'missed' ? 'border-bad-line' : 'border-warn-line';
  return (
    <div className="absolute top-0" style={{ left: `${x}%` }}>
      <div className="relative -translate-x-1/2" style={{ width: 24, height: H }}>
        <motion.div className={`${part} ${edge} top-0`} initial={false} animate={{ height: top }} transition={spring}>
          <div className="size-full bg-warn-soft" />
        </motion.div>
        <motion.div className={`${part} ${edge} bottom-0`} initial={false} animate={{ height: bottom }} transition={spring}>
          <div className="size-full bg-warn-soft" />
        </motion.div>
        <motion.div
          className="absolute inset-x-[3px] rounded-[7px] bg-ok"
          style={{ top: top + 3, height: HOLE - 6 }}
          initial={false}
          animate={{ opacity: state === 'plugged' ? 1 : 0, scale: state === 'plugged' ? 1 : 0.3 }}
          transition={spring}
        />
      </div>
      <div className="absolute left-0 -translate-x-1/2 text-center" style={{ top: H + 10 }}>
        <div className="whitespace-nowrap text-[12px] font-semibold text-ink-2">{label}</div>
        <div
          className={`whitespace-nowrap font-mono text-[10.5px] transition-colors duration-300 ${
            state === 'missed' ? 'text-bad' : state === 'plugged' ? 'text-ok' : 'text-transparent'
          }`}
        >
          {state === 'plugged' ? 'plugged' : 'missed'}
        </div>
      </div>
    </div>
  );
}

const cheeseSteps = [
  <>
    A one-character <b>typo</b> slips into a config change. Four layers of defence stand between it and users, and any one
    of them could stop it.
  </>,
  <>
    <b>Review</b> missed it: the change was 2,000 lines, mostly generated, and the typo hid in the noise.
  </>,
  <>
    <b>Tests</b> missed it: nothing checked the currency codes in the config against the real list.
  </>,
  <>
    <b>Staging</b> missed it: test checkouts there only ever paid in US dollars, so euros were never tried.
  </>,
  <>
    The <b>rollout</b> missed it: config skipped the canary and reached every server at once. The holes lined up, and users
    were hurt.
  </>,
  <>
    The postmortem asks why each layer had a hole, then <b>plugs them</b>. Typos will happen again. Next time, four layers
    can stop one.
  </>,
];

function SwissCheese() {
  return (
    <Figure title="How a small mistake reaches users" steps={cheeseSteps}>
      {(step) => {
        const final = step === 5;
        const reach = final ? LAYERS[0].x : step === 4 ? 100 : LAYERS[step].x;
        const usersTone = step === 4 ? 'border-bad-line text-bad shadow-[0_0_0_5px_var(--bad-soft)]' : final ? 'border-ok-line text-ok' : 'border-line-2 text-ink-3';
        return (
          <div className="mx-auto w-full max-w-[560px]">
            <div className="relative" style={{ height: H + 50 }}>
              {/* the hazard's path */}
              <motion.div
                className="absolute inset-x-0 h-[3px] origin-left rounded-full bg-bad"
                style={{ top: MID - 1.5 }}
                initial={false}
                animate={{ scaleX: reach / 100 }}
                transition={{ type: 'spring', stiffness: 80, damping: 20 }}
              />

              {LAYERS.map((l, i) => (
                <Slice
                  key={l.key}
                  x={l.x}
                  label={l.label}
                  hole={step >= i + 1 ? MID : l.hole}
                  state={final ? 'plugged' : step >= i + 1 ? 'missed' : 'idle'}
                />
              ))}

              <div className="absolute left-0 flex flex-col items-center" style={{ top: MID - 18 }}>
                <span className="grid size-9 place-items-center rounded-full border border-bad-line bg-surface text-bad">
                  <FileWarning className="size-[17px]" />
                </span>
                <span className="mt-1.5 font-mono text-[10.5px] text-bad">typo</span>
              </div>

              <div className="absolute right-0 flex flex-col items-center" style={{ top: MID - 18 }}>
                <span className={`grid size-9 place-items-center rounded-full border bg-surface transition-all duration-300 ${usersTone}`}>
                  <Users className="size-[17px]" />
                </span>
                <span className="mt-1.5 text-[11px] font-semibold text-ink-2">Users</span>
              </div>
            </div>
            <SceneLabel>
              James Reason’s <b>Swiss cheese model</b>: every layer has holes. Harm gets through only when they line up.
            </SceneLabel>
          </div>
        );
      }}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 2: rewrite blame as a finding                                */
/* ------------------------------------------------------------------ */

const CARDS = [
  {
    key: 'typo',
    blame: 'Alex typed ERU instead of EUR.',
    finding: 'Typos are normal. Nothing between the keyboard and production checked the currency codes.',
    action: 'Add a test that checks every code against the ISO 4217 list.',
  },
  {
    key: 'review',
    blame: 'The reviewer should have caught it.',
    finding: 'The change was 2,000 lines, mostly generated. Nobody can review that well.',
    action: 'Collapse generated files in review, so people read only hand-written lines.',
  },
  {
    key: 'staging',
    blame: 'QA signed it off in staging.',
    finding: 'Staging only tests checkouts in US dollars, so euro payments were never tried.',
    action: 'Run staging checkouts in every currency we accept.',
  },
  {
    key: 'rollout',
    blame: 'Ops pushed it everywhere at once.',
    finding: 'Config changes skip the canary by design, so every one of them reaches all servers at once.',
    action: 'Send config through the same canary as code.',
  },
];

function RewriteBlame() {
  const [done, setDone] = useState<string[]>([]);
  const toggle = (key: string) => setDone((d) => (d.includes(key) ? d.filter((k) => k !== key) : [...d, key]));
  const all = done.length === CARDS.length;

  return (
    <Figure
      title="Rewrite blame as a finding"
      kind="play"
      onReset={() => setDone([])}
      controls={
        <Controls>
          <Button icon={PenLine} onClick={() => setDone(CARDS.map((c) => c.key))} disabled={all}>
            Rewrite all
          </Button>
          <span className="text-[13px] text-ink-3">
            <b className="tabular text-ink">{done.length}</b> of {CARDS.length} rewritten. Tap a card to flip it.
          </span>
        </Controls>
      }
    >
      <div className="mx-auto grid max-w-[760px] gap-3 sm:grid-cols-2">
        {CARDS.map((c) => {
          const on = done.includes(c.key);
          return (
            <button
              key={c.key}
              type="button"
              onClick={() => toggle(c.key)}
              aria-pressed={on}
              className={[
                'min-h-[168px] rounded-2xl border p-4 text-left transition-colors duration-300',
                on ? 'border-ok-line bg-ok-soft' : 'border-line-2 bg-surface shadow-xs hover:border-line-3',
              ].join(' ')}
            >
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={on ? 'finding' : 'blame'}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.18 }}
                  className="flex h-full flex-col gap-2.5"
                >
                  {on ? (
                    <>
                      <Chip tone="ok">finding</Chip>
                      <p className="text-[14.5px] leading-snug text-ink">{c.finding}</p>
                      <p className="mt-auto flex gap-1.5 text-[13px] leading-snug text-ink-2">
                        <ArrowRight className="mt-[2px] size-3.5 shrink-0 text-ok" />
                        <span>
                          <b>Action:</b> {c.action}
                        </span>
                      </p>
                    </>
                  ) : (
                    <>
                      <Chip tone="bad">blame</Chip>
                      <p className="text-[16px] font-medium leading-snug text-ink">“{c.blame}”</p>
                      <p className="mt-auto text-[12px] text-ink-4">Tap to rewrite it</p>
                    </>
                  )}
                </motion.div>
              </AnimatePresence>
            </button>
          );
        })}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* The lesson                                                          */
/* ------------------------------------------------------------------ */

const POSTMORTEM = `# Postmortem: checkout failures, 12 March
Severity: SEV2 · Status: final · Blameless

## Summary
A typo in a config change (ERU instead of EUR) made every checkout in euros
fail: about 30% of all checkouts, for 18 minutes, until we rolled it back.

## Impact
- 14:06–14:24 UTC: about 5,400 checkout attempts failed
- 12.5% of checkout's 30-day error budget
- 140 support tickets

## Timeline (UTC)
14:05  Config change pushed to every server at once
14:06  Euro checkouts start failing
14:09  Burn-rate alert pages the on-call engineer
14:11  Incident declared, SEV2; status page updated at 14:12
14:20  The config change is identified as the trigger; rollback starts
14:24  Rollback complete; error rate back to normal
15:05  Resolved after 40 minutes of monitoring

## Contributing factors
- The change was 2,000 lines, mostly generated; the typo was easy to miss
- No test checks currency codes against the ISO 4217 list
- Staging only tests checkouts in US dollars
- Config changes skip the canary and reach every server at once

## What went well
- The burn-rate alert paged 3 minutes after errors began
- The rollback took 4 minutes

## Where we got lucky
- It happened on a Tuesday afternoon, with the whole team online

## Action items
- [P1] Send config changes through the canary      owner: Lee    due 26 Mar
- [P1] Test currency codes against ISO 4217        owner: Ana    due 19 Mar
- [P2] Collapse generated files in code review     owner: Tom    due 2 Apr
- [P2] Run staging checkouts in every currency     owner: Priya  due 2 Apr`;

export default function Postmortems() {
  return (
    <>
      <Lead>
        Every outage costs something: failed requests, lost trust, a slice of the error budget. A postmortem makes sure you pay
        for each lesson only once. You write down what happened, find the weak spots that let it happen, and fix them, without
        hunting for someone to blame.
      </Lead>

      <h2>Why blameless?</h2>
      <p>
        A <b>postmortem</b> is a short written review of an incident: what happened, what it cost, why it happened and what
        will change. Most teams agree in advance when one is due: an outage users noticed, any lost data, any time someone had
        to step in by hand, a problem customers found before the monitoring did, or an incident that burned a big slice of
        the error budget.
      </p>
      <p>
        The important word is <b>blameless</b>. A blameless postmortem assumes everyone acted reasonably, given what they knew
        at the time. It asks “why did this look like the right thing to do?” instead of “who did this?”
      </p>
      <p>
        That isn’t about being nice. It’s about getting the facts. When people expect to be punished for mistakes, they explain
        less, skip the embarrassing parts and stop reporting near misses. The postmortem gets thinner and the same weak spots
        stay open. John Allspaw made this case to the software world in 2012, in an Etsy post on blameless postmortems and a
        just culture. Aviation learned it decades earlier.
      </p>

      <Analogy title="How aviation learned to listen">
        Since 1976, NASA’s Aviation Safety Reporting System has let pilots, controllers and mechanics report their own mistakes
        and close calls in confidence, with limited protection from penalties when they do. Thousands of reports arrive every
        month, and they have changed procedures, cockpits and training. Flying got safer because people could speak up.
      </Analogy>

      <h2>“Human error” is where you start, not where you stop</h2>
      <p>
        People make mistakes at a steady rate. Engineers mistype, misread and forget, especially at 3 a.m. A system that breaks
        whenever one person slips was already broken. The slip just showed you where.
      </p>
      <p>
        The safety researcher James Reason pictured a system’s defences as slices of Swiss cheese. Every layer, from code
        review to tests to a staged rollout, has holes, and the holes move around. On most days some layer catches the mistake.
        An incident happens when the holes line up.
      </p>

      <SwissCheese />

      <p>
        Now try to name the single root cause. The typo? The huge change? The missing test? Each one is a{' '}
        <Term def="Something that made the incident possible or worse. Remove any one of them and the incident might not have happened.">
          contributing factor
        </Term>
        , and removing any one of them would have stopped the outage. That’s why many teams no longer write a single “root
        cause” at all. They list the factors and fix as many as they sensibly can.
      </p>
      <p>
        The hard part is language. Blame hides in ordinary sentences, and it always points at a person. Rewrite each sentence
        until it points at the system, and an action item falls out.
      </p>

      <RewriteBlame />

      <p>
        Every rewrite ends in a change someone can make, not a promise to try harder. “Be more careful” isn’t an action item.
        Neither is “retrain the engineer”: a better-trained person will still slip one day, and a better system catches them
        when they do.
      </p>

      <h2>What goes in a postmortem</h2>
      <p>
        There’s no single standard, but good postmortems share a shape: a summary anyone can read in thirty seconds, the impact
        in numbers, a timeline, the contributing factors, what went well, and action items. Here is one for the checkout outage
        from the incident-response lesson:
      </p>

      <CodeBlock lang="md" title="postmortem-2318.md" code={POSTMORTEM} highlight={[23, 24, 25, 26, 36, 37, 38, 39]} />

      <p>A few habits make postmortems work:</p>
      <ul>
        <li>
          <b>Write it within a few days</b>, while memories are fresh. The incident channel already holds most of the timeline.
        </li>
        <li>
          <b>Count the impact</b> in numbers people recognise: failed checkouts, minutes, share of the error budget.
        </li>
        <li>
          <b>Include what went well, and where you got lucky.</b> Luck is a hole you haven’t found yet.
        </li>
        <li>
          <b>Share it widely.</b> Other teams have the same holes. Many companies hold a regular review where anyone can read the
          latest postmortems.
        </li>
      </ul>

      <Warning title="Action items need owners">
        A postmortem with ten vague action items and no owners is a diary entry. Keep a few concrete ones, give each a single
        owner, a priority and a due date, and track them with the rest of the team’s work until they’re done.
      </Warning>

      <InProduction title="Postmortems are data">
        Teams with hundreds of postmortems tag each one by trigger, such as deploys, config, dependencies or capacity, and look
        for patterns. If half your incidents start with a config push, that’s where the next quarter’s reliability work should
        go, and the error budget policy gives you the time to do it.
      </InProduction>

      <Deeper title="Why not just ask “why?” five times?">
        <p>
          The five whys follow one chain of causes, and that chain tends to stop at a person. Why did checkout fail? A typo.
          Why was there a typo? Alex made it. Done, and nothing in the system changes.
        </p>
        <p>
          Complex systems rarely fail for one reason, and which chain you follow depends on who is asking. In his essay{' '}
          <i>The Infinite Hows</i>, Allspaw suggests asking <b>how</b> instead: how did this make sense at the time, how did the
          change get through, how did we notice? How-questions spread out across the system instead of narrowing to a person.
        </p>
      </Deeper>

      <Quiz
        question="A postmortem ends with: “Root cause: engineer error. Action item: remind everyone to be more careful.” What’s the main problem?"
        options={[
          'It’s too short to be useful',
          'It blames a person and changes nothing in the system, so the same slip can cause the same outage again',
          'It should also name the engineer’s manager',
          'Reminders should be sent before the postmortem, not after',
        ]}
        answer={1}
        explain="People will always slip. A useful postmortem finds the holes that let one slip reach users, such as missing tests, unchecked config or an all-at-once rollout, and assigns concrete fixes with owners."
      />

      <Takeaways
        items={[
          <>
            <b>Blameless</b> postmortems ask why an action made sense at the time, so people share the whole story.
          </>,
          <>
            “Human error” is a starting point. Look for the <b>holes in each layer</b> that let one slip reach users, and plug
            them.
          </>,
          <>
            A postmortem is only as good as its <b>action items</b>: few, concrete, each with an owner and a due date.
          </>,
        ]}
      />
    </>
  );
}
