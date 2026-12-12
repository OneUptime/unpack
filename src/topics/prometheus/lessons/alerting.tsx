import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Ban, BellOff, BellRing, CircleCheck, Combine, MessageSquare, Route, Smartphone, VolumeX } from 'lucide-react';
import {
  Chip,
  CodeBlock,
  Controls,
  Figure,
  Group,
  InProduction,
  Layers,
  Lead,
  LineChart,
  Meter,
  Node,
  Quiz,
  SceneLabel,
  SceneNote,
  Segmented,
  Slider,
  Stat,
  Table,
  Takeaways,
  Term,
  Warning,
  type Tone,
} from '../../../learn';
import { FlowArrow, SampleChart, rng } from '../figures/parts';

/* ------------------------------------------------------------------ */
/* Shared: alert states over time                                      */
/* ------------------------------------------------------------------ */

type AlertState = 'inactive' | 'pending' | 'firing';

const STATE_TONE: Record<AlertState, Tone> = { inactive: 'neutral', pending: 'warn', firing: 'bad' };
const STATE_BG: Record<AlertState, string> = { inactive: 'bg-line-2', pending: 'bg-warn', firing: 'bg-bad' };

/** What Prometheus does on each evaluation (here: once a minute) for `expr > threshold` with `for: forMin`. */
function evaluate(values: number[], threshold: number, forMin: number): AlertState[] {
  let since: number | null = null;
  return values.map((v, m) => {
    if (v <= threshold) {
      since = null;
      return 'inactive';
    }
    if (since === null) since = m;
    return m - since >= forMin ? 'firing' : 'pending';
  });
}

/** One colored segment per minute, lined up under a chart's plot area. */
function StateStrip({ states, shown, gaps = true }: { states: AlertState[]; shown?: number; gaps?: boolean }) {
  return (
    <div className="pl-10">
      <div className={`flex h-2.5 overflow-hidden rounded-full ${gaps ? 'gap-[2px]' : ''}`}>
        {states.map((s, i) => (
          <span
            key={i}
            className={[
              'h-full flex-1 transition-colors duration-300',
              gaps ? 'rounded-[2px]' : '',
              shown !== undefined && i >= shown ? 'bg-surface-2' : STATE_BG[s],
            ].join(' ')}
          />
        ))}
      </div>
    </div>
  );
}

