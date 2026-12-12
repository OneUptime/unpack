import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Cloud, FileCode2, FolderOpen, Layers, Lock, Plug, Settings2, TriangleAlert, type LucideIcon } from 'lucide-react';
import {
  Chip,
  CodeBlock,
  CodeCard,
  Controls,
  Deeper,
  Figure,
  Group,
  InProduction,
  Lead,
  Quiz,
  SceneLabel,
  Segmented,
  Sequence,
  Stat,
  Table,
  Takeaways,
  Term,
  Warning,
  type SeqActor,
  type SeqMessage,
} from '../../../learn';
import { CommandStrip } from '../figures/shared';

/* ------------------------------------------------------------------ */
/* Figure 1: core and provider                                         */
/* ------------------------------------------------------------------ */

const PLUGIN_ACTORS: SeqActor[] = [
  { key: 'core', label: 'Terraform core', sub: 'the terraform binary', icon: Layers },
  { key: 'provider', label: 'AWS provider', sub: 'a plugin process', icon: Plug },
  { key: 'aws', label: 'AWS API', sub: 'the real cloud', icon: Cloud },
];

const PLUGIN_MESSAGES: SeqMessage[] = [
  { from: 'core', to: 'provider', label: 'schema?', sub: 'starts the plugin' },
  { from: 'provider', to: 'core', label: 'schema', sub: 'types, arguments', reply: true },
  { from: 'core', to: 'provider', label: 'plan change', sub: 'config + state' },
  { from: 'provider', to: 'core', label: '+ create', sub: 'planned values', reply: true, tone: 'ok' },
  { from: 'core', to: 'provider', label: 'apply change', sub: 'after you approve' },
  { from: 'provider', to: 'aws', label: 'CreateBucket', sub: 'signed HTTPS' },
  { from: 'aws', to: 'provider', label: '200 OK', reply: true },
  { from: 'provider', to: 'core', label: 'new state', sub: 'id, arn, …', reply: true },
];

/** The newest message shown at each step. */
const PLUGIN_AT = [0, 1, 3, 5, 7];

const pluginSteps = [
  <>
    <code>terraform plan</code> meets an <code>aws_s3_bucket</code> and can’t build one itself. It starts the{' '}
    <b>AWS provider</b>, a separate program, and asks what it can build.
  </>,
  <>
    The provider answers with its <b>schema</b>: every resource type, argument and attribute. That’s how a misspelt
    argument fails before anything reaches AWS.
  </>,
  <>
    Core sends the configuration and the state. The <b>provider</b> works out the change and the values to expect,
    including whether the change forces a replacement.
  </>,
  <>
    On apply, the provider makes the real <b>API calls</b>, signed with your AWS credentials. Core never talks to AWS
    itself.
  </>,
  <>
    The provider hands back the bucket’s real attributes, ID included, and <b>core</b> writes them to the state. Every
    resource, on every platform, works this way.
  </>,
];

