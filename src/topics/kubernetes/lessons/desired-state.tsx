import React, { useEffect, useReducer, useRef } from 'react';
import { motion, useInView } from 'framer-motion';
import { Boxes, Eye, Power, RefreshCw, Scale, Trash2, Wrench } from 'lucide-react';
import {
  Analogy,
  Arrow,
  ArrowHead,
  Button,
  Chip,
  CodeBlock,
  CodeCard,
  Controls,
  Deeper,
  Figure,
  Group,
  InProduction,
  Lead,
  Node,
  Quiz,
  Row,
  SceneLabel,
  Slider,
  Stat,
  Takeaways,
  Term,
  Warning,
} from '../../../learn';
import { Machine, Pod, suffix, type PodPhase } from '../figures/parts';

/* ------------------------------------------------------------------ */
/* Figure 1: the reconcile loop                                        */
/* ------------------------------------------------------------------ */

const DESIRED_YAML = `kind: Deployment
metadata:
  name: web
spec:
  replicas: 3`;

const loopSteps = [
  <>
    You store a <b>desired state</b>: “3 copies of web”. You don’t say where or how. You only say what should be
    true.
  </>,
  <>
    A <b>controller</b> observes the cluster and counts the pods that belong to web: three. Desired equals actual, so it
    does nothing.
  </>,
  <>
    <b>node-3 dies</b> and takes a pod with it. Nobody runs a command. The next time the controller looks, it counts
    two.
  </>,
  <>
    It <b>compares</b>: want 3, have 2. It doesn’t need to know <i>why</i> a pod is missing, only that one is.
  </>,
  <>
    It <b>acts</b>: it creates one new pod. The scheduler picks a healthy node, and that node’s kubelet starts the
    container.
  </>,
  <>
    It observes again: three. Nothing to do. The loop never ends, so the next failure gets exactly the same treatment.
  </>,
];

type Phase = 'observe' | 'compare' | 'act' | null;
const PHASE_BY_STEP: Phase[] = [null, 'observe', 'observe', 'compare', 'act', 'observe'];

const PHASES = [
  { key: 'observe' as const, icon: Eye, label: 'Observe' },
  { key: 'compare' as const, icon: Scale, label: 'Compare' },
  { key: 'act' as const, icon: Wrench, label: 'Act' },
];

