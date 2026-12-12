import React, { useEffect, useReducer, useRef, useState } from 'react';
import { AnimatePresence, motion, useInView } from 'framer-motion';
import { Bot, Pause, Play, StepForward, Waypoints } from 'lucide-react';
import {
  Arrow,
  Button,
  Chip,
  CodeBlock,
  CodeTabs,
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
  Table,
  Takeaways,
  Term,
  Toggle,
  Warning,
} from '../../../learn';

/* ------------------------------------------------------------------ */
/* Figure 1: a rolling update you can drive                            */
/* ------------------------------------------------------------------ */

const N = 4; // replicas
const READY_AFTER = 2; // ticks before a healthy v2 pod passes its readiness probe

type RState = 'ready' | 'starting' | 'notready' | 'terminating';
interface RPod {
  id: number;
  v: 1 | 2;
  state: RState;
  age: number;
}
type Msg =
  | { kind: 'idle' }
  | { kind: 'invalid' }
  | { kind: 'acted'; added: number; removed: number }
  | { kind: 'waiting' }
  | { kind: 'stuck' }
  | { kind: 'done' };
interface Roll {
  pods: RPod[];
  seq: number;
  msg: Msg;
  /** Ticks in a row without any progress. */
  stall: number;
  done: boolean;
}

function initialRoll(): Roll {
  return {
    pods: [1, 2, 3, 4].map((id) => ({ id, v: 1, state: 'ready', age: 9 })),
    seq: 4,
    msg: { kind: 'idle' },
    stall: 0,
    done: false,
  };
}

const live = (pods: RPod[]) => pods.filter((p) => p.state !== 'terminating');

/** One sync of the Deployment controller, run until nothing changes (as the real one effectively does). */
function stepRoll(r: Roll, surge: number, unavail: number, broken: boolean): Roll {
  if (r.done) return r;
  if (surge === 0 && unavail === 0) return { ...r, msg: { kind: 'invalid' } };

  // The kubelets: terminating pods are gone, new pods age and (maybe) pass their readiness probe.
  let readyBefore = 0;
  let pods: RPod[] = r.pods
    .filter((p) => p.state !== 'terminating')
    .map((p): RPod => {
      if (p.v === 2 && p.state === 'ready') readyBefore += 1;
      if (p.v !== 2 || p.state === 'ready') return p;
      const age = p.age + 1;
      if (age < READY_AFTER) return { ...p, age };
      return { ...p, age, state: broken ? 'notready' : 'ready' };
    });

  // The Deployment controller.
  let seq = r.seq;
  let added = 0;
  let removed = 0;
  for (let k = 0; k < 8; k++) {
    const l = live(pods);
    const oldN = l.filter((p) => p.v === 1).length;
    const newN = l.filter((p) => p.v === 2).length;
    const avail = l.filter((p) => p.state === 'ready').length;
    // Scale up v2: never more than replicas + maxSurge pods in total.
    const up = Math.max(0, Math.min(N - newN, N + surge - (oldN + newN)));
    // Scale down v1: never fewer than replicas - maxUnavailable ready pods.
    const down = Math.max(0, Math.min(oldN, avail - (N - unavail)));
    if (up === 0 && down === 0) break;
    for (let i = 0; i < up; i++) pods.push({ id: ++seq, v: 2, state: 'starting', age: 0 });
    let left = down;
    pods = pods.map((p): RPod => {
      if (left > 0 && p.v === 1 && p.state !== 'terminating') {
        left -= 1;
        return { ...p, state: 'terminating' };
      }
      return p;
    });
    added += up;
    removed += down;
  }

  const l = live(pods);
  const readyNow = l.filter((p) => p.v === 2 && p.state === 'ready').length;
  const done = l.length === N && l.every((p) => p.v === 2 && p.state === 'ready');
  const progressed = added > 0 || removed > 0 || readyNow !== readyBefore;
  const stall = progressed ? 0 : r.stall + 1;
  const msg: Msg = done
    ? { kind: 'done' }
    : added || removed
      ? { kind: 'acted', added, removed }
      : broken && stall >= 2
        ? { kind: 'stuck' }
        : { kind: 'waiting' };
  return { pods, seq, msg, stall, done };
}

