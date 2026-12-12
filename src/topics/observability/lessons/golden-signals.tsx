import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Server } from 'lucide-react';
import {
  CodeBlock,
  Controls,
  Deeper,
  Figure,
  InProduction,
  Insight,
  Lead,
  LineChart,
  Meter,
  Node,
  Quiz,
  SceneLabel,
  Slider,
  Sparkline,
  Stat,
  Table,
  Takeaways,
  Term,
  Token,
  TONES,
  Warning,
  type Tone,
} from '../../../learn';
import { commas, ms } from '../figures/parts';

/* ------------------------------------------------------------------ */
/* Figure 1: one service, four signals                                 */
/* ------------------------------------------------------------------ */

// Thirty minutes of the checkout service, one point a minute, starting at 14:00.
// A marketing email lands at 14:12 and traffic triples.
const TRAFFIC = [
  812, 795, 806, 821, 788, 803, 815, 798, 809, 792, 818, 805, 1150, 1580, 1960, 2240, 2380, 2420, 2410, 2395, 2430,
  2405, 2390, 2415, 2400, 2385, 2420, 2410, 2395, 2405,
];
const CPU = [
  38, 37, 38, 39, 37, 38, 39, 37, 38, 37, 39, 38, 55, 68, 80, 89, 94, 96, 97, 97, 98, 97, 98, 97, 98, 97, 98, 97, 98,
  97,
];
const P99 = [
  182, 178, 185, 180, 176, 183, 181, 179, 184, 177, 182, 180, 190, 210, 260, 380, 650, 1100, 1600, 1900, 1960, 2000,
  2000, 2000, 2000, 2000, 2000, 2000, 2000, 2000,
];
const ERRORS = [
  0.1, 0.12, 0.09, 0.1, 0.11, 0.1, 0.08, 0.1, 0.12, 0.1, 0.09, 0.11, 0.1, 0.1, 0.11, 0.1, 0.12, 0.15, 0.2, 0.3, 0.4,
  1.8, 4.5, 7.2, 8.4, 8.9, 9.3, 9.1, 8.8, 9.2,
];
const N = TRAFFIC.length;

const CURSOR = [11, 15, 18, 21, 29, 29];

const fourSteps = [
  <>
    Meet the four <b>golden signals</b> of the checkout service: traffic, saturation, latency and errors. On a normal
    afternoon they are flat and boring.
  </>,
  <>
    <b>Traffic</b> is how much demand there is: here, requests per second. A marketing email goes out and traffic
    triples in about five minutes.
  </>,
  <>
    <b>Saturation</b> is how full the service is. CPU passes 95%: there is no spare capacity left, so requests start to
    queue.
  </>,
  <>
    <b>Latency</b> is how long requests take. Waiting in the queue pushes p99 from 180 ms all the way to the 2-second
    timeout.
  </>,
  <>
    <b>Errors</b> are requests that fail. After 2 s, requests time out, so slow requests turn into failed ones: about
    9% of checkouts now fail.
  </>,
  <>
    Read in order, the four signals tell the whole story: more demand, a full service, slow requests, then failures.
  </>,
];

interface SignalTile {
  key: string;
  name: string;
  what: string;
  points: number[];
  max: number;
  format: (v: number) => string;
  /** Status for a value: traffic is neither good nor bad. */
  status: (v: number) => Tone;
}

const TILES: SignalTile[] = [
  {
    key: 'traffic',
    name: 'Traffic',
    what: 'requests per second',
    points: TRAFFIC,
    max: 2800,
    format: (v) => `${commas(v)}/s`,
    status: () => 'info',
  },
  {
    key: 'saturation',
    name: 'Saturation',
    what: 'CPU busy',
    points: CPU,
    max: 100,
    format: (v) => `${v}%`,
    status: (v) => (v >= 95 ? 'bad' : v >= 80 ? 'warn' : 'ok'),
  },
  {
    key: 'latency',
    name: 'Latency',
    what: 'p99 response time',
    points: P99,
    max: 2200,
    format: (v) => ms(v),
    status: (v) => (v >= 1000 ? 'bad' : v >= 400 ? 'warn' : 'ok'),
  },
  {
    key: 'errors',
    name: 'Errors',
    what: 'requests that fail',
    points: ERRORS,
    max: 10,
    format: (v) => `${v}%`,
    status: (v) => (v >= 5 ? 'bad' : v >= 1 ? 'warn' : 'ok'),
  },
];

const FOCUS = [null, 'traffic', 'saturation', 'latency', 'errors', null];