function ReconcileLoop() {
  return (
    <Figure title="The reconcile loop: observe, compare, act" steps={loopSteps}>
      {(step) => {
        const phase = PHASE_BY_STEP[step];
        const nodeDown = step >= 2;
        const have = step === 2 || step === 3 ? 2 : 3;
        const diff =
          step === 3
            ? { text: 'missing 1', tone: 'warn' as const }
            : step === 4
              ? { text: 'create 1', tone: 'accent' as const }
              : step === 0
                ? null
                : { text: 'in sync', tone: 'ok' as const };
        return (
          <div className="mx-auto grid w-full max-w-[860px] gap-3">
            <Row gap={3} align="center">
              <div className="w-full sm:max-w-[240px]">
                <CodeCard
                  title="desired state"
                  lang="yaml"
                  code={DESIRED_YAML}
                  highlight={step === 0 || step === 3 ? [5] : []}
                />
              </div>
              <Arrow label="read" length={56} active={step === 0 || step === 3} />
              <Group
                label="controller"
                icon={RefreshCw}
                dashed={false}
                active={phase !== null}
                className="w-full sm:flex-1"
              >
                <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-1.5 sm:gap-3">
                  {PHASES.map((p, i) => (
                    <React.Fragment key={p.key}>
                      {i > 0 && <ArrowHead dir="right" className="text-line-3" />}
                      <Node
                        stacked
                        size="sm"
                        icon={p.icon}
                        label={p.label}
                        active={phase === p.key}
                        dim={phase !== null && phase !== p.key}
                      />
                    </React.Fragment>
                  ))}
                </div>
                <div className="mt-3.5 flex min-h-[22px] flex-wrap items-center justify-center gap-1.5">
                  {step > 0 && (
                    <>
                      <Chip>want 3</Chip>
                      <Chip tone={have < 3 ? 'warn' : 'neutral'}>have {have}</Chip>
                      {diff && (
                        <Chip tone={diff.tone} solid={diff.tone !== 'ok'}>
                          {diff.text}
                        </Chip>
                      )}
                    </>
                  )}
                </div>
              </Group>
            </Row>

            <Arrow dir="down" both label="watch · create" active={phase === 'observe' || phase === 'act'} className="self-center" />

            <Group label="actual state · the cluster" icon={Boxes} className="w-full">
              <div className="grid grid-cols-3 gap-2 sm:gap-4">
                <Machine name="node-1">
                  <Pod name="web-a" />
                  {step >= 4 && <Pod name="web-d" phase={step === 4 ? 'new' : 'running'} />}
                </Machine>
                <Machine name="node-2">
                  <Pod name="web-b" />
                </Machine>
                <Machine name="node-3" down={nodeDown}>
                  {step < 4 && <Pod name="web-c" phase={nodeDown ? 'lost' : 'running'} />}
                </Machine>
              </div>
            </Group>
          </div>
        );
      }}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 2: a live cluster you can break                              */
/* ------------------------------------------------------------------ */

type SimPhase = 'pending' | 'starting' | 'running' | 'terminating' | 'lost';
interface SimPod {
  name: string;
  node: number | null;
  phase: SimPhase;
  born: number;
}
type EventTone = 'ok' | 'info' | 'warn' | 'bad' | 'neutral';
interface SimEvent {
  id: number;
  reason: string;
  object: string;
  message: string;
  tone: EventTone;
}
interface Sim {
  desired: number;
  pods: SimPod[];
  down: boolean[];
  events: SimEvent[];
  tick: number;
  seq: number;
  /** The node that was most recently switched back on, if any. */
  revived: number | null;
}

const NODE_NAMES = ['node-1', 'node-2', 'node-3'];
const MAX_EVENTS = 5;

function initialSim(): Sim {
  return {
    desired: 3,
    pods: [
      { name: 'web-4bq9z', node: 0, phase: 'running', born: 0 },
      { name: 'web-hx2lm', node: 1, phase: 'running', born: 0 },
      { name: 'web-x2kq9', node: 2, phase: 'running', born: 0 },
    ],
    down: [false, false, false],
    events: [],
    tick: 0,
    seq: 0,
    revived: null,
  };
}

const isActive = (p: SimPod) => p.phase !== 'terminating' && p.phase !== 'lost';

function addEvents(s: Sim, list: Omit<SimEvent, 'id'>[]): Sim {
  if (list.length === 0) return s;
  let seq = s.seq;
  const added = list.map((e): SimEvent => ({ ...e, id: ++seq }));
  return { ...s, seq, events: [...s.events, ...added].slice(-MAX_EVENTS) };
}

/** One pass of the kubelets, the scheduler and the ReplicaSet controller. */
function tick(s: Sim): Sim {
  const events: Omit<SimEvent, 'id'>[] = [];
  let changed = false;
  const t = s.tick + 1;

  // 1. Finish what was in flight: gone pods disappear, starting pods are up.
  let pods: SimPod[] = [];
  for (const p of s.pods) {
    if (p.phase === 'terminating' || p.phase === 'lost') {
      changed = true;
      continue;
    }
    if (p.phase === 'starting') {
      pods.push({ ...p, phase: 'running' });
      changed = true;
      continue;
    }
    pods.push(p);
  }

  // 2. Pods on a dead node are lost.
  pods = pods.map((p): SimPod => {
    if (p.node !== null && s.down[p.node] && isActive(p)) {
      changed = true;
      return { ...p, phase: 'lost' };
    }
    return p;
  });

  // 3. The scheduler binds each pending pod to the healthy node with the fewest pods.
  const counts = NODE_NAMES.map((_, i) => pods.filter((q) => q.node === i && isActive(q)).length);
  pods = pods.map((p): SimPod => {
    if (p.phase !== 'pending') return p;
    let best = -1;
    for (let i = 0; i < NODE_NAMES.length; i++) {
      if (!s.down[i] && (best < 0 || counts[i] < counts[best])) best = i;
    }
    if (best < 0) return p;
    counts[best] += 1;
    changed = true;
    events.push({
      reason: 'Scheduled',
      object: `pod/${p.name}`,
      message: `Successfully assigned default/${p.name} to ${NODE_NAMES[best]}`,
      tone: 'neutral',
    });
    return { ...p, node: best, phase: 'starting' };
  });

  // 4. The ReplicaSet controller: observe, compare, act.
  const active = pods.filter(isActive);
  if (active.length < s.desired) {
    for (let i = active.length; i < s.desired; i++) {
      const name = `web-${suffix()}`;
      pods.push({ name, node: null, phase: 'pending', born: t });
      events.push({ reason: 'SuccessfulCreate', object: 'replicaset/web', message: `Created pod: ${name}`, tone: 'ok' });
    }
    changed = true;
  } else if (active.length > s.desired) {
    // Like the real controller: give up unscheduled and starting pods first, then the newest.
    const rank = (p: SimPod) => (p.phase === 'pending' ? 0 : p.phase === 'starting' ? 1 : 2);
    const victims = [...active]
      .sort((a, b) => rank(a) - rank(b) || b.born - a.born)
      .slice(0, active.length - s.desired)
      .map((p) => p.name);
    pods = pods.map((p): SimPod => (victims.includes(p.name) ? { ...p, phase: 'terminating' } : p));
    victims.forEach((name) =>
      events.push({ reason: 'SuccessfulDelete', object: 'replicaset/web', message: `Deleted pod: ${name}`, tone: 'info' }),
    );
    changed = true;
  }

  if (!changed) return s;
  return addEvents({ ...s, pods, tick: t }, events);
}

type SimAction =
  | { type: 'tick' }
  | { type: 'scale'; n: number }
  | { type: 'delete'; name?: string }
  | { type: 'node'; i: number }
  | { type: 'reset' };

function reduce(s: Sim, a: SimAction): Sim {
  switch (a.type) {
    case 'tick':
      return tick(s);
    case 'reset':
      return initialSim();
    case 'scale':
      return a.n === s.desired ? s : { ...s, desired: a.n };
    case 'delete': {
      const candidates = s.pods.filter((p) => p.phase === 'running' || p.phase === 'starting');
      const target = a.name
        ? candidates.find((p) => p.name === a.name)
        : candidates[Math.floor(Math.random() * candidates.length)];
      if (!target) return s;
      return addEvents(
        { ...s, pods: s.pods.map((p): SimPod => (p.name === target.name ? { ...p, phase: 'terminating' } : p)) },
        [{ reason: 'Killing', object: `pod/${target.name}`, message: 'Stopping container web', tone: 'neutral' }],
      );
    }
    case 'node': {
      const down = s.down.map((d, i) => (i === a.i ? !d : d));
      const name = NODE_NAMES[a.i];
      const revived = down[a.i] ? (s.revived === a.i ? null : s.revived) : a.i;
      return addEvents({ ...s, down, revived }, [
        down[a.i]
          ? { reason: 'NodeNotReady', object: `node/${name}`, message: `Node ${name} status is now: NodeNotReady`, tone: 'bad' }
          : { reason: 'NodeReady', object: `node/${name}`, message: `Node ${name} status is now: NodeReady`, tone: 'ok' },
      ]);
    }
  }
}

const SIM_PHASE: Record<SimPhase, PodPhase> = {
  pending: 'pending',
  starting: 'starting',
  running: 'running',
  terminating: 'terminating',
  lost: 'lost',
};

const EVENT_TONE: Record<EventTone, string> = {
  ok: 'text-ok',
  info: 'text-info',
  warn: 'text-warn',
  bad: 'text-bad',
  neutral: 'text-ink-2',
};

function BreakItLab() {
  const [s, dispatch] = useReducer(reduce, undefined, initialSim);
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { amount: 0.25 });

  useEffect(() => {
    if (!inView) return;
    const id = window.setInterval(() => dispatch({ type: 'tick' }), 900);
    return () => window.clearInterval(id);
  }, [inView]);

  const active = s.pods.filter(isActive).length;
  const running = s.pods.filter((p) => p.phase === 'running').length;
  const pending = s.pods.filter((p) => p.node === null && isActive(p));
  const inSync = active === s.desired && running === s.desired;
  const allDown = s.down.every(Boolean);
  const restored = s.revived !== null && !s.down[s.revived] && s.pods.every((p) => p.node !== s.revived);

  return (
    <Figure
      title="Try to break it"
      kind="sim"
      onReset={() => dispatch({ type: 'reset' })}
      controls={
        <Controls>
          <Slider
            label="replicas (the desired state)"
            value={s.desired}
            min={0}
            max={9}
            onChange={(n) => dispatch({ type: 'scale', n })}
            hint="Click a pod to delete it, or a machine’s power button to switch it off and on."
          />
          <Button variant="danger" icon={Trash2} onClick={() => dispatch({ type: 'delete' })} disabled={running === 0}>
            Delete a random pod
          </Button>
        </Controls>
      }
    >
      <div ref={ref} className="grid gap-6 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <div className="min-w-0">
          <div className="mb-6 grid grid-cols-3 gap-3">
            <Stat value={s.desired} label="wanted" tone="accent" />
            <Stat value={active} label="pods that exist" tone={active === s.desired ? 'neutral' : 'warn'} />
            <Stat value={running} label="running" tone={inSync ? 'ok' : 'neutral'} />
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-3 sm:gap-3">
            {NODE_NAMES.map((n, i) => {
              const down = s.down[i];
              return (
                <Machine
                  key={n}
                  name={n}
                  down={down}
                  className="sm:min-h-[150px]"
                  action={
                    <button
                      type="button"
                      onClick={() => dispatch({ type: 'node', i })}
                      aria-label={down ? `Switch ${n} on` : `Switch ${n} off`}
                      title={down ? `Switch ${n} on` : `Switch ${n} off`}
                      className={[
                        'grid size-6 place-items-center rounded-full border transition',
                        down
                          ? 'border-bad-line bg-bad text-white hover:opacity-90 dark:text-black'
                          : 'border-line-2 bg-surface text-ink-3 hover:border-bad-line hover:text-bad',
                      ].join(' ')}
                    >
                      <Power className="size-3" />
                    </button>
                  }
                >
                  {s.pods
                    .filter((p) => p.node === i)
                    .map((p) => (
                      <Pod
                        key={p.name}
                        layoutId={`sim-${p.name}`}
                        name={p.name}
                        phase={SIM_PHASE[p.phase]}
                        onClick={
                          p.phase === 'running' || p.phase === 'starting'
                            ? () => dispatch({ type: 'delete', name: p.name })
                            : undefined
                        }
                        title={p.phase === 'running' || p.phase === 'starting' ? 'Delete this pod' : undefined}
                      />
                    ))}
                </Machine>
              );
            })}
          </div>

          <div className="mt-4 flex min-h-[34px] flex-wrap items-center gap-1.5">
            <span className="mr-1 font-mono text-[10.5px] uppercase tracking-[0.06em] text-ink-3">Pending</span>
            {pending.length === 0 ? (
              <span className="text-[12px] text-ink-4">none</span>
            ) : (
              pending.map((p) => <Pod key={p.name} layoutId={`sim-${p.name}`} name={p.name} phase="pending" />)
            )}
          </div>
        </div>

        <div className="min-w-0">
          <div className="mb-2 flex items-center justify-between gap-3">
            <span className="font-mono text-[10.5px] uppercase tracking-[0.06em] text-ink-3">Events, newest last</span>
            <Chip tone={inSync ? 'ok' : 'warn'}>{inSync ? 'in sync' : 'reconciling…'}</Chip>
          </div>
          <div className="min-h-[190px] overflow-hidden rounded-xl border border-line-2 bg-surface font-mono text-[11px] leading-snug">
            {s.events.length === 0 ? (
              <div className="px-3 py-3 text-ink-4">Quiet. Desired and actual match, so the controller has nothing to do.</div>
            ) : (
              s.events.map((e, i) => (
                <motion.div
                  key={e.id}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={[
                    'grid gap-0.5 px-3 py-2',
                    i > 0 ? 'border-t border-line' : '',
                    i === s.events.length - 1 ? 'bg-accent-soft' : '',
                  ].join(' ')}
                >
                  <span className="flex flex-wrap items-baseline gap-x-2">
                    <span className={`font-semibold ${EVENT_TONE[e.tone]}`}>{e.reason}</span>
                    <span className="text-ink-4">{e.object}</span>
                  </span>
                  <span className="break-words text-ink-2">{e.message}</span>
                </motion.div>
              ))
            )}
          </div>
          <SceneLabel className="!text-left">
            {allDown && s.desired > 0 ? (
              <>Every machine is off, so new pods stay <b>Pending</b>: the scheduler has nowhere to put them.</>
            ) : restored ? (
              <>A machine that comes back stays empty. Kubernetes <b>never moves running pods</b>; only new ones land there.</>
            ) : (
              <>Pods are never repaired or moved. A lost pod is replaced by a <b>new one</b>, with a new name.</>
            )}
          </SceneLabel>
        </div>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Code                                                                */
/* ------------------------------------------------------------------ */

const DEPLOYMENT_YAML = `apiVersion: apps/v1
kind: Deployment
metadata:
  name: web
spec:
  replicas: 3              # how many copies, always
  selector:
    matchLabels:
      app: web             # which pods count as "mine"
  template:                # what each copy looks like
    metadata:
      labels:
        app: web
    spec:
      containers:
        - name: web
          image: nginx:1.27
          ports:
            - containerPort: 80`;

const DELETE_SESSION = `$ kubectl apply -f web.yaml
deployment.apps/web created

$ kubectl get pods
NAME                  READY   STATUS    RESTARTS   AGE
web-7d9f8c6b5-4bq9z   1/1     Running   0          2m
web-7d9f8c6b5-hx2lm   1/1     Running   0          2m
web-7d9f8c6b5-x2kq9   1/1     Running   0          2m

$ kubectl delete pod web-7d9f8c6b5-4bq9z
pod "web-7d9f8c6b5-4bq9z" deleted

$ kubectl get pods
NAME                  READY   STATUS    RESTARTS   AGE
web-7d9f8c6b5-hx2lm   1/1     Running   0          2m
web-7d9f8c6b5-wq8tn   1/1     Running   0          5s
web-7d9f8c6b5-x2kq9   1/1     Running   0          2m`;

/* ------------------------------------------------------------------ */
/* The lesson                                                          */
/* ------------------------------------------------------------------ */

export default function DesiredState() {
  return (
    <>
      <Lead>
        Starting a container is easy. Keeping fifty of them running on twenty machines, at 3 a.m., while a disk dies and a
        deploy goes out, is not. Kubernetes exists for that second job, and its whole design rests on one idea.
      </Lead>

      <h2>From commands to a desired state</h2>
      <p>
        Without Kubernetes, you run commands: start this container on that server. A command runs once and is forgotten.
        If the server dies an hour later, nothing remembers that the container was supposed to exist. A person has to
        notice, log in somewhere else and start it again.
      </p>
      <p>
        Kubernetes asks for something different. Instead of a command, you hand it a <b>desired state</b>: a description
        of what should be true. The difference is easy to say and changes everything:
      </p>
      <ul>
        <li>
          <b>A command:</b> “start 3 copies of web.” It happens once. Whatever goes wrong afterwards is your problem.
        </li>
        <li>
          <b>A desired state:</b> “there should always be 3 copies of web.” Kubernetes stores it and treats every
          difference from reality as a problem to fix, today and every day after.
        </li>
      </ul>

      <h2>The loop that never stops</h2>
      <p>
        The part of Kubernetes that does the fixing is a{' '}
        <Term def="A small program inside Kubernetes that watches one kind of object and keeps nudging the real world toward what that object asks for.">
          controller
        </Term>
        . Every controller runs the same three-step loop, over and over: <b>observe</b> what is running,{' '}
        <b>compare</b> it with what you asked for, and <b>act</b> on the difference. Kubernetes calls this{' '}
        <i>reconciling</i>.
      </p>

      <ReconcileLoop />

      <p>
        Notice what the controller does <i>not</i> do. Nobody sends it a message saying “node-3 died, please replace
        web-c”. It just looks, counts and closes the gap. So a missed alert, a restarted controller or a network blip
        doesn’t matter: the next pass sees the same gap and fixes it.
      </p>

      <Analogy title="A thermostat">
        You set a thermostat to 21 °C. It doesn’t “run the heater for twenty minutes”. It measures, compares with 21 and
        switches the heater on or off, again and again. Open a window and it compensates without you touching anything.
        A controller is a thermostat for your software: the setting is your YAML, the room is the cluster.
      </Analogy>

      <h2>Try to break it</h2>
      <p>
        Below is a small cluster of three machines, called{' '}
        <Term def="One machine (physical or virtual) that runs your containers. A cluster is a group of nodes managed together.">
          nodes
        </Term>
        , running copies of a web app. Each copy is a{' '}
        <Term def="The smallest thing Kubernetes runs: one or more containers that share a network address and are always placed together on one node.">
          pod
        </Term>
        . Change the number you want, delete pods, switch machines off. Then watch the event log while the controller
        puts things back.
      </p>

      <BreakItLab />

      <p>
        Two details are easy to miss. First, pods are never repaired or moved: a lost pod is replaced by a brand-new pod
        with a new name and a new IP address. Second, when a machine comes back, Kubernetes doesn’t shuffle pods back
        onto it. It just becomes a place for the next new pods.
      </p>
      <p>
        The simulation is also much faster than real life. A real cluster first makes sure a machine is really gone: a
        node that stops reporting is marked <code>NotReady</code> within about a minute, and by default its pods are
        replaced about five minutes after that.
      </p>

      <h2>Writing down what you want</h2>
      <p>
        In practice you rarely create pods yourself. You create a{' '}
        <Term def="A Kubernetes object that keeps a set number of identical pods running and can roll them over to a new version.">
          Deployment
        </Term>
        , which says what each copy looks like and how many you want. Here is a complete one:
      </p>

      <CodeBlock title="web.yaml" lang="yaml" code={DEPLOYMENT_YAML} highlight={[6, 9, 10]} />

      <ul>
        <li>
          <b>replicas</b> is the number the controller keeps true.
        </li>
        <li>
          <b>selector</b> says which pods belong to this Deployment: every pod labelled <code>app: web</code>.
          Controllers count by label, not by name.
        </li>
        <li>
          <b>template</b> is the blueprint for each pod: which image to run and on which port.
        </li>
      </ul>

      <p>
        Hand it to the cluster with <code>kubectl apply</code>, the{' '}
        <Term def="kubectl (say “cube control”) is the command-line tool for talking to a Kubernetes cluster.">
          kubectl
        </Term>{' '}
        command that means “make the cluster match this file”. Then delete a pod and look again:
      </p>

      <CodeBlock title="Terminal" lang="text" code={DELETE_SESSION} highlight={[16]} />

      <p>
        A new pod, <code>wq8tn</code>, five seconds old. You deleted a pod, but you didn’t change the desired state, so
        Kubernetes simply made another one. The long names come from the Deployment’s name, a hash of the pod template
        and five random characters.
      </p>

      <Warning title="Deleting a pod doesn’t stop it">
        People new to Kubernetes try to stop an app by deleting its pods, and watch them come straight back. If you want
        fewer copies, change the desired state: set <code>replicas: 0</code> in the YAML, or use <code>kubectl scale</code>{' '}
        with <code>--replicas=0</code>. Deleting pods just gives the controller work to do.
      </Warning>

      <Deeper title="Who replaces what? Three loops, stacked">
        <p>The desired-state idea is used at every level, each with its own loop:</p>
        <ul>
          <li>
            The <b>Deployment controller</b> manages ReplicaSets. When you change the template, it creates a new
            ReplicaSet and shifts pods over to it. That is how rollouts work (a later lesson).
          </li>
          <li>
            The <b>ReplicaSet controller</b> keeps the pod count right. It is the one you watched above: it replaces pods
            that are deleted, evicted or lost with their node.
          </li>
          <li>
            The <b>kubelet</b>, the agent on each node, keeps the containers inside each pod running. If your process
            crashes, the kubelet restarts it <i>inside the same pod</i>, on the same node. No new pod is created.
          </li>
        </ul>
        <p>
          All of them are <i>level-triggered</i>: they act on the current state, not on a stream of events. Events only
          wake them up early. That is why a controller that crashes and restarts loses nothing. It looks around and
          carries on.
        </p>
      </Deeper>

      <InProduction title="The same loop, one level up: GitOps">
        Many teams keep their YAML in Git and run a controller such as Argo CD or Flux inside the cluster. It applies the
        same pattern one level higher: Git is the desired state, the cluster is the actual state, and drift, such as
        someone’s hand edit, can be reverted automatically. To change production, you change Git.
      </InProduction>

      <Quiz
        question="A Deployment says replicas: 3. You run kubectl delete pod on one of its pods. What happens next?"
        options={[
          'Two pods run until you apply the YAML again',
          'The Deployment is deleted along with the pod',
          'The controller counts 2, wants 3, and creates a new pod within seconds',
          'Kubernetes restores the same pod, with the same name and IP',
        ]}
        answer={2}
        explain="The desired state still says 3, so the next pass of the loop sees a gap and closes it with a brand-new pod: new name, new IP. To really have fewer pods, change the desired state."
      />

      <Takeaways
        items={[
          <>
            You don’t tell Kubernetes what to <i>do</i>. You tell it what should be <b>true</b>, and it keeps it true.
          </>,
          <>
            Controllers run one loop forever: <b>observe, compare, act</b>. They react to the gap, not to events, so
            nothing is lost if they miss one.
          </>,
          <>
            Failed pods are <b>replaced, never repaired</b>. To change what runs, change the desired state, not the pods.
          </>,
        ]}
      />
    </>
  );
}