type RollAction = { type: 'tick'; surge: number; unavail: number; broken: boolean } | { type: 'reset' };

function rollReducer(r: Roll, a: RollAction): Roll {
  return a.type === 'reset' ? initialRoll() : stepRoll(r, a.surge, a.unavail, a.broken);
}

const R_STYLE: Record<RState, { box: string; text: string; label: string }> = {
  ready: { box: 'border-line-2 bg-surface shadow-xs', text: 'text-ok', label: 'ready' },
  starting: { box: 'border-dashed border-accent-line bg-accent-soft', text: 'text-ink-3', label: 'starting' },
  notready: { box: 'border-warn-line bg-warn-soft', text: 'text-warn', label: 'not ready' },
  terminating: { box: 'border-line-2 bg-surface-2', text: 'text-ink-4', label: 'stopping' },
};

const spring = { type: 'spring', stiffness: 320, damping: 30 } as const;

function RolloutPod({ pod }: { pod: RPod }) {
  const s = R_STYLE[pod.state];
  const ready = pod.state === 'ready';
  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.7, y: -6 }}
      animate={{ opacity: pod.state === 'terminating' ? 0.45 : 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.7 }}
      transition={spring}
      className="flex w-[64px] flex-col items-center gap-1 sm:w-[76px]"
    >
      <Arrow dir="down" length={22} flow={ready} dashed={!ready} tone={ready ? undefined : 'muted'} />
      <div
        className={`flex w-full flex-col items-center gap-1 rounded-xl border px-1 py-2 transition-colors duration-300 ${s.box}`}
      >
        <span
          className={`rounded-full px-1.5 py-[3px] font-mono text-[10.5px] font-semibold leading-none ${pod.v === 2 ? 'bg-accent text-on-accent' : 'bg-surface-3 text-ink-2'}`}
        >
          v{pod.v}
        </span>
        <span className={`whitespace-nowrap font-mono text-[9.5px] leading-none ${s.text}`}>{s.label}</span>
      </div>
    </motion.div>
  );
}

