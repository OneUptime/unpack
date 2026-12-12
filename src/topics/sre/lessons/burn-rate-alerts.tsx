import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { BellRing, Ticket } from 'lucide-react';
import {
  Chip,
  CodeTabs,
  Controls,
  Deeper,
  Figure,
  InProduction,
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
  Term,
  Warning,
  type Series,
  type Tone,
} from '../../../learn';
import { WINDOW_MIN, fmtDuration, fmtPct, fmtRate } from '../shared';

/* ------------------------------------------------------------------ */
/* Figure 1: burn rate is the slope                                    */
/* ------------------------------------------------------------------ */

const SLOPES: { key: string; rate: number; tone: Tone; label: string }[] = [
  { key: 'r1', rate: 1, tone: 'accent', label: '1× (0.1% errors)' },
  { key: 'r05', rate: 0.5, tone: 'ok', label: '0.5× (0.05%)' },
  { key: 'r6', rate: 6, tone: 'warn', label: '6× (0.6%)' },
  { key: 'r144', rate: 14.4, tone: 'bad', label: '14.4× (1.44%)' },
];

// Share of the budget left, every half day for 30 days.
const curve = (rate: number) => Array.from({ length: 61 }, (_, i) => Math.max(0, 100 - (100 * rate * (i / 2)) / 30));

const slopeSteps = [
  <>
    A 99.9% SLO allows 0.1% of requests to fail. Fail at exactly that rate and the budget lasts exactly 30 days: a{' '}
    <b>burn rate of 1×</b>.
  </>,
  <>
    Fail at 0.05% and you end the month with half the budget left: a burn rate of <b>0.5×</b>. Nothing to do.
  </>,
  <>
    At 0.6% errors you burn <b>6×</b> too fast, and the budget is gone in 5 days. Someone should look today.
  </>,
  <>
    At 1.44% errors, <b>14.4×</b>, a whole month’s budget is gone in about two days. That’s worth waking someone up for.
  </>,
  <>
    Burn rate is just the <b>slope</b> of this line. Good alerts don’t ask “are there errors?” but “how steep, and for how
    long?”
  </>,
];

