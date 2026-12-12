import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { CircleCheck, Info, Search, TriangleAlert } from 'lucide-react';
import {
  Chip,
  CodeBlock,
  CodeCard,
  Controls,
  Deeper,
  Figure,
  InProduction,
  Lead,
  LineChart,
  Note,
  Quiz,
  SceneLabel,
  SceneNote,
  Segmented,
  Steps,
  Table,
  Takeaways,
  Toggle,
  Warning,
  type Series,
  type Tone,
} from '../../../learn';
import { fmtCompact, fmtInt, rng } from '../figures/parts';

/* ------------------------------------------------------------------ */
/* Figure 1: instant vector, range vector, rate                        */
/* ------------------------------------------------------------------ */

const VEC_HOSTS = ['api-1', 'api-2', 'api-3'];
const VEC_PER_SECOND = [20, 18, 22];
const VEC_START = [9640, 15120, 4300];
const CELLS = 12; // three minutes of samples, one every 15 s

const VEC = VEC_HOSTS.map((_, k) => {
  const out: number[] = [];
  let v = VEC_START[k];
  for (let i = 0; i < CELLS; i++) {
    v += Math.round(VEC_PER_SECOND[k] * 15 + 22 * Math.sin(i * 1.3 + k * 2));
    out.push(v);
  }
  return out;
});

const vecSteps = [
  <>
    <code>http_requests_total</code> is an <b>instant vector</b>: for each series, only the <b>newest</b> sample. Three
    series in, three numbers out.
  </>,
  <>
    Add <code>[1m]</code> and it becomes a <b>range vector</b>: for each series, <b>every sample</b> from the last minute.
    At a 15 s interval, that’s four.
  </>,
  <>
    <code>rate()</code> turns each window back into one number: how fast the counter grew, <b>per second</b>. That is
    something you can graph and alert on.
  </>,
];

const VEC_QUERY = ['http_requests_total', 'http_requests_total[1m]', 'rate(http_requests_total[1m])'];

function SampleGrid({ step }: { step: number }) {
  const windowed = step >= 1;
  const isOn = (i: number) => (windowed ? i >= CELLS - 4 : i === CELLS - 1);
  return (
    <div>
      <div className="grid items-center gap-x-[3px] gap-y-2 sm:gap-x-1" style={{ gridTemplateColumns: `44px repeat(${CELLS}, minmax(0, 1fr))` }}>
        <span
          className="flex flex-col items-center font-mono text-[10.5px] text-accent-ink"
          style={{ gridRow: 1, gridColumn: windowed ? `${CELLS - 2} / span 4` : `${CELLS + 1} / span 1` }}
        >
          <span>{windowed ? '[1m]' : 'newest'}</span>
          <span className="mt-1 h-1.5 w-full rounded-t-[3px] border-x-[1.5px] border-t-[1.5px] border-accent" />
        </span>
        {VEC_HOSTS.map((h, k) => (
          <React.Fragment key={h}>
            <span className="font-mono text-[11px] text-ink-3" style={{ gridRow: k + 2, gridColumn: 1 }}>
              {h}
            </span>
            {VEC[k].map((_, i) => (
              <span
                key={i}
                style={{ gridRow: k + 2, gridColumn: i + 2 }}
                className={[
                  'aspect-square w-full rounded-[5px] border transition-colors duration-300',
                  isOn(i) ? 'border-transparent bg-accent' : 'border-line-2 bg-surface',
                ].join(' ')}
              />
            ))}
          </React.Fragment>
        ))}
      </div>
      <div className="mt-2 flex justify-between pl-[48px] font-mono text-[10px] text-ink-4">
        <span>3 min ago</span>
        <span>now</span>
      </div>
    </div>
  );
}

