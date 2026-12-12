import React, { useState } from 'react';
import {
  ChevronRight,
  CircleCheck,
  CircleDashed,
  Crosshair,
  Database,
  Package,
  Play,
  Search,
  ShoppingCart,
  Waypoints,
} from 'lucide-react';
import {
  Arrow,
  Chip,
  CodeBlock,
  CodeCard,
  Deeper,
  Figure,
  InProduction,
  Lead,
  Node,
  Quiz,
  Row,
  Takeaways,
  Term,
  Terminal,
  Warning,
  type TermCommand,
} from '../../../learn';

/* ------------------------------------------------------------------ */
/* Figure 1: every status is a step that failed                        */
/* ------------------------------------------------------------------ */

const GATES = [
  { label: 'Scheduled', icon: Crosshair },
  { label: 'Image pulled', icon: Package },
  { label: 'Keeps running', icon: Play },
  { label: 'Ready', icon: CircleCheck },
  { label: 'Gets traffic', icon: Waypoints },
];

const HEADER = 'NAME                  READY   STATUS             RESTARTS      AGE';

const TRIAGE: { fail: number; row: string; title: string; evidence: string; mark: number[] }[] = [
  {
    fail: 0,
    row: 'web-7d9f8c6b5-x2kq9   0/1     Pending            0             5m',
    title: 'kubectl describe pod …',
    evidence: 'Warning  FailedScheduling  default-scheduler\n0/3 nodes are available: 3 Insufficient memory.',
    mark: [2],
  },
  {
    fail: 1,
    row: 'web-7d9f8c6b5-x2kq9   0/1     ImagePullBackOff   0             5m',
    title: 'kubectl describe pod …',
    evidence: 'Warning  Failed  kubelet\nFailed to pull image "example/web:2.01": … not found',
    mark: [2],
  },
  {
    fail: 2,
    row: 'web-7d9f8c6b5-x2kq9   0/1     CrashLoopBackOff   5 (40s ago)   5m',
    title: 'kubectl logs … --previous',
    evidence: 'starting web 2.0\nError: environment variable DATABASE_URL is not set',
    mark: [2],
  },
  {
    fail: 2,
    row: 'web-7d9f8c6b5-x2kq9   0/1     OOMKilled          3 (2s ago)    5m',
    title: 'kubectl describe pod …',
    evidence: 'Last State:  Terminated\n  Reason:    OOMKilled\n  Exit Code: 137',
    mark: [2, 3],
  },
  {
    fail: 3,
    row: 'web-7d9f8c6b5-x2kq9   0/1     Running            0             5m',
    title: 'kubectl describe pod …',
    evidence: 'Warning  Unhealthy  kubelet\nReadiness probe failed: HTTP probe failed with statuscode: 503',
    mark: [2],
  },
  {
    fail: 4,
    row: 'web-7d9f8c6b5-x2kq9   1/1     Running            0             5m',
    title: 'kubectl get endpoints web',
    evidence: 'NAME   ENDPOINTS   AGE\nweb    <none>      3d',
    mark: [2],
  },
];

const triageSteps = [
  <>
    <b>Pending</b>: no node can take the pod. <code>describe</code> shows the scheduler’s reason: not enough CPU or
    memory, or a taint or selector that no node matches.
  </>,
  <>
    <b>ImagePullBackOff</b>: the node can’t download the image. Usually a typo in the name or tag, or a private
    registry without credentials.
  </>,
  <>
    <b>CrashLoopBackOff</b>: the container starts, exits, and is restarted after longer and longer pauses. Its last
    words are in its logs.
  </>,
  <>
    <b>OOMKilled</b>: the container went over its memory limit and the kernel killed it (exit code 137). Raise the limit
    or fix the leak.
  </>,
  <>
    <b>Running, but 0/1 ready</b>: the readiness probe fails, so the pod gets no traffic. <code>describe</code> shows
    what the probe got back.
  </>,
  <>
    All pods <b>Ready</b>, yet requests fail? Check the Service. No endpoints means its selector matches no ready pod.
  </>,
];

