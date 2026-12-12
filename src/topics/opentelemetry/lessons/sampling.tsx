import React, { useState } from 'react';
import { Database, Workflow } from 'lucide-react';
import {
  Arrow,
  Cells,
  Chip,
  CodeBlock,
  Controls,
  Deeper,
  Figure,
  Group,
  InProduction,
  Insight,
  Lead,
  Meter,
  Node,
  Quiz,
  Row,
  SceneLabel,
  Segmented,
  Slider,
  Stat,
  Takeaways,
  Term,
  Warning,
} from '../../../learn';

/* ------------------------------------------------------------------ */
/* Figure 1: 100 traces, two ways to sample                            */
/* ------------------------------------------------------------------ */

type Kind = 'ok' | 'error' | 'slow';
type Strategy = 'head' | 'tail';

const ERRORS = [13, 47, 82];
const SLOW = [5, 29, 58, 71, 94];
const kindOf = (i: number): Kind => (ERRORS.includes(i) ? 'error' : SLOW.includes(i) ? 'slow' : 'ok');

/**
 * Each trace gets a fixed rank from 0 to 99: its place in line for being kept. A ratio of p keeps
 * the ranks below p × 100, just as a ratio sampler keeps trace IDs below a threshold. The ordinary
 * traces are shuffled; errors and slow traces sit at fixed ranks, so the demo is the same every time.
 */
function buildRanks(): number[] {
  const special = new Set([...ERRORS, ...SLOW]);
  const order = Array.from({ length: 100 }, (_, i) => i).filter((i) => !special.has(i));
  let seed = 42;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const placed: [number, number][] = [
    [8, 5],
    [27, 29],
    [34, 13],
    [52, 58],
    [61, 47],
    [70, 71],
    [88, 82],
    [93, 94],
  ];
  for (const [position, id] of placed) order.splice(position, 0, id);
  const rank = new Array<number>(100).fill(0);
  order.forEach((id, r) => {
    rank[id] = r;
  });
  return rank;
}

const RANK = buildRanks();

function cellClass(kind: Kind, kept: boolean) {
  if (kept) return kind === 'error' ? 'bg-bad' : kind === 'slow' ? 'bg-warn' : 'bg-ink-2';
  if (kind === 'error') return 'border-[1.5px] border-dashed border-bad';
  if (kind === 'slow') return 'border-[1.5px] border-dashed border-warn';
  return 'bg-surface-3';
}