function BurnIsTheSlope() {
  return (
    <Figure title="Burn rate is the slope" steps={slopeSteps}>
      {(step) => {
        const shown = SLOPES.slice(0, Math.min(step + 1, SLOPES.length));
        const series: Series[] = shown.map((s, i) => ({
          key: s.key,
          points: curve(s.rate),
          tone: step === 4 || i === step ? s.tone : 'muted',
          label: s.label,
        }));
        return (
          <div className="mx-auto max-w-[760px]">
            <LineChart
              height={230}
              yMax={100}
              yTicks={[0, 50, 100]}
              yFormat={(v) => `${v}%`}
              xLabels={['day 0', '5', '10', '15', '20', '25', '30']}
              series={series}
            />
            <SceneLabel>Error budget left over a 30-day window, at four different burn rates.</SceneLabel>
          </div>
        );
      }}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 2: which alert fires?                                        */
/* ------------------------------------------------------------------ */

const ERROR_STOPS = [0.0001, 0.0005, 0.001, 0.0015, 0.0025, 0.004, 0.007, 0.01, 0.02, 0.05, 0.1, 0.25, 0.5, 1];

const ALERTS = [
  { key: 'fast', severity: 'page', rate: 14.4, long: 60, longLabel: '1 h', shortLabel: '5 min' },
  { key: 'medium', severity: 'page', rate: 6, long: 360, longLabel: '6 h', shortLabel: '30 min' },
  { key: 'day', severity: 'ticket', rate: 3, long: 1440, longLabel: '1 day', shortLabel: '2 h' },
  { key: 'slow', severity: 'ticket', rate: 1, long: 4320, longLabel: '3 days', shortLabel: '6 h' },
] as const;

type SloChoice = '99' | '99.9' | '99.99';

function BurnLab() {
  const [index, setIndex] = useState(8);
  const [slo, setSlo] = useState<SloChoice>('99.9');
  const errorRate = ERROR_STOPS[index];
  const allowed = Math.round((100 - Number(slo)) * 1e6) / 1e8; // 1 − SLO, without float noise
  const burn = errorRate / allowed;
  const exhaust = WINDOW_MIN / burn;

  const rows = ALERTS.map((a) => ({
    ...a,
    fires: burn > a.rate,
    after: (a.rate * a.long) / burn,
    used: (a.rate * a.long) / WINDOW_MIN,
  }));
  const first = rows.filter((r) => r.fires).sort((a, b) => a.after - b.after)[0];
  const verdictTone: Tone = !first ? 'ok' : first.severity === 'page' ? 'bad' : 'warn';

  return (
    <Figure
      title="Which alert fires, and when?"
      onReset={() => {
        setIndex(8);
        setSlo('99.9');
      }}
      kind="play"
      controls={
        <Controls>
          <Slider
            label="Error rate right now"
            value={index}
            min={0}
            max={ERROR_STOPS.length - 1}
            step={1}
            onChange={setIndex}
            format={(i) => fmtPct(ERROR_STOPS[i])}
          />
          <Segmented<SloChoice>
            label="SLO"
            value={slo}
            onChange={setSlo}
            options={[
              { value: '99', label: '99%' },
              { value: '99.9', label: '99.9%' },
              { value: '99.99', label: '99.99%' },
            ]}
          />
        </Controls>
      }
    >
      <div className="mx-auto grid max-w-[720px] gap-6">
        <div className="grid grid-cols-2 items-end gap-4 sm:grid-cols-3">
          <Stat value={fmtRate(burn)} label="burn rate" tone={verdictTone} />
          <Stat
            value={burn < 1 ? 'never' : fmtDuration(exhaust)}
            label={burn < 1 ? 'the budget outlasts the window' : 'until a full budget is gone'}
          />
          <div className="col-span-2 sm:col-span-1 sm:text-right">
            <Chip tone={verdictTone} solid icon={first?.severity === 'page' ? BellRing : first ? Ticket : undefined}>
              {!first ? 'no alert' : first.severity === 'page' ? 'page someone now' : 'open a ticket'}
            </Chip>
          </div>
        </div>

        <div className="grid gap-2">
          {rows.map((r) => {
            const isFirst = first?.key === r.key;
            const page = r.severity === 'page';
            return (
              <motion.div
                key={r.key}
                initial={false}
                animate={{ opacity: r.fires ? 1 : 0.5 }}
                className={[
                  'flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border px-3 py-2.5 transition-colors duration-300',
                  isFirst ? (page ? 'border-bad-line bg-bad-soft' : 'border-warn-line bg-warn-soft') : 'border-line-2 bg-surface',
                ].join(' ')}
              >
                <Chip tone={page ? 'bad' : 'warn'} solid={r.fires}>
                  {r.severity}
                </Chip>
                <span className="font-mono text-[12.5px] text-ink">
                  ≥ {r.rate}× <span className="text-ink-3">over</span> {r.longLabel}{' '}
                  <span className="text-ink-3">and</span> {r.shortLabel}
                </span>
                <span className="ml-auto text-[12.5px] text-ink-2">
                  {r.fires ? (
                    <>
                      fires after <b className="tabular">{fmtDuration(r.after)}</b>
                      <span className="text-ink-3"> · {Math.round(r.used * 100)}% of budget spent</span>
                    </>
                  ) : (
                    <span className="text-ink-3">quiet</span>
                  )}
                </span>
              </motion.div>
            );
          })}
        </div>

        <SceneLabel className="!mt-0 !text-[14px]">
          {!first ? (
            <>
              At <b>{fmtPct(errorRate)}</b> errors the budget lasts the whole window. No alert, and none needed.
            </>
          ) : (
            <>
              At <b>{fmtPct(errorRate)}</b> errors a full month’s budget would be gone in <b>{fmtDuration(exhaust)}</b>. The{' '}
              {first.longLabel} {first.severity} fires after {fmtDuration(first.after)}, once {Math.round(first.used * 100)}%
              of it is spent.
            </>
          )}
        </SceneLabel>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 3: why two windows                                           */
/* ------------------------------------------------------------------ */

// Burn rate minute by minute: 4% errors (40×) from minute 10 to 40, a trickle otherwise.
const rawAt = (m: number) => (m >= 10 && m < 40 ? 40 : 0.3);
const avg = (t: number, w: number) => {
  let sum = 0;
  for (let j = t - w + 1; j <= t; j++) sum += rawAt(j);
  return sum / w;
};
const SHORT = Array.from({ length: 121 }, (_, t) => avg(t, 5));
const LONG = Array.from({ length: 121 }, (_, t) => avg(t, 60));

const windowSteps = [
  <>
    At minute 10 a bad deploy starts failing 4% of requests. Against a 99.9% SLO that’s a burn rate of <b>40×</b>. The
    5-minute average jumps almost at once.
  </>,
  <>
    The <b>1-hour</b> average climbs slowly. At minute 31 it crosses 14.4×: 2% of the month’s budget is gone. <b>Page.</b>
  </>,
  <>
    At minute 40 the deploy is rolled back and errors stop. But the bad half hour is still inside the 1-hour window, so that
    average stays high until minute 78.
  </>,
  <>
    So the page also requires the <b>last 5 minutes</b> to be above 14.4×. That line drops right after the fix, and the page
    clears at minute 43, not 78.
  </>,
];

function TwoWindows() {
  return (
    <Figure title="Why each alert checks two windows" steps={windowSteps}>
      {(step) => {
        const series: Series[] = [{ key: 'short', points: SHORT, tone: 'accent', label: 'burn rate, last 5 min' }];
        if (step >= 1) series.push({ key: 'long', points: LONG, tone: 'info', label: 'burn rate, last 1 hour' });
        const markers =
          step === 1
            ? [{ at: 31 / 120, label: 'page', tone: 'bad' as Tone }]
            : step === 2
              ? [
                  { at: 31 / 120, tone: 'bad' as Tone },
                  { at: 40 / 120, label: 'rollback', tone: 'ok' as Tone },
                ]
              : step === 3
                ? [{ at: 43 / 120, label: 'page clears', tone: 'ok' as Tone }]
                : [];
        const band =
          step === 2
            ? { from: 40 / 120, to: 78 / 120, tone: 'warn' as Tone, label: '1-hour window still high' }
            : step === 3
              ? { from: 31 / 120, to: 43 / 120, tone: 'bad' as Tone, label: 'paging' }
              : undefined;
        return (
          <div className="mx-auto max-w-[760px] pt-6">
            <LineChart
              height={230}
              yMax={45}
              yTicks={[0, 14.4, 40]}
              yFormat={(v) => `${v}×`}
              xLabels={['0', '20', '40', '60', '80', '100', '120 min']}
              threshold={{ value: 14.4, label: 'page at 14.4×', tone: 'bad' }}
              series={series}
              markers={markers}
              band={band}
            />
          </div>
        );
      }}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* The lesson                                                          */
/* ------------------------------------------------------------------ */

const RECORDING = `groups:
  - name: checkout-slo-recording
    rules:
      # Error ratio over the last 5 minutes
      - record: job:slo_errors_per_request:ratio_rate5m
        expr: |
          sum by (job) (rate(http_requests_total{job="checkout", code=~"5.."}[5m]))
          /
          sum by (job) (rate(http_requests_total{job="checkout"}[5m]))
      # …and the same for 30m, 1h, 2h, 6h, 1d and 3d`;

const ALERT_RULE = `groups:
  - name: checkout-slo-alerts
    rules:
      - alert: CheckoutErrorBudgetBurn
        expr: |
          (
              job:slo_errors_per_request:ratio_rate1h{job="checkout"} > (14.4 * 0.001)
            and
              job:slo_errors_per_request:ratio_rate5m{job="checkout"} > (14.4 * 0.001)
          )
          or
          (
              job:slo_errors_per_request:ratio_rate6h{job="checkout"} > (6 * 0.001)
            and
              job:slo_errors_per_request:ratio_rate30m{job="checkout"} > (6 * 0.001)
          )
        labels:
          severity: page
        annotations:
          summary: Checkout is burning its 30-day error budget too fast`;

const SLOTH = `version: "prometheus/v1"
service: "checkout"
slos:
  - name: "requests-availability"
    objective: 99.9
    description: "Checkout requests that don't fail with a 5xx."
    sli:
      events:
        error_query: sum(rate(http_requests_total{job="checkout",code=~"5.."}[{{.window}}]))
        total_query: sum(rate(http_requests_total{job="checkout"}[{{.window}}]))
    alerting:
      name: CheckoutHighErrorRate
      page_alert:
        labels:
          severity: page
      ticket_alert:
        labels:
          severity: ticket`;

export default function BurnRateAlerts() {
  return (
    <>
      <Lead>
        Page on every error spike and on-call engineers learn to ignore their phones. Page only once the SLO is broken and you
        are too late to save it. Burn-rate alerts sit in between. They ask one question: <i>at this pace, when does the error
        budget run out?</i>
      </Lead>

      <h2>Burn rate: how fast you’re spending</h2>
      <p>
        Take a 99.9% SLO and the obvious alert: “page if more than 1% of requests fail for 5 minutes”. It gets both cases
        wrong. A five-minute blip at 2% spends about 0.2% of the month’s budget, not worth waking anyone for. A steady 0.5%
        never trips it, yet empties the budget in six days. What matters isn’t the error rate, but how fast it eats the budget.
      </p>
      <p>
        The <b>burn rate</b> compares how fast you’re using the error budget with the pace that would use it up exactly at the
        end of the window. It’s one division: <b>burn rate = error rate ÷ (1 − SLO)</b>. With a 99.9% SLO, a 0.1% error rate is a
        burn rate of 1, and 2% errors is a burn rate of 20.
      </p>
      <p>Plot the budget across the window and burn rate turns out to be something you can see: the slope.</p>

      <BurnIsTheSlope />

      <p>
        That makes urgency easy to read. At burn rate <i>B</i>, a full budget lasts 30 days ÷ <i>B</i>. At 14.4× it’s gone in
        about two days. A total outage on a 99.9% service burns at 1,000× and empties a month’s budget in 43 minutes.
      </p>

      <h2>Page for fast burns, open a ticket for slow ones</h2>
      <p>
        The trick is to pair each burn rate with a window long enough to be sure it’s real. The common starting point, from
        Google’s SRE Workbook, is to page when the last hour burned at 14.4× or faster. That hour alone used 2% of the month’s
        budget: 14.4 × 1 h ÷ 720 h = 2%.
      </p>

      <Table
        head={['Severity', 'Burn rate', 'Long window', 'Short window', 'Budget used when it fires']}
        highlightCol={1}
        rows={[
          ['Page', '14.4×', '1 hour', '5 minutes', '2%'],
          ['Page', '6×', '6 hours', '30 minutes', '5%'],
          ['Ticket', '3×', '1 day', '2 hours', '10%'],
          ['Ticket', '1×', '3 days', '6 hours', '10%'],
        ]}
      />

      <p>
        Fast burns wake someone up. Slow burns become a{' '}
        <Term def="A task in the team’s queue, handled in working hours. Nobody gets woken up.">ticket</Term>. Set an error rate
        and see which alert fires, and when.
      </p>

      <BurnLab />

      <p>
        Notice that each alert fires once the same slice of budget is gone, 2%, 5% or 10%, whatever the error rate. A worse
        outage just gets there sooner: at 2% errors the 1-hour page fires after 43 minutes; during a total outage, after 52
        seconds.
      </p>
      <p>
        Pages and tickets ask for different responses. A page means drop everything: users are hurting now. A ticket means this
        week: a slow leak, often one broken endpoint or a flaky dependency, that will empty the budget if nobody fixes it.
      </p>

      <Note title="Where does 14.4 come from?">
        Decide how much budget you’re willing to lose before someone is woken up (2%) and how long you need to watch to be sure
        (1 hour). Then the threshold is 2% × 720 hours in the window ÷ 1 hour = <b>14.4</b>. The same recipe gives 6× for 5%
        over 6 hours.
      </Note>

      <h2>Why each alert has two windows</h2>
      <p>
        A 1-hour window is good at proving a problem is real, but slow to forget. After the fix, the bad minutes stay inside the
        window for up to an hour, and the alert keeps firing, so nobody can tell whether the fix worked. The answer is a second,
        short window, one-twelfth as long. The alert fires only while <b>both</b> are burning too fast.
      </p>

      <TwoWindows />

      <p>
        In Prometheus that’s one recording rule per window, plus an alert that combines them with <code>and</code> and{' '}
        <code>or</code>. Tools such as Sloth and Pyrra generate all of it from a short SLO file.
      </p>

      <CodeTabs
        tabs={[
          { label: 'alert rule', lang: 'yaml', code: ALERT_RULE, highlight: [7, 9, 13, 15] },
          { label: 'recording rules', lang: 'yaml', code: RECORDING },
          { label: 'sloth.yaml', lang: 'yaml', code: SLOTH },
        ]}
      />

      <p>
        Treat 14.4 and 6 as a starting point. Replay last quarter’s incidents against the rules: every incident you cared about
        should have paged, and the quiet weeks should have stayed quiet. If not, adjust the thresholds before you trust them at
        3 a.m.
      </p>

      <Warning title="Low traffic breaks the math">
        At 10 requests a minute, one failed request is a 10% error rate: a burn rate of 100× on a 99.9% SLO. Quiet services need
        a minimum number of failures before paging, synthetic traffic to keep the numbers meaningful, or one SLO across several
        related endpoints.
      </Warning>

      <InProduction title="Page on symptoms, not causes">
        Teams that adopt burn-rate alerts usually delete most of their old pages: CPU above 80%, a disk filling up, a pod that
        restarted. Those become dashboards or tickets. A page should mean one thing: users are hurting, now.
      </InProduction>

      <Deeper title="Detection time and reset time">
        <p>
          For a steady problem with burn rate <i>R</i>, an alert with threshold <i>B</i> on a window <i>W</i> fires after{' '}
          <b>B × W ÷ R</b>. At that moment it has spent <b>B × W ÷ 30 days</b> of the budget, the same amount however bad the
          outage is. That’s why a total outage pages within a minute while a gentle 2× leak waits for the 3-day ticket.
        </p>
        <p>
          The Workbook judges alerts on four things: <b>precision</b> (pages are real), <b>recall</b> (real problems page),{' '}
          <b>detection time</b> and <b>reset time</b>. Long windows buy precision, short windows buy fast resets, and several
          burn rates buy recall for both fast and slow problems. Multiwindow, multi-burn-rate alerts are the combination that
          scores well on all four.
        </p>
      </Deeper>

      <Quiz
        question="Your SLO is 99.9%. For the last hour 1.5% of requests failed, and the last 5 minutes look the same. What should happen?"
        options={[
          'Nothing: 1.5% of errors is normal background noise',
          'Open a ticket for working hours',
          'Page the on-call engineer now',
          'Nothing yet: the SLO is only judged at the end of the month',
        ]}
        answer={2}
        explain="1.5% ÷ 0.1% is a burn rate of 15×, above 14.4× in both the 1-hour and the 5-minute window. At that pace the month’s budget is gone in two days, so someone should look now."
      />

      <Takeaways
        items={[
          <>
            <b>Burn rate = error rate ÷ (1 − SLO).</b> 1× spends the budget exactly over the window; 14.4× spends a month’s
            budget in about two days.
          </>,
          <>
            <b>Page</b> on fast burns (14.4× over 1 hour, 6× over 6 hours) and open <b>tickets</b> for slow ones (3× over a day,
            1× over 3 days).
          </>,
          <>
            Each alert also checks a <b>short window</b>, 1/12 as long, so it stops firing within minutes of the fix.
          </>,
        ]}
      />
    </>
  );
}
