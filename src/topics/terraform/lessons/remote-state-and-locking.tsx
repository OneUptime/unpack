import React, { useState } from 'react';
import { Archive, Cloud, Laptop, Server } from 'lucide-react';
import {
  Brick,
  Button,
  Chip,
  CodeBlock,
  Col,
  Controls,
  Deeper,
  Figure,
  Group,
  InProduction,
  Lead,
  Node,
  Quiz,
  SceneLabel,
  Segmented,
  Sequence,
  Stat,
  Table,
  Takeaways,
  Term,
  Token,
  Warning,
  type SeqMessage,
} from '../../../learn';
import { PlanSummary } from '../figures/shared';

/* ------------------------------------------------------------------ */
/* Figure 1: two laptops, each with its own state                      */
/* ------------------------------------------------------------------ */

type Who = 'alice' | 'bob';
type Mode = 'local' | 'shared';

interface TL {
  mode: Mode;
  servers: { id: string; by: Who }[];
  local: Record<Who, string | null>;
  shared: string | null;
  last: { who: Who; add: number } | null;
}

const NAME: Record<Who, string> = { alice: 'Alice', bob: 'Bob' };
const SERVER_ID: Record<Who, string> = { alice: 'i-0a1b2c3d4e5f67890', bob: 'i-07f6e5d4c3b2a1908' };
const short = (id: string) => `${id.slice(0, 6)}…${id.slice(-4)}`;

const tlStart = (mode: Mode): TL => ({ mode, servers: [], local: { alice: null, bob: null }, shared: null, last: null });

function tlApply(s: TL, who: Who): TL {
  const known = s.mode === 'local' ? s.local[who] : s.shared;
  if (known) return { ...s, last: { who, add: 0 } };
  const id = SERVER_ID[who];
  const servers = [...s.servers, { id, by: who }];
  return s.mode === 'local'
    ? { ...s, servers, local: { ...s.local, [who]: id }, last: { who, add: 1 } }
    : { ...s, servers, shared: id, last: { who, add: 1 } };
}

function tlText(s: TL): React.ReactNode {
  if (!s.last)
    return s.mode === 'local' ? (
      <>
        Both laptops have the same code: <b>one server</b>. Each keeps its <b>own</b> state file. Run Alice, then Bob.
      </>
    ) : (
      <>
        Both laptops use <b>one state file</b> in an S3 bucket. Run Alice, then Bob.
      </>
    );
  const who = NAME[s.last.who];
  if (s.mode === 'local') {
    if (s.last.add === 0)
      return (
        <>
          {who}’s own state already lists a server, so: <b>No changes</b>.
          {s.servers.length > 1 && ' The duplicate stays, and no single state knows about both servers.'}
        </>
      );
    return s.servers.length === 1 ? (
      <>
        {who}’s state file was empty, so the plan said <b>1 to add</b>. The new server’s ID is recorded on {who}’s laptop
        only.
      </>
    ) : (
      <>
        {who}’s state file lives on {who}’s laptop, and it was empty too. The plan said 1 to add: now there are{' '}
        <b>two servers</b>, each known to one laptop.
      </>
    );
  }
  return s.last.add === 0 ? (
    <>
      {who} read the <b>same state</b> from the bucket and found the server already there: <b>No changes</b>. One server,
      as the code says.
    </>
  ) : (
    <>
      The plan said <b>1 to add</b>. The new state, with the server’s ID, went to the <b>shared bucket</b>.
    </>
  );
}

function LaptopBox({ who, s }: { who: Who; s: TL }) {
  const ran = s.last?.who === who;
  const id = s.local[who];
  const local = s.mode === 'local';
  return (
    <Group label={`${NAME[who]}’s laptop`} icon={Laptop} active={ran} dashed={false}>
      <Col gap={2} align="stretch">
        <Brick label="main.tf" meta="one server" size="sm" />
        <Brick
          label="terraform.tfstate"
          meta={local ? (id ? short(id) : 'empty') : 'not used'}
          size="sm"
          state={!local ? 'ghost' : ran && s.last?.add ? 'active' : 'normal'}
        />
      </Col>
    </Group>
  );
}

