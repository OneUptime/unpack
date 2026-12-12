import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Flame, Globe, Package, Timer } from 'lucide-react';
import {
  Arrow,
  Chip,
  CodeBlock,
  CodeCard,
  CodeTabs,
  Controls,
  Deeper,
  Figure,
  Group,
  InProduction,
  Lead,
  Node,
  Quiz,
  SceneLabel,
  Segmented,
  Stat,
  Table,
  Takeaways,
  Term,
  Terminal,
  Warning,
  yAxisGutter,
  type TermCommand,
  type Tone,
} from '../../../learn';
import { SampleChart, fmtInt } from '../figures/parts';

/* ------------------------------------------------------------------ */
/* Figure 1: from a request to /metrics                                */
/* ------------------------------------------------------------------ */

const registrySteps = [
  <>
    Your app starts. prom-client creates a <b>registry</b>, and <code>collectDefaultMetrics()</code> fills it with
    metrics every process has: CPU time, memory, open files, event-loop lag.
  </>,
  <>
    Your code registers a <b>counter</b> for requests and a <b>histogram</b> for their duration. Each has a name, help
    text and label names, but no series yet.
  </>,
  <>
    <code>GET /orders/42</code> arrives. The middleware starts a timer and passes the request on to the route handler.
    The registry hasn’t changed.
  </>,
  <>
    The response goes out: 200 after 0.087 s. The middleware adds 1 to a <b>counter series</b> and records 0.087 in the
    histogram: a few additions in memory, nothing sent.
  </>,
  <>
    Every 15 s Prometheus requests <code>/metrics</code>, and prom-client prints the registry as it is at that moment.
    Between scrapes the numbers just keep growing.
  </>,
];

const SERIES_LABELS = 'method="GET",route="/orders/:id"';

/** Each line of the registry, and the step at which it first exists. */
function registryLines(step: number): { text: string; from: number }[] {
  return [
    { text: '# HELP process_cpu_seconds_total Total user and system CPU time spent in seconds.', from: 0 },
    { text: '# TYPE process_cpu_seconds_total counter', from: 0 },
    { text: `process_cpu_seconds_total ${step >= 4 ? '0.336101' : '0.312904'}`, from: 0 },
    { text: '# … dozens more: memory, open files, heap, GC, event-loop lag', from: 0 },
    { text: '', from: 1 },
    { text: '# HELP http_requests_total Requests handled.', from: 1 },
    { text: '# TYPE http_requests_total counter', from: 1 },
    { text: `http_requests_total{${SERIES_LABELS},status="200"} 1`, from: 3 },
    { text: '', from: 1 },
    { text: '# HELP http_request_duration_seconds Time spent handling a request.', from: 1 },
    { text: '# TYPE http_request_duration_seconds histogram', from: 1 },
    { text: `http_request_duration_seconds_bucket{le="0.05",${SERIES_LABELS}} 0`, from: 3 },
    { text: `http_request_duration_seconds_bucket{le="0.1",${SERIES_LABELS}} 1`, from: 3 },
    { text: '# … one line for each bigger bucket, up to le="+Inf"', from: 3 },
    { text: `http_request_duration_seconds_sum{${SERIES_LABELS}} 0.087`, from: 3 },
    { text: `http_request_duration_seconds_count{${SERIES_LABELS}} 1`, from: 3 },
  ];
}

