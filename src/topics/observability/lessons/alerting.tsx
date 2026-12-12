import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Bell, BellRing, CreditCard, Landmark, ShoppingCart, Smartphone, Ticket, Users } from 'lucide-react';
import {
  Arrow,
  Chip,
  CodeBlock,
  Controls,
  Deeper,
  Figure,
  InProduction,
  Lead,
  LineChart,
  Node,
  Quiz,
  SceneLabel,
  Segmented,
  Slider,
  Stat,
  Table,
  Takeaways,
  Term,
  Warning,
  type Tone,
} from '../../../learn';
import { EmptyState, Panel } from '../figures/parts';

/* ------------------------------------------------------------------ */
/* Figure 1: symptoms vs causes                                        */
/* ------------------------------------------------------------------ */

const symptomSteps = [
  <>
    A checkout system with an alert on every cause someone could think of: busy CPUs, full memory and disks,
    restarting pods. Each one pages the on-call engineer.
  </>,
  <>
    Monday night: a batch job pushes CPU past 80%, a pod restarts, a disk crosses 75%. Three pages, three wake-ups, and
    no customer noticed a thing.
  </>,
  <>
    Thursday: the bank API’s certificate expires and every card payment fails. CPU, memory and disks look perfect, so
    not one alert fires.
  </>,
  <>
    Add one alert on the <b>symptom</b>: the share of checkouts that fail. It fires within minutes, whatever the cause,
    even one nobody predicted.
  </>,
  <>
    Keep the cause alerts, but as <b>tickets</b> and dashboard panels for working hours. Pages are for what users feel.
  </>,
];

type CauseState = 'quiet' | 'firing' | 'ticket';

function CauseChip({ label, state }: { label: string; state: CauseState }) {
  const tone: Tone = state === 'firing' ? 'warn' : state === 'ticket' ? 'info' : 'neutral';
  return (
    <Chip tone={tone} icon={state === 'ticket' ? Ticket : state === 'firing' ? BellRing : Bell}>
      {label}
    </Chip>
  );
}

interface PageData {
  key: string;
  time: string;
  text: string;
  tone: 'warn' | 'bad';
}

const CAUSE_PAGES: PageData[] = [
  { key: 'cpu', time: 'Mon 01:12', text: 'CPU above 80% on checkout', tone: 'warn' },
  { key: 'pod', time: 'Mon 02:40', text: 'Pod restarted: payments-2', tone: 'warn' },
  { key: 'disk', time: 'Mon 04:05', text: 'Disk above 75% on payments', tone: 'warn' },
];
const SYMPTOM_PAGE: PageData = {
  key: 'symptom',
  time: 'Thu 14:25',
  text: '41% of checkouts failing for 5 min',
  tone: 'bad',
};

function PageItem({ page, dim }: { page: PageData; dim: boolean }) {
  const bad = page.tone === 'bad';
  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: dim ? 0.4 : 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{ duration: 0.25 }}
      className={`flex items-start gap-2.5 rounded-xl border px-3 py-2 ${bad ? 'border-bad-line bg-bad-soft' : 'border-warn-line bg-warn-soft'}`}
    >
      <BellRing className={`mt-0.5 size-4 shrink-0 ${bad ? 'text-bad' : 'text-warn'}`} />
      <div className="min-w-0">
        <div className="font-mono text-[10.5px] text-ink-3">{page.time}</div>
        <div className="text-[13px] font-medium leading-snug text-ink">{page.text}</div>
      </div>
    </motion.div>
  );
}

