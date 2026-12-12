import React, { useLayoutEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Archive, Cloud, Network, Server, Shield, type LucideIcon } from 'lucide-react';
import {
  Analogy,
  CodeBlock,
  CodeCard,
  Controls,
  Deeper,
  Figure,
  InProduction,
  Lead,
  Node,
  Quiz,
  SceneLabel,
  Segmented,
  Stat,
  Takeaways,
  Term,
  Toggle,
  Warning,
  Waterfall,
  type Tone,
  type WaterfallSpan,
} from '../../../learn';

/* ------------------------------------------------------------------ */
/* The example configuration and its graph                            */
/* ------------------------------------------------------------------ */

const CONFIG = `resource "aws_instance" "web" {
  ami                    = "ami-0a1b2c3d"
  instance_type          = "t3.micro"
  subnet_id              = aws_subnet.app.id
  vpc_security_group_ids = [aws_security_group.web.id]
}

resource "aws_subnet" "app" {
  vpc_id     = aws_vpc.main.id
  cidr_block = "10.0.1.0/24"
}

resource "aws_security_group" "web" {
  vpc_id = aws_vpc.main.id
}

resource "aws_vpc" "main" {
  cidr_block = "10.0.0.0/16"
}

resource "aws_s3_bucket" "assets" {
  bucket = "acme-assets"
}`;

type Key = 'vpc' | 'bucket' | 'subnet' | 'sg' | 'web';

interface GNode {
  key: Key;
  icon: LucideIcon;
  label: string;
  address: string;
  row: number;
  /** 0 = left, 1 = right, 'span' = centred under both. */
  col: 0 | 1 | 'span';
}

const NODES: GNode[] = [
  { key: 'vpc', icon: Cloud, label: 'VPC', address: 'aws_vpc.main', row: 0, col: 0 },
  { key: 'bucket', icon: Archive, label: 'Bucket', address: 'aws_s3_bucket.assets', row: 0, col: 1 },
  { key: 'subnet', icon: Network, label: 'Subnet', address: 'aws_subnet.app', row: 1, col: 0 },
  { key: 'sg', icon: Shield, label: 'Security group', address: 'aws_security_group.web', row: 1, col: 1 },
  { key: 'web', icon: Server, label: 'Server', address: 'aws_instance.web', row: 2, col: 'span' },
];

interface GEdge {
  from: Key;
  to: Key;
}

/** Arrows point in creation order: from a dependency to the resource that needs it. */
const EDGES: GEdge[] = [
  { from: 'vpc', to: 'subnet' },
  { from: 'vpc', to: 'sg' },
  { from: 'subnet', to: 'web' },
  { from: 'sg', to: 'web' },
];

/** What each resource waits for when it is created. */
const DEPS: Record<Key, Key[]> = { vpc: [], bucket: [], subnet: ['vpc'], sg: ['vpc'], web: ['subnet', 'sg'] };

/* ------------------------------------------------------------------ */
/* A small graph drawing: kit Nodes in rows, edges measured and drawn  */
/* in an SVG underneath (the kit has no free-form edges).              */
/* ------------------------------------------------------------------ */

type EdgeMode = 'hidden' | 'normal' | 'active';
interface NodeLook {
  active?: boolean;
  dim?: boolean;
  tone?: Tone;
}
interface Geo {
  w: number;
  h: number;
  pos: Partial<Record<Key, { cx: number; top: number; bottom: number }>>;
}

function offsetWithin(el: HTMLElement, root: HTMLElement) {
  let x = 0;
  let y = 0;
  let cur: HTMLElement | null = el;
  while (cur && cur !== root) {
    x += cur.offsetLeft;
    y += cur.offsetTop;
    cur = cur.offsetParent as HTMLElement | null;
  }
  return { x, y };
}

const WAVE_NAMES = ['wave 1', 'wave 2', 'wave 3'];

