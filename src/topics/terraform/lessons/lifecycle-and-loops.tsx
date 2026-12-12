import React, { useState } from 'react';
import { Cloud, Database } from 'lucide-react';
import {
  Chip,
  CodeBlock,
  CodeCard,
  CodeTabs,
  Col,
  Controls,
  Deeper,
  Figure,
  Group,
  Insight,
  Lead,
  Node,
  Quiz,
  SceneLabel,
  Segmented,
  Stat,
  Takeaways,
  Term,
  Toggle,
  Token,
  Warning,
  Waterfall,
  type WaterfallSpan,
} from '../../../learn';
import { ApplyComplete, PlanSummary } from '../figures/shared';

/* ------------------------------------------------------------------ */
/* Figure 1: a one-line change that replaces a database                */
/* ------------------------------------------------------------------ */

const DB_HEAD = `  resource "aws_db_instance" "main" {
    identifier          = "acme-db"
    engine              = "postgres"
    instance_class      = "db.t4g.medium"
    allocated_storage   = 100
-   storage_encrypted   = false
+   storage_encrypted   = true
    skip_final_snapshot = true`;

const DB_GUARD = `

    lifecycle {
      prevent_destroy = true
    }`;

const DB_PLAN = `  # aws_db_instance.main must be replaced
-/+ resource "aws_db_instance" "main" {
      ~ storage_encrypted = false -> true # forces replacement
        # (40 unchanged attributes hidden)
    }`;

const DB_ERROR = `╷
│ Error: Instance cannot be destroyed
│
│   on main.tf line 1:
│    1: resource "aws_db_instance" "main" {
│
│ Resource aws_db_instance.main has
│ lifecycle.prevent_destroy set, but the plan calls for
│ this resource to be destroyed. To avoid this error and
│ continue with the plan, either disable
│ lifecycle.prevent_destroy or reduce the scope of the plan
│ using the -target flag.
╵`;

const dbSteps = [
  <>
    A teammate turns on encryption for the orders database. In the code, it is a <b>one-line change</b>.
  </>,
  <>
    RDS can’t encrypt an existing database in place, so the plan says <b>must be replaced</b>: destroy it, then create a
    new one.
  </>,
  <>
    If nobody reads that line, apply does exactly that. With <code>skip_final_snapshot = true</code>, no final snapshot is
    kept. The new database is <b>empty</b>.
  </>,
  <>
    With <code>prevent_destroy = true</code> in the block, the same plan <b>fails with an error</b>. Nothing is touched
    until a person decides how to migrate.
  </>,
];

