import React, { useState } from 'react';
import { Cloud, FileCode, FileText, Folder, Network, Server, type LucideIcon } from 'lucide-react';
import {
  Arrow,
  Brick,
  Chip,
  CodeBlock,
  CodeCard,
  Controls,
  Deeper,
  Figure,
  Group,
  InProduction,
  KV,
  Lead,
  Node,
  Quiz,
  SceneLabel,
  Table,
  Takeaways,
  Term,
  Terminal,
  Toggle,
  Warning,
  type TermCommand,
  type Tone,
} from '../../../learn';
import { ApplyComplete, PlanSummary } from '../figures/shared';

/* ------------------------------------------------------------------ */
/* Figure 1: code vs state vs real world                               */
/* ------------------------------------------------------------------ */

const WANT_TF = `resource "aws_instance" "web" {
  ami           = "ami-0a1b2c3d"
  instance_type = "t3.small"
}`;

const UPDATE_PLAN = `  # aws_instance.web will be updated in-place
  ~ resource "aws_instance" "web" {
        id            = "i-0a1b2c3d4e5f67890"
      ~ instance_type = "t3.micro" -> "t3.small"
        # (30 unchanged attributes hidden)
    }`;

const threeWaySteps = [
  <>
    Your <b>code</b> says what you want: one server, size <code>t3.small</code>.
  </>,
  <>
    The <b>state</b> says what Terraform built last time: server <code>i-0a1b…7890</code>, size <code>t3.micro</code>.
  </>,
  <>
    <b>Refresh</b>: Terraform asks AWS about every resource in the state. The server still exists, still{' '}
    <code>t3.micro</code>.
  </>,
  <>
    <b>Diff</b>: the code wants <code>t3.small</code>, reality has <code>t3.micro</code>. The plan is one update, in
    place. Nothing has changed yet.
  </>,
  <>
    <code>terraform apply</code> makes the API call, then writes <code>t3.small</code> into the <b>state</b>. Code, state
    and reality agree again.
  </>,
];

/** One of the three sources, with a small heading. */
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

