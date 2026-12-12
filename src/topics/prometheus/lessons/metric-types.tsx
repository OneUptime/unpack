import React, { useEffect, useRef, useState } from 'react';
import { useInView } from 'framer-motion';
import { RotateCcw } from 'lucide-react';
import {
  BarChart,
  Button,
  Chip,
  CodeCard,
  CodeTabs,
  Controls,
  Deeper,
  Figure,
  Insight,
  Lead,
  Quiz,
  Segmented,
  Sparkline,
  Stat,
  Table,
  Takeaways,
  Term,
  Toggle,
  Warning,
  Waterfall,
  type Tone,
  type WaterfallSpan,
} from '../../../learn';
import { fmtCompact, fmtInt, rng } from '../figures/parts';

/* ------------------------------------------------------------------ */
/* Figure 1: same traffic, three metric types (simulation)             */
/* ------------------------------------------------------------------ */

type Traffic = 'calm' | 'busy' | 'slow';

const TRAFFIC: Record<Traffic, { perSecond: number; median: number }> = {
  calm: { perSecond: 6, median: 0.09 },
  busy: { perSecond: 24, median: 0.1 },
  slow: { perSecond: 7, median: 0.6 },
};

const TICK = 0.4; // seconds per update
const BOUNDS = [0.1, 0.25, 0.5, 1];
const LE = ['0.1', '0.25', '0.5', '1', '+Inf'];
const HISTORY = 48;

interface Sim {
  t: number;
  active: { end: number; dur: number }[];
  counter: number;
  sum: number;
  /** Cumulative bucket counts; the last one is +Inf. */
  buckets: number[];
  counterHist: number[];
  gaugeHist: number[];
}

function poisson(mean: number, rnd: () => number) {
  const limit = Math.exp(-mean);
  let k = 0;
  let p = 1;
  do {
    k += 1;
    p *= rnd();
  } while (p > limit);
  return k - 1;
}

function gauss(rnd: () => number) {
  return Math.sqrt(-2 * Math.log(rnd() || 1e-9)) * Math.cos(2 * Math.PI * rnd());
}

function advance(s: Sim, traffic: Traffic, rnd: () => number): Sim {
  const t = s.t + TICK;
  const cfg = TRAFFIC[traffic];
  const all = [...s.active];
  const arrivals = poisson(cfg.perSecond * TICK, rnd);
  for (let k = 0; k < arrivals; k++) {
    const dur = Math.min(4, Math.max(0.01, cfg.median * Math.exp(0.7 * gauss(rnd))));
    all.push({ end: t - rnd() * TICK + dur, dur });
  }
  let { counter, sum } = s;
  const buckets = [...s.buckets];
  const still: Sim['active'] = [];
  for (const r of all) {
    if (r.end > t) {
      still.push(r);
      continue;
    }
    // The request finished: count it, and observe how long it took.
    counter += 1;
    sum += r.dur;
    BOUNDS.forEach((b, i) => {
      if (r.dur <= b) buckets[i] += 1;
    });
    buckets[BOUNDS.length] += 1;
  }
  return {
    t,
    active: still,
    counter,
    sum,
    buckets,
    counterHist: [...s.counterHist, counter].slice(-HISTORY),
    gaugeHist: [...s.gaugeHist, still.length].slice(-HISTORY),
  };
}

function restart(s: Sim): Sim {
  return {
    ...s,
    active: [],
    counter: 0,
    sum: 0,
    buckets: LE.map(() => 0),
    counterHist: [...s.counterHist, 0].slice(-HISTORY),
    gaugeHist: [...s.gaugeHist, 0].slice(-HISTORY),
  };
}

/** The app has been up for a while: start with some history so nothing is empty. */
function initialSim(): Sim {
  const rnd = rng(7);
  let s: Sim = {
    t: 0,
    active: [],
    counter: 1180,
    sum: 158.6,
    buckets: [702, 1036, 1131, 1170, 1180],
    counterHist: [],
    gaugeHist: [],
  };
  for (let i = 0; i < HISTORY; i++) s = advance(s, 'calm', rnd);
  return s;
}