function ReplaceDbFigure() {
  return (
    <Figure title="A one-line change, a new database" steps={dbSteps}>
      {(step) => {
        const guarded = step === 3;
        const code = DB_HEAD + (guarded ? DB_GUARD : '') + '\n  }';
        return (
          <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
            <div className="min-w-0">
              <div className="eyebrow mb-2 text-ink-3">Your edit</div>
              <CodeCard
                title="git diff main.tf"
                lang="diff"
                code={code}
                highlight={guarded ? [10, 11, 12] : []}
              />
            </div>

            <div className="min-w-0">
              <Group label="AWS" icon={Cloud}>
                <Col gap={6} align="stretch">
                  {step < 2 || guarded ? (
                    <Node
                      icon={Database}
                      label="acme-db"
                      sub={guarded ? 'untouched · 1.2M orders' : 'postgres · 1.2M orders'}
                      size="sm"
                      status="ok"
                      active={step === 1 || guarded}
                      tone={step === 1 ? 'bad' : 'neutral'}
                      slot={
                        step === 1 ? (
                          <Token tone="bad">-/+ replace</Token>
                        ) : guarded ? (
                          <Token tone="ok">protected</Token>
                        ) : undefined
                      }
                    />
                  ) : (
                    <>
                      <Node
                        icon={Database}
                        label="acme-db (old)"
                        sub="destroyed · no snapshot"
                        size="sm"
                        ghost
                        slot={<Token tone="bad">deleted</Token>}
                      />
                      <Node
                        icon={Database}
                        label="acme-db (new)"
                        sub="encrypted · 0 orders"
                        size="sm"
                        status="warn"
                        tone="warn"
                        active
                      />
                    </>
                  )}
                </Col>
              </Group>

              <div className="mt-5 min-h-[40px]">
                {step === 1 && (
                  <>
                    <CodeCard title="terraform plan" lang="diff" code={DB_PLAN} />
                    <PlanSummary add={1} change={0} destroy={1} className="mt-2 px-1" />
                  </>
                )}
                {step === 2 && (
                  <div className="px-1 font-mono text-[12px] leading-relaxed">
                    <ApplyComplete added={1} changed={0} destroyed={1} />
                  </div>
                )}
                {guarded && <CodeCard title="terraform plan" lang="text" code={DB_ERROR} />}
              </div>
            </div>
          </div>
        );
      }}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 2: count vs for_each                                         */
/* ------------------------------------------------------------------ */

const NAMES = ['logs', 'photos', 'backups'] as const;
type Removed = 'none' | (typeof NAMES)[number];

const COUNT_CODE = `resource "aws_s3_bucket" "this" {
  count  = length(var.buckets)
  bucket = "acme-\${var.buckets[count.index]}"
}`;

const EACH_CODE = `resource "aws_s3_bucket" "this" {
  for_each = toset(var.buckets)
  bucket   = "acme-\${each.key}"
}`;

const list = (xs: readonly string[]) => `[${xs.map((x) => `"${x}"`).join(', ')}]`;

function varDiff(removed: Removed): string {
  const rest = NAMES.filter((n) => n !== removed);
  const body =
    removed === 'none'
      ? [`    default = ${list(NAMES)}`]
      : [`-   default = ${list(NAMES)}`, `+   default = ${list(rest)}`];
  return ['  variable "buckets" {', ...body, '  }'].join('\n');
}

function countPlan(removed: Removed) {
  const r = removed === 'none' ? -1 : NAMES.indexOf(removed);
  const n = NAMES.length;
  const lines = NAMES.map((name, i) => {
    if (r < 0 || i < r) return `    this[${i}]  acme-${name}`;
    if (i < n - 1) return `-/+ this[${i}]  acme-${name} -> acme-${NAMES[i + 1]}`;
    return `-   this[${i}]  acme-${name}`;
  });
  return { code: lines.join('\n'), add: r < 0 ? 0 : n - 1 - r, destroy: r < 0 ? 0 : n - r };
}

function eachPlan(removed: Removed) {
  const width = Math.max(...NAMES.map((x) => x.length));
  const lines = NAMES.map((name) => {
    const addr = `this["${name}"]`.padEnd(width + 8);
    return name === removed ? `-   ${addr} acme-${name}` : `    ${addr} acme-${name}`;
  });
  return { code: lines.join('\n'), add: 0, destroy: removed === 'none' ? 0 : 1 };
}

function PlanColumn({
  title,
  code,
  plan,
}: {
  title: React.ReactNode;
  code: string;
  plan: { code: string; add: number; destroy: number };
}) {
  return (
    <div className="min-w-0">
      <div className="mb-2 flex items-center gap-2">
        <Chip tone="accent">{title}</Chip>
      </div>
      <CodeCard title="main.tf" lang="hcl" code={code} />
      <div className="eyebrow mb-2 mt-5 text-ink-3">What the plan does</div>
      <CodeCard lang="diff" code={plan.code} />
      <PlanSummary add={plan.add} change={0} destroy={plan.destroy} className="mt-2 px-1" />
    </div>
  );
}

function CountVsForEach() {
  const [removed, setRemoved] = useState<Removed>('none');
  const c = countPlan(removed);
  const e = eachPlan(removed);
  const text =
    removed === 'none' ? (
      <>Both blocks create the same three buckets. Now remove one from the list.</>
    ) : removed === 'backups' ? (
      <>
        Removing the <b>last</b> item is harmless either way: nothing after it has to move.
      </>
    ) : (
      <>
        With count, every bucket after the gap <b>moves up one position</b>, so its name changes, and a bucket’s name
        can’t change in place. for_each only touches <b>{removed}</b>.
      </>
    );
  return (
    <Figure
      title="Remove one bucket from the list"
      kind="play"
      onReset={() => setRemoved('none')}
      controls={
        <Controls>
          <Segmented
            label="Remove from the list"
            value={removed}
            onChange={setRemoved}
            options={[
              { value: 'none', label: 'nothing' },
              { value: 'logs', label: 'logs' },
              { value: 'photos', label: 'photos' },
              { value: 'backups', label: 'backups' },
            ]}
          />
        </Controls>
      }
    >
      <div className="mx-auto mb-7 max-w-[460px]">
        <CodeCard title="variables.tf" lang="diff" code={varDiff(removed)} />
      </div>
      <div className="grid items-start gap-8 lg:grid-cols-2 lg:gap-6">
        <PlanColumn title="count: by position" code={COUNT_CODE} plan={c} />
        <PlanColumn title="for_each: by key" code={EACH_CODE} plan={e} />
      </div>
      <SceneLabel className="min-h-[3em]">{text}</SceneLabel>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 3: create_before_destroy                                     */
/* ------------------------------------------------------------------ */

const SERVER = `resource "aws_instance" "web" {
  ami           = var.ami_id
  instance_type = "t3.small"`;

const CBD = `

  lifecycle {
    create_before_destroy = true
  }`;

function CbdWaterfall() {
  const [cbd, setCbd] = useState(false);
  const spans: WaterfallSpan[] = cbd
    ? [
        { key: 'old', label: 'Old server: serving', start: 0, end: 40, tone: 'ok' },
        { key: 'create', label: 'Create new server', start: 5, end: 40, tone: 'accent', state: 'active' },
        { key: 'new', label: 'New server: serving', start: 40, end: 100, tone: 'ok' },
        { key: 'destroy', label: 'Destroy old server', start: 40, end: 70, tone: 'bad' },
        { key: 'gap', label: 'Nothing serving', start: 0, end: 0, state: 'ghost', note: 'never' },
      ]
    : [
        { key: 'old', label: 'Old server: serving', start: 0, end: 5, tone: 'ok' },
        { key: 'destroy', label: 'Destroy old server', start: 5, end: 35, tone: 'bad' },
        { key: 'create', label: 'Create new server', start: 35, end: 70, tone: 'accent' },
        { key: 'new', label: 'New server: serving', start: 70, end: 100, tone: 'ok' },
        { key: 'gap', label: 'Nothing serving', start: 5, end: 70, tone: 'bad', state: 'active' },
      ];
  return (
    <Figure
      title="Replace a server, with and without a gap"
      kind="play"
      onReset={() => setCbd(false)}
      controls={
        <Controls>
          <Toggle label="create_before_destroy" checked={cbd} onChange={setCbd} />
        </Controls>
      }
    >
      <div className="grid items-start gap-7 lg:grid-cols-[minmax(0,0.75fr)_minmax(0,1.25fr)]">
        <div className="min-w-0">
          <CodeCard
            title="main.tf"
            lang="hcl"
            code={SERVER + (cbd ? CBD : '') + '\n}'}
            highlight={cbd ? [5, 6, 7] : []}
          />
          <div className="mt-5 flex flex-wrap items-center gap-6">
            <Stat value={cbd ? '0 s' : '65 s'} label="with nothing serving" tone={cbd ? 'ok' : 'bad'} size="sm" />
            <Chip tone={cbd ? 'ok' : 'warn'}>{cbd ? '+/- create, then destroy' : '-/+ destroy, then create'}</Chip>
          </div>
        </div>
        <div className="min-w-0">
          <Waterfall spans={spans} total={100} ticks={4} unit=" s" labelWidth="42%" />
        </div>
      </div>
      <SceneLabel className="min-h-[3em]">
        {cbd ? (
          <>
            The new server is built and serving <b>before</b> the old one is destroyed. The plan shows <code>+/-</code>.
          </>
        ) : (
          <>
            By default Terraform <b>destroys first</b>, then creates. Until the new server is up, nothing is serving.
          </>
        )}
      </SceneLabel>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* The lesson                                                          */
/* ------------------------------------------------------------------ */

const COUNT_PLAN = `  # aws_s3_bucket.this[1] must be replaced
-/+ resource "aws_s3_bucket" "this" {
      ~ bucket = "acme-photos" -> "acme-backups" # forces replacement
      ~ id     = "acme-photos" -> (known after apply)
    }

  # aws_s3_bucket.this[2] will be destroyed
  # (because index [2] is out of range for count)
  - resource "aws_s3_bucket" "this" {
      - bucket = "acme-backups" -> null
      - id     = "acme-backups" -> null
    }

Plan: 1 to add, 0 to change, 2 to destroy.`;

const EACH_PLAN = `  # aws_s3_bucket.this["photos"] will be destroyed
  # (because key ["photos"] is not in for_each map)
  - resource "aws_s3_bucket" "this" {
      - bucket = "acme-photos" -> null
      - id     = "acme-photos" -> null
    }

Plan: 0 to add, 0 to change, 1 to destroy.`;

const IGNORE = `resource "aws_autoscaling_group" "web" {
  min_size         = 2
  max_size         = 10
  desired_capacity = 2
  # (launch template and subnets left out)

  lifecycle {
    ignore_changes = [desired_capacity] # the autoscaler owns this
  }
}`;

const MOVED = `moved {
  from = aws_s3_bucket.this[0]
  to   = aws_s3_bucket.this["logs"]
}

moved {
  from = aws_s3_bucket.this[1]
  to   = aws_s3_bucket.this["photos"]
}`;

export default function LifecycleAndLoops() {
  return (
    <>
      <Lead>
        Some changes can’t be made to a resource that already exists, so Terraform replaces it: destroy, then create. For
        a server that is a short gap; for a database it is an empty database. Here is when that happens, how{' '}
        <code>count</code> can trigger it by accident, and the lifecycle rules that guard against it.
      </Lead>

      <h2>When a change means “replace”</h2>
      <p>
        For every setting, the provider knows whether the cloud can change it on a live resource. If it can’t, the plan
        marks the resource <code>-/+</code> and the line <code># forces replacement</code>. Common culprits are names (an
        S3 bucket’s, an SQS queue’s), network ranges (a subnet’s CIDR block), a server’s image and a database’s encryption
        setting.
      </p>

      <ReplaceDbFigure />

      <p>
        <code>prevent_destroy</code> doesn’t make the change safe; it makes it loud. You then pick a migration that keeps
        the data. For RDS: snapshot the database, copy the snapshot with encryption turned on, restore it as a new
        database, and switch the application over. Terraform carries out plans. It has no idea that a resource holds the
        only copy of your customers’ orders.
      </p>

      <Warning title="prevent_destroy lives in the code">
        It only works while the block is there. Delete the whole resource block and the guard goes with it: the plan just
        says destroy. For the resources you can’t lose, also turn on the cloud’s own protection, such as{' '}
        <code>deletion_protection = true</code> on RDS, which AWS enforces no matter who asks.
      </Warning>

      <h2>count tracks positions, for_each tracks names</h2>
      <p>
        Two{' '}
        <Term def="Special arguments that work on any resource block and change how Terraform handles it, rather than configuring the resource itself: count, for_each, depends_on, provider and lifecycle.">
          meta-arguments
        </Term>{' '}
        create many resources from one block. With <code>count</code>, each copy is addressed by its position:{' '}
        <code>aws_s3_bucket.this[0]</code>, <code>[1]</code>, <code>[2]</code>. With <code>for_each</code>, by a key you
        choose: <code>aws_s3_bucket.this["logs"]</code>. That difference decides what happens when the list changes.
      </p>

      <CountVsForEach />

      <p>
        Remove the first or the middle item and count’s plan goes wrong. The state still says position 1 is{' '}
        <code>acme-photos</code>; the new list says position 1 is <code>acme-backups</code>. So Terraform plans to replace
        that bucket and destroy the last position, though all you did was delete one word. Here are both plans for
        removing <code>"photos"</code>, trimmed to the lines that matter:
      </p>

      <CodeTabs
        tabs={[
          { label: 'with count', code: COUNT_PLAN, lang: 'diff' },
          { label: 'with for_each', code: EACH_PLAN, lang: 'diff' },
        ]}
      />

      <Insight title="A simple rule">
        Use <code>count</code> for identical copies (<code>count = 3</code>) or to switch a resource on and off (
        <code>count = var.enabled ? 1 : 0</code>). When each item has its own identity (a name, a team, a region), use{' '}
        <code>for_each</code>.
      </Insight>

      <h2>Lifecycle rules for the risky cases</h2>
      <p>
        A <code>lifecycle</code> block inside a resource changes how Terraform treats it. You have met{' '}
        <code>prevent_destroy</code>. Two more come up all the time.
      </p>
      <p>
        <code>create_before_destroy</code> flips the order of a replacement: build the new one, then destroy the old one.
        For a server behind a load balancer, that can mean no gap at all.
      </p>

      <CbdWaterfall />

      <p>
        It only works if the old and new copies can exist side by side. A fixed name gets in the way, because two
        resources can’t share it. That is why resources replaced this way often use <code>name_prefix</code>, so
        Terraform adds a unique suffix to each new name.
      </p>
      <p>
        <code>ignore_changes</code> tells Terraform to stop managing an attribute that something else changes on purpose.
        An autoscaler adjusting the number of servers is the classic case:
      </p>

      <CodeBlock title="main.tf" lang="hcl" code={IGNORE} highlight={[8]} />

      <p>
        Without it, every plan would try to set the count back to 2 in the middle of a traffic spike. One more rule,{' '}
        <code>replace_triggered_by</code> (Terraform 1.2+), works the other way round: it replaces a resource whenever
        another resource it names changes.
      </p>

      <Deeper title="Switching from count to for_each without destroying anything">
        <p>
          Changing <code>count</code> to <code>for_each</code> changes every address, so a plain plan would destroy and
          recreate everything. Tell Terraform which old position is which new key with <code>moved</code> blocks, one per
          item, and the plan shows only moves:
        </p>
        <CodeBlock lang="hcl" code={MOVED} />
        <p>
          To replace one resource on purpose (a server that is misbehaving, say), run{' '}
          <code>terraform apply -replace=aws_instance.web</code>. It plans a replacement even though nothing in the code
          changed.
        </p>
      </Deeper>

      <Quiz
        question={
          <>
            Your buckets use <code>count</code> over <code>["logs", "photos", "backups"]</code>. You delete{' '}
            <code>"logs"</code> from the list. What does the plan do?
          </>
        }
        options={[
          'Destroys only the logs bucket',
          'Replaces this[0] and this[1] with new names, and destroys this[2]',
          'Renames the two remaining buckets in place',
          'Nothing: count ignores the order of the list',
        ]}
        answer={1}
        explain="count tracks items by position. Removing the first item moves every name up one place; bucket names can’t change in place, so two buckets are replaced and index [2] is destroyed. With for_each, only logs would be destroyed."
      />

      <Takeaways
        items={[
          <>
            <code>-/+</code> means <b>destroy and recreate</b>. For anything that holds data, stop and read it;{' '}
            <code>prevent_destroy</code> turns such a plan into an error.
          </>,
          <>
            <code>count</code> tracks items by <b>position</b>, <code>for_each</code> by <b>key</b>. Use for_each when
            items have their own identity.
          </>,
          <>
            <code>create_before_destroy</code> builds the replacement first; <code>ignore_changes</code> leaves alone
            what <b>something else</b> manages.
          </>,
        ]}
      />
    </>
  );
}
