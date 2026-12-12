import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Cells,
  CodeBlock,
  Controls,
  Deeper,
  Figure,
  Insight,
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
  type Tone,
} from '../../../learn';
import { ms } from '../figures/parts';

/* ------------------------------------------------------------------ */
/* The latency model                                                   */
/* ------------------------------------------------------------------ */

// 100 requests. Fast ones follow a typical right-skewed shape around 118 ms; slow ones
// (a cache miss, a retry, a GC pause) sit around 1.3 s. Values are spread evenly over each
// shape's quantiles, so the numbers are stable and every figure agrees.
const fastQ = (p: number) => 118 * Math.pow(p / (1 - p), 1 / 5);
const slowQ = (p: number) => 1300 * Math.pow(p / (1 - p), 1 / 8);

function latencies(nSlow: number, n = 100): number[] {
  const nf = n - nSlow;
  const fast = Array.from({ length: nf }, (_, i) => fastQ((i + 0.5) / nf));
  const slow = Array.from({ length: nSlow }, (_, i) => slowQ((i + 0.5) / nSlow));
  return [...fast, ...slow]; // ascending
}

/** Nearest-rank percentile of an ascending list: p99 of 100 values is the 99th. */
const percentile = (sorted: number[], p: number) => sorted[Math.ceil(p * sorted.length) - 1];
const mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length;

