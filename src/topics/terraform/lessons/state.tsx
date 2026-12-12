import React, { useState } from 'react';
import { Cloud, FileCode, FileText, FileX, MousePointerClick, Server, Trash, type LucideIcon } from 'lucide-react';
import {
  Arrow,
  Button,
  CodeBlock,
  CodeCard,
  CodeTabs,
  Col,
  Controls,
  Deeper,
  Figure,
  Insight,
  KV,
  Lead,
  Node,
  Quiz,
  SceneLabel,
  SceneNote,
  Takeaways,
  Terminal,
  Toggle,
  Token,
  Warning,
  type TermCommand,
} from '../../../learn';
import { PlanSummary } from '../figures/shared';

/* ------------------------------------------------------------------ */
/* Figure 1: the state links code names to real IDs                    */
/* ------------------------------------------------------------------ */

const CODE = `resource "aws_instance" "web" {
  ami           = "ami-0a1b2c3d"
  instance_type = "t3.micro"
}`;

const STATE_JSON = `{
  "mode": "managed",
  "type": "aws_instance",
  "name": "web",
  "instances": [{
    "attributes": {
      "id": "i-0a1b2c3d4e5f67890",
      "instance_type": "t3.micro",
      "private_ip": "10.0.1.27"
    }
  }]
}`;

const mapSteps = [
  <>
    In your code, the server is called <b>aws_instance.web</b>. AWS has never heard that name.
  </>,
  <>
    In AWS, the server is <b>i-0a1b2c3d4e5f67890</b>. Your code has never seen that ID.
  </>,
  <>
    The <b>state</b> joins the two: this address is that ID. It also keeps every attribute Terraform saw at the last
    apply.
  </>,
  <>
    On every plan, Terraform looks up each address in the state, finds the real object by its ID, <b>reads it</b> and
    compares it with your code.
  </>,
  <>
    Lose the state and the link is gone. The server keeps running, but Terraform plans to <b>create it again</b>: a
    duplicate.
  </>,
];

/** One column of the map, with a small heading. */
function Source({
  icon: Icon,
  label,
  focus,
  dim,
  children,
}: {
  icon: LucideIcon;
  label: React.ReactNode;
  focus: boolean;
  dim: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className={`min-w-0 self-start transition-opacity duration-300 ${dim ? 'opacity-40' : ''}`}>
      <div
        className={`eyebrow mb-2 flex items-center gap-1.5 transition-colors duration-300 ${focus ? 'text-accent-ink' : 'text-ink-3'}`}
      >
        <Icon className="size-3.5" />
        {label}
      </div>
      {children}
    </div>
  );
}

function Link({ label, step }: { label: string; step: number }) {
  const linked = step === 2 || step === 3;
  const lost = step === 4;
  const props = {
    both: true,
    label,
    active: linked,
    flow: step === 3,
    dashed: !linked,
    tone: lost ? ('bad' as const) : undefined,
  };
  return (
    <>
      <div className="hidden items-center self-center lg:flex">
        <Arrow dir="right" {...props} />
      </div>
      <Arrow dir="down" length={34} className="mx-auto lg:hidden" {...props} />
    </>
  );
}

