import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  CodeBlock,
  CodeCard,
  Controls,
  Deeper,
  Figure,
  InProduction,
  Insight,
  Lead,
  Meter,
  Quiz,
  SceneLabel,
  Segmented,
  Slider,
  Sparkline,
  Stat,
  Takeaways,
  Term,
  Warning,
  type Tone,
} from '../../../learn';
import { fmtBytes, fmtCompact, fmtInt } from '../figures/parts';

/* ------------------------------------------------------------------ */
/* Figure 1: one metric, many series                                   */
/* ------------------------------------------------------------------ */

const METHODS = ['GET', 'POST'];
const STATUSES = ['200', '404', '500'];
const INSTANCES = ['api-1', 'api-2', 'api-3'];

interface MultStep {
  methods: boolean;
  statuses: boolean;
  instances: boolean;
  /** The one series spelled out under the grid (in steps 0–3). */
  example: { instance?: string; method?: string; status?: string };
  select?: boolean;
}

const MULT: MultStep[] = [
  { methods: false, statuses: false, instances: false, example: {} },
  { methods: true, statuses: false, instances: false, example: { method: 'POST' } },
  { methods: true, statuses: true, instances: false, example: { method: 'POST', status: '500' } },
  { methods: true, statuses: true, instances: true, example: { instance: 'api-2', method: 'POST', status: '500' } },
  { methods: true, statuses: true, instances: true, example: {}, select: true },
];

const multSteps = [
  <>
    With no labels, <code>http_requests_total</code> is <b>one</b> series: one list of samples, one line on a graph.
  </>,
  <>
    Add a <code>method</code> label with the values GET and POST. Each value gets its own series: now <b>2</b>.
  </>,
  <>
    Add <code>status</code> with 200, 404 and 500. Every method meets every status: 2 × 3 = <b>6</b> series.
  </>,
  <>
    Run the app on <b>3 servers</b> and Prometheus adds <code>instance</code>: 2 × 3 × 3 = <b>18</b> series from one
    metric name.
  </>,
  <>
    That’s what labels are for: <code>{'{status="500"}'}</code> picks out exactly the <b>6</b> series of failed requests,
    across every method and server.
  </>,
];

function wiggle(key: string) {
  let h = 0;
  for (const c of key) h = (h * 31 + c.charCodeAt(0)) % 997;
  return Array.from({ length: 9 }, (_, i) => 5 + 2.4 * Math.sin(i * 0.9 + h) + 1.3 * Math.sin(i * 2.1 + h / 3));
}

function Tile({ id, focus, dim, big = false }: { id: string; focus: boolean; dim: boolean; big?: boolean }) {
  const tone: Tone = focus ? 'accent' : 'neutral';
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.6 }}
      animate={{ opacity: dim ? 0.28 : 1, scale: focus ? 1.06 : 1 }}
      transition={{ type: 'spring', stiffness: 320, damping: 24 }}
      className={[
        'grid place-items-center rounded-lg border transition-colors duration-300',
        big ? 'h-14 w-24' : 'h-9 w-12',
        focus ? 'border-accent-line bg-accent-soft shadow-[0_0_0_3px_var(--accent-soft)]' : 'border-line-2 bg-surface',
      ].join(' ')}
    >
      <Sparkline points={wiggle(id)} width={big ? 64 : 32} height={big ? 26 : 16} tone={tone} />
    </motion.div>
  );
}

function SeriesGrid({ s, instance }: { s: MultStep; instance?: string }) {
  const rows = s.methods ? METHODS : [undefined];
  const cols = s.statuses ? STATUSES : [undefined];
  const isFocus = (m?: string, st?: string) =>
    s.select
      ? st === '500'
      : (s.example.instance ?? undefined) === instance && s.example.method === m && s.example.status === st;
  const big = !s.methods && !s.statuses;
  return (
    <div className="flex flex-col items-center gap-1.5">
      {instance && <span className="font-mono text-[10.5px] text-ink-3">instance="{instance}:8080"</span>}
      <div
        className="grid items-center gap-1.5"
        style={{ gridTemplateColumns: `${s.methods ? '40px ' : ''}repeat(${cols.length}, auto)` }}
      >
        {s.statuses && (
          <>
            {s.methods && <span />}
            {cols.map((c) => (
              <span key={c} className="text-center font-mono text-[10.5px] text-ink-3">
                {c}
              </span>
            ))}
          </>
        )}
        {rows.map((m) => (
          <React.Fragment key={m ?? 'all'}>
            {s.methods && <span className="pr-1 text-right font-mono text-[10.5px] text-ink-3">{m}</span>}
            {cols.map((c) => {
              const id = `${instance ?? '-'}/${m ?? '-'}/${c ?? '-'}`;
              const focus = isFocus(m, c);
              return <Tile key={id} id={id} focus={focus} dim={!!s.select && !focus} big={big} />;
            })}
          </React.Fragment>
        ))}
      </div>
    </div>
  );
}

