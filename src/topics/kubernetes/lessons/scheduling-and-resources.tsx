import React, { useReducer, useState } from 'react';
import { motion } from 'framer-motion';
import { Cpu, MemoryStick, Plus, TriangleAlert } from 'lucide-react';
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
  Quiz,
  SceneLabel,
  SceneNote,
  Segmented,
  Table,
  Takeaways,
  Term,
  Warning,
} from '../../../learn';
import { Machine, Pod, ResBar } from '../figures/parts';

/* ------------------------------------------------------------------ */
/* Figure 1: filter, then score                                        */
/* ------------------------------------------------------------------ */

/** Already requested on each node (allocatable: 4 CPU, 8 GiB each). */
const FS_NODES = [
  { cpu: 3.5, mem: 4 },
  { cpu: 1, mem: 7.5 },
  { cpu: 2, mem: 4 },
  { cpu: 1, mem: 2 },
];
/** The default "least allocated" score of each node after adding the 1 CPU / 1 GiB pod. */
const FS_SCORES = [0, 0, 31, 56];

const fsSteps = [
  <>
    A new pod needs a node. It <b>requests</b> 1 CPU and 1 GiB of memory, so the scheduler checks what each node has
    left <b>unreserved</b>, not how busy it is.
  </>,
  <>
    <b>Filter:</b> drop every node that can’t fit the request. node-1 is short on CPU and node-2 on memory. Two nodes
    are left.
  </>,
  <>
    <b>Score:</b> rank the nodes that are left. By default, a node scores higher the more room it would have left after
    placing the pod.
  </>,
  <>
    <b>Bind:</b> the scheduler writes <code>node-4</code> into the pod’s <code>nodeName</code>. The kubelet there notices
    and starts it. The pod stays on node-4 for life.
  </>,
  <>
    A bigger pod wants <b>3 CPU</b>. The nodes have 7.5 CPU free between them, but no single node fits it, so it stays{' '}
    <b>Pending</b>.
  </>,
];

function RequestCard({ name, cpu, mem, pending }: { name: string; cpu: number; mem: number; pending?: boolean }) {
  return (
    <motion.div
      layoutId={pending ? undefined : 'fs-web'}
      className="flex flex-wrap items-center justify-center gap-1.5 rounded-2xl border border-accent-line bg-accent-soft px-3 py-2 shadow-xs"
    >
      <span className="mr-1 font-mono text-[12.5px] font-semibold text-ink">{name}</span>
      <Chip tone="accent">{cpu} CPU</Chip>
      <Chip tone="accent">{mem} GiB</Chip>
      {pending && (
        <Chip tone="warn" solid>
          Pending
        </Chip>
      )}
    </motion.div>
  );
}