function PluginSequence() {
  return (
    <Figure title="Who actually talks to AWS?" steps={pluginSteps}>
      {(step) => (
        <div className="mx-auto max-w-[640px]">
          <Sequence actors={PLUGIN_ACTORS} messages={PLUGIN_MESSAGES} step={PLUGIN_AT[step]} rowHeight={56} />
        </div>
      )}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 2: what init sets up                                         */
/* ------------------------------------------------------------------ */

const VERSIONS_TF = `terraform {
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 6.0"
    }
  }

  backend "s3" {
    bucket = "acme-terraform-state"
    key    = "prod/network/terraform.tfstate"
  }
}`;

interface InitStep {
  caption: React.ReactNode;
  /** Lines of versions.tf that this step reads. */
  lines: number[];
  /** The newest line of output. */
  out: React.ReactNode;
}

const INIT_STEPS: InitStep[] = [
  {
    caption: (
      <>
        First the <b>backend</b>: init connects to the bucket and saves its settings in{' '}
        <code>.terraform/terraform.tfstate</code>. Despite the name, that file isn’t your state, which stays in S3.
      </>
    ),
    lines: [9, 10, 11, 12],
    out: <span className="text-ok">Successfully configured the backend "s3"!</span>,
  },
  {
    caption: (
      <>
        Then the <b>providers</b>. <code>hashicorp/aws</code> is short for <code>registry.terraform.io/hashicorp/aws</code>,
        so init asks that registry which versions exist and which match <code>~&gt; 6.0</code>.
      </>
    ),
    lines: [3, 4, 5, 6],
    out: <span className="text-ink-2">- Finding hashicorp/aws versions matching "~&gt; 6.0"...</span>,
  },
  {
    caption: (
      <>
        It picks the <b>newest match</b> and downloads the build for this machine’s operating system and CPU: one
        executable, hundreds of megabytes for AWS.
      </>
    ),
    lines: [5],
    out: <span className="text-ink-2">- Installing hashicorp/aws v6.22.0...</span>,
  },
  {
    caption: (
      <>
        Before using it, init checks the package against <b>checksums signed by HashiCorp</b>. A corrupted or tampered
        download stops here, not halfway through an apply.
      </>
    ),
    lines: [],
    out: <span className="text-ok">- Installed hashicorp/aws v6.22.0 (signed by HashiCorp)</span>,
  },
  {
    caption: (
      <>
        Last, it writes <b>.terraform.lock.hcl</b>: the exact version and the package checksums. Commit that file. Keep{' '}
        <code>.terraform/</code> out of Git; init can rebuild it anywhere.
      </>
    ),
    lines: [],
    out: <span className="text-ink-2">Terraform has created a lock file .terraform.lock.hcl to record the provider selections it made above.</span>,
  },
];

type RowState = 'ghost' | 'normal' | 'active';

function FileRow({
  icon: Icon,
  name,
  note,
  state,
  tag,
}: {
  icon: LucideIcon;
  name: string;
  note: string;
  state: RowState;
  tag?: React.ReactNode;
}) {
  return (
    <div
      className={[
        'flex min-w-0 items-start justify-between gap-2 rounded-lg border px-2.5 py-1.5 transition-colors duration-300',
        state === 'ghost'
          ? 'border-dashed border-line-2'
          : state === 'active'
            ? 'border-accent-line bg-accent-soft'
            : 'border-line-2 bg-surface',
      ].join(' ')}
    >
      <span className="flex min-w-0 items-start gap-2">
        <Icon
          className={`mt-[2px] size-3.5 shrink-0 ${state === 'active' ? 'text-accent-ink' : state === 'ghost' ? 'text-ink-4' : 'text-ink-3'}`}
          aria-hidden
        />
        <span className="min-w-0">
          <span className={`block break-all font-mono text-[11.5px] leading-snug ${state === 'ghost' ? 'text-ink-4' : 'text-ink'}`}>
            {name}
          </span>
          <span className={`block text-[11px] leading-snug ${state === 'ghost' ? 'text-ink-4' : 'text-ink-3'}`}>
            {state === 'ghost' ? 'not there yet' : note}
          </span>
        </span>
      </span>
      {tag}
    </div>
  );
}

function ProjectFolder({ step }: { step: number }) {
  const done = step === 4;
  const commit = done ? <Chip tone="ok">commit</Chip> : undefined;
  return (
    <Group label="network/" icon={FolderOpen} dashed={false} className="!p-3 !pt-6 sm:!p-4 sm:!pt-7">
      <div className="grid gap-1.5">
        <FileRow icon={FileCode2} name="main.tf, versions.tf" note="your code" state="normal" tag={commit} />
        <div className="rounded-xl border border-dashed border-line-3 p-2">
          <div className="mb-1.5 flex items-center justify-between gap-2 px-0.5">
            <span className="inline-flex items-center gap-1.5 font-mono text-[11.5px] text-ink-2">
              <FolderOpen className="size-3.5 text-ink-3" aria-hidden />
              .terraform/
            </span>
            {done && <Chip tone="muted">in .gitignore</Chip>}
          </div>
          <div className="grid gap-1.5">
            <FileRow
              icon={Settings2}
              name="terraform.tfstate"
              note="backend settings, not your state"
              state={step === 0 ? 'active' : 'normal'}
            />
            <FileRow
              icon={Plug}
              name="providers/…/aws/6.22.0/"
              note="the AWS plugin for this OS and CPU"
              state={step < 2 ? 'ghost' : step < 4 ? 'active' : 'normal'}
            />
          </div>
        </div>
        <FileRow
          icon={Lock}
          name=".terraform.lock.hcl"
          note="exact versions and checksums"
          state={step < 4 ? 'ghost' : 'active'}
          tag={commit}
        />
      </div>
    </Group>
  );
}

function InitFigure() {
  return (
    <Figure title="terraform init, one job at a time" steps={INIT_STEPS.map((s) => s.caption)}>
      {(step) => {
        const s = INIT_STEPS[step];
        return (
          <div className="mx-auto grid max-w-[840px] gap-4">
            <CommandStrip cmd="terraform init">
              <motion.div
                key={step}
                initial={{ opacity: 0, y: 3 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25 }}
                className="[overflow-wrap:anywhere]"
              >
                {s.out}
              </motion.div>
            </CommandStrip>
            <div className="grid items-start gap-5 lg:grid-cols-[1.2fr_1fr]">
              <CodeCard title="versions.tf" lang="hcl" code={VERSIONS_TF} highlight={s.lines} />
              <ProjectFolder step={step} />
            </div>
          </div>
        );
      }}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 3: which version will init install?                          */
/* ------------------------------------------------------------------ */

/** A sample of the versions in the registry, oldest first. */
const REGISTRY = ['5.100.0', '6.0.0', '6.18.0', '6.20.0', '6.21.0', '6.22.0'];

function cmp(a: string, b: string) {
  const x = a.split('.').map(Number);
  const y = b.split('.').map(Number);
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] - y[i];
  return 0;
}

type ConstraintKey = 'major' | 'minor' | 'exact' | 'open';

const CONSTRAINTS: Record<ConstraintKey, { text: string; allows: (v: string) => boolean }> = {
  major: { text: '~> 6.0', allows: (v) => cmp(v, '6.0.0') >= 0 && cmp(v, '7.0.0') < 0 },
  minor: { text: '~> 6.20', allows: (v) => cmp(v, '6.20.0') >= 0 && cmp(v, '7.0.0') < 0 },
  exact: { text: '6.18.0', allows: (v) => v === '6.18.0' },
  open: { text: '>= 5.0', allows: (v) => cmp(v, '5.0.0') >= 0 },
};

type LockKey = 'none' | 'locked';
type CmdKey = 'init' | 'upgrade';

const LOCKED = '6.18.0';

type Outcome =
  | { kind: 'fresh'; version: string }
  | { kind: 'reuse'; version: string; newest: string }
  | { kind: 'conflict' }
  | { kind: 'upgraded'; version: string }
  | { kind: 'same'; version: string };

function decide(c: ConstraintKey, lock: LockKey, cmd: CmdKey): Outcome {
  const { allows } = CONSTRAINTS[c];
  const allowed = REGISTRY.filter(allows);
  const newest = allowed[allowed.length - 1];
  if (lock === 'none') return { kind: 'fresh', version: newest };
  if (cmd === 'upgrade') return newest === LOCKED ? { kind: 'same', version: newest } : { kind: 'upgraded', version: newest };
  return allows(LOCKED) ? { kind: 'reuse', version: LOCKED, newest } : { kind: 'conflict' };
}

type OutLine = { text: string; tone?: 'ok' | 'bad' | 'dim' };

function outputFor(o: Outcome, c: ConstraintKey): OutLine[] {
  const find: OutLine = { text: `- Finding hashicorp/aws versions matching "${CONSTRAINTS[c].text}"...` };
  const reuse: OutLine = { text: '- Reusing previous version of hashicorp/aws from the dependency lock file' };
  const install = (v: string): OutLine[] => [
    { text: `- Installing hashicorp/aws v${v}...` },
    { text: `- Installed hashicorp/aws v${v} (signed by HashiCorp)`, tone: 'ok' },
  ];
  const head: OutLine = { text: 'Initializing provider plugins...', tone: 'dim' };
  switch (o.kind) {
    case 'fresh':
      return [
        head,
        find,
        ...install(o.version),
        { text: 'Terraform has created a lock file .terraform.lock.hcl to record the provider selections it made above.' },
      ];
    case 'reuse':
      return [head, reuse, ...install(o.version)];
    case 'conflict':
      return [
        head,
        reuse,
        { text: 'Error: Failed to query available provider packages', tone: 'bad' },
        {
          text: `Could not retrieve the list of available versions for provider hashicorp/aws: locked provider registry.terraform.io/hashicorp/aws ${LOCKED} does not match configured version constraint ${CONSTRAINTS[c].text}; must use terraform init -upgrade to allow selection of new versions`,
        },
      ];
    case 'upgraded':
      return [
        head,
        find,
        ...install(o.version),
        {
          text: 'Terraform has made some changes to the provider dependency selections recorded in the .terraform.lock.hcl file. Review those changes and commit them to your version control system if they represent changes you intended to make.',
        },
      ];
    case 'same':
      return [head, find, ...install(o.version)];
  }
}

function outcomeText(o: Outcome): React.ReactNode {
  switch (o.kind) {
    case 'fresh':
      return (
        <>
          No lock file yet, so init takes the <b>newest version the constraint allows</b> and writes it down.
        </>
      );
    case 'reuse':
      return o.newest === o.version ? (
        <>
          The constraint allows only {o.version}, and that is what the lock file says.
        </>
      ) : (
        <>
          The lock file wins: init <b>reuses {o.version}</b> although {o.newest} is allowed, so every machine plans with
          the same provider.
        </>
      );
    case 'conflict':
      return (
        <>
          The locked version is <b>outside the constraint</b>. Rather than pick another behind your back, init stops;{' '}
          <code>-upgrade</code> lets it choose again.
        </>
      );
    case 'upgraded':
      return (
        <>
          <code>-upgrade</code> ignores the lock, takes the <b>newest allowed</b> version and rewrites the lock file.
          Review that diff, and the plan, before you commit it.
        </>
      );
    case 'same':
      return (
        <>
          <code>-upgrade</code> looked again, but nothing newer is allowed. The lock file stays as it was.
        </>
      );
  }
}

function VersionChips({ c, lock, o }: { c: ConstraintKey; lock: LockKey; o: Outcome }) {
  const installed = o.kind === 'conflict' ? null : o.version;
  return (
    <div className="flex flex-wrap gap-1.5">
      {REGISTRY.map((v) => {
        const allowed = CONSTRAINTS[c].allows(v);
        const locked = lock === 'locked' && v === LOCKED;
        const tone = v === installed ? 'accent' : locked && o.kind === 'conflict' ? 'bad' : allowed ? 'accent' : 'muted';
        return (
          <Chip key={v} tone={tone} solid={v === installed} icon={locked ? Lock : undefined}>
            {v}
          </Chip>
        );
      })}
    </div>
  );
}

function LockCard({ o }: { o: Outcome }) {
  const version = o.kind === 'conflict' ? LOCKED : o.version;
  const status = o.kind === 'fresh' ? 'created' : o.kind === 'upgraded' ? 'updated' : 'unchanged';
  const changed = status !== 'unchanged';
  return (
    <div className="min-w-0 rounded-xl border border-line-2 bg-surface px-3 py-2.5 shadow-xs">
      <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 font-mono text-[11.5px] text-ink-3">
          <Lock className="size-3.5" aria-hidden /> .terraform.lock.hcl
        </span>
        <Chip tone={changed ? 'accent' : 'muted'}>{status}</Chip>
      </div>
      <div className={`font-mono text-[12px] ${changed ? 'text-ink' : 'text-ink-2'}`}>
        <span className="text-ink-3">version = </span>
        <motion.span
          key={version + status}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.25 }}
          className={changed ? 'font-semibold text-accent-ink' : ''}
        >
          "{version}"
        </motion.span>
      </div>
    </div>
  );
}

function VersionPicker() {
  const [c, setC] = useState<ConstraintKey>('major');
  const [lock, setLock] = useState<LockKey>('none');
  const [cmd, setCmd] = useState<CmdKey>('init');
  const o = decide(c, lock, cmd);
  const lines = outputFor(o, c);
  const run = `${c}-${lock}-${cmd}`;
  return (
    <Figure
      title="Which version will init install?"
      kind="play"
      onReset={() => {
        setC('major');
        setLock('none');
        setCmd('init');
      }}
      controls={
        <Controls>
          <Segmented
            label="Constraint in versions.tf"
            size="sm"
            value={c}
            onChange={setC}
            options={[
              { value: 'major', label: '~> 6.0' },
              { value: 'minor', label: '~> 6.20' },
              { value: 'exact', label: '6.18.0' },
              { value: 'open', label: '>= 5.0' },
            ]}
          />
          <Segmented
            label="Lock file in Git"
            size="sm"
            value={lock}
            onChange={setLock}
            options={[
              { value: 'none', label: 'none' },
              { value: 'locked', label: `says ${LOCKED}` },
            ]}
          />
          <Segmented
            label="Command"
            size="sm"
            value={cmd}
            onChange={setCmd}
            options={[
              { value: 'init', label: 'init' },
              { value: 'upgrade', label: 'init -upgrade' },
            ]}
          />
        </Controls>
      }
    >
      <div className="mx-auto grid max-w-[840px] items-start gap-5 lg:grid-cols-[1fr_1.15fr]">
        <div className="grid min-w-0 gap-4">
          <div>
            <div className="eyebrow mb-2">In the registry (a sample)</div>
            <VersionChips c={c} lock={lock} o={o} />
            <div className="mt-2 text-[11.5px] leading-snug text-ink-3">
              Tinted: allowed by <code className="font-mono">{CONSTRAINTS[c].text}</code>. Solid: installed.
            </div>
          </div>
          {o.kind === 'conflict' ? (
            <Stat value="error" label="nothing installed" tone="bad" size="sm" />
          ) : (
            <Stat value={o.version} label="what every plan will use" tone="accent" size="sm" />
          )}
          <LockCard o={o} />
          {c === 'open' && (
            <div className="flex items-start gap-2 rounded-xl border border-warn-line bg-warn-soft px-3 py-2 text-[12.5px] leading-snug text-ink-2">
              <TriangleAlert className="mt-[1px] size-4 shrink-0 text-warn" aria-hidden />
              <span>No upper bound: once 7.0 is published, the next upgrade takes it, breaking changes and all.</span>
            </div>
          )}
        </div>
        <div className="min-w-0 rounded-xl border border-line-2 bg-surface px-3.5 py-2.5 font-mono text-[11.5px] leading-[1.6] shadow-xs">
          <div className="text-ink-2">
            <span className="select-none text-accent">$ </span>terraform init{cmd === 'upgrade' ? ' -upgrade' : ''}
          </div>
          {lines.map((l, i) => (
            <motion.div
              key={`${run}-${i}`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.05 + i * 0.08, duration: 0.2 }}
              className={[
                '[overflow-wrap:anywhere]',
                l.tone === 'ok' ? 'text-ok' : l.tone === 'bad' ? 'font-semibold text-bad' : l.tone === 'dim' ? 'text-ink-3' : 'text-ink-2',
              ].join(' ')}
            >
              {l.text}
            </motion.div>
          ))}
        </div>
      </div>
      <SceneLabel className="min-h-[3em]">{outcomeText(o)}</SceneLabel>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Code                                                                */
/* ------------------------------------------------------------------ */

const LOCK_FILE = `# This file is maintained automatically by "terraform init".
# Manual edits may be lost in future updates.

provider "registry.terraform.io/hashicorp/aws" {
  version     = "6.22.0"
  constraints = "~> 6.0"
  hashes = [
    "h1:mDu4Ckq0B0fMkEw9tQ…",
    "zh:0a9f1c3e5b7d2948c1…",
    "zh:1b2c8e4f6a0d3c97e5…",
  ]
}`;

const UPGRADE_DIFF = `  provider "registry.terraform.io/hashicorp/aws" {
-   version     = "6.18.0"
+   version     = "6.22.0"
    constraints = "~> 6.0"
    hashes = [
-     "h1:9vB3oT1mQeLp4Hs2…",
+     "h1:Kd8xU2fPz0Ws7TyQ…",`;

/* ------------------------------------------------------------------ */
/* The lesson                                                          */
/* ------------------------------------------------------------------ */

export default function ProvidersAndInit() {
  return (
    <>
      <Lead>
        <code>terraform init</code> is the first command in every Terraform project, and its output is the one nobody
        reads. In a few lines it connects to your backend, installs the plugins that actually talk to your cloud, and
        writes down exactly which versions it picked. Those versions shape every plan that follows.
      </Lead>

      <h2>Terraform core knows no cloud</h2>
      <p>
        The <code>terraform</code> program you install is called Terraform core. It reads your <code>.tf</code> files,
        builds the dependency graph from lesson 3, compares your code with the state and prints the plan. It has never
        heard of an S3 bucket.
      </p>
      <p>
        Everything specific to one platform lives in a provider: a separate program, one per platform, that core starts
        as a{' '}
        <Term def="A separate program that a host program starts and talks to while it runs, adding abilities the host doesn’t have built in.">
          plugin
        </Term>{' '}
        every time it runs. Step through one resource:
      </p>

      <PluginSequence />

      <p>
        Core and provider talk over a local connection, using a protocol built on gRPC, so each provider is written,
        released and versioned on its own schedule. That’s how the Terraform Registry can list thousands of them. It also
        means the provider’s version matters as much as Terraform’s: a new release can add arguments, change a default or
        fix a bug your code relied on, and your plan changes with it.
      </p>

      <h2>What init sets up</h2>
      <p>
        None of those plugins ship with Terraform. In every fresh clone and on every CI runner,{' '}
        <code>terraform init</code> fetches them before anything else can run. It works out what your code needs, mostly
        from the <code>terraform</code> block, and creates nothing in your cloud:
      </p>

      <InitFigure />

      <p>
        If your code calls modules from Git or a registry, init downloads them into <code>.terraform/modules</code> too;
        the next lesson builds one. To list every provider your code needs, and which module asks for it, run{' '}
        <code>terraform providers</code>.
      </p>
      <p>
        Run init again whenever the <code>terraform</code> block or a module source changes: a new provider, a new
        constraint, a different backend. It is safe to rerun at any time. Skip it, and plan stops and asks you to run{' '}
        <code>terraform init</code> first.
      </p>
      <p>
        One case needs a flag. Change an existing backend and init refuses to guess what should happen to the state: use{' '}
        <code>-migrate-state</code> to copy it to the new backend, or <code>-reconfigure</code> to switch without copying.
      </p>

      <Warning title="Commit the lock file, not the folder">
        Without <code>.terraform.lock.hcl</code> in Git, every laptop and CI runner picks whatever is newest on the day it
        runs init, and the same code can produce different plans. The <code>.terraform/</code> folder is the opposite:
        large, built for one machine’s OS and CPU, and rebuilt by init whenever it’s missing. Add it to{' '}
        <code>.gitignore</code>.
      </Warning>

      <h2>Which version will init pick?</h2>
      <p>
        The <code>version</code> in <code>required_providers</code> isn’t a version. It is a{' '}
        <Term def="A rule about which versions are acceptable, such as “6.0 or newer, but below 7.0”. Terraform picks a version that satisfies it.">
          version constraint
        </Term>
        , and <code>~&gt;</code> is the operator you’ll see most. It lets only the last number you wrote grow:
      </p>

      <Table
        head={['Constraint', 'Allows']}
        rows={[
          [<code>6.18.0</code>, 'Exactly 6.18.0'],
          [<code>&gt;= 6.18</code>, '6.18.0 and anything newer, 7.0 and 8.0 included'],
          [<code>&gt;= 6.18, &lt; 7.0</code>, 'From 6.18.0 up to, but not including, 7.0'],
          [<code>~&gt; 6.18</code>, 'The same thing, written shorter'],
          [<code>~&gt; 6.18.0</code>, 'Only 6.18.x: bug-fix releases'],
        ]}
      />

      <p>
        Most teams write <code>~&gt; 6.0</code>: new features and fixes, but no new major version, which is where
        providers make breaking changes. A constraint alone still lets two machines disagree. Run init on Monday and
        again on Friday, and <code>~&gt; 6.0</code> may give you two different versions.
      </p>
      <p>
        That’s what the{' '}
        <Term def="The file .terraform.lock.hcl. It records, for each provider, the exact version terraform init selected and the checksums of its packages.">
          dependency lock file
        </Term>{' '}
        is for. The first init records the version it picked and the{' '}
        <Term def="A short fingerprint computed from a file’s bytes. Change one byte of the file and the checksum no longer matches.">
          checksums
        </Term>{' '}
        of its packages. Every later init, on any machine, installs exactly that version, for as long as the constraint
        allows it.
      </p>

      <CodeBlock title=".terraform.lock.hcl (hashes shortened)" lang="hcl" code={LOCK_FILE} highlight={[5]} />

      <p>
        It does the job <code>package-lock.json</code> does for npm, but for providers only. Modules are pinned by their{' '}
        <code>version</code> argument or a Git <code>?ref=</code>, and Terraform itself by <code>required_version</code>.
        Try the three settings that decide the outcome:
      </p>

      <VersionPicker />

      <h2>Upgrading on purpose</h2>
      <p>
        So a provider only changes version when someone asks. Run <code>terraform init -upgrade</code> to move to the
        newest versions your constraints allow, and treat the result like any dependency upgrade: its own commit, with the
        lock file diff in review.
      </p>

      <CodeBlock title="git diff .terraform.lock.hcl" lang="diff" code={UPGRADE_DIFF} />

      <p>
        Then run a plan. If it shows changes even though no <code>.tf</code> file changed, the new provider behaves
        differently: a new default, a fixed bug, a renamed attribute. Read the provider’s changelog before you apply. If
        the new version misbehaves, revert that commit and run init again: the lock file brings the old version back.
        Moving to a new major version means editing the constraint itself, and usually some code; big providers publish an
        upgrade guide for each one.
      </p>

      <InProduction title="Small upgrades, often">
        Many teams let a bot such as Renovate or Dependabot open a pull request for each new provider release, and CI
        posts the plan on it. Small, regular upgrades are easy to review; a year’s worth at once is not. Pin Terraform
        itself with <code>required_version</code>, and give CI runners a plugin cache (<code>TF_PLUGIN_CACHE_DIR</code>)
        or a provider mirror, so every run doesn’t download the same hundreds of megabytes.
      </InProduction>

      <Deeper title="What’s inside .terraform/providers?">
        <p>
          One folder per provider, version and platform, such as{' '}
          <code>registry.terraform.io/hashicorp/aws/6.22.0/darwin_arm64/</code>. Inside is a single executable,{' '}
          <code>terraform-provider-aws_v6.22.0_x5</code>; the <code>x5</code> is the version of the plugin protocol it
          speaks. Run <code>TF_LOG=debug terraform plan</code> and you can watch core start it.
        </p>
        <p>
          The lock file holds two kinds of checksum. <code>zh:</code> lines are hashes of the zip packages the registry
          publishes, one per platform. <code>h1:</code> lines hash a package’s unpacked contents, for platforms where it
          has been installed. If init on a teammate’s machine complains that a package{' '}
          <code>doesn't match any of the checksums previously recorded in the dependency lock file</code>, run{' '}
          <code>terraform providers lock</code> with a <code>-platform</code> flag for each OS and CPU your team uses
          (<code>linux_amd64</code>, <code>darwin_arm64</code>) and commit the result.
        </p>
      </Deeper>

      <Quiz
        question="The lock file records hashicorp/aws 6.18.0. The constraint is ~> 6.0, and 6.22.0 is now in the registry. A teammate clones the repository and runs terraform init. What gets installed?"
        options={[
          '6.22.0, the newest version the constraint allows',
          '6.18.0, the version recorded in the lock file',
          'Whichever version is already in their .terraform folder',
          'Nothing: init fails until someone runs terraform init -upgrade',
        ]}
        answer={1}
        explain="When the lock file has a selection that the constraint still allows, init installs exactly that version, so everyone plans with the same provider. Only terraform init -upgrade moves it, and that shows up as a lock file diff to review."
      />

      <Takeaways
        items={[
          <>
            Terraform core plans; <b>providers</b> are separate plugins that know each platform’s API and make the calls,
            so their version shapes every plan.
          </>,
          <>
            <code>terraform init</code> connects the <b>backend</b>, installs providers and modules into{' '}
            <code>.terraform/</code>, and records versions and checksums in <code>.terraform.lock.hcl</code>. Commit the
            lock file; ignore the folder.
          </>,
          <>
            A constraint says what’s <b>allowed</b>; the lock file says what’s <b>used</b>. Upgrade on purpose with{' '}
            <code>terraform init -upgrade</code>, then review the lock file diff and the plan.
          </>,
        ]}
      />
    </>
  );
}
