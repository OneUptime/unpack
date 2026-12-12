import React, { useEffect, useReducer, useRef, useState } from 'react';
import { motion, useInView } from 'framer-motion';
import { Gauge, Layers, Pause, Play, Scaling } from 'lucide-react';
import {
  Analogy,
  Arrow,
  Button,
  Chip,
  CodeBlock,
  Controls,
  Deeper,
  Figure,
  InProduction,
  Lead,
  LineChart,
  Node,
  Quiz,
  Row,
  SceneLabel,
  Slider,
  Stat,
  Takeaways,
  Term,
  Toggle,
  Warning,
} from '../../../learn';
import { Machine } from '../figures/parts';

/* ------------------------------------------------------------------ */
/* Figure 1: from a traffic spike to a new node                        */
/* ------------------------------------------------------------------ */

type LoadPhase = 'running' | 'new' | 'pending';

/** One pod, drawn as a little gauge: how much of its CPU request it is using. */
function LoadPod({ cpu, phase = 'running', target = 60 }: { cpu: number | null; phase?: LoadPhase; target?: number }) {
  const over = cpu !== null && cpu > target * 1.1;
  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ type: 'spring', stiffness: 320, damping: 30 }}
      className={[
        'relative h-7 w-[60px] overflow-hidden rounded-lg border font-mono text-[10.5px] leading-none',
        phase === 'pending'
          ? 'border-dashed border-line-3 bg-transparent'
          : phase === 'new'
            ? 'border-accent-line bg-accent-soft'
            : 'border-line-2 bg-surface',
      ].join(' ')}
    >
      {cpu !== null && (
        <motion.div
          className={`absolute inset-y-0 left-0 ${over ? 'bg-warn-soft' : 'bg-ok-soft'}`}
          initial={false}
          animate={{ width: `${Math.min(cpu, 100)}%` }}
          transition={{ type: 'spring', stiffness: 200, damping: 28 }}
        />
      )}
      <span className={`relative flex h-full items-center justify-center ${over ? 'text-warn' : 'text-ink-2'}`}>
        {cpu !== null ? `${cpu}%` : phase === 'pending' ? 'pending' : 'starting'}
      </span>
    </motion.div>
  );
}

interface SpikeFrame {
  avg: number;
  replicas: number;
  /** Pods on node-1, node-2, node-3 (CPU % of request, or null while starting). */
  nodes: { cpu: number | null; phase: LoadPhase }[][];
  pending: boolean;
  node3: 'none' | 'joining' | 'ready';
}

const run = (cpu: number) => ({ cpu, phase: 'running' as const });

const SPIKE: SpikeFrame[] = [
  { avg: 50, replicas: 3, nodes: [[run(48), run(52)], [run(50)], []], pending: false, node3: 'none' },
  { avg: 90, replicas: 3, nodes: [[run(88), run(93)], [run(90)], []], pending: false, node3: 'none' },
  { avg: 90, replicas: 5, nodes: [[run(88), run(93)], [run(90)], []], pending: false, node3: 'none' },
  {
    avg: 90,
    replicas: 5,
    nodes: [[run(88), run(93)], [run(90), { cpu: null, phase: 'new' }], []],
    pending: true,
    node3: 'none',
  },
  { avg: 68, replicas: 5, nodes: [[run(66), run(70)], [run(68), run(67)], []], pending: true, node3: 'joining' },
  {
    avg: 54,
    replicas: 5,
    nodes: [[run(53), run(55)], [run(54), run(54)], [{ cpu: 54, phase: 'new' }]],
    pending: false,
    node3: 'ready',
  },
];

const spikeSteps = [
  <>
    A quiet afternoon: 3 pods, each using about <b>50%</b> of its CPU request. The HPA’s target is 60%, so it changes
    nothing.
  </>,
  <>
    Traffic jumps. The same 3 pods now average <b>90%</b>, well above the target.
  </>,
  <>
    Within 15 seconds the HPA does the math: <code>ceil(3 × 90 / 60) = 5</code>. It sets the Deployment’s replicas to
    5.
  </>,
  <>
    Two new pods are created. One fits on node-2. The other fits on no node, so it waits in <b>Pending</b>.
  </>,
  <>
    The <b>cluster autoscaler</b> spots the Pending pod and asks the cloud for one more node. It boots and joins in a
    minute or two.
  </>,
  <>
    The waiting pod lands on node-3. Five pods share the load at about <b>54%</b> each, just under the target.
  </>,
];

