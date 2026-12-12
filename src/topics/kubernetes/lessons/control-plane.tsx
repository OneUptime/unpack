import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Bot,
  Box,
  Brain,
  CircleCheck,
  CircleX,
  Crosshair,
  Database,
  RefreshCw,
  ServerCog,
  Shuffle,
  SquareTerminal,
  TriangleAlert,
  type LucideIcon,
} from 'lucide-react';
import {
  Analogy,
  Arrow,
  Brick,
  CodeBlock,
  Controls,
  Deeper,
  Figure,
  Group,
  InProduction,
  Insight,
  Lead,
  Node,
  Quiz,
  SceneLabel,
  Segmented,
  Sequence,
  Takeaways,
  Term,
  type SeqActor,
  type SeqMessage,
} from '../../../learn';
import { Machine, Pod } from '../figures/parts';

/* ------------------------------------------------------------------ */
/* Figure 1: the map                                                   */
/* ------------------------------------------------------------------ */

const mapSteps = [
  <>
    A cluster has two halves. The <b>control plane</b> decides what should run where. The <b>worker nodes</b> are the
    machines that actually run your containers.
  </>,
  <>
    The <b>API server</b> is the only front door. kubectl, dashboards, controllers and kubelets all read and write
    through it, and it checks every request first.
  </>,
  <>
    Behind it sits <b>etcd</b>, a small and very reliable database holding every object in the cluster. Only the API
    server ever talks to it.
  </>,
  <>
    The <b>scheduler</b> picks a node for each new pod. The <b>controller manager</b> runs dozens of control loops,
    like the ReplicaSet loop from the last lesson.
  </>,
  <>
    On each node, the <b>kubelet</b> runs the pods assigned to it through the <b>container runtime</b>.{' '}
    <b>kube-proxy</b> sets up the routing for Service traffic.
  </>,
];

function ControlPlaneMap({ step }: { step: number }) {
  const cp = step >= 1 && step <= 3;
  return (
    <div className="flex flex-col items-center gap-1.5">
      <Node size="sm" icon={SquareTerminal} label="kubectl" sub="you" active={step === 1} dim={step >= 2} />
      <Arrow dir="down" length={26} flow={step === 1} active={step === 1} />
      <Group label="control plane" icon={Brain} dashed={false} active={step === 0} dim={step === 4} className="w-full">
        <Node
          icon={ServerCog}
          label="API server"
          sub="the front door"
          active={step === 1}
          className="w-full justify-center"
        />
        <div className="grid grid-cols-3 gap-2">
          {[2, 3, 3].map((focus, i) => (
            <div key={i} className="flex justify-center">
              <Arrow dir="down" both length={28} flow={step === focus} active={step === focus} />
            </div>
          ))}
        </div>
        <div className="grid grid-cols-3 gap-2">
          <Node size="sm" stacked icon={Database} label="etcd" sub="the memory" active={step === 2} dim={cp && step !== 2} />
          <Node size="sm" stacked icon={Crosshair} label="scheduler" sub="picks nodes" active={step === 3} dim={cp && step !== 3} />
          <Node
            size="sm"
            stacked
            icon={RefreshCw}
            label="controller manager"
            sub="the loops"
            active={step === 3}
            dim={cp && step !== 3}
          />
        </div>
      </Group>
    </div>
  );
}

function WorkerNodes({ step }: { step: number }) {
  const focus = step === 4;
  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-1">
      {[
        { name: 'node-1', pods: ['web-a', 'api-x'] },
        { name: 'node-2', pods: ['web-b', 'db-0'] },
      ].map((n, i) => (
        <Machine key={n.name} name={n.name} active={(focus && i === 0) || step === 0} dim={step >= 1 && step <= 3}>
          <div className="grid grid-cols-2 gap-1.5">
            <Brick size="sm" icon={Bot} label="kubelet" state={focus ? 'active' : 'normal'} />
            <Brick size="sm" icon={Shuffle} label="kube-proxy" state={focus ? 'active' : 'normal'} />
          </div>
          <Brick size="sm" icon={Box} label="container runtime" state={focus ? 'active' : 'normal'} />
          <div className="mt-1 grid grid-cols-2 gap-1.5">
            {n.pods.map((p) => (
              <Pod key={p} name={p} />
            ))}
          </div>
        </Machine>
      ))}
    </div>
  );
}