function stats(nSlow: number) {
  const v = latencies(nSlow);
  return { v, mean: mean(v), p50: percentile(v, 0.5), p95: percentile(v, 0.95), p99: percentile(v, 0.99) };
}

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A fixed shuffle of 0..n-1: the order in which the requests "arrived". */
function arrivalOrder(n: number): number[] {
  const rand = mulberry32(42);
  const a = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const SORTED = Array.from({ length: 100 }, (_, i) => i);
const ARRIVAL = arrivalOrder(100);
const SLOW_MS = 600;

/* ------------------------------------------------------------------ */
/* The line-up chart: 100 bars, one per request                        */
/* ------------------------------------------------------------------ */

interface Mark {
  /** 1-based rank in sorted order. */
  rank: number;
  label: string;
  active: boolean;
}

function LineUp({
  values,
  order,
  marks = [],
  avg,
  avgActive = false,
  yMax = 2000,
  height = 210,
  axis,
}: {
  /** Latency of each request, ascending (request i is the (i+1)th fastest). */
  values: number[];
  /** Display order, as request indexes. */
  order: number[];
  marks?: Mark[];
  avg?: number;
  avgActive?: boolean;
  yMax?: number;
  height?: number;
  axis: [string, string];
}) {
  const n = values.length;
  const ticks = [0, 500, 1000, 1500, 2000].filter((t) => t <= yMax);
  const hPct = (v: number) => Math.max(0.6, Math.min(100, (v / yMax) * 100));
  const markOf = new Map(marks.map((m) => [m.rank - 1, m]));

  // Place each label just above its bar. Labels near the right edge hang to the left of
  // their bar, so when two of them are close in height, lift the higher-ranked one.
  const placed = [...marks]
    .sort((a, b) => a.rank - b.rank)
    .map((m) => {
      const i = order.indexOf(m.rank - 1);
      const x = ((i + 0.5) / n) * 100;
      return { m, x, bottom: (hPct(values[m.rank - 1]) / 100) * height + 6 };
    });
  for (let k = 1; k < placed.length; k++) {
    const a = placed[k - 1];
    const b = placed[k];
    if (a.x > 70 && b.x > 70 && b.bottom < a.bottom + 20) b.bottom = a.bottom + 20;
  }

  return (
    <div className="w-full">
      <div className="relative w-full pl-10" style={{ height }}>
        {ticks.map((t) => (
          <div
            key={t}
            className="pointer-events-none absolute left-0 right-0 flex items-center"
            style={{ bottom: `${(t / yMax) * 100}%`, transform: 'translateY(50%)' }}
          >
            <span className="w-9 pr-2 text-right font-mono text-[10px] text-ink-4">{t === 0 ? '0' : `${t / 1000}s`}</span>
            <span className="h-px flex-1 bg-line" />
          </div>
        ))}

        <div className="absolute inset-y-0 left-10 right-0 flex items-end gap-px">
          {order.map((idx) => {
            const v = values[idx];
            const m = markOf.get(idx);
            const fill = m?.active ? 'bg-accent' : m ? 'bg-ink-2' : v >= SLOW_MS ? 'bg-warn' : 'bg-ink-4/50';
            return (
              <motion.div
                key={idx}
                layout="position"
                initial={false}
                animate={{ height: `${hPct(v)}%` }}
                transition={{ type: 'spring', stiffness: 170, damping: 24 }}
                className={`min-w-0 flex-1 rounded-t-[2px] transition-colors duration-300 ${fill}`}
              />
            );
          })}
        </div>

        {avg !== undefined && (
          <motion.div
            initial={false}
            animate={{ bottom: `${(avg / yMax) * 100}%` }}
            transition={{ type: 'spring', stiffness: 170, damping: 24 }}
            className="pointer-events-none absolute left-10 right-0"
          >
            <div
              className={`h-0 border-t-[1.5px] border-dashed ${avgActive ? 'border-accent' : 'border-ink-3'}`}
            />
            <span
              className={[
                'absolute bottom-1 left-1 whitespace-nowrap rounded-full px-1.5 py-0.5 font-mono text-[10px] font-semibold leading-none',
                avgActive ? 'bg-accent text-on-accent' : 'bg-surface-3 text-ink-2',
              ].join(' ')}
            >
              mean · {ms(avg)}
            </span>
          </motion.div>
        )}

        {placed.map(({ m, x, bottom }) => {
          const anchor = x > 70 ? '-translate-x-full' : x < 30 ? '' : '-translate-x-1/2';
          return (
            <motion.span
              key={m.label}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0, bottom }}
              transition={{ type: 'spring', stiffness: 170, damping: 24 }}
              className={[
                'pointer-events-none absolute whitespace-nowrap rounded-full px-1.5 py-0.5 font-mono text-[10px] font-semibold leading-none shadow-sm',
                anchor,
                m.active ? 'bg-accent text-on-accent' : 'border border-line-2 bg-surface text-ink-2',
              ].join(' ')}
              style={{ left: `calc(2.5rem + (100% - 2.5rem) * ${x / 100})` }}
            >
              {m.label} · {ms(values[m.rank - 1])}
            </motion.span>
          );
        })}
      </div>
      <div className="mt-1.5 flex justify-between pl-10 font-mono text-[10px] text-ink-4">
        <span>{axis[0]}</span>
        <span>{axis[1]}</span>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 1: line up 100 requests                                      */
/* ------------------------------------------------------------------ */

const FOUR = stats(4);

const lineUpSteps = [
  <>Here are 100 checkout requests from the last few seconds, in the order they arrived. Most are quick. A few are not.</>,
  <>
    Sort them from fastest to slowest. The shape is typical: a long run of fast requests, then a sharp rise at the end.
    That rise is the <b>tail</b>.
  </>,
  <>
    The <b>median</b>, or <b>p50</b>, is the 50th request: half were faster, half slower. Here it is{' '}
    {ms(FOUR.p50)}, a typical experience.
  </>,
  <>
    <b>p95</b> is the 95th request: only 5 in 100 were slower. It is {ms(FOUR.p95)}, still fine.
  </>,
  <>
    <b>p99</b> is the 99th: only 1 in 100 was slower. It is {ms(FOUR.p99)}, more than ten times the median. The tail
    starts here.
  </>,
  <>
    The <b>average</b> is {ms(FOUR.mean)}. {FOUR.v.filter((x) => x < FOUR.mean).length} of the 100 requests were faster
    than that, and the slow ones were far slower. It describes almost nobody.
  </>,
];

function LineUpFigure() {
  return (
    <Figure title="Line up 100 requests" steps={lineUpSteps}>
      {(step) => {
        const marks: Mark[] = [];
        if (step >= 2) marks.push({ rank: 50, label: 'p50', active: step === 2 });
        if (step >= 3) marks.push({ rank: 95, label: 'p95', active: step === 3 });
        if (step >= 4) marks.push({ rank: 99, label: 'p99', active: step === 4 });
        return (
          <div className="mx-auto max-w-[760px]">
            <LineUp
              values={FOUR.v}
              order={step === 0 ? ARRIVAL : SORTED}
              marks={marks}
              avg={step === 5 ? FOUR.mean : undefined}
              avgActive={step === 5}
              axis={step === 0 ? ['first to arrive', 'last'] : ['fastest', 'slowest']}
            />
          </div>
        );
      }}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 2: slow down a few requests                                  */
/* ------------------------------------------------------------------ */

const BASE = stats(0);

function change(now: number, base: number): { text: string; tone: Tone } {
  const r = now / base;
  const text = r >= 1.995 ? `${r.toFixed(1)}× baseline` : `${r >= 1 ? '+' : ''}${Math.round((r - 1) * 100)}%`;
  return { text, tone: r >= 2 ? 'bad' : r >= 1.3 ? 'warn' : 'neutral' };
}

function hintFor(n: number, s: ReturnType<typeof stats>): React.ReactNode {
  if (n === 0) return <>No slow requests. The mean and all three percentiles sit close together.</>;
  if (n === 1)
    return (
      <>
        One slow request out of 100. It is the 100th in line, so p99, the 99th, is still a fast request. The mean creeps
        up {Math.round((s.mean / BASE.mean - 1) * 100)}%.
      </>
    );
  if (n <= 5)
    return (
      <>
        {n} slow requests out of 100. The mean rose {Math.round((s.mean / BASE.mean - 1) * 100)}%, but p99 jumped to{' '}
        <b>{ms(s.p99)}</b>. Your unluckiest 1 in 100 now waits over a second.
      </>
    );
  return (
    <>
      {n} in 100 are slow, so even <b>p95</b> has reached the tail: 1 in 20 users now waits {ms(s.p95)} or more. The
      mean still says {ms(s.mean)}.
    </>
  );
}

function SlowDownFigure() {
  const [n, setN] = useState(0);
  const s = stats(n);
  const tiles = [
    { key: 'mean', label: 'mean', value: s.mean, base: BASE.mean },
    { key: 'p50', label: 'p50 (median)', value: s.p50, base: BASE.p50 },
    { key: 'p95', label: 'p95', value: s.p95, base: BASE.p95 },
    { key: 'p99', label: 'p99', value: s.p99, base: BASE.p99 },
  ];
  return (
    <Figure
      title="Slow down a few requests"
      kind="play"
      onReset={() => setN(0)}
      controls={
        <Controls>
          <Slider
            label="Slow requests (about 1.3 s each)"
            value={n}
            min={0}
            max={10}
            onChange={setN}
            format={(v) => `${v} of 100`}
          />
        </Controls>
      }
    >
      <div className="mx-auto grid max-w-[760px] gap-6">
        <div className="grid grid-cols-2 gap-x-4 gap-y-5 sm:grid-cols-4">
          {tiles.map((t) => {
            const c = change(t.value, t.base);
            return (
              <div key={t.key}>
                <Stat value={ms(t.value)} label={t.label} tone={c.tone} size="sm" />
                <div
                  className={`mt-1 font-mono text-[11px] ${c.tone === 'bad' ? 'text-bad' : c.tone === 'warn' ? 'text-warn' : 'text-ink-4'}`}
                >
                  {n === 0 ? 'baseline' : c.text}
                </div>
              </div>
            );
          })}
        </div>
        <LineUp
          values={s.v}
          order={SORTED}
          marks={[
            { rank: 50, label: 'p50', active: false },
            { rank: 95, label: 'p95', active: false },
            { rank: 99, label: 'p99', active: true },
          ]}
          avg={s.mean}
          axis={['fastest', 'slowest']}
        />
        <SceneLabel className="!mt-0 min-h-[3em] !text-[13.5px]">{hintFor(n, s)}</SceneLabel>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 3: fan-out                                                   */
/* ------------------------------------------------------------------ */

// Each of 100 page loads gets a fixed random number. A page load "hits a slow call" when
// its number is among the smallest k, where k follows the probability. So more calls only
// ever turn more squares red, never fewer.
const PAGE_RANK: number[] = (() => {
  const rand = mulberry32(7);
  const u = Array.from({ length: 100 }, () => rand());
  const byU = [...u.keys()].sort((a, b) => u[a] - u[b]);
  const rank = new Array<number>(100);
  byU.forEach((page, r) => (rank[page] = r));
  return rank;
})();

const CALL_POINTS = Array.from({ length: 41 }, (_, i) => i * 5);

function FanOutFigure() {
  const [calls, setCalls] = useState(100);
  const [rate, setRate] = useState<'p99' | 'p999'>('p99');
  const q = rate === 'p99' ? 0.99 : 0.999;
  const p = 1 - Math.pow(q, calls);
  const hits = Math.round(p * 100);
  const series = CALL_POINTS.map((c) => (1 - Math.pow(q, c)) * 100);

  return (
    <Figure
      title="How often does a page wait for a slow call?"
      kind="sim"
      onReset={() => {
        setCalls(100);
        setRate('p99');
      }}
      controls={
        <Controls>
          <Slider label="Backend calls per page load" value={calls} min={1} max={200} onChange={setCalls} />
          <Segmented
            label="Each call is slow"
            value={rate}
            onChange={setRate}
            options={[
              { value: 'p99', label: '1 in 100' },
              { value: 'p999', label: '1 in 1,000' },
            ]}
          />
        </Controls>
      }
    >
      <div className="mx-auto grid max-w-[780px] items-center gap-8 sm:grid-cols-[auto_minmax(0,1fr)]">
        <div className="mx-auto">
          <Cells
            cols={10}
            size={20}
            items={PAGE_RANK.map((r, i) => ({ key: String(i), tone: r < hits ? 'warn' : 'neutral' }))}
          />
          <div className="mt-2 text-center font-mono text-[10.5px] text-ink-3">100 page loads</div>
        </div>
        <div className="min-w-0">
          <Stat
            value={`${p < 0.1 ? (p * 100).toFixed(1) : Math.round(p * 100)}%`}
            label={<>of page loads wait for at least one slow call</>}
            tone={p >= 0.5 ? 'bad' : p >= 0.1 ? 'warn' : 'neutral'}
            size="lg"
          />
          <div className="mt-2 font-mono text-[12px] text-ink-3">
            1 − {q}
            <sup>{calls}</sup> = {(p * 100).toFixed(1)}%
          </div>
          <div className="mt-5">
            <LineChart
              series={[{ key: 'p', points: series, tone: 'accent', area: true }]}
              yMax={100}
              yTicks={[0, 50, 100]}
              yFormat={(v) => `${v}%`}
              height={110}
              legend={false}
              xLabels={['0 calls', '100', '200']}
              markers={[{ at: calls / 200, tone: 'accent' }]}
            />
          </div>
        </div>
      </div>
      <SceneLabel className="!text-[13.5px]">
        {rate === 'p99' ? (
          <>
            Each call is slow only 1 time in 100, yet with {calls} call{calls === 1 ? '' : 's'} per page,{' '}
            {(p * 100).toFixed(p < 0.1 ? 1 : 0)}% of page loads wait for at least one slow call.{' '}
            {p >= 0.5
              ? 'The backend’s rare case has become the page’s common case.'
              : 'Add more calls and watch it climb.'}
          </>
        ) : (
          <>
            Making each call’s slow case ten times rarer brings it down to {(p * 100).toFixed(1)}% of page loads. That
            is why systems with big fan-out watch p99.9 and beyond.
          </>
        )}
      </SceneLabel>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Code                                                                */
/* ------------------------------------------------------------------ */

const PROMQL = `# Right: add up every server's histogram buckets, then take the 99th percentile
histogram_quantile(0.99,
  sum by (le) (rate(http_request_duration_seconds_bucket[5m])))

# Wrong: works out each server's p99 separately, then averages them
avg(histogram_quantile(0.99, rate(http_request_duration_seconds_bucket[5m])))`;

/* ------------------------------------------------------------------ */
/* The lesson                                                          */
/* ------------------------------------------------------------------ */

export default function Percentiles() {
  return (
    <>
      <Lead>
        Your dashboard says the average request takes {ms(FOUR.mean)}. Sounds fine. But an average blends fast and slow
        requests into one number, and the slow ones are exactly the requests your users remember.
      </Lead>

      <h2>Line them up</h2>
      <p>
        Latency is not one number. Each request takes its own time, and together they form a{' '}
        <Term def="The full spread of values: how many requests took 50 ms, how many took 100 ms, how many took 2 s, and so on.">
          distribution
        </Term>
        . The simplest way to see one is to take a batch of requests and line them up from fastest to slowest.
      </p>

      <LineUpFigure />

      <p>
        That is all a{' '}
        <Term def="The value below which a given share of measurements fall. p95 is the latency that 95% of requests beat.">
          percentile
        </Term>{' '}
        is: a position in the line-up. Written as <b>p</b> plus a number, it reads “the latency that this share of
        requests beat”:
      </p>
      <ul>
        <li>
          <b>p50</b>, the median: the typical request. Half are faster.
        </li>
        <li>
          <b>p95</b>: 1 request in 20 is slower than this.
        </li>
        <li>
          <b>p99</b>: 1 request in 100 is slower than this. This is your <i>tail latency</i>.
        </li>
      </ul>

      <h2>Why the average hides the tail</h2>
      <p>
        Now make a few requests slow, the way a cache miss or a retry would. Watch which numbers react, and by how much.
      </p>

      <SlowDownFigure />

      <p>
        With two slow requests out of 100, the mean rose by about a fifth while p99 more than quadrupled. A dashboard
        showing only the average would barely twitch, while one user in every hundred went from a quick checkout to a
        noticeable wait.
      </p>
      <p>
        And “1 in 100” is not small. At 1,000 requests a minute, the slowest 1% is ten requests every minute, about
        14,000 a day. Your busiest users make the most requests, so they are the ones most likely to hit the tail.
      </p>

      <Insight title="Measure the experience, not the arithmetic">
        Use p50 to see what is typical, and p95 or p99 to see what your unluckiest users get. Averages still help with
        capacity and cost, where totals matter, but never use one to judge how fast something feels.
      </Insight>

      <h2>When 1% becomes most page loads</h2>
      <p>
        Modern pages rarely make one request. Loading a single page can fan out to dozens or hundreds of backend calls,
        and the page is only as fast as the slowest of them. If each call is slow 1% of the time, the chance that a page
        avoids <i>every</i> slow call shrinks with each call you add: it is 0.99 multiplied by itself once per call.
      </p>

      <FanOutFigure />

      <p>
        With 100 calls, 0.99<sup>100</sup> is about 0.37, so 63% of page loads wait for at least one slow call. Google
        engineers Jeff Dean and Luiz Barroso described exactly this in a 2013 paper, <i>The Tail at Scale</i>: with
        enough fan-out, one component’s rare slow case becomes the page’s typical one.
      </p>

      <h2>You can’t average percentiles</h2>
      <p>
        One more trap. Say two servers each report their own p99, and you average them to get the whole service’s p99.
        It sounds reasonable. It is wrong:
      </p>

      <Table
        head={['', 'Requests', 'Slow ones (2 s)', 'p99']}
        rows={[
          ['Server A', '1,000', '30', '2 s'],
          ['Server B', '1,000', '0', '100 ms'],
          ['Average of the two p99s', '', '', '1.05 s ✗'],
          ['Real p99 of all 2,000', '2,000', '30', '2 s ✓'],
        ]}
      />

      <p>
        The slowest 1% of 2,000 requests is the slowest 20, and all 20 of those took 2 s. The real p99 is 2 s. The
        average, 1.05 s, is a latency that not one request actually had. Percentiles depend on the whole line-up, so you
        can only combine the raw data, or{' '}
        <Term def="Counts of requests per latency range (bucket), such as 0–100 ms, 100–250 ms, 250–500 ms. Counts from many servers can simply be added together.">
          histogram buckets
        </Term>
        , and then compute the percentile once. In{' '}
        <Term def="A popular open-source metrics system. It collects metrics from your services and lets you query them with a language called PromQL.">
          Prometheus
        </Term>{' '}
        that looks like this:
      </p>

      <CodeBlock code={PROMQL} lang="promql" title="p99 latency across all servers" highlight={[2, 3]} />

      <Warning title="Summaries can’t be combined either">
        Some metric libraries offer a <i>summary</i> type that computes p99 inside each process. Those numbers are just
        as impossible to merge across servers. Prefer <b>histograms</b>: they ship bucket counts, which add up correctly,
        and the percentile is computed at query time.
      </Warning>

      <Deeper title="How do you get a percentile from millions of requests?">
        <p>
          Nobody sorts millions of requests. A histogram keeps a count per latency bucket instead, and the percentile is
          estimated from the counts: find the bucket that holds the 99th percentile, then assume requests are spread
          evenly inside it. That is what <code>histogram_quantile</code> does.
        </p>
        <p>
          The estimate is only as good as the buckets. If the boundaries jump from 1 s to 2.5 s, any p99 in that range is
          a guess. Put bucket boundaries close together around the latencies you care about, such as your target, or use
          an <i>exponential histogram</i> (OpenTelemetry has one, and so do Prometheus native histograms), which picks
          fine-grained buckets automatically.
        </p>
      </Deeper>

      <Quiz
        question="Your service handles 1,000 requests a minute and its p99 latency is 2 s. What does that tell you?"
        options={[
          '99% of requests take about 2 s',
          'About 10 requests a minute take 2 s or longer',
          'The average request takes 2 s',
          'Exactly one request a minute takes 2 s',
        ]}
        answer={1}
        explain="p99 = 2 s means 99% of requests finished within 2 s, so the slowest 1%, about 10 of every 1,000, took 2 s or longer. It says nothing about the average."
      />

      <Takeaways
        items={[
          <>
            An <b>average</b> blends fast and slow into one number that describes almost nobody, and it hides the tail.
          </>,
          <>
            <b>p50</b> is the typical request; <b>p95</b> and <b>p99</b> show what your unluckiest users get, and
            fan-out turns a backend’s p99 into most page loads.
          </>,
          <>
            Percentiles <b>can’t be averaged</b>: merge raw data or histogram buckets first, then compute the
            percentile.
          </>,
        ]}
      />
    </>
  );
}