function SamplingField() {
  const [strategy, setStrategy] = useState<Strategy>('head');
  const [rate, setRate] = useState(10);
  const head = strategy === 'head';
  const cutoff = Math.round(rate);
  const isKept = (i: number) => (!head && kindOf(i) !== 'ok') || RANK[i] < cutoff;

  const ids = Array.from({ length: 100 }, (_, i) => i);
  const kept = ids.filter(isKept).length;
  const errorsKept = ERRORS.filter(isKept).length;
  const slowKept = SLOW.filter(isKept).length;
  const p = rate / 100;
  const atLeastOne = Math.round((1 - Math.pow(1 - p, ERRORS.length)) * 100);

  return (
    <Figure
      title="100 traces, two ways to sample them"
      kind="play"
      onReset={() => {
        setStrategy('head');
        setRate(10);
      }}
      controls={
        <Controls>
          <Segmented
            label="Strategy"
            options={[
              { value: 'head', label: 'Head sampling' },
              { value: 'tail', label: 'Tail sampling' },
            ]}
            value={strategy}
            onChange={setStrategy}
          />
          <Slider
            label={head ? 'Keep this share of all traces' : 'Also keep this share of ordinary traces'}
            value={rate}
            min={1}
            max={100}
            onChange={setRate}
            format={(v) => `${v}%`}
          />
        </Controls>
      }
    >
      <div className="mx-auto grid max-w-[640px] gap-6">
        <div className="grid grid-cols-10 gap-1 sm:grid-cols-20">
          {ids.map((i) => (
            <span
              key={i}
              className={`aspect-square rounded-[5px] transition-colors duration-300 ${cellClass(kindOf(i), isKept(i))}`}
            />
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-[12px] text-ink-3">
          <span className="inline-flex items-center gap-1.5">
            <span className="size-3 rounded-[4px] bg-ink-2" /> kept
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-3 rounded-[4px] bg-surface-3" /> dropped
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-3 rounded-[4px] bg-bad" /> error, kept
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-3 rounded-[4px] bg-warn" /> slow, kept
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-3 rounded-[4px] border-[1.5px] border-dashed border-bad" /> error, lost
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-3 rounded-[4px] border-[1.5px] border-dashed border-warn" /> slow, lost
          </span>
        </div>

        <div className="grid grid-cols-2 items-end gap-5 sm:grid-cols-4">
          <Stat value={kept} label="traces kept" />
          <Meter label="storage cost" value={kept} max={100} unit="%" tone="neutral" />
          <Stat value={`${errorsKept} of 3`} label="errors kept" tone={errorsKept === 3 ? 'ok' : 'bad'} />
          <Stat value={`${slowKept} of 5`} label="slow traces kept" tone={slowKept === 5 ? 'ok' : 'warn'} />
        </div>

        <SceneLabel className="!mt-0 min-h-[3em] !text-[14px]">
          {head && rate === 100 ? (
            <>At 100%, nothing is dropped, and you pay to store every trace.</>
          ) : head ? (
            <>
              The decision is made before anyone knows how the request will go, so each error survives with only a{' '}
              {rate}% chance. Odds of keeping even one of these three: about {atLeastOne}%.
            </>
          ) : (
            <>
              Every error and every slow trace is kept, plus {rate}% of the rest. The catch: something must hold every
              trace in memory until it is complete.
            </>
          )}
        </SceneLabel>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 2: how tail sampling decides                                 */
/* ------------------------------------------------------------------ */

type SpanTone = 'neutral' | 'bad' | 'warn';

const BUFFER: { id: string; spans: SpanTone[]; arrived: number; keep: boolean; why: string }[] = [
  { id: 'A', spans: ['neutral', 'neutral', 'bad', 'neutral'], arrived: 2, keep: true, why: 'has an error' },
  { id: 'B', spans: ['neutral', 'neutral', 'neutral'], arrived: 1, keep: false, why: '120 ms, ok' },
  { id: 'C', spans: ['neutral', 'warn', 'neutral', 'neutral', 'neutral'], arrived: 3, keep: true, why: '2.4 s > 2 s' },
  { id: 'D', spans: ['neutral', 'neutral'], arrived: 1, keep: false, why: '90 ms, ok' },
];

const tailSteps = [
  <>
    Spans arrive from every service, interleaved. The Collector sorts them into <b>one bucket per trace ID</b> and keeps
    them in memory.
  </>,
  <>
    It waits for <code>decision_wait</code> (10 s here) after a trace’s first span, so late spans from slow services can
    still join.
  </>,
  <>
    Now it sees each <b>whole</b> trace and runs the policies. An error anywhere? Keep. Longer than 2 s? Keep.
  </>,
  <>
    The rest are kept at random, 10% here. B and D lose the draw and are deleted; A and C go to the backend, complete.
  </>,
];

function TailDecision() {
  return (
    <Figure title="How tail sampling decides" steps={tailSteps}>
      {(step) => (
        <Row gap={4}>
          <Group label="Collector · tail_sampling" icon={Workflow} dashed={false} className="w-full max-w-[420px]">
            <div className="grid gap-2.5">
              {BUFFER.map((t) => {
                const decided = step >= 3 || (step === 2 && t.keep);
                const dropped = step >= 3 && !t.keep;
                return (
                  <div
                    key={t.id}
                    className={`flex flex-wrap items-center gap-x-3 gap-y-1 transition-opacity duration-300 ${dropped ? 'opacity-35' : ''}`}
                  >
                    <span className="w-14 shrink-0 font-mono text-[11.5px] text-ink-2">trace {t.id}</span>
                    <Cells
                      cols={5}
                      size={18}
                      items={t.spans.map((tone, i) => ({
                        key: `${t.id}${i}`,
                        tone,
                        empty: step === 0 && i >= t.arrived,
                      }))}
                    />
                    <span className="ml-auto">
                      {decided ? (
                        <Chip tone={t.keep ? (t.spans.includes('bad') ? 'bad' : 'warn') : 'neutral'}>
                          {t.keep ? `keep: ${t.why}` : 'dropped'}
                        </Chip>
                      ) : step === 2 ? (
                        <Chip>{t.why}</Chip>
                      ) : null}
                    </span>
                  </div>
                );
              })}
              <Meter
                className="mt-2"
                label="decision_wait"
                value={step === 0 ? 30 : 100}
                tone={step === 1 ? 'accent' : 'neutral'}
                format={() => (step === 0 ? '3 s of 10 s' : '10 s: decide')}
              />
            </div>
          </Group>
          <Arrow label={step >= 3 ? 'A and C' : undefined} flow={step >= 3} active={step >= 3} />
          <Node
            icon={Database}
            label="backend"
            stacked
            active={step >= 3}
            badge={step >= 3 ? '2 traces' : undefined}
            sub="stores what is kept"
          />
        </Row>
      )}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 3: why traces must be sampled as a whole                     */
/* ------------------------------------------------------------------ */

const INDEPENDENT = [
  [1, 0, 1],
  [0, 0, 0],
  [1, 1, 1],
  [0, 1, 0],
  [1, 1, 0],
  [0, 1, 1],
];
const PARENT_BASED = [
  [1, 1, 1],
  [0, 0, 0],
  [1, 1, 1],
  [1, 1, 1],
  [0, 0, 0],
  [0, 0, 0],
];
const HOPS = ['frontend', 'checkout', 'payments'];

function TraceRows({ rows }: { rows: number[][] }) {
  return (
    <div className="grid gap-1.5">
      <div className="grid grid-cols-[repeat(3,minmax(0,1fr))_86px] gap-1.5 font-mono text-[10px] text-ink-3">
        {HOPS.map((h) => (
          <span key={h} className="truncate text-center">
            {h}
          </span>
        ))}
        <span />
      </div>
      {rows.map((r, i) => {
        const n = r.reduce((a, b) => a + b, 0);
        const status = n === 3 ? 'complete' : n === 0 ? 'dropped' : 'broken';
        return (
          <div key={i} className="grid grid-cols-[repeat(3,minmax(0,1fr))_86px] items-center gap-1.5">
            {r.map((v, j) => (
              <span
                key={j}
                className={`h-5 rounded-[5px] ${v ? 'bg-ink-2' : 'border border-dashed border-line-3'}`}
              />
            ))}
            <span className="justify-self-end">
              <Chip tone={status === 'complete' ? 'ok' : status === 'broken' ? 'warn' : 'neutral'}>{status}</Chip>
            </span>
          </div>
        );
      })}
    </div>
  );
}

function WholeTraces() {
  const count = (rows: number[][], n: number) => rows.filter((r) => r.reduce((a, b) => a + b, 0) === n).length;
  const broken = (rows: number[][]) => rows.length - count(rows, 3) - count(rows, 0);
  return (
    <Figure title="Six traces, three services, 50% sampling" kind="compare">
      <div className="mx-auto grid max-w-[820px] gap-8 sm:grid-cols-2 sm:gap-6">
        <Group label="each service decides alone" dashed={false} tone="warn">
          <TraceRows rows={INDEPENDENT} />
          <SceneLabel className="!text-left">
            {count(INDEPENDENT, 3)} complete trace, <b>{broken(INDEPENDENT)} with holes</b>. A trace with missing spans
            can’t show where the time went.
          </SceneLabel>
        </Group>
        <Group label="follow the parent" dashed={false} tone="ok">
          <TraceRows rows={PARENT_BASED} />
          <SceneLabel className="!text-left">
            {count(PARENT_BASED, 3)} complete traces, <b>none with holes</b>. The root decides, and the{' '}
            <code>traceparent</code> flag tells everyone else.
          </SceneLabel>
        </Group>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* The lesson                                                          */
/* ------------------------------------------------------------------ */

const TAIL_YAML = `processors:
  tail_sampling:
    decision_wait: 10s
    policies:
      - name: keep-errors
        type: status_code
        status_code: { status_codes: [ERROR] }
      - name: keep-slow
        type: latency
        latency: { threshold_ms: 2000 }
      - name: keep-10-percent-of-the-rest
        type: probabilistic
        probabilistic: { sampling_percentage: 10 }`;

export default function Sampling() {
  return (
    <>
      <Lead>
        A busy service can produce millions of traces an hour, and nearly all of them tell the same story: it worked,
        quickly. Sampling keeps a small, useful share of them. The whole art is deciding which share.
      </Lead>

      <h2>Why sample at all?</h2>
      <p>
        Traces are the most detailed signal, and the most expensive. Take a modest system: 1,000 requests a second, about
        20 spans per request, roughly 1 KB per span. That is 20 MB of trace data every second, or about 1.7 TB a day,
        before anyone has looked at any of it.
      </p>
      <p>
        Most of it is redundant. The ten-thousandth fast, successful checkout teaches you nothing the first one didn’t.
        What you can’t afford to lose are the rare ones: errors, very slow requests, odd cases. Sampling is how you keep
        those and discard most of the rest.
      </p>

      <Insight title="Count with metrics, explain with traces">
        Metrics are cheap and never sampled, so use them for counting: request rates, error rates, percentiles. Use traces
        as examples that explain what the metrics show. Then throwing away 90% of traces costs you very little.
      </Insight>

      <h2>Head sampling: decide at the start</h2>
      <p>
        The simplest strategy decides when the trace begins, at the root span, before anything has happened. The SDK looks
        at the new trace ID and keeps, say, 10% of traces. The decision travels downstream in the <code>traceparent</code>{' '}
        flags (<code>01</code> means sampled), so every service makes the same call.
      </p>

      <CodeBlock
        lang="bash"
        code={`# Keep about 10% of new traces; services downstream follow the caller’s decision
export OTEL_TRACES_SAMPLER=parentbased_traceidratio
export OTEL_TRACES_SAMPLER_ARG=0.1`}
      />

      <p>
        Head sampling is cheap: dropped spans are never recorded, exported or stored. Its weakness is that it decides
        blind. When a request starts, nobody knows whether it will fail, so errors are dropped at exactly the same rate as
        everything else. Try it on 100 traces, three of which fail; then flip the strategy to tail sampling, explained
        next.
      </p>

      <SamplingField />

      <h2>Tail sampling: decide at the end</h2>
      <p>
        Tail sampling flips the order: record everything, wait until the trace is complete, then decide. Now the decision
        can use what actually happened, so you can keep every error, every slow request and a small random share of the
        rest. Because something has to see all the spans of a trace at once, tail sampling runs in a{' '}
        <Term def="The OpenTelemetry Collector: a separate program that receives telemetry from your services, processes it and forwards it to backends.">
          Collector
        </Term>
        , not in your services.
      </p>

      <TailDecision />

      <p>
        In the Collector, that is a <code>tail_sampling</code> processor with a list of policies. A trace is kept if any
        policy says keep (and none says drop):
      </p>

      <CodeBlock title="collector.yaml" lang="yaml" code={TAIL_YAML} />

      <p>
        The price is paid elsewhere. Every span still travels to the Collector and waits in memory until its trace is
        decided; only the storage behind it shrinks. And every span of a trace must reach the <i>same</i> Collector, so at
        scale you add a load-balancing tier that routes by trace ID. The default <code>decision_wait</code> is 30 s;
        shorter saves memory, but risks deciding before slow spans arrive.
      </p>

      <h2>Keep traces whole</h2>
      <p>
        Whichever strategy you use, decide once per trace, not once per span. If each service made its own random choice,
        most traces would arrive with holes in them:
      </p>

      <WholeTraces />

      <p>
        That is why the SDK’s default sampler is <b>parent-based</b>: a service that receives a <code>traceparent</code>{' '}
        follows the caller’s sampled flag, and only a root span makes a fresh decision. The default,{' '}
        <code>parentbased_always_on</code>, keeps everything; <code>parentbased_traceidratio</code>, shown earlier, keeps
        a fraction.
      </p>

      <Warning title="Sampled traces don’t count">
        Keep 10% of traces, and a chart that counts traces shows a tenth of your real traffic. Tail-sample, and an error
        rate computed from stored traces looks terrible, because every error was kept. Take counts and rates from metrics,
        or from a backend that adjusts for the sampling rate.
      </Warning>

      <InProduction title="A common recipe">
        Send every trace from the SDKs to a Collector tier, head-sampling only if the volume forces you to. Tail-sample in a
        gateway pool to keep errors, slow requests and a few percent of the rest. Keep metrics unsampled for dashboards and
        alerts. Start with generous rates, then lower them while you watch the bill.
      </InProduction>

      <Deeper title="How do services agree without talking to each other?">
        <p>
          A ratio sampler doesn’t flip a coin. It reads part of the trace ID, which is already random, as a number, and
          compares it with a threshold set by the ratio. Any service applying the same threshold to the same trace
          ID reaches the same verdict, with no coordination at all.
        </p>
        <p>
          Newer versions of the OpenTelemetry specification pin the exact method down, so SDKs in different languages
          agree, and let the threshold travel in <code>tracestate</code>. A backend can then tell that each stored trace
          stands for, say, ten real ones, and estimate true totals.
        </p>
      </Deeper>

      <Quiz
        question="Why can’t head sampling guarantee that you keep every failing request?"
        options={[
          'Because errors make up less than 1% of traffic',
          'Because the decision is made when the request starts, before anyone knows it will fail',
          'Because the Collector deletes spans that have an error status',
          'Because OTLP can’t carry a span’s error status',
        ]}
        answer={1}
        explain="Head sampling decides at the root span, using only the trace ID. Whether the request will fail is unknown at that moment, so failing requests are dropped at the same rate as successful ones. Tail sampling decides after the trace is complete, which is why it can keep every error."
      />

      <Takeaways
        items={[
          <>
            Sampling keeps a useful share of traces to control cost. Count things with <b>metrics</b>; keep traces as
            examples.
          </>,
          <>
            <b>Head sampling</b> decides at the root, by trace ID: cheap, but blind to errors. <b>Tail sampling</b>{' '}
            decides after the trace completes, in a Collector, so it keeps every error and slow request, at a cost in
            memory and routing.
          </>,
          <>
            Decide once per trace. <b>Parent-based</b> sampling makes every service follow the root’s decision, so traces
            stay whole.
          </>,
        ]}
      />
    </>
  );
}