function VectorResult({ step }: { step: number }) {
  const kind = ['instant vector', 'range vector', 'instant vector'][step];
  return (
    <div className="min-w-0 rounded-2xl border border-line-2 bg-surface p-4 shadow-sm">
      <div className="mb-3 flex items-center justify-between gap-3">
        <span className="text-[12.5px] font-medium text-ink-2">Result</span>
        <Chip tone={step === 1 ? 'info' : 'accent'}>{kind}</Chip>
      </div>
      <div className="grid gap-2.5">
        {VEC_HOSTS.map((h, k) => {
          const v = VEC[k];
          const value =
            step === 0
              ? fmtInt(v[CELLS - 1])
              : step === 1
                ? `[${v.slice(-4).map(fmtInt).join('  ')}]`
                : `${((v[CELLS - 1] - v[CELLS - 4]) / 45).toFixed(1)} /s`;
          return (
            <motion.div
              key={`${h}-${step}`}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: k * 0.08 }}
              className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 font-mono text-[12px]"
            >
              <span className="text-ink-3">{`{instance="${h}:8080"}`}</span>
              <span className="tabular font-semibold text-ink">{value}</span>
            </motion.div>
          );
        })}
      </div>
      <p className="mt-3 border-t border-line pt-2.5 text-[12px] leading-snug text-ink-3">
        {step === 0 && 'One number per series: you can graph this.'}
        {step === 1 && 'A list of samples per series: you can’t graph this directly.'}
        {step === 2 && `api-1: (${fmtInt(VEC[0][CELLS - 1])} − ${fmtInt(VEC[0][CELLS - 4])}) ÷ 45 s`}
      </p>
    </div>
  );
}

