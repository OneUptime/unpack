import React, { useState } from 'react';
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  BellRing,
  Boxes,
  Calculator,
  CircleCheck,
  Database,
  Download,
  Flame,
  Inbox,
  Radar,
  Repeat,
  Server,
  ServerCrash,
} from 'lucide-react';
import {
  Analogy,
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
  Insight,
  KV,
  Lead,
  Node,
  Note,
  Quiz,
  Row,
  SceneLabel,
  SceneNote,
  Segmented,
  Stat,
  Takeaways,
  Term,
  Token,
} from '../../../learn';
import { SampleChart, fmtBytes, fmtInt } from '../figures/parts';

/* ------------------------------------------------------------------ */
/* Figure 1: push vs pull                                              */
/* ------------------------------------------------------------------ */

const APPS = ['api', 'checkout', 'worker'];

const pushPullSteps = [
  <>
    <b>Push</b>: each app sends its numbers to a collector whenever it likes. The collector just waits and takes whatever
    arrives.
  </>,
  <>
    <b>Pull</b>: Prometheus keeps a list of targets and fetches <code>/metrics</code> from each one every 15 seconds.{' '}
    <b>Prometheus</b> sets the pace.
  </>,
  <>
    Now <b>worker</b> crashes. The push collector just hears <b>silence</b>: down, or simply idle? Prometheus’s scrape{' '}
    <b>fails</b>, so it knows at once.
  </>,
];

function Side({ pull, step }: { pull: boolean; step: number }) {
  const crashed = step === 2;
  const focus = crashed || (pull ? step === 1 : step === 0);
  return (
    <Group
      label={pull ? 'Pull · Prometheus' : 'Push · a collector'}
      icon={pull ? ArrowDownToLine : ArrowUpFromLine}
      active={focus && !crashed}
      dim={!focus}
      dashed={false}
      className="w-full"
    >
      <div className="grid grid-cols-3 gap-2">
        {APPS.map((a, i) => {
          const down = crashed && i === 2;
          return (
            <Node
              key={a}
              stacked
              size="sm"
              icon={down ? ServerCrash : Server}
              label={a}
              tone={down ? 'bad' : 'neutral'}
              status={down ? 'bad' : 'ok'}
            />
          );
        })}
      </div>
      <div className="grid grid-cols-3">
        {APPS.map((a, i) => {
          const down = crashed && i === 2;
          return (
            <div key={a} className="flex justify-center py-1">
              <Arrow
                dir={pull ? 'up' : 'down'}
                length={44}
                flow={focus && !down}
                active={focus && !down}
                tone={down ? (pull ? 'bad' : 'muted') : undefined}
                dashed={down}
              />
            </div>
          );
        })}
      </div>
      <div className="flex justify-center">
        <Node
          icon={pull ? Flame : Inbox}
          label={pull ? 'Prometheus' : 'Collector'}
          sub={pull ? 'GET /metrics, every 15 s' : 'takes whatever arrives'}
          active={focus && !crashed}
          slot={crashed && pull ? <Token tone="bad">up = 0</Token> : undefined}
        />
      </div>
      <div className="mt-4 flex min-h-[46px] items-start justify-center">
        {crashed &&
          (pull ? (
            <SceneNote tone="bad">
              Scrape of worker failed, so Prometheus records <code>{'up{instance="worker"} 0'}</code>.
            </SceneNote>
          ) : (
            <SceneNote tone="warn">No data from worker. Crashed? Or just quiet?</SceneNote>
          ))}
      </div>
    </Group>
  );
}