function SpikeFigure() {
  return (
    <Figure title="From a traffic spike to a new node" steps={spikeSteps}>
      {(step) => {
        const f = SPIKE[step];
        const hot = f.avg > 66;
        return (
          <div className="mx-auto grid w-full max-w-[760px] gap-5">
            <Row gap={3}>
              <Node icon={Gauge} label="HPA" sub="target: 60% CPU" active={step === 2}>
                <span className="flex flex-wrap gap-1">
                  <Chip tone={hot ? 'warn' : 'ok'}>now {f.avg}%</Chip>
                  {step === 2 && (
                    <Chip tone="accent" solid>
                      ceil(3 × 90 / 60) = 5
                    </Chip>
                  )}
                </span>
              </Node>
              <Arrow label={`replicas: ${f.replicas}`} active={step === 2} flow={step === 2} />
              <Node icon={Layers} label="Deployment: web" sub={`replicas: ${f.replicas}`} active={step === 2 || step === 3} />
            </Row>

            <div className="grid grid-cols-3 gap-2 sm:gap-4">
              {f.nodes.map((pods, i) => {
                if (i === 2 && f.node3 === 'none') return <div key={i} aria-hidden />;
                const full = i < 2 && pods.length >= 2 && (step === 3 || step === 4);
                return (
                  <Machine
                    key={i}
                    name={`node-${i + 1}`}
                    active={i === 2 && step >= 4}
                    className={i === 2 && f.node3 === 'joining' ? 'border-dashed' : ''}
                  >
                    <div className="flex flex-wrap gap-1.5">
                      {pods.map((p, j) => (
                        <LoadPod key={j} cpu={p.cpu} phase={p.phase} />
                      ))}
                    </div>
                    {full && <span className="font-mono text-[10px] text-ink-4">full</span>}
                    {i === 2 && f.node3 === 'joining' && (
                      <span className="font-mono text-[10px] text-accent-ink">joining…</span>
                    )}
                  </Machine>
                );
              })}
            </div>

            <Row gap={3}>
              <div className="w-full rounded-xl border border-dashed border-line-3 px-3 py-2.5 sm:max-w-[320px]">
                <div className="mb-1.5 font-mono text-[10.5px] uppercase tracking-[0.06em] text-ink-3">Pending</div>
                {f.pending ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <LoadPod cpu={null} phase="pending" />
                    <span className="font-mono text-[10.5px] leading-snug text-warn">
                      0/2 nodes are available: 2 Insufficient cpu.
                    </span>
                  </div>
                ) : (
                  <div className="text-[12.5px] text-ink-4">No pod is waiting.</div>
                )}
              </div>
              <Arrow label="watches" active={step === 4} flow={step === 4} />
              <Node
                icon={Scaling}
                label="cluster autoscaler"
                sub={step === 4 ? 'adding node-3' : 'adds and removes nodes'}
                active={step === 4}
                dim={step < 3}
              />
            </Row>
          </div>
        );
      }}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 2: drive the traffic                                         */
/* ------------------------------------------------------------------ */

const MIN_R = 2;
const MAX_R = 12;
const WINDOW = 20; // 20 checks × 15 s = the default 5-minute scale-down window
const HIST = 40; // 40 checks = 10 minutes of history

type Why = 'tolerance' | 'already' | 'up' | 'down' | 'held' | 'atMax' | 'atMin';
interface Hpa {
  replicas: number;
  fresh: number;
  recs: number[];
  util: number[];
  reps: number[];
  last: { prev: number; util: number; formula: number; raw: number; floor: number; desired: number; why: Why };
}

function initialHpa(): Hpa {
  return {
    replicas: 3,
    fresh: 0,
    recs: Array(WINDOW).fill(3),
    util: Array(HIST).fill(50),
    reps: Array(HIST).fill(3),
    last: { prev: 3, util: 50, formula: 3, raw: 3, floor: 3, desired: 3, why: 'already' },
  };
}

/** One check of the Horizontal Pod Autoscaler, run every 15 seconds. */
function hpaTick(s: Hpa, traffic: number, target: number, stabilize: boolean): Hpa {
  const prev = s.replicas;
  // Each pod uses 100% of its CPU request at 100 req/s. Real traffic is never perfectly flat.
  const noisy = traffic * (1 + 0.12 * (Math.random() * 2 - 1));
  const util = Math.round(Math.min(150, noisy / prev));
  const tolerated = Math.abs(util / target - 1) <= 0.1;
  const formula = Math.ceil((prev * util) / target - 1e-9);
  const raw = Math.max(MIN_R, Math.min(MAX_R, tolerated ? prev : formula));
  const recs = [...s.recs, raw].slice(-WINDOW);
  // Scale down only to the highest recommendation of the window (or right away without one).
  const floor = stabilize ? Math.max(...recs) : raw;
  let desired = raw > prev ? raw : prev > floor ? floor : prev;
  // Default scale-up policy: at most double, or add 4 pods, per 15 seconds (whichever is more).
  desired = Math.min(desired, Math.max(prev * 2, prev + 4));
  const why: Why = tolerated
    ? 'tolerance'
    : desired > prev
      ? 'up'
      : desired < prev
        ? 'down'
        : raw < prev
          ? 'held'
          : formula > MAX_R
            ? 'atMax'
            : formula < MIN_R
              ? 'atMin'
              : 'already';
  return {
    replicas: desired,
    fresh: Math.max(0, desired - prev),
    recs,
    util: [...s.util, util].slice(-HIST),
    reps: [...s.reps, desired].slice(-HIST),
    last: { prev, util, formula, raw, floor, desired, why },
  };
}

type HpaAction = { type: 'tick'; traffic: number; target: number; stabilize: boolean } | { type: 'reset' };
function hpaReducer(s: Hpa, a: HpaAction): Hpa {
  return a.type === 'reset' ? initialHpa() : hpaTick(s, a.traffic, a.target, a.stabilize);
}

function HpaReadout({ last, target }: { last: Hpa['last']; target: number }) {
  const math = (
    <code>
      ceil({last.prev} × {last.util}% / {target}%) = {last.formula}
    </code>
  );
  switch (last.why) {
    case 'tolerance':
      return (
        <>
          <b>{last.util}%</b> is within 10% of the {target}% target, so the HPA leaves it alone.
        </>
      );
    case 'already':
      return <>{math}: already there.</>;
    case 'up':
      return (
        <>
          {math}. <b>Scaling up</b> to {last.desired}
          {last.formula > MAX_R && last.desired === MAX_R
            ? `, the maximum (maxReplicas: ${MAX_R})`
            : last.desired < last.raw
              ? ', the most allowed in one step'
              : ''}
          .
        </>
      );
    case 'down':
      return (
        <>
          {math}. <b>Scaling down</b> to {last.desired}
          {last.desired > last.raw ? ', the highest recommendation of the last 5 minutes' : ''}.
        </>
      );
    case 'held':
      return (
        <>
          {math}, but the last 5 minutes recommended as many as {last.floor}, so it <b>waits</b> before scaling down.
        </>
      );
    case 'atMax':
      return (
        <>
          {math}, but <b>maxReplicas</b> is {MAX_R}. The pods stay overloaded until you raise it.
        </>
      );
    case 'atMin':
      return (
        <>
          {math}, but <b>minReplicas</b> is {MIN_R}, so {MIN_R} pods keep running.
        </>
      );
  }
}

function HpaLab() {
  const [traffic, setTraffic] = useState(150);
  const [target, setTarget] = useState(60);
  const [stabilize, setStabilize] = useState(true);
  const [playing, setPlaying] = useState(true);
  const [s, dispatch] = useReducer(hpaReducer, undefined, initialHpa);
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { amount: 0.3 });

  useEffect(() => {
    if (!playing || !inView) return;
    const id = window.setInterval(() => dispatch({ type: 'tick', traffic, target, stabilize }), 700);
    return () => window.clearInterval(id);
  }, [playing, inView, traffic, target, stabilize]);

  const util = s.util[s.util.length - 1];

  return (
    <Figure
      title="Drive the traffic, watch the HPA"
      kind="sim"
      onReset={() => {
        setTraffic(150);
        setTarget(60);
        setStabilize(true);
        setPlaying(true);
        dispatch({ type: 'reset' });
      }}
      controls={
        <Controls>
          <Slider
            label="Traffic"
            value={traffic}
            min={0}
            max={1200}
            step={50}
            onChange={setTraffic}
            format={(v) => `${v} req/s`}
            hint="One pod serves 100 req/s at 100% of its CPU request"
          />
          <Slider
            label="Target CPU"
            value={target}
            min={30}
            max={90}
            step={10}
            onChange={setTarget}
            format={(v) => `${v}%`}
          />
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
            <Toggle label="Wait 5 minutes before scaling down" checked={stabilize} onChange={setStabilize} />
            <Button variant="secondary" icon={playing ? Pause : Play} onClick={() => setPlaying((p) => !p)}>
              {playing ? 'Pause' : 'Play'}
            </Button>
          </div>
        </Controls>
      }
    >
      <div ref={ref} className="mx-auto grid w-full max-w-[820px] gap-4">
        <div className="mx-auto grid w-full max-w-[520px] grid-cols-3 gap-3">
          <Stat size="sm" value={`${traffic}`} label="req/s" />
          <Stat size="sm" value={s.replicas} label={`pods (${MIN_R}–${MAX_R})`} tone="accent" />
          <Stat size="sm" value={`${util}%`} label={`CPU (target ${target}%)`} tone={util > target * 1.1 ? 'warn' : 'ok'} />
        </div>

        <div className="flex flex-wrap justify-center gap-1" aria-label={`${s.replicas} of ${MAX_R} pods`}>
          {Array.from({ length: MAX_R }, (_, i) => {
            const on = i < s.replicas;
            const isNew = on && i >= s.replicas - s.fresh;
            return (
              <motion.span
                key={i}
                initial={false}
                animate={{ scale: on ? 1 : 0.85 }}
                className={[
                  'size-[18px] rounded-[5px] border transition-colors duration-300',
                  !on ? 'border-dashed border-line-2' : isNew ? 'border-accent bg-accent' : 'border-ok-line bg-ok-soft',
                ].join(' ')}
              />
            );
          })}
        </div>

        <SceneLabel className="!mt-0 min-h-[2.8em] !text-[13.5px]">
          <HpaReadout last={s.last} target={target} />
        </SceneLabel>

        <div className="grid gap-6 sm:grid-cols-2 sm:gap-5">
          <div className="min-w-0">
            <div className="mb-1 text-[12.5px] font-semibold text-ink-2">Average CPU, % of request</div>
            <LineChart
              height={150}
              yMax={150}
              yTicks={[0, 50, 100, 150]}
              yFormat={(v) => `${v}%`}
              legend={false}
              threshold={{ value: target, label: 'target', tone: 'accent' }}
              xLabels={['10 min ago', '5 min ago', 'now']}
              series={[{ key: 'cpu', points: s.util, tone: 'info', area: true }]}
            />
          </div>
          <div className="min-w-0">
            <div className="mb-1 text-[12.5px] font-semibold text-ink-2">Pods</div>
            <LineChart
              height={150}
              yMax={MAX_R}
              yTicks={[0, 4, 8, 12]}
              legend={false}
              band={stabilize ? { from: (HIST - WINDOW) / (HIST - 1), to: 1, tone: 'info', label: 'scale-down window' } : undefined}
              xLabels={['10 min ago', '5 min ago', 'now']}
              series={[{ key: 'pods', points: s.reps, tone: 'accent', step: true }]}
            />
          </div>
        </div>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Code                                                                */
/* ------------------------------------------------------------------ */

const HPA_YAML = `apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: web
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: web
  minReplicas: 2
  maxReplicas: 12
  metrics:
    - type: Resource
      resource:
        name: cpu
        target:
          type: Utilization
          averageUtilization: 60   # % of each pod's CPU request`;

const HPA_SESSION = `$ kubectl get hpa web --watch
NAME   REFERENCE        TARGETS        MINPODS   MAXPODS   REPLICAS   AGE
web    Deployment/web   cpu: 90%/60%   2         12        3          4d
web    Deployment/web   cpu: 90%/60%   2         12        5          4d
web    Deployment/web   cpu: 54%/60%   2         12        5          4d`;

/* ------------------------------------------------------------------ */
/* The lesson                                                          */
/* ------------------------------------------------------------------ */

export default function Autoscaling() {
  return (
    <>
      <Lead>
        Traffic is never flat. Kubernetes can follow it at two levels: the Horizontal Pod Autoscaler changes how many
        pods you run, and the cluster autoscaler changes how many nodes they run on. Both are control loops, and both
        react rather than predict.
      </Lead>

      <h2>What happens when traffic spikes</h2>
      <p>
        The{' '}
        <Term def="HorizontalPodAutoscaler: a controller that changes a Deployment’s replica count to keep a metric, usually average CPU, near a target.">
          Horizontal Pod Autoscaler
        </Term>{' '}
        (HPA) watches a metric across a Deployment’s pods, usually CPU, and keeps it near a target by changing the
        replica count. CPU here is measured as a share of each pod’s <b>request</b>: a pod that requests 500m and uses
        450m is at 90%. Follow one spike from start to finish:
      </p>

      <SpikeFigure />

      <p>
        Notice who does what. The HPA only changes one number, <code>replicas</code>. The Deployment creates the pods,
        the scheduler places them, and the{' '}
        <Term def="A cluster add-on that adds nodes when pods are Pending for lack of room, and removes nodes that stay underused.">
          cluster autoscaler
        </Term>{' '}
        steps in only when pods can’t be placed. It never looks at CPU use, only at Pending pods.
      </p>

      <h2>One formula, checked every 15 seconds</h2>
      <p>The whole HPA comes down to one line of arithmetic:</p>

      <CodeBlock
        lang="text"
        code="desiredReplicas = ceil( currentReplicas × currentValue / targetValue )"
      />

      <p>
        With 4 pods at 90% and a 60% target, that’s <code>ceil(4 × 90 / 60) = 6</code>. More pods share the same load,
        so each uses less. If the result is within 10% of the target, the HPA does nothing, so small wobbles don’t cause
        churn. Push the traffic around and watch:
      </p>

      <HpaLab />

      <p>
        Scaling up happens at once. Scaling down waits: by default the HPA uses the highest recommendation of the last
        five minutes, so a short lull doesn’t throw away pods you’ll need again a minute later. Switch the wait off,
        spike the traffic and drop it again: the pods vanish the moment it dips.
      </p>

      <Analogy title="Supermarket checkouts">
        When queues grow, the manager opens more checkouts straight away. When it gets quiet, they don’t close them the
        moment a queue is empty. They wait a while, because a lull is often followed by the next rush.
      </Analogy>

      <CodeBlock title="web-hpa.yaml" lang="yaml" code={HPA_YAML} highlight={[10, 11, 18]} />

      <CodeBlock title="Terminal" lang="text" code={HPA_SESSION} />

      <Warning title="No request, no autoscaling">
        Utilization is a share of the CPU request, so the HPA can’t compute it for pods without one: TARGETS shows{' '}
        <code>{'cpu: <unknown>/60%'}</code> and nothing scales. It also needs the metrics server running, which most
        managed clusters include. And once an HPA owns a Deployment, remove <code>replicas</code> from the Deployment’s
        YAML, or every apply resets the count.
      </Warning>

      <h2>Adding and removing nodes</h2>
      <p>
        The cluster autoscaler works on node groups, sets of identical machines from your cloud provider. When a pod is
        Pending because nothing fits, it checks which group’s machine would fit it and asks for one. The new node takes
        a minute or more to boot and join, then the scheduler places the waiting pods on it.
      </p>
      <p>
        Scaling down is cautious too. A node whose pods request less than half its capacity for 10 minutes, and whose
        pods could all run elsewhere, is drained (its pods are evicted and recreated on other nodes) and handed back.
        Karpenter, a popular alternative, does the same job by creating right-sized machines on demand instead of
        growing fixed groups.
      </p>

      <InProduction title="Leave headroom for the minutes in between">
        From spike to relief can take minutes: metrics lag, the HPA checks every 15 seconds, a node needs a minute or
        more and your app has to start. Targets of 60–70% let the existing pods absorb a spike while help arrives. For
        known peaks, like a launch or a sale, raise <code>minReplicas</code> ahead of time.
      </InProduction>

      <Deeper title="Beyond CPU">
        <p>
          The HPA can also scale on memory, on custom metrics such as requests per second (from Prometheus, through an
          adapter), or on external ones such as the length of a queue. KEDA, a popular add-on, makes event-driven
          scaling easy and can scale a Deployment all the way to zero.
        </p>
        <p>
          The <b>Vertical</b> Pod Autoscaler takes the other approach: instead of adding pods, it adjusts their
          requests to match real usage. Don’t let a VPA and an HPA both act on the same CPU or memory metric, or they
          fight each other.
        </p>
      </Deeper>

      <Quiz
        question="An HPA targets 50% CPU. Three pods are averaging 100% of their CPU request. How many replicas will it ask for?"
        options={['4', '5', '6', '9']}
        answer={2}
        ordered
        explain="ceil(3 × 100 / 50) = 6. Twice the pods means each gets half the load, which brings them back to the 50% target. The default policy allows doubling in a single step."
      />

      <Takeaways
        items={[
          <>
            The <b>HPA</b> scales pods. Every 15 seconds it computes{' '}
            <code className="!whitespace-normal">ceil(replicas × current / target)</code> and sets the replica count.
          </>,
          <>
            CPU utilization is a share of the pod’s <b>request</b>, so set requests. Scale-up is quick, scale-down waits
            5 minutes by default.
          </>,
          <>
            The <b>cluster autoscaler</b> scales nodes: it adds one when pods are Pending for lack of room, and removes
            nodes that stay underused.
          </>,
        ]}
      />
    </>
  );
}