function TwoLaptops() {
  const [s, setS] = useState<TL>(() => tlStart('local'));
  const shared = s.mode === 'shared';
  const n = s.servers.length;
  const dup = n > 1;
  const newest = s.last?.add ? s.servers[n - 1]?.id : undefined;
  return (
    <Figure
      title="Two people, one server"
      kind="sim"
      onReset={() => setS(tlStart(s.mode))}
      controls={
        <Controls>
          <Segmented
            label="The state lives"
            value={s.mode}
            onChange={(m) => setS(tlStart(m))}
            options={[
              { value: 'local', label: 'On each laptop' },
              { value: 'shared', label: 'In a shared bucket' },
            ]}
          />
          <Button variant="secondary" icon={Laptop} onClick={() => setS((p) => tlApply(p, 'alice'))}>
            Alice: terraform apply
          </Button>
          <Button variant="secondary" icon={Laptop} onClick={() => setS((p) => tlApply(p, 'bob'))}>
            Bob: terraform apply
          </Button>
        </Controls>
      }
    >
      <div className="mx-auto grid max-w-[720px] gap-7">
        <div className="grid gap-7 md:grid-cols-2 md:gap-5">
          <LaptopBox who="alice" s={s} />
          <LaptopBox who="bob" s={s} />
        </div>

        <Group
          label="Shared state · S3 bucket"
          icon={Archive}
          dim={!shared}
          active={shared && !!s.last?.add}
          dashed={!shared}
        >
          <Brick
            label="prod/terraform.tfstate"
            meta={!shared ? 'not used' : s.shared ? short(s.shared) : 'empty'}
            size="sm"
            state={!shared ? 'ghost' : s.last?.add ? 'active' : 'normal'}
          />
        </Group>

        <Group label="AWS account" icon={Cloud} tone={dup ? 'bad' : 'neutral'}>
          <div className="flex min-h-[58px] flex-wrap items-center justify-center gap-x-4 gap-y-6 pt-2">
            {n === 0 && <span className="text-[13px] text-ink-4">No servers yet</span>}
            {s.servers.map((x) => (
              <Node
                key={x.id}
                icon={Server}
                label={short(x.id)}
                sub={`created by ${NAME[x.by]}`}
                size="sm"
                tone={dup ? 'bad' : 'neutral'}
                status={dup ? 'bad' : 'ok'}
                active={x.id === newest}
                slot={x.id === newest ? <Token tone={dup ? 'bad' : 'accent'}>new</Token> : undefined}
              />
            ))}
          </div>
        </Group>

        <div className="grid items-center gap-4 sm:grid-cols-[auto_1fr]">
          <Stat value={n} label="servers (the code says 1)" tone={dup ? 'bad' : n === 1 ? 'ok' : 'neutral'} size="sm" />
          <div className="min-h-[24px] sm:justify-self-end">
            {s.last && (
              <div className="flex flex-wrap items-center gap-2">
                <Chip>{NAME[s.last.who]}</Chip>
                <PlanSummary add={s.last.add} change={0} destroy={0} />
              </div>
            )}
          </div>
        </div>

        <SceneLabel className="!mt-0 min-h-[3em]">{tlText(s)}</SceneLabel>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 2: the lock, as a sequence                                   */
/* ------------------------------------------------------------------ */

const LOCK_ACTORS = [
  { key: 'alice', label: 'Alice', sub: 'terraform apply', icon: Laptop },
  { key: 's3', label: 'State bucket', sub: 'state + lock', icon: Archive },
  { key: 'bob', label: 'Bob', sub: 'terraform apply', icon: Laptop },
];

const LOCK_MESSAGES: SeqMessage[] = [
  { from: 'alice', to: 's3', label: 'take lock', sub: 'writes .tflock' },
  { from: 's3', to: 'alice', label: 'read state', sub: 'serial 41', reply: true },
  { from: 'bob', to: 's3', label: 'take lock' },
  { from: 's3', to: 'bob', label: 'already locked', sub: 'held by Alice', reply: true, tone: 'bad' },
  { from: 'alice', to: 's3', label: 'write state', sub: 'serial 42' },
  { from: 'alice', to: 's3', label: 'release lock', sub: 'deletes .tflock' },
  { from: 'bob', to: 's3', label: 'take lock', sub: 'granted', tone: 'ok' },
  { from: 's3', to: 'bob', label: 'read state', sub: 'serial 42', reply: true },
];

/** The newest message shown at each step. */
const LOCK_AT = [1, 3, 4, 5, 7];

const lockSteps = [
  <>
    Alice runs <code>terraform apply</code>. Before anything else, Terraform <b>takes the lock</b>: a small{' '}
    <code>.tflock</code> file next to the state. Then it reads the state: serial 41.
  </>,
  <>
    Bob runs apply a moment later. The lock is taken, so <b>his run stops</b> before it reads a state that is about to
    change.
  </>,
  <>
    Alice’s apply finishes and <b>writes the new state</b>: serial 42, with her changes in it.
  </>,
  <>
    Only then does it <b>release the lock</b>, by deleting the lock file.
  </>,
  <>
    Bob runs again (with <code>-lock-timeout=5m</code>, Terraform would have retried for him). He gets the lock and reads{' '}
    <b>serial 42</b>, Alice’s work included.
  </>,
];

function LockSequence() {
  return (
    <Figure title="Taking turns with a lock" steps={lockSteps}>
      {(step) => (
        <div className="mx-auto max-w-[640px]">
          <Sequence actors={LOCK_ACTORS} messages={LOCK_MESSAGES} step={LOCK_AT[step]} rowHeight={56} />
        </div>
      )}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* The lesson                                                          */
/* ------------------------------------------------------------------ */

const BACKEND = `terraform {
  backend "s3" {
    bucket       = "acme-terraform-state"
    key          = "prod/network/terraform.tfstate"
    region       = "eu-west-1"
    encrypt      = true
    use_lockfile = true # lock with a .tflock file (Terraform 1.10+)
  }
}`;

const LOCK_ERROR = `$ terraform apply
╷
│ Error: Error acquiring the state lock
│
│ Lock Info:
│   ID:        3f6c1a2e-8a3b-4c1d-9e7f-5b2a6c8d0e14
│   Path:      acme-terraform-state/prod/network/terraform.tfstate
│   Operation: OperationTypeApply
│   Who:       alice@alice-laptop
│   Created:   2026-12-12 09:41:07.512843 +0000 UTC
│
│ Terraform acquires a state lock to protect the state from being written
│ by multiple users at the same time. Please resolve the issue above and try
│ again. For most commands, you can disable locking with the "-lock=false"
│ flag, but this is not recommended.
╵`;

export default function RemoteStateAndLocking() {
  return (
    <>
      <Lead>
        On one laptop, Terraform keeps its state in a file next to your code. That stops working the moment a second
        person, or a CI pipeline, runs Terraform too. Teams keep one shared copy of the state, and let only one run change
        it at a time.
      </Lead>

      <h2>Two laptops, two truths</h2>
      <p>
        Alice and Bob work on the same code from Git, which describes one server. With the default{' '}
        <Term def="Where Terraform keeps the state, and how it locks it. The default, called local, is a file in your working folder.">
          backend
        </Term>
        , each of them has a <code>terraform.tfstate</code> on their own laptop. Run them one after the other, then switch
        to a shared bucket and do it again.
      </p>

      <TwoLaptops />

      <p>
        Terraform did nothing wrong: each run did exactly what its own state said. The problem is that there were two
        states. The state is the only record of what Terraform built (lesson 4), so a team needs exactly one copy that
        everyone reads and writes.
      </p>
      <p>
        Committing the file to Git doesn’t fix it. A pulled copy is stale the moment someone else applies, merge conflicts
        in it are dangerous, and it contains secrets.
      </p>

      <h2>A shared state, in a remote backend</h2>
      <p>
        A remote backend keeps the state somewhere everyone on the team can reach. On AWS, that is usually an S3 bucket
        created once for the purpose:
      </p>

      <CodeBlock title="backend.tf" lang="hcl" code={BACKEND} />

      <p>
        After you add the block, <code>terraform init</code> connects to the bucket and offers to copy your existing local
        state into it. From then on every plan and apply reads the state from the bucket and writes it back there.
      </p>
      <p>Each major cloud has a backend like this, and so does HCP Terraform. All of them can lock the state:</p>

      <Table
        head={['Backend', 'How it locks']}
        rows={[
          [
            'Amazon S3',
            <>
              A lock file next to the state, with <code>use_lockfile = true</code> (Terraform 1.10+). Older setups use a
              DynamoDB table.
            </>,
          ],
          ['Google Cloud Storage', 'Built in'],
          ['Azure Blob Storage', 'Built in, with blob leases'],
          ['HCP Terraform', 'Built in; runs queue up per workspace'],
        ]}
      />

      <p>
        Treat that bucket like a database of secrets: turn on versioning so every past state is kept, keep it encrypted,
        block public access, and give write access only to the people and pipelines that apply.
      </p>

      <h2>One run at a time</h2>
      <p>
        A shared state brings a new risk: what if Alice and Bob apply at the same moment? Both would read serial 41, both
        would change AWS, and whichever wrote the state last would win. The other run’s resources would exist in AWS but be
        missing from the state. So before a plan or an apply touches the state, Terraform takes a{' '}
        <Term def="A marker that says “someone is using this state right now”. While it exists, other Terraform runs on the same state stop or wait.">
          lock
        </Term>
        .
      </p>

      <LockSequence />

      <p>By default the second run doesn’t wait. It fails at once, and the error tells you who holds the lock:</p>

      <CodeBlock title="Bob’s terminal (trimmed)" lang="text" code={LOCK_ERROR} />

      <p>
        Add <code>-lock-timeout=5m</code> and Terraform keeps retrying for up to five minutes instead. In a pipeline, that
        turns a collision into a short wait.
      </p>

      <Warning title="force-unlock is a last resort">
        If a run is killed halfway (a closed laptop lid, a cancelled CI job), its lock stays behind and blocks everyone.{' '}
        <code>terraform force-unlock LOCK_ID</code> removes it, using the ID from the error. First make sure that run is
        really gone: unlocking under a live run lets two runs write at once, the very thing the lock prevents.
      </Warning>

      <InProduction title="Small states, applied from one place">
        Teams split state by environment and by layer (network, databases, apps), so a run locks only its own slice and a
        mistake can only reach that slice. They also apply from one place, such as a CI pipeline, HCP Terraform or Atlantis,
        rather than from laptops: one queue, one log, and one set of credentials that can change production.
      </InProduction>

      <Deeper title="Reading another state’s outputs">
        <p>
          The <code>terraform_remote_state</code> data source lets one configuration read the outputs of another, such as
          the subnet IDs exported by the network layer. It is convenient, but it needs read access to that whole state
          file, secrets included. Many teams prefer to publish the few shared values somewhere smaller, or to look
          resources up with ordinary data sources (for example, a VPC by its tags).
        </p>
        <p>
          Two more details. The backend block can’t use variables, because it is read before anything else; pass
          per-environment values with <code>terraform init -backend-config=...</code> instead. And with HCP Terraform you
          write a <code>cloud</code> block instead of a backend block; state, locking and the run queue are handled for you.
        </p>
      </Deeper>

      <Quiz
        question="Bob’s apply fails with “Error acquiring the state lock”. Alice’s run crashed an hour ago, and nobody is running Terraform now. What should Bob do?"
        options={[
          'Delete the state file and apply again',
          'Confirm no run is active, then run terraform force-unlock with the lock ID',
          'Use -lock=false from now on',
          'Wait: locks expire on their own after an hour',
        ]}
        answer={1}
        explain="A crashed run can leave its lock behind, and locks don’t expire on their own. Once you’re sure no run is active, force-unlock with the ID from the error message."
      />

      <Takeaways
        items={[
          <>
            Local state works for one person. A team needs <b>one shared state</b> in a remote backend, such as S3, GCS,
            Azure Storage or HCP Terraform.
          </>,
          <>
            A <b>lock</b> lets only one run write the state at a time; the next run stops, or waits with{' '}
            <code>-lock-timeout</code>.
          </>,
          <>
            Protect the state bucket like a database: <b>versioning, encryption, tight access</b>. Use{' '}
            <code>force-unlock</code> only when you’re sure nothing is running.
          </>,
        ]}
      />
    </>
  );
}