function ThreeWayFigure() {
  return (
    <Figure title="Where a plan comes from" steps={threeWaySteps}>
      {(step) => {
        const applied = step === 4;
        const size = applied ? 't3.small' : 't3.micro';
        const reading = step === 2;
        const moving = reading || applied;
        const arrowLabel = reading ? 'refresh' : applied ? 'apply' : undefined;
        return (
          <div>
            <div className="grid gap-3 lg:grid-cols-[minmax(0,1.15fr)_40px_minmax(0,1fr)_76px_minmax(0,0.8fr)] lg:gap-2">
              <Source icon={FileCode} label="Code · what you want" focus={step === 0 || step === 3} dim={step === 1 || step === 2}>
                <CodeCard title="main.tf" code={WANT_TF} lang="hcl" highlight={step === 0 || step === 3 ? [3] : []} />
              </Source>

              <div className="grid place-items-center self-center py-1">
                <Chip tone={step === 3 ? 'warn' : step === 4 ? 'ok' : 'muted'} solid={step >= 3}>
                  {step === 3 ? '≠' : step === 4 ? '=' : 'vs'}
                </Chip>
              </div>

              <Source icon={FileText} label="State · what was built" focus={step === 1 || applied} dim={step === 0}>
                <KV
                  rows={[
                    ['address', 'aws_instance.web'],
                    ['id', 'i-0a1b2c3d4e5f67890'],
                    ['instance_type', size],
                  ]}
                  highlight={step === 1 ? [1, 2] : step >= 2 ? [2] : []}
                />
              </Source>

              <div className="hidden items-center self-center lg:flex">
                <Arrow dir={reading ? 'left' : 'right'} label={arrowLabel} flow={moving} dashed={!moving} />
              </div>
              <Arrow
                dir={reading ? 'up' : 'down'}
                label={arrowLabel}
                flow={moving}
                dashed={!moving}
                length={34}
                className="mx-auto lg:hidden"
              />

              <Source icon={Cloud} label="Real world · what exists" focus={reading || applied} dim={step <= 1}>
                <Node
                  icon={Server}
                  label="i-0a1b…7890"
                  sub={`${size} · running`}
                  size="sm"
                  status="ok"
                  active={reading || applied}
                />
              </Source>
            </div>

            <div
              className={`mt-7 transition-opacity duration-300 ${step >= 3 ? 'opacity-100' : 'opacity-0'}`}
              aria-hidden={step < 3}
            >
              <CodeCard title="terraform plan" lang="diff" code={UPDATE_PLAN} dim={applied ? [1, 2, 3, 4, 5, 6] : []} />
              <div className="mt-2 px-1">
                {applied ? (
                  <div className="font-mono text-[12px] leading-relaxed">
                    <ApplyComplete added={0} changed={1} destroyed={0} />
                  </div>
                ) : (
                  <PlanSummary add={0} change={1} destroy={0} />
                )}
              </div>
            </div>
          </div>
        );
      }}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 2: plan playground                                           */
/* ------------------------------------------------------------------ */

interface Edits {
  resize: boolean;
  ami: boolean;
  dropBucket: boolean;
  addQueue: boolean;
}

const START_EDITS: Edits = { resize: true, ami: false, dropBucket: false, addQueue: false };

function configDiff(o: Edits): string {
  const L: string[] = ['  resource "aws_instance" "web" {'];
  if (o.ami) L.push('-   ami           = "ami-0a1b2c3d"', '+   ami           = "ami-0e9f8d7c"');
  else L.push('    ami           = "ami-0a1b2c3d"');
  if (o.resize) L.push('-   instance_type = "t3.micro"', '+   instance_type = "t3.small"');
  else L.push('    instance_type = "t3.micro"');
  L.push('  }', '');
  if (o.dropBucket) L.push('- resource "aws_s3_bucket" "logs" {', '-   bucket = "acme-logs"', '- }');
  else L.push('  resource "aws_s3_bucket" "logs" {', '    bucket = "acme-logs"', '  }');
  if (o.addQueue) L.push('', '+ resource "aws_sqs_queue" "jobs" {', '+   name = "acme-jobs"', '+ }');
  return L.join('\n');
}

function planText(o: Edits): string {
  const L: string[] = [];
  if (o.ami) {
    L.push(
      '  # aws_instance.web must be replaced',
      '-/+ resource "aws_instance" "web" {',
      '      ~ ami           = "ami-0a1b2c3d" -> "ami-0e9f8d7c" # forces replacement',
      '      ~ id            = "i-0a1b2c3d4e5f67890" -> (known after apply)',
      ...(o.resize ? ['      ~ instance_type = "t3.micro" -> "t3.small"'] : []),
      '      ~ public_ip     = "54.171.20.8" -> (known after apply)',
      '        # (27 unchanged attributes hidden)',
      '    }',
      '',
    );
  } else if (o.resize) {
    L.push(
      '  # aws_instance.web will be updated in-place',
      '  ~ resource "aws_instance" "web" {',
      '        id            = "i-0a1b2c3d4e5f67890"',
      '      ~ instance_type = "t3.micro" -> "t3.small"',
      '        # (30 unchanged attributes hidden)',
      '    }',
      '',
    );
  }
  if (o.dropBucket) {
    L.push(
      '  # aws_s3_bucket.logs will be destroyed',
      '  # (because aws_s3_bucket.logs is not in configuration)',
      '  - resource "aws_s3_bucket" "logs" {',
      '      - arn    = "arn:aws:s3:::acme-logs" -> null',
      '      - bucket = "acme-logs" -> null',
      '      - id     = "acme-logs" -> null',
      '    }',
      '',
    );
  }
  if (o.addQueue) {
    L.push(
      '  # aws_sqs_queue.jobs will be created',
      '  + resource "aws_sqs_queue" "jobs" {',
      '      + arn  = (known after apply)',
      '      + id   = (known after apply)',
      '      + name = "acme-jobs"',
      '      + url  = (known after apply)',
      '    }',
      '',
    );
  }
  if (L.length === 0) {
    return [
      'No changes. Your infrastructure matches the configuration.',
      '',
      'Terraform has compared your real infrastructure against your',
      'configuration and found no differences, so no changes are needed.',
    ].join('\n');
  }
  return L.slice(0, -1).join('\n');
}

const ACTION: Record<string, { word: string; tone: Tone }> = {
  none: { word: 'no change', tone: 'neutral' },
  create: { word: '+ create', tone: 'ok' },
  update: { word: '~ update', tone: 'warn' },
  replace: { word: '-/+ replace', tone: 'bad' },
  destroy: { word: '- destroy', tone: 'bad' },
};

function PlanPlayground() {
  const [o, setO] = useState<Edits>(START_EDITS);
  const set = (k: keyof Edits) => (v: boolean) => setO((p) => ({ ...p, [k]: v }));
  const add = (o.ami ? 1 : 0) + (o.addQueue ? 1 : 0);
  const change = !o.ami && o.resize ? 1 : 0;
  const destroy = (o.ami ? 1 : 0) + (o.dropBucket ? 1 : 0);
  const rows = [
    { addr: 'aws_instance.web', act: o.ami ? 'replace' : o.resize ? 'update' : 'none' },
    { addr: 'aws_s3_bucket.logs', act: o.dropBucket ? 'destroy' : 'none' },
    { addr: 'aws_sqs_queue.jobs', act: o.addQueue ? 'create' : 'none', ghost: !o.addQueue },
  ];
  return (
    <Figure
      title="Edit the code, read the plan"
      kind="play"
      onReset={() => setO(START_EDITS)}
      controls={
        <Controls>
          <Toggle label="Resize the server" checked={o.resize} onChange={set('resize')} />
          <Toggle label="Use a new server image" checked={o.ami} onChange={set('ami')} />
          <Toggle label="Delete the bucket block" checked={o.dropBucket} onChange={set('dropBucket')} />
          <Toggle label="Add a queue" checked={o.addQueue} onChange={set('addQueue')} />
        </Controls>
      }
    >
      <div className="grid items-start gap-6 md:grid-cols-2">
        <div className="min-w-0">
          <div className="eyebrow mb-2 text-ink-3">Your edit</div>
          <CodeCard title="git diff main.tf" lang="diff" code={configDiff(o)} />
        </div>
        <div className="min-w-0">
          <div className="eyebrow mb-2 text-ink-3">What Terraform will do</div>
          <div className="grid gap-1.5">
            {rows.map((r) => {
              const a = ACTION[r.act];
              return (
                <Brick
                  key={r.addr}
                  label={r.addr}
                  meta={r.ghost ? 'not in code' : a.word}
                  tone={a.tone}
                  size="sm"
                  state={r.ghost ? 'ghost' : r.act === 'none' ? 'normal' : 'active'}
                />
              );
            })}
          </div>
          <PlanSummary add={add} change={change} destroy={destroy} className="mt-3 px-1" />
        </div>
      </div>
      <div className="mt-6">
        <div className="eyebrow mb-2 text-ink-3">The plan, in Terraform’s words</div>
        <CodeCard title="terraform plan" lang="diff" code={planText(o)} />
      </div>
      <SceneLabel>Plan output trimmed to the interesting lines; a real plan lists every attribute.</SceneLabel>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 3: the workflow in a terminal                                */
/* ------------------------------------------------------------------ */

type WfView =
  | 'start'
  | 'init'
  | 'plan'
  | 'apply'
  | 'apply-noop'
  | 'replan'
  | 'stale'
  | 'noinit'
  | 'nofile'
  | 'plain-plan';
interface WfState {
  init: boolean;
  /** A tfplan file exists. */
  saved: boolean;
  /** The saved plan was made against the current state. */
  fresh: boolean;
  applied: boolean;
  view: WfView;
}

const WF_START: WfState = { init: false, saved: false, fresh: false, applied: false, view: 'start' };

const PLAN_BODY = [
  'Terraform used the selected providers to generate the following',
  'execution plan. Resource actions are indicated with the following symbols:',
  '  + create',
  '',
  'Terraform will perform the following actions:',
  '',
  '  # aws_subnet.app will be created',
  '  + resource "aws_subnet" "app" {',
  '      + cidr_block = "10.0.1.0/24"',
  '      + id         = (known after apply)',
  '      + vpc_id     = (known after apply)',
  '    }',
  '',
  '  # aws_vpc.main will be created',
  '  + resource "aws_vpc" "main" {',
  '      + cidr_block = "10.0.0.0/16"',
  '      + id         = (known after apply)',
  '    }',
  '',
  'Plan: 2 to add, 0 to change, 0 to destroy.',
];

const NO_CHANGES = [
  'aws_vpc.main: Refreshing state... [id=vpc-0c1d2e3f4a5b6c7d8]',
  'aws_subnet.app: Refreshing state... [id=subnet-0e1f2a3b4c5d6e7f8]',
  '',
  'No changes. Your infrastructure matches the configuration.',
  '',
  'Terraform has compared your real infrastructure against your configuration',
  'and found no differences, so no changes are needed.',
];

const NEEDS_INIT = [
  '╷',
  '│ Error: Inconsistent dependency lock file',
  '│ ',
  '│ The following dependency selections recorded in the lock file are',
  '│ inconsistent with the current configuration:',
  '│   - provider registry.terraform.io/hashicorp/aws: required by this',
  '│     configuration but no version is selected',
  '│ ',
  '│ To make the initial dependency selections that will initialize the',
  '│ dependency lock file, run:',
  '│   terraform init',
  '╵',
];

/** `terraform plan`, with or without -out. */
function runPlan(s: WfState, save: boolean): { out: string[]; state: WfState; error?: boolean } {
  if (!s.init) return { out: NEEDS_INIT, error: true, state: { ...s, view: 'noinit' } };
  if (s.applied) {
    // An empty plan is still written to the file, but Terraform prints no "Saved the plan" note.
    return { out: NO_CHANGES, state: save ? { ...s, saved: true, fresh: true, view: 'replan' } : { ...s, view: 'replan' } };
  }
  if (save)
    return {
      out: [
        ...PLAN_BODY,
        '',
        'Saved the plan to: tfplan',
        '',
        'To perform exactly these actions, run the following command to apply:',
        '    terraform apply "tfplan"',
      ],
      state: { ...s, saved: true, fresh: true, view: 'plan' },
    };
  return {
    out: [
      ...PLAN_BODY,
      '',
      'Note: You didn’t use the -out option to save this plan, so Terraform',
      'can’t guarantee to take exactly these actions if you run "terraform apply" now.',
    ],
    state: { ...s, view: 'plain-plan' },
  };
}

const wfCommands: TermCommand<WfState>[] = [
  {
    cmd: 'terraform init',
    when: (s) => !s.init,
    run: (s) => ({
      out: [
        'Initializing the backend...',
        'Initializing provider plugins...',
        '- Finding hashicorp/aws versions matching "~> 6.0"...',
        '- Installing hashicorp/aws v6.22.0...',
        '- Installed hashicorp/aws v6.22.0 (signed by HashiCorp)',
        'Terraform has created a lock file .terraform.lock.hcl to record the provider',
        'selections it made above.',
        '',
        'Terraform has been successfully initialized!',
      ],
      state: { ...s, init: true, view: 'init' },
    }),
  },
  {
    cmd: 'terraform plan -out=tfplan',
    when: (s) => s.init && !s.applied,
    run: (s) => runPlan(s, true),
  },
  {
    cmd: 'terraform apply tfplan',
    match: (t) => t === 'terraform apply tfplan' || t === 'terraform apply "tfplan"',
    when: (s) => s.saved,
    run: (s) => {
      if (!s.saved)
        return {
          out: ['╷', '│ Error: Failed to load "tfplan" as a plan file', '│ ', '│ Error: open tfplan: no such file or directory', '╵'],
          error: true,
          state: { ...s, view: 'nofile' },
        };
      if (!s.fresh)
        return {
          out: [
            '╷',
            '│ Error: Saved plan is stale',
            '│ ',
            '│ The given plan file can no longer be applied because the state was',
            '│ changed by another operation after the plan was created.',
            '╵',
          ],
          error: true,
          state: { ...s, view: 'stale' },
        };
      if (s.applied)
        return {
          out: ['', 'Apply complete! Resources: 0 added, 0 changed, 0 destroyed.'],
          state: { ...s, view: 'apply-noop' },
        };
      return {
        out: [
          'aws_vpc.main: Creating...',
          'aws_vpc.main: Creation complete after 2s [id=vpc-0c1d2e3f4a5b6c7d8]',
          'aws_subnet.app: Creating...',
          'aws_subnet.app: Creation complete after 1s [id=subnet-0e1f2a3b4c5d6e7f8]',
          '',
          'Apply complete! Resources: 2 added, 0 changed, 0 destroyed.',
        ],
        state: { ...s, applied: true, fresh: false, view: 'apply' },
      };
    },
  },
  {
    cmd: 'terraform plan',
    when: (s) => s.applied,
    run: (s) => runPlan(s, false),
  },
];

const WF_TEXT: Record<WfView, React.ReactNode> = {
  start: (
    <>
      Start with <b>terraform init</b>. The folder holds only <b>main.tf</b>, which describes a VPC and a subnet.
    </>
  ),
  init: (
    <>
      <b>init</b> downloaded the AWS provider into <b>.terraform/</b> and pinned its exact version in the lock file. AWS
      is untouched.
    </>
  ),
  plan: (
    <>
      The plan is saved in <b>tfplan</b>: exactly two resources to add. Still nothing in AWS.
    </>
  ),
  'plain-plan': <>A plan printed but not saved. Run it with <b>-out=tfplan</b> to keep it.</>,
  apply: (
    <>
      <b>apply</b> carried out the saved plan without asking again, then wrote <b>terraform.tfstate</b>: the record of what
      now exists.
    </>
  ),
  replan: (
    <>
      A fresh plan refreshes both resources and finds <b>no differences</b>: code, state and reality agree.
    </>
  ),
  stale: (
    <>
      Refused: the state changed after that plan was made, so it might no longer be right. <b>Plan again.</b>
    </>
  ),
  'apply-noop': <>That saved plan had nothing to do, so nothing changed.</>,
  noinit: <>Terraform needs <b>init</b> first, to download the providers.</>,
  nofile: <>There is no saved plan yet. Run <b>terraform plan -out=tfplan</b> first.</>,
};

function WorkflowScene({ s }: { s: WfState }) {
  const files: { key: string; label: string; meta: string; show: boolean; fresh: boolean }[] = [
    { key: 'main', label: 'main.tf', meta: 'your code', show: true, fresh: false },
    { key: 'dot', label: '.terraform/', meta: 'providers', show: s.init, fresh: s.view === 'init' },
    { key: 'lock', label: '.terraform.lock.hcl', meta: 'versions', show: s.init, fresh: s.view === 'init' },
    {
      key: 'plan',
      label: 'tfplan',
      meta: s.fresh ? 'saved plan' : 'stale plan',
      show: s.saved,
      fresh: s.view === 'plan' || s.view === 'stale',
    },
    { key: 'state', label: 'terraform.tfstate', meta: 'state', show: s.applied, fresh: s.view === 'apply' },
  ];
  return (
    <div className="flex h-full flex-col gap-5">
      <Group label="Your folder" icon={Folder} dashed={false}>
        <div className="grid gap-1.5">
          {files.map((f) => (
            <Brick
              key={f.key}
              label={f.label}
              meta={f.show ? f.meta : '–'}
              size="sm"
              state={!f.show ? 'ghost' : f.fresh ? 'active' : 'normal'}
            />
          ))}
        </div>
      </Group>
      <Group label="AWS account" icon={Cloud}>
        <div className="grid gap-2 sm:grid-cols-2">
          <Node
            icon={Network}
            label="aws_vpc.main"
            sub={s.applied ? 'vpc-0c1d2e3f…' : 'not created'}
            size="sm"
            ghost={!s.applied}
            status={s.applied ? 'ok' : undefined}
            active={s.view === 'apply'}
          />
          <Node
            icon={Network}
            label="aws_subnet.app"
            sub={s.applied ? 'subnet-0e1f2a…' : 'not created'}
            size="sm"
            ghost={!s.applied}
            status={s.applied ? 'ok' : undefined}
            active={s.view === 'apply'}
          />
        </div>
      </Group>
      <SceneLabel className="!mt-0 min-h-[3em]">{WF_TEXT[s.view]}</SceneLabel>
    </div>
  );
}

function WorkflowTerminal() {
  const [s, setS] = useState<WfState>(WF_START);
  const [session, setSession] = useState(0);
  return (
    <Figure
      title="init, plan, apply, plan again"
      kind="live"
      onReset={() => {
        setS(WF_START);
        setSession((n) => n + 1);
      }}
    >
      <div className="grid items-start gap-6 lg:grid-cols-[1.25fr_1fr]">
        <Terminal
          key={session}
          title="~/infra — bash"
          commands={wfCommands}
          state={s}
          onState={setS}
          height={320}
          intro={['# main.tf describes a VPC and a subnet in AWS. Output is trimmed.', '# Click a command below, or type it.']}
        />
        <WorkflowScene s={s} />
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* The lesson                                                          */
/* ------------------------------------------------------------------ */

const TWO_STEP = `$ terraform plan -out=tfplan     # in CI, on the pull request
$ terraform apply tfplan         # after review: exactly that plan, no prompt`;

export default function PlanAndApply() {
  return (
    <>
      <Lead>
        <code>terraform plan</code> is a dry run that tells you, line by line, what will be created, changed or destroyed.
        Nothing in your cloud changes until you apply. Reading a plan well is the most useful Terraform skill there is.
      </Lead>

      <h2>Three sources of truth, one diff</h2>
      <p>To build a plan, Terraform looks at three things:</p>
      <ul>
        <li>
          <b>Your configuration</b>: the <code>.tf</code> files. What you want.
        </li>
        <li>
          <b>The state</b>: Terraform’s record of what it created last time, with the real IDs (lesson 4 covers it in
          depth).
        </li>
        <li>
          <b>The real world</b>: what the cloud’s API reports right now.
        </li>
      </ul>

      <ThreeWayFigure />

      <p>
        The middle step is called{' '}
        <Term def="Reading the current settings of every resource in the state from the real cloud, so the plan is based on reality rather than on old notes.">
          refresh
        </Term>
        . It is why plans take a few seconds even when nothing changed: Terraform makes read-only API calls for every
        resource it manages. It is also how Terraform notices changes someone made by hand.
      </p>

      <h2>How to read a plan</h2>
      <p>Every resource in a plan gets a symbol. Most are obvious; one deserves your full attention.</p>

      <Table
        head={['Symbol', 'Means', 'What happens in the cloud']}
        rows={[
          [<code>+</code>, 'create', 'It doesn’t exist yet, so Terraform creates it.'],
          [<code>~</code>, 'update in place', 'Same object, same ID; the provider edits its settings.'],
          [
            <code>-/+</code>,
            'replace',
            <>
              The setting can’t change in place: destroy, then create. <b>New ID</b>, and anything stored inside is gone.
            </>,
          ],
          [<code>+/-</code>, 'replace', 'Same, but the new one is created before the old one is destroyed.'],
          [<code>-</code>, 'destroy', 'It is in the state but no longer in your code, so Terraform deletes it.'],
          [<code>{'<='}</code>, 'read', 'A data source: Terraform looks something up but doesn’t manage it.'],
        ]}
      />

      <p>
        The last line counts them: <code>Plan: 1 to add, 2 to change, 1 to destroy.</code> A replacement counts once in
        “add” and once in “destroy”. Now try it: flip the edits and watch the plan change.
      </p>

      <PlanPlayground />

      <p>
        Notice that the smallest edit made the biggest change. A new image ID is one line in your code, yet it means a
        brand-new server with a new ID and a new IP address. Each provider knows which settings the cloud can change in
        place; for the others, the plan says <code># forces replacement</code> next to the line that caused it.
      </p>

      <Warning title="Read every -/+ and - line before you apply">
        Updates are usually safe. Replacements and deletions are where outages and data loss come from: a replaced server
        loses whatever was on its disk, and a replaced database starts empty. Lesson 6 shows how to guard against that.
      </Warning>

      <h2>Apply: do exactly what was planned</h2>
      <p>
        <code>terraform apply</code> makes a fresh plan, shows it and waits for you to type <code>yes</code>. That works
        at a keyboard. In automation you split it in two: <code>plan -out=tfplan</code> saves the exact plan to a file,
        and <code>apply tfplan</code> carries out that file without asking again. If the state changed in between,
        Terraform refuses to apply a plan that is now out of date.
      </p>

      <WorkflowTerminal />

      <p>
        After an apply, a fresh plan says <b>No changes</b>: the code, the state and the real world agree again. That
        empty plan is the steady state you want to see most of the time.
      </p>

      <CodeBlock title="the two-step apply used in CI" lang="bash" code={TWO_STEP} />

      <InProduction title="Nobody applies an unread plan">
        Teams run <code>terraform plan</code> in CI on every pull request and post the plan as a comment. A reviewer
        reads the code <i>and</i> the plan, and only after approval does the pipeline apply. Nothing reaches production
        that a person didn’t read first. The last lesson builds this workflow end to end.
      </InProduction>

      <Deeper title="What does (known after apply) mean?">
        <p>
          Some values only exist once the cloud has created something: IDs, IP addresses, ARNs. The plan can’t know them,
          so it prints <code>(known after apply)</code>. In the terminal above, the subnet’s <code>vpc_id</code> is
          unknown because the VPC doesn’t exist yet. The reference behind that value is also how Terraform knows to build
          the VPC first: the subject of the next lesson.
        </p>
        <p>
          For tools, <code>terraform show -json tfplan</code> prints a saved plan as JSON. Policy checkers read it to block
          risky changes automatically, such as a public bucket or a deleted database.
        </p>
      </Deeper>

      <Quiz
        question={
          <>
            A plan shows <code>-/+ resource "aws_instance" "web"</code>, with <code># forces replacement</code> next to{' '}
            <code>ami</code>. What will apply do?
          </>
        }
        options={[
          'Swap the image on the running server, keeping its ID',
          'Destroy the server and create a new one, with a new ID',
          'Create a second server and keep the first one too',
          'Nothing, until you run plan a second time',
        ]}
        answer={1}
        explain="-/+ means replace: the cloud can’t change that setting on an existing server, so Terraform destroys it and creates a new one. Anything stored on the old server’s disk, and its ID and IP address, are gone."
      />

      <Takeaways
        items={[
          <>
            A plan compares your <b>code</b> with the <b>state</b> and with <b>reality</b>, and lists the differences. It
            changes nothing.
          </>,
          <>
            <code>+</code> create, <code>~</code> update in place, <code>-</code> destroy, and <code>-/+</code>{' '}
            <b>replace</b>: destroy and recreate, with a new ID. Read those lines twice.
          </>,
          <>
            <code>plan -out=tfplan</code> then <code>apply tfplan</code> applies <b>exactly what was reviewed</b>, and
            nothing else.
          </>,
        ]}
      />
    </>
  );
}
