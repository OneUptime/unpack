import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { CreditCard, Database, KeyRound, Network, Package, Server, ShoppingCart } from 'lucide-react';
import {
  Analogy,
  Arrow,
  Brick,
  CodeBlock,
  Col,
  Controls,
  Deeper,
  Figure,
  InProduction,
  Lead,
  LineChart,
  Node,
  Quiz,
  SceneLabel,
  Slider,
  Stat,
  Takeaways,
  Term,
  Warning,
  type Series,
} from '../../../learn';
import { WINDOW_MIN, fmtDuration, fmtNines, fmtPct } from '../shared';

/* ------------------------------------------------------------------ */
/* Figure 1: one dependency at a time                                  */
/* ------------------------------------------------------------------ */

const CHAIN = [
  { key: 'api', label: 'Checkout API', icon: ShoppingCart },
  { key: 'auth', label: 'Auth service', icon: KeyRound },
  { key: 'inventory', label: 'Inventory', icon: Package },
  { key: 'payments', label: 'Payments', icon: CreditCard },
  { key: 'db', label: 'Database', icon: Database },
];

const chainSteps = [
  <>
    Your <b>checkout API</b> on its own is up 99.9% of the time: about 43 minutes of downtime a month.
  </>,
  <>
    Every request also needs the <b>auth service</b>. It works only when both work: 0.999 × 0.999 = <b>99.8%</b>.
  </>,
  <>
    Add <b>inventory</b>: 99.7%. Their outages rarely happen at the same moment, so the bad minutes add up.
  </>,
  <>
    Add <b>payments</b>: 99.6%. Each 99.9% dependency adds roughly another 43 minutes of downtime a month.
  </>,
  <>
    And the <b>database</b>. Five 99.9% parts in a row give about <b>99.5%</b>: 3.6 hours down a month instead of 43 minutes.
  </>,
];

const downtimeFor = (n: number) => WINDOW_MIN * (1 - 0.999 ** n);

