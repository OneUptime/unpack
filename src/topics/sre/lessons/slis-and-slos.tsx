import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Analogy,
  Cells,
  Chip,
  CodeBlock,
  Controls,
  Deeper,
  Figure,
  InProduction,
  Lead,
  LineChart,
  Quiz,
  SceneLabel,
  Segmented,
  Slider,
  Stat,
  Table,
  Takeaways,
  Term,
  Warning,
} from '../../../learn';
import { Ruler } from '../shared';

/* ------------------------------------------------------------------ */
/* Figure 1: turning requests into an SLI                              */
/* ------------------------------------------------------------------ */

const HEALTH_CHECKS = new Set([7, 58]);
const FAILED = 33;
const SLOW = 71;

const cellSteps = [
  <>
    Each square is one request to your checkout API. Here are <b>100 of them</b>.
  </>,
  <>
    Two are <b>health checks</b> from the load balancer. They aren’t users, so they aren’t valid events and don’t count either
    way.
  </>,
  <>
    One request failed with a <b>503</b> error. A real person saw an error page instead of their order.
  </>,
  <>
    One took <b>1.4 seconds</b>. It worked, but the user waited. With a 300 ms bar, slow counts as bad too.
  </>,
  <>
    The other 96 are good. <b>SLI = good ÷ valid = 96 ÷ 98 = 98.0%</b>. Real services count millions of requests with the same
    formula.
  </>,
];

type CellTone = 'ok' | 'warn' | 'bad' | undefined;

function cell(i: number, step: number): { key: string; tone?: CellTone; empty?: boolean } {
  const key = String(i);
  if (step >= 1 && HEALTH_CHECKS.has(i)) return { key, empty: true };
  if (step >= 2 && i === FAILED) return { key, tone: 'bad' };
  if (step >= 3 && i === SLOW) return { key, tone: 'warn' };
  if (step >= 4) return { key, tone: 'ok' };
  return { key };
}

const SWATCH = {
  all: 'border border-line-2 bg-surface',
  empty: 'border border-dashed border-line-3',
  bad: 'border border-bad-line bg-bad-soft',
  warn: 'border border-warn-line bg-warn-soft',
  ok: 'border border-ok-line bg-ok-soft',
} as const;

function Tally({ step }: { step: number }) {
  const rows: { key: keyof typeof SWATCH; label: string; value: string; from: number }[] = [
    { key: 'all', label: 'requests', value: '100', from: 0 },
    { key: 'empty', label: 'health checks (not valid)', value: '−2', from: 1 },
    { key: 'bad', label: 'failed: 5xx error', value: '1', from: 2 },
    { key: 'warn', label: 'too slow: over 300 ms', value: '1', from: 3 },
    { key: 'ok', label: 'good', value: '96', from: 4 },
  ];
  return (
    <div className="flex w-full max-w-[300px] flex-col gap-4">
      <div className="flex flex-col gap-2">
        {rows.map((r) => (
          <motion.div
            key={r.key}
            initial={false}
            animate={{ opacity: step >= r.from ? 1 : 0.25 }}
            className={`flex items-center gap-2.5 rounded-lg px-2 py-1 text-[13px] ${step === r.from ? 'bg-accent-soft' : ''}`}
          >
            <span className={`size-3.5 shrink-0 rounded-[4px] ${SWATCH[r.key]}`} />
            <span className="flex-1 text-ink-2">{r.label}</span>
            <span className="tabular font-mono font-semibold text-ink">{r.value}</span>
          </motion.div>
        ))}
      </div>
      <div className="rounded-2xl border border-line-2 bg-surface px-4 py-3 shadow-sm">
        <div className="font-mono text-[12px] text-ink-3">SLI = good ÷ valid</div>
        <div className="tabular mt-1 text-[26px] font-semibold tracking-[-0.02em] text-ink">
          {step >= 4 ? (
            <motion.span initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}>
              96 ÷ 98 = <span className="text-ok">98.0%</span>
            </motion.span>
          ) : (
            <span className="text-ink-4">? ÷ ?</span>
          )}
        </div>
      </div>
    </div>
  );
}