function RegistryWalk() {
  return (
    <Figure title="From a request to /metrics" steps={registrySteps}>
      {(step) => {
        const lines = registryLines(step).filter((l) => l.from <= step);
        const highlight = step === 4 ? [] : lines.flatMap((l, i) => (l.from === step && l.text ? [i + 1] : []));
        return (
          <div className="mx-auto grid max-w-[920px] items-start gap-6 lg:grid-cols-[minmax(0,0.75fr)_minmax(0,1.25fr)]">
            <div className="flex flex-col items-center">
              <Group label="checkout · Node.js process" className="w-full max-w-[300px]">
                <div className="flex flex-col items-center">
                  <Node icon={Globe} label="GET /orders/42" sub="a customer’s request" ghost={step < 2} active={step === 2} />
                  <Arrow dir="down" length={26} active={step === 2} />
                  <Node
                    icon={Timer}
                    label="metrics middleware"
                    sub={step < 2 ? 'waiting for requests' : step === 2 ? 'timer started' : '200 · 0.087 s'}
                    active={step === 2 || step === 3}
                  />
                  <Arrow dir="down" length={26} label="inc · observe" flow={step === 3} active={step === 3} />
                  <Node
                    icon={Package}
                    label="the registry"
                    sub="prom-client · in memory"
                    active={step === 0 || step === 1 || step === 3}
                  />
                </div>
              </Group>
              <Arrow dir="down" length={34} label="GET /metrics" flow={step === 4} active={step === 4} />
              <Node icon={Flame} label="Prometheus" sub="scrapes every 15 s" dim={step < 4} active={step === 4} />
            </div>
            <CodeCard
              title={step === 4 ? 'GET /metrics · the text Prometheus receives' : 'the registry, as /metrics would print it'}
              lang="promql"
              code={lines.map((l) => l.text).join('\n')}
              highlight={highlight}
            />
          </div>
        );
      }}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 2: why the first error goes missing                          */
/* ------------------------------------------------------------------ */

const firstErrorSteps = [
  <>
    Two copies of the checkout app, scraped every 15 s. <b>A</b> creates its 500 series when a request first fails.{' '}
    <b>B</b> creates it at 0 on startup.
  </>,
  <>
    At 12:00:50 a checkout fails and both apps count it. A’s series appears right then, <b>already at 1</b>; B’s goes
    from 0 to 1. Prometheus hasn’t looked yet.
  </>,
  <>
    The 12:01:00 scrape stores both. Prometheus sees A’s series for the first time, already at 1, so it{' '}
    <b>never saw it rise</b>. B’s visibly went from 0 to 1.
  </>,
  <>
    <code>increase()</code> and <code>rate()</code> measure how far a counter rose between samples. A’s was always 1,
    so the answer is <b>0</b> and the alert stays quiet. B’s rose by 1.
  </>,
];

const TIMES = ['12:00:00', '12:01:00', '12:02:00'];
const ERROR_X = 50 / 120; // 12:00:50 on a 12:00:00–12:02:00 axis
const LAZY = [4, 5, 6, 7, 8].map((i) => ({ x: i / 8, v: 1 }));
const EAGER = [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => ({ x: i / 8, v: i >= 4 ? 1 : 0 }));
const Y_TICKS = [0, 1, 2];
const yLabel = (v: number) => String(v);
const GUTTER = yAxisGutter(Y_TICKS.map(yLabel));
const CHART_H = 140;

function ScrapePanel({
  name,
  sub,
  samples,
  shown,
  step,
  overlay,
  result,
}: {
  name: string;
  sub: string;
  samples: { x: number; v: number }[];
  shown: number;
  step: number;
  overlay?: string;
  result: React.ReactNode;
}) {
  return (
    <div className="min-w-0 rounded-2xl border border-line-2 bg-surface/70 p-3 sm:p-4">
      <div className="font-mono text-[12px] font-medium text-ink">{name}</div>
      <div className="mt-0.5 text-[12.5px] leading-snug text-ink-3">{sub}</div>
      <div className="relative mt-4">
        <SampleChart
          samples={samples}
          shown={shown}
          yMax={2}
          yTicks={Y_TICKS}
          yFormat={yLabel}
          height={CHART_H}
          xLabels={TIMES}
        />
        <div className="pointer-events-none absolute right-0 top-0" style={{ left: GUTTER, height: CHART_H }}>
          {step >= 1 && (
            <div className="absolute inset-y-0 border-l-2 border-dashed border-bad-line" style={{ left: `${ERROR_X * 100}%` }}>
              <span className="absolute left-0 top-0 -translate-x-1/2 -translate-y-1/2">
                <Chip tone="bad">500 at 12:00:50</Chip>
              </span>
            </div>
          )}
          {overlay && (
            <div className="absolute inset-x-0 bottom-3 flex justify-center">
              <span className="rounded-lg border border-line-2 bg-surface px-2 py-1 text-center font-mono text-[11px] text-ink-3">
                {overlay}
              </span>
            </div>
          )}
        </div>
      </div>
      <div className="mt-3 flex min-h-[26px] flex-wrap items-center gap-2 text-[12.5px] text-ink-3">{result}</div>
    </div>
  );
}

function FirstErrorFigure() {
  return (
    <Figure title="Why the first error goes missing" kind="compare" steps={firstErrorSteps}>
      {(step) => (
        <div className="mx-auto max-w-[880px]">
          <div className="grid gap-4 sm:grid-cols-2">
            <ScrapePanel
              name="A · created on the first error"
              sub='http_requests_total{status="500"}'
              samples={LAZY}
              shown={step >= 2 ? LAZY.length : 0}
              step={step}
              overlay={step === 0 ? 'no series yet' : step === 1 ? 'created at 1 · not scraped yet' : undefined}
              result={
                step === 3 && (
                  <>
                    <Chip tone="bad" solid>
                      increase() = 0
                    </Chip>
                    the alert never fires
                  </>
                )
              }
            />
            <ScrapePanel
              name="B · created at 0 on startup"
              sub='http_requests_total{status="500"}'
              samples={EAGER}
              shown={step >= 2 ? EAGER.length : 4}
              step={step}
              result={
                step === 3 && (
                  <>
                    <Chip tone="ok" solid>
                      increase() ≈ 1
                    </Chip>
                    the alert fires
                  </>
                )
              }
            />
          </div>
          <motion.div
            initial={false}
            animate={{ opacity: step === 3 ? 1 : 0 }}
            transition={{ duration: 0.3 }}
            className="mt-4 text-center font-mono text-[12px] text-ink-2 [overflow-wrap:anywhere]"
          >
            {'alert: increase(http_requests_total{status="500"}[5m]) > 0'}
          </motion.div>
        </div>
      )}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 3: poke the app, then read /metrics                          */
/* ------------------------------------------------------------------ */

type RouteFrom = 'template' | 'path';

interface Series {
  method: string;
  route: string;
  status: number;
  count: number;
}

interface AppState {
  series: Series[];
  looked: boolean;
  flooded: boolean;
}

const START: AppState = { series: [], looked: false, flooded: false };

/** Lines per method + route in the histogram: 6 buckets, "+Inf", _sum and _count. */
const HISTOGRAM_LINES = 9;

type Hit = Omit<Series, 'count'>;

function record(series: Series[], hits: Hit[]): Series[] {
  const out = series.map((s) => ({ ...s }));
  const at = new Map(out.map((s, i) => [`${s.method} ${s.route} ${s.status}`, i]));
  for (const h of hits) {
    const key = `${h.method} ${h.route} ${h.status}`;
    const i = at.get(key);
    if (i === undefined) {
      at.set(key, out.length);
      out.push({ ...h, count: 1 });
    } else {
      out[i].count += 1;
    }
  }
  return out;
}

const routePairs = (series: Series[]) => new Set(series.map((s) => `${s.method} ${s.route}`)).size;
const allSeries = (series: Series[]) => series.length + routePairs(series) * HISTOGRAM_LINES;

const seriesLine = (s: Series) =>
  `http_requests_total{method="${s.method}",route="${s.route}",status="${s.status}"} ${s.count}`;

const HOST = '(?:http://)?localhost:8080';
const exact = (body: string) => new RegExp(`^${body}$`);

const PROCESS_LINES = [
  'process_cpu_user_seconds_total 0.412345',
  'process_cpu_system_seconds_total 0.087211',
  'process_cpu_seconds_total 0.499556',
  'process_start_time_seconds 1797067801',
  'process_resident_memory_bytes 61407232',
  'process_virtual_memory_bytes 1129009152',
  'process_heap_bytes 79474688',
  'process_open_fds 23',
  'process_max_fds 1048576',
];

function appCommands(from: RouteFrom): TermCommand<AppState>[] {
  const label = (template: string, path: string) => (from === 'template' ? template : path);
  return [
    {
      cmd: 'curl -s localhost:8080/orders/42',
      match: (t) => exact(`curl -s ${HOST}/orders/[^/\\s|]+`).test(t),
      run: (s, t) => {
        const id = t.slice(t.indexOf('/orders/') + 8);
        const found = /^\d{1,7}$/.test(id);
        return {
          out: found ? `{"id":${Number(id)},"status":"shipped"}` : '{"error":"order not found"}',
          state: {
            ...s,
            series: record(s.series, [
              { method: 'GET', route: label('/orders/:id', `/orders/${id}`), status: found ? 200 : 404 },
            ]),
          },
        };
      },
      when: (s) => !s.flooded,
    },
    {
      cmd: 'curl -s -X POST localhost:8080/checkout',
      match: (t) => exact(`curl (?:-s -X POST|-X POST -s) ${HOST}/checkout`).test(t),
      run: (s) => ({
        out: '{"error":"payment provider timed out"}',
        state: { ...s, series: record(s.series, [{ method: 'POST', route: '/checkout', status: 500 }]) },
      }),
      when: (s) => !s.flooded,
    },
    {
      cmd: 'curl -s localhost:8080/wp-login.php',
      match: (t) => {
        const m = t.match(exact(`curl -s ${HOST}(/[^\\s|]*)`));
        return !!m && !/^\/(?:metrics|orders\/.+)$/.test(m[1]);
      },
      run: (s, t) => {
        const path = t.slice(t.indexOf('8080') + 4) || '/';
        return {
          out: '{"error":"not found"}',
          state: { ...s, series: record(s.series, [{ method: 'GET', route: label('unmatched', path), status: 404 }]) },
        };
      },
      when: (s) => !s.flooded,
    },
    {
      cmd: 'curl -s localhost:8080/metrics | grep http_requests_total',
      match: (t) => exact(`curl -s ${HOST}/metrics \\| grep ['"]?http_requests_total['"]?`).test(t),
      run: (s) => ({
        out: ['# HELP http_requests_total Requests handled.', '# TYPE http_requests_total counter', ...s.series.map(seriesLine)],
        state: { ...s, looked: true },
      }),
      when: (s) => s.series.length > 0 && !s.flooded,
    },
    {
      cmd: 'seq 1000 | xargs -I{} curl -s -o /dev/null localhost:8080/orders/{}',
      run: (s) => ({
        state: {
          ...s,
          flooded: true,
          series: record(
            s.series,
            Array.from({ length: 1000 }, (_, i) => ({
              method: 'GET',
              route: label('/orders/:id', `/orders/${i + 1}`),
              status: 200,
            })),
          ),
        },
      }),
      when: (s) => s.looked && !s.flooded,
    },
    {
      cmd: "curl -s localhost:8080/metrics | grep -c '^http_request'",
      match: (t) => exact(`curl -s ${HOST}/metrics \\| grep -c ['"]?\\^http_request['"]?`).test(t),
      run: (s) => ({ out: String(allSeries(s.series)), state: { ...s, looked: true } }),
      when: (s) => s.flooded,
    },
    {
      cmd: 'curl -s localhost:8080/metrics | grep ^process_',
      match: (t) => exact(`curl -s ${HOST}/metrics \\| grep ['"]?\\^process_['"]?`).test(t),
      run: () => ({ out: PROCESS_LINES }),
      when: (s) => s.looked,
    },
  ];
}

const statusTone = (status: number): Tone => (status >= 500 ? 'bad' : status >= 400 ? 'warn' : 'ok');

function RegistryScene({ state, from }: { state: AppState; from: RouteFrom }) {
  const { series, flooded } = state;
  const visible = series.slice(0, 5);
  const more = series.length - visible.length;
  const total = allSeries(series);

  let story: React.ReactNode;
  if (series.length === 0) {
    story = (
      <>
        No requests yet, so the counter has no series: <code>/metrics</code> shows only its HELP and TYPE lines.
      </>
    );
  } else if (!flooded) {
    story =
      from === 'template' ? (
        <>
          Each new mix of method, route and status becomes a series. Order 42 and order 43 share one:{' '}
          <code>route="/orders/:id"</code>.
        </>
      ) : (
        <>
          Each URL becomes a series of its own, like <code>route="/orders/42"</code>. Harmless for a few requests. Read{' '}
          <code>/metrics</code>, then fetch a thousand orders.
        </>
      );
  } else {
    story =
      from === 'template' ? (
        <>A thousand more requests, and still the same few series: only the numbers went up.</>
      ) : (
        <>
          One series per order ID, and {HISTOGRAM_LINES} more for each in the histogram: {fmtInt(total)} series after one
          loop, and every new order adds {HISTOGRAM_LINES + 1} more.
        </>
      );
  }

  return (
    <div className="min-w-0">
      <div className="rounded-2xl border border-line-2 bg-surface p-3">
        <div className="mb-2 truncate font-mono text-[11px] text-ink-3">http_requests_total · in the app’s memory</div>
        {series.length === 0 ? (
          <div className="rounded-xl border border-dashed border-line-2 px-3 py-5 text-center text-[12.5px] text-ink-3">
            no series yet
          </div>
        ) : (
          <div className="grid gap-1">
            {visible.map((s) => (
              <motion.div
                layout
                key={`${s.method} ${s.route} ${s.status}`}
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex items-center gap-2 rounded-lg border border-line bg-surface-2/60 px-2.5 py-1.5 font-mono text-[11.5px]"
              >
                <span className="w-9 shrink-0 text-ink-3">{s.method}</span>
                <span className="min-w-0 flex-1 truncate text-ink">{s.route}</span>
                <Chip tone={statusTone(s.status)}>{s.status}</Chip>
                <span className="tabular w-12 shrink-0 text-right text-ink">{fmtInt(s.count)}</span>
              </motion.div>
            ))}
            {more > 0 && (
              <div className="px-2.5 pt-1 font-mono text-[11.5px] font-medium text-bad">+ {fmtInt(more)} more series</div>
            )}
          </div>
        )}
      </div>
      <div className="mt-4 grid grid-cols-2 gap-4">
        <Stat size="sm" value={fmtInt(series.length)} label="series in the counter" tone={series.length > 100 ? 'bad' : 'neutral'} />
        <Stat
          size="sm"
          value={fmtInt(total)}
          label="series in all, with the histogram"
          tone={total > 1000 ? 'bad' : 'neutral'}
        />
      </div>
      <SceneLabel className="!text-[14px]">{story}</SceneLabel>
    </div>
  );
}

function LabelLab() {
  const [from, setFrom] = useState<RouteFrom>('template');
  const [app, setApp] = useState<AppState>(START);
  const [session, setSession] = useState(0);

  const restart = (next: RouteFrom) => {
    setFrom(next);
    setApp(START);
    setSession((n) => n + 1);
  };

  return (
    <Figure
      title="Poke the app, then read /metrics"
      kind="live"
      onReset={() => restart('template')}
      controls={
        <Controls>
          <Segmented
            label="The route label holds"
            value={from}
            onChange={restart}
            options={[
              { value: 'template', label: 'the route template' },
              { value: 'path', label: 'the raw URL path' },
            ]}
          />
        </Controls>
      }
    >
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <Terminal
          key={`${from}-${session}`}
          title="bash"
          commands={appCommands(from)}
          state={app}
          onState={setApp}
          height={300}
          intro={[
            `# The checkout app on :8080 labels each request with route = ${
              from === 'template' ? 'req.baseUrl + req.route.path' : 'req.path'
            }.`,
          ]}
        />
        <RegistryScene state={app} from={from} />
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* The lesson                                                          */
/* ------------------------------------------------------------------ */

const NODE_DIFF = `  const client = require('prom-client');
+ client.collectDefaultMetrics();   // process_* and nodejs_* metrics

  const requests = new client.Counter({
    name: 'http_requests_total',
    help: 'Requests handled.',
-   labelNames: ['method', 'status'],
+   labelNames: ['method', 'route', 'status'],
  });
  const latency = new client.Histogram({
    name: 'http_request_duration_seconds',
    help: 'Time spent handling a request.',
+   labelNames: ['method', 'route'],
    buckets: [0.05, 0.1, 0.25, 0.5, 1, 2.5],
  });

  app.use((req, res, next) => {
    const stopTimer = latency.startTimer();
    res.on('finish', () => {
-     stopTimer();
-     requests.inc({ method: req.method, status: res.statusCode });
+     // the template, '/orders/:id', not the path, '/orders/42'
+     const route = req.route ? req.baseUrl + req.route.path : 'unmatched';
+     stopTimer({ method: req.method, route });
+     requests.inc({ method: req.method, route, status: res.statusCode });
    });
    next();
  });`;

const FLASK = `import time
from flask import Flask, g, request
from prometheus_client import Counter, Histogram, make_wsgi_app
from werkzeug.middleware.dispatcher import DispatcherMiddleware

app = Flask(__name__)
REQUESTS = Counter("http_requests_total", "Requests handled.", ["method", "route", "status"])
LATENCY = Histogram("http_request_duration_seconds", "Time spent handling a request.",
                    ["method", "route"], buckets=[0.05, 0.1, 0.25, 0.5, 1, 2.5])

@app.before_request
def start_timer():
    g.start = time.perf_counter()

@app.after_request
def record(response):
    # '/orders/<int:order_id>', not '/orders/42'
    route = request.url_rule.rule if request.url_rule else "unmatched"
    LATENCY.labels(request.method, route).observe(time.perf_counter() - g.start)
    REQUESTS.labels(request.method, route, response.status_code).inc()
    return response

# serve /metrics from the same app
app.wsgi_app = DispatcherMiddleware(app.wsgi_app, {"/metrics": make_wsgi_app()})`;

const RED_QUERIES = `# Rate: requests per second, per route
sum by (route) (rate(http_requests_total[5m]))

# Errors: the share of requests that failed with a 5xx
sum(rate(http_requests_total{status=~"5.."}[5m])) / sum(rate(http_requests_total[5m]))

# Duration: 99th-percentile latency, in seconds
histogram_quantile(0.99, sum by (le) (rate(http_request_duration_seconds_bucket[5m])))`;

const LINT = `$ curl -s localhost:8080/metrics | promtool check metrics
checkout_latency_ms metric names should not contain abbreviated units
orders_placed counter metrics should have "_total" suffix
upload_size_megabytes use base unit "bytes" instead of "megabytes"`;

export default function InstrumentingYourApp() {
  return (
    <>
      <Lead>
        Exporters cover software you didn’t write, like Linux or Postgres. For your own code, only you know what’s worth
        measuring, so you add the metrics yourself with a client library. A few small choices decide whether your
        dashboards answer questions or just burn memory: which metrics, what to call them, and which labels they get.
      </Lead>

      <h2>Metrics live in your process</h2>
      <p>
        A client library, such as <code>prometheus_client</code> for Python, <code>prom-client</code> for Node.js or{' '}
        <code>client_golang</code> for Go, keeps every metric in a{' '}
        <Term def="The client library’s in-memory list of every metric your app defined, with the current value of each series. The /metrics page is the registry printed as text.">
          registry
        </Term>{' '}
        inside your process. Counting a request changes a number in memory. Nothing is sent anywhere: when Prometheus
        scrapes <code>/metrics</code>, the library prints the registry as text.
      </p>

      <RegistryWalk />

      <p>
        Because an update is only a memory write, it is cheap enough to do on every request. And the registry is never
        empty: client libraries add <b>default metrics</b> for the process itself, such as CPU time, resident memory,
        open file descriptors and start time, plus runtime metrics like garbage collection, heap size or event-loop lag.
        The Python and Go clients add theirs automatically; in prom-client you call <code>collectDefaultMetrics()</code>.
        And <code>process_start_time_seconds</code> alone tells you when each instance last restarted.
      </p>

      <h2>Measure rate, errors and duration</h2>
      <p>
        Which metrics should you add? For anything that serves requests, start with three, often called the{' '}
        <b>RED method</b>:
      </p>
      <ul>
        <li>
          <b>Rate</b>: how many requests arrive per second.
        </li>
        <li>
          <b>Errors</b>: how many of them fail.
        </li>
        <li>
          <b>Duration</b>: how long they take.
        </li>
      </ul>
      <p>
        These are what your users feel, which makes them the symptoms worth alerting on. Two metrics cover all three: a
        counter with a <code>status</code> label gives the rate and the errors, and a histogram gives the duration. A
        worker that takes jobs off a queue gets the same three per job, plus a gauge of how many jobs are waiting.
      </p>
      <p>
        The metric types lesson wrote a small middleware with prom-client. A few changes turn it into RED
        instrumentation you can ship:
      </p>

      <CodeTabs
        tabs={[
          { label: 'Node.js: what changes', lang: 'diff', code: NODE_DIFF },
          { label: 'Python (Flask)', lang: 'python', code: FLASK, highlight: [7, 8, 9, 18] },
        ]}
      />

      <p>
        <code>collectDefaultMetrics()</code> adds the process metrics. The new <code>route</code> label says which
        endpoint a request hit, so one slow route can’t hide in the average. And <code>status</code> stays on the counter
        only: on the histogram it would multiply every bucket by every status code. That’s enough for all three RED
        graphs. The PromQL lesson, next, explains how these queries work:
      </p>

      <CodeBlock title="the three RED graphs" lang="promql" code={RED_QUERIES} />

      <p>
        One detail decides whether your error alerts work at all. A counter with labels has no series until its first
        increment, so the first failed checkout creates <code>{'http_requests_total{status="500"}'}</code> already at
        1. Watch what that does to a query:
      </p>

      <FirstErrorFigure />

      <Warning title="Create the series you alert on, at zero">
        When the app starts, create the label combinations you will alert on, so they exist at 0 before anything goes
        wrong. In Python, call <code>.labels(…)</code> without <code>.inc()</code>; in prom-client,{' '}
        <code>{"requests.inc({ method: 'POST', route: '/checkout', status: 500 }, 0)"}</code>; in Go,{' '}
        <code>WithLabelValues(…)</code>. A counter without labels starts at 0 on its own.
      </Warning>

      <h2>Name metrics in base units</h2>
      <p>
        Names are hard to change later, because dashboards, alerts and recording rules all refer to them. Prometheus has
        conventions for them, and following them makes your metrics read like everyone else’s:
      </p>
      <ul>
        <li>
          Lower case with underscores, starting with what the metric belongs to: <code>checkout_payments_total</code>.
        </li>
        <li>
          One base unit, spelled out at the end: <code>_seconds</code>, <code>_bytes</code>, or <code>_ratio</code> for
          a value from 0 to 1. Never milliseconds or megabytes: graphs can scale for display, but a query mixing units
          is silently wrong.
        </li>
        <li>
          <code>_total</code> at the end of every counter, and only on counters.
        </li>
      </ul>

      <Table
        head={['You want to know', 'Name it', 'Not']}
        highlightCol={1}
        rows={[
          ['How long requests take', <code>http_request_duration_seconds</code>, <code>http_request_latency_ms</code>],
          ['How much was uploaded', <code>upload_size_bytes</code>, <code>upload_size_megabytes</code>],
          ['How many jobs finished', <code>jobs_processed_total</code>, <code>jobs_processed</code>],
          ['How full a queue is', <code>queue_fill_ratio</code>, <code>queue_fill_percent</code>],
          [
            'When the last backup worked',
            <code>backup_last_success_timestamp_seconds</code>,
            <code>seconds_since_last_backup</code>,
          ],
        ]}
      />

      <p>
        The last row is a habit worth copying: export <i>when</i> something happened, not how long ago. The app sets a
        timestamp once, and <code>time() - backup_last_success_timestamp_seconds</code> gives the age in any query.
        Prometheus ships a linter for the rest, and you can point it at your own app:
      </p>

      <CodeBlock lang="bash" code={LINT} highlight={[1]} />

      <h2>Labels you could list by hand</h2>
      <p>
        The labels lesson showed what an unbounded label costs: every new value is a new series, and Prometheus pays for
        each one in memory. In your own code the trap is easy to walk into, because the raw request path looks like a
        perfectly good route label. Try both:
      </p>

      <LabelLab />

      <p>
        So label with the route template your framework already knows: <code>/orders/:id</code> in Express,{' '}
        <code>/orders/&lt;int:order_id&gt;</code> in Flask. Requests that matched no route, like bots probing for{' '}
        <code>/wp-login.php</code>, share one <code>unmatched</code> value, or every probe would add a series. The same
        goes for anything a user controls: user IDs, emails, search terms and full URLs belong in logs and traces. A
        quick test: if you couldn’t write every possible value of a label on a whiteboard, it shouldn’t be a label.
      </p>

      <Deeper title="When one app is several processes">
        <p>
          Many apps run as several processes: gunicorn workers for a Python app, a Node.js cluster. Each process has its
          own registry, and each scrape reaches whichever process takes the request, so it sees only that process’s
          counts. Counters seem to jump up and down, and <code>rate()</code> reads every drop as a restart.
        </p>
        <p>
          The Python client’s multiprocess mode fixes this: set <code>PROMETHEUS_MULTIPROC_DIR</code>, and every worker
          writes its numbers to files there that a <code>MultiProcessCollector</code> adds up on each scrape. In
          prom-client, an <code>AggregatorRegistry</code> in the primary process collects the workers’ metrics. Or run one
          process per container and let Prometheus scrape each one.
        </p>
      </Deeper>

      <InProduction title="Instrument the framework, not every service">
        Teams put this middleware in a shared library, or use an existing one, so every service exposes the same names and
        labels, and one dashboard and one set of alerts work for all of them. OpenTelemetry’s HTTP instrumentation does
        the same job: its <code>http.server.request.duration</code> histogram, measured in seconds, usually shows up in
        Prometheus as <code>http_server_request_duration_seconds</code>. Then you add by hand the few metrics only your
        code knows about, like orders placed or payments declined.
      </InProduction>

      <Quiz
        question="You want a checkout dashboard with request rate, error ratio and 99th-percentile latency. What is the least you need to add to the code?"
        options={[
          'A gauge holding the latest request’s latency, and a counter of errors',
          'A counter of requests with a status label, and a histogram of durations in seconds',
          'A summary of durations with a user_id label',
          'Three gauges the app updates every second with its own rate, error percentage and p99',
        ]}
        answer={1}
        explain="The counter gives the rate and, filtered by status, the errors. The histogram’s buckets give any percentile, and they add up across instances. A gauge only shows whatever the last request did, a user_id label makes a series per user, and percentiles worked out inside each process can’t be combined across instances."
      />

      <Takeaways
        items={[
          <>
            A client library keeps your metrics in a <b>registry</b> in process memory and prints it when Prometheus
            scrapes <code>/metrics</code>. Default process and runtime metrics come with it.
          </>,
          <>
            For <b>RED</b>, count requests with method, route and status labels, and time them with a histogram in
            seconds. Create the series you alert on at 0.
          </>,
          <>
            Name metrics in <b>base units</b> with the unit at the end and <code>_total</code> on counters, and only use
            labels whose values you could list by hand: the route template, never the raw path or a user ID.
          </>,
        ]}
      />
    </>
  );
}