function exposition(s: Sim) {
  const h = 'http_request_duration_seconds';
  return [
    '# TYPE http_requests_total counter',
    `http_requests_total ${s.counter}`,
    '# TYPE http_requests_in_flight gauge',
    `http_requests_in_flight ${s.active.length}`,
    `# TYPE ${h} histogram`,
    ...LE.map((le, i) => `${h}_bucket{le="${le}"} ${s.buckets[i]}`),
    `${h}_sum ${s.sum.toFixed(2)}`,
    `${h}_count ${s.buckets[LE.length - 1]}`,
  ].join('\n');
}

function Panel({
  type,
  name,
  note,
  children,
}: {
  type: string;
  name: string;
  note: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-w-0 flex-col rounded-2xl border border-line-2 bg-surface p-4 shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <span className="min-w-0 font-mono text-[11.5px] leading-snug text-ink-2 [overflow-wrap:anywhere]">{name}</span>
        <Chip>{type}</Chip>
      </div>
      <div className="mt-3 flex-1">{children}</div>
      <p className="mt-3 text-[12.5px] leading-snug text-ink-3">{note}</p>
    </div>
  );
}

function MetricTypesSim() {
  const [sim, setSim] = useState<Sim>(initialSim);
  const [traffic, setTraffic] = useState<Traffic>('calm');
  const [running, setRunning] = useState(true);
  const rndRef = useRef(rng(42));
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { amount: 0.25 });

  useEffect(() => {
    if (!running || !inView) return;
    const id = window.setInterval(() => setSim((s) => advance(s, traffic, rndRef.current)), TICK * 1000);
    return () => window.clearInterval(id);
  }, [running, inView, traffic]);

  const count = sim.buckets[LE.length - 1];
  const avg = count > 0 ? sim.sum / count : 0;

  return (
    <Figure
      title="Same traffic, three metric types"
      kind="sim"
      onReset={() => {
        setSim(initialSim());
        setTraffic('calm');
        setRunning(true);
      }}
      controls={
        <Controls>
          <Segmented
            label="Traffic"
            options={[
              { value: 'calm', label: 'Calm' },
              { value: 'busy', label: 'Busy' },
              { value: 'slow', label: 'Slow database' },
            ]}
            value={traffic}
            onChange={setTraffic}
          />
          <Button variant="secondary" icon={RotateCcw} onClick={() => setSim((s) => restart(s))}>
            Restart the app
          </Button>
          <Toggle label="Requests flowing" checked={running} onChange={setRunning} />
        </Controls>
      }
    >
      <div ref={ref} className="mx-auto grid max-w-[980px] gap-5">
        <div className="grid gap-4 lg:grid-cols-3">
          <Panel type="counter" name="http_requests_total" note="Only goes up. Back to zero when the app restarts.">
            <div className="flex items-end justify-between gap-3">
              <Stat value={fmtInt(sim.counter)} label="requests finished" />
              <Sparkline points={sim.counterHist} width={120} height={44} />
            </div>
          </Panel>
          <Panel type="gauge" name="http_requests_in_flight" note="Goes up and down with the load, right now.">
            <div className="flex items-end justify-between gap-3">
              <Stat value={sim.active.length} label="requests in progress" />
              <Sparkline points={sim.gaugeHist} width={120} height={44} min={0} max={Math.max(4, ...sim.gaugeHist)} />
            </div>
          </Panel>
          <Panel
            type="histogram"
            name="http_request_duration_seconds"
            note={
              <>
                Cumulative: each bar includes the bars to its left. Average so far: <b>{avg.toFixed(2)} s</b>.
              </>
            }
          >
            <BarChart
              height={84}
              format={fmtCompact}
              bars={LE.map((le, i) => ({ key: le, label: le === '+Inf' ? '+Inf' : `≤${le}`, value: sim.buckets[i], tone: 'accent' as Tone }))}
            />
          </Panel>
        </div>
        <CodeCard title="GET /metrics · live" lang="promql" code={exposition(sim)} highlight={[2, 12]} />
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 2: how a histogram counts (step-through)                     */
/* ------------------------------------------------------------------ */

const AXIS = 1.25;

interface HistStep {
  /** The request just observed (seconds), if any. */
  req?: number;
  counts: number[];
  sum: number;
  final?: boolean;
}

const HIST: HistStep[] = [
  { counts: [0, 0, 0, 0, 0], sum: 0 },
  { req: 0.08, counts: [1, 1, 1, 1, 1], sum: 0.08 },
  { req: 0.3, counts: [1, 1, 2, 2, 2], sum: 0.38 },
  { req: 0.7, counts: [1, 1, 2, 3, 3], sum: 1.08 },
  { req: 1.6, counts: [1, 1, 2, 3, 4], sum: 2.68 },
  { counts: [6210, 8940, 9620, 9910, 10000], sum: 1417.3, final: true },
];

const histSteps = [
  <>
    A histogram is a set of <b>buckets</b>. Each counts the requests that took <b>at most</b> its bound, written{' '}
    <code>le</code> (“less than or equal”). All start at zero.
  </>,
  <>
    A request takes <b>0.08 s</b>. That’s under every bound, so <b>all five</b> buckets go up by one, and so does{' '}
    <code>_count</code>.
  </>,
  <>
    The next takes <b>0.3 s</b>: too slow for <code>0.1</code> and <code>0.25</code>. Only the buckets from{' '}
    <code>le="0.5"</code> up count it.
  </>,
  <>
    A <b>0.7 s</b> request only fits under <code>le="1"</code> and <code>+Inf</code>. Each bucket is just a{' '}
    <b>counter</b>: it only ever goes up.
  </>,
  <>
    A <b>1.6 s</b> request is slower than every bound, so only <code>+Inf</code> counts it. <code>_sum</code> adds up the
    seconds: 2.68 s over 4 requests.
  </>,
  <>
    After 10,000 requests, line them up fastest first. Request 9,500, the <b>95th percentile</b>, is somewhere between{' '}
    <code>0.25</code> and <code>0.5</code> s. Prometheus estimates <b>≈ 0.46 s</b>.
  </>,
];

function histSpans(s: HistStep): WaterfallSpan[] {
  const fits = (bound: number) => s.req !== undefined && s.req <= bound;
  const first: WaterfallSpan = s.final
    ? { key: 'req', label: '95th percentile', start: 0, end: 0.46, tone: 'accent', state: 'active', note: '≈ 0.46 s' }
    : s.req !== undefined
      ? {
          key: 'req',
          label: 'this request',
          start: 0,
          end: Math.min(s.req, AXIS),
          tone: 'accent',
          state: 'active',
          note: s.req > AXIS ? `${s.req} s →` : `${s.req} s`,
        }
      : { key: 'req', label: 'no requests yet', start: 0, end: 0.06, state: 'ghost' };

  const bucket = (i: number, bound: number, label: string): WaterfallSpan => {
    const n = s.counts[i];
    if (s.final) {
      const focus = i === 1 || i === 2;
      return {
        key: label,
        label,
        start: 0,
        end: bound,
        tone: focus ? 'accent' : 'neutral',
        state: focus ? 'normal' : 'dim',
        note: fmtInt(n),
      };
    }
    const counted = fits(bound);
    return {
      key: label,
      label,
      start: 0,
      end: bound,
      tone: counted ? 'accent' : 'neutral',
      state: s.req === undefined ? 'normal' : counted ? 'normal' : 'dim',
      note: counted ? `${n} (+1)` : String(n),
    };
  };

  return [
    first,
    ...BOUNDS.map((b, i) => bucket(i, b, `le="${LE[i]}"`)),
    bucket(4, AXIS, 'le="+Inf"'),
  ];
}

function histText(s: HistStep) {
  const h = 'http_request_duration_seconds';
  return [
    ...LE.map((le, i) => `${h}_bucket{le="${le}"} ${s.counts[i]}`),
    `${h}_sum ${s.final ? s.sum : Number(s.sum.toFixed(2))}`,
    `${h}_count ${s.counts[4]}`,
  ].join('\n');
}

function histHighlight(s: HistStep): number[] {
  if (s.final) return [2, 3];
  if (s.req === undefined) return [];
  const req = s.req;
  const lines = BOUNDS.map((b, i) => (req <= b ? i + 1 : 0)).filter(Boolean);
  return [...lines, 5, 6, 7];
}

function HistogramBuckets() {
  return (
    <Figure title="How a histogram counts" steps={histSteps}>
      {(step) => {
        const s = HIST[step];
        return (
          <div className="mx-auto grid max-w-[980px] items-center gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            <Waterfall
              spans={histSpans(s)}
              total={AXIS}
              ticks={5}
              labelWidth="34%"
              format={(v) => (v === 0 ? '0' : `${v} s`)}
            />
            <CodeCard title="what /metrics shows" lang="promql" code={histText(s)} highlight={histHighlight(s)} />
          </div>
        );
      }}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* The lesson                                                          */
/* ------------------------------------------------------------------ */

const PYTHON = `from prometheus_client import Counter, Gauge, Histogram, start_http_server

REQUESTS = Counter("http_requests_total", "Requests handled.", ["method", "status"])
IN_FLIGHT = Gauge("http_requests_in_flight", "Requests being handled right now.")
LATENCY = Histogram("http_request_duration_seconds", "Time spent handling a request.",
                    buckets=[0.05, 0.1, 0.25, 0.5, 1, 2.5])

def handle(request):
    with IN_FLIGHT.track_inprogress(), LATENCY.time():   # gauge up/down, histogram timer
        response = process(request)
    REQUESTS.labels(method=request.method, status=response.status).inc()
    return response

start_http_server(8000)   # serves /metrics on port 8000`;

const NODE = `const client = require('prom-client');

const requests = new client.Counter({ name: 'http_requests_total', help: 'Requests handled.', labelNames: ['method', 'status'] });
const inFlight = new client.Gauge({ name: 'http_requests_in_flight', help: 'Requests being handled right now.' });
const latency = new client.Histogram({ name: 'http_request_duration_seconds', help: 'Time spent handling a request.',
                                       buckets: [0.05, 0.1, 0.25, 0.5, 1, 2.5] });

app.use((req, res, next) => {
  inFlight.inc();
  const stopTimer = latency.startTimer();
  res.on('finish', () => {
    inFlight.dec();
    stopTimer();
    requests.inc({ method: req.method, status: res.statusCode });
  });
  next();
});

app.get('/metrics', async (req, res) => {
  res.set('Content-Type', client.register.contentType);
  res.end(await client.register.metrics());
});`;

export default function MetricTypes() {
  return (
    <>
      <Lead>
        Inside Prometheus every number is stored the same way: a value with a timestamp. But “1,027” could mean requests
        served since the app started, requests in progress right now, or requests that finished in under 100 ms. The{' '}
        <b>metric type</b> tells you which, and it decides how you query the number.
      </Lead>

      <h2>Counters count things that happen</h2>
      <p>
        A <b>counter</b> is a number that only goes up: requests served, errors, bytes sent, jobs finished. Your code adds to
        it every time the thing happens. By convention, counter names end in <code>_total</code>.
      </p>
      <p>
        A counter’s raw value is rarely what you want. “10,427 requests” depends on when the app last started. What you want
        is how fast it grows, such as requests per second, and PromQL’s <code>rate()</code> works that out from the samples.
        When the app restarts, the counter starts again from zero. <code>rate()</code> spots the drop and treats it as a{' '}
        <b>reset</b>, not as negative traffic.
      </p>

      <Insight title="Count events, don’t report rates">
        It’s tempting to make the app expose “requests in the last second”. Don’t. Prometheus only sees that number at the
        instant it scrapes, so every burst in between is lost. A counter keeps everything: if it read 1,000 at one scrape
        and 1,300 fifteen seconds later, exactly 300 requests happened, 20 per second, even if they all came in one burst.
      </Insight>

      <h2>Gauges measure a level</h2>
      <p>
        A <b>gauge</b> is a reading that can go up and down: memory in use, jobs waiting in a queue, open connections,
        temperature. Your code sets it to the current value, or nudges it up and down. You graph a gauge as it is. Never{' '}
        <code>rate()</code> a gauge: when a gauge goes down, that is real information, not a reset.
      </p>

      <h2>Same traffic, three metric types</h2>
      <p>
        Here is one small web service with three metrics, all fed by the same requests: a counter of finished requests, a
        gauge of requests in progress, and a histogram of how long they took. Change the traffic, restart the app, and watch
        each one react.
      </p>

      <MetricTypesSim />

      <p>
        Notice what a restart does. The counter and the histogram’s buckets fall back to zero, because they count since the
        process started. The gauge has nothing to reset: it always shows the level right now. And compare the two
        highlighted lines: <code>_count</code> always equals the request counter, because both go up once per finished
        request.
      </p>

      <h2>Histograms answer “how long did it take?”</h2>
      <p>
        Averages hide pain. If 99 requests take 50 ms and one takes 5 seconds, the average is about 100 ms and looks fine,
        while one user stared at a spinner. To see the slow tail you need the whole distribution, and a <b>histogram</b>{' '}
        keeps it cheaply, in a handful of counters called <b>buckets</b>.
      </p>
      <p>
        Each bucket has an upper bound, stored in a label called <code>le</code>, short for “less than or equal”. A request
        is counted in <b>every</b> bucket whose bound it fits under, so the buckets are <b>cumulative</b>:{' '}
        <code>le="0.5"</code> counts everything up to half a second, including all the requests <code>le="0.25"</code>{' '}
        counted. The last bucket, <code>le="+Inf"</code>, counts every request.
      </p>

      <HistogramBuckets />

      <p>
        That last step is the point. From a few counters, Prometheus can estimate any{' '}
        <Term def="The value below which a given share of observations fall. The 95th percentile latency is the time that 95% of requests beat.">
          percentile
        </Term>{' '}
        you ask for, over any time window, across any number of servers. The <code>histogram_quantile()</code> function does
        the arithmetic; you’ll use it in the PromQL lesson.
      </p>

      <Warning title="Put bucket bounds where your goals are">
        Prometheus can only say “somewhere between 0.25 and 0.5 s”, so place bounds near the numbers you care about: if your
        goal is “95% of requests under 300 ms”, include a bucket at <code>0.3</code>. Every bucket is a separate series, too,
        so keep the list short. Around ten bounds is typical.
      </Warning>

      <h2>Summaries: percentiles worked out in the app</h2>
      <p>
        A <b>summary</b> also tracks durations, but the app calculates percentiles itself and exposes them directly, as
        series like <code>{'{quantile="0.99"}'}</code>. That is precise for one process, but you can’t combine them:
        averaging the 99th percentile of ten servers does not give you the 99th percentile of all their requests. Histogram
        buckets are plain counters, so they can be added up across servers first and turned into a percentile afterwards.
        That is why most teams reach for histograms.
      </p>

      <Table
        head={['You want to know…', 'Type', 'Example', 'Query it with']}
        rows={[
          ['How many times something happened', 'Counter', <code>http_requests_total</code>, <code>rate(), increase()</code>],
          ['A level, right now', 'Gauge', <code>process_resident_memory_bytes</code>, 'the value itself'],
          ['How long, or how big, things were', 'Histogram', <code>http_request_duration_seconds</code>, <code>histogram_quantile()</code>],
          ['Percentiles for one process only', 'Summary', <code>go_gc_duration_seconds</code>, <>the <code>quantile</code> label</>],
        ]}
        highlightCol={1}
      />

      <p>In code, each type is a line or two with a client library:</p>

      <CodeTabs
        tabs={[
          { label: 'Python', lang: 'python', code: PYTHON, highlight: [3, 4, 5, 6] },
          { label: 'Node.js (prom-client)', lang: 'js', code: NODE, highlight: [3, 4, 5, 6] },
        ]}
      />

      <Deeper title="What about native histograms?">
        <p>
          Classic histograms make you choose bucket bounds in advance, and every bucket costs a series. Newer versions of
          Prometheus also support <b>native histograms</b>, which pick exponentially spaced buckets automatically and store
          the whole distribution in a single series, at much higher resolution.
        </p>
        <p>
          They need support in both the client library and the Prometheus server, and they change how some queries are
          written. Check your versions before relying on them; the classic histograms in this lesson work everywhere.
        </p>
      </Deeper>

      <Quiz
        question="You want to alert when checkout’s 95th-percentile latency goes over 500 ms, measured across all 12 replicas. What should the app expose?"
        options={[
          'A gauge holding the latency of the most recent request',
          'A counter of all requests',
          'A histogram of request durations',
          'A summary with a 0.95 quantile',
        ]}
        answer={2}
        explain="Histogram buckets are counters, so the 12 replicas’ buckets can be added up and turned into one fleet-wide 95th percentile. A gauge only shows one request per scrape, a plain counter knows nothing about duration, and summary quantiles can’t be combined across replicas."
      />

      <Takeaways
        items={[
          <>
            <b>Counter</b>: counts things that happen. Only goes up, resets on restart. Query it with <code>rate()</code>.
          </>,
          <>
            <b>Gauge</b>: a level that goes up and down, like memory or queue length. Graph the value itself.
          </>,
          <>
            <b>Histogram</b>: cumulative <code>le</code> buckets of durations or sizes. Add them across servers, then get
            percentiles with <code>histogram_quantile()</code>.
          </>,
        ]}
      />
    </>
  );
}
