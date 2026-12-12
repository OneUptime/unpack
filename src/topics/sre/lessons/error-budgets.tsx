import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Flame, Rocket } from 'lucide-react';
import {
  Button,
  Chip,
  CodeBlock,
  Controls,
  Deeper,
  Figure,
  Insight,
  Lead,
  LineChart,
  Note,
  Quiz,
  SceneLabel,
  Segmented,
  Slider,
  Stat,
  Table,
  Takeaways,
  Warning,
} from '../../../learn';
import { BudgetBar, WINDOW_MIN, fmtDuration, fmtShort, type Spend } from '../shared';

const WEEK_MIN = 7 * 24 * 60;
const DAY_MIN = 24 * 60;

/* ------------------------------------------------------------------ */
/* Figure 1: how much failure does an SLO allow?                       */
/* ------------------------------------------------------------------ */

const SLO_STOPS = [90, 95, 99, 99.5, 99.9, 99.95, 99.99, 99.999];

// A log-scale time axis from 10 seconds to 3 days.
const T_MIN = Math.log10(10);
const T_MAX = Math.log10(3 * 24 * 3600);
const at = (seconds: number) => Math.max(0, Math.min(100, ((Math.log10(seconds) - T_MIN) / (T_MAX - T_MIN)) * 100));

const ZONES = [
  { key: 'auto', from: 10, to: 300, label: 'automation only', cls: 'bg-bad-soft text-bad' },
  { key: 'one', from: 300, to: 3600, label: 'one fix', cls: 'bg-warn-soft text-warn' },
  { key: 'few', from: 3600, to: 3 * 24 * 3600, label: 'a few incidents', cls: 'bg-ok-soft text-ok' },
];

const TICKS = [
  { s: 10, label: '10 s' },
  { s: 60, label: '1 min' },
  { s: 300, label: '5 min' },
  { s: 3600, label: '1 h' },
  { s: 36000, label: '10 h' },
  { s: 3 * 24 * 3600, label: '3 days' },
];

function TimeRuler({ minutes }: { minutes: number }) {
  const p = at(minutes * 60);
  const anchor = p > 82 ? '-100%' : p < 18 ? '0%' : '-50%';
  return (
    <div className="relative w-full pt-12">
      <motion.div
        className="absolute top-0 flex w-0 flex-col items-center"
        initial={false}
        animate={{ left: `${p}%` }}
        transition={{ type: 'spring', stiffness: 170, damping: 24 }}
      >
        <motion.span
          className="whitespace-nowrap rounded-full bg-ink px-2.5 py-1 font-mono text-[11.5px] font-semibold text-paper shadow-sm"
          initial={false}
          animate={{ x: anchor }}
          transition={{ type: 'spring', stiffness: 170, damping: 24 }}
          style={{ alignSelf: 'flex-start' }}
        >
          {fmtShort(minutes)} / month
        </motion.span>
        <span className="mt-1 h-[22px] w-[2px] rounded-full bg-ink" />
      </motion.div>
      <div className="flex h-8 w-full overflow-hidden rounded-xl border border-line-2">
        {ZONES.map((z) => (
          <div
            key={z.key}
            className={`flex items-center justify-center overflow-hidden whitespace-nowrap px-1 font-mono text-[10.5px] font-medium ${z.cls}`}
            style={{ width: `${at(z.to) - at(z.from)}%` }}
          >
            {z.label}
          </div>
        ))}
      </div>
      <div className="relative mt-1.5 h-4">
        {TICKS.map((t, i) => (
          <span
            key={t.label}
            className={`tabular absolute whitespace-nowrap font-mono text-[10px] text-ink-4 ${i === 0 ? '' : i === TICKS.length - 1 ? '-translate-x-full' : '-translate-x-1/2'}`}
            style={{ left: `${at(t.s)}%` }}
          >
            {t.label}
          </span>
        ))}
      </div>
    </div>
  );
}