function TriageFigure() {
  return (
    <Figure title="Every status is a step that failed" steps={triageSteps}>
      {(step) => {
        const c = TRIAGE[step];
        return (
          <div className="mx-auto grid w-full max-w-[720px] gap-4">
            <div className="flex flex-wrap items-center justify-center gap-x-1 gap-y-2">
              {GATES.map((g, i) => {
                const Icon = g.icon;
                const st = i < c.fail ? 'ok' : i === c.fail ? 'bad' : 'todo';
                return (
                  <React.Fragment key={g.label}>
                    {i > 0 && <ChevronRight className="size-3.5 shrink-0 text-ink-4" aria-hidden />}
                    <span
                      className={[
                        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[12px] leading-none transition-colors duration-300',
                        st === 'ok'
                          ? 'border-ok-line bg-ok-soft text-ok'
                          : st === 'bad'
                            ? 'border-bad-line bg-bad-soft font-semibold text-bad shadow-[0_0_0_3px_var(--color-bad-soft)]'
                            : 'border-dashed border-line-3 text-ink-4',
                      ].join(' ')}
                    >
                      <Icon className="size-3.5" aria-hidden />
                      {g.label}
                    </span>
                  </React.Fragment>
                );
              })}
            </div>
            <CodeCard title="kubectl get pods" code={`${HEADER}\n${c.row}`} highlight={[2]} />
            <CodeCard title={c.title} code={c.evidence} highlight={c.mark} />
          </div>
        );
      }}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 2: a case to solve                                           */
/* ------------------------------------------------------------------ */

interface Case {
  listed: boolean;
  exitCode: boolean;
  refused: boolean;
  noEndpoints: boolean;
  labels: boolean;
  fixed: boolean;
}
const START: Case = { listed: false, exitCode: false, refused: false, noEndpoints: false, labels: false, fixed: false };

const stage = (c: Case) => (c.fixed ? 5 : c.labels ? 4 : c.noEndpoints ? 3 : c.refused ? 2 : c.listed ? 1 : 0);

const PODS_BROKEN = `NAME                       READY   STATUS             RESTARTS      AGE
checkout-6b8f9d4c7-k2x9p   0/1     CrashLoopBackOff   5 (52s ago)   4m10s
checkout-6b8f9d4c7-m4qzt   0/1     CrashLoopBackOff   5 (47s ago)   4m10s
postgres-0                 1/1     Running            0             12d`;

const PODS_FIXED = `NAME                       READY   STATUS    RESTARTS      AGE
checkout-6b8f9d4c7-k2x9p   1/1     Running   6 (12s ago)   5m31s
checkout-6b8f9d4c7-m4qzt   1/1     Running   6 (9s ago)    5m31s
postgres-0                 1/1     Running   0             12d`;

const LABELS_BROKEN = `NAME                       READY   STATUS             RESTARTS      AGE     LABELS
checkout-6b8f9d4c7-k2x9p   0/1     CrashLoopBackOff   5 (52s ago)   4m10s   app=checkout,pod-template-hash=6b8f9d4c7
checkout-6b8f9d4c7-m4qzt   0/1     CrashLoopBackOff   5 (47s ago)   4m10s   app=checkout,pod-template-hash=6b8f9d4c7
postgres-0                 1/1     Running            0             12d     app=postgresql,apps.kubernetes.io/pod-index=0,controller-revision-hash=postgres-5d7c9b8f6,statefulset.kubernetes.io/pod-name=postgres-0`;

const LABELS_FIXED = `NAME                       READY   STATUS    RESTARTS      AGE     LABELS
checkout-6b8f9d4c7-k2x9p   1/1     Running   6 (12s ago)   5m31s   app=checkout,pod-template-hash=6b8f9d4c7
checkout-6b8f9d4c7-m4qzt   1/1     Running   6 (9s ago)    5m31s   app=checkout,pod-template-hash=6b8f9d4c7
postgres-0                 1/1     Running   0             12d     app=postgresql,apps.kubernetes.io/pod-index=0,controller-revision-hash=postgres-5d7c9b8f6,statefulset.kubernetes.io/pod-name=postgres-0`;

const describeCheckout = (name: string, fixed: boolean) => `Name:             ${name}
Namespace:        default
Node:             node-2/10.0.0.12
Status:           Running
Containers:
  checkout:
    Image:          example/checkout:2.4.0
    State:          ${fixed ? 'Running' : 'Waiting'}
${fixed ? '' : '      Reason:       CrashLoopBackOff\n'}    Last State:     Terminated
      Reason:       Error
      Exit Code:    1
    Ready:          ${fixed ? 'True' : 'False'}
    Restart Count:  ${fixed ? 6 : 5}
    Environment:
      DATABASE_HOST:  postgres
      DATABASE_PORT:  5432
Events:
  Type     Reason   Age                  From     Message
  ----     ------   ----                 ----     -------
${
  fixed
    ? '  Normal   Started  12s (x7 over 5m24s)  kubelet  Started container checkout'
    : `  Warning  BackOff  14s (x19 over 4m3s)  kubelet  Back-off restarting failed container checkout in pod ${name}_default(5d2e8a41-7c3b-4f6e-9a1d-0b8c2e4f6a73)`
}`;

const CRASH_LOGS = `09:45:32 INFO  starting checkout 2.4.0
09:45:32 INFO  connecting to postgres:5432
09:45:32 ERROR connect ECONNREFUSED 10.96.112.40:5432
09:45:32 FATAL database unreachable, exiting`;

const GOOD_LOGS = `09:46:19 INFO  starting checkout 2.4.0
09:46:19 INFO  connecting to postgres:5432
09:46:19 INFO  connected
09:46:19 INFO  listening on :8080`;

const describeService = (fixed: boolean) => `Name:              postgres
Namespace:         default
Labels:            app=postgresql
Selector:          app=${fixed ? 'postgresql' : 'postgres'}
Type:              ClusterIP
IP:                10.96.112.40
Port:              <unset>  5432/TCP
TargetPort:        5432/TCP
Endpoints:         ${fixed ? '10.1.2.9:5432' : '<none>'}
Events:            <none>`;

const ENDPOINTS_WARNING = 'Warning: v1 Endpoints is deprecated in v1.33+; use discovery.k8s.io/v1 EndpointSlice';

const POD = String.raw`(?:pods?|po)`;
const SVC = String.raw`(?:services?|svc)`;
const CHECKOUT = String.raw`checkout-6b8f9d4c7-(?:k2x9p|m4qzt)`;
const re = (src: string) => new RegExp(`^${src}$`);

const caseCommands: TermCommand<Case>[] = [
  {
    cmd: 'kubectl get pods',
    match: (s) => re(`kubectl get ${POD}`).test(s),
    when: (c) => !c.listed || c.fixed,
    run: (c) => ({ out: c.fixed ? PODS_FIXED : PODS_BROKEN, state: { ...c, listed: true } }),
  },
  {
    cmd: 'kubectl describe pod checkout-6b8f9d4c7-k2x9p',
    match: (s) => re(`kubectl describe (?:${POD} |${POD}/)${CHECKOUT}`).test(s),
    when: (c) => stage(c) === 1 && !c.exitCode,
    run: (c, s) => {
      const name = s.includes('m4qzt') ? 'checkout-6b8f9d4c7-m4qzt' : 'checkout-6b8f9d4c7-k2x9p';
      return { out: describeCheckout(name, c.fixed), state: { ...c, listed: true, exitCode: true } };
    },
  },
  {
    cmd: 'kubectl logs checkout-6b8f9d4c7-k2x9p --previous',
    match: (s) => re(`kubectl logs(?: (?:--previous|-p))? (?:pod/)?${CHECKOUT}(?: (?:--previous|-p))?`).test(s),
    when: (c) => stage(c) === 1,
    run: (c, s) => {
      const previous = / (?:--previous|-p)\b/.test(s);
      // While a container waits to restart, plain "logs" also shows the crashed one.
      const out = c.fixed && !previous ? GOOD_LOGS : CRASH_LOGS;
      return { out, state: { ...c, listed: true, refused: true } };
    },
  },
  {
    cmd: 'kubectl get service postgres',
    match: (s) => re(`kubectl get ${SVC} postgres`).test(s),
    when: (c) => stage(c) === 2,
    run: () => ({
      out: `NAME       TYPE        CLUSTER-IP     EXTERNAL-IP   PORT(S)    AGE
postgres   ClusterIP   10.96.112.40   <none>        5432/TCP   12d`,
    }),
  },
  {
    cmd: 'kubectl get endpoints postgres',
    match: (s) => re(`kubectl get (?:endpoints|ep) postgres`).test(s),
    when: (c) => stage(c) === 2 || c.fixed,
    run: (c) => ({
      out: c.fixed
        ? `${ENDPOINTS_WARNING}\nNAME       ENDPOINTS       AGE\npostgres   10.1.2.9:5432   12d`
        : `${ENDPOINTS_WARNING}\nNAME       ENDPOINTS   AGE\npostgres   <none>      12d`,
      state: { ...c, noEndpoints: true },
    }),
  },
  {
    cmd: 'kubectl describe service postgres',
    match: (s) => re(`kubectl describe (?:${SVC} |${SVC}/)postgres`).test(s),
    when: (c) => stage(c) === 3,
    run: (c) => ({ out: describeService(c.fixed), state: { ...c, noEndpoints: true } }),
  },
  {
    cmd: 'kubectl get pods --show-labels',
    match: (s) =>
      re(`kubectl get ${POD}(?: postgres-0)? --show-labels`).test(s) ||
      re(`kubectl get ${POD} --show-labels(?: postgres-0)?`).test(s),
    when: (c) => stage(c) === 3,
    run: (c) => ({
      out: c.fixed ? LABELS_FIXED : LABELS_BROKEN,
      state: { ...c, labels: true },
    }),
  },
  {
    cmd: 'kubectl set selector service postgres app=postgresql',
    match: (s) => re(`kubectl set selector (?:${SVC} postgres|${SVC}/postgres) app=postgresql`).test(s),
    when: (c) => stage(c) === 4,
    run: (c) => ({ out: 'service/postgres selector updated', state: { ...c, fixed: true } }),
  },
  // Other spellings and side paths a learner might try.
  {
    cmd: 'kubectl patch service postgres',
    hidden: true,
    match: (s) =>
      re(`kubectl patch (?:${SVC} postgres|${SVC}/postgres) .*`).test(s) &&
      s.replace(/\s/g, '').includes('"app":"postgresql"'),
    run: (c) => ({ out: 'service/postgres patched', state: { ...c, fixed: true } }),
  },
  {
    cmd: 'kubectl get endpointslices',
    hidden: true,
    match: (s) => re(String.raw`kubectl get endpointslices? (?:-l ?|--selector[ =])kubernetes\.io/service-name=postgres`).test(s),
    run: (c) => ({
      out: c.fixed
        ? `NAME             ADDRESSTYPE   PORTS   ENDPOINTS   AGE\npostgres-7xk2p   IPv4          5432    10.1.2.9    12d`
        : `NAME             ADDRESSTYPE   PORTS     ENDPOINTS   AGE\npostgres-7xk2p   IPv4          <unset>   <unset>     12d`,
      state: { ...c, noEndpoints: true },
    }),
  },
  {
    cmd: 'kubectl get pods -l app=postgres',
    hidden: true,
    match: (s) => re(`kubectl get ${POD} (?:-l ?|--selector[ =])app=postgres`).test(s),
    run: () => ({ out: 'No resources found in default namespace.' }),
  },
  {
    cmd: 'kubectl get pods -l app=postgresql',
    hidden: true,
    match: (s) => re(`kubectl get ${POD} (?:-l ?|--selector[ =])app=postgresql`).test(s),
    run: (c) => ({
      out: `NAME         READY   STATUS    RESTARTS   AGE\npostgres-0   1/1     Running   0          12d`,
      state: { ...c, labels: true },
    }),
  },
  {
    cmd: 'kubectl describe pod postgres-0',
    hidden: true,
    match: (s) => re(`kubectl describe (?:${POD} |${POD}/)postgres-0`).test(s),
    run: (c) => ({
      out: `Name:             postgres-0
Namespace:        default
Node:             node-3/10.0.0.13
Labels:           app=postgresql
                  apps.kubernetes.io/pod-index=0
                  controller-revision-hash=postgres-5d7c9b8f6
                  statefulset.kubernetes.io/pod-name=postgres-0
Status:           Running
IP:               10.1.2.9
Controlled By:    StatefulSet/postgres
Containers:
  postgres:
    Image:          postgres:17
    State:          Running
    Ready:          True
    Restart Count:  0`,
      state: { ...c, labels: true },
    }),
  },
  {
    cmd: 'kubectl get services',
    hidden: true,
    match: (s) => re(`kubectl get ${SVC}`).test(s),
    run: () => ({
      out: `NAME         TYPE        CLUSTER-IP     EXTERNAL-IP   PORT(S)    AGE
checkout     ClusterIP   10.96.48.211   <none>        80/TCP     40d
kubernetes   ClusterIP   10.96.0.1      <none>        443/TCP    90d
postgres     ClusterIP   10.96.112.40   <none>        5432/TCP   12d`,
    }),
  },
  {
    cmd: 'kubectl label pod postgres-0',
    hidden: true,
    match: (s) => re(`kubectl label ${POD} postgres-0 .*`).test(s),
    run: () => ({
      error: true,
      out: '# Careful: postgres-0 belongs to a StatefulSet that selects app=postgresql. Relabel the pod and you break that. Fix the Service instead.',
    }),
  },
  {
    cmd: 'kubectl edit service postgres',
    hidden: true,
    match: (s) => /^kubectl edit /.test(s),
    run: () => ({
      error: true,
      out: '# This practice terminal has no editor. Try kubectl set selector, or kubectl patch.',
    }),
  },
];

type ClueState = 'done' | 'partial' | 'todo';

function CaseMap({ c }: { c: Case }) {
  return (
    <Row gap={3}>
      <Node
        size="sm"
        icon={ShoppingCart}
        label="checkout"
        sub={c.fixed ? '2/2 ready' : 'CrashLoopBackOff'}
        tone={c.fixed ? 'ok' : 'bad'}
      />
      <Arrow label="postgres:5432" flow={c.fixed} dashed={!c.fixed} tone={c.fixed ? undefined : 'bad'} />
      <Node size="sm" icon={Waypoints} label="Service: postgres" sub="10.96.112.40" active={c.noEndpoints && !c.fixed} />
      <Arrow
        label={c.fixed ? 'selects it' : c.labels ? 'no match' : c.noEndpoints ? 'no endpoints' : '?'}
        flow={c.fixed}
        dashed={!c.fixed}
        tone={c.fixed ? undefined : c.noEndpoints ? 'bad' : 'muted'}
      />
      <Node size="sm" icon={Database} label="postgres-0" sub="Running · 10.1.2.9" />
    </Row>
  );
}

function CaseNotes({ c }: { c: Case }) {
  const clues: { state: ClueState; q: string; a: React.ReactNode; hint: React.ReactNode }[] = [
    {
      state: c.listed ? 'done' : 'todo',
      q: 'What’s broken?',
      a: (
        <>
          Both <b>checkout</b> pods are in CrashLoopBackOff. <b>postgres-0</b> is Running.
        </>
      ),
      hint: <>Start with the list of pods.</>,
    },
    {
      state: c.refused ? 'done' : c.exitCode ? 'partial' : 'todo',
      q: 'Why do they crash?',
      a: c.refused ? (
        <>
          The app can’t connect to <code>10.96.112.40:5432</code> (connection refused), so it exits.
        </>
      ) : (
        <>Exit code 1: the app quit on its own. Its logs should say why.</>
      ),
      hint: <>Describe a checkout pod, then read its logs.</>,
    },
    {
      state: c.noEndpoints ? 'done' : 'todo',
      q: 'Is anything behind the Service?',
      a: (
        <>
          No. <b>postgres</b> has <b>no endpoints</b>: no ready pod matches its selector.
        </>
      ),
      hint: <>10.96.112.40 is the postgres Service. Check its endpoints.</>,
    },
    {
      state: c.labels ? 'done' : 'todo',
      q: 'Why doesn’t the pod match?',
      a: (
        <>
          The Service selects <code>app=postgres</code>, but the pod is labelled <code>app=postgresql</code>.
        </>
      ),
      hint: <>Compare the Service’s selector with the pod’s labels.</>,
    },
    {
      state: c.fixed ? 'done' : 'todo',
      q: 'Fix it',
      a: <>Selector fixed. The Service has an endpoint again, and checkout starts cleanly.</>,
      hint: <>Point the Service’s selector at the label the pod really has.</>,
    },
  ];
  const next = clues.findIndex((x) => x.state !== 'done');

  return (
    <div className="min-w-0">
      <div className="rounded-2xl border border-line-2 bg-surface p-3.5 sm:p-4">
        <div className="mb-3 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-ink">
            <Search className="size-4 text-ink-3" aria-hidden /> Case notes
          </span>
          <Chip tone={c.fixed ? 'ok' : 'neutral'} solid={c.fixed}>
            {c.fixed ? 'solved' : `${clues.filter((x) => x.state === 'done').length}/5`}
          </Chip>
        </div>
        <ol className="grid gap-2.5">
          {clues.map((x, i) => (
            <li key={x.q} className="flex gap-2.5">
              {x.state === 'done' ? (
                <CircleCheck className="mt-[1px] size-4 shrink-0 text-ok" aria-hidden />
              ) : (
                <CircleDashed
                  className={`mt-[1px] size-4 shrink-0 ${i === next ? 'text-accent' : 'text-ink-4'}`}
                  aria-hidden
                />
              )}
              <div className="min-w-0 text-[13px] leading-snug">
                <div className={x.state === 'todo' && i !== next ? 'text-ink-4' : 'font-medium text-ink'}>{x.q}</div>
                {x.state !== 'todo' && <div className="mt-0.5 text-ink-2">{x.a}</div>}
                {i === next && <div className="mt-0.5 text-accent-ink">{x.hint}</div>}
              </div>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

function CaseLab() {
  const [c, setC] = useState<Case>(START);
  const [session, setSession] = useState(0);
  return (
    <Figure
      title="Case: checkout is down"
      kind="live"
      onReset={() => {
        setC(START);
        setSession((n) => n + 1);
      }}
    >
      <div className="grid gap-6">
        <CaseMap c={c} />
        <div className="grid items-start gap-6 lg:grid-cols-[1.15fr_1fr]">
          <Terminal
            key={session}
            title="bash"
            commands={caseCommands}
            state={c}
            onState={setC}
            height={340}
            intro={[
              '# After last night’s cleanup, the checkout service is down.',
              '# Find out why, then fix it. Type a command or pick one below.',
            ]}
          />
          <CaseNotes c={c} />
        </div>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Code                                                                */
/* ------------------------------------------------------------------ */

const FOUR_COMMANDS = `# 1. What state is everything in?
kubectl get pods

# 2. Why? Events, the last exit code, probe failures
kubectl describe pod <pod>

# 3. What did the crashed container say?
kubectl logs <pod> --previous

# 4. Does the Service have any pods behind it?
kubectl get endpointslices -l kubernetes.io/service-name=<service>`;

/* ------------------------------------------------------------------ */
/* The lesson                                                          */
/* ------------------------------------------------------------------ */

export default function Debugging() {
  return (
    <>
      <Lead>
        When a pod won’t run, Kubernetes nearly always tells you why. You just have to know where to look. A pod’s status
        names the step of its life that failed, and two or three commands show you the reason.
      </Lead>

      <h2>Read the status, find the step</h2>
      <p>
        Every pod goes through the same steps: it is scheduled onto a node, the node pulls its image, the container
        starts and keeps running, it passes its readiness probe, and its Service sends it traffic. When something breaks,
        the status in <code>kubectl get pods</code> tells you which step failed, and each step has its own usual
        suspects.
      </p>

      <TriageFigure />

      <p>
        The <b>BackOff</b> in those names means Kubernetes keeps retrying, but waits longer each time: 10 seconds, then
        20, then 40, up to five minutes. That is why a broken pod can look “stuck”: it is just waiting for its next try.
      </p>

      <h2>Four commands that find most problems</h2>
      <p>
        You rarely need more than these. Run them in this order and stop as soon as one of them explains the problem.
      </p>

      <CodeBlock title="Your first four commands" lang="bash" code={FOUR_COMMANDS} highlight={[2, 5, 8, 11]} />

      <p>
        <code>kubectl describe</code> is the workhorse. Besides the pod’s settings, it shows the last time each container
        stopped (with the reason and{' '}
        <Term def="The number a process returns when it ends. 0 means success; anything else means it failed or was killed.">
          exit code
        </Term>
        ) and, at the bottom, the pod’s recent{' '}
        <Term def="Short records Kubernetes components write about what happened to an object: scheduled, pulled, started, killed, failed a probe.">
          events
        </Term>
        : failed scheduling, image pulls, probe failures and restarts.
      </p>

      <Warning title="Plain kubectl logs may show the wrong container">
        <code>kubectl logs</code> shows the container that is running now. If it just restarted, that is a fresh
        container with almost nothing to say. Add <code>--previous</code> to see the output of the one that crashed.
      </Warning>

      <h2>Solve a real case</h2>
      <p>
        Your turn. The checkout service is down, and nothing about it changed. Use the terminal to find out why, then
        fix it. The case notes fill in as you go.
      </p>

      <CaseLab />

      <p>
        Notice the shape of the hunt: the symptom (a crash loop) was two hops away from the cause (a Service whose
        selector no longer matched). Follow what each answer points at, one step at a time, instead of guessing. Most
        Kubernetes problems are solved by reading, not by restarting.
      </p>

      <Deeper title="Exit codes, and debugging minimal images">
        <p>
          Exit codes above 128 mean the process was killed by a signal: 128 + the signal number. <b>137</b> is 128 + 9,
          SIGKILL: the memory limit was hit, or the process ignored a stop request for too long. <b>143</b> is 128 + 15,
          SIGTERM: a normal, polite stop. <b>1</b> is usually the app reporting its own error, so read its logs.
        </p>
        <p>
          Many production images contain no shell at all, so <code>kubectl exec</code> has nothing to run.{' '}
          <code>kubectl debug</code> adds a temporary container with your tools to a running pod, sharing its network
          and, optionally, its processes.
        </p>
      </Deeper>

      <InProduction title="Don’t rely on kubectl alone">
        Events are kept for only an hour by default, and a deleted pod’s logs go with it. Ship logs, metrics and events
        to a central system, and alert on the patterns from this lesson: restart counts that keep climbing, pods stuck
        in Pending, readiness probes failing and Services without endpoints.
      </InProduction>

      <Quiz
        question="kubectl describe pod shows Last State: Terminated, Reason: OOMKilled, Exit Code: 137. What should you do?"
        options={[
          'Raise the CPU limit',
          'Raise the memory limit, or find the memory leak',
          'Fix the readiness probe',
          'Delete the pod so it gets pulled again',
        ]}
        answer={1}
        explain="OOMKilled means the container needed more memory than its limit, so the kernel killed it (137 = killed by signal 9). A CPU limit only slows a container down; it never kills it."
      />

      <Takeaways
        items={[
          <>
            A pod’s status names the failed step: <b>Pending</b> (no node), <b>ImagePullBackOff</b> (image),{' '}
            <b>CrashLoopBackOff</b> or <b>OOMKilled</b> (the app), <b>not ready</b> (probe).
          </>,
          <>
            <code>kubectl describe pod</code> shows events and the last exit. <code>kubectl logs --previous</code> shows
            what a crashed container said.
          </>,
          <>
            If pods are healthy but requests fail, check the Service’s <b>endpoints</b>. None means its selector matches
            no ready pod.
          </>,
        ]}
      />
    </>
  );
}