function SymptomsVsCauses() {
  return (
    <Figure title="Symptoms vs causes" steps={symptomSteps}>
      {(step) => {
        const outage = step >= 2;
        const cause: CauseState = step === 1 ? 'firing' : step === 4 ? 'ticket' : 'quiet';
        const pages: { page: PageData; dim: boolean }[] = [];
        if (step >= 3) pages.push({ page: SYMPTOM_PAGE, dim: false });
        if (step >= 1 && step <= 3) for (const p of CAUSE_PAGES) pages.push({ page: p, dim: step >= 2 });

        return (
          <div className="mx-auto grid max-w-[860px] items-start gap-6 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
            <div className="flex flex-col items-stretch">
              <Node
                icon={Users}
                label="Customers"
                sub={outage ? 'card payments fail' : 'checking out normally'}
                tone={outage ? 'bad' : 'neutral'}
                status={outage ? 'bad' : 'ok'}
              >
                {step >= 3 && (
                  <Chip tone="bad" icon={BellRing}>
                    failed checkouts &gt; 2%
                  </Chip>
                )}
              </Node>
              <div className="flex justify-center py-1">
                <Arrow dir="down" length={20} />
              </div>
              <Node icon={ShoppingCart} label="checkout" sub="3 pods">
                <span className="flex flex-wrap gap-1">
                  <CauseChip label="CPU > 80%" state={cause} />
                  <CauseChip label="pod restarts" state={cause} />
                </span>
              </Node>
              <div className="flex justify-center py-1">
                <Arrow dir="down" length={20} />
              </div>
              <Node icon={CreditCard} label="payments" sub="3 pods">
                <span className="flex flex-wrap gap-1">
                  <CauseChip label="memory > 90%" state={step === 4 ? 'ticket' : 'quiet'} />
                  <CauseChip label="disk > 75%" state={cause} />
                </span>
              </Node>
              <div className="flex justify-center py-1">
                <Arrow dir="down" length={20} tone={outage ? 'bad' : 'neutral'} />
              </div>
              <Node
                icon={Landmark}
                label="bank API"
                sub={outage ? 'certificate expired' : 'external service'}
                tone={outage ? 'bad' : 'neutral'}
                active={step === 2}
              />
            </div>

            <Panel
              icon={Smartphone}
              title="on-call phone"
              meta={step === 4 ? '1 page this week' : undefined}
              active={step === 1 || step === 3}
              bodyClassName="p-3"
            >
              <div className="grid gap-2">
                <AnimatePresence initial={false}>
                  {pages.map(({ page, dim }) => (
                    <PageItem key={page.key} page={page} dim={dim} />
                  ))}
                </AnimatePresence>
                {pages.length === 0 && <EmptyState className="h-[120px]">no pages</EmptyState>}
              </div>
              {step === 1 && (
                <p className="mt-3 text-center font-mono text-[11px] text-ink-3">customers affected: 0</p>
              )}
              {step === 2 && (
                <p className="mt-3 rounded-lg border border-bad-line px-3 py-2 text-center text-[12.5px] font-medium text-bad">
                  Thu 14:20 · 41% of checkouts failing · no page
                </p>
              )}
              {step === 4 && (
                <p className="mt-3 text-center font-mono text-[11px] text-ink-3">3 cause alerts → tickets, read in daytime</p>
              )}
            </Panel>
          </div>
        );
      }}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 2: tune the alert on a week of data                          */
/* ------------------------------------------------------------------ */

// One week of checkout error rates, one point every 5 minutes. Normal is ~0.3% with noise;
// 24 short blips fix themselves (a deploy, a flaky dependency, a bot); two incidents are real.
const N = 7 * 24 * 12;
const at = (day: number, h: number, m = 0) => day * 288 + h * 12 + Math.floor(m / 5);

const INCIDENTS = [
  // Tuesday 14:05–15:15: a bad deploy, up to 9% of checkouts failing.
  { start: at(1, 14, 5), shape: [2.6, 4.8, 6.9, 8.2, 8.8, 9.1, 8.7, 8.9, 8.4, 7.6, 6.2, 4.1, 2.4, 1.3] },
  // Friday 02:10–02:55: a slow leak, around 3% failing in the middle of the night.
  { start: at(4, 2, 10), shape: [1.6, 2.4, 2.9, 3.1, 2.8, 3.2, 3.0, 2.6, 1.7] },
].map((inc) => ({ ...inc, end: inc.start + inc.shape.length }));

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const WEEK: number[] = (() => {
  const r = mulberry32(7);
  const v = new Array<number>(N);
  for (let i = 0; i < N; i++) {
    const hour = (i % 288) / 12;
    const daily = 0.06 * Math.sin(((hour - 8) / 24) * Math.PI * 2);
    v[i] = Math.max(0.05, 0.28 + daily + (r() - 0.5) * 0.16 + (r() < 0.06 ? r() * 0.5 : 0));
  }
  const blips: [number, number, number][] = [];
  let i = 30;
  while (i < N - 10) {
    i += 40 + Math.floor(r() * 110);
    const len = 1 + Math.floor(r() * 2.2);
    const h = 0.8 + Math.pow(r(), 1.6) * 3.6;
    blips.push([i, len, h]);
  }
  for (const [s, len, h] of blips)
    for (let k = 0; k < len && s + k < N; k++) v[s + k] = Math.max(v[s + k], h * (k === 0 ? 1 : 0.75) + (r() - 0.5) * 0.2);
  for (const inc of INCIDENTS) inc.shape.forEach((x, k) => (v[inc.start + k] = x));
  return v;
})();

/** Worst 5-minute error rate in each hour, for the chart. */
const HOURLY = Array.from({ length: 168 }, (_, h) => Math.max(...WEEK.slice(h * 12, h * 12 + 12)));
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const CHART_H = 150;

interface Page {
  at: number;
  /** Index of the incident this page belongs to, or -1 for a blip. */
  incident: number;
  /** The first page for a real incident. Repeats and blips are noise. */
  useful: boolean;
}

/** Page when the rate stays above the threshold for `holdPts` more points; one page per episode. */
function evaluate(threshold: number, holdPts: number) {
  const pages: Page[] = [];
  const caught = new Set<number>();
  let run = 0;
  for (let i = 0; i < N; i++) {
    if (WEEK[i] > threshold) {
      run++;
      if (run === holdPts + 1) {
        const incident = INCIDENTS.findIndex((x) => i >= x.start && i - holdPts < x.end);
        const useful = incident >= 0 && !caught.has(incident);
        if (useful) caught.add(incident);
        pages.push({ at: i, incident, useful });
      }
    } else run = 0;
  }
  const delays = INCIDENTS.map((x, k) => {
    const p = pages.find((pg) => pg.useful && pg.incident === k);
    return p ? (p.at - x.start) * 5 : null;
  });
  return { pages, useful: caught.size, delays };
}

function TuneTheAlert() {
  const [threshold, setThreshold] = useState(1);
  const [hold, setHold] = useState<0 | 2 | 6>(0);
  const { pages, useful, delays } = useMemo(() => evaluate(threshold, hold), [threshold, hold]);
  const noise = pages.length - useful;
  const share = pages.length ? Math.round((useful / pages.length) * 100) : null;

  let hint: React.ReactNode;
  if (pages.length === 0)
    hint = <>Silence all week, even during Tuesday’s 70-minute outage. An alert this strict is as good as none.</>;
  else if (useful < INCIDENTS.length && noise > 0)
    hint = (
      <>
        The worst of both: {noise} page{noise === 1 ? '' : 's'} for nothing, and Friday’s 2 a.m. incident never paged
        anyone, though up to 3.2% of checkouts failed for 45 minutes.
      </>
    );
  else if (useful < INCIDENTS.length)
    hint = (
      <>
        Quiet, but Friday’s 2 a.m. incident never paged anyone, though up to 3.2% of checkouts failed for 45 minutes.
        Customers found out first.
      </>
    );
  else if (noise === 0)
    hint = (
      <>
        {pages.length} pages, both real, {delays[0]} and {delays[1]} minutes after each incident began. That is what a
        good alert looks like.
      </>
    );
  else if (noise >= 5)
    hint = (
      <>
        {pages.length} pages this week, and only 2 were real. After a few nights like this, people stop trusting the
        pager.
      </>
    );
  else
    hint = (
      <>
        {pages.length} pages, {noise} of them for blips that fixed themselves. Closer: try waiting a little longer, or a
        slightly higher threshold.
      </>
    );

  const delayText = delays.map((d) => (d === null ? 'missed' : `${d} min`)).join(' · ');

  return (
    <Figure
      title="Tune the checkout error alert"
      kind="play"
      onReset={() => {
        setThreshold(1);
        setHold(0);
      }}
      controls={
        <Controls>
          <Slider
            label="Page when errors are above"
            value={threshold}
            min={0.5}
            max={8}
            step={0.25}
            onChange={setThreshold}
            format={(v) => `${v}%`}
          />
          <Segmented
            label="…for at least"
            value={hold}
            onChange={setHold}
            options={[
              { value: 0, label: 'no wait' },
              { value: 2, label: '10 min' },
              { value: 6, label: '30 min' },
            ]}
          />
        </Controls>
      }
    >
      <div className="mx-auto grid max-w-[860px] gap-6">
        <div className="grid grid-cols-2 gap-x-4 gap-y-5 sm:grid-cols-4">
          <Stat
            value={pages.length}
            label="pages this week"
            tone={pages.length > 14 ? 'bad' : pages.length > 4 ? 'warn' : 'neutral'}
            size="sm"
          />
          <Stat
            value={share === null ? '–' : `${share}%`}
            label="worth waking up for"
            tone={share !== null && share < 50 ? 'warn' : 'neutral'}
            size="sm"
          />
          <Stat
            value={`${useful} of ${INCIDENTS.length}`}
            label="real incidents caught"
            tone={useful < INCIDENTS.length ? 'bad' : 'ok'}
            size="sm"
          />
          <Stat
            value={<span className="text-[17px] leading-tight">{delayText}</span>}
            label="time to page, per incident"
            size="sm"
          />
        </div>

        <div>
          <div className="mb-2 text-[12px] font-medium text-ink-3">Checkout error rate, worst 5 minutes of each hour</div>
          <div className="relative">
            <LineChart
              series={[{ key: 'errors', points: HOURLY, tone: 'neutral' }]}
              yMax={10}
              yTicks={[0, 2, 4, 6, 8, 10]}
              yFormat={(v) => `${v}%`}
              height={CHART_H}
              legend={false}
              threshold={{ value: threshold, label: `${threshold}%`, tone: 'accent' }}
            />
            <div className="pointer-events-none absolute left-10 right-0 top-0" style={{ height: CHART_H }}>
              {DAYS.slice(1).map((d, k) => (
                <span key={d} className="absolute inset-y-0 w-px bg-line" style={{ left: `${((k + 1) / 7) * 100}%` }} />
              ))}
              {INCIDENTS.map((inc, k) => (
                <span
                  key={k}
                  className="absolute inset-y-0 rounded-sm border border-bad-line bg-bad-soft"
                  style={{ left: `${(inc.start / N) * 100}%`, width: `max(6px, ${(inc.shape.length / N) * 100}%)` }}
                />
              ))}
            </div>
          </div>

          <div className="relative ml-10 mt-2 h-4 rounded-sm bg-surface-2">
            {pages.map((p) => (
              <motion.span
                key={`${p.at}`}
                initial={{ opacity: 0, scaleY: 0.3 }}
                animate={{ opacity: 1, scaleY: 1 }}
                className={`absolute inset-y-0 w-[2px] -translate-x-1/2 rounded-full ${p.useful ? 'bg-ok' : 'bg-warn'}`}
                style={{ left: `${(p.at / N) * 100}%` }}
              />
            ))}
            {pages.length === 0 && (
              <span className="absolute inset-0 grid place-items-center font-mono text-[10px] text-ink-4">no pages</span>
            )}
          </div>
          <div className="relative ml-10 mt-1.5 h-4 font-mono text-[10px] text-ink-4">
            {DAYS.map((d, k) => (
              <span key={d} className="absolute -translate-x-1/2" style={{ left: `${((k + 0.5) / 7) * 100}%` }}>
                {d}
              </span>
            ))}
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[11.5px] text-ink-3">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-2.5 rounded-sm border border-bad-line bg-bad-soft" />
              real incident
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-[3px] rounded-full bg-ok" />
              page for a real incident
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-[3px] rounded-full bg-warn" />
              page for nothing
            </span>
          </div>
        </div>

        <SceneLabel className="!mt-0 min-h-[3em] !text-[13.5px]">{hint}</SceneLabel>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Code                                                                */
/* ------------------------------------------------------------------ */

const RULE = `groups:
  - name: checkout
    rules:
      - alert: CheckoutErrorsHigh
        expr: |
          sum(rate(http_requests_total{service="checkout", code=~"5.."}[5m]))
            / sum(rate(http_requests_total{service="checkout"}[5m]))
            > 0.02
        for: 10m
        labels:
          severity: page
        annotations:
          summary: "{{ $value | humanizePercentage }} of checkouts are failing"
          runbook_url: https://runbooks.example.com/checkout-errors`;

/* ------------------------------------------------------------------ */
/* The lesson                                                          */
/* ------------------------------------------------------------------ */

export default function Alerting() {
  return (
    <>
      <Lead>
        An alert that wakes someone up should mean one thing: users are hurting right now, and a human needs to act.
        Most noisy on-call rotations break that rule in the same way, by paging on causes instead of symptoms.
      </Lead>

      <h2>Page on symptoms, not causes</h2>
      <p>
        A <b>symptom</b> is something users feel: checkouts failing, pages loading slowly, the site down. A <b>cause</b>{' '}
        is something inside the system that <i>might</i> lead to a symptom: a busy CPU, a full disk, a restarting pod.
        Causes are tempting to alert on because they are easy to measure. They make terrible{' '}
        <Term def="An alert that interrupts a person right away, by phone call, push notification or SMS, at any hour.">
          pages
        </Term>
        .
      </p>

      <SymptomsVsCauses />

      <p>
        Cause alerts fail in both directions. They fire when nothing is wrong for users, because a busy CPU on a healthy
        service is just a busy service. And they stay silent for the causes nobody predicted, like an expired
        certificate. A symptom alert covers every cause at once, including the ones you haven’t thought of yet.
      </p>
      <p>
        That doesn’t make causes useless. They are exactly what you look at <i>after</i> a symptom alert fires, and the
        slow-burning ones deserve a ticket. The question is only how loudly each one should interrupt a person:
      </p>

      <Table
        head={['', 'Page', 'Ticket', 'Dashboard']}
        highlightCol={1}
        rows={[
          ['Means', 'Users are hurting now', 'Will hurt if ignored for days', 'Context for debugging'],
          ['Who sees it', 'On-call, right away, even at 3 a.m.', 'The team, in working hours', 'Whoever is looking'],
          ['Example', 'Checkout errors above 2% for 10 min', 'Disk will be full in 5 days', 'CPU per pod, queue depth'],
        ]}
      />

      <h2>Tuning the threshold</h2>
      <p>
        Even a symptom alert needs tuning. Set the threshold too low and every blip pages someone; set it too high and
        real outages slip through. A <b>for</b> duration helps: the alert waits until the condition has held for a
        while, which filters out short blips at the cost of a few minutes’ delay. Try both on a week of checkout data
        with two real incidents and 24 harmless blips.
      </p>

      <TuneTheAlert />

      <p>
        With a 2% threshold held for 10 minutes, this week produces two pages and both are real, 10 and 15 minutes into
        each incident. Drop the wait and every blip above 2% pages someone too. Keep the wait but raise the threshold to
        3%, and the quieter Friday-night incident never pages, even though up to 3.2% of checkouts failed for 45
        minutes.
      </p>
      <p>Here is that alert as a Prometheus rule:</p>

      <CodeBlock code={RULE} lang="yaml" title="checkout-alerts.yml" highlight={[8, 9, 11]} />

      <Warning title="Alert fatigue is a safety problem">
        When most pages are noise, people learn to ignore them, mute them or acknowledge them without looking. Then the
        one real page gets the same treatment. Every page that needed no action should lead to a change: fix the alert,
        raise its threshold or turn it into a ticket.
      </Warning>

      <h2>From thresholds to error budgets</h2>
      <p>
        A fixed threshold like 2% is still a judgment call. Teams with{' '}
        <Term def="Service level objective: a target for how reliable a service should be, such as 99.9% of checkouts succeeding over 30 days.">
          SLOs
        </Term>{' '}
        can do better. They decide up front how much failure is acceptable, say 0.1% of checkouts over 30 days (the{' '}
        <b>error budget</b>), and page when that budget is burning too fast. A <b>burn rate</b> of 14.4 means failing
        14.4 times faster than the budget allows; kept up for an hour, it uses 2% of a 30-day budget, which is worth
        waking someone for. Slower burns become tickets. The SRE course covers this in its lesson “When should an SLO
        page someone?”.
      </p>

      <InProduction title="Review every page">
        Many teams go through last week’s pages every week and ask of each one: was it real, urgent and actionable? If
        not, the alert changes. Google’s SRE book suggests an on-call engineer should handle at most about two incidents
        per 12-hour shift, so that each one can be dealt with properly, including the follow-up.
      </InProduction>

      <Deeper title="Why wait with “for” instead of averaging over longer?">
        <p>
          Both make an alert harder to trigger by a blip. A <code>for: 10m</code> clause demands that the condition is
          true at every check for 10 minutes. A longer rate window, such as <code>[30m]</code> instead of{' '}
          <code>[5m]</code>, smooths the data so a short spike barely moves it. Either way, you trade a few minutes of
          detection time for far fewer false alarms.
        </p>
        <p>
          SLO burn-rate alerts combine the two ideas with two windows at once: a long one, such as an hour, to be sure
          the problem is real, and a short one, such as five minutes, so the alert stops soon after the problem does.
        </p>
      </Deeper>

      <Quiz
        question="Which of these should page someone at 3 a.m.?"
        options={[
          'CPU on one database replica is at 92%',
          'A pod restarted once and came back healthy',
          '5% of checkouts have been failing for the last 10 minutes',
          'Disk usage will reach 100% in six days',
        ]}
        answer={2}
        explain="Only the failing checkouts are a symptom users feel right now. The busy CPU and the restart may affect nobody, and a disk that fills up in six days needs a ticket, not a wake-up call."
      />

      <Takeaways
        items={[
          <>
            Page on <b>symptoms</b> users feel, like errors and latency, not on causes like CPU, disks or restarts.
          </>,
          <>
            Every page should be urgent, actionable and real. Everything else becomes a ticket or a dashboard panel.
          </>,
          <>
            Tune thresholds and <b>for</b> durations against real data, review pages weekly, and move to SLO burn-rate
            alerts when you can.
          </>,
        ]}
      />
    </>
  );
}