function FilterScore() {
  return (
    <Figure title="Filter, then score" steps={fsSteps}>
      {(step) => {
        const big = step === 4;
        const pod = big ? { cpu: 3, mem: 1 } : { cpu: 1, mem: 1 };
        const placed = step >= 3;
        const judging = step === 1 || step === 2 || big;
        return (
          <div className="mx-auto flex w-full max-w-[760px] flex-col items-center">
            <div className="flex min-h-[48px] items-center">
              {step < 3 && <RequestCard name="web-x2kq9" cpu={1} mem={1} />}
              {step === 3 && <Chip tone="accent">nodeName: node-4</Chip>}
              {big && <RequestCard name="batch-p7wqz" cpu={3} mem={1} pending />}
            </div>
            <Arrow
              dir="down"
              length={30}
              label={['which node?', 'filter', 'score', 'bind', 'filter'][step]}
              active={step > 0 && !big}
              tone={big ? 'bad' : undefined}
            />
            <div className="grid w-full grid-cols-2 gap-x-2 gap-y-5 sm:grid-cols-4 sm:gap-3">
              {FS_NODES.map((n, i) => {
                const extra = placed && i === 3 ? 1 : 0;
                const used = { cpu: n.cpu + extra, mem: n.mem + extra };
                const cpuOk = used.cpu + pod.cpu <= 4;
                const memOk = used.mem + pod.mem <= 8;
                const fits = cpuOk && memOk;
                const winner = step === 2 && i === 3;
                return (
                  <Machine
                    key={i}
                    name={`node-${i + 1}`}
                    dim={judging && !fits}
                    active={winner || (step === 3 && i === 3)}
                  >
                    <ResBar label="cpu" used={used.cpu} req={judging ? pod.cpu : 0} total={4} />
                    <ResBar label="mem" used={used.mem} req={judging ? pod.mem : 0} total={8} unit="Gi" />
                    <div className="flex min-h-[24px] flex-wrap items-center gap-1">
                      {judging && !fits && <Chip tone="bad">{cpuOk ? 'short on memory' : 'short on cpu'}</Chip>}
                      {step === 1 && fits && <Chip tone="ok">fits</Chip>}
                      {step === 2 && fits && (
                        <Chip tone={winner ? 'accent' : 'neutral'} solid={winner}>
                          score {FS_SCORES[i]}
                        </Chip>
                      )}
                      {placed && i === 3 && (
                        <Pod name="web-x2kq9" phase={step === 3 ? 'new' : 'running'} layoutId="fs-web" />
                      )}
                    </div>
                  </Machine>
                );
              })}
            </div>
            <div className="mt-4 flex min-h-[44px] w-full items-center justify-center">
              {big ? (
                <SceneNote tone="warn" icon={TriangleAlert}>
                  <span className="font-mono text-[11.5px]">
                    0/4 nodes are available: 1 Insufficient memory, 3 Insufficient cpu.
                  </span>
                </SceneNote>
              ) : (
                <div className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-[12px] text-ink-3">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-4 rounded-full bg-ink-4" /> requested by pods already there
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-4 rounded-full bg-accent" /> the new pod’s request
                  </span>
                </div>
              )}
            </div>
          </div>
        );
      }}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 2: pack your own cluster                                     */
/* ------------------------------------------------------------------ */

type Kind = 'web' | 'api' | 'job' | 'cache';
const KINDS: Record<Kind, { cpu: number; mem: number }> = {
  web: { cpu: 0.5, mem: 1 },
  api: { cpu: 1, mem: 2 },
  job: { cpu: 2, mem: 1 },
  cache: { cpu: 0.5, mem: 4 },
};
const NODE_COUNT = 3;
const CAP = { cpu: 4, mem: 8 };
type Strategy = 'spread' | 'pack';

interface BPod {
  id: number;
  name: string;
  kind: Kind;
  node: number | null;
  why: string;
}
type PackNote =
  | { kind: 'start' }
  | { kind: 'placed'; name: string; node: number; strategy: Strategy }
  | { kind: 'pending'; name: string; split: boolean }
  | { kind: 'deleted'; name: string; freed: { name: string; node: number }[] };
interface PackState {
  pods: BPod[];
  seq: number;
  count: Record<Kind, number>;
  note: PackNote;
}

function usage(pods: BPod[], node: number) {
  let cpu = 0;
  let mem = 0;
  for (const p of pods) {
    if (p.node !== node) continue;
    cpu += KINDS[p.kind].cpu;
    mem += KINDS[p.kind].mem;
  }
  return { cpu, mem };
}

/** The scheduler: filter on requests, then score with the chosen strategy. Ties go to the first node. */
function schedule(pods: BPod[], kind: Kind, strategy: Strategy): { node: number | null; why: string } {
  const need = KINDS[kind];
  const reasons: Record<string, number> = {};
  let best: number | null = null;
  let bestScore = -1;
  for (let i = 0; i < NODE_COUNT; i++) {
    const u = usage(pods, i);
    const cpuOk = u.cpu + need.cpu <= CAP.cpu;
    const memOk = u.mem + need.mem <= CAP.mem;
    if (!cpuOk) reasons['Insufficient cpu'] = (reasons['Insufficient cpu'] ?? 0) + 1;
    if (!memOk) reasons['Insufficient memory'] = (reasons['Insufficient memory'] ?? 0) + 1;
    if (!cpuOk || !memOk) continue;
    const full = ((u.cpu + need.cpu) / CAP.cpu + (u.mem + need.mem) / CAP.mem) / 2;
    const score = strategy === 'spread' ? 1 - full : full;
    if (score > bestScore + 1e-9) {
      best = i;
      bestScore = score;
    }
  }
  if (best !== null) return { node: best, why: '' };
  const parts = Object.entries(reasons)
    .map(([reason, n]) => `${n} ${reason}`)
    .sort();
  return { node: null, why: `0/${NODE_COUNT} nodes are available: ${parts.join(', ')}.` };
}

function freeRoom(pods: BPod[]) {
  let cpu = 0;
  let mem = 0;
  for (let i = 0; i < NODE_COUNT; i++) {
    const u = usage(pods, i);
    cpu += CAP.cpu - u.cpu;
    mem += CAP.mem - u.mem;
  }
  return { cpu, mem };
}

type PackAction =
  | { type: 'add'; kind: Kind; strategy: Strategy }
  | { type: 'remove'; id: number; strategy: Strategy }
  | { type: 'reset' };

function addPod(s: PackState, kind: Kind, strategy: Strategy): PackState {
  const n = s.count[kind] + 1;
  const name = `${kind}-${n}`;
  const { node, why } = schedule(s.pods, kind, strategy);
  const pod: BPod = { id: s.seq + 1, name, kind, node, why };
  const free = freeRoom(s.pods);
  const note: PackNote =
    node === null
      ? { kind: 'pending', name, split: free.cpu >= KINDS[kind].cpu && free.mem >= KINDS[kind].mem }
      : { kind: 'placed', name, node, strategy };
  return { pods: [...s.pods, pod], seq: s.seq + 1, count: { ...s.count, [kind]: n }, note };
}

function initialPack(): PackState {
  let s: PackState = { pods: [], seq: 0, count: { web: 0, api: 0, job: 0, cache: 0 }, note: { kind: 'start' } };
  for (const k of ['api', 'web', 'job', 'cache', 'web'] as Kind[]) s = addPod(s, k, 'spread');
  return { ...s, note: { kind: 'start' } };
}

function packReducer(s: PackState, a: PackAction): PackState {
  switch (a.type) {
    case 'reset':
      return initialPack();
    case 'add':
      return addPod(s, a.kind, a.strategy);
    case 'remove': {
      const gone = s.pods.find((p) => p.id === a.id);
      if (!gone) return s;
      let pods = s.pods.filter((p) => p.id !== a.id);
      const freed: { name: string; node: number }[] = [];
      // Deleting a pod frees room, so the scheduler retries the waiting pods, oldest first.
      for (const p of pods) {
        if (p.node !== null) continue;
        const { node, why } = schedule(pods, p.kind, a.strategy);
        pods = pods.map((q): BPod => (q.id === p.id ? { ...q, node, why } : q));
        if (node !== null) freed.push({ name: p.name, node });
      }
      return { ...s, pods, note: { kind: 'deleted', name: gone.name, freed } };
    }
  }
}

function PackNoteText({ note }: { note: PackNote }) {
  switch (note.kind) {
    case 'start':
      return (
        <>
          The bars show what pods <b>request</b>, not what they use. Add pods, or click one to delete it.
        </>
      );
    case 'placed':
      return (
        <>
          <b>{note.name}</b> → node-{note.node + 1}:{' '}
          {note.strategy === 'spread' ? 'the node with the most room left.' : 'the fullest node it still fits on.'}
        </>
      );
    case 'pending':
      return (
        <>
          <b>{note.name}</b> fits on no node, so it waits in <b>Pending</b>.
          {note.split && ' The cluster has enough free room in total, just not on any one node.'}
        </>
      );
    case 'deleted':
      return (
        <>
          {note.name} deleted.
          {note.freed.map((f) => (
            <React.Fragment key={f.name}>
              {' '}
              <b>{f.name}</b> was waiting, and now fits on node-{f.node + 1}.
            </React.Fragment>
          ))}
        </>
      );
  }
}

function PackLab() {
  const [strategy, setStrategy] = useState<Strategy>('spread');
  const [s, dispatch] = useReducer(packReducer, undefined, initialPack);
  const pending = s.pods.filter((p) => p.node === null);
  const active = s.note.kind === 'placed' ? s.note.node : null;

  return (
    <Figure
      title="Pack a cluster"
      kind="play"
      onReset={() => {
        setStrategy('spread');
        dispatch({ type: 'reset' });
      }}
      controls={
        <Controls>
          <div className="flex flex-col gap-1.5">
            <span className="text-[13px] font-medium text-ink-2">Add a pod</span>
            <div className="flex flex-wrap gap-2">
              {(Object.keys(KINDS) as Kind[]).map((k) => (
                <Button
                  key={k}
                  size="sm"
                  variant="secondary"
                  icon={Plus}
                  onClick={() => dispatch({ type: 'add', kind: k, strategy })}
                >
                  {k} · {KINDS[k].cpu} CPU · {KINDS[k].mem} GiB
                </Button>
              ))}
            </div>
          </div>
          <Segmented
            label="Scoring"
            value={strategy}
            onChange={setStrategy}
            size="sm"
            options={[
              { value: 'spread', label: 'Spread out (default)' },
              { value: 'pack', label: 'Pack tightly' },
            ]}
          />
        </Controls>
      }
    >
      <div className="mx-auto grid w-full max-w-[760px] gap-4">
        <div className="grid grid-cols-3 gap-2 sm:gap-4">
          {Array.from({ length: NODE_COUNT }, (_, i) => {
            const u = usage(s.pods, i);
            return (
              <Machine key={i} name={`node-${i + 1}`} active={active === i}>
                <ResBar label="cpu" used={u.cpu} total={CAP.cpu} />
                <ResBar label="mem" used={u.mem} total={CAP.mem} unit="Gi" />
                <div className="mt-1 flex flex-col gap-1">
                  {s.pods
                    .filter((p) => p.node === i)
                    .map((p) => (
                      <Pod
                        key={p.id}
                        name={p.name}
                        layoutId={`pack-${p.id}`}
                        onClick={() => dispatch({ type: 'remove', id: p.id, strategy })}
                        title="Delete this pod"
                      />
                    ))}
                </div>
              </Machine>
            );
          })}
        </div>

        <div className="rounded-xl border border-dashed border-line-3 px-3 py-2.5">
          <div className="mb-1.5 flex items-center justify-between font-mono text-[10.5px] uppercase tracking-[0.06em] text-ink-3">
            <span>Pending</span>
            <span>{pending.length}</span>
          </div>
          {pending.length === 0 ? (
            <div className="text-[12.5px] text-ink-4">No pod is waiting.</div>
          ) : (
            <div className="grid gap-1.5">
              {pending.map((p) => (
                <div key={p.id} className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <Pod
                    name={p.name}
                    phase="pending"
                    layoutId={`pack-${p.id}`}
                    onClick={() => dispatch({ type: 'remove', id: p.id, strategy })}
                    title="Delete this pod"
                  />
                  <span className="min-w-0 font-mono text-[10.5px] leading-snug text-warn">{p.why}</span>
                </div>
              ))}
            </div>
          )}
        </div>
        <SceneLabel className="!mt-0 min-h-[2.8em] !text-[13.5px]">
          <PackNoteText note={s.note} />
        </SceneLabel>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 3: CPU slows down, memory gets killed                        */
/* ------------------------------------------------------------------ */

const smooth = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
const CPU_WANTS = Array.from({ length: 40 }, (_, i) => {
  const burst = smooth((i - 7) / 5) - smooth((i - 27) / 5);
  return Math.round((0.45 + 1.2 * burst + 0.07 * Math.sin(i * 1.7)) * 100) / 100;
});
const CPU_GETS = CPU_WANTS.map((v) => Math.min(v, 1));
const OVER = CPU_WANTS.map((v, i) => (v > 1 ? i : -1)).filter((i) => i >= 0);
const THROTTLED = { from: OVER[0] / 39, to: OVER[OVER.length - 1] / 39 };

/** A slow memory leak: usage climbs to the limit, the container is killed and restarts. */
const { MEM, OOM_AT } = (() => {
  const mem: number[] = [];
  const oom: number[] = [];
  let v = 180;
  for (let i = 0; i < 40; i++) {
    if (v >= 512) {
      mem.push(512);
      oom.push(i / 39);
      v = 160;
      continue;
    }
    mem.push(v);
    v += 22;
  }
  return { MEM: mem, OOM_AT: oom };
})();

function LimitsFigure() {
  return (
    <Figure title="Over the limit: CPU slows down, memory gets killed" kind="compare">
      <div className="grid w-full gap-8 sm:grid-cols-2 sm:gap-6">
        <div className="min-w-0">
          <div className="mb-2 flex items-center gap-2 text-[13.5px] font-semibold text-ink">
            <Cpu className="size-4 text-ink-3" aria-hidden /> CPU · limit: 1 core
          </div>
          <LineChart
            height={170}
            yMax={2}
            yTicks={[0, 1, 2]}
            yFormat={(v) => `${v}`}
            threshold={{ value: 1, label: 'limit', tone: 'warn' }}
            band={{ ...THROTTLED, tone: 'warn', label: 'throttled' }}
            series={[
              { key: 'wants', label: 'wants', points: CPU_WANTS, tone: 'muted', dashed: true },
              { key: 'gets', label: 'gets', points: CPU_GETS, tone: 'accent', area: true },
            ]}
          />
          <p className="mt-2 text-[13px] leading-snug text-ink-2">
            <b>Throttled.</b> It gets its share of CPU time and no more. Slower, but still running.
          </p>
        </div>
        <div className="min-w-0">
          <div className="mb-2 flex items-center gap-2 text-[13.5px] font-semibold text-ink">
            <MemoryStick className="size-4 text-ink-3" aria-hidden /> Memory · limit: 512Mi
          </div>
          <LineChart
            height={170}
            yMax={640}
            yTicks={[0, 256, 512]}
            yFormat={(v) => `${v}Mi`}
            threshold={{ value: 512, label: 'limit', tone: 'bad' }}
            markers={OOM_AT.map((at) => ({ at, label: 'OOMKilled', tone: 'bad' as const }))}
            series={[{ key: 'mem', label: 'memory in use', points: MEM, tone: 'accent', area: true }]}
          />
          <p className="mt-2 text-[13px] leading-snug text-ink-2">
            <b>Killed.</b> The moment it needs more, the kernel kills it (OOMKilled, exit code 137). The kubelet restarts
            it, and the climb starts over.
          </p>
        </div>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Code                                                                */
/* ------------------------------------------------------------------ */

const RESOURCES_YAML = `containers:
  - name: web
    image: example/web:2.0
    resources:
      requests:          # reserved on the node, used for scheduling
        cpu: 500m        # half a CPU core
        memory: 256Mi
      limits:            # the most it may use while running
        cpu: "1"
        memory: 512Mi`;

const PENDING_SESSION = `$ kubectl get pods
NAME                    READY   STATUS    RESTARTS   AGE
batch-6c9d7f8b4-p7wqz   0/1     Pending   0          3m

$ kubectl describe pod batch-6c9d7f8b4-p7wqz
...
Events:
  Type     Reason            Age   From               Message
  ----     ------            ----  ----               -------
  Warning  FailedScheduling  3m    default-scheduler  0/4 nodes are available: 1 Insufficient memory, 3 Insufficient cpu. preemption: 0/4 nodes are available: 4 No preemption victims found for incoming pod.`;

/* ------------------------------------------------------------------ */
/* The lesson                                                          */
/* ------------------------------------------------------------------ */

export default function SchedulingAndResources() {
  return (
    <>
      <Lead>
        Every pod has to run on some node, and the scheduler picks which one. It decides using the numbers you give it:
        how much CPU and memory each container requests. Get them right and pods pack neatly. Get them wrong and pods
        wait forever, slow to a crawl or get killed.
      </Lead>

      <h2>Requests and limits</h2>
      <p>
        Each container can set two numbers per resource. A{' '}
        <Term def="The amount of CPU or memory reserved for a container on its node. The scheduler only places a pod where all its requests fit.">
          request
        </Term>{' '}
        is what it reserves: the scheduler only places a pod on a node with that much left unreserved. A{' '}
        <Term def="The most CPU or memory a container may use while running. The node’s kernel enforces it.">
          limit
        </Term>{' '}
        is the most it may use while running. CPU is counted in cores, so <code>500m</code> (500 millicores) is half a
        core. Memory is counted in bytes: <code>256Mi</code>, <code>1Gi</code>.
      </p>

      <CodeBlock title="web.yaml (container)" lang="yaml" code={RESOURCES_YAML} highlight={[5, 8]} />

      <p>
        The scheduler looks only at requests. It never checks how busy a node really is, so a node full of pods that
        request a lot but sit idle is, as far as scheduling goes, full.
      </p>

      <Analogy title="Booking a table">
        A restaurant seats guests by their booking, not their appetite. A table booked for six is taken, even if two
        people show up and only order coffee. Requests book a node’s CPU and memory the same way, used or not.
      </Analogy>

      <h2>How the scheduler picks a node</h2>
      <p>
        The scheduler watches for pods that have no node yet and handles them one at a time. Each decision has two
        phases. First it filters out the nodes that can’t run the pod, then it scores the rest.
      </p>

      <FilterScore />

      <p>
        A pod that fits nowhere doesn’t fail: it waits in <b>Pending</b>, and the scheduler tries again whenever
        something changes, like a pod being deleted or a node joining. Its events say exactly what was missing:
      </p>

      <CodeBlock title="Terminal" lang="text" code={PENDING_SESSION} highlight={[10]} />

      <p>
        There are three ways out: ask for less, free up room, or add nodes. A cluster autoscaler can add nodes for you,
        as the next lesson shows.
      </p>

      <h2>Pack your own cluster</h2>
      <p>
        Add pods of different sizes and watch where they land. Then switch the scoring, keep adding, and compare.
      </p>

      <PackLab />

      <p>
        Spreading out is the default because it leaves headroom on every node. Packing tightly leaves whole nodes empty,
        which saves money when an autoscaler can remove them. Changing the strategy never moves running pods. It only
        affects where new pods go. And fill the cluster up: soon a pod is Pending even though there’s free room in total,
        because a pod can’t be split across nodes.
      </p>

      <h2>What limits do at runtime</h2>
      <p>
        Requests are about placement. Limits are enforced on the node, by the Linux kernel, and CPU and memory behave
        very differently when a container hits them.
      </p>

      <LimitsFigure />

      <p>
        CPU time can be handed out in slices, so a container at its CPU limit simply waits for its next slice. It is{' '}
        <b>throttled</b>: slower, but alive. Memory can’t be taken back from a running program, so a container that
        needs more than its memory limit is killed. Kubernetes reports it as <b>OOMKilled</b> (out of memory, exit code
        137) and restarts it.
      </p>

      <p>
        Your requests and limits also put each pod in a{' '}
        <Term def="Quality of Service class: Guaranteed, Burstable or BestEffort. Kubernetes derives it from a pod’s requests and limits.">
          QoS class
        </Term>
        , which decides who goes first when a node runs short of memory and the kubelet must evict pods:
      </p>

      <Table
        head={['QoS class', 'When', 'When the node runs out of memory']}
        rows={[
          ['Guaranteed', 'Every container sets CPU and memory limits, with requests equal to them', 'Evicted last'],
          ['Burstable', 'Some requests or limits are set, but not that', 'In between: furthest over their requests first'],
          ['BestEffort', 'No requests or limits at all', 'Evicted first'],
        ]}
      />

      <Warning title="No requests, no protection">
        A pod without requests reserves nothing, so the scheduler may put it on a node that is already struggling, and
        it is the first to be evicted when memory runs short. If you set only a limit, Kubernetes copies it into the
        request. If you set neither, the pod is BestEffort.
      </Warning>

      <InProduction title="Setting the numbers">
        Base requests on real usage over a normal week (<code>kubectl top pods</code> or your metrics), not guesses.
        Many teams set the memory limit equal to the memory request, and set a CPU request but no CPU limit, so pods can
        use idle CPU instead of being throttled while the node has plenty to spare.
      </InProduction>

      <Deeper title="Steering pods: selectors, taints and spreading">
        <p>
          Resources are only one filter. A <b>node selector</b> or <b>node affinity</b> limits a pod to nodes with
          certain labels, such as GPU nodes or one zone. A <b>taint</b> on a node keeps pods away unless they carry a
          matching <b>toleration</b>, which is how control-plane and other dedicated nodes stay free of ordinary pods.{' '}
          <b>Pod anti-affinity</b> and <b>topology spread constraints</b> keep replicas apart, across nodes or zones, so
          one failure can’t take them all down.
        </p>
        <p>
          Each is just another filter or score plugin. Scoring works the same way too: several plugins each give every
          node points, and the weighted total decides.
        </p>
      </Deeper>

      <Quiz
        question="A node has 4 CPU allocatable. Its pods request 3.8 CPU in total but use only 0.5. Can a new pod that requests 0.5 CPU be scheduled there?"
        options={[
          'Yes: 3.5 CPU are sitting idle',
          'No: only 0.2 CPU is unreserved',
          'Yes, but it will be throttled',
          'Only if it sets no CPU limit',
        ]}
        answer={1}
        explain="The scheduler compares requests with what the node can allocate, never with actual use. 4 − 3.8 leaves 0.2 CPU unreserved, less than the 0.5 requested, so this node is filtered out."
      />

      <Takeaways
        items={[
          <>
            The scheduler places pods by their <b>requests</b>: it filters out nodes without enough unreserved CPU and
            memory, then scores the rest.
          </>,
          <>
            A pod that fits nowhere stays <b>Pending</b>, and <code>kubectl describe pod</code> says exactly what was
            missing.
          </>,
          <>
            <b>Limits</b> cap use at runtime: over the CPU limit a container is throttled, over the memory limit it is{' '}
            <b>OOMKilled</b>.
          </>,
        ]}
      />
    </>
  );
}
