import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, BellRing, ListChecks, Moon, Sun, User, UserRound, Users } from 'lucide-react';
import {
  Arrow,
  Button,
  Chip,
  CodeBlock,
  Col,
  Controls,
  Deeper,
  Figure,
  Group,
  InProduction,
  Lead,
  Node,
  Quiz,
  SceneLabel,
  Segmented,
  Slider,
  Stat,
  Takeaways,
  Term,
  Warning,
  Waterfall,
  type Tone,
  type WaterfallSpan,
} from '../../../learn';
import { fmtPct } from '../shared';

/* ------------------------------------------------------------------ */
/* Figure 1: who gets woken, and when                                  */
/* ------------------------------------------------------------------ */

const escalateSteps = [
  <>
    An alert fires. Its labels say which <b>team</b> owns the service, so a routing rule sends it to the payments team’s
    rotation, not to everyone.
  </>,
  <>
    The <b>schedule</b> says Priya is primary this week, so she is paged first: a push notification, then a text, then a
    phone call.
  </>,
  <>
    Five minutes pass with no <b>acknowledgement</b>: her phone is on silent. The escalation policy moves on and pages Sam,
    the <b>secondary</b>.
  </>,
  <>
    Sam acknowledges at minute 7. Escalation <b>stops</b>, nobody else is woken, and Sam owns the problem from here.
  </>,
  <>
    Had Sam missed it too, Ana, the <b>team lead</b>, would be paged at minute 10, and then the policy would start over. A
    page is never dropped.
  </>,
];

// Arrows that point down on narrow screens and right on wide ones.
function Link({ label, active, flow }: { label: string; active: boolean; flow: boolean }) {
  return (
    <>
      <div className="lg:hidden">
        <Arrow dir="down" length={30} label={label} active={active} flow={flow} />
      </div>
      <div className="hidden w-[112px] shrink-0 self-stretch lg:flex">
        <Arrow dir="right" label={label} active={active} flow={flow} className="flex-1" />
      </div>
    </>
  );
}

interface PersonState {
  sub: string;
  tone: Tone;
  active: boolean;
  status?: 'ok' | 'warn' | 'bad';
  ghost?: boolean;
}

function people(step: number): { priya: PersonState; sam: PersonState; ana: PersonState } {
  const priya: PersonState =
    step === 0
      ? { sub: 'on call this week', tone: 'neutral', active: false }
      : step === 1
        ? { sub: 'paged · 0 min', tone: 'warn', active: true, status: 'warn' }
        : { sub: 'no answer', tone: 'warn', active: false };
  const sam: PersonState =
    step < 2
      ? { sub: 'backup', tone: 'neutral', active: false }
      : step === 2
        ? { sub: 'paged · 5 min', tone: 'warn', active: true, status: 'warn' }
        : step === 3
          ? { sub: 'acknowledged · 7 min', tone: 'ok', active: true, status: 'ok' }
          : { sub: 'no answer either', tone: 'warn', active: false };
  const ana: PersonState =
    step < 3
      ? { sub: 'last in line', tone: 'neutral', active: false }
      : step === 3
        ? { sub: 'not needed', tone: 'neutral', active: false, ghost: true }
        : { sub: 'paged · 10 min', tone: 'warn', active: true, status: 'warn' };
  return { priya, sam, ana };
}

function escalationSpans(step: number): WaterfallSpan[] {
  const level1: WaterfallSpan =
    step === 0
      ? { key: 'l1', label: 'Level 1 · Priya', start: 0, end: 5, state: 'ghost', note: 'first 5 min' }
      : step === 1
        ? { key: 'l1', label: 'Level 1 · Priya', start: 0, end: 2, tone: 'warn', state: 'active', note: 'push, text, call…' }
        : { key: 'l1', label: 'Level 1 · Priya', start: 0, end: 5, tone: 'warn', note: 'no answer' };
  const level2: WaterfallSpan =
    step < 2
      ? { key: 'l2', label: 'Level 2 · Sam', start: 5, end: 10, state: 'ghost', note: 'if no ack' }
      : step === 2
        ? { key: 'l2', label: 'Level 2 · Sam', start: 5, end: 6, tone: 'warn', state: 'active', note: 'paging…' }
        : step === 3
          ? { key: 'l2', label: 'Level 2 · Sam', start: 5, end: 7, tone: 'ok', state: 'active', note: 'acknowledged' }
          : { key: 'l2', label: 'Level 2 · Sam', start: 5, end: 10, tone: 'warn', note: 'no answer' };
  const level3: WaterfallSpan =
    step < 4
      ? { key: 'l3', label: 'Level 3 · Ana', start: 10, end: 15, state: 'ghost', note: step === 3 ? 'not needed' : 'if still no ack' }
      : { key: 'l3', label: 'Level 3 · Ana', start: 10, end: 12, tone: 'warn', state: 'active', note: 'paging…' };
  return [level1, level2, level3];
}