function PushVsPull() {
  return (
    <Figure title="Push vs pull" kind="compare" steps={pushPullSteps}>
      {(step) => (
        <div className="mx-auto grid max-w-[780px] items-start gap-8 sm:grid-cols-2 sm:gap-6">
          <Side pull={false} step={step} />
          <Side pull step={step} />
        </div>
      )}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 2: one turn of the scrape loop                               */
/* ------------------------------------------------------------------ */

const LOOP = [
  { key: 'discover', label: 'Discover', icon: Radar },
  { key: 'scrape', label: 'Scrape', icon: Download },
  { key: 'store', label: 'Store', icon: Database },
  { key: 'evaluate', label: 'Evaluate', icon: Calculator },
  { key: 'alert', label: 'Alert', icon: BellRing },
];

const loopSteps = [
  <>
    <b>Discover.</b> Prometheus asks a source of truth, here the Kubernetes API, which targets exist. It finds three, and
    keeps checking as pods come and go.
  </>,
  <>
    <b>Scrape.</b> Each target gets its own timer. Every <b>15 s</b> Prometheus sends <code>GET /metrics</code> and reads
    the plain-text answer, giving up after a <b>10 s</b> timeout.
  </>,
  <>
    <b>Store.</b> Each line becomes a <b>sample</b> stamped with the scrape time. Prometheus adds <code>job</code> and{' '}
    <code>instance</code> labels, so you always know where a number came from.
  </>,
  <>
    <b>Evaluate.</b> On its own timer, Prometheus runs every <b>rule</b>, a PromQL query. This one looks for targets whose
    last scrape failed. Right now there are none.
  </>,
  <>
    <b>Alert.</b> A target stops answering, so <code>up == 0</code> becomes true. A minute later the alert <b>fires</b> and
    goes to <b>Alertmanager</b>. Then the loop repeats.
  </>,
];

function LoopStepper({ step }: { step: number }) {
  return (
    <div className="mx-auto flex w-full max-w-[620px] items-start">
      <div className="grid flex-1 grid-cols-5">
        {LOOP.map((s, i) => {
          const Icon = s.icon;
          const current = i === step;
          const done = i < step;
          return (
            <div key={s.key} className="relative flex flex-col items-center gap-1.5">
              {i > 0 && (
                <span
                  className={`absolute right-1/2 top-[16px] h-[2px] w-full -translate-y-1/2 transition-colors duration-300 ${i <= step ? 'bg-accent' : 'bg-line-2'}`}
                />
              )}
              <span
                className={[
                  'relative z-10 grid size-8 place-items-center rounded-full border transition-colors duration-300',
                  current
                    ? 'border-transparent bg-accent text-on-accent shadow-[0_0_0_4px_var(--accent-soft)]'
                    : done
                      ? 'border-accent-line bg-accent-soft text-accent-ink'
                      : 'border-line-2 bg-surface text-ink-3',
                ].join(' ')}
              >
                <Icon className="size-4" />
              </span>
              <span className={`text-[11.5px] font-medium ${current ? 'text-ink' : 'text-ink-3'}`}>{s.label}</span>
            </div>
          );
        })}
      </div>
      <span className="ml-1 mt-2 hidden items-center gap-1 font-mono text-[10.5px] text-ink-4 sm:inline-flex">
        <Repeat className="size-3.5" /> repeat
      </span>
    </div>
  );
}

const SCRAPED = `# TYPE http_requests_total counter
http_requests_total{status="200"} 10427
http_requests_total{status="500"} 12`;

const UP_RULE = `- alert: InstanceDown
  expr: up == 0
  for: 1m`;

function LoopDetail({ step }: { step: number }) {
  if (step === 0)
    return (
      <Row gap={4}>
        <Node icon={Boxes} label="Kubernetes API" sub="which pods exist?" />
        <Arrow label="3 targets" flow active />
        <div className="w-full max-w-[290px]">
          <div className="mb-1.5 font-mono text-[10.5px] uppercase tracking-[0.08em] text-ink-3">job → target</div>
          <KV
            rows={[
              ['checkout', '10.1.4.12:8080'],
              ['checkout', '10.1.4.13:8080'],
              ['node', '10.1.7.2:9100'],
            ]}
            highlight={[0, 1, 2]}
          />
        </div>
      </Row>
    );
  if (step === 1)
    return (
      <Row gap={4}>
        <Node icon={Flame} label="Prometheus" sub="every 15 s" active />
        <Arrow label="GET /metrics" flow active />
        <div className="w-full max-w-[340px]">
          <CodeCard title="10.1.4.12:8080/metrics" lang="promql" code={SCRAPED} highlight={[2]} />
        </div>
      </Row>
    );
  if (step === 2)
    return (
      <Row gap={4}>
        <div className="w-full max-w-[330px]">
          <CodeCard title="one scraped line" lang="promql" code={'http_requests_total{status="200"} 10427'} />
        </div>
        <Arrow label="label & stamp" flow active />
        <div className="w-full max-w-[290px]">
          <div className="mb-1.5 font-mono text-[10.5px] uppercase tracking-[0.08em] text-ink-3">stored series</div>
          <KV
            rows={[
              ['__name__', 'http_requests_total'],
              ['status', '200'],
              ['job', 'checkout'],
              ['instance', '10.1.4.12:8080'],
            ]}
            highlight={[2, 3]}
          />
          <div className="mt-2 flex flex-wrap gap-1.5">
            <Chip tone="accent" solid>
              12:00:15 → 10427
            </Chip>
            <Chip>also: up = 1</Chip>
          </div>
        </div>
      </Row>
    );
  if (step === 3)
    return (
      <Row gap={4}>
        <div className="w-full max-w-[250px]">
          <CodeCard title="alerts.yml" lang="yaml" code={UP_RULE} highlight={[2]} />
        </div>
        <Arrow label="every 15 s" flow active />
        <Node icon={CircleCheck} label="0 results" sub="every target is up" tone="ok" status="ok" />
      </Row>
    );
  return (
    <Row gap={4}>
      <Node icon={ServerCrash} label="10.1.7.2:9100" sub="no answer · up = 0" tone="bad" status="bad" />
      <Arrow label="firing" flow tone="bad" />
      <Node icon={BellRing} label="Alertmanager" sub="pages on-call" active slot={<Token tone="bad">InstanceDown</Token>} />
    </Row>
  );
}

function ScrapeLoop() {
  return (
    <Figure title="One turn of the scrape loop" steps={loopSteps}>
      {(step) => (
        <div className="grid gap-9">
          <LoopStepper step={step} />
          <div className="flex min-h-[210px] items-center justify-center">
            <LoopDetail step={step} />
          </div>
        </div>
      )}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 3: the scrape interval                                       */
/* ------------------------------------------------------------------ */

const SPAN = 600; // ten minutes, in seconds
const SPIKE_START = 362;
const SPIKE_END = 384;

/** Memory in use (MB): about 620 MB, plus a 22-second spike at 12:06:02. */
function memoryAt(t: number) {
  const base = 620 + 28 * Math.sin(t / 47) + 9 * Math.sin(t / 7.3);
  const peak = 1720 + 20 * Math.sin(t);
  if (t <= SPIKE_START - 2 || t >= SPIKE_END + 2) return base;
  if (t < SPIKE_START) return base + (peak - base) * ((t - (SPIKE_START - 2)) / 2);
  if (t > SPIKE_END) return base + (peak - base) * (1 - (t - SPIKE_END) / 2);
  return peak;
}

const TRUTH = Array.from({ length: SPAN + 1 }, (_, t) => memoryAt(t));
const INTERVALS = [5, 15, 30, 60, 120];
const SERIES_COUNT = 10_000;
const RETENTION_DAYS = 15;

function intervalLabel(s: number) {
  return s < 60 ? `${s} s` : `${s / 60} min`;
}

function ScrapeIntervalLab() {
  const [every, setEvery] = useState(15);
  const samples = Array.from({ length: SPAN / every + 1 }, (_, k) => ({ x: (k * every) / SPAN, v: memoryAt(k * every) }));
  const inSpike = samples.filter((s) => s.v > 1200);
  const caught = inSpike.length > 0;
  const perDay = 86400 / every;
  const disk = SERIES_COUNT * perDay * RETENTION_DAYS * 1.5;

  const verdict: Record<number, React.ReactNode> = {
    5: (
      <>
        Every 5 s, the spike is drawn in detail, but you store <b>three times</b> as much as at 15 s.
      </>
    ),
    15: (
      <>
        Every 15 s, the 12:06:15 scrape lands inside the spike. Prometheus sees it, if only in <b>one sample</b>.
      </>
    ),
    30: (
      <>
        Every 30 s, the scrapes at 12:06:00 and 12:06:30 <b>both miss</b> the spike. On the graph, nothing happened.
      </>
    ),
    60: (
      <>
        Every minute, the spike is <b>invisible</b>. If this process had been killed for using too much memory, the graph
        could not explain why.
      </>
    ),
    120: (
      <>
        Every 2 minutes, you store very little and see only the <b>slow trend</b>. Fine for disk usage, useless for spikes.
      </>
    ),
  };

  return (
    <Figure
      title="How often should Prometheus scrape?"
      kind="play"
      controls={
        <Controls>
          <Segmented
            label="Scrape every"
            options={INTERVALS.map((v) => ({ value: v, label: intervalLabel(v) }))}
            value={every}
            onChange={setEvery}
          />
        </Controls>
      }
    >
      <div className="mx-auto grid max-w-[820px] gap-5">
        <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-2">
          <span className="font-mono text-[12px] text-ink-2">process_resident_memory_bytes · a gauge</span>
          <span className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[12px] text-ink-3">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-5 border-t-[1.5px] border-dashed border-ink-4" /> what really happened
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-accent" /> what Prometheus stored
            </span>
          </span>
        </div>
        <SampleChart
          samples={samples}
          truth={TRUTH}
          yMax={2000}
          yTicks={[0, 1000, 2000]}
          yFormat={(v) => (v === 0 ? '0' : `${v / 1000} GB`)}
          height={210}
          xLabels={['12:00', '12:02', '12:04', '12:06', '12:08', '12:10']}
        />
        <div className="grid grid-cols-1 gap-5 border-t border-line pt-5 sm:grid-cols-3">
          <Stat size="sm" value={fmtInt(perDay)} label="samples per series, per day" />
          <Stat size="sm" value={fmtBytes(disk)} label="disk for 10,000 series over 15 days" />
          <Stat
            size="sm"
            value={caught ? 'seen' : 'missed'}
            tone={caught ? 'ok' : 'bad'}
            label={
              caught
                ? `the 22-second spike, in ${inSpike.length} ${inSpike.length === 1 ? 'sample' : 'samples'}`
                : 'the 22-second spike fell between two scrapes'
            }
          />
        </div>
        <SceneLabel className="!mt-0 min-h-[2.6em] !text-[14px]">{verdict[every]}</SceneLabel>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* The lesson                                                          */
/* ------------------------------------------------------------------ */

const EXPOSITION = `# HELP http_requests_total Total HTTP requests handled.
# TYPE http_requests_total counter
http_requests_total{method="GET",status="200"} 10427
http_requests_total{method="GET",status="500"} 12
http_requests_total{method="POST",status="200"} 3214
# HELP process_resident_memory_bytes Memory in use, in bytes.
# TYPE process_resident_memory_bytes gauge
process_resident_memory_bytes 7.1958528e+07`;

const CONFIG_STATIC = `global:
  scrape_interval: 15s       # how often to scrape every target
  evaluation_interval: 15s   # how often to run rules

rule_files:
  - alerts.yml

alerting:
  alertmanagers:
    - static_configs:
        - targets: ['alertmanager:9093']

scrape_configs:
  - job_name: checkout
    static_configs:
      - targets: ['checkout-1:8080', 'checkout-2:8080']
  - job_name: node
    static_configs:
      - targets: ['web-1:9100', 'web-2:9100']`;

const CONFIG_K8S = `scrape_configs:
  - job_name: kubernetes-pods
    kubernetes_sd_configs:
      - role: pod        # one target per container port of every pod
    relabel_configs:
      # keep only pods annotated with prometheus.io/scrape: "true"
      - source_labels: [__meta_kubernetes_pod_annotation_prometheus_io_scrape]
        action: keep
        regex: "true"`;

const UP_RESULT = `up{instance="checkout-1:8080", job="checkout"}   1
up{instance="checkout-2:8080", job="checkout"}   0
up{instance="web-1:9100", job="node"}            1
up{instance="web-2:9100", job="node"}            1`;

export default function HowPrometheusWorks() {
  return (
    <>
      <Lead>
        Most monitoring tools wait for your apps to send them data. Prometheus goes and gets it. Every few seconds it visits
        each of your services, reads a page of plain-text numbers, and writes each one down with a timestamp. That one
        choice, <b>pull instead of push</b>, explains most of how Prometheus behaves.
      </Lead>

      <h2>Pull, not push</h2>
      <p>
        There are two ways to get numbers out of a running program. In the <b>push</b> model, each program sends its numbers
        to a central collector whenever it likes. In the <b>pull</b> model, which Prometheus uses, the central server keeps a
        list of programs and fetches the numbers from each one on a fixed schedule. Prometheus calls each program a{' '}
        <b>target</b> and each fetch a <b>scrape</b>.
      </p>

      <PushVsPull />

      <p>Pulling sounds like a small detail, but it buys a lot:</p>
      <ul>
        <li>
          <b>Prometheus sets the pace.</b> A buggy app can’t flood it with data, and you change how often everything is
          measured in one place.
        </li>
        <li>
          <b>A failed scrape is a signal.</b> If a target doesn’t answer, Prometheus knows it is down, or at least
          unreachable.
        </li>
        <li>
          <b>You can see exactly what Prometheus sees.</b> Open a target’s <code>/metrics</code> page in a browser, or{' '}
          <code>curl</code> it. No special client needed.
        </li>
        <li>
          <b>Apps don’t need to know where Prometheus is.</b> They serve a page; whoever is allowed can read it.
        </li>
      </ul>
      <p>
        The catch: Prometheus must be able to reach every target over the network, and a job that runs for ten seconds and
        exits may be gone before anyone scrapes it. For those short batch jobs there is the{' '}
        <Term def="A small service that holds metrics pushed by short-lived batch jobs, so Prometheus can scrape them after the job has exited.">
          Pushgateway
        </Term>
        : the job pushes its final numbers there, and Prometheus scrapes the Pushgateway.
      </p>

      <Analogy title="A nurse doing rounds">
        Prometheus works like a nurse on a hospital ward. Every hour she visits each bed and writes down pulse and temperature.
        If a bed is empty, she notices straight away. Push is like asking patients to phone the desk with their own readings:
        a quiet phone could mean everyone is fine, or that someone can no longer call.
      </Analogy>

      <h2>What’s on a /metrics page?</h2>
      <p>
        A target is anything that serves its numbers over HTTP, usually at the path <code>/metrics</code>. Your own code can
        do this with a Prometheus{' '}
        <Term def="A library for your programming language that keeps metrics in memory and serves them on /metrics in Prometheus’s text format.">
          client library
        </Term>{' '}
        in a few lines. For software you can’t change, such as Linux itself, databases or load balancers, there are{' '}
        <b>exporters</b>: small programs that read the numbers and serve them in Prometheus’s format.{' '}
        <code>node_exporter</code>, for example, publishes a Linux machine’s CPU, memory, disk and network figures on port
        9100.
      </p>
      <p>Here is a trimmed-down page. It really is just text:</p>

      <CodeBlock title="curl http://checkout-1:8080/metrics" lang="promql" code={EXPOSITION} highlight={[3]} />

      <ul>
        <li>
          <code># HELP</code> describes the metric in plain words, and <code># TYPE</code> says what kind of number it is:
          counter, gauge, histogram or summary (that’s the next lesson).
        </li>
        <li>
          Every other line is one number: a <b>metric name</b>, optional <b>labels</b> in curly braces that say which one,
          and the <b>current value</b>.
        </li>
        <li>
          The page holds only the latest values. <b>History is Prometheus’s job</b>: it remembers what it saw at every
          scrape.
        </li>
      </ul>

      <h2>The scrape loop, one turn at a time</h2>
      <p>
        Prometheus spends its whole life repeating the same few steps. Step through one turn of the loop, from finding
        targets to waking someone up:
      </p>

      <ScrapeLoop />

      <p>All of it is driven by one configuration file. The first version lists targets by hand; the second lets Kubernetes tell Prometheus what to scrape:</p>

      <CodeTabs
        tabs={[
          { label: 'prometheus.yml', lang: 'yaml', code: CONFIG_STATIC, highlight: [2, 3] },
          { label: 'with Kubernetes discovery', lang: 'yaml', code: CONFIG_K8S, highlight: [3, 4] },
        ]}
      />

      <InProduction title="Nobody lists targets by hand">
        In Kubernetes, Prometheus watches the API for pods, services and endpoints and turns them into targets on its own.
        Teams running the Prometheus Operator go one step further and describe what to scrape with small{' '}
        <code>ServiceMonitor</code> objects next to each app. A new pod is picked up within seconds; a deleted one simply
        drops out of the list.
      </InProduction>

      <h2>
        Did the scrape work? Ask <code>up</code>
      </h2>
      <p>
        Every scrape also produces a few series that Prometheus writes about the scrape itself. The most useful is{' '}
        <code>up</code>: <b>1</b> if the last scrape of a target worked, <b>0</b> if it failed. Because Prometheus pulls, it
        always knows which targets it couldn’t reach.
      </p>

      <CodeBlock title="query: up" lang="promql" code={UP_RESULT} highlight={[2]} />

      <p>
        Notice the <code>job</code> and <code>instance</code> labels. Prometheus attaches them to every series it scrapes:{' '}
        <code>job</code> is the name from the config, <code>instance</code> is the address it scraped. The query{' '}
        <code>up == 0</code> returns only the broken targets, which makes it the classic first alert rule.
      </p>

      <Note title="Other free series">
        Each scrape also records <code>scrape_duration_seconds</code> (how long it took) and{' '}
        <code>scrape_samples_scraped</code> (how many numbers the page had). A slow or suddenly huge scrape is often the
        first sign of trouble in a target.
      </Note>

      <h2>How often should it scrape?</h2>
      <p>
        The scrape interval is the shutter speed of your monitoring. For a{' '}
        <Term def="A metric that is a reading of the current level, like memory in use or queue length. It can go up and down.">
          gauge
        </Term>{' '}
        such as memory in use, Prometheus only knows the value at the moments it looked. Whatever happens between two scrapes
        is invisible. Try it on a 22-second memory spike:
      </p>

      <ScrapeIntervalLab />

      <p>
        Most teams scrape every 15 to 60 seconds. The example configuration that ships with Prometheus uses 15 seconds; if
        you set nothing at all, the default is one minute. Faster scrapes cost more storage and more work on both sides.
        Slower ones blur short events. Pick one interval and use it everywhere you can, because queries get awkward when
        series are sampled at different speeds.
      </p>

      <Insight title="Counters don’t miss events">
        Only gauges can lose a spike between scrapes. A <b>counter</b>, such as total requests served, keeps counting in the
        app, so the next scrape still includes every request, even ones that arrived in a burst. A slow interval only blurs{' '}
        <i>when</i> they happened. That is why most metrics are counters, as the next lesson shows.
      </Insight>

      <Deeper title="Can Prometheus receive pushed data at all?">
        <p>
          Yes, through a few side doors. Short batch jobs push to the <b>Pushgateway</b>, which Prometheus then scrapes.
          Prometheus can also accept samples from another Prometheus or an agent over the <code>remote_write</code>{' '}
          protocol, and recent versions can receive OpenTelemetry (OTLP) metrics directly once that receiver is switched on.
        </p>
        <p>
          The heart of the design is still pull. Push paths are for cases where scraping can’t work, and they give up the
          free health check: when pushed data stops arriving, Prometheus can’t tell a dead sender from a quiet one.
        </p>
      </Deeper>

      <Quiz
        question="A checkout pod crashes and stops answering. How does Prometheus find out?"
        options={[
          'The pod sends a final “I’m going down” metric before it dies',
          'Its next scrape fails, so up for that target drops to 0',
          'It can’t: a crashed pod looks the same as a quiet one',
          'Alertmanager pings every pod once a minute',
        ]}
        answer={1}
        explain="Because Prometheus pulls, every scrape doubles as a health check. A failed scrape records up = 0 for that target, which you can graph or alert on with up == 0."
      />

      <Takeaways
        items={[
          <>
            Prometheus <b>pulls</b>: it scrapes each target’s plain-text <code>/metrics</code> page on a fixed interval,
            usually every 15 to 60 seconds.
          </>,
          <>
            Each scrape turns every line into a <b>timestamped sample</b>, adds <code>job</code> and <code>instance</code>{' '}
            labels, and records <code>up</code>: 1 if the scrape worked, 0 if it didn’t.
          </>,
          <>
            The interval is a trade-off: <b>faster</b> catches short spikes in gauges, <b>slower</b> stores less. Counters
            never lose events either way.
          </>,
        ]}
      />
    </>
  );
}