function DepGraph({
  edgeMode,
  look,
  waves,
}: {
  edgeMode: (e: GEdge) => EdgeMode;
  look: (k: Key) => NodeLook;
  waves: boolean;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const nodeRefs = useRef<Partial<Record<Key, HTMLDivElement | null>>>({});
  const [geo, setGeo] = useState<Geo | null>(null);

  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    let alive = true;
    const measure = () => {
      if (!alive) return;
      const pos: Geo['pos'] = {};
      for (const n of NODES) {
        const el = nodeRefs.current[n.key];
        if (!el) continue;
        const { x, y } = offsetWithin(el, root);
        pos[n.key] = { cx: x + el.offsetWidth / 2, top: y, bottom: y + el.offsetHeight };
      }
      const next: Geo = { w: root.offsetWidth, h: root.offsetHeight, pos };
      setGeo((prev) => (prev && JSON.stringify(prev) === JSON.stringify(next) ? prev : next));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(root);
    for (const n of NODES) {
      const el = nodeRefs.current[n.key];
      if (el) ro.observe(el);
    }
    document.fonts?.ready.then(measure);
    return () => {
      alive = false;
      ro.disconnect();
    };
  }, []);

  const rows = [0, 1, 2];
  return (
    <div ref={rootRef} className="relative mx-auto w-full max-w-[440px]">
      {geo && (
        <svg
          className="pointer-events-none absolute inset-0 overflow-visible"
          width={geo.w}
          height={geo.h}
          aria-hidden="true"
        >
          {EDGES.map((e) => {
            const mode = edgeMode(e);
            const a = geo.pos[e.from];
            const b = geo.pos[e.to];
            if (mode === 'hidden' || !a || !b) return null;
            const x1 = a.cx;
            const y1 = a.bottom + 3;
            const x2 = b.cx;
            const y2 = b.top - 3;
            const k = Math.max(10, (y2 - y1) * 0.5);
            const d = `M ${x1} ${y1} C ${x1} ${y1 + k}, ${x2} ${y2 - 7 - k}, ${x2} ${y2 - 7}`;
            return (
              <g
                key={`${e.from}-${e.to}`}
                className={`transition-colors duration-300 ${mode === 'active' ? 'text-accent' : 'text-line-3'}`}
              >
                <motion.path
                  d={d}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={mode === 'active' ? 2.25 : 1.75}
                  strokeLinecap="round"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 0.55, ease: 'easeOut' }}
                />
                <polygon points={`${x2 - 4.5},${y2 - 8} ${x2 + 4.5},${y2 - 8} ${x2},${y2}`} fill="currentColor" />
              </g>
            );
          })}
        </svg>
      )}

      <div className="grid gap-9">
        {rows.map((r) => (
          <div
            key={r}
            className={[
              'relative rounded-[18px] border-[1.5px] border-dashed px-2 py-4 transition-colors duration-300 sm:px-4',
              waves ? 'border-line-3' : 'border-transparent',
            ].join(' ')}
          >
            <span
              className={[
                'absolute -top-[10px] left-3 rounded-full border border-line-2 bg-surface px-2 py-[2px] font-mono text-[10px] font-medium uppercase tracking-[0.06em] text-ink-3 transition-opacity duration-300',
                waves ? 'opacity-100' : 'opacity-0',
              ].join(' ')}
            >
              {WAVE_NAMES[r]}
            </span>
            <div className="grid grid-cols-2 gap-x-3 sm:gap-x-8">
              {NODES.filter((n) => n.row === r).map((n) => {
                const l = look(n.key);
                return (
                  <div
                    key={n.key}
                    ref={(el) => {
                      nodeRefs.current[n.key] = el;
                    }}
                    className={`justify-self-center ${n.col === 'span' ? 'col-span-2' : n.col === 1 ? 'col-start-2' : ''}`}
                  >
                    <Node
                      icon={n.icon}
                      label={n.label}
                      sub={<span className="hidden sm:inline">{n.address}</span>}
                      size="sm"
                      stacked
                      active={l.active}
                      dim={l.dim}
                      tone={l.tone}
                    />
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 1: from references to a graph                                */
/* ------------------------------------------------------------------ */

const buildSteps = [
  <>
    Terraform reads every <code>.tf</code> file at once. Block order means nothing: the <b>server</b> is written first
    here, but it can’t be built first.
  </>,
  <>
    The subnet sets <code>vpc_id = aws_vpc.main.id</code>. That ID exists only once the VPC does, so the{' '}
    <b>reference becomes an edge</b>: VPC first.
  </>,
  <>
    The <b>security group</b> references the VPC too: a second edge out of the VPC.
  </>,
  <>
    The <b>server</b> references the subnet and the security group, so it has to wait for both.
  </>,
  <>
    The <b>bucket</b> references nothing, and nothing references it. No edges: it can be built at any moment.
  </>,
  <>
    Sorted by its edges, the graph falls into <b>three waves</b>: VPC and bucket, then subnet and security group, then
    the server.
  </>,
];

const CODE_HL: number[][] = [[1], [9], [14], [4, 5], [21, 22, 23], []];
const EDGE_FROM_STEP: Record<string, number> = { 'vpc-subnet': 1, 'vpc-sg': 2, 'subnet-web': 3, 'sg-web': 3 };
const ACTIVE_AT: Record<number, Key[]> = { 1: ['vpc', 'subnet'], 2: ['vpc', 'sg'], 3: ['web'], 4: ['bucket'] };

function GraphBuild() {
  return (
    <Figure title="From references to a graph" steps={buildSteps}>
      {(step) => (
        <div className="grid items-center gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <div className="order-2 lg:order-1">
            <CodeCard title="main.tf" lang="hcl" code={CONFIG} highlight={CODE_HL[step]} />
          </div>
          <div className="order-1 lg:order-2">
            <DepGraph
              waves={step === 5}
              edgeMode={(e) => {
                const at = EDGE_FROM_STEP[`${e.from}-${e.to}`];
                if (step < at) return 'hidden';
                return step === at ? 'active' : 'normal';
              }}
              look={(k) => ({ active: (ACTIVE_AT[step] ?? []).includes(k) })}
            />
            <SceneLabel>Arrows point in creation order: from what is needed to what needs it.</SceneLabel>
          </div>
        </div>
      )}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 2: watch apply and destroy walk the graph                    */
/* ------------------------------------------------------------------ */

const ORDER: Key[] = ['vpc', 'bucket', 'subnet', 'sg', 'web'];
const LABEL: Record<Key, string> = {
  vpc: 'VPC',
  bucket: 'Bucket',
  subnet: 'Subnet',
  sg: 'Security group',
  web: 'Server',
};
/** Typical seconds for these AWS operations. */
const CREATE_S: Record<Key, number> = { vpc: 2, bucket: 2, subnet: 1, sg: 3, web: 14 };
const DESTROY_S: Record<Key, number> = { vpc: 1, bucket: 1, subnet: 1, sg: 1, web: 31 };

/** Destroying reverses every edge: a resource goes only after everything that needs it is gone. */
const DESTROY_DEPS: Record<Key, Key[]> = { vpc: ['subnet', 'sg'], bucket: [], subnet: ['web'], sg: ['web'], web: [] };

/** Walk the graph the way Terraform does: start whatever is ready, at most `limit` at a time. */
function walk(deps: Record<Key, Key[]>, dur: Record<Key, number>, limit: number) {
  const start = {} as Record<Key, number>;
  const end = {} as Record<Key, number>;
  const done = new Set<Key>();
  const pending = [...ORDER];
  let running: Key[] = [];
  let t = 0;
  let guard = 0;
  while (done.size < ORDER.length && guard++ < 50) {
    for (const k of [...pending]) {
      if (running.length >= limit) break;
      if (deps[k].every((d) => done.has(d))) {
        start[k] = t;
        end[k] = t + dur[k];
        running.push(k);
        pending.splice(pending.indexOf(k), 1);
      }
    }
    if (running.length === 0) break;
    t = Math.min(...running.map((k) => end[k]));
    for (const k of running) if (end[k] === t) done.add(k);
    running = running.filter((k) => !done.has(k));
  }
  return { start, end, total: t };
}

function maxAtOnce(start: Record<Key, number>, end: Record<Key, number>) {
  let best = 0;
  for (const k of ORDER) {
    const t = start[k];
    best = Math.max(best, ORDER.filter((j) => start[j] <= t && end[j] > t).length);
  }
  return best;
}

function ApplyWaterfall() {
  const [mode, setMode] = useState<'apply' | 'destroy'>('apply');
  const [serial, setSerial] = useState(false);
  const creating = mode === 'apply';
  const run = walk(creating ? DEPS : DESTROY_DEPS, creating ? CREATE_S : DESTROY_S, serial ? 1 : 10);
  const spans: WaterfallSpan[] = ORDER.map((k) => ({
    key: k,
    label: LABEL[k],
    start: run.start[k],
    end: run.end[k],
    tone: creating ? 'accent' : 'bad',
    note: `${run.end[k] - run.start[k]} s`,
  }));
  const text = serial ? (
    <>
      One at a time, every bar waits for the one before it. Same result, <b>more waiting</b>.
    </>
  ) : creating ? (
    <>
      Each resource starts the moment everything it needs is done. The total is the <b>slowest chain</b>: VPC → security
      group → server.
    </>
  ) : (
    <>
      Destroy walks the graph <b>backwards</b>: the server goes first and the VPC last, because a VPC can’t be deleted
      while a subnet is still in it.
    </>
  );
  return (
    <Figure
      title="Watch Terraform walk the graph"
      kind="play"
      onReset={() => {
        setMode('apply');
        setSerial(false);
      }}
      controls={
        <Controls>
          <Segmented
            label="Command"
            value={mode}
            onChange={setMode}
            options={[
              { value: 'apply', label: 'terraform apply' },
              { value: 'destroy', label: 'terraform destroy' },
            ]}
          />
          <Toggle label="One at a time (-parallelism=1)" checked={serial} onChange={setSerial} />
        </Controls>
      }
    >
      <div className="mx-auto max-w-[760px]">
        <Waterfall spans={spans} total={36} ticks={4} labelWidth="30%" format={(v) => `${Math.round(v)} s`} />
        <div className="mt-6 grid grid-cols-2 gap-4 border-t border-line pt-5 sm:grid-cols-3">
          <Stat value={`${run.total} s`} label={creating ? 'to build everything' : 'to delete everything'} tone="accent" />
          <Stat value={maxAtOnce(run.start, run.end)} label="running at the same time, at most" />
          <Stat
            className="hidden sm:flex"
            value={serial ? '1' : '10'}
            label={serial ? 'operations allowed at once' : 'operations allowed at once (default)'}
          />
        </div>
        <SceneLabel className="min-h-[3em]">{text}</SceneLabel>
        <SceneLabel className="!mt-1 !text-ink-4">Typical durations for these AWS resources; yours will vary.</SceneLabel>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* The lesson                                                          */
/* ------------------------------------------------------------------ */

const DEPENDS_ON = `resource "aws_iam_role_policy" "read_assets" {
  role   = aws_iam_role.web.id
  policy = data.aws_iam_policy_document.read_assets.json
}

resource "aws_instance" "web" {
  ami                  = "ami-0a1b2c3d"
  instance_type        = "t3.micro"
  iam_instance_profile = aws_iam_instance_profile.web.name

  # The startup script reads from S3, which only works once the policy
  # above is attached. Nothing here references it, so say so explicitly:
  depends_on = [aws_iam_role_policy.read_assets]
}`;

const GRAPH_CMD = `$ terraform graph | dot -Tsvg > graph.svg   # needs Graphviz installed`;

export default function DependencyGraph() {
  return (
    <>
      <Lead>
        The order of blocks in your <code>.tf</code> files means nothing to Terraform. It reads the references between
        resources, draws a graph, and builds in the only order that works, doing as much at once as it safely can.
      </Lead>

      <h2>Every reference is an edge</h2>
      <p>
        When a subnet says <code>vpc_id = aws_vpc.main.id</code>, it needs a value that doesn’t exist until AWS has
        created the VPC and handed back its ID. So the VPC must come first. That reference is a <b>dependency</b>, and
        Terraform finds every one of them simply by reading your code.
      </p>

      <GraphBuild />

      <p>
        The result is a{' '}
        <Term def="A directed acyclic graph: arrows have a direction, and following them can never lead you in a circle back to where you started.">
          DAG
        </Term>
        , the same structure build tools and task schedulers use. Terraform builds it fresh on every run, from your code
        plus the state. You never write the order down; it falls out of the references. To see the real graph of any
        configuration:
      </p>

      <CodeBlock lang="bash" code={GRAPH_CMD} />

      <h2>Waves, in parallel</h2>
      <p>
        With the graph in hand, Terraform starts every resource whose dependencies are done, all at the same time, up to{' '}
        <b>10 operations at once</b> by default. Each resource starts the moment the last thing it waits for finishes.
        That is why apply output interleaves: several <code>Creating...</code> lines appear before any{' '}
        <code>Creation complete</code>.
      </p>
      <p>
        <code>terraform destroy</code> walks the same graph backwards. You can’t delete a VPC while a subnet is still in
        it, so the subnet has to go first, and before it the server. Switch the command and compare:
      </p>

      <ApplyWaterfall />

      <p>
        With five resources, parallelism saves a few seconds. With five hundred, where dozens of independent DNS records,
        permissions and alarms can be created side by side, it is the difference between a short wait and a long one. The
        total time is set by the <b>slowest chain</b> of dependencies, not by the number of resources.
      </p>

      <Analogy title="Building a house">
        Foundations before walls, walls before the roof. But the electrician and the plumber can work at the same time,
        because neither needs the other to finish. A good site manager plans exactly like Terraform: by what depends on
        what.
      </Analogy>

      <h2>When Terraform can’t see a dependency</h2>
      <p>
        References cover almost everything. Occasionally a dependency is real but invisible in the code. A classic case: a
        server whose startup script downloads files from S3, using permission granted by an IAM policy that is attached to
        its role separately. The server never mentions the policy, so Terraform may start the server first, and the
        script fails at boot.
      </p>

      <CodeBlock title="main.tf" lang="hcl" code={DEPENDS_ON} highlight={[13]} />

      <p>
        <code>depends_on</code> adds the missing edge by hand. Use it sparingly: a real reference is better, because it
        passes an actual value along and explains itself. Too much <code>depends_on</code> also makes plans more
        cautious, since Terraform has to assume more values are unknown until apply.
      </p>

      <Warning title="Error: Cycle">
        If A needs B and B needs A, no order works, and Terraform stops with <code>Error: Cycle:</code> followed by the
        resources involved. The usual culprit is two security groups whose inline rules reference each other. Move the
        rules into separate rule resources, so both groups can be created first and the rules added after.
      </Warning>

      <InProduction title="Tuning parallelism">
        <code>-parallelism=n</code> on plan, apply or destroy changes the limit of 10. Raise it for very large
        configurations; lower it when a cloud API starts rejecting requests for coming too fast (rate limiting, or
        “throttling”). Providers retry throttled calls on their own, but fewer calls at once means fewer retries.
      </InProduction>

      <Deeper title="Not quite waves">
        <p>
          Waves are a handy picture, but Terraform doesn’t wait for a whole wave to finish. Each resource starts as soon as
          its own dependencies are done. In the waterfall, the subnet finishes at 3 seconds but the server still waits
          for the security group at 5; the bucket never waits for anything.
        </p>
        <p>
          The graph holds more than resources: there is a node for each provider (configured before any of its
          resources), and for each data source, variable, local value and output. And deleting a resource from your code
          doesn’t lose its place in the graph: the state records what each resource depended on, so Terraform can still
          destroy things in a safe order after the code is gone.
        </p>
      </Deeper>

      <Quiz
        question="Your file defines, in this order: a server (references the subnet), a subnet (references the VPC), the VPC, and a DNS zone that references nothing. In what order does apply create them?"
        options={[
          'Top to bottom, exactly as written in the file',
          'The VPC and the DNS zone together, then the subnet, then the server',
          'Alphabetically, one at a time',
          'All four at the same moment',
        ]}
        answer={1}
        explain="File order is ignored. The VPC and the DNS zone depend on nothing, so they start together; the subnet waits for the VPC, and the server waits for the subnet."
      />

      <Takeaways
        items={[
          <>
            A reference like <code>aws_vpc.main.id</code> is a <b>dependency</b>. Terraform builds a graph from all of
            them; the order of blocks in files doesn’t matter.
          </>,
          <>
            Independent resources are built <b>in parallel</b>, up to 10 operations at once by default; each starts as
            soon as its own dependencies finish.
          </>,
          <>
            Destroy walks the graph <b>in reverse</b>. Add <code>depends_on</code> only for dependencies the code can’t
            show.
          </>,
        ]}
      />
    </>
  );
}