function RequestsToSli() {
  return (
    <Figure title="Turning requests into an SLI" steps={cellSteps}>
      {(step) => (
        <div className="mx-auto grid max-w-[680px] items-center justify-items-center gap-8 sm:grid-cols-[auto_1fr]">
          <Cells cols={10} size={24} items={Array.from({ length: 100 }, (_, i) => cell(i, step))} />
          <Tally step={step} />
        </div>
      )}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 2: where you draw the latency line                           */
/* ------------------------------------------------------------------ */

// A month of checkout latency: most requests are quick, a small slow path makes a long tail.
function erf(x: number) {
  // Abramowitz & Stegun 7.1.26 (error below 1.5e-7): plenty for a figure.
  const s = Math.sign(x);
  const a = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * a);
  const y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-a * a);
  return s * y;
}
const phi = (z: number) => 0.5 * (1 + erf(z / Math.SQRT2));
const MIX = [
  { w: 0.98, median: 85, sigma: 0.45 }, // the fast path
  { w: 0.02, median: 260, sigma: 0.55 }, // cache misses, slow queries
];
const ERROR_RATE = 0.0003; // 5xx: bad at any speed
const REQUESTS = 10_000_000;

const cdf = (ms: number) => (ms <= 0 ? 0 : MIX.reduce((a, c) => a + c.w * phi(Math.log(ms / c.median) / c.sigma), 0));
const pdf = (ms: number) =>
  ms <= 0
    ? 0
    : MIX.reduce(
        (a, c) => a + (c.w / (ms * c.sigma * Math.sqrt(2 * Math.PI))) * Math.exp(-((Math.log(ms / c.median) / c.sigma) ** 2) / 2),
        0,
      );
const sliAt = (ms: number) => (1 - ERROR_RATE) * cdf(ms);

function percentile(q: number) {
  let lo = 1;
  let hi = 5000;
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    if (cdf(mid) < q) lo = mid;
    else hi = mid;
  }
  return hi;
}

const DENSITY = Array.from({ length: 41 }, (_, i) => pdf(i * 25));
const PERCENTILES = [
  { label: 'p50', q: 0.5 },
  { label: 'p90', q: 0.9 },
  { label: 'p99', q: 0.99 },
  { label: 'p99.9', q: 0.999 },
].map((p) => ({ ...p, ms: percentile(p.q) }));

/** Round reliability down, never up: 99.898% shows as 99.89%, not a passing 99.90%. */
const floorPct = (x: number) => `${(Math.floor(x * 10000) / 100).toFixed(2)}%`;