function Person({ label, icon, s }: { label: string; icon: typeof User; s: PersonState }) {
  return <Node icon={icon} label={label} sub={s.sub} tone={s.tone} active={s.active} status={s.status} ghost={s.ghost} size="sm" />;
}

function WhoGetsWoken() {
  return (
    <Figure title="Who gets woken, and when" steps={escalateSteps}>
      {(step) => {
        const p = people(step);
        return (
          <div className="mx-auto grid max-w-[760px] gap-8">
            <div className="flex flex-col items-center gap-3 lg:flex-row lg:justify-center">
              <Node
                icon={BellRing}
                label="Checkout burn"
                sub="team: payments"
                tone="bad"
                status="bad"
                active={step === 0}
                size="sm"
                className="w-[200px] shrink-0 lg:w-[180px]"
              />
              <Link label="route by team" active={step === 0} flow={step === 0} />
              <Group
                label="payments rotation"
                icon={Users}
                dashed={false}
                active={step === 0}
                className="w-full max-w-[280px] shrink-0 lg:w-[260px]"
              >
                <Col gap={2} align="stretch">
                  <Person label="Priya · primary" icon={User} s={p.priya} />
                  <Person label="Sam · secondary" icon={User} s={p.sam} />
                  <Person label="Ana · team lead" icon={UserRound} s={p.ana} />
                </Col>
              </Group>
            </div>
            <Waterfall
              spans={escalationSpans(step)}
              total={15}
              ticks={3}
              labelWidth="30%"
              format={(v) => `${Math.round(v)} min`}
            />
          </div>
        );
      }}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 2: size the rotation                                         */
/* ------------------------------------------------------------------ */

type Coverage = 'one' | 'sun';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
/** Night is 22:00–07:00: 9 of every 24 hours, if pages arrive at random times. */
const NIGHT_SHARE = 9 / 24;

/** A tiny seeded random generator, so the same pages land in the same places on every visit. */
function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface PageTime {
  key: number;
  day: number;
  /** Hours since 07:00 that day, 0–24. */
  at: number;
}

/** Forty pages at random times in one on-call week. The slider shows the first n of them. */
const PAGE_TIMES: PageTime[] = (() => {
  const rand = seeded(4103);
  return Array.from({ length: 40 }, (_, key) => ({ key, day: Math.floor(rand() * 7), at: rand() * 24 }));
})();

function WeekStrip({ pages, sun }: { pages: number; sun: boolean }) {
  // One site: day 07–22, night 22–07. Follow the sun: your 12-hour shift, then the other site's.
  const split = sun ? 12 : 15;
  const shown = PAGE_TIMES.slice(0, pages);
  const rows = [0, 1].map((r) =>
    DAYS.map((_, d) =>
      shown.filter((p) => p.day === d && (p.at < split) === (r === 0)).sort((a, b) => a.at - b.at),
    ),
  );
  const labels = sun
    ? [
        { icon: Sun, text: 'Your shift · 07:00–19:00' },
        { icon: Moon, text: 'Other site’s shift · 19:00–07:00' },
      ]
    : [
        { icon: Sun, text: 'Day · 07:00–22:00' },
        { icon: Moon, text: 'Night · 22:00–07:00' },
      ];

  return (
    <div className="grid gap-2">
      <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
        {DAYS.map((d) => (
          <span key={d} className="text-center font-mono text-[10.5px] text-ink-3">
            {d}
          </span>
        ))}
      </div>
      {rows.map((cells, r) => {
        const Icon = labels[r].icon;
        const other = sun && r === 1;
        return (
          <div key={r} className="grid gap-1">
            <span className="inline-flex items-center gap-1.5 font-mono text-[10.5px] uppercase tracking-[0.06em] text-ink-3">
              <Icon className="size-3" /> {labels[r].text}
            </span>
            <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
              {cells.map((dots, d) => {
                const broken = !sun && r === 1 && dots.length > 0;
                return (
                  <div
                    key={d}
                    className={[
                      'flex min-h-[44px] flex-wrap content-start gap-[3px] rounded-lg border p-1.5 transition-colors duration-300',
                      broken
                        ? 'border-bad-line bg-bad-soft'
                        : other
                          ? 'border-dashed border-line-2 bg-transparent'
                          : 'border-line-2 bg-surface',
                    ].join(' ')}
                  >
                    {dots.map((p) => (
                      <motion.span
                        key={p.key}
                        layoutId={`page-${p.key}`}
                        initial={false}
                        transition={{ type: 'spring', stiffness: 320, damping: 30 }}
                        className={`size-2 rounded-full ${other ? 'bg-info' : r === 1 ? 'bg-bad' : 'bg-warn'}`}
                      />
                    ))}
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}

const one = (n: number) => (Math.round(n * 10) / 10).toFixed(1);

function RotationLab() {
  const [people, setPeople] = useState(6);
  const [pages, setPages] = useState(14);
  const [cover, setCover] = useState<Coverage>('one');
  const sun = cover === 'sun';

  // Everyone takes one week as primary and one as secondary per lap of the rotation. Follow the sun
  // splits the team between two sites: laps come round twice as often, but each shift is a 12-hour day.
  const perSite = sun ? people / 2 : people;
  const cadence = perSite === 2 ? 'every week' : `2 weeks in ${perSite}`;
  const share = 2 / people;
  const perShift = pages / 14;
  const nightPages = pages * NIGHT_SHARE;
  const nightsPerWeek = sun ? 0 : 7 * (1 - Math.exp(-nightPages / 7));
  const nightsPerYear = Math.round((nightsPerWeek * 52) / people);
  const pagesPerYear = Math.round((pages * 52) / people);

  const shareTone: Tone = share <= 0.25 ? 'ok' : share < 0.4 ? 'warn' : 'bad';
  const shiftTone: Tone = perShift > 2 ? 'bad' : perShift > 0.7 ? 'warn' : 'ok';
  const nightTone: Tone = nightsPerYear > 15 ? 'bad' : nightsPerYear > 6 ? 'warn' : 'ok';

  const story =
    pages === 0 ? (
      <>No pages at all. On call is just a phone in your pocket.</>
    ) : sun ? (
      <>
        The other site takes the night, in its own daytime. Each person still handles about <b>{pagesPerYear} pages a
        year</b>, but sleeps through every night.
      </>
    ) : (
      <>
        As primary, expect about <b>{one(nightPages)} night pages a week</b>, breaking about{' '}
        <b>{one(nightsPerWeek)} of your 7 nights</b>. Over a year, that’s about {pagesPerYear} pages each.
      </>
    );

  return (
    <Figure
      title="Size the rotation"
      kind="play"
      onReset={() => {
        setPeople(6);
        setPages(14);
        setCover('one');
      }}
      controls={
        <Controls>
          <Slider label="People in the rotation" value={people} min={4} max={16} step={2} onChange={setPeople} />
          <Slider
            label="Pages per week"
            value={pages}
            min={0}
            max={40}
            step={1}
            onChange={setPages}
            format={(v) => `${v} (${one(v / 7)} a day)`}
          />
          <Segmented<Coverage>
            label="Coverage"
            value={cover}
            onChange={setCover}
            options={[
              { value: 'one', label: 'One site', icon: Moon },
              { value: 'sun', label: 'Follow the sun', icon: Sun },
            ]}
          />
        </Controls>
      }
    >
      <div className="mx-auto grid max-w-[760px] gap-6">
        <div className="grid grid-cols-2 gap-x-4 gap-y-5 sm:grid-cols-3">
          <Stat
            value={fmtPct(share)}
            label={sun ? `of your time on call (${cadence}, days only)` : `of your time on call (${cadence})`}
            tone={shareTone}
          />
          <Stat value={one(perShift)} label="pages per 12-hour shift" tone={shiftTone} />
          <Stat
            value={nightsPerYear}
            label="nights a year each person is woken"
            tone={nightTone}
            className="col-span-2 sm:col-span-1"
          />
        </div>
        <div>
          <div className="mb-2 font-mono text-[10.5px] uppercase tracking-[0.08em] text-ink-4">one possible on-call week</div>
          <WeekStrip pages={pages} sun={sun} />
        </div>
        <SceneLabel className="!mt-0 min-h-[2.8em] !text-[14px]">{story}</SceneLabel>
        <p className="text-center text-[12px] text-ink-4">
          Everyone takes a week as primary and a week as secondary. Follow the sun splits the team between two sites, each
          covering its own 12-hour day.
        </p>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 3: review last week's pages                                  */
/* ------------------------------------------------------------------ */

type Verdict = 'keep' | 'group' | 'delete' | 'ticket' | 'tune' | 'route' | 'automate';

const VERDICTS: Record<Verdict, { label: string; tone: Tone }> = {
  keep: { label: 'real: keep it', tone: 'ok' },
  group: { label: 'group duplicates', tone: 'accent' },
  delete: { label: 'drop the page', tone: 'accent' },
  ticket: { label: 'make it a ticket', tone: 'accent' },
  tune: { label: 'tune the rule', tone: 'accent' },
  route: { label: 'route to the owner', tone: 'accent' },
  automate: { label: 'automate it', tone: 'accent' },
};

interface PageEntry {
  key: string;
  when: string;
  /** The night it broke, for pages between 22:00 and 07:00. */
  night?: string;
  alert: string;
  did: string;
  verdict: Verdict;
  fix: string;
}

const WEEK: PageEntry[] = [
  {
    key: 'burn',
    when: 'Tue 03:12',
    night: 'mon',
    alert: 'CheckoutErrorBudgetBurn',
    did: 'A bad deploy. Rolled it back.',
    verdict: 'keep',
    fix: 'Users were hurting and only a person could decide what to do. This is what a page is for.',
  },
  {
    key: 'burn-eu',
    when: 'Tue 03:13',
    night: 'mon',
    alert: 'CheckoutErrorBudgetBurn · eu-west',
    did: 'The same outage, reported by a second region.',
    verdict: 'group',
    fix: 'Group alerts by name and service, so one problem sends one page.',
  },
  {
    key: 'pod',
    when: 'Wed 02:40',
    night: 'tue',
    alert: 'PodRestarted payments-api',
    did: 'Kubernetes had already restarted it. Back to bed.',
    verdict: 'delete',
    fix: 'The system healed itself before anyone woke. Keep the graph, drop the page.',
  },
  {
    key: 'cert',
    when: 'Thu 23:50',
    night: 'thu',
    alert: 'CertExpiresIn14Days',
    did: 'Nothing to do at midnight. Made a note.',
    verdict: 'ticket',
    fix: 'Two weeks’ notice is a ticket for working hours. Better still, renew certificates automatically.',
  },
  {
    key: 'queue',
    when: 'Fri 04:30',
    night: 'thu',
    alert: 'QueueBacklogHigh',
    did: 'The nightly batch job. It cleared on its own.',
    verdict: 'tune',
    fix: 'This happens every night. Page only if the backlog is still growing after 30 minutes.',
  },
  {
    key: 'search',
    when: 'Fri 10:20',
    alert: 'SearchLatencyBurn',
    did: 'Not our service. Forwarded it to the search team.',
    verdict: 'route',
    fix: 'The alert had the wrong team label. Fix it, so it pages the search rotation directly.',
  },
  {
    key: 'latency',
    when: 'Sun 15:30',
    alert: 'CheckoutLatencyBurn',
    did: 'A slow query after a config change. Fixed it.',
    verdict: 'keep',
    fix: 'Users were hurting and only a person could decide what to do. This is what a page is for.',
  },
  {
    key: 'psp',
    when: 'Sun 22:40',
    night: 'sun',
    alert: 'PaymentProviderErrors',
    did: 'Switched to the backup provider, as the runbook says.',
    verdict: 'automate',
    fix: 'The runbook was one mechanical step. Let the system fail over by itself, and page only if that fails.',
  },
];

const nightsIn = (list: PageEntry[]) => new Set(list.filter((p) => p.night).map((p) => p.night)).size;

function PageReview() {
  const [done, setDone] = useState<string[]>([]);
  const toggle = (key: string) => setDone((d) => (d.includes(key) ? d.filter((k) => k !== key) : [...d, key]));
  const all = done.length === WEEK.length;

  const live = WEEK.filter((p) => !(done.includes(p.key) && p.verdict !== 'keep'));
  const fewer = live.length < WEEK.length;

  return (
    <Figure
      title="Review last week’s pages"
      kind="play"
      onReset={() => setDone([])}
      controls={
        <Controls>
          <Button icon={ListChecks} onClick={() => setDone(WEEK.map((p) => p.key))} disabled={all}>
            Review all
          </Button>
          <span className="text-[13px] text-ink-3">
            <b className="tabular text-ink">{done.length}</b> of {WEEK.length} reviewed. Tap a page to review it.
          </span>
        </Controls>
      }
    >
      <div className="mx-auto grid max-w-[860px] gap-6">
        <div className="grid grid-cols-2 gap-4">
          <Stat
            value={
              <>
                {WEEK.length} → {live.length}
              </>
            }
            label="pages a week for this rotation"
            tone={fewer ? 'ok' : 'neutral'}
          />
          <Stat
            value={
              <>
                {nightsIn(WEEK)} → {nightsIn(live)}
              </>
            }
            label="nights broken"
            tone={fewer ? 'ok' : 'neutral'}
          />
        </div>
        <div className="grid gap-2.5 md:grid-cols-2">
          {WEEK.map((p) => {
            const on = done.includes(p.key);
            const v = VERDICTS[p.verdict];
            const keep = p.verdict === 'keep';
            return (
              <button
                key={p.key}
                type="button"
                onClick={() => toggle(p.key)}
                aria-pressed={on}
                className={[
                  'flex flex-col gap-1.5 rounded-xl border px-3 py-2.5 text-left transition-colors duration-300',
                  on
                    ? keep
                      ? 'border-ok-line bg-ok-soft'
                      : 'border-accent-line bg-accent-soft'
                    : 'border-line-2 bg-surface shadow-xs hover:border-line-3',
                ].join(' ')}
              >
                <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span
                    className={`inline-flex items-center gap-1 font-mono text-[11px] ${p.night ? 'text-bad' : 'text-ink-3'}`}
                  >
                    {p.night ? <Moon className="size-3" /> : <Sun className="size-3" />}
                    {p.when}
                  </span>
                  <span className="min-w-0 font-mono text-[12px] font-medium text-ink [overflow-wrap:anywhere]">
                    {p.alert}
                  </span>
                  {on && (
                    <Chip tone={v.tone} className="ml-auto">
                      {v.label}
                    </Chip>
                  )}
                </span>
                <span className="text-[13px] leading-snug text-ink-3">{p.did}</span>
                {on && (
                  <motion.span
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex gap-1.5 text-[13px] leading-snug text-ink"
                  >
                    <ArrowRight className={`mt-[3px] size-3.5 shrink-0 ${keep ? 'text-ok' : 'text-accent-ink'}`} />
                    <span>{p.fix}</span>
                  </motion.span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* The lesson                                                          */
/* ------------------------------------------------------------------ */

const ROUTING = `# alertmanager.yml: send each alert to the team that owns it
route:
  receiver: platform-oncall        # no owner? someone still gets paged
  group_by: [alertname, service]   # one page per problem, not one per pod
  routes:
    - receiver: ticket-queue       # slow burns wait for working hours
      matchers:
        - severity="ticket"
    - receiver: payments-oncall
      matchers:
        - team="payments"
    - receiver: search-oncall
      matchers:
        - team="search"

receivers:
  - name: payments-oncall          # the paging tool applies the schedule
    webhook_configs:               # and the escalation policy
      - url: https://oncall.example.com/hooks/payments
  - name: search-oncall
    webhook_configs:
      - url: https://oncall.example.com/hooks/search
  - name: platform-oncall
    webhook_configs:
      - url: https://oncall.example.com/hooks/platform
  - name: ticket-queue
    webhook_configs:
      - url: https://tickets.example.com/hooks/alertmanager`;

const HANDOFF = `On-call handoff · payments · Mon 10:00 UTC
Priya → Sam

Pages: 8, six of them at night. Two needed a human:
  Tue 03:12  CheckoutErrorBudgetBurn: bad deploy, rolled back (INC-2341)
  Sun 15:30  CheckoutLatencyBurn: slow query after a config change, fixed

Noise, with tickets filed:
  QueueBacklogHigh fires during the nightly batch    OPS-912
  SearchLatencyBurn carries team=payments            OPS-913
  PodRestarted pages for restarts that self-heal     OPS-914

Still open: INC-2341 postmortem, due Thursday (Priya)
Watch out:  card-provider failover becomes automatic on Wednesday.
            Check the first one by hand.`;

export default function OnCall() {
  return (
    <>
      <Lead>
        Someone has to answer when production breaks at 3 a.m. Run on-call badly and the same few people are woken, night
        after night, by alerts that didn’t need them, until they stop trusting the pager or leave. Run it well and on-call is
        a quiet week with a phone in your pocket.
      </Lead>

      <h2>Rotations, routing and escalation</h2>
      <p>
        Being{' '}
        <Term def="Being the person who answers pages for a service, day or night, for one shift: usually a week.">
          on call
        </Term>{' '}
        means carrying the pager for a while. A <b>rotation</b> passes it around the team on a schedule, usually a week
        each, handed over at a fixed time in working hours. Many teams run two layers: a <b>primary</b>, who is paged
        first, and a <b>secondary</b>, who backs them up.
      </p>
      <p>
        Two more pieces decide who actually gets woken. <b>Routing</b> sends each alert to the rotation of the team that
        owns the service, using labels on the alert, so the person paged is someone who can fix it. An{' '}
        <Term def="The rules for who is paged, in what order and after how long, while nobody has acknowledged a page.">
          escalation policy
        </Term>{' '}
        decides what happens when that person doesn’t answer.
      </p>

      <WhoGetsWoken />

      <p>
        Acknowledging a page tells the paging tool “I’ve got this”. It stops the escalation, so everyone else stays asleep.
        Teams often give the primary 5 to 15 minutes before moving on, longer for less urgent services, and end the chain
        with someone senior, such as the team lead, before it starts again from the top.
      </p>
      <p>
        Routing is usually a few lines of config. With Prometheus, each alert rule carries a <code>team</code> label next
        to the <code>severity</code> label from the burn-rate alerts lesson, and Alertmanager sends every page to that
        team’s rotation in a paging tool, which applies the schedule and the escalation policy:
      </p>

      <CodeBlock lang="yaml" title="alertmanager.yml" code={ROUTING} highlight={[9, 10, 11, 12, 13, 14]} />

      <Warning title="A page that can’t reach you">
        Silent mode, Do Not Disturb, a flat battery or a basement with no signal will defeat the best rotation. Let the
        paging app break through Do Not Disturb, and send a test page at every handoff. Escalation is the safety net, not
        the plan.
      </Warning>

      <h2>How big should a rotation be?</h2>
      <p>
        On-call time is time you can’t fully switch off: no long hike out of signal, no evening far from a laptop. Google’s
        SRE book caps it at <b>25%</b> of anyone’s time, counting weeks as primary and as secondary. On weekly shifts, that
        takes at least eight people at one site, each on call two weeks in eight. For a team split across two sites, the book
        suggests at least six at each. Smaller teams often share a rotation with a neighbouring team rather than burn out
        alone.
      </p>
      <p>
        The second number is how busy a shift is. The same book suggests at most <b>two incidents per 12-hour shift</b>,
        because each one takes about six hours to handle properly, follow-up included, and it wants a typical shift to have
        none. Then there is the night. A team with two sites about half a world apart can{' '}
        <Term def="Handing the pager between sites in different time zones, so each site covers its own daytime and nobody is on call at night.">
          follow the sun
        </Term>
        : each site covers its own daytime in 12-hour shifts. Change the team, the pages and the coverage, and watch one
        person’s week.
      </p>

      <RotationLab />

      <p>
        Notice what each control can and can’t do. More people means fewer weeks on call each, but every shift stays
        exactly as busy. Follow the sun gives the night to people who are awake, but the pages still come. Only{' '}
        <b>fewer pages</b> make a shift calmer, and that is a job for the alerts, not the schedule.
      </p>

      <h2>A page that needs no human is a bug</h2>
      <p>
        A page should be <b>urgent</b>, <b>real</b> and need a <b>person’s judgment</b>. If a script could have handled
        it, a script should. If it could have waited until morning, it was a ticket. The burn-rate alerts lesson showed
        how to page on what users feel; this is the other half, the discipline of keeping it that way.
      </p>
      <p>
        Treat noisy pages the way you treat a failing test: as bugs with owners. Track pages per shift and how many came at
        night, and at every handoff go through each page and ask whether it needed a person. Here is one noisy week for the
        payments team. Review each page.
      </p>

      <PageReview />

      <p>
        Eight pages became two, and four broken nights became one, without anyone working harder. The fixes are nearly
        always the same handful: group duplicates, drop pages for things that heal themselves, turn slow problems into
        tickets, tune rules that fire on normal behaviour, send alerts to their real owner and automate steps that need no
        judgment.
      </p>

      <InProduction title="Hand the pager back">
        Google’s SRE book also caps operational work at half of each engineer’s time. When a service pages too much, the
        excess goes back to the developers who own it, sometimes as their own turn on the pager. Many companies start there: every team carries
        the pager for its own services, which Amazon’s CTO Werner Vogels summed up in 2006 as “you build it, you run it”.
        Nothing gets a noisy alert fixed faster than waking up the people who wrote it.
      </InProduction>

      <h2>Handoffs, pay and rest</h2>
      <p>
        A rotation is a relay, and what gets passed on is context. At handoff, the outgoing person writes a short note: what
        paged and what they did, what is still open, which alerts were noise and which risky changes are coming. Five
        minutes of writing saves the next person an hour of rediscovery at 3 a.m.
      </p>

      <CodeBlock lang="text" title="handoff note" code={HANDOFF} highlight={[4, 5, 6]} />

      <p>
        On-call is work, so pay for it like work. Common models are a fixed amount for each on-call week, extra pay or time
        off for each out-of-hours page, or both. Google’s SRE book describes time off or cash, capped at a share of
        salary, and the cap also limits how much on-call any one person can take on.
      </p>
      <p>
        Rest matters as much as pay. After a night page, start late the next day. Don’t give the primary project deadlines
        that week: answering pages and fixing the noise is the job. And make swapping shifts easy, for holidays, illness or
        a school play, with no questions asked.
      </p>

      <Deeper title="When the pager is too quiet">
        <p>
          A rotation can be too calm. If months pass without a real page, runbooks go stale and people forget how the system
          fails, so the first serious incident in a year meets a rusty team.
        </p>
        <p>
          Google’s SRE book recommends practice. In a <b>Wheel of Misfortune</b>, one engineer plays the system and replays a
          past incident while another responds, out loud, with the real dashboards. Larger exercises break things on purpose,
          in a controlled way, to check that alerts fire, pages arrive and runbooks still work. A quiet pager is only good
          news if people still know what to do when it rings.
        </p>
      </Deeper>

      <Quiz
        question="A four-person team gets about 20 pages a week, mostly at night, and most of them need no action. What should they do first?"
        options={[
          'Hire four more people, so each person is on call half as often',
          'Go through last week’s pages and drop, group, downgrade or automate the ones that needed no human',
          'Lengthen the escalation timeout, so the secondary is woken less often',
          'Switch to daily shifts, so nobody is on call for a whole week',
        ]}
        answer={1}
        explain="More people spreads the same noise thinner, and shift tricks only move it around. A page that needs no human is a bug: fix it and every shift gets calmer, whoever holds the pager."
      />

      <Takeaways
        items={[
          <>
            Share the pager widely: Google’s SRE book caps on-call at <b>25% of anyone’s time</b>, which takes at least eight
            people at one site. Pay for it, in money or time off.
          </>,
          <>
            <b>Route</b> every alert to the team that owns the service, and <b>escalate</b> automatically until someone
            acknowledges it, so no page is ever dropped.
          </>,
          <>
            Count pages per shift and aim for none on a typical one. Every page that didn’t need a human is a <b>bug</b>:
            drop it, group it, make it a ticket or automate it.
          </>,
        ]}
      />
    </>
  );
}