function exampleSeries(s: MultStep) {
  if (s.select) return 'http_requests_total{status="500"}';
  const parts: string[] = [];
  if (s.example.instance) parts.push(`instance="${s.example.instance}:8080"`);
  if (s.example.method) parts.push(`method="${s.example.method}"`);
  if (s.example.status) parts.push(`status="${s.example.status}"`);
  return parts.length ? `http_requests_total{${parts.join(', ')}}` : 'http_requests_total';
}

const FORMULA = [
  'no labels',
  '2 methods',
  '2 methods × 3 statuses',
  '2 methods × 3 statuses × 3 instances',
  '{status="500"} matches 6 of 18',
];
const COUNTS = [1, 2, 6, 18, 18];

function SeriesMultiply() {
  return (
    <Figure title="One metric, many series" steps={multSteps}>
      {(step) => {
        const s = MULT[step];
        return (
          <div className="mx-auto grid max-w-[820px] gap-7">
            <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
              <Stat size="lg" value={COUNTS[step]} label={step === 0 ? 'series' : 'series in total'} tone="accent" />
              <span className="font-mono text-[12.5px] text-ink-3">{FORMULA[step]}</span>
            </div>
            <div className="flex min-h-[140px] flex-wrap items-center justify-center gap-x-8 gap-y-5">
              {s.instances ? (
                INSTANCES.map((inst) => <SeriesGrid key={inst} s={s} instance={inst} />)
              ) : (
                <SeriesGrid s={s} />
              )}
            </div>
            <div>
              <div className="mb-1.5 font-mono text-[10.5px] uppercase tracking-[0.08em] text-ink-3">
                {s.select ? 'a selector' : 'the highlighted series'}
              </div>
              <CodeCard lang="promql" code={exampleSeries(s)} highlight={[1]} />
            </div>
          </div>
        );
      }}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 2: the cardinality calculator                                */
/* ------------------------------------------------------------------ */

const BYTES_PER_SERIES = 4096; // rough: a few KB of memory per active series
const USERS = [
  { value: 1, label: 'Off' },
  { value: 1000, label: '1,000 users' },
  { value: 100000, label: '100,000 users' },
];

function Factor({ n, what, tone = 'neutral' }: { n: number; what: string; tone?: 'neutral' | 'bad' }) {
  return (
    <motion.span
      layout
      initial={{ opacity: 0, scale: 0.85 }}
      animate={{ opacity: 1, scale: 1 }}
      className={[
        'inline-flex items-baseline gap-1.5 rounded-xl border px-2.5 py-1.5',
        tone === 'bad' ? 'border-bad-line bg-bad-soft text-bad' : 'border-line-2 bg-surface text-ink',
      ].join(' ')}
    >
      <span className="tabular font-mono text-[14px] font-semibold">{fmtInt(n)}</span>
      <span className={`text-[12px] ${tone === 'bad' ? '' : 'text-ink-3'}`}>{what}</span>
    </motion.span>
  );
}

function CardinalityLab() {
  const [methods, setMethods] = useState(4);
  const [statuses, setStatuses] = useState(5);
  const [routes, setRoutes] = useState(20);
  const [servers, setServers] = useState(10);
  const [users, setUsers] = useState(1);

  const series = methods * statuses * routes * servers * users;
  const memory = series * BYTES_PER_SERIES;
  const zone: Tone = series >= 10_000_000 ? 'bad' : series >= 1_000_000 ? 'warn' : 'ok';
  // Log scale from 100 to 1 billion.
  const meterValue = Math.max(0, Math.log10(series) - 2);

  const verdict =
    series >= 10_000_000 ? (
      <>
        <b>Beyond one server.</b> This is how a single label takes a Prometheus down: memory runs out, it restarts, and
        replaying the data runs it out again.
      </>
    ) : series >= 1_000_000 ? (
      <>
        <b>Heavy.</b> This one metric needs gigabytes of memory on its own. A few more like it and Prometheus runs out.
      </>
    ) : series >= 100_000 ? (
      <>
        <b>Fine for one server,</b> but remember this is a single metric. A real Prometheus holds hundreds of them.
      </>
    ) : (
      <>
        <b>Comfortable.</b> Prometheus handles this without noticing. Small, fixed sets of label values are what labels are
        for.
      </>
    );

  return (
    <Figure
      title="How many series does one metric cost?"
      kind="play"
      onReset={() => {
        setMethods(4);
        setStatuses(5);
        setRoutes(20);
        setServers(10);
        setUsers(1);
      }}
      controls={
        <div className="grid gap-5">
          <Controls>
            <Slider label="HTTP methods" value={methods} min={1} max={6} onChange={setMethods} />
            <Slider label="Status codes" value={statuses} min={1} max={10} onChange={setStatuses} />
            <Slider label="Routes" hint="like /orders/:id" value={routes} min={1} max={50} onChange={setRoutes} />
            <Slider label="Servers (instances)" value={servers} min={1} max={50} onChange={setServers} />
          </Controls>
          <Controls>
            <Segmented label="Add a user_id label" options={USERS} value={users} onChange={setUsers} />
          </Controls>
        </div>
      }
    >
      <div className="mx-auto grid max-w-[820px] gap-6">
        <div className="flex flex-wrap items-center gap-2 text-ink-3">
          <span className="font-mono text-[12px] text-ink-2">http_requests_total:</span>
          <Factor n={methods} what="methods" />
          <span>×</span>
          <Factor n={statuses} what="statuses" />
          <span>×</span>
          <Factor n={routes} what="routes" />
          <span>×</span>
          <Factor n={servers} what="servers" />
          {users > 1 && (
            <>
              <span>×</span>
              <Factor n={users} what="users" tone="bad" />
            </>
          )}
        </div>

        <div className="grid items-end gap-6 sm:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,1fr)]">
          <Stat size="lg" value={fmtInt(series)} label="series, for this one metric" tone={zone} />
          <Stat value={fmtBytes(memory)} label="of memory, at ~4 KB per series" />
          <Stat value={`${fmtCompact(series / 15)}/s`} label="samples to store, scraping every 15 s" />
        </div>

        <div>
          <Meter
            label="Where that leaves one Prometheus server"
            value={meterValue}
            max={7}
            thresholds={{ warn: 4, bad: 5 }}
            format={() => (zone === 'bad' ? 'too much' : zone === 'warn' ? 'heavy' : 'fine')}
            height={10}
          />
          <div className="relative mt-1.5 h-4 font-mono text-[10px] text-ink-4">
            {[
              ['100', 0],
              ['10k', 2],
              ['1M', 4],
              ['10M', 5],
              ['1 bn', 7],
            ].map(([l, at]) => (
              <span
                key={l}
                className="absolute"
                style={{ left: `${((at as number) / 7) * 100}%`, transform: at === 0 ? 'none' : at === 7 ? 'translateX(-100%)' : 'translateX(-50%)' }}
              >
                {l}
              </span>
            ))}
          </div>
        </div>

        <SceneLabel className="!mt-0 min-h-[2.6em] !text-[14px]">{verdict}</SceneLabel>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* The lesson                                                          */
/* ------------------------------------------------------------------ */

const TWO_SERIES = `http_requests_total{instance="api-1:8080", job="api", method="GET", status="200"}
http_requests_total{instance="api-1:8080", job="api", method="GET", status="500"}`;

const FIND = `# how many series Prometheus holds right now
prometheus_tsdb_head_series

# the 10 metric names with the most series
topk(10, count by (__name__) ({__name__=~".+"}))

# how many different values does the route label have?
count(count by (route) (http_requests_total))`;

const GUARDRAILS = `scrape_configs:
  - job_name: api
    sample_limit: 50000          # fail the scrape if a target suddenly exposes more
    static_configs:
      - targets: ['api-1:8080', 'api-2:8080']
    metric_relabel_configs:
      - source_labels: [__name__]  # drop a metric nobody queries, before it is stored
        regex: http_request_size_bytes_bucket
        action: drop`;

export default function LabelsAndSeries() {
  return (
    <>
      <Lead>
        <code>http_requests_total</code> is not one line on a graph. It is a whole family of lines, one for every distinct
        combination of labels: every method, every status code, every server. Labels let you slice your data any way you
        like. They are also the easiest way to bring Prometheus to its knees.
      </Lead>

      <h2>A series is a name plus a set of labels</h2>
      <p>
        A <b>time series</b> is one stream of samples, identified by its metric name together with its exact set of label
        values. Change any label value and you have a different series. These two are as separate as two different metrics:
      </p>

      <CodeBlock title="two different series" lang="promql" code={TWO_SERIES} />

      <p>
        Under the hood the metric name is just another label, called <code>__name__</code>. So a series is simply a unique
        set of label pairs, and Prometheus keeps one list of samples for each. Labels are also what you query by:{' '}
        <code>{'{status="500"}'}</code> means “every series whose status label is 500”.
      </p>
      <p>
        Labels come from two places. Your code sets the ones that describe what happened, like <code>method</code> and{' '}
        <code>status</code>. Prometheus adds <code>job</code> and <code>instance</code> when it scrapes, so the same metric
        from two servers never collides.
      </p>

      <h2>How series multiply</h2>
      <p>
        Each label you add multiplies the number of series by the number of values it takes. Watch one metric grow as labels
        are added:
      </p>

      <SeriesMultiply />

      <p>
        This is the power of labels. The same metric can answer “errors per server”, “traffic per method” and “404s on
        POST” without you defining anything new, because the series already exist. A PromQL query only picks the series it
        needs and adds them up.
      </p>

      <Insight title="Put variety in labels, not in names">
        Don’t create <code>orders_eu_total</code> and <code>orders_us_total</code>. Create one metric,{' '}
        <code>orders_total</code>, with a <code>region</code> label. Then <code>sum(rate(orders_total[5m]))</code> gives the
        total, <code>{'{region="eu"}'}</code> picks one region, and a new region needs no new metric.
      </Insight>

      <h2>Cardinality: the bill for every label</h2>
      <p>
        The number of series is called{' '}
        <Term def="The number of distinct values something can take. For a metric: how many separate time series its label combinations produce.">
          cardinality
        </Term>
        . Every active series costs Prometheus memory, a few kilobytes as a rough rule of thumb, plus index space and disk.
        A label with a handful of values is nearly free. A label whose values never run out, such as user IDs, email
        addresses or request IDs, multiplies everything by thousands.
      </p>

      <CardinalityLab />

      <p>
        The total is a ceiling: in practice not every combination occurs. But ID labels get close to it over time, because
        every new user or request brings series of its own. That is why high cardinality is the most common way a
        Prometheus server runs out of memory.
      </p>

      <Warning title="Never put IDs in labels">
        User IDs, email addresses, request and trace IDs, session tokens, timestamps, raw error messages and full URL paths
        with IDs in them (<code>/orders/83921</code>) all have unbounded values. Each new value creates a new series that
        sits in memory for hours. Put that detail in logs and traces, and keep labels to small, fixed sets: method, status
        code, and the route template (<code>/orders/:id</code>) rather than the path.
      </Warning>

      <h2>Finding the series hogs</h2>
      <p>
        When memory climbs, find out which metrics own the most series. In the Prometheus web UI,{' '}
        <b>Status → TSDB Status</b> lists the biggest metrics and the labels with the most values. The same questions in
        PromQL:
      </p>

      <CodeBlock title="cardinality detective work" lang="promql" code={FIND} highlight={[5]} />

      <p>
        Two settings in the scrape config act as guardrails: <code>sample_limit</code> rejects a scrape that suddenly
        returns far more numbers than expected, and <code>metric_relabel_configs</code> can drop a metric, or a label, before
        it is ever stored.
      </p>

      <CodeBlock title="prometheus.yml" lang="yaml" code={GUARDRAILS} highlight={[3, 6, 7, 8, 9]} />

      <InProduction title="Budget series per team">
        Large organizations treat series like money. Each team gets a budget, dashboards track{' '}
        <code>prometheus_tsdb_head_series</code> per job, and a new label that adds a million series is caught in code
        review, not at 3 a.m. Prometheus’s own <code>/metrics</code> page is a good place to start watching.
      </InProduction>

      <Deeper title="Series churn: when labels change on their own">
        <p>
          In Kubernetes, every deploy replaces pods, and the new pods have new names and IP addresses. Their{' '}
          <code>pod</code> and <code>instance</code> labels change, so every series they expose starts over as a brand-new
          series while the old ones go quiet.
        </p>
        <p>
          Prometheus keeps both sets in memory until the old ones age out of its in-memory head block, a couple of hours
          later. Deploy a big service many times a day and this <b>churn</b> can cost as much memory as a high-cardinality
          label, even though no single moment has that many live targets.
        </p>
      </Deeper>

      <Quiz
        question="Your team adds a customer_id label to http_requests_total. You have 50,000 customers. What happens?"
        options={[
          'Nothing much: labels are free',
          'The series count can multiply by up to 50,000, and memory with it',
          'Prometheus merges series that share a metric name, so it stays the same',
          'Queries get faster, because the data is more specific',
        ]}
        answer={1}
        explain="Every unique label combination is its own series. A label with 50,000 values can multiply the series count by up to 50,000, and each series costs memory. This is exactly how Prometheus servers run out of RAM."
      />

      <Takeaways
        items={[
          <>
            A <b>series</b> is a metric name plus an exact set of label values. Change any value and you have a new series.
          </>,
          <>
            Series <b>multiply</b>: a metric can have as many series as the product of its labels’ value counts. That number
            is its cardinality.
          </>,
          <>
            Keep labels to <b>small, fixed sets</b>. Never use IDs, emails or raw URLs, and find hogs with{' '}
            <code>count by (__name__)</code> or the TSDB Status page.
          </>,
        ]}
      />
    </>
  );
}