function ThresholdLab() {
  const [threshold, setThreshold] = useState(300);
  const [slo, setSlo] = useState(99);
  const sli = sliAt(threshold);
  const meets = sli * 100 >= slo;
  const bad = Math.round(((1 - sli) * REQUESTS) / 100) * 100;

  return (
    <Figure
      title="Where you draw the line changes the number"
      onReset={() => {
        setThreshold(300);
        setSlo(99);
      }}
      kind="play"
      controls={
        <Controls>
          <Slider
            label="A request is good if it’s faster than"
            value={threshold}
            min={100}
            max={1000}
            step={50}
            onChange={setThreshold}
            format={(v) => `${v} ms`}
          />
          <Segmented
            label="SLO target"
            value={slo}
            onChange={setSlo}
            options={[
              { value: 99, label: '99%' },
              { value: 99.5, label: '99.5%' },
              { value: 99.9, label: '99.9%' },
            ]}
          />
        </Controls>
      }
    >
      <div className="mx-auto grid max-w-[760px] gap-7">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          <Stat value={floorPct(sli)} label={`of requests are good (the SLI)`} tone={meets ? 'ok' : 'bad'} />
          <Stat value={bad.toLocaleString('en-US')} label="slow or failed checkouts out of 10 million" />
          <div className="col-span-2 flex items-center sm:col-span-1 sm:justify-end">
            <Chip tone={meets ? 'ok' : 'bad'} solid>
              {meets ? `meets the ${slo}% SLO` : `misses the ${slo}% SLO`}
            </Chip>
          </div>
        </div>

        <div className="mt-6">
          <LineChart
            height={190}
            series={[{ key: 'latency', points: DENSITY, tone: 'accent', area: true }]}
            yTicks={[]}
            yMax={Math.max(...DENSITY) * 1.12}
            legend={false}
            xLabels={['0', '200', '400', '600', '800', '1,000 ms']}
            band={{ from: threshold / 1000, to: 1, tone: 'warn', label: 'too slow: bad' }}
            markers={PERCENTILES.map((p) => ({ at: p.ms / 1000, label: p.label, tone: 'neutral' as const }))}
          />
        </div>

        <SceneLabel className="!mt-0">
          The curve shows how long a month of checkout requests took. Everything right of <b>{threshold} ms</b> counts as bad.
          The tail is thin but long: <b>p99</b> is {Math.round(PERCENTILES[2].ms)} ms, so 1 request in 100 is slower than that.
        </SceneLabel>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 3: SLI, SLO and SLA on one ruler                             */
/* ------------------------------------------------------------------ */

const rulerSteps = [
  <>
    The <b>SLI</b> is the measurement. Over the last 30 days, 99.95% of checkout requests were good.
  </>,
  <>
    The <b>SLO</b> is your target for it: 99.9% over 30 days. The team picks it, and the team is on the hook for it.
  </>,
  <>
    The <b>SLA</b> is the promise in the contract: 99.5%. Fall below it and customers get money back, usually as service credits.
  </>,
  <>
    A bad month: the SLI drops to 99.7%. The SLO is missed, so the team slows down and fixes things. Nobody is owed money: that
    gap is your <b>safety margin</b>.
  </>,
];

function SliSloSla() {
  return (
    <Figure title="Three letters, three different jobs" steps={rulerSteps}>
      {(step) => {
        const bad = step === 3;
        return (
          <div className="mx-auto w-full max-w-[640px] px-1 sm:px-6">
            <Ruler
              min={99}
              max={100}
              ticks={[99, 99.5, 100]}
              format={(v) => `${v}%`}
              bands={[{ key: 'margin', from: 99.5, to: 99.9, tone: 'warn', hidden: step < 3 }]}
              marks={[
                { key: 'sla', value: 99.5, label: 'SLA 99.5%', sub: 'contract', tone: 'neutral', kind: 'line', hidden: step < 2 },
                { key: 'slo', value: 99.9, label: 'SLO 99.9%', sub: 'your target', tone: 'accent', kind: 'line', hidden: step < 1 },
                {
                  key: 'sli',
                  value: bad ? 99.7 : 99.95,
                  label: bad ? 'SLI 99.7%' : 'SLI 99.95%',
                  sub: bad ? 'missed the SLO' : 'measured',
                  tone: bad ? 'warn' : 'ok',
                  kind: 'dot',
                },
              ]}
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

const PROMQL = `# Good: no 5xx error, and finished within 300 ms
sum(rate(http_request_duration_seconds_bucket{job="checkout", code!~"5..", le="0.3"}[30d]))
/
# Valid: every request the service received
sum(rate(http_request_duration_seconds_count{job="checkout"}[30d]))`;

export default function SlisAndSlos() {
  return (
    <>
      <Lead>
        Your dashboards can be all green while customers can’t pay. CPU, memory and pod counts describe your machines, not your
        users. SRE measures reliability from the other side: of everything users tried to do, how much worked, and worked fast
        enough?
      </Lead>

      <h2>Measure what users feel</h2>
      <p>
        Users never see your CPU graph. They see a page that loads or doesn’t, and a payment that goes through in a blink or after
        a spinner that never ends. So start with the few things that matter most to them, called{' '}
        <Term def="A task a user sets out to do in your product: sign in, search, add to cart, pay.">user journeys</Term>, and
        count how each attempt went.
      </p>
      <p>
        That count is a <b>service level indicator</b>, or SLI. It is almost always a ratio:{' '}
        <b>good events ÷ valid events</b>. 100% means every attempt went well. Because it’s a ratio, it works the same for ten
        requests or ten billion, and it reads like a grade.
      </p>

      <RequestsToSli />

      <p>
        Notice what was left out: the load balancer’s health checks. They aren’t users. Count them as good and your SLI looks
        better than users feel; count them as bad and you get paged for nothing.
      </p>
      <p>
        Not everything serves requests, but the recipe stays the same: decide what a good event is, then count. A data pipeline
        is reliable when its output is fresh and correct; a storage system when what you wrote can be read back.
      </p>

      <Table
        head={['Kind of system', 'Typical SLIs', 'A good event']}
        rows={[
          ['Request and response: APIs, web pages', 'Availability, latency', 'Answered without a 5xx, in under 300 ms'],
          ['Data pipeline: reports, search indexes', 'Freshness, correctness', 'A report built from data less than an hour old'],
          ['Storage: databases, object stores', 'Durability, availability', 'An object that was written can be read back'],
        ]}
      />

      <h2>What counts as “good”?</h2>
      <p>
        “Good” is a definition you write down, and the details matter. For a checkout API a sensible one is:{' '}
        <b>the request returned without a server error (5xx) and finished in under 300 ms</b>. Most teams don’t count client
        errors like <code>400 Bad Request</code> or a declined card against the service. The service did its job; the input was
        wrong.
      </p>
      <p>
        Where you measure matters too. Count requests at the load balancer, as close to users as you can. If your servers crash,
        they can’t log the requests they never received.
      </p>
      <p>
        The latency bar matters most of all. Below is a month of real-looking checkout traffic. Move the bar and watch the SLI.
      </p>

      <ThresholdLab />

      <p>
        Two things stand out. First, the SLI barely moves past a point, because the slow tail is thin. Second, no threshold can
        lift it above 99.97%: 0.03% of requests failed outright, and failures are bad at any speed. Pick the threshold from what
        users notice, not from what makes the number pass.
      </p>

      <Warning title="Averages hide the pain">
        The average latency of that traffic is about 100 ms, which sounds great. Yet 1 request in 100 takes over 300 ms, and 1 in
        1,000 over 600 ms. An average blends those users away. That’s why SLIs count the requests under a threshold, or talk in{' '}
        <Term def="The time that a given share of requests beat. p99 = 300 ms means 99% of requests finished within 300 ms.">
          percentiles
        </Term>{' '}
        like p99, never in averages.
      </Warning>

      <p>
        In Prometheus, with a latency histogram, that SLI for the last 30 days is a single query: requests that were fast and
        didn’t fail, divided by all requests.
      </p>

      <CodeBlock
        lang="promql"
        title="checkout SLI, last 30 days"
        code={PROMQL}
        caption={
          <>
            This only works if the histogram has a bucket boundary at exactly 0.3 s. The default buckets jump from 0.25 s to
            0.5 s, so set your own.
          </>
        }
      />

      <h2>SLO and SLA: a target and a promise</h2>
      <p>
        An SLI on its own is just a measurement. A <b>service level objective</b>, or SLO, adds a target and a time window:{' '}
        <i>99.9% of checkout requests are good, over a rolling 30 days</i>. The window smooths over a single bad minute, and it’s
        long enough to plan work around.
      </p>
      <p>
        A <b>service level agreement</b>, or SLA, is something else: a contract with customers, with a penalty if you miss it,
        usually{' '}
        <Term def="A refund in the form of a discount on the next bill, for example 10% off if monthly uptime falls below 99.5%.">
          service credits
        </Term>
        . Lawyers and sales help write it, and it is always looser than the SLO, so the team hears the alarm long before anyone
        owes money.
      </p>

      <SliSloSla />

      <Analogy title="A pizza place">
        The <b>SLI</b> is the share of pizzas delivered within 30 minutes. The <b>SLO</b> is the kitchen’s own goal: 99% on time.
        The <b>SLA</b> is the promise printed on the box: “late, and your next one is free.” Miss the goal and the manager has a
        word with the kitchen. Miss the promise and it costs real money.
      </Analogy>

      <InProduction title="Start with a few, not fifty">
        Most teams begin with one or two SLIs per critical journey, usually “did it work” and “was it fast”, measured at the load
        balancer over 28 or 30 days. A handful of SLOs that people actually look at beats a hundred that nobody trusts.
      </InProduction>

      <Deeper title="Counting requests or counting minutes?">
        <p>
          The SLIs in this lesson count <b>events</b>: good requests ÷ all requests. That weighs busy hours more than quiet ones,
          which matches how many users were hurt.
        </p>
        <p>
          The other style counts <b>time slices</b>. Split the month into minutes, call a minute good if it met a bar (say, an
          error rate under 1%), and report good minutes ÷ all minutes. A 3 a.m. outage then costs as much as one at peak, which
          some teams prefer for services with very uneven traffic, and it works for things that aren’t requests at all, like how
          fresh a nightly report is.
        </p>
      </Deeper>

      <Quiz
        question="Which of these is the best SLI for a checkout API?"
        options={[
          'Average CPU usage of the checkout servers',
          'Average response time over the day',
          'The share of checkout requests that succeed in under 300 ms',
          'The number of checkout pods that are running',
        ]}
        answer={2}
        explain="An SLI measures what users experience, as good events ÷ valid events. CPU and pod counts describe machines, and an average hides the slow tail where unhappy users live."
      />

      <Takeaways
        items={[
          <>
            An <b>SLI</b> measures what users feel, as a ratio: good events ÷ valid events.
          </>,
          <>
            An <b>SLO</b> is your target for that SLI over a window, such as 99.9% over 30 days.
          </>,
          <>
            An <b>SLA</b> is a contract with penalties. Keep it looser than the SLO so you’re warned long before you owe anyone
            money.
          </>,
        ]}
      />
    </>
  );
}