function OneAtATime() {
  return (
    <Figure title="Add dependencies, one at a time" steps={chainSteps}>
      {(step) => {
        const n = step + 1;
        const avail = 0.999 ** n;
        return (
          <div className="mx-auto grid max-w-[720px] items-center gap-8 sm:grid-cols-[minmax(0,250px)_1fr] sm:gap-10">
            <Col gap={0} align="stretch">
              {CHAIN.map((c, i) => (
                <React.Fragment key={c.key}>
                  {i > 0 && <Arrow dir="down" length={14} active={i <= step} className="mx-auto" />}
                  <Brick
                    icon={c.icon}
                    label={c.label}
                    meta={i <= step ? '99.9%' : undefined}
                    size="sm"
                    state={i > step ? 'ghost' : i === step ? 'active' : 'normal'}
                  />
                </React.Fragment>
              ))}
            </Col>

            <div className="flex flex-col gap-5">
              <div>
                <div className="font-mono text-[12px] text-ink-3">every request needs all {n}</div>
                <div className="mt-1 font-mono text-[15px] text-ink">
                  0.999<sup>{n}</sup> = {avail.toFixed(4)}
                </div>
              </div>
              <Stat value={fmtNines(avail)} label="available, at best" tone={n === 1 ? 'ok' : n < 4 ? 'warn' : 'bad'} size="lg" />
              <div>
                <div className="mb-1.5 flex items-baseline justify-between text-[12.5px]">
                  <span className="text-ink-3">downtime per 30 days</span>
                  <span className="tabular font-mono font-semibold text-ink">{fmtDuration(downtimeFor(n))}</span>
                </div>
                <div className="flex h-3 w-full gap-[2px] overflow-hidden rounded-full bg-surface-3">
                  {Array.from({ length: n }, (_, i) => (
                    <motion.span
                      key={i}
                      className={`h-full ${i === step ? 'bg-bad' : 'bg-bad/45'}`}
                      initial={{ width: 0 }}
                      animate={{ width: `${(downtimeFor(n) / downtimeFor(5) / n) * 100}%` }}
                      transition={{ type: 'spring', stiffness: 170, damping: 24 }}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>
        );
      }}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 2: series vs parallel                                        */
/* ------------------------------------------------------------------ */

const AVAIL_STOPS = [0.9, 0.95, 0.99, 0.995, 0.999, 0.9995, 0.9999];

function Panel({
  title,
  sub,
  children,
  value,
  downtime,
  better,
}: {
  title: string;
  sub: string;
  children: React.ReactNode;
  value: string;
  downtime: string;
  better: boolean;
}) {
  return (
    <div className="flex flex-col rounded-2xl border border-line-2 bg-surface p-4 shadow-sm sm:p-5">
      <div className="text-[14px] font-semibold text-ink">{title}</div>
      <div className="mt-0.5 text-[12.5px] text-ink-3">{sub}</div>
      <div className="flex min-h-[230px] flex-1 items-center justify-center py-5">{children}</div>
      <div className="border-t border-line pt-4">
        <Stat value={value} label={`${downtime} down per 30 days`} tone={better ? 'ok' : 'bad'} />
      </div>
    </div>
  );
}

function SeriesVsParallel() {
  const [n, setN] = useState(3);
  const [index, setIndex] = useState(2);
  const a = AVAIL_STOPS[index];
  const chain = a ** n;
  const redundant = 1 - (1 - a) ** n;
  const parts = Array.from({ length: n }, (_, i) => i);

  return (
    <Figure
      title="One after another, or side by side?"
      onReset={() => {
        setN(3);
        setIndex(2);
      }}
      kind="play"
      controls={
        <Controls>
          <Slider label="How many parts" value={n} min={1} max={6} onChange={setN} />
          <Slider
            label="Each part is available"
            value={index}
            min={0}
            max={AVAIL_STOPS.length - 1}
            onChange={setIndex}
            format={(i) => fmtNines(AVAIL_STOPS[i])}
          />
        </Controls>
      }
    >
      <div className="mx-auto grid max-w-[760px] gap-5 sm:grid-cols-2">
        <Panel
          title="In series"
          sub="Every part must work, like services called one after another."
          value={fmtNines(chain)}
          downtime={fmtDuration(WINDOW_MIN * (1 - chain))}
          better={n === 1}
        >
          <Col gap={0} align="stretch" className="w-full max-w-[200px]">
            {parts.map((i) => (
              <React.Fragment key={i}>
                {i > 0 && <Arrow dir="down" length={12} className="mx-auto" />}
                <Brick icon={Server} label={`part ${i + 1}`} meta={fmtNines(a)} size="sm" delay={i * 0.04} />
              </React.Fragment>
            ))}
          </Col>
        </Panel>

        <Panel
          title="In parallel"
          sub="Any one part is enough, like replicas behind a load balancer."
          value={fmtNines(redundant)}
          downtime={fmtDuration(WINDOW_MIN * (1 - redundant))}
          better
        >
          <Col gap={2}>
            <Node icon={Network} label="Load balancer" size="sm" />
            <Arrow dir="down" length={16} />
            <div className="grid grid-cols-2 gap-1.5 lg:grid-cols-3">
              {parts.map((i) => (
                <Brick key={i} icon={Server} label={`${i + 1}`} meta={fmtNines(a)} size="sm" delay={i * 0.04} />
              ))}
            </div>
          </Col>
        </Panel>
      </div>
      <SceneLabel className="!text-[14px]">
        {n === 1 ? (
          <>With one part, both layouts are the same: {fmtNines(a)}. Add more and watch them split.</>
        ) : (
          <>
            {n} parts at {fmtNines(a)} each: <b>{fmtNines(chain)}</b> in a chain, <b>{fmtNines(redundant)}</b> side by side,
            if they fail independently.
          </>
        )}
      </SceneLabel>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 3: a retry storm                                             */
/* ------------------------------------------------------------------ */

// Load on the payments service, every 15 seconds for 10 minutes (requests per second).
const NORMAL = Array.from({ length: 41 }, () => 1000);
const NAIVE = [
  ...Array(9).fill(1000),
  1700, 2500, 3200, 3600, 3800, 3900, 3950, 3980,
  3990, 3960, 4000, 3970, 3990, 3950, 3980, 4000, 3960, 3990, 3970, 4000,
  3980, 3950, 3990, 3970, 4000, 3960, 3980, 3990, 3970, 4000, 3960, 3990,
] as number[];
const CAREFUL = [...Array(9).fill(1000), 1060, 1090, 1100, 1100, 1050, 1010, ...Array(26).fill(1000)] as number[];

const stormSteps = [
  <>
    The payments service normally gets <b>1,000 requests a second</b> and can handle about 1,500.
  </>,
  <>
    At minute 2 it slows down for a minute. Requests time out, and every client <b>retries immediately</b>, up to 3 times each.
  </>,
  <>
    Retries pile on top of new requests and the load climbs toward 4×. Payments recovers at minute 3, but the extra load keeps
    it drowning: a <b>retry storm</b>.
  </>,
  <>
    Same hiccup, with <b>exponential backoff, jitter</b> and a retry budget: clients wait longer each time, at random, and add
    at most 10% extra load. It recovers in seconds.
  </>,
];

function RetryStorm() {
  return (
    <Figure title="How retries turn a hiccup into an outage" steps={stormSteps}>
      {(step) => {
        const series: Series[] =
          step === 0
            ? [{ key: 'normal', points: NORMAL, tone: 'neutral', label: 'load on payments' }]
            : [{ key: 'naive', points: NAIVE, tone: step === 3 ? 'muted' : 'bad', label: 'immediate retries' }];
        if (step === 3) series.push({ key: 'careful', points: CAREFUL, tone: 'ok', label: 'backoff + jitter + retry budget' });
        return (
          <div className="mx-auto max-w-[760px]">
            <LineChart
              height={230}
              yMax={4500}
              yTicks={[0, 1000, 2000, 3000, 4000]}
              yFormat={(v) => (v === 0 ? '0' : `${v / 1000}k`)}
              xLabels={['0', '2', '4', '6', '8', '10 min']}
              threshold={{ value: 1500, label: 'capacity', tone: 'warn' }}
              band={step >= 1 ? { from: 0.2, to: 0.3, tone: 'bad', label: 'slow' } : undefined}
              series={series}
            />
            <SceneLabel>Requests per second arriving at the payments service.</SceneLabel>
          </div>
        );
      }}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* The lesson                                                          */
/* ------------------------------------------------------------------ */

const RETRY_CODE = `// Call a dependency with a timeout, a few retries, exponential backoff and full jitter.
async function getPrice(url: string): Promise<Response> {
  const attempts = 3;
  for (let i = 0; i < attempts; i++) {
    try {
      // Never wait forever: give up after 300 ms.
      const res = await fetch(url, { signal: AbortSignal.timeout(300) });
      // Success, or a 4xx that a retry won't fix.
      if (res.status < 500) return res;
    } catch {
      // Timed out or couldn't connect: retry below.
    }
    if (i < attempts - 1) {
      const ceiling = Math.min(2000, 100 * 2 ** i); // 100 ms, 200 ms, 400 ms… capped at 2 s
      await new Promise((r) => setTimeout(r, Math.random() * ceiling)); // full jitter
    }
  }
  throw new Error('price service unavailable'); // the caller shows a cached price instead
}`;

export default function Dependencies() {
  return (
    <>
      <Lead>
        Your code can be flawless and your service can still fail, because every request also leans on a database, an auth
        service and a payment provider. Each has its own bad minutes, and you inherit all of them.
      </Lead>

      <h2>In a chain, availability multiplies</h2>
      <p>
        If a request needs A <i>and</i> B, it works only when both work. When their failures are independent, the chance of
        that is A × B. Two 99.9% services in a row give 99.9% × 99.9% = 99.8%: twice the downtime of either one alone.
      </p>

      <OneAtATime />

      <p>
        Five 99.9% parts land at about 99.5%, or 3.6 hours of downtime a month. That sets a hard ceiling: your SLO can’t be better
        than the product of your{' '}
        <Term def="A dependency that, when it fails, makes your request fail too. Its opposite is a soft dependency, which you can work without.">
          hard dependencies
        </Term>
        , unless you design around them. Before promising 99.95%, multiply what you depend on.
      </p>
      <p>
        Google’s rule of thumb, from a paper called <i>The Calculus of Service Availability</i>, is the <b>extra nine</b>: every
        hard dependency should be about ten times more reliable than the service built on it. If checkout promises 99.9%, its
        database and auth service should manage 99.99%. Then even five of them together use only half of checkout’s budget,
        leaving the rest for checkout’s own mistakes. When a dependency can’t offer that, you need the tools in the rest of this
        lesson.
      </p>

      <Analogy title="Christmas lights">
        Old strings of Christmas lights were wired in series: one dead bulb and the whole string went dark. A string wired in
        parallel keeps shining, and a dead bulb just leaves one gap. Your request path works the same way.
      </Analogy>

      <h2>Side by side, failures have to line up</h2>
      <p>
        Redundancy flips the math. Run two copies where either one can serve the request, and you fail only when both are down
        at the same moment. Two 99% copies give 1 − (1 − 0.99)² = 99.99%: each is down 1% of the time, so both are down
        together only 1% of 1% of the time. In general, <i>n</i> copies give <b>1 − (1 − a)ⁿ</b>, and every copy adds nines.
      </p>

      <SeriesVsParallel />

      <p>
        Mind the small print: <i>if they fail independently</i>. Three replicas in the same zone, built from the same image and
        reading the same config, tend to fail together. Real redundancy needs separate zones or regions, staggered deploys and
        no single shared dependency underneath.
      </p>
      <p>
        Shared dependencies hide in surprising places. In February 2017 a mistyped command took Amazon S3 offline in one region
        for about four hours, and with it a large slice of the web: thousands of services that looked independent all kept
        their files there.
      </p>

      <Warning title="Redundancy times zero independence is zero">
        Three healthy replicas behind a load balancer won’t help if all three load the same broken config at the same moment,
        or all call the same overloaded database. Look for what your copies share: that’s where the next outage hides.
      </Warning>

      <h2>Stop their bad day from becoming yours</h2>
      <p>
        You can’t make other services perfect, but you can limit how much of their downtime leaks into yours. Four habits do
        most of the work:
      </p>
      <ul>
        <li>
          <b>Timeouts.</b> Never wait forever. A call without a timeout turns a slow dependency into a stuck thread, then a stuck
          server. Set it a little above the dependency’s normal p99 latency, and short enough to leave time for a retry or a
          fallback.
        </li>
        <li>
          <b>Retries with backoff and jitter.</b> Retry a failed call a couple of times, waiting longer each time (
          <i>exponential backoff</i>) plus a random amount (<i>jitter</i>), so thousands of clients don’t retry in lockstep.
        </li>
        <li>
          <b>Circuit breakers.</b> After repeated failures the breaker <i>opens</i>: calls fail fast instead of waiting, which
          gives the dependency room to recover. After a pause it lets a few trial requests through, and <i>closes</i> again once
          they succeed.
        </li>
        <li>
          <b>Graceful degradation.</b> When a soft dependency is down, do less instead of failing: show the product page without
          recommendations, accept the order now and send the email later.
        </li>
      </ul>
      <p>Retries need the most care, because done naively they make an outage worse, not better.</p>

      <RetryStorm />

      <p>
        A retry storm is a{' '}
        <Term def="A failure that keeps itself going after its trigger is gone: the system stays down even though the original problem was fixed.">
          self-sustaining failure
        </Term>
        : the original hiccup is over, but the retries it caused keep the service overloaded. Here is a call that behaves well:
        it has a timeout, retries only twice, and spreads its retries out at random.
      </p>

      <CodeBlock lang="ts" title="price-client.ts" code={RETRY_CODE} highlight={[7, 14, 15]} />

      <p>
        It never retries a 4xx, which would only fail the same way again. And it’s a read, so repeating it is harmless. Retry
        a write only if it carries an{' '}
        <Term def="A unique ID sent with a request, so the server can recognise a repeat and do the work only once.">
          idempotency key
        </Term>
        , or a retried payment might charge the customer twice.
      </p>

      <Deeper title="Retries multiply across layers">
        <p>
          If the web tier tries 3 times, the API it calls tries 3 times, and the database client tries 3 times, one user request
          can become 3 × 3 × 3 = <b>27</b> database queries during an outage, exactly when the database can least afford it.
        </p>
        <p>
          Retry at one layer only, usually the one closest to the user, and cap retries with a <b>retry budget</b>: for example,
          retries may add at most 10% to normal traffic. When the budget is used up, fail fast instead.
        </p>
      </Deeper>

      <InProduction title="Critical and soft dependencies">
        Large services sort every dependency into <b>critical</b> (no checkout without payments) and <b>soft</b>{' '}
        (recommendations, reviews, analytics). Soft ones get short timeouts and a fallback, so their outages never reach the
        SLO. Regularly cutting off a soft dependency on purpose, in a test, is the only way to be sure the fallback works.
      </InProduction>

      <Quiz
        question="Your API calls three services, one after another, on every request. Each is 99.9% available. What’s the best availability your API can reach?"
        options={['99.9%', 'About 99.7%', 'About 99.97%', 'About 97%']}
        answer={1}
        explain="Availability multiplies along a chain: 0.999 × 0.999 × 0.999 ≈ 0.997. Without fallbacks or redundancy, your API can’t beat 99.7%, and that’s before counting its own failures."
      />

      <Takeaways
        items={[
          <>
            In a chain, availability <b>multiplies</b>: five 99.9% dependencies give about 99.5%.
          </>,
          <>
            In parallel, you fail only when every copy fails: <b>1 − (1 − a)ⁿ</b>, as long as failures are independent.
          </>,
          <>
            <b>Timeouts, backoff with jitter, circuit breakers and fallbacks</b> stop a dependency’s bad day from becoming yours.
          </>,
        ]}
      />
    </>
  );
}