function DowntimeLab() {
  const [index, setIndex] = useState(4);
  const slo = SLO_STOPS[index];
  const budget = 1 - slo / 100;
  const month = WINDOW_MIN * budget;
  const allowedFailures = Math.round(10_000_000 * budget);
  const meaning =
    month >= 60 ? (
      <>
        Room for a few incidents a month, each one noticed and fixed by a person within the hour.
      </>
    ) : month >= 5 ? (
      <>
        Enough for <b>one</b> incident, if someone is paged quickly and rolls back. A second one misses the SLO.
      </>
    ) : (
      <>
        Less than it takes a person to be paged, wake up and log in. Only <b>automation</b>, like automatic failover and
        rollback, reacts this fast.
      </>
    );

  return (
    <Figure
      title="How much failure does your SLO allow?"
      onReset={() => setIndex(4)}
      kind="play"
      controls={
        <Controls>
          <Slider
            label="SLO"
            value={index}
            min={0}
            max={SLO_STOPS.length - 1}
            step={1}
            onChange={setIndex}
            format={(i) => `${SLO_STOPS[i]}%`}
            hint="Each step to the right adds a nine, or half of one."
          />
        </Controls>
      }
    >
      <div className="mx-auto grid max-w-[720px] gap-8">
        <div className="grid grid-cols-3 gap-3 sm:gap-6">
          <Stat size="md" value={fmtDuration(month)} label="per 30 days" tone="accent" />
          <Stat size="sm" value={fmtDuration(WEEK_MIN * budget)} label="per week" />
          <Stat size="sm" value={fmtDuration(DAY_MIN * budget)} label="per day" />
        </div>
        <TimeRuler minutes={month} />
        <SceneLabel className="!mt-0 !text-[14px]">
          {meaning} In requests: if you serve 10 million a month, <b>{allowedFailures.toLocaleString('en-US')}</b> of them may
          fail.
        </SceneLabel>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 2: one month of spending                                     */
/* ------------------------------------------------------------------ */

const BUDGET = 43.2;
const EVENTS = [
  { day: 3, minutes: 6 },
  { day: 9, minutes: 12 },
  { day: 22, minutes: 20 },
];
const FREEZE_DAY = 22;

// Budget left at the end of each day: background errors every day, plus the incidents.
const LEFT = Array.from({ length: 31 }, (_, d) => {
  let left = BUDGET;
  for (let t = 1; t <= d; t++) left -= t <= FREEZE_DAY ? 0.25 : 0.05;
  for (const e of EVENTS) if (e.day <= d) left -= e.minutes;
  return Math.round(left * 100) / 100;
});
const PACE = Array.from({ length: 31 }, (_, d) => BUDGET * (1 - d / 30));

const monthSteps = [
  <>
    A checkout service with a <b>99.9% SLO</b> starts the month with <b>43 minutes</b> of budget. The dashed line is an even
    pace that ends the month at exactly zero.
  </>,
  <>
    <b>Day 3:</b> a deploy ships a bug and is rolled back after <b>6 minutes</b>. A small, deliberate cost of shipping often.
  </>,
  <>
    <b>Day 9:</b> a database failover takes <b>12 minutes</b>. Small background errors also nibble at the budget every day.
  </>,
  <>
    <b>Day 22:</b> a config change takes checkout down for <b>20 minutes</b>. The budget is gone, eight days before the window
    ends.
  </>,
  <>
    The <b>error budget policy</b> kicks in: feature releases freeze, and the team fixes what burned the budget, background
    errors included. The line goes flat.
  </>,
];

function MonthOfSpending() {
  return (
    <Figure title="One month of an error budget" steps={monthSteps}>
      {(step) => {
        const shown = EVENTS.slice(0, Math.min(step, 3));
        return (
          <div className="mx-auto max-w-[760px] pt-6">
            <LineChart
              height={240}
              yMin={-5}
              yMax={46}
              yTicks={[0, 20, 40]}
              yFormat={(v) => `${v}m`}
              xLabels={['day 0', '5', '10', '15', '20', '25', '30']}
              threshold={{ value: 0, label: 'budget gone', tone: 'bad' }}
              series={[
                { key: 'pace', points: PACE, tone: 'muted', dashed: true, label: 'even pace' },
                { key: 'left', points: LEFT, tone: 'accent', label: 'budget left (minutes)' },
              ]}
              markers={shown.map((e, i) => ({
                at: e.day / 30,
                label: i === shown.length - 1 && step <= 3 ? `−${e.minutes} min` : undefined,
                tone: i === shown.length - 1 && step <= 3 ? ('bad' as const) : ('neutral' as const),
              }))}
              band={step === 4 ? { from: FREEZE_DAY / 30, to: 1, tone: 'warn', label: 'feature freeze' } : undefined}
            />
          </div>
        );
      }}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 3: spend it yourself                                         */
/* ------------------------------------------------------------------ */

type Slo = '99' | '99.9' | '99.99';

function policy(fractionLeft: number): { label: string; tone: 'ok' | 'warn' | 'bad'; solid?: boolean } {
  if (fractionLeft <= 0) return { label: 'feature freeze', tone: 'bad', solid: true };
  if (fractionLeft <= 0.2) return { label: 'low-risk changes only', tone: 'bad' };
  if (fractionLeft <= 0.5) return { label: 'ship with extra care', tone: 'warn' };
  return { label: 'ship freely', tone: 'ok' };
}

function SpendLab() {
  const [slo, setSlo] = useState<Slo>('99.9');
  const [releases, setReleases] = useState(0);
  const [spends, setSpends] = useState<(Spend & { kind: 'bug' | 'outage' })[]>([]);

  const total = WINDOW_MIN * (1 - Number(slo) / 100);
  const used = spends.reduce((a, s) => a + s.minutes, 0);
  const left = total - used;
  const p = policy(left / total);
  const frozen = left <= 0;
  const bugs = spends.filter((s) => s.kind === 'bug').length;
  const outages = spends.filter((s) => s.kind === 'outage').length;

  const ship = () => {
    const n = releases + 1;
    setReleases(n);
    if (n % 4 === 0) setSpends((s) => [...s, { key: `bug-${n}`, minutes: 5, kind: 'bug' }]);
  };
  const outage = () => setSpends((s) => [...s, { key: `outage-${s.length}`, minutes: 20, kind: 'outage' }]);
  const reset = () => {
    setReleases(0);
    setSpends([]);
  };

  const story =
    releases === 0 && outages === 0 ? (
      <>Ship some releases and watch the budget. Then switch to 99.99% and try again.</>
    ) : frozen ? (
      <>
        <b>Frozen after {releases} releases.</b> At {slo}% the whole month allows {fmtDuration(total)} of failure, and{' '}
        {fmtShort(used)} is spent.
      </>
    ) : (
      <>
        {releases} releases shipped, {bugs} with a bug ({fmtShort(bugs * 5)})
        {outages > 0 && (
          <>
            , plus {outages} outage{outages > 1 ? 's' : ''} ({fmtShort(outages * 20)})
          </>
        )}
        . Same history, different SLO? Switch above and compare.
      </>
    );

  return (
    <Figure
      title="Spend the budget yourself"
      kind="sim"
      onReset={reset}
      controls={
        <Controls>
          <Segmented<Slo>
            label="SLO"
            value={slo}
            onChange={setSlo}
            options={[
              { value: '99', label: '99%' },
              { value: '99.9', label: '99.9%' },
              { value: '99.99', label: '99.99%' },
            ]}
          />
          <div className="flex flex-col gap-1.5">
            <span className="text-[13px] font-medium text-ink-2">Things happen</span>
            <div className="flex flex-wrap gap-2">
              <Button icon={Rocket} variant="accent" onClick={ship} disabled={frozen}>
                Ship a release
              </Button>
              <Button icon={Flame} variant="danger" onClick={outage}>
                Outage: 20 min
              </Button>
            </div>
          </div>
        </Controls>
      }
    >
      <div className="mx-auto grid max-w-[720px] gap-6">
        <div className="grid grid-cols-2 items-end gap-4 sm:grid-cols-3">
          <Stat
            value={left > 0 ? fmtShort(left) : '0'}
            label={left > 0 ? `of ${fmtShort(total)} left` : `over by ${fmtShort(-left)}`}
            tone={p.tone}
          />
          <Stat value={releases} label="releases shipped" />
          <div className="col-span-2 sm:col-span-1 sm:text-right">
            <Chip tone={p.tone} solid={p.solid}>
              {p.label}
            </Chip>
          </div>
        </div>
        <BudgetBar total={total} spent={spends} height={40} />
        <SceneLabel className="!mt-0 min-h-[2.8em] !text-[14px]">{story}</SceneLabel>
        <p className="text-center text-[12px] text-ink-4">
          About 1 release in 4 has a bug that costs 5 minutes before it’s rolled back.
        </p>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* The lesson                                                          */
/* ------------------------------------------------------------------ */

const NINES = [99, 99.5, 99.9, 99.95, 99.99, 99.999];

const PROMQL = `# Share of the 30-day error budget still left: 1 = untouched, 0 = all spent
1 - (
    sum(rate(http_requests_total{job="checkout", code=~"5.."}[30d]))
  /
    sum(rate(http_requests_total{job="checkout"}[30d]))
) / (1 - 0.999)`;

export default function ErrorBudgets() {
  return (
    <>
      <Lead>
        “Three nines” sounds like “basically never down”. It actually means you may fail 0.1% of the time: about 43 minutes a
        month. SRE’s twist is to treat those minutes not as a tolerance you grudgingly accept, but as a budget you’re meant to
        spend.
      </Lead>

      <h2>Each nine is ten times less</h2>
      <p>
        The <b>error budget</b> is simply what the SLO leaves over: <b>error budget = 1 − SLO</b>. For a 99.9% SLO that is
        0.1%. Over a 30-day window, which is 43,200 minutes, it’s 43.2 minutes of complete outage, or the same amount of failure
        spread thinly: 0.1% of all requests.
      </p>

      <Table
        head={['SLO', 'Error budget', 'Per 30 days', 'Per week', 'Per day']}
        highlightCol={2}
        rows={NINES.map((n) => {
          const b = 1 - n / 100;
          return [
            `${n}%`,
            `${Math.round(b * 100000) / 1000}%`,
            fmtDuration(WINDOW_MIN * b),
            fmtDuration(WEEK_MIN * b),
            fmtDuration(DAY_MIN * b),
          ];
        })}
      />

      <p>
        The window matters as much as the target. Judged day by day, a 99.9% service may fail for only 1 min 26 s, so one bad
        deploy breaks it. Over 30 days the same deploy is a dent, which is why SLO windows are usually weeks long.
      </p>
      <p>
        Every extra nine divides the budget by ten, and that changes how you have to work. Slide through the targets and watch
        where the monthly allowance lands next to the speed of a human response.
      </p>

      <DowntimeLab />

      <p>
        At 99.9% a person can still save the day: get paged, spot the bad deploy, roll it back. At 99.99% the whole month’s budget
        is gone before they’ve found their laptop. Each nine is a different way of running a service, not a slightly better
        number.
      </p>

      <h2>A budget is meant to be spent</h2>
      <p>
        Why not aim for 100%? Because nothing gets there, and the chase is ruinously expensive: more redundancy, slower and more
        careful releases, more people on call. Users wouldn’t notice anyway, since their own Wi-Fi and phones fail far more often
        than that.
      </p>
      <p>
        So the SLO sits where users are happy, and the leftover becomes a budget. Developers want to ship; operators want things
        stable. The error budget turns that old argument into a number both sides can read: <b>while there’s budget left, ship;
        when it’s gone, stop and fix reliability.</b>
      </p>

      <MonthOfSpending />

      <p>
        What happens near zero is agreed in advance, in an <b>error budget policy</b>, so nobody has to argue about it in the
        middle of a bad week. A typical one:
      </p>

      <Table
        head={['Budget left', 'What the team does']}
        rows={[
          ['More than 50%', 'Ship as usual. Experiments, migrations and risky launches are fine.'],
          ['20–50%', 'Keep shipping, with smaller changes and an extra review for risky ones.'],
          ['Under 20%', 'Only low-risk changes. Reliability work moves to the top of the list.'],
          ['None', 'Freeze feature releases until the 30-day SLI is back above the SLO. Fixes and security patches still ship.'],
        ]}
      />

      <p>
        The policy only works if it’s agreed before it’s needed, by the people who will feel it: the product owner, the
        developers and whoever runs the service. It also names who settles a disagreement, often the head of engineering.
      </p>
      <p>
        Everything users feel spends the same budget: your own bugs, a cloud provider’s outage, a slow payment partner, even
        planned maintenance. Users can’t tell whose fault it was, so the SLI shouldn’t either. If one dependency keeps eating
        the budget, that’s a signal to add a fallback or a second provider.
      </p>
      <p>
        Google’s published example policy adds one more rule worth copying: any single incident that burns more than 20% of the
        budget gets a postmortem. Now try the trade-off yourself.
      </p>

      <SpendLab />

      <p>
        Ordinary releases cost little on their own. It’s the occasional bad one, and the big outage, that drain the budget.
        That’s why the next lessons are about spotting a fast burn early and making releases safer, not about releasing less.
      </p>

      <Insight title="Unspent budget is wasted speed">
        If users are happy at 99.9%, a month that ends at 99.99% isn’t a triumph. It means you shipped more slowly or more
        carefully than you needed to. The budget makes reliability a product decision, not a turf war.
      </Insight>

      <p>Tracking the budget is one more query on top of the SLI. In Prometheus:</p>

      <CodeBlock lang="promql" title="error budget remaining, 99.9% SLO" code={PROMQL} />

      <Note title="Rolling windows">
        Most teams use a rolling 30-day window rather than calendar months. An outage on the 3rd stops counting on the 2nd of
        next month, so the budget recovers gradually instead of resetting at midnight, and nobody is tempted to “save up” for
        the 1st.
      </Note>

      <Warning title="Don’t set the SLO at today’s luck">
        If the service happened to run at 99.99% last quarter, setting the SLO there turns every future hiccup into an
        emergency. Set it at what users need. Tightening an SLO later is easy; loosening one people rely on is painful.
      </Warning>

      <Deeper title="Minutes or requests?">
        <p>
          The minutes in this lesson assume a complete outage. Most incidents are partial. If 5% of requests fail for an hour,
          you spend 5% × 60 = <b>3 minutes</b> of a 99.9% budget, not 60.
        </p>
        <p>
          With request-based SLIs you can skip the conversion and count failures directly. At 10 million requests a month, a
          99.9% SLO allows 10,000 failed requests, however they’re spread: a few each hour, or all at once.
        </p>
      </Deeper>

      <Quiz
        question="Your SLO is 99.9% over 30 days. An outage takes checkout down completely for 30 minutes. How much of the month’s error budget is gone?"
        options={['About 7%', 'About 30%', 'About 70%', 'All of it, and more']}
        answer={2}
        explain="99.9% of 30 days leaves 43.2 minutes. 30 ÷ 43.2 ≈ 69%. One more outage like that and the SLO is missed."
      />

      <Takeaways
        items={[
          <>
            <b>Error budget = 1 − SLO.</b> At 99.9% over 30 days that’s 43 min 12 s of full outage, or 0.1% of requests.
          </>,
          <>
            Each extra nine divides the budget by ten. Past 99.99%, people are too slow to respond; only automation can.
          </>,
          <>
            The budget is for spending on change. An <b>error budget policy</b> decides in advance what happens when it runs
            out.
          </>,
        ]}
      />
    </>
  );
}