function StateMap() {
  return (
    <Figure title="What the state file remembers" steps={mapSteps}>
      {(step) => {
        const lost = step === 4;
        const linked = step === 2 || step === 3;
        return (
          <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_64px_minmax(0,1.1fr)_56px_minmax(0,0.75fr)] lg:gap-2">
            <Source icon={FileCode} label="Your code" focus={step === 0 || lost} dim={step === 1}>
              <CodeCard title="main.tf" code={CODE} lang="hcl" highlight={step === 0 || lost ? [1] : []} />
              {lost && <PlanSummary add={1} change={0} destroy={0} className="mt-3 px-1" />}
            </Source>

            <Link label="address" step={step} />

            <Source icon={FileText} label="The state" focus={linked} dim={step <= 1}>
              <div className="relative">
                <div className={`transition-[opacity,filter] duration-300 ${lost ? 'opacity-15 blur-[1.5px]' : ''}`}>
                  <CodeCard
                    title="terraform.tfstate"
                    code={STATE_JSON}
                    lang="json"
                    highlight={step === 2 ? [3, 4, 7] : step === 3 ? [7, 8, 9] : []}
                  />
                </div>
                {lost && (
                  <div className="absolute inset-0 grid place-items-center">
                    <SceneNote tone="bad" icon={FileX}>
                      State file deleted
                    </SceneNote>
                  </div>
                )}
              </div>
            </Source>

            <Link label="ID" step={step} />

            <Source icon={Cloud} label="AWS" focus={step === 1 || step === 3 || lost} dim={step === 0}>
              <Col gap={6} align="stretch">
                <Node
                  icon={Server}
                  label="i-0a1b…7890"
                  sub={lost ? 'running, forgotten' : 't3.micro · running'}
                  size="sm"
                  status={lost ? 'warn' : 'ok'}
                  tone={lost ? 'warn' : 'neutral'}
                  active={step === 1 || step === 3}
                />
                {lost && (
                  <Node
                    icon={Server}
                    label="a second server"
                    sub="planned"
                    size="sm"
                    ghost
                    slot={<Token tone="ok">+ create</Token>}
                  />
                )}
              </Col>
            </Source>
          </div>
        );
      }}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 2: drift — change things behind Terraform's back             */
/* ------------------------------------------------------------------ */

const FIRST_ID = 'i-0a1b2c3d4e5f67890';
const NEW_IDS = ['i-07f6e5d4c3b2a1908', 'i-0d4c3b2a19087f6e5', 'i-0b2a19087f6e5d4c3'];
const short = (id: string) => `${id.slice(0, 6)}…${id.slice(-4)}`;

type DriftView =
  | 'start'
  | 'resized'
  | 'deleted'
  | 'plan-ok'
  | 'plan-resize'
  | 'plan-deleted'
  | 'apply-ok'
  | 'apply-resize'
  | 'apply-recreate'
  | 'refresh-ok'
  | 'refresh-drift'
  | 'list'
  | 'show';

interface DriftState {
  aws: { exists: boolean; type: string; id: string };
  st: { type: string; id: string };
  gen: number;
  view: DriftView;
}

const DRIFT_START: DriftState = {
  aws: { exists: true, type: 't3.micro', id: FIRST_ID },
  st: { type: 't3.micro', id: FIRST_ID },
  gen: 0,
  view: 'start',
};

const refreshing = (s: DriftState) => `aws_instance.web: Refreshing state... [id=${s.st.id}]`;

function driftNote(s: DriftState): string[] {
  return s.aws.exists
    ? [
        '  # aws_instance.web has changed',
        '  ~ resource "aws_instance" "web" {',
        `        id            = "${s.st.id}"`,
        `      ~ instance_type = "${s.st.type}" -> "${s.aws.type}"`,
        '        # (30 unchanged attributes hidden)',
        '    }',
      ]
    : [
        '  # aws_instance.web has been deleted',
        '  - resource "aws_instance" "web" {',
        `      - id            = "${s.st.id}" -> null`,
        `      - instance_type = "${s.st.type}" -> null`,
        '    }',
      ];
}

const NOTE_HEAD = [
  'Note: Objects have changed outside of Terraform',
  '',
  'Terraform detected the following changes made outside of Terraform',
  'since the last "terraform apply" which may have affected this plan:',
  '',
];

function fixLines(s: DriftState): string[] {
  return s.aws.exists
    ? [
        '  # aws_instance.web will be updated in-place',
        '  ~ resource "aws_instance" "web" {',
        `        id            = "${s.st.id}"`,
        `      ~ instance_type = "${s.aws.type}" -> "t3.micro"`,
        '        # (30 unchanged attributes hidden)',
        '    }',
        '',
        'Plan: 0 to add, 1 to change, 0 to destroy.',
      ]
    : [
        '  # aws_instance.web will be created',
        '  + resource "aws_instance" "web" {',
        '      + ami           = "ami-0a1b2c3d"',
        '      + id            = (known after apply)',
        '      + instance_type = "t3.micro"',
        '    }',
        '',
        'Plan: 1 to add, 0 to change, 0 to destroy.',
      ];
}

const ACTIONS_HEAD = ['Terraform will perform the following actions:', ''];

const NO_CHANGES = [
  'No changes. Your infrastructure matches the configuration.',
  '',
  'Terraform has compared your real infrastructure against your configuration',
  'and found no differences, so no changes are needed.',
];

const drifted = (s: DriftState) => !s.aws.exists || s.aws.type !== s.st.type;

const driftCommands: TermCommand<DriftState>[] = [
  {
    cmd: 'terraform plan',
    run: (s) => {
      if (!drifted(s))
        return {
          out: [refreshing(s), '', ...NO_CHANGES],
          state: { ...s, view: 'plan-ok' },
        };
      return {
        out: [refreshing(s), '', ...ACTIONS_HEAD, ...fixLines(s)],
        state: { ...s, view: s.aws.exists ? 'plan-resize' : 'plan-deleted' },
      };
    },
  },
  {
    cmd: 'terraform apply -auto-approve',
    run: (s) => {
      if (!drifted(s))
        return {
          out: [refreshing(s), '', ...NO_CHANGES, '', 'Apply complete! Resources: 0 added, 0 changed, 0 destroyed.'],
          state: { ...s, view: 'apply-ok' },
        };
      if (s.aws.exists)
        return {
          out: [
            refreshing(s),
            '',
            ...ACTIONS_HEAD,
            ...fixLines(s),
            `aws_instance.web: Modifying... [id=${s.st.id}]`,
            `aws_instance.web: Modifications complete after 43s [id=${s.st.id}]`,
            '',
            'Apply complete! Resources: 0 added, 1 changed, 0 destroyed.',
          ],
          state: { ...s, aws: { ...s.aws, type: 't3.micro' }, st: { ...s.st, type: 't3.micro' }, view: 'apply-resize' },
        };
      const id = NEW_IDS[s.gen % NEW_IDS.length];
      return {
        out: [
          refreshing(s),
          '',
          ...ACTIONS_HEAD,
          ...fixLines(s),
          'aws_instance.web: Creating...',
          `aws_instance.web: Creation complete after 13s [id=${id}]`,
          '',
          'Apply complete! Resources: 1 added, 0 changed, 0 destroyed.',
        ],
        state: {
          aws: { exists: true, type: 't3.micro', id },
          st: { type: 't3.micro', id },
          gen: s.gen + 1,
          view: 'apply-recreate',
        },
      };
    },
  },
  {
    cmd: 'terraform plan -refresh-only',
    run: (s) => {
      if (!drifted(s))
        return {
          out: [
            refreshing(s),
            '',
            'No changes. Your infrastructure still matches the configuration.',
            '',
            'Terraform has checked that the real remote objects still match the',
            'result of your most recent changes, and found no differences.',
          ],
          state: { ...s, view: 'refresh-ok' },
        };
      return {
        out: [
          refreshing(s),
          '',
          ...NOTE_HEAD,
          ...driftNote(s),
          '',
          'This is a refresh-only plan, so Terraform will not take any actions to',
          'undo these. If you were expecting these changes then you can apply this',
          'plan to record the updated values in the Terraform state without',
          'changing any remote objects.',
        ],
        state: { ...s, view: 'refresh-drift' },
      };
    },
  },
  {
    cmd: 'terraform state list',
    run: (s) => ({ out: ['aws_instance.web'], state: { ...s, view: 'list' } }),
  },
  {
    cmd: 'terraform state show aws_instance.web',
    run: (s) => ({
      out: [
        '# aws_instance.web:',
        'resource "aws_instance" "web" {',
        '    ami            = "ami-0a1b2c3d"',
        `    id             = "${s.st.id}"`,
        '    instance_state = "running"',
        `    instance_type  = "${s.st.type}"`,
        '    private_ip     = "10.0.1.27"',
        '}',
      ],
      state: { ...s, view: 'show' },
    }),
  },
];

const DRIFT_TEXT: Record<DriftView, React.ReactNode> = {
  start: (
    <>
      All three agree. Use the buttons below to change the server <b>behind Terraform’s back</b>, then run{' '}
      <b>terraform plan</b>.
    </>
  ),
  resized: (
    <>
      Someone resized the server in the console. Terraform doesn’t know yet: the state still says <b>t3.micro</b>.
    </>
  ),
  deleted: <>Someone deleted the server in the console. The state still lists it.</>,
  'plan-ok': <>No drift: code, state and AWS all agree.</>,
  'plan-resize': (
    <>
      The refresh caught the drift. The code says <b>t3.micro</b>, so the plan changes the server back. A plan never
      writes the state, so it still says t3.micro.
    </>
  ),
  'plan-deleted': (
    <>
      The refresh found the server gone, so the plan <b>creates a new one</b>. It will get a new ID.
    </>
  ),
  'apply-ok': <>Nothing to do.</>,
  'apply-resize': (
    <>
      Back to <b>t3.micro</b>, as the code says. The hand-made change is undone, and the state is current again.
    </>
  ),
  'apply-recreate': (
    <>
      A brand-new server with a <b>new ID</b>. The state now points at it.
    </>
  ),
  'refresh-ok': <>-refresh-only reports drift without proposing any fixes. There is none right now.</>,
  'refresh-drift': (
    <>
      <b>-refresh-only</b> shows what changed in AWS and proposes no fix. Applying it would accept reality into the state
      instead.
    </>
  ),
  list: <>Every address this state tracks. One resource here; real projects list hundreds.</>,
  show: (
    <>
      The <b>last known</b> values from the state, not a fresh read from AWS. Trimmed: a real server has dozens of
      attributes.
    </>
  ),
};

function DriftScene({ s }: { s: DriftState }) {
  const gone = !s.aws.exists;
  const typeDrift = !gone && s.aws.type !== s.st.type;
  const readNow = s.view.startsWith('plan') || s.view.startsWith('refresh');
  const wroteNow = s.view === 'apply-resize' || s.view === 'apply-recreate';
  return (
    <div className="flex h-full flex-col">
      <div className="eyebrow mb-5 text-ink-3">One server, three records</div>
      <Col gap={6} align="stretch">
        <Node icon={FileCode} label="main.tf" sub={'instance_type = "t3.micro"'} size="sm" />
        <Node
          icon={FileText}
          label="terraform.tfstate"
          sub={`${s.st.type} · ${short(s.st.id)}`}
          size="sm"
          active={wroteNow || s.view === 'show' || s.view === 'list'}
          slot={wroteNow ? <Token>updated</Token> : undefined}
        />
        <Node
          icon={Server}
          label="The server in AWS"
          sub={gone ? 'deleted' : `${s.aws.type} · ${short(s.aws.id)}`}
          size="sm"
          tone={gone ? 'bad' : typeDrift ? 'warn' : 'neutral'}
          status={gone ? 'bad' : typeDrift ? 'warn' : 'ok'}
          active={readNow}
          slot={gone || typeDrift ? <Token tone={gone ? 'bad' : 'warn'}>drift</Token> : undefined}
        />
      </Col>
      <SceneLabel className="min-h-[4.5em]">{DRIFT_TEXT[s.view]}</SceneLabel>
    </div>
  );
}

function DriftLab() {
  const [s, setS] = useState<DriftState>(DRIFT_START);
  const [session, setSession] = useState(0);
  return (
    <Figure
      title="Make some drift"
      kind="live"
      onReset={() => {
        setS(DRIFT_START);
        setSession((n) => n + 1);
      }}
      controls={
        <Controls>
          <span className="w-full text-[13px] font-medium text-ink-2 sm:w-auto sm:self-center">In the AWS console:</span>
          <Button
            variant="secondary"
            icon={MousePointerClick}
            disabled={!s.aws.exists || s.aws.type === 't3.large'}
            onClick={() => setS((p) => ({ ...p, aws: { ...p.aws, type: 't3.large' }, view: 'resized' }))}
          >
            Resize it to t3.large
          </Button>
          <Button
            variant="danger"
            icon={Trash}
            disabled={!s.aws.exists}
            onClick={() => setS((p) => ({ ...p, aws: { ...p.aws, exists: false }, view: 'deleted' }))}
          >
            Delete it
          </Button>
        </Controls>
      }
    >
      <div className="grid items-start gap-6 lg:grid-cols-[1.35fr_1fr]">
        <Terminal
          key={session}
          title="~/infra — bash"
          commands={driftCommands}
          state={s}
          onState={setS}
          height={330}
          intro={[
            '# One server, created by Terraform: aws_instance.web (t3.micro). Output is trimmed.',
            '# Click a command below, or type it.',
          ]}
        />
        <DriftScene s={s} />
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 3: renaming with and without a moved block                   */
/* ------------------------------------------------------------------ */

const RENAMED = `resource "aws_instance" "app" {   # was "web"
  ami           = "ami-0a1b2c3d"
  instance_type = "t3.micro"
}`;

const MOVED = `

moved {
  from = aws_instance.web
  to   = aws_instance.app
}`;

const PLAN_NO_MOVE = `  # aws_instance.app will be created
  + resource "aws_instance" "app" {
      + ami           = "ami-0a1b2c3d"
      + id            = (known after apply)
      + instance_type = "t3.micro"
    }

  # aws_instance.web will be destroyed
  # (because aws_instance.web is not in configuration)
  - resource "aws_instance" "web" {
      - ami           = "ami-0a1b2c3d" -> null
      - id            = "i-0a1b2c3d4e5f67890" -> null
      - instance_type = "t3.micro" -> null
    }`;

const PLAN_MOVE = `  # aws_instance.web has moved to aws_instance.app
    resource "aws_instance" "app" {
        id            = "i-0a1b2c3d4e5f67890"
        # (30 unchanged attributes hidden)
    }`;

function MovedFigure() {
  const [moved, setMoved] = useState(false);
  return (
    <Figure
      title="Rename a resource without destroying it"
      kind="compare"
      onReset={() => setMoved(false)}
      controls={
        <Controls>
          <Toggle label="Add a moved block" checked={moved} onChange={setMoved} />
        </Controls>
      }
    >
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <div>
          <div className="eyebrow mb-2 text-ink-3">main.tf, after the rename</div>
          <CodeCard
            title="main.tf"
            lang="hcl"
            code={RENAMED + (moved ? MOVED : '')}
            highlight={moved ? [1, 6, 7, 8, 9] : [1]}
          />
        </div>
        <div>
          <div className="eyebrow mb-2 text-ink-3">terraform plan</div>
          <CodeCard title="terraform plan" lang="diff" code={moved ? PLAN_MOVE : PLAN_NO_MOVE} />
          <div className="mt-2 px-1">
            {moved ? <PlanSummary add={0} change={0} destroy={0} showZero /> : <PlanSummary add={1} change={0} destroy={1} />}
          </div>
          <div className="mt-4">
            <div className="eyebrow mb-2 text-ink-3">State after apply</div>
            <KV
              rows={[
                [
                  'aws_instance.app',
                  moved ? (
                    <span className="text-ok">i-0a1b2c3d4e5f67890 · same server</span>
                  ) : (
                    <span className="text-bad">i-07f6e5d4c3b2a1908 · a new server</span>
                  ),
                ],
              ]}
              highlight={[0]}
            />
          </div>
        </div>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* The lesson                                                          */
/* ------------------------------------------------------------------ */

const IMPORT_TF = `# Adopt a bucket someone created by hand (Terraform 1.5+)
import {
  to = aws_s3_bucket.logs
  id = "acme-logs"
}

resource "aws_s3_bucket" "logs" {
  bucket = "acme-logs"
}`;

const REMOVED_TF = `# Stop managing the bucket, but leave it running (Terraform 1.7+)
removed {
  from = aws_s3_bucket.logs

  lifecycle {
    destroy = false
  }
}`;

const INSPECT = `terraform state list                    # every address in the state
terraform state show aws_instance.web   # what the state knows about one
terraform plan -refresh-only            # drift, with no fixes proposed`;

export default function State() {
  return (
    <>
      <Lead>
        Your code calls a server <code>aws_instance.web</code>. AWS calls it <code>i-0a1b2c3d4e5f67890</code>. Something
        has to remember that those are the same server. That something is the state file, and without it Terraform has no
        idea what it built.
      </Lead>

      <h2>The map between code and cloud</h2>
      <p>
        After every apply, Terraform writes <code>terraform.tfstate</code>, a JSON file. For each resource address it
        stores the real object’s ID and every attribute Terraform saw: sizes, IP addresses, tags, generated names.
      </p>

      <StateMap />

      <p>Terraform leans on that map for almost everything:</p>
      <ul>
        <li>
          <b>Knowing what it manages.</b> Terraform only touches objects in its state. A server someone created by hand is
          invisible to it, not deleted by it.
        </li>
        <li>
          <b>Finding things to refresh.</b> The ID is how it asks AWS “how does this server look now?”
        </li>
        <li>
          <b>Deleting safely.</b> When you remove a block, the code is gone, but the state still knows the ID and what the
          resource depended on, so Terraform can destroy it in the right order.
        </li>
      </ul>

      <h2>Drift: when reality changes behind Terraform’s back</h2>
      <p>
        <b>Drift</b> is any difference between the real world and the state, usually from a change made by hand. Terraform
        finds it on every plan, during the refresh, and then proposes whatever brings reality back in line with the code.
        Try it: change the server in the “console”, then plan and apply.
      </p>

      <DriftLab />

      <p>When a plan reveals drift, you have three honest choices:</p>
      <ul>
        <li>
          <b>Undo it</b>: apply, and the code wins.
        </li>
        <li>
          <b>Keep it</b>: change the code to match reality. The next plan says No changes.
        </li>
        <li>
          <b>Let something else own it</b>: tell Terraform to ignore that one attribute with <code>ignore_changes</code>{' '}
          (lesson 6), for settings that an autoscaler or another tool changes on purpose.
        </li>
      </ul>

      <p>
        A normal plan shows the fix it proposes. To see what actually changed in the cloud, without any fix, use{' '}
        <code>-refresh-only</code>, as in the lab. A few read-only commands are worth knowing:
      </p>

      <CodeBlock title="looking inside the state" lang="bash" code={INSPECT} />

      <h2>Renaming, adopting, letting go</h2>
      <p>
        Because the state is keyed by address, renaming a resource in your code looks to Terraform like “one resource
        deleted, another one added”, and it plans exactly that. A <code>moved</code> block (Terraform 1.1+) says it is the
        same object under a new name:
      </p>

      <MovedFigure />

      <p>
        Two siblings handle the other edges of the map. <code>import</code> adopts something that already exists, and{' '}
        <code>removed</code> lets go of something without destroying it. Like <code>moved</code>, both go in your code,
        show up in the plan, and get reviewed like any other change.
      </p>

      <CodeTabs
        tabs={[
          { label: 'import', code: IMPORT_TF, lang: 'hcl' },
          { label: 'removed', code: REMOVED_TF, lang: 'hcl' },
        ]}
      />

      <p>
        For imports, <code>terraform plan -generate-config-out=generated.tf</code> can even write a first draft of the
        resource block for you, filled in from the real object.
      </p>

      <Warning title="The state holds secrets in plain text">
        Database passwords, private keys, access tokens: if a resource has them, the state stores them, even when a
        variable is marked <code>sensitive</code> (that only hides it from the screen). Newer versions can keep some
        secrets out (ephemeral values from Terraform 1.10, write-only arguments from 1.11), but treat every state as
        sensitive. Never commit <code>terraform.tfstate</code> to Git; keep it in an encrypted backend with tight access,
        which is the next lesson.
      </Warning>

      <Insight title="Never edit the state by hand">
        The JSON is readable, but it is Terraform’s database, not a config file. Use <code>moved</code>,{' '}
        <code>import</code> and <code>removed</code> blocks, so every change to the map is planned and reviewed. The older
        commands, such as <code>terraform state mv</code> and <code>state rm</code>, change the state at once, with no plan
        to review.
      </Insight>

      <Deeper title="What else is in the file?">
        <p>
          Besides <code>resources</code>, the state has a format <code>version</code> (4 for all of Terraform 1.x), the{' '}
          <code>terraform_version</code> that wrote it, your <code>outputs</code>, a <code>serial</code> that goes up by one
          on every write, and a <code>lineage</code>: a random ID given to the state when it is first created.
        </p>
        <p>
          Serial and lineage are safety catches. <code>terraform state push</code>, which uploads a state file by hand,
          refuses a file with a different lineage or an older serial unless you force it, so an old backup can’t quietly
          overwrite newer truth. Every apply also leaves the previous version behind (locally as{' '}
          <code>terraform.tfstate.backup</code>; in a versioned bucket, as an older object version).
        </p>
      </Deeper>

      <Quiz
        question="A teammate deletes terraform.tfstate by accident, with no backup. The servers are still running. What does the next terraform plan propose?"
        options={[
          'No changes: Terraform finds the servers in AWS by their names',
          'Creating every resource again, as if nothing existed',
          'Deleting every server it can find in the account',
          'Rebuilding the state automatically from the cloud',
        ]}
        answer={1}
        explain="Without the state, Terraform has no record of what it built, so the plan creates everything again: duplicates, or name-conflict errors. The fix is to import each existing resource back into a new state."
      />

      <Takeaways
        items={[
          <>
            The state maps each <b>resource address</b> in your code to a <b>real object ID</b>, plus the attributes
            Terraform last saw.
          </>,
          <>
            Every plan <b>refreshes</b> from the real world, so drift shows up as a change that puts things back the way
            the code says.
          </>,
          <>
            The state contains <b>secrets</b> and is your only map: keep it safe, never commit it, and change it with{' '}
            <code>moved</code>, <code>import</code> and <code>removed</code>.
          </>,
        ]}
      />
    </>
  );
}