function StateLegend() {
  return (
    <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 pl-10 text-[11.5px] text-ink-3">
      {(['inactive', 'pending', 'firing'] as const).map((s) => (
        <span key={s} className="inline-flex items-center gap-1.5">
          <span className={`size-2.5 rounded-[3px] ${STATE_BG[s]}`} />
          {s}
        </span>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 1: inactive → pending → firing                               */
/* ------------------------------------------------------------------ */

// Error ratio in %, one value per minute for 40 minutes.
const ERR = [
  1.2, 1.0, 1.4, 1.1, 1.3, 0.9, 1.2, 1.5, // 0–7: normal
  6.8, 8.1, 6.2, // 8–10: a 3-minute blip
  1.6, 1.2, 1.0, 1.3, 1.1, 1.4, 2.6, // 11–17
  5.9, 7.2, 8.4, 9.1, 9.6, 10.2, 9.8, 10.4, 9.9, 10.1, 9.7, 9.3, 8.8, 7.9, 6.4, // 18–32: a real problem
  3.1, 1.8, 1.4, 1.2, 1.3, 1.1, 1.0, 1.2, // 33–40: fixed
];
const ERR_STATES = evaluate(ERR, 5, 5);
const ERR_SAMPLES = ERR.map((v, m) => ({ x: m / 40, v }));
const NOW = [6, 9, 12, 20, 24, 36];

/** How many minutes the condition has held, as of `now` (the `for` clock). */
function clockAt(now: number) {
  if (ERR_STATES[now] === 'inactive') return 0;
  let m = now;
  while (m > 0 && ERR_STATES[m - 1] !== 'inactive') m--;
  return Math.min(5, now - m);
}

const stateSteps = [
  <>
    Prometheus evaluates the rule over and over. Errors are about 1%, under the 5% line, so the query returns nothing:
    the alert is <b>inactive</b>.
  </>,
  <>
    At minute 8, errors jump above 5%. The query returns a result, so the alert is <b>pending</b>, and the{' '}
    <code>for: 5m</code> clock starts.
  </>,
  <>
    By minute 11 the blip is over. The clock resets and the alert is <b>inactive</b> again. Nobody was paged for a
    3-minute blip.
  </>,
  <>
    At minute 18, errors cross 5% again and stay there. The alert is <b>pending</b> again, and the clock starts from
    zero.
  </>,
  <>
    At minute 23 the condition has held for 5 minutes: the alert is <b>firing</b>. Prometheus sends it to Alertmanager,
    which pages the on-call.
  </>,
  <>
    At minute 33, errors drop back under 5%. The alert <b>resolves</b>, and Alertmanager can tell everyone it’s over.
  </>,
];

function AlertStates() {
  return (
    <Figure title="Inactive, pending, firing" steps={stateSteps}>
      {(step) => {
        const now = NOW[step];
        const state = ERR_STATES[now];
        const clock = clockAt(now);
        return (
          <div className="mx-auto grid max-w-[860px] gap-6">
            <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="mr-1 font-mono text-[12px] text-ink-2">HighErrorRate</span>
                {(['inactive', 'pending', 'firing'] as const).map((s) => (
                  <Chip key={s} tone={s === state ? STATE_TONE[s] : 'neutral'} solid={s === state}>
                    {s}
                  </Chip>
                ))}
              </div>
              <div className="w-full sm:w-[220px]">
                <Meter
                  label={<code>for: 5m</code>}
                  value={clock}
                  max={5}
                  tone={state === 'firing' ? 'bad' : 'warn'}
                  format={(v) => `${v} of 5 min`}
                  height={8}
                />
              </div>
            </div>

            <div>
              <div className="mb-3 font-mono text-[11px] text-ink-4">error ratio, % of requests</div>
              <SampleChart
                samples={ERR_SAMPLES}
                shown={now + 1}
                yMax={12}
                yTicks={[0, 5, 10]}
                yFormat={(v) => `${v}%`}
                threshold={{ value: 5, label: '> 5%' }}
                dots={false}
                height={170}
              />
              <div className="mt-3">
                <StateStrip states={ERR_STATES.slice(0, 40)} shown={now} />
              </div>
              <div className="mt-2 flex justify-between pl-10 font-mono text-[10px] text-ink-4">
                <span>0 min</span>
                <span>10</span>
                <span>20</span>
                <span>30</span>
                <span>40</span>
              </div>
              <StateLegend />
            </div>

            <div className="flex min-h-[42px] items-start justify-center">
              {state === 'firing' && (
                <SceneNote tone="bad" icon={BellRing}>
                  Sent to Alertmanager. The on-call’s phone rings.
                </SceneNote>
              )}
              {step === stateSteps.length - 1 && (
                <SceneNote tone="ok" icon={CircleCheck}>
                  Resolved. A “resolved” message can follow the page.
                </SceneNote>
              )}
            </div>
          </div>
        );
      }}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 2: tune a rule against three hours of real-looking data      */
/* ------------------------------------------------------------------ */

const TUNE_MINUTES = 180;
const OUTAGE = { from: 140, to: 153 };

const TUNE = (() => {
  const rnd = rng(5);
  const outage = [6.5, 9.2, 10.8, 11.4, 10.9, 11.6, 11.2, 10.6, 11.1, 10.4, 9.8, 8.6, 6.9]; // minutes 140–152
  return Array.from({ length: TUNE_MINUTES + 1 }, (_, m) => {
    const busy = m >= 95 && m < 118 ? 1.3 : 0; // a busy spell: a few more errors, still normal
    let v = 1.4 + 0.4 * Math.sin(m / 11) + busy + (rnd() - 0.5) * 0.9;
    if (m === 25) v = 8.2; // a 2-minute blip
    if (m === 26) v = 7.4;
    if (m >= 62 && m <= 64) v = [6.1, 6.6, 5.8][m - 62]; // a 3-minute blip
    if (m >= OUTAGE.from && m < OUTAGE.to) v = outage[m - OUTAGE.from]; // the real outage
    if (m === OUTAGE.to) v = 3.4;
    return Math.round(Math.max(0.3, v) * 10) / 10;
  });
})();

const OUTAGE_PEAK = Math.max(...TUNE.slice(OUTAGE.from, OUTAGE.to));

const FOR_OPTIONS = [
  { value: 0, label: 'none' },
  { value: 1, label: '1m' },
  { value: 5, label: '5m' },
  { value: 10, label: '10m' },
  { value: 15, label: '15m' },
];

function AlertTuner() {
  const [threshold, setThreshold] = useState(5);
  const [forMin, setForMin] = useState(5);

  const states = evaluate(TUNE, threshold, forMin);
  const pages = states.flatMap((s, m) => (s === 'firing' && states[m - 1] !== 'firing' ? [m] : []));
  const inOutage = (m: number) => m >= OUTAGE.from && m < OUTAGE.to;
  const falseAlarms = pages.filter((m) => !inOutage(m)).length;
  const caught = pages.find(inOutage);

  const verdict =
    caught === undefined ? (
      <>
        <b>The real outage never paged anyone.</b>{' '}
        {OUTAGE_PEAK <= threshold
          ? 'Errors never crossed the threshold.'
          : `It was over before the ${forMin}-minute timer ran out.`}{' '}
        {falseAlarms > 0 ? `Worse, there ${falseAlarms === 1 ? 'was 1 false alarm' : `were ${falseAlarms} false alarms`}.` : ''}
      </>
    ) : falseAlarms > 0 ? (
      <>
        The outage was caught after {caught - OUTAGE.from} min, but someone was also woken up for nothing{' '}
        <b>{falseAlarms === 1 ? 'once' : `${falseAlarms} times`}</b>. Raise the threshold or lengthen <code>for</code>.
      </>
    ) : pages.length > 1 ? (
      <>
        The outage paged after {caught - OUTAGE.from} min, but <b>{pages.length} times</b>: errors hovered around the
        threshold, so the alert kept resolving and firing again. A lower threshold or a longer <code>for</code> steadies it.
      </>
    ) : (
      <>
        <b>One page, for the real outage, {caught - OUTAGE.from} minutes in.</b> No false alarms. That’s the balance you
        want.
      </>
    );

  return (
    <Figure
      title="Tune an alert rule"
      kind="play"
      onReset={() => {
        setThreshold(5);
        setForMin(5);
      }}
      controls={
        <Controls>
          <Slider
            label="Threshold"
            value={threshold}
            min={2}
            max={12}
            step={0.5}
            onChange={setThreshold}
            format={(v) => `${v}%`}
          />
          <Segmented label="for" options={FOR_OPTIONS} value={forMin} onChange={setForMin} />
        </Controls>
      }
    >
      <div className="mx-auto grid max-w-[900px] gap-6">
        <div>
          <div className="mb-3 font-mono text-[11px] text-ink-4">error ratio over 3 hours, % of requests</div>
          <LineChart
            series={[{ key: 'errors', points: TUNE, tone: 'neutral' }]}
            yMax={14}
            yTicks={[0, 5, 10]}
            yFormat={(v) => `${v}%`}
            height={170}
            threshold={{ value: threshold, label: `> ${threshold}%` }}
            band={{ from: OUTAGE.from / TUNE_MINUTES, to: OUTAGE.to / TUNE_MINUTES, tone: 'bad', label: 'real outage' }}
            legend={false}
          />
          <div className="mt-3">
            <StateStrip states={states.slice(0, TUNE_MINUTES)} gaps={false} />
          </div>
          <div className="mt-2 flex justify-between pl-10 font-mono text-[10px] text-ink-4">
            <span>0 min</span>
            <span>60</span>
            <span>120</span>
            <span>180</span>
          </div>
          <StateLegend />
        </div>

        <div className="grid grid-cols-3 gap-4">
          <Stat value={pages.length} label="pages sent" />
          <Stat value={falseAlarms} label="false alarms" tone={falseAlarms > 0 ? 'bad' : 'ok'} />
          <Stat
            value={caught === undefined ? 'missed' : `${caught - OUTAGE.from} min`}
            label={caught === undefined ? 'real outage' : 'until the outage paged'}
            tone={caught === undefined ? 'bad' : 'ok'}
          />
        </div>

        <SceneLabel className="!mt-0 min-h-[2.6em] !text-[14px]">{verdict}</SceneLabel>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 3: what Alertmanager does                                    */
/* ------------------------------------------------------------------ */

interface AmAlert {
  name: string;
  labels: string;
  tone: 'bad' | 'warn';
}

interface AmStep {
  incoming: AmAlert[];
  rule: React.ReactNode;
  pager?: string;
  slack?: string;
  muted?: string;
}

const STAGES = [
  { key: 'route', label: 'Route', meta: 'labels pick a receiver', icon: Route },
  { key: 'group', label: 'Group', meta: 'batch related alerts', icon: Combine },
  { key: 'inhibit', label: 'Inhibit', meta: 'mute knock-on alerts', icon: Ban },
  { key: 'silence', label: 'Silence', meta: 'mute on purpose', icon: VolumeX },
];

const AM: AmStep[] = [
  {
    incoming: [
      { name: 'HighErrorRate', labels: 'severity="page"', tone: 'bad' },
      { name: 'DiskFilling', labels: 'severity="ticket"', tone: 'warn' },
    ],
    rule: (
      <>
        <code>severity="page"</code> → pager. Anything else → Slack.
      </>
    ),
    pager: 'HighErrorRate',
    slack: 'DiskFilling',
  },
  {
    incoming: [
      { name: 'InstanceDown', labels: 'instance="api-1"', tone: 'bad' },
      { name: 'InstanceDown', labels: 'instance="api-2"', tone: 'bad' },
      { name: 'InstanceDown', labels: 'instance="api-3"', tone: 'bad' },
    ],
    rule: (
      <>
        <code>group_by: [alertname]</code>, wait 30 s for more.
      </>
    ),
    pager: 'InstanceDown × 3',
  },
  {
    incoming: [
      { name: 'DatacenterDown', labels: 'datacenter="eu-1"', tone: 'bad' },
      { name: 'InstanceDown × 12', labels: 'datacenter="eu-1"', tone: 'bad' },
    ],
    rule: (
      <>
        <code>DatacenterDown</code> mutes <code>InstanceDown</code> in the same datacenter.
      </>
    ),
    pager: 'DatacenterDown',
    muted: 'InstanceDown × 12',
  },
  {
    incoming: [{ name: 'DiskFull', labels: 'env="staging"', tone: 'warn' }],
    rule: (
      <>
        Silence <code>env="staging"</code> until 18:00.
      </>
    ),
    muted: 'DiskFull · staging',
  },
];

const amSteps = [
  <>
    <b>Routing</b> comes first. Each alert’s labels pick a receiver: <code>severity="page"</code> goes to the on-call’s
    pager, everything else to the team’s Slack channel.
  </>,
  <>
    <b>Grouping</b>: three servers go down at once. Alertmanager waits 30 s (<code>group_wait</code>) for related alerts,
    then sends all three in <b>one</b> message.
  </>,
  <>
    <b>Inhibition</b>: a whole datacenter is down. <code>DatacenterDown</code> mutes the <code>InstanceDown</code> alerts
    it causes there, so the on-call gets the cause, not 12 symptoms.
  </>,
  <>
    <b>Silences</b> mute alerts on purpose, say during planned work on staging. The alerts still show in Alertmanager;
    nobody is notified until the silence ends.
  </>,
];

const PILL: Record<AmAlert['tone'], string> = {
  bad: 'border-bad-line bg-bad-soft',
  warn: 'border-warn-line bg-warn-soft',
};

function AlertmanagerPipeline() {
  return (
    <Figure title="What Alertmanager does with alerts" steps={amSteps}>
      {(step) => {
        const s = AM[step];
        return (
          <div className="mx-auto grid max-w-[1000px] items-center gap-4 lg:grid-cols-[minmax(0,0.8fr)_52px_minmax(0,1fr)_52px_minmax(0,0.8fr)] lg:gap-2">
            <div className="mx-auto flex w-full max-w-[300px] flex-col gap-2 lg:min-h-[200px] lg:justify-center">
              <div className="mb-1 font-mono text-[10.5px] uppercase tracking-[0.08em] text-ink-3">firing alerts</div>
              {s.incoming.map((a, i) => (
                <motion.div
                  key={`${step}-${i}`}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.12 }}
                  className={`rounded-xl border px-3 py-1.5 ${PILL[a.tone]}`}
                >
                  <div className="text-[13px] font-semibold text-ink">{a.name}</div>
                  <div className="font-mono text-[10.5px] text-ink-3">{a.labels}</div>
                </motion.div>
              ))}
            </div>

            <FlowArrow at="lg" flow active />

            <Group label="Alertmanager" icon={BellRing} dashed={false} fill active>
              <div className="grid gap-3 p-1">
                <Layers
                  compact
                  items={STAGES.map((st, i) => ({
                    key: st.key,
                    label: st.label,
                    meta: st.meta,
                    icon: st.icon,
                    tone: 'accent' as Tone,
                    state: i === step ? ('active' as const) : ('dim' as const),
                  }))}
                />
                <div className="min-h-[52px] rounded-xl border border-line-2 bg-surface px-3 py-2 text-[12.5px] leading-snug text-ink-2">
                  {s.rule}
                </div>
              </div>
            </Group>

            <FlowArrow at="lg" flow active />

            <div className="mx-auto flex w-full max-w-[300px] flex-col gap-2.5">
              <Node
                icon={Smartphone}
                label="On-call pager"
                sub={s.pager ?? 'nothing'}
                tone="bad"
                active={!!s.pager}
                dim={!s.pager}
                size="sm"
              />
              <Node
                icon={MessageSquare}
                label="#ops on Slack"
                sub={s.slack ?? 'nothing'}
                tone="warn"
                active={!!s.slack}
                dim={!s.slack}
                size="sm"
              />
              <Node
                icon={BellOff}
                label="Muted"
                sub={s.muted ?? 'nothing'}
                active={!!s.muted}
                dim={!s.muted}
                size="sm"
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

const RULE = `groups:
  - name: checkout
    rules:
      - alert: HighErrorRate
        expr: |
          sum(rate(http_requests_total{job="checkout", status=~"5.."}[5m]))
            /
          sum(rate(http_requests_total{job="checkout"}[5m]))
            > 0.05
        for: 5m
        labels:
          severity: page
        annotations:
          summary: "Checkout is failing {{ $value | humanizePercentage }} of requests"
          runbook_url: https://runbooks.example.com/checkout-errors`;

const AM_CONFIG = `route:
  receiver: slack-ops                 # the default: the team's Slack channel
  group_by: ['alertname', 'datacenter']
  group_wait: 30s                     # wait for related alerts before the first message
  group_interval: 5m                  # then send a group's updates at most every 5 minutes
  repeat_interval: 4h                 # remind people while it keeps firing
  routes:
    - matchers: ['severity="page"']
      receiver: oncall-pager

receivers:
  - name: slack-ops
    slack_configs:
      - api_url: <slack-webhook-url>
        channel: '#ops'
  - name: oncall-pager
    pagerduty_configs:
      - routing_key: <pagerduty-integration-key>

inhibit_rules:
  - source_matchers: ['alertname="DatacenterDown"']
    target_matchers: ['alertname="InstanceDown"']
    equal: ['datacenter']`;

export default function Alerting() {
  return (
    <>
      <Lead>
        A dashboard only helps when someone is looking at it. Alerts do the looking for you: Prometheus checks your rules
        around the clock, and Alertmanager turns the ones that fire into a page, a Slack message or an email. Setting them
        up is easy. The real work is making them fire for real problems, and only for real problems.
      </Lead>

      <h2>An alert rule is a query and a timer</h2>
      <p>
        An alerting rule is a PromQL expression that returns the series that are in trouble. Prometheus evaluates it on a
        schedule, every <code>evaluation_interval</code>. If the query returns nothing, all is well. Every series it does
        return becomes an alert, carrying that series’ labels.
      </p>

      <CodeBlock title="alerts.yml" lang="yaml" code={RULE} highlight={[9, 10]} />

      <ul>
        <li>
          <code>expr</code> is the error ratio from the PromQL lesson, compared with 5%. A comparison keeps only the series
          where it’s true, so a healthy service returns nothing.
        </li>
        <li>
          <code>for</code> is how long the expression must stay true before the alert fires.
        </li>
        <li>
          <code>labels</code> are added to the alert. Alertmanager uses them to decide who gets it, here{' '}
          <code>severity: page</code>.
        </li>
        <li>
          <code>annotations</code> are for humans. <code>{'{{ $value }}'}</code> fills in the number, and a{' '}
          <Term def="A short document that tells whoever is paged what this alert means and the first steps to take.">
            runbook
          </Term>{' '}
          link tells the responder what to do.
        </li>
      </ul>

      <h2>Inactive, pending, firing</h2>
      <p>
        Every alert is in one of three states. It’s <b>inactive</b> while the expression returns nothing. It turns{' '}
        <b>pending</b> as soon as the expression returns something, and stays pending until it has been true for the whole{' '}
        <code>for</code> duration. Only then is it <b>firing</b>, and only firing alerts are sent to Alertmanager.
      </p>

      <AlertStates />

      <p>
        The <code>for</code> clause is your filter against blips. Without it, the 3-minute spike at minute 8 would have paged
        someone for a problem that fixed itself. But every minute of <code>for</code> is also a minute before a real outage
        pages anyone. Here are three hours of data with two short blips, a busy spell and one real outage. Find a setting
        that pages for the outage and nothing else:
      </p>

      <AlertTuner />

      <p>
        There’s no perfect setting, only a balance between noise and delay. Put the threshold clearly above normal
        variation, start with a <code>for</code> of a few minutes, and then tune: every page that nobody needed to act on is
        a reason to change the rule.
      </p>

      <h2>Alertmanager: one incident, one useful message</h2>
      <p>
        Prometheus doesn’t send pages or emails itself. It sends firing alerts to <b>Alertmanager</b>, a separate service
        that decides who hears about what, and how often. It’s also where you mute things. Four ideas do most of the work:
      </p>

      <AlertmanagerPipeline />

      <p>
        Alertmanager also <b>deduplicates</b>. If you run two Prometheus servers for redundancy, both send the same alert,
        and people are notified once. While an alert keeps firing, Alertmanager reminds them every{' '}
        <code>repeat_interval</code>, and when it resolves, it can send a “resolved” message.
      </p>

      <CodeBlock title="alertmanager.yml" lang="yaml" code={AM_CONFIG} highlight={[3, 4, 8, 9, 21, 22, 23]} />

      <h2>Alert on symptoms, not causes</h2>
      <p>
        Page people for what users feel: errors, slowness, things that should happen and don’t. Causes, like high CPU or a
        restarted pod, may or may not hurt anyone. A server at 90% CPU that answers every request quickly is a server doing
        its job. Put causes on dashboards, or turn them into tickets, where they help you debug.
      </p>

      <Table
        head={['Page someone (symptom)', 'Dashboard or ticket (cause)']}
        rows={[
          ['More than 5% of requests failing', 'One pod restarted'],
          ['95th-percentile latency above 1 s', 'CPU at 90%'],
          ['No orders in the last 10 minutes', 'A queue consumer is lagging'],
          [
            <>
              Disk full within 4 hours (<code>predict_linear</code>)
            </>,
            'Disk 80% full',
          ],
        ]}
      />

      <Warning title="Make sure quiet really means healthy">
        An alert on <code>up == 0</code> can’t fire if the target has vanished from service discovery, because then there is
        no <code>up</code> series at all. Add <code>absent(up{'{job="checkout"}'})</code> for jobs that must exist. And
        watch the watchers: many teams run an always-firing “Watchdog” alert that an outside service expects to hear from,
        so a silent Prometheus or Alertmanager gets noticed too.
      </Warning>

      <InProduction title="Test rules like code">
        Run <code>promtool check rules alerts.yml</code> in CI to catch mistakes before they ship, and{' '}
        <code>promtool test rules</code> to feed a rule made-up series and check exactly when it fires. A rule that has
        never fired is a rule you don’t know works.
      </InProduction>

      <Quiz
        question="A rule has for: 10m. Errors go above its threshold for 7 minutes, then recover. What happens?"
        options={[
          'It fires after 7 minutes',
          'It goes pending, then back to inactive. Nobody is paged',
          'It fires as soon as errors cross the threshold',
          'Alertmanager silences it automatically',
        ]}
        answer={1}
        explain="The alert is pending while the expression is true. It needs 10 unbroken minutes to fire; after 7 the condition clears, so it returns to inactive and nothing is sent to Alertmanager."
      />

      <Takeaways
        items={[
          <>
            An alert rule is a <b>PromQL query plus a timer</b>. Any series it returns is pending, and it fires once it has
            stayed true for <code>for</code>.
          </>,
          <>
            <b>Alertmanager</b> routes, groups, inhibits and silences, so one incident becomes one useful message to the
            right person.
          </>,
          <>
            Page on <b>symptoms</b> users feel, like errors and latency, with a runbook link. Send causes to dashboards and
            tickets.
          </>,
        ]}
      />
    </>
  );
}