function RolloutLab() {
  const [surge, setSurge] = useState(1);
  const [unavail, setUnavail] = useState(1);
  const [broken, setBroken] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [r, dispatch] = useReducer(rollReducer, undefined, initialRoll);
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { amount: 0.3 });
  const started = r.msg.kind !== 'idle';

  useEffect(() => {
    if (!playing || !inView || r.done) return;
    const id = window.setInterval(() => dispatch({ type: 'tick', surge, unavail, broken }), 1100);
    return () => window.clearInterval(id);
  }, [playing, inView, r.done, surge, unavail, broken]);

  const l = live(r.pods);
  const total = l.length;
  const avail = l.filter((p) => p.state === 'ready').length;
  const v2Ready = l.filter((p) => p.v === 2 && p.state === 'ready').length;
  const minAvail = Math.max(0, N - unavail);

  const message: React.ReactNode = (() => {
    switch (r.msg.kind) {
      case 'idle':
        return (
          <>
            Press <b>Roll out v2</b>. The Deployment will swap the four v1 pods for v2, within the two limits you set.
          </>
        );
      case 'invalid':
        return (
          <>
            Kubernetes <b>rejects</b> this: with both limits at 0 it could never add or remove a single pod.
          </>
        );
      case 'acted': {
        const { added, removed } = r.msg;
        return (
          <>
            {added > 0 && (
              <>
                Started <b>{added} v2</b> pod{added > 1 ? 's' : ''}
                {removed > 0 ? ' and ' : '. '}
              </>
            )}
            {removed > 0 && (
              <>
                {added > 0 ? 'stopped' : 'Stopped'} <b>{removed} v1</b> pod{removed > 1 ? 's' : ''}.{' '}
              </>
            )}
            Now {total} pods (at most {N + surge}) and {avail} ready (at least {minAvail}).
            {avail === 0 && <b> No pod is ready: users get errors.</b>}
          </>
        );
      }
      case 'waiting':
        return (
          <>
            Waiting for new pods to pass their <b>readiness probe</b>. Until one does, the limits allow nothing else.
          </>
        );
      case 'stuck':
        return avail > 0 ? (
          <>
            <b>Stuck, but safe:</b> v2 never becomes ready, so v1 keeps serving with {avail} pod{avail > 1 ? 's' : ''}.
            After 10 minutes the rollout is marked as failed.
          </>
        ) : (
          <>
            <b>Stuck, and down:</b> v2 never becomes ready and every v1 pod is already gone. That is what a high
            maxUnavailable risks.
          </>
        );
      case 'done':
        return (
          <>
            <b>Done.</b> All four pods run v2. The old ReplicaSet is kept, scaled to 0, so you can roll back.
          </>
        );
    }
  })();

  return (
    <Figure
      title="Roll out v2, a few pods at a time"
      kind="sim"
      onReset={() => {
        setPlaying(false);
        dispatch({ type: 'reset' });
      }}
      controls={
        <Controls>
          <Slider
            label="maxSurge"
            value={surge}
            min={0}
            max={4}
            onChange={setSurge}
            format={(v) => `${v} (${v * 25}%)`}
            hint="Extra pods allowed above 4"
          />
          <Slider
            label="maxUnavailable"
            value={unavail}
            min={0}
            max={4}
            onChange={setUnavail}
            format={(v) => `${v} (${v * 25}%)`}
            hint="Ready pods you may lose below 4"
          />
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
            <Toggle label="v2 fails its readiness probe" checked={broken} onChange={setBroken} />
            <div className="flex gap-2">
              <Button icon={playing ? Pause : Play} onClick={() => setPlaying((p) => !p)} disabled={r.done}>
                {r.done ? 'Done' : playing ? 'Pause' : started ? 'Resume' : 'Roll out v2'}
              </Button>
              <Button
                variant="secondary"
                icon={StepForward}
                onClick={() => {
                  setPlaying(false);
                  dispatch({ type: 'tick', surge, unavail, broken });
                }}
                disabled={r.done}
              >
                Step
              </Button>
            </div>
          </div>
        </Controls>
      }
    >
      <div ref={ref} className="mx-auto grid w-full max-w-[760px] gap-4">
        <Node
          icon={Waypoints}
          label="Service: web"
          sub="sends traffic to ready pods only"
          active={avail > 0}
          tone={avail === 0 ? 'bad' : 'neutral'}
          className="mx-auto"
        />
        <div className="flex min-h-[112px] flex-wrap items-start justify-center gap-x-1.5 gap-y-3 sm:gap-x-2.5">
          <AnimatePresence initial={false}>
            {r.pods.map((p) => (
              <RolloutPod key={p.id} pod={p} />
            ))}
          </AnimatePresence>
        </div>
        <div className="mx-auto grid w-full max-w-[560px] grid-cols-3 gap-3 border-t border-line pt-4">
          <Stat
            size="sm"
            value={avail}
            label={`ready (at least ${minAvail})`}
            tone={avail === 0 ? 'bad' : avail < N ? 'warn' : 'ok'}
          />
          <Stat size="sm" value={total} label={`pods (at most ${N + surge})`} />
          <Stat size="sm" value={`${v2Ready}/${N}`} label="ready on v2" tone="accent" />
        </div>
        <SceneLabel className="!mt-0 min-h-[2.8em] !text-[13.5px]">{message}</SceneLabel>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 2: three probes, three questions                             */
/* ------------------------------------------------------------------ */

type ProbeState = 'wait' | 'check' | 'pass' | 'fail' | 'done';
type PodState = 'starting' | 'ready' | 'notready' | 'restarting';
interface Frame {
  startup: ProbeState;
  readiness: ProbeState;
  liveness: ProbeState;
  pod: PodState;
  restarts: number;
  inService: boolean;
}

const FRAMES: Frame[] = [
  { startup: 'check', readiness: 'wait', liveness: 'wait', pod: 'starting', restarts: 0, inService: false },
  { startup: 'done', readiness: 'pass', liveness: 'pass', pod: 'ready', restarts: 0, inService: true },
  { startup: 'done', readiness: 'fail', liveness: 'pass', pod: 'notready', restarts: 0, inService: false },
  { startup: 'done', readiness: 'pass', liveness: 'pass', pod: 'ready', restarts: 0, inService: true },
  { startup: 'done', readiness: 'fail', liveness: 'fail', pod: 'restarting', restarts: 1, inService: false },
  { startup: 'done', readiness: 'pass', liveness: 'pass', pod: 'ready', restarts: 1, inService: true },
];

const PROBES: { key: 'startup' | 'readiness' | 'liveness'; q: string; onFail: string }[] = [
  { key: 'startup', q: 'Has it finished starting?', onFail: 'too slow: restart' },
  { key: 'readiness', q: 'Can it take traffic right now?', onFail: 'fail: no traffic' },
  { key: 'liveness', q: 'Is it alive, or stuck?', onFail: 'fail: restart it' },
];

const PROBE_CHIP: Record<ProbeState, { text: string; tone: 'neutral' | 'warn' | 'ok' | 'bad' | 'muted' }> = {
  wait: { text: 'waiting', tone: 'muted' },
  check: { text: 'checking…', tone: 'warn' },
  pass: { text: 'passing', tone: 'ok' },
  fail: { text: 'failing', tone: 'bad' },
  done: { text: 'passed', tone: 'ok' },
};

const POD_CHIP: Record<PodState, { text: string; tone: 'neutral' | 'warn' | 'ok' | 'bad' }> = {
  starting: { text: '0/1 · starting', tone: 'neutral' },
  ready: { text: '1/1 · Ready', tone: 'ok' },
  notready: { text: '0/1 · not ready', tone: 'warn' },
  restarting: { text: 'restarting', tone: 'bad' },
};

const probeSteps = [
  <>
    The container starts. Only the <b>startup probe</b> runs: “have you finished starting?” The other two wait, and the
    pod gets no traffic yet.
  </>,
  <>
    Startup passes. Now <b>readiness</b> and <b>liveness</b> run every few seconds, for the pod’s whole life. Readiness
    passes, so the pod joins the Service and traffic flows.
  </>,
  <>
    A traffic spike overloads the app and <b>readiness fails</b>. The pod is taken out of the Service but not restarted.
    The other pods take the load.
  </>,
  <>
    It catches up, readiness passes again, and the pod is <b>back in the Service</b>. Nothing restarted, and no user
    waited on a struggling pod.
  </>,
  <>
    Later the app deadlocks. <b>Liveness fails</b> three times in a row, so the kubelet kills the container and starts
    a fresh one. RESTARTS becomes 1.
  </>,
  <>
    The new container passes its probes and gets traffic again. The restart count stays behind as a clue that
    something went wrong.
  </>,
];

function ProbesFigure() {
  return (
    <Figure title="Three probes, three questions" steps={probeSteps}>
      {(step) => {
        const f = FRAMES[step];
        const pod = POD_CHIP[f.pod];
        return (
          <Row gap={3} align="center">
            <Node icon={Waypoints} label="Service: web" sub={f.inService ? 'sends traffic here' : 'skips this pod'} active={f.inService} />
            <Arrow
              label={f.inService ? 'traffic' : 'no traffic'}
              flow={f.inService}
              dashed={!f.inService}
              tone={f.inService ? undefined : 'muted'}
            />
            <Group
              label="pod web-2xqkm"
              dashed={false}
              tone={f.pod === 'restarting' ? 'bad' : f.pod === 'notready' ? 'warn' : 'neutral'}
              active={f.pod === 'ready'}
              className="w-full max-w-[330px]"
            >
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <Chip tone={pod.tone} solid={pod.tone === 'bad'}>
                  {pod.text}
                </Chip>
                <Chip tone={f.restarts > 0 ? 'warn' : 'neutral'}>RESTARTS {f.restarts}</Chip>
              </div>
              <div className="grid gap-1.5">
                {PROBES.map((p) => {
                  const st = f[p.key];
                  const chip = PROBE_CHIP[st];
                  return (
                    <motion.div
                      key={p.key}
                      layout
                      animate={{ opacity: st === 'wait' || st === 'done' ? 0.55 : 1 }}
                      className={[
                        'rounded-xl border px-3 py-2 transition-colors duration-300',
                        st === 'fail' ? 'border-bad-line bg-bad-soft' : 'border-line-2 bg-surface',
                      ].join(' ')}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[12px] font-semibold text-ink">{p.key}</span>
                        <Chip tone={chip.tone}>{chip.text}</Chip>
                      </div>
                      <div className="mt-0.5 text-[12px] leading-snug text-ink-3">
                        {p.q} <span className="text-ink-4">({p.onFail})</span>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </Group>
            <div className="hidden self-center sm:flex">
              <Arrow dir="left" label="probes" length={64} active />
            </div>
            <Arrow dir="up" label="probes" length={30} active className="sm:hidden" />
            <Node icon={Bot} label="kubelet" sub="checks every 5–10 s" stacked />
          </Row>
        );
      }}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Code                                                                */
/* ------------------------------------------------------------------ */

const STRATEGY_YAML = `spec:
  replicas: 4
  strategy:
    type: RollingUpdate
    rollingUpdate:
      maxSurge: 1          # at most 4 + 1 = 5 pods during the update
      maxUnavailable: 0    # never fewer than 4 ready pods`;

const ROLLOUT_SESSION = `$ kubectl set image deployment/web web=example/web:2.0
deployment.apps/web image updated

$ kubectl rollout status deployment/web
Waiting for deployment "web" rollout to finish: 1 out of 4 new replicas have been updated...
Waiting for deployment "web" rollout to finish: 2 out of 4 new replicas have been updated...
Waiting for deployment "web" rollout to finish: 3 out of 4 new replicas have been updated...
Waiting for deployment "web" rollout to finish: 1 old replicas are pending termination...
deployment "web" successfully rolled out

$ kubectl rollout undo deployment/web      # changed your mind? go back
deployment.apps/web rolled back`;

const PROBES_YAML = `containers:
  - name: web
    image: example/web:2.0
    startupProbe:            # "Has it finished starting?"
      httpGet:
        path: /healthz
        port: 8080
      periodSeconds: 5
      failureThreshold: 24   # allow up to 2 minutes to start
    readinessProbe:          # "Can it take traffic right now?"
      httpGet:
        path: /ready
        port: 8080
      periodSeconds: 5
      failureThreshold: 2
    livenessProbe:           # "Is it alive, or stuck?"
      httpGet:
        path: /healthz
        port: 8080
      periodSeconds: 10
      failureThreshold: 3    # 3 misses in a row: restart`;

const BAD_READINESS = `# The readiness probe asks for /ready, but v2 serves /readyz.
$ kubectl rollout status deployment/web
Waiting for deployment "web" rollout to finish: 1 out of 4 new replicas have been updated...
error: deployment "web" exceeded its progress deadline

$ kubectl get pods
NAME                  READY   STATUS    RESTARTS   AGE
web-5f6d8c7b9-2xqkm   0/1     Running   0          10m
web-7d9f8c6b5-hx2lm   1/1     Running   0          2d
web-7d9f8c6b5-wq8tn   1/1     Running   0          2d
web-7d9f8c6b5-x2kq9   1/1     Running   0          2d
web-7d9f8c6b5-zz4pr   1/1     Running   0          2d

# One v2 pod, never ready. All four v1 pods still serve. Users notice nothing.`;

const BAD_LIVENESS = `# The liveness probe asks for /healthz, but the app serves /health.
$ kubectl get pods
NAME                  READY   STATUS             RESTARTS      AGE
web-5f6d8c7b9-2xqkm   0/1     CrashLoopBackOff   5 (40s ago)   6m

$ kubectl describe pod web-5f6d8c7b9-2xqkm
...
Events:
  Type     Reason     Age                From     Message
  ----     ------     ----               ----     -------
  Warning  Unhealthy  41s (x15 over 6m)  kubelet  Liveness probe failed: HTTP probe failed with statuscode: 404
  Normal   Killing    41s (x5 over 5m)   kubelet  Container web failed liveness probe, will be restarted
  Warning  BackOff    12s (x9 over 4m)   kubelet  Back-off restarting failed container web in pod web-5f6d8c7b9-2xqkm_default(8b1f0c3e-6a52-4e8f-9d7a-2c4b5e6f7a81)`;

/* ------------------------------------------------------------------ */
/* The lesson                                                          */
/* ------------------------------------------------------------------ */

export default function DeploymentsAndProbes() {
  return (
    <>
      <Lead>
        Shipping a new version means replacing every running copy of your app while people are using it. A Deployment
        does it carefully: start a few new pods, wait until they prove they are ready, retire a few old ones, repeat. The
        one thing it needs from you is an honest answer to a simple question: are you ready?
      </Lead>

      <h2>A rolling update, a few pods at a time</h2>
      <p>
        When you change a Deployment’s pod template, usually by giving it a new image, the Deployment creates a second{' '}
        <Term def="The object that keeps N identical pods running. A Deployment owns one ReplicaSet per version of your pod template.">
          ReplicaSet
        </Term>{' '}
        for the new version. Then it shifts pods from the old ReplicaSet to the new one, step by step. Two numbers set
        the pace:
      </p>
      <ul>
        <li>
          <b>maxSurge</b>: how many <i>extra</i> pods may exist during the update. More surge means a faster rollout
          but more spare capacity needed.
        </li>
        <li>
          <b>maxUnavailable</b>: how many pods may be <i>missing</i> from the ready count. More means faster, but less
          capacity while it runs.
        </li>
      </ul>
      <p>
        Both default to 25% of the replicas. With four replicas, that’s one pod each. Press play and watch the limits at
        work. Then try <code>maxUnavailable: 0</code>, and finally break v2.
      </p>

      <RolloutLab />

      <p>
        Notice the order: a v1 pod is only removed once a v2 pod is <b>ready</b>, unless maxUnavailable allows a gap.
        And when v2 is broken, the rollout simply stops. The old pods keep serving, and nothing gets worse. In YAML, the
        safe setting looks like this:
      </p>

      <CodeBlock title="web.yaml (part)" lang="yaml" code={STRATEGY_YAML} highlight={[6, 7]} />

      <p>Starting a rollout, watching it and undoing it are one command each:</p>

      <CodeBlock title="Terminal" lang="text" code={ROLLOUT_SESSION} />

      <h2>Three probes, three questions</h2>
      <p>
        A rollout is only as safe as the signal “this pod is ready”. Kubernetes gets that signal from{' '}
        <Term def="A small check the kubelet runs against your container on a schedule: an HTTP request, a TCP connection or a command. Success or failure decides what happens next.">
          probes
        </Term>
        . The kubelet runs them against your container every few seconds, and each kind of probe asks a different
        question with a different consequence.
      </p>

      <ProbesFigure />

      <Table
        head={['Probe', 'The question', 'When it fails']}
        rows={[
          ['startup', 'Has it finished starting?', 'Keeps the other probes off until it passes. Too slow: restart.'],
          ['readiness', 'Can it take traffic right now?', 'Taken out of the Service. Never restarted.'],
          ['liveness', 'Is it alive, or stuck?', 'The container is killed and restarted.'],
        ]}
      />

      <p>
        Most web apps want all three: a generous startup probe for slow boots, a readiness probe that reflects whether
        the app can serve, and a liveness probe that only fails when the process is truly stuck.
      </p>

      <CodeBlock title="web.yaml (container)" lang="yaml" code={PROBES_YAML} highlight={[4, 10, 16]} />

      <h2>When probes lie</h2>
      <p>
        A wrong probe is worse than no probe. Here are the two classic mistakes, a typo in the probe’s path, and how
        differently they fail:
      </p>

      <CodeTabs
        tabs={[
          { label: 'Bad readiness probe', lang: 'text', code: BAD_READINESS },
          { label: 'Bad liveness probe', lang: 'text', code: BAD_LIVENESS },
        ]}
      />

      <p>
        The bad readiness probe is the <b>safe</b> failure: the new pods never get traffic, the rollout stalls and
        users keep using v1. After ten minutes without progress (<code>progressDeadlineSeconds</code>), the rollout is
        marked as failed. The bad liveness probe is the <b>dangerous</b> one: every pod it touches is restarted over and
        over, with longer and longer waits in between. That waiting state is what{' '}
        <code>CrashLoopBackOff</code> means.
      </p>

      <Warning title="Never check other services in a liveness probe">
        It is tempting to make <code>/healthz</code> check the database too. Then the database has a slow minute, every
        pod’s liveness probe fails at once, and Kubernetes restarts your whole app in a loop, turning a blip into an
        outage. Liveness should only ask “is this process stuck?”. Put dependency checks, if anywhere, in readiness.
      </Warning>

      <Deeper title="How does rollback work?">
        <p>
          Every template change creates a new ReplicaSet, and the Deployment keeps the old ones, scaled to zero, as
          history (the last 10 by default, set by <code>revisionHistoryLimit</code>). Changing only the number of replicas
          doesn’t create a new one.
        </p>
        <p>
          So <code>kubectl rollout undo</code> isn’t magic: it points the Deployment back at the previous template, and
          the same rolling update runs in reverse, with the same surge and availability limits.{' '}
          <code>kubectl rollout history deployment/web</code> lists the revisions you can go back to.
        </p>
      </Deeper>

      <InProduction title="Shut down gracefully">
        When a pod is removed, two things start at the same moment: the kubelet tells its container to stop (it runs
        any <code>preStop</code> hook, then sends <code>SIGTERM</code>), and the pod is taken out of the Service. They
        race, so for a second or two the pod may still receive new requests. A short <code>preStop</code> sleep lets
        those arrive safely. Then the app should finish in-flight requests and exit before the grace period ends (30
        seconds by default), or it gets a <code>SIGKILL</code>.
      </InProduction>

      <Quiz
        question="During a rollout with maxUnavailable: 0, the new version’s readiness probe never passes. What do users see?"
        options={[
          'Errors, because the new pods get traffic anyway',
          'Nothing changes: the old pods keep serving and the rollout waits',
          'Kubernetes rolls back to the old version automatically',
          'An outage, because the old pods are deleted first',
        ]}
        answer={1}
        explain="Old pods are only removed when new ones are ready, and unready pods get no traffic. So v1 keeps serving and the rollout stalls, until it’s marked as failed. Kubernetes doesn’t roll back on its own: you run kubectl rollout undo, or a tool like Argo Rollouts does it for you."
      />

      <Takeaways
        items={[
          <>
            A rolling update swaps pods <b>a few at a time</b>: <code>maxSurge</code> limits the extras,{' '}
            <code>maxUnavailable</code> limits the gaps.
          </>,
          <>
            <b>Readiness</b> decides traffic, <b>liveness</b> decides restarts, <b>startup</b> buys time for slow boots.
            Only ready pods receive requests.
          </>,
          <>
            A failing readiness probe stalls a rollout <b>safely</b>. A wrong liveness probe causes a restart loop, so
            keep it simple and never point it at a dependency.
          </>,
        ]}
      />
    </>
  );
}