function ClusterMap() {
  return (
    <Figure title="Who’s who in a cluster" steps={mapSteps}>
      {(step) => (
        <div className="mx-auto grid w-full max-w-[920px] items-center gap-3 lg:grid-cols-[minmax(0,1.2fr)_104px_minmax(0,1fr)] lg:gap-2">
          <ControlPlaneMap step={step} />
          <div className="hidden h-full lg:flex">
            <Arrow dir="right" both label="watch · report" flow={step === 4} active={step === 0 || step === 4} />
          </div>
          <Arrow
            dir="down"
            both
            label="watch · report"
            flow={step === 4}
            active={step === 0 || step === 4}
            className="lg:hidden"
          />
          <WorkerNodes step={step} />
        </div>
      )}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 2: one kubectl apply, message by message                     */
/* ------------------------------------------------------------------ */

const ACTORS: SeqActor[] = [
  { key: 'cli', label: 'kubectl', icon: SquareTerminal },
  { key: 'ctl', label: 'controllers', icon: RefreshCw },
  { key: 'api', label: 'API server', icon: ServerCog },
  { key: 'sch', label: 'scheduler', icon: Crosshair },
  { key: 'kub', label: 'kubelet', sub: 'node-2', icon: Bot },
];

const MESSAGES: SeqMessage[] = [
  { from: 'cli', to: 'api', label: 'apply web.yaml' },
  { from: 'api', to: 'api', label: 'save in etcd' },
  { from: 'api', to: 'ctl', label: 'new Deployment' },
  { from: 'ctl', to: 'api', label: 'create 3 pods' },
  { from: 'api', to: 'sch', label: 'pods need nodes' },
  { from: 'sch', to: 'api', label: 'bind → node-2' },
  { from: 'api', to: 'kub', label: 'pod for node-2' },
  { from: 'kub', to: 'kub', label: 'pull, start' },
  { from: 'kub', to: 'api', label: 'status: Running', reply: true },
];

/** The newest message shown at each step. */
const SHOW_UNTIL = [0, 1, 3, 5, 7, 8];

const applySteps = [
  <>
    <code>kubectl</code> turns <b>web.yaml</b> into an HTTPS request to the API server, which checks who you are, what
    you may do and whether the object is valid.
  </>,
  <>
    The API server <b>saves the Deployment in etcd</b> and replies “created”. That reply is all kubectl waits for.
    Nothing is running yet.
  </>,
  <>
    The <b>controllers</b> are watching. The Deployment controller creates a ReplicaSet; the ReplicaSet controller
    creates <b>3 pods</b>. So far they are only records, with no node.
  </>,
  <>
    The <b>scheduler</b> is watching for pods without a node. It picks the best node for each one and writes the choice
    back: a <b>binding</b>.
  </>,
  <>
    The <b>kubelet</b> on node-2 sees a pod bound to its node. It asks the container runtime to pull the image and start
    the container.
  </>,
  <>
    The kubelet <b>reports the status back</b>, and <code>kubectl get pods</code> now says Running. Every single arrow
    went through the API server.
  </>,
];

function ApplySequence() {
  return (
    <Figure title="Follow one kubectl apply" steps={applySteps}>
      {(step) => (
        <div className="mx-auto max-w-[820px]">
          <Sequence actors={ACTORS} messages={MESSAGES} step={SHOW_UNTIL[step]} rowHeight={50} />
        </div>
      )}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 3: switch a component off                                    */
/* ------------------------------------------------------------------ */

type Part = 'none' | 'api' | 'etcd' | 'scheduler' | 'controllers';
type Verdict = 'yes' | 'no' | 'partly';

const PARTS: { key: Exclude<Part, 'none'>; label: string; icon: LucideIcon }[] = [
  { key: 'api', label: 'API server', icon: ServerCog },
  { key: 'etcd', label: 'etcd', icon: Database },
  { key: 'scheduler', label: 'scheduler', icon: Crosshair },
  { key: 'controllers', label: 'controller manager', icon: RefreshCw },
];

const CHECKS = [
  'Running apps keep serving users',
  'kubectl get pods works',
  'A crashed container is restarted',
  'A lost pod is replaced',
  'Scaling up to 5 replicas adds pods',
];

const RESULTS: Record<Part, [Verdict, string][]> = {
  none: [
    ['yes', 'Pods run on the nodes; Services route to them.'],
    ['yes', 'The API server answers it.'],
    ['yes', 'The kubelet on that node restarts it.'],
    ['yes', 'A controller creates a pod, the scheduler places it.'],
    ['yes', 'Same path: controllers, scheduler, kubelets.'],
  ],
  api: [
    ['yes', 'Containers and network rules are already in place.'],
    ['no', 'Connection refused: nobody is answering.'],
    ['yes', 'The kubelet does this on its own, locally.'],
    ['no', 'No component can see or change anything.'],
    ['no', 'The request can’t even be sent.'],
  ],
  etcd: [
    ['yes', 'Nothing on the nodes talks to etcd.'],
    ['no', 'The API server can’t read or write any object.'],
    ['yes', 'Still the kubelet’s job, done locally.'],
    ['no', 'Nothing new can be saved.'],
    ['no', 'The change can’t be stored.'],
  ],
  scheduler: [
    ['yes', 'Running pods never need the scheduler.'],
    ['yes', 'The API server and etcd are fine.'],
    ['yes', 'Restarts happen in place, on the same node.'],
    ['partly', 'A new pod is created, then waits in Pending.'],
    ['partly', 'Two new pods appear, stuck in Pending.'],
  ],
  controllers: [
    ['yes', 'Nothing running depends on the controllers.'],
    ['yes', 'Reads and writes still work.'],
    ['yes', 'The kubelet handles this, not a controller.'],
    ['no', 'Nobody notices that a pod is missing.'],
    ['no', '“replicas: 5” is saved, but no pod is created.'],
  ],
};

const SUMMARY: Record<Part, React.ReactNode> = {
  none: <>Everything is healthy. Switch a component off and see what still works.</>,
  api: (
    <>
      The cluster is <b>frozen, not dead</b>: everything keeps running exactly as it was, and nothing can change.
    </>
  ),
  etcd: (
    <>
      Without its database the API server is useless, so this looks <b>just like losing the API server</b>.
    </>
  ),
  scheduler: (
    <>
      Only <b>new pods</b> suffer. They get created, but nobody gives them a node.
    </>
  ),
  controllers: (
    <>
      You can still write down a desired state. <b>Nobody acts on it.</b>
    </>
  ),
};

const VERDICT: Record<Verdict, { icon: LucideIcon; box: string; icon_: string }> = {
  yes: { icon: CircleCheck, box: 'border-line-2 bg-surface', icon_: 'text-ok' },
  no: { icon: CircleX, box: 'border-bad-line bg-bad-soft', icon_: 'text-bad' },
  partly: { icon: TriangleAlert, box: 'border-warn-line bg-warn-soft', icon_: 'text-warn' },
};

function SwitchOffLab() {
  const [off, setOff] = useState<Part>('none');
  const pick = (p: Part) => setOff((cur) => (cur === p ? 'none' : p));
  return (
    <Figure
      title="Switch a piece of the control plane off"
      kind="play"
      onReset={() => setOff('none')}
      controls={
        <Controls>
          <Segmented
            label="Switched off"
            value={off}
            onChange={setOff}
            size="sm"
            options={[
              { value: 'none', label: 'nothing' },
              { value: 'api', label: 'API server' },
              { value: 'etcd', label: 'etcd' },
              { value: 'scheduler', label: 'scheduler' },
              { value: 'controllers', label: 'controller manager' },
            ]}
          />
        </Controls>
      }
    >
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <div className="grid gap-5">
          <Group label="control plane" icon={Brain} dashed={false}>
            <div className="grid grid-cols-2 gap-2">
              {PARTS.map((p) => {
                const isOff = off === p.key;
                return (
                  <Node
                    key={p.key}
                    size="sm"
                    icon={p.icon}
                    label={p.label}
                    sub={isOff ? 'stopped' : 'running'}
                    tone={isOff ? 'bad' : 'neutral'}
                    status={isOff ? 'bad' : 'ok'}
                    onClick={() => pick(p.key)}
                    title={isOff ? `Start ${p.label}` : `Stop ${p.label}`}
                  />
                );
              })}
            </div>
          </Group>
          <div className="grid grid-cols-2 gap-3">
            <Machine name="node-1">
              <Pod name="web-a" />
              <Pod name="api-x" />
            </Machine>
            <Machine name="node-2">
              <Pod name="web-b" />
              <Pod name="db-0" />
            </Machine>
          </div>
        </div>

        <div className="grid gap-2">
          {CHECKS.map((label, i) => {
            const [verdict, why] = RESULTS[off][i];
            const v = VERDICT[verdict];
            const Icon = v.icon;
            return (
              <motion.div
                key={label}
                layout
                className={`flex items-start gap-3 rounded-xl border px-3.5 py-2.5 transition-colors duration-300 ${v.box}`}
              >
                <Icon className={`mt-[1px] size-[18px] shrink-0 ${v.icon_}`} />
                <div className="min-w-0">
                  <div className="text-[13.5px] font-medium leading-snug text-ink">{label}</div>
                  <motion.div
                    key={`${off}-${i}`}
                    initial={{ opacity: 0, y: -3 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="mt-0.5 text-[12.5px] leading-snug text-ink-3"
                  >
                    {why}
                  </motion.div>
                </div>
              </motion.div>
            );
          })}
          <SceneLabel className="!mt-2 !text-left !text-[13px]">{SUMMARY[off]}</SceneLabel>
        </div>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Code                                                                */
/* ------------------------------------------------------------------ */

const APPLY_SESSION = `$ kubectl apply -f web.yaml
deployment.apps/web created

$ kubectl get events --sort-by=.lastTimestamp
LAST SEEN   TYPE     REASON              OBJECT                     MESSAGE
40s         Normal   ScalingReplicaSet   deployment/web             Scaled up replica set web-7d9f8c6b5 to 3
40s         Normal   SuccessfulCreate    replicaset/web-7d9f8c6b5   Created pod: web-7d9f8c6b5-x2kq9
40s         Normal   Scheduled           pod/web-7d9f8c6b5-x2kq9    Successfully assigned default/web-7d9f8c6b5-x2kq9 to node-2
39s         Normal   Pulling             pod/web-7d9f8c6b5-x2kq9    Pulling image "nginx:1.27"
36s         Normal   Pulled              pod/web-7d9f8c6b5-x2kq9    Successfully pulled image "nginx:1.27" in 3.1s
36s         Normal   Created             pod/web-7d9f8c6b5-x2kq9    Created container web
36s         Normal   Started             pod/web-7d9f8c6b5-x2kq9    Started container web`;

/* ------------------------------------------------------------------ */
/* The lesson                                                          */
/* ------------------------------------------------------------------ */

export default function ControlPlane() {
  return (
    <>
      <Lead>
        <code>kubectl apply</code> returns in a blink with one line: <i>deployment.apps/web created</i>. Yet at that
        moment nothing is running. What happens next is a relay between half a dozen small programs that never call each other. Follow
        one Deployment through it and the whole architecture clicks.
      </Lead>

      <h2>Who’s who in a cluster</h2>
      <p>
        A Kubernetes cluster is split in two. The{' '}
        <Term def="The set of programs that store the cluster’s desired state and decide what should happen: API server, etcd, scheduler and controller manager.">
          control plane
        </Term>{' '}
        is the brain: it stores what you asked for and decides what should happen. The <b>worker nodes</b> are the
        muscle: the machines your containers actually run on.
      </p>

      <ClusterMap />

      <p>
        Each piece has exactly one job. That makes them easy to reason about: if pods never get a node, look at the
        scheduler; if nothing reacts to your changes, look at the controllers; if kubectl can’t connect, look at the API
        server.
      </p>

      <h2>Follow one kubectl apply</h2>
      <p>
        Here is the Deployment from the last lesson, three copies of <code>web</code>, travelling from your terminal to
        running containers. Keep an eye on the middle column.
      </p>

      <ApplySequence />

      <p>
        You can watch this relay in a real cluster, because every component leaves short notes called{' '}
        <Term def="Small records the components write as they work (“Scheduled”, “Pulled”, “Started”…). They are kept for about an hour.">
          events
        </Term>{' '}
        as it works. Here are the ones for a single pod:
      </p>

      <CodeBlock title="Terminal" lang="text" code={APPLY_SESSION} highlight={[6, 7, 8, 12]} />

      <p>
        Read the REASON column from top to bottom and you are reading the figure. The Deployment controller scaled up a
        ReplicaSet, the ReplicaSet controller created the pod, the scheduler assigned it to node-2, and node-2’s kubelet
        pulled the image and started the container.
      </p>

      <h2>Nobody calls anybody</h2>
      <p>
        Look at what is missing from that story: no component ever sends a command to another. The scheduler doesn’t tell
        the kubelet to start anything. It writes “this pod goes on node-2” into the API server, and the kubelet on node-2,
        which has been watching for exactly that, notices.
      </p>
      <p>
        The trick is called a{' '}
        <Term def="A long-lived request to the API server that streams every change to a kind of object as it happens, instead of asking again and again.">
          watch
        </Term>
        . Each component tells the API server which objects it cares about and gets every change pushed to it within
        milliseconds. It does its one job and writes the result back, which in turn wakes up the next component.
      </p>

      <Analogy title="A shared whiteboard">
        Picture a team that never talks, only uses one whiteboard. The planner writes “3 copies of web”. A manager sees it
        and pins up three blank cards. A dispatcher sees blank cards and writes a machine name on each. The worker at
        that machine sees their name and gets going. Everyone reads the board, but only one clerk, the API server, may
        write on it, so every note is checked first. The board itself is etcd.
      </Analogy>

      <p>
        The payoff is resilience. All the state lives in etcd, and every component just reacts to what it sees there.
        So any of them can crash, restart and carry on where it left off. Switch them off one at a time and see what
        breaks:
      </p>

      <SwitchOffLab />

      <Insight title="The control plane changes things. It doesn’t run them.">
        Your containers run on the nodes, kept alive by the kubelets. Lose the whole control plane and the cluster
        freezes: no deploys, no scaling, no self-healing. But the apps that were running keep serving their users.
      </Insight>

      <Deeper title="What does etcd actually store?">
        <p>
          Every object you create, as a key and a value. The Deployment above lives under a key like{' '}
          <code className="!whitespace-normal break-all">/registry/deployments/default/web</code>, and each pod under a
          key that starts with <code>/registry/pods/</code>.
          Values are stored in a compact binary format, so reading etcd directly is rarely useful: ask the API server.
        </p>
        <p>
          Every object also carries a <code>resourceVersion</code> that changes on each write. The API server uses it to
          stop two writers from silently overwriting each other: if you update an object that changed since you read it,
          you get a <code>409 Conflict</code> and must retry. Watches use it too, to resume from exactly where they left
          off.
        </p>
        <p>
          etcd itself runs as 3 or 5 members that agree on every write using the Raft protocol. A write succeeds only
          when a majority confirms it, so a 3-member etcd survives losing one member and a 5-member one survives losing
          two.
        </p>
      </Deeper>

      <InProduction title="Highly available control planes">
        Production clusters run the control plane on three machines. All three API servers are active behind a load
        balancer, and etcd keeps a copy on each. The scheduler and controller manager also run three times, but they use{' '}
        <i>leader election</i>: only one copy works at a time and another takes over within seconds if it dies. On
        managed services such as EKS, GKE and AKS, the provider runs all of this and you only see the API server’s
        address.
      </InProduction>

      <Quiz
        question="The scheduler crashes and stays down for ten minutes. What happens to the pods that are already running?"
        options={[
          'They stop until the scheduler is back',
          'They keep running; only new pods wait in Pending',
          'They are moved to other nodes',
          'The kubelets elect a new scheduler among themselves',
        ]}
        answer={1}
        explain="The scheduler only places new pods. Running pods are the kubelets’ business and don’t need the scheduler at all. New pods just wait, Pending, until a scheduler is back."
      />

      <Takeaways
        items={[
          <>
            The <b>control plane</b> decides and the <b>nodes</b> run. The API server is the only door, and etcd behind
            it is the single source of truth.
          </>,
          <>
            Components never call each other. They <b>watch the API server</b>, do one job and write back:
            controllers create pods, the scheduler binds them, the kubelet starts them.
          </>,
          <>
            Because all state lives in etcd, components can fail and restart freely. Even with the control plane down,
            <b> running apps keep running</b>.
          </>,
        ]}
      />
    </>
  );
}