function VectorSteps() {
  return (
    <Figure title="What a query returns" steps={vecSteps}>
      {(step) => (
        <div className="mx-auto grid max-w-[900px] gap-6">
          <CodeCard title="PromQL" lang="promql" code={VEC_QUERY[step]} highlight={[1]} />
          <div className="grid items-center gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
            <SampleGrid step={step} />
            <VectorResult step={step} />
          </div>
        </div>
      )}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 2: rate() over a counter, with a restart                     */
/* ------------------------------------------------------------------ */

const STEP_S = 15;
const N = 121; // 30 minutes of samples
const RESTART_AT = 80; // the sample right after the app restarted (12:20)

function trafficAt(t: number) {
  const smooth = (x: number) => Math.min(1, Math.max(0, x));
  const surge = smooth((t - 465) / 30) * (1 - smooth((t - 645) / 30)); // 12:08 to 12:11
  return 20 + 2 * Math.sin(t / 170) + 1.2 * Math.sin(t / 23) + 25 * surge;
}

const COUNTER = (() => {
  const rnd = rng(11);
  const out: number[] = [];
  let c = 41800;
  for (let i = 0; i < N; i++) {
    const t = i * STEP_S;
    const perSecond = trafficAt(t) + 6 * (rnd() - 0.5); // real traffic is a little noisy
    if (i === RESTART_AT) c = perSecond * 5; // down for ~10 s, then counting from zero
    else if (i > 0) c += perSecond * STEP_S;
    out.push(Math.round(c));
  }
  return out;
})();

/** Per-second rate over `windowS`, handling resets the way Prometheus does. */
function rateOf(values: number[], windowS: number, handleResets = true) {
  const span = Math.round(windowS / STEP_S);
  const out = values.map((_, i) => {
    const from = Math.max(0, i - span + 1);
    if (i === from) return 0;
    let inc = 0;
    if (handleResets) {
      for (let j = from + 1; j <= i; j++) inc += values[j] >= values[j - 1] ? values[j] - values[j - 1] : values[j];
    } else {
      inc = values[i] - values[from];
    }
    return inc / ((i - from) * STEP_S);
  });
  out[0] = out[1];
  return out;
}

const WINDOWS = [
  { value: 60, label: '[1m]' },
  { value: 300, label: '[5m]' },
  { value: 900, label: '[15m]' },
];

function RateLab() {
  const [windowS, setWindowS] = useState(300);
  const [naive, setNaive] = useState(false);
  const w = WINDOWS.find((o) => o.value === windowS)!.label;
  const rate = rateOf(COUNTER, windowS);
  const wrong = rateOf(COUNTER, windowS, false);
  const restartMarker = RESTART_AT / (N - 1);

  const series: Series[] = [{ key: 'rate', points: rate, tone: 'accent', area: !naive, label: `rate(…${w})` }];
  if (naive) series.push({ key: 'naive', points: wrong, tone: 'bad', dashed: true, label: 'ignoring the reset' });

  const note: Record<number, React.ReactNode> = {
    60: (
      <>
        <code>[1m]</code> reacts within a minute but jitters with every scrape. The surge shows at full height.
      </>
    ),
    300: (
      <>
        <code>[5m]</code> is the usual default: smooth enough to read, still quick to show a change.
      </>
    ),
    900: (
      <>
        <code>[15m]</code> is very smooth, but the 3-minute surge looks small and stays raised for 15 minutes after it ends.
      </>
    ),
  };

  return (
    <Figure
      title="rate() over a counter"
      kind="play"
      onReset={() => {
        setWindowS(300);
        setNaive(false);
      }}
      controls={
        <Controls>
          <Segmented label="Window" options={WINDOWS} value={windowS} onChange={setWindowS} />
          <Toggle label="Show what ignoring the reset would do" checked={naive} onChange={setNaive} />
        </Controls>
      }
    >
      <div className="mx-auto grid max-w-[860px] gap-7">
        <div>
          <div className="mb-8 font-mono text-[12px] text-ink-2">
            http_requests_total <span className="text-ink-4">· the raw counter</span>
          </div>
          <LineChart
            series={[{ key: 'raw', points: COUNTER, tone: 'neutral' }]}
            yMax={80000}
            yTicks={[0, 40000, 80000]}
            yFormat={fmtCompact}
            height={130}
            markers={[{ at: restartMarker, label: 'app restarts', tone: 'warn' }]}
            xLabels={['12:00', '12:10', '12:20', '12:30']}
          />
        </div>
        <div>
          <div className="mb-3 font-mono text-[12px] text-accent-ink">
            rate(http_requests_total{w}) <span className="text-ink-4">· requests per second</span>
          </div>
          <LineChart
            series={series}
            yMin={naive ? -25 : 0}
            yMax={50}
            yTicks={naive ? [-25, 0, 25, 50] : [0, 25, 50]}
            yFormat={(v) => `${v}/s`}
            height={150}
            markers={[{ at: restartMarker, tone: 'warn' }]}
            xLabels={['12:00', '12:10', '12:20', '12:30']}
          />
        </div>
        <SceneLabel className="!mt-0 min-h-[2.6em] !text-[14px]">
          {naive ? (
            <>
              Without reset handling, the restart looks like <b>−{fmtInt(Math.abs(Math.min(...wrong)))} requests per second</b>,
              far off the bottom of the chart. <code>rate()</code> sees the drop to zero and counts on from there.
            </>
          ) : (
            <>
              {note[windowS]} Either way, the restart at 12:20 barely shows: <code>rate()</code> treats the drop to zero as a
              reset.
            </>
          )}
        </SceneLabel>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 3: build a query                                             */
/* ------------------------------------------------------------------ */

const QB_HOSTS = ['api-1:8080', 'api-2:8080', 'api-3:8080'];
const QB_STATUSES = ['200', '404', '500'];
const MINUTES = 61;

function totalRate(k: number, m: number) {
  const base = [12, 10, 11][k];
  return base * (1 + 0.12 * Math.sin((2 * Math.PI * m) / 60 + k)) + 0.4 * Math.sin(m * 1.7 + k * 2);
}

/** api-3 starts failing at minute 40 and recovers at minute 50. */
function share(k: number, status: string, m: number) {
  const s500 = k === 2 && m >= 40 && m < 50 ? 0.16 : 0.01;
  const s404 = 0.05;
  return status === '500' ? s500 : status === '404' ? s404 : 1 - s500 - s404;
}

const QB_START = [180_000, 62_000, 120_000];

interface RawSeries {
  host: string;
  status: string;
  counter: number[];
  rate: number[];
}

const QB_DATA: RawSeries[] = QB_HOSTS.flatMap((host, k) =>
  QB_STATUSES.map((status) => {
    let c = QB_START[k] * share(k, status, 0);
    const counter = Array.from({ length: MINUTES }, (_, m) => {
      const r = totalRate(k, m) * share(k, status, m);
      if (m > 0) c = k === 1 && m === 25 ? r * 30 : c + r * 60; // api-2 restarts half-way through minute 25
      return Math.round(c);
    });
    const rate = counter.map((_, m) => {
      const from = Math.max(0, m - 5);
      if (m === from) return 0;
      let inc = 0;
      for (let j = from + 1; j <= m; j++) inc += counter[j] >= counter[j - 1] ? counter[j] - counter[j - 1] : counter[j];
      return inc / ((m - from) * 60);
    });
    rate[0] = rate[1];
    return { host, status, counter, rate };
  }),
);

type Sel = 'all' | 'status' | 'host';
type Fn = 'none' | 'rate';
type Agg = 'none' | 'sum' | 'status' | 'host';

const STATUS_TONE: Record<string, Tone> = { '200': 'ok', '404': 'warn', '500': 'bad' };
const HOST_TONE: Tone[] = ['info', 'neutral', 'accent'];

function niceMax(x: number) {
  if (x <= 0) return 1;
  const p = 10 ** Math.floor(Math.log10(x));
  return ([1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].find((f) => f * p >= x) ?? 10) * p;
}

function buildQuery(sel: Sel, fn: Fn, agg: Agg) {
  const matcher = sel === 'status' ? '{status="500"}' : sel === 'host' ? '{instance="api-3:8080"}' : '';
  const inner = fn === 'rate' ? `rate(http_requests_total${matcher}[5m])` : `http_requests_total${matcher}`;
  if (agg === 'sum') return `sum(${inner})`;
  if (agg === 'status') return `sum by (status) (${inner})`;
  if (agg === 'host') return `sum by (instance) (${inner})`;
  return inner;
}

function runQuery(sel: Sel, fn: Fn, agg: Agg): Series[] {
  const picked = QB_DATA.filter((s) => (sel === 'status' ? s.status === '500' : sel === 'host' ? s.host === 'api-3:8080' : true));
  const pts = (s: RawSeries) => (fn === 'rate' ? s.rate : s.counter);
  const many = picked.length > 4;

  if (agg === 'none') {
    return picked.map((s) => ({
      key: `${s.host}/${s.status}`,
      points: pts(s),
      tone: sel === 'status' ? HOST_TONE[QB_HOSTS.indexOf(s.host)] : STATUS_TONE[s.status],
      label: many ? undefined : sel === 'status' ? s.host : `status="${s.status}"`,
    }));
  }

  const groups = new Map<string, RawSeries[]>();
  for (const s of picked) {
    const key = agg === 'sum' ? 'sum' : agg === 'status' ? s.status : s.host;
    groups.set(key, [...(groups.get(key) ?? []), s]);
  }
  return [...groups.entries()].map(([key, members]) => ({
    key,
    points: Array.from({ length: MINUTES }, (_, m) => members.reduce((acc, s) => acc + pts(s)[m], 0)),
    tone: agg === 'sum' ? 'accent' : agg === 'status' ? STATUS_TONE[key] : HOST_TONE[QB_HOSTS.indexOf(key)],
    label: agg === 'sum' ? 'sum' : agg === 'status' ? `status="${key}"` : key,
  }));
}

function explainQuery(sel: Sel, fn: Fn, agg: Agg) {
  const subject =
    sel === 'status' ? 'Failed requests (status 500)' : sel === 'host' ? 'Requests served by api-3' : 'All requests';
  const measure =
    fn === 'rate' ? ' per second' : sel === 'host' ? ', counted since the server started' : ', counted since each server started';
  const rest = sel === 'status' ? 'server' : sel === 'host' ? 'status code' : 'server and status code';
  const how =
    agg === 'none'
      ? `, one line per ${rest}.`
      : agg === 'sum'
        ? ', added up into one line.'
        : agg === 'status'
          ? ', added up per status code.'
          : ', added up per server.';
  return subject + measure + how;
}

function hint(sel: Sel, fn: Fn, agg: Agg): { tone: Tone; text: React.ReactNode } {
  if (fn === 'none' && sel === 'host')
    return {
      tone: 'warn',
      text: (
        <>
          Raw counters only climb. api-3’s errors show up as nothing more than a slightly steeper slope. Most questions need{' '}
          <code>rate()</code>.
        </>
      ),
    };
  if (fn === 'none' && agg !== 'none')
    return {
      tone: 'warn',
      text: (
        <>
          Summing raw counters misleads: the total drops when api-2 restarts at minute 25. <b>Rate first, then sum.</b>
        </>
      ),
    };
  if (fn === 'none')
    return {
      tone: 'warn',
      text: (
        <>
          Raw counters only climb, and api-2’s line falls to zero when it restarts at minute 25. Most questions need{' '}
          <code>rate()</code>.
        </>
      ),
    };
  if (sel === 'status' && (agg === 'host' || agg === 'none'))
    return {
      tone: 'ok',
      text: (
        <>
          <b>Found it.</b> api-3’s errors jump at minute 40 and stop at minute 50, while the other servers stay flat.
        </>
      ),
    };
  if (sel === 'status')
    return {
      tone: 'info',
      text: (
        <>
          Errors jump at minute 40, but this hides <b>which server</b>. Try aggregating <code>by (instance)</code>.
        </>
      ),
    };
  if (sel === 'host')
    return {
      tone: 'info',
      text: (
        <>
          api-3’s 500s rise at minute 40. To be sure it’s only api-3, look at <code>{'{status="500"}'}</code> on every
          server.
        </>
      ),
    };
  return {
    tone: 'neutral',
    text: (
      <>
        <b>Challenge:</b> one server returns errors from minute 40 to 50. Build a query that shows which one.
      </>
    ),
  };
}

const HINT_ICON = { ok: CircleCheck, warn: TriangleAlert, info: Info, neutral: Search } as const;

function QueryBuilder() {
  const [sel, setSel] = useState<Sel>('all');
  const [fn, setFn] = useState<Fn>('rate');
  const [agg, setAgg] = useState<Agg>('none');

  const query = buildQuery(sel, fn, agg);
  const result = runQuery(sel, fn, agg);
  const top = niceMax(Math.max(...result.flatMap((s) => s.points)) * 1.08);
  const h = hint(sel, fn, agg);
  const HintIcon = HINT_ICON[h.tone as keyof typeof HINT_ICON] ?? Search;

  return (
    <Figure
      title="Build a query: find the failing server"
      kind="play"
      onReset={() => {
        setSel('all');
        setFn('rate');
        setAgg('none');
      }}
      controls={
        <Controls>
          <Segmented
            label="1 · Select"
            size="sm"
            options={[
              { value: 'all', label: 'everything' },
              { value: 'status', label: 'status 500' },
              { value: 'host', label: 'api-3' },
            ]}
            value={sel}
            onChange={setSel}
          />
          <Segmented
            label="2 · Function"
            size="sm"
            options={[
              { value: 'none', label: 'none' },
              { value: 'rate', label: 'rate(…[5m])' },
            ]}
            value={fn}
            onChange={setFn}
          />
          <Segmented
            label="3 · Aggregate"
            size="sm"
            options={[
              { value: 'none', label: 'none' },
              { value: 'sum', label: 'sum' },
              { value: 'status', label: 'by status' },
              { value: 'host', label: 'by instance' },
            ]}
            value={agg}
            onChange={setAgg}
          />
        </Controls>
      }
    >
      <div className="mx-auto grid max-w-[900px] gap-5">
        <div>
          <CodeCard title="PromQL" lang="promql" code={query} highlight={[1]} />
          <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1.5">
            <Chip tone="accent">{result.length} series</Chip>
            <span className="text-[13.5px] text-ink-2">{explainQuery(sel, fn, agg)}</span>
          </div>
        </div>
        <div>
          <div className="mb-2 font-mono text-[11px] text-ink-4">{fn === 'rate' ? 'requests per second' : 'requests since start'}</div>
          <LineChart
            series={result}
            yMax={top}
            yTicks={[0, top / 2, top]}
            yFormat={fmtCompact}
            height={210}
            xLabels={['0 min', '10', '20', '30', '40', '50', '60']}
          />
          {result.length > 4 && (
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-ink-3">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-[3px] w-3.5 rounded-full bg-ok" /> status 200
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-[3px] w-3.5 rounded-full bg-warn" /> status 404
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-[3px] w-3.5 rounded-full bg-bad" /> status 500
              </span>
              <span className="text-ink-4">· one line per server and status</span>
            </div>
          )}
        </div>
        <div className="flex min-h-[48px] justify-center">
          <SceneNote tone={h.tone} icon={HintIcon} className="!max-w-xl">
            {h.text}
          </SceneNote>
        </div>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* The lesson                                                          */
/* ------------------------------------------------------------------ */

const SELECTORS = `http_requests_total                                  # every series with this name
http_requests_total{job="api"}                       # only the api job
http_requests_total{job="api", status!="200"}        # ...that did not return 200
http_requests_total{status=~"5.."}                   # regex: any 5xx status`;

const AGGREGATIONS = `sum(rate(http_requests_total[5m]))                       # 1 series: all requests per second
sum by (status) (rate(http_requests_total[5m]))          # 1 series per status code
sum without (instance) (rate(http_requests_total[5m]))   # keep every label except instance`;

const RATIO = `  sum(rate(http_requests_total{status=~"5.."}[5m]))
/
  sum(rate(http_requests_total[5m]))`;

const QUANTILE = `histogram_quantile(
  0.95,
  sum by (le) (
    rate(http_request_duration_seconds_bucket[5m])
  )
)`;

const RECORDING = `groups:
  - name: api
    rules:
      - record: job:http_requests:rate5m
        expr: sum by (job) (rate(http_requests_total[5m]))`;

export default function PromQL() {
  return (
    <>
      <Lead>
        PromQL looks cryptic until you notice that almost every real query makes the same three moves: <b>select</b> the
        series you care about, turn counters into <b>rates</b>, and <b>aggregate</b> them into an answer. Learn those three,
        plus one function for percentiles, and you can read nearly any Prometheus dashboard.
      </Lead>

      <h2>Select series by name and label</h2>
      <p>
        The simplest query is a metric name. It returns every series with that name. Add label matchers in curly braces to
        narrow it down: <code>=</code> and <code>!=</code> compare exactly, while <code>=~</code> and <code>!~</code> match a
        regular expression against the whole value.
      </p>

      <CodeBlock title="selectors" lang="promql" code={SELECTORS} />

      <h2>Instant vectors and range vectors</h2>
      <p>
        Those queries return an <b>instant vector</b>: one value per series, the newest sample. Put a duration in square
        brackets, like <code>[1m]</code>, and you get a <b>range vector</b> instead: for each series, every sample in that
        window. A range vector can’t be drawn directly. You hand it to a function that boils each window down to one number
        again.
      </p>

      <VectorSteps />

      <p>
        A graph is the same calculation repeated. To draw the last hour, Prometheus evaluates the query at every point along
        the x-axis, and each point looks back over its own one-minute window.
      </p>

      <h2>rate(): from “total so far” to “per second”</h2>
      <p>
        A counter’s raw value climbs forever, so its graph is a ramp that tells you almost nothing. <code>rate()</code> looks
        at the samples in the window, works out how much the counter grew, and divides by the time: the average{' '}
        <b>per-second</b> increase over that window. If the counter dropped because the app restarted, <code>rate()</code>{' '}
        treats the drop as a reset and keeps counting from zero.
      </p>

      <RateLab />

      <p>
        The window trades speed for smoothness. A good rule: make it at least <b>four times the scrape interval</b>, so every
        window holds several samples even if one scrape is missed. With 15-second scrapes, <code>[1m]</code> is the minimum
        and <code>[5m]</code> the usual choice. Its sibling <code>increase(x[1h])</code> is the same calculation multiplied
        out: how many requests arrived in the last hour.
      </p>

      <Warning title="Two rules that save hours of confusion">
        <code>rate()</code> is for counters only: on a gauge, every drop looks like a reset and the answer is nonsense. And
        always <b>rate first, then aggregate</b>, as in <code>sum(rate(x[5m]))</code>. Adding raw counters together hides
        each server’s resets inside the total, where <code>rate()</code> can no longer see them.
      </Warning>

      <h2>Aggregate: sum by</h2>
      <p>
        Most questions aren’t about one server. <b>Aggregation operators</b> such as <code>sum</code>, <code>avg</code>,{' '}
        <code>max</code> and <code>count</code> fold many series into fewer. <code>by (…)</code> lists the labels to keep,
        and series that differ only in other labels are combined. <code>without (…)</code> does the opposite: it lists the
        labels to drop.
      </p>

      <CodeBlock title="aggregation" lang="promql" code={AGGREGATIONS} />

      <p>
        Now put the three moves together. One of three servers starts failing at minute 40. Pick a selector, a function and
        an aggregation, and find out which:
      </p>

      <QueryBuilder />

      <p>
        Aggregated queries can also be combined with arithmetic. The one you’ll write most is a <b>ratio</b>: the share of
        requests that failed. Both sides are summed down to a single series with no labels left, so they line up and divide
        cleanly.
      </p>

      <CodeBlock title="error ratio" lang="promql" code={RATIO} />

      <p>
        The answer is a number between 0 and 1: 0.02 means 2% of requests failed. When both sides keep labels, Prometheus
        pairs up series whose labels match exactly, so <code>sum by (instance)</code> on both sides gives an error ratio per
        server. The next lesson turns this query into an alert.
      </p>

      <h2>Percentiles with histogram_quantile</h2>
      <p>
        For latency you want percentiles, and with a histogram that is one standard query. It looks dense, but read it from
        the inside out:
      </p>

      <CodeBlock title="95th-percentile latency" lang="promql" code={QUANTILE} />

      <Steps
        items={[
          {
            title: <code>rate(…_bucket[5m])</code>,
            body: 'How fast each bucket counter grew: requests per second at or under each bound, for every server.',
          },
          {
            title: <code>sum by (le) (…)</code>,
            body: (
              <>
                Add the servers together, but keep <code>le</code>. Drop it and every bucket is mixed into one meaningless
                number. To split by route as well, keep both: <code>by (le, route)</code>.
              </>
            ),
          },
          {
            title: <code>histogram_quantile(0.95, …)</code>,
            body: 'Find the bucket where 95% of requests have been counted, and estimate a value inside it.',
          },
        ]}
      />

      <Note title="It’s an estimate">
        Prometheus assumes requests are spread evenly inside a bucket. With buckets at 0.25 and 0.5 s, an answer of “0.46 s”
        really means “somewhere between 0.25 and 0.5 s”. Bucket bounds close to your targets make it sharper.
      </Note>

      <Deeper title="How histogram_quantile does the arithmetic">
        <p>Say this is how much each bucket grew over the last five minutes, added up across servers:</p>
        <Table
          head={['Bucket (le)', 'Requests at or under it']}
          rows={[
            ['0.1', '6,210'],
            ['0.25', '8,940'],
            ['0.5', '9,620'],
            ['1', '9,910'],
            ['+Inf', '10,000'],
          ]}
        />
        <p>
          The 95th percentile is request number 0.95 × 10,000 = 9,500. The first bucket that reaches 9,500 is{' '}
          <code>le="0.5"</code>; the one below it holds 8,940. So request 9,500 is the 560th of the 680 requests between 0.25
          and 0.5 s. Assuming they are evenly spread: 0.25 + 0.25 × 560 ÷ 680 ≈ <b>0.46 s</b>.
        </p>
      </Deeper>

      <InProduction title="Recording rules for heavy queries">
        Dashboards re-run the same queries every few seconds for every viewer. A <b>recording rule</b> makes Prometheus
        compute a query on a schedule and store the result as a new, cheap series, named by convention{' '}
        <code>level:metric:operations</code>. Dashboards and alerts then read that one series instead of thousands.
        <CodeBlock title="rules.yml" lang="yaml" code={RECORDING} />
      </InProduction>

      <Quiz
        question="You want total requests per second across all 20 pods of a service. Which query is right?"
        options={[
          <code>sum(http_requests_total)</code>,
          <code>sum(rate(http_requests_total[5m]))</code>,
          <code>rate(http_requests_total)</code>,
          <code>avg(rate(http_requests_total[5m]))</code>,
        ]}
        answer={1}
        explain={
          <>
            <code>rate()</code> needs a range vector and turns each pod’s counter into requests per second;{' '}
            <code>sum()</code> then adds the 20 pods together. Without <code>rate()</code> you get a total since start,
            not a speed; <code>rate()</code> with no range is an error; and <code>avg()</code> gives the average per
            pod, not the total.
          </>
        }
      />

      <Takeaways
        items={[
          <>
            <b>Select</b> with <code>name{'{label="value"}'}</code>. Add <code>[5m]</code> to get a range vector: every sample
            in the window, per series.
          </>,
          <>
            <code>rate(counter[5m])</code> turns a counter into per-second speed and survives restarts. Then{' '}
            <code>sum by (…)</code> folds series into the answer. <b>Rate first, then aggregate.</b>
          </>,
          <>
            Percentiles: <code>histogram_quantile(0.95, sum by (le) (rate(…_bucket[5m])))</code>. Always keep{' '}
            <code>le</code>.
          </>,
        ]}
      />
    </>
  );
}