function Tile({ tile, t, active }: { tile: SignalTile; t: number; active: boolean }) {
  const v = tile.points[t];
  const tone = tile.status(v);
  const reveal = (t / (N - 1)) * 100;
  return (
    <div
      className={[
        'min-w-0 rounded-2xl border bg-surface p-3.5 transition-[border-color,box-shadow] duration-300',
        active ? `${TONES.accent.border} ${TONES.accent.ring}` : 'border-line-2 shadow-sm',
      ].join(' ')}
    >
      <div className="flex items-baseline justify-between gap-3">
        <span className={`text-[14px] font-semibold ${active ? 'text-accent-ink' : 'text-ink'}`}>{tile.name}</span>
        <span className="truncate text-[11.5px] text-ink-3">{tile.what}</span>
      </div>
      <div
        className={`tabular mt-1.5 text-[26px] font-semibold leading-none tracking-[-0.02em] ${tone === 'info' || tone === 'ok' ? 'text-ink' : TONES[tone].text}`}
      >
        {tile.format(v)}
      </div>
      <div className="mt-3 overflow-hidden">
        <motion.div
          initial={false}
          animate={{ clipPath: `inset(0 ${100 - reveal}% 0 0)` }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
          className="w-fit"
        >
          <Sparkline points={tile.points} tone={tone} width={220} height={44} min={0} max={tile.max} />
        </motion.div>
      </div>
    </div>
  );
}

function FourSignalsFigure() {
  return (
    <Figure title="One service, four signals" steps={fourSteps}>
      {(step) => {
        const t = CURSOR[step];
        return (
          <div className="mx-auto max-w-[720px]">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <Node icon={Server} label="checkout service" sub="3 instances" size="sm" />
              <span className="font-mono text-[12px] text-ink-3">
                14:{String(t).padStart(2, '0')}
                {step >= 1 && <span className="text-ink-4"> · email sent at 14:12</span>}
              </span>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {TILES.map((tile) => (
                <Tile key={tile.key} tile={tile} t={t} active={FOCUS[step] === tile.key} />
              ))}
            </div>
          </div>
        );
      }}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 2: turn up the traffic                                       */
/* ------------------------------------------------------------------ */

// A simple queue: one worker, 20 ms of work per request on average, requests arriving at
// random. Average time in the system is W = S / (1 − utilisation).
const WORK_MS = 20;
const CAPACITY = 1000 / WORK_MS; // 50 requests per second
const CURVE = Array.from({ length: 51 }, (_, i) => {
  const u = i / 50;
  return u >= 1 ? 1000 : Math.min(1000, WORK_MS / (1 - u));
});

function QueueFigure() {
  const [rps, setRps] = useState(25);
  const u = rps / CAPACITY;
  const W = WORK_MS / (1 - u);
  const inSystem = u / (1 - u);
  const overOneSecond = Math.exp(-1000 / W);
  const dots = Math.min(24, Math.round(inSystem));
  const extra = Math.round(inSystem) - dots;
  const latencyTone: Tone = W >= 400 ? 'bad' : W >= 100 ? 'warn' : 'neutral';
  const pctText = (x: number) =>
    x < 0.001 ? '< 0.1%' : x < 0.1 ? `${(x * 100).toFixed(1)}%` : `${Math.round(x * 100)}%`;
  const busy = Math.round(u * 100);
  const times = +(W / WORK_MS).toFixed(1);

  let hint: React.ReactNode;
  if (u < 0.4)
    hint = (
      <>
        At {busy}% busy, most requests find the server free. The average response time is {ms(W)}, close to the{' '}
        {WORK_MS} ms of real work.
      </>
    );
  else if (u < 0.76)
    hint = (
      <>
        At {busy}% busy, {busy}% of requests arrive while the server is busy and wait their turn. On average a request
        takes {ms(W)}, {times}× the real work.
      </>
    );
  else if (u < 0.9)
    hint = (
      <>
        At {busy}% busy, the curve is bending fast: {ms(W)} on average, {times}× the work itself. Each extra request per
        second now costs more waiting than the last.
      </>
    );
  else
    hint = (
      <>
        At {busy}% busy, waiting dominates: {ms(W)} on average, {Math.round(times)}× the work itself, and{' '}
        {pctText(overOneSecond)} of requests take over a second. A little more traffic makes it much worse.
      </>
    );

  return (
    <Figure
      title="Turn up the traffic"
      kind="play"
      onReset={() => setRps(25)}
      controls={
        <Controls>
          <Slider
            label="Traffic"
            value={rps}
            min={5}
            max={49}
            onChange={setRps}
            format={(v) => `${v} requests/s`}
            hint={`The server can finish at most ${CAPACITY} requests a second (${WORK_MS} ms each).`}
          />
        </Controls>
      }
    >
      <div className="mx-auto grid max-w-[780px] gap-7">
        <div className="grid items-center gap-6 sm:grid-cols-[minmax(0,1fr)_auto]">
          <div className="min-w-0">
            <div className="mb-2 flex items-baseline justify-between text-[12px] text-ink-3">
              <span>Requests in the system</span>
              <span className="tabular font-mono text-ink">{+inSystem.toFixed(1)} on average</span>
            </div>
            <div className="flex min-h-[34px] flex-wrap items-center gap-1.5 rounded-xl border border-line-2 bg-surface-2 px-2.5 py-2">
              {Array.from({ length: dots }).map((_, i) => (
                <Token key={i} dot tone={u >= 0.9 ? 'bad' : u >= 0.7 ? 'warn' : 'info'} />
              ))}
              {extra > 0 && <span className="font-mono text-[11px] text-ink-3">+{extra} more</span>}
              {dots === 0 && <span className="font-mono text-[11px] text-ink-4">usually empty</span>}
            </div>
            <div className="mt-4">
              <Meter
                label="Utilisation (saturation)"
                value={u * 100}
                thresholds={{ warn: 70, bad: 90 }}
                format={(v) => `${Math.round(v)}%`}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-5 sm:grid-cols-1">
            <Stat value={ms(W)} label="average response time" tone={latencyTone} size="md" />
            <Stat value={pctText(overOneSecond)} label="take longer than 1 s" tone={overOneSecond >= 0.01 ? 'bad' : 'neutral'} size="md" />
          </div>
        </div>

        <div>
          <div className="mb-8 text-[12px] font-medium text-ink-3">Average response time (ms) vs utilisation</div>
          <LineChart
            series={[{ key: 'w', points: CURVE, tone: 'accent', area: true }]}
            yMax={1000}
            yTicks={[0, 250, 500, 750, 1000]}
            yFormat={(v) => String(v)}
            height={170}
            legend={false}
            xLabels={['0%', '25%', '50%', '75%', '100% busy']}
            band={{ from: 0.8, to: 1, tone: 'warn', label: 'steep' }}
            markers={[{ at: u, label: ms(W), tone: 'accent' }]}
          />
        </div>

        <SceneLabel className="!mt-0 min-h-[3em] !text-[13.5px]">{hint}</SceneLabel>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Code                                                                */
/* ------------------------------------------------------------------ */

const RED_PROMQL = `# Rate: requests per second
sum(rate(http_requests_total{service="checkout"}[5m]))

# Errors: share of requests that failed with a 5xx
sum(rate(http_requests_total{service="checkout", code=~"5.."}[5m]))
  / sum(rate(http_requests_total{service="checkout"}[5m]))

# Duration: p99 latency
histogram_quantile(0.99,
  sum by (le) (rate(http_request_duration_seconds_bucket{service="checkout"}[5m])))`;

/* ------------------------------------------------------------------ */
/* The lesson                                                          */
/* ------------------------------------------------------------------ */

export default function GoldenSignals() {
  return (
    <>
      <Lead>
        You could measure a thousand things about a service. Start with four: how much demand there is, how full the
        service is, how long requests take and how many fail. Together they catch most problems your users can feel.
      </Lead>

      <h2>Four signals, one service</h2>
      <p>
        Google’s <i>Site Reliability Engineering</i> book calls these the <b>four golden signals</b>: if you can only
        measure four things about a user-facing service, measure these. Watch them through a real-looking afternoon.
      </p>

      <FourSignalsFigure />

      <p>Each signal has a precise meaning, and each has a trap:</p>
      <ul>
        <li>
          <b>Latency</b>: how long requests take. Track it as percentiles, and track successful and failed requests
          separately (more on that below).
        </li>
        <li>
          <b>Traffic</b>: how much demand reaches the service, in a unit that fits it: requests per second for an API,
          messages per second for a queue consumer, transactions per second for a database.
        </li>
        <li>
          <b>Errors</b>: the share of requests that fail. That includes explicit failures (HTTP 500s), wrong answers
          (a 200 with the wrong content) and anything that breaks a promise, such as taking longer than 1 s.
        </li>
        <li>
          <b>Saturation</b>: how full the service is, measured on whatever runs out first: CPU, memory, threads, a
          connection pool, a queue.
        </li>
      </ul>

      <h2>RED for services, USE for resources</h2>
      <p>
        Two popular checklists turn the golden signals into a routine. Tom Wilkie’s <b>RED</b> method is for anything
        that serves requests: an API, a microservice, a queue consumer. Brendan Gregg’s <b>USE</b> method is for the
        resources underneath: CPUs, memory, disks, network links and pools.
      </p>

      <Table
        head={['Method', 'Letter', 'Asks', 'Example']}
        rows={[
          ['RED', 'Rate', 'How many requests per second?', '820 req/s to checkout'],
          ['RED', 'Errors', 'How many of them fail?', '0.4% return a 5xx'],
          ['RED', 'Duration', 'How long do they take?', 'p99 = 240 ms'],
          ['USE', 'Utilisation', 'How busy is the resource?', 'CPU 72% busy'],
          ['USE', 'Saturation', 'How much work is waiting for it?', '14 requests waiting for a DB connection'],
          ['USE', 'Errors', 'Is the resource itself failing?', 'Disk I/O errors, failed allocations'],
        ]}
      />

      <p>
        RED is the golden signals minus saturation, which USE then covers in detail for each resource. For every service,
        put the three RED numbers at the top of its dashboard. In Prometheus, with the usual metric names, they look like
        this:
      </p>

      <CodeBlock code={RED_PROMQL} lang="promql" title="RED for the checkout service" />

      <Warning title="A fast error looks great on a latency chart">
        A request that fails in 3 ms (say, a 500 because the database is down) drags your latency percentiles{' '}
        <i>down</i>. During an outage the latency graph can look better than ever. Graph latency for successful requests
        on its own, and watch errors right next to it.
      </Warning>

      <h2>Why saturation can’t wait: the hockey stick</h2>
      <p>
        Saturation deserves extra attention because latency doesn’t grow evenly as a service gets busier. When requests
        arrive at random, a server that is busy half the time already makes the average request wait as long as the
        work itself. Near 100% busy, the waiting explodes. Push the traffic up and watch the{' '}
        <Term def="The time a request spends waiting in line before any work starts on it.">queue</Term>.
      </p>

      <QueueFigure />

      <p>
        The curve follows a simple rule from queueing theory: average response time grows like{' '}
        <b>1 ÷ (1 − utilisation)</b>. At 50% busy, a request takes twice as long as the work it needs. At 90%, ten times.
        At 98%, fifty times. Going from 80% to 90% busy doubles the response time; going from 90% to 95% doubles it
        again.
      </p>

      <Insight title="Saturation is the early warning">
        Users feel latency and errors only once the queue has built up. Saturation rises first, while there is still
        time to add capacity or shed load. That is why it is a golden signal even though no user ever sees it directly.
      </Insight>

      <InProduction title="How teams use the four signals">
        A common layout is one dashboard per service: RED at the top, then USE for the resources that service leans on
        hardest, such as its CPU, its database pool and its queue. Teams page on latency and errors, because users feel
        those, and use saturation for capacity planning and early warnings. Latency-sensitive services usually keep
        normal utilisation well below the steep part of the curve, often around 60–70%, so a spike in traffic has room
        to land.
      </InProduction>

      <Deeper title="Where does 1 ÷ (1 − utilisation) come from?">
        <p>
          It is the classic result for the simplest queue, which queueing theory calls M/M/1: one server, requests
          arriving at random, and work per request that varies at random. With an average of <i>S</i> seconds of work
          and utilisation <i>ρ</i>, a request spends on average <i>S</i> ÷ (1 − <i>ρ</i>) in the system, waiting plus
          working.
        </p>
        <p>
          The same model says how many requests are in the system on average: <i>ρ</i> ÷ (1 − <i>ρ</i>). That is the
          queue in the playground. Little’s law ties the two together: requests in the system = arrival rate × time
          each one spends there.
        </p>
        <p>
          Real services have many workers and less random work, which keeps the curve flatter for longer and then makes
          the turn even sharper. The exact numbers change; the hockey stick doesn’t.
        </p>
      </Deeper>

      <Quiz
        question="Traffic is climbing fast, and users haven’t noticed anything yet. Which golden signal is most likely to warn you first?"
        options={['Latency', 'Errors', 'Saturation', 'None of them: traffic itself is the only warning']}
        answer={2}
        explain="Saturation measures how full the service is, and it rises as soon as demand does. Latency and errors stay flat until the queue builds up near full utilisation, and by then users are already feeling it."
      />

      <Takeaways
        items={[
          <>
            Start with the four golden signals: <b>latency, traffic, errors and saturation</b>.
          </>,
          <>
            Use <b>RED</b> (rate, errors, duration) for every service and <b>USE</b> (utilisation, saturation, errors)
            for every resource it depends on.
          </>,
          <>
            Response time grows like <b>1 ÷ (1 − utilisation)</b>: keep headroom, and treat rising saturation as the
            warning before users feel anything.
          </>,
        ]}
      />
    </>
  );
}
