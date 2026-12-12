import React, { useState } from 'react';
import { Cloud, FileCode, MousePointerClick, Play, SquareTerminal, Trash } from 'lucide-react';
import {
  Analogy,
  Arrow,
  Brick,
  Button,
  Cells,
  Chip,
  CodeBlock,
  CodeCard,
  Controls,
  Deeper,
  Figure,
  Group,
  KV,
  Lead,
  Node,
  Note,
  Quiz,
  Segmented,
  Stat,
  Takeaways,
  Term,
  Warning,
  type Tone,
} from '../../../learn';
import { PlanSummary } from '../figures/shared';

/* ------------------------------------------------------------------ */
/* Figure 1: three environments drift apart when built by hand         */
/* ------------------------------------------------------------------ */

type Env = 'dev' | 'staging' | 'prod';
interface Cell {
  v: string;
  tone?: Tone;
  changed?: boolean;
}

const ATTRS = ['Server', 'Disk', 'SSH', 'Backups'];
const DESIGN: Cell[] = [{ v: 't3.medium' }, { v: '50 GB' }, { v: 'closed' }, { v: 'daily' }];
const WEEKS = ['Week 1', 'Week 2', 'Week 5', 'Week 9', 'As code'];

function envAt(env: Env, step: number): Cell[] | null {
  if (step === 4) return DESIGN.map((d) => ({ ...d, tone: 'ok' as Tone }));
  if (env === 'prod') {
    return [DESIGN[0], DESIGN[1], step >= 2 ? { v: 'open to all', tone: 'bad', changed: step === 2 } : DESIGN[2], DESIGN[3]];
  }
  if (env === 'staging') {
    if (step < 1) return null;
    return [DESIGN[0], DESIGN[1], DESIGN[2], { v: 'off', tone: 'bad', changed: step === 1 }];
  }
  if (step < 3) return null;
  return [
    { v: 't3.xlarge', tone: 'warn', changed: true },
    DESIGN[1],
    DESIGN[2],
    { v: 'off', tone: 'bad', changed: true },
  ];
}

const driftSteps = [
  <>
    Week 1: someone builds <b>prod</b> by clicking through the console. It works, and the only record of how is in their
    head.
  </>,
  <>
    Week 2: <b>staging</b> is rebuilt from screenshots. Close, but nobody remembered to switch on backups.
  </>,
  <>
    Week 5: a 2 a.m. fix in <b>prod</b> opens SSH to the whole internet “just for debugging”. Nobody closes it, and
    nobody else knows.
  </>,
  <>
    Week 9: <b>dev</b> is cloned from staging, with a bigger server for a test. Three environments, three different
    answers.
  </>,
  <>
    As code, all three are built from <b>one reviewed file</b>. Any change, even at 2 a.m., is a commit everyone can see
    and undo.
  </>,
];

function EnvColumn({ env, step }: { env: Env; step: number }) {
  const cells = envAt(env, step);
  return (
    <Group label={env} icon={Cloud} dim={!cells} className="w-full">
      <div className="grid gap-1.5">
        {ATTRS.map((a, i) => {
          const c = cells?.[i];
          return (
            <Brick
              key={a}
              label={a}
              meta={c ? c.v : '–'}
              size="sm"
              tone={c?.tone ?? 'neutral'}
              state={!c ? 'ghost' : c.changed ? 'active' : 'normal'}
            />
          );
        })}
      </div>
    </Group>
  );
}

function DriftFigure() {
  return (
    <Figure title="Three environments, built by hand" steps={driftSteps}>
      {(step) => {
        const asCode = step === 4;
        return (
          <div className="mx-auto flex max-w-[900px] flex-col items-center">
            <Chip tone={asCode ? 'accent' : 'neutral'} className="mb-3">
              {WEEKS[step]}
            </Chip>
            {asCode ? (
              <Node icon={FileCode} label="main.tf" sub="one file, reviewed in Git" active />
            ) : (
              <Node icon={MousePointerClick} label="Built by hand" sub="console clicks, no record" />
            )}
            <Arrow dir="down" label={asCode ? 'terraform apply' : 'clicks'} dashed={!asCode} flow={asCode} active={asCode} />
            <div className="mt-2 grid w-full gap-6 md:grid-cols-3 md:gap-4">
              {(['dev', 'staging', 'prod'] as Env[]).map((env) => (
                <EnvColumn key={env} env={env} step={step} />
              ))}
            </div>
          </div>
        );
      }}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 2: run it twice — a script vs Terraform                      */
/* ------------------------------------------------------------------ */

interface Side {
  servers: number[];
  fresh: number[];
  next: number;
  msg: React.ReactNode;
}

interface RunState {
  wanted: number;
  script: Side;
  tf: Side;
}

const START: RunState = {
  wanted: 3,
  script: { servers: [], fresh: [], next: 1, msg: 'Nothing has run yet.' },
  tf: { servers: [], fresh: [], next: 1, msg: 'Nothing has run yet.' },
};

const scriptCode = (n: number) => `for i in $(seq ${n}); do
  aws ec2 run-instances \\
    --image-id ami-0a1b2c3d \\
    --instance-type t3.micro
done`;

const tfCode = (n: number) => `resource "aws_instance" "web" {
  count         = ${n}
  ami           = "ami-0a1b2c3d"
  instance_type = "t3.micro"
}`;

function runScript(s: Side, wanted: number): Side {
  const made = Array.from({ length: wanted }, (_, i) => s.next + i);
  const servers = [...s.servers, ...made];
  return {
    servers,
    fresh: made,
    next: s.next + wanted,
    msg: (
      <>
        Launched {wanted} servers. You now have <b>{servers.length}</b>
        {servers.length > wanted ? ': the script never checks what already exists.' : '.'}
      </>
    ),
  };
}

function runTerraform(s: Side, wanted: number): Side {
  const diff = wanted - s.servers.length;
  if (diff > 0) {
    const made = Array.from({ length: diff }, (_, i) => s.next + i);
    return {
      servers: [...s.servers, ...made],
      fresh: made,
      next: s.next + diff,
      msg: <PlanSummary add={diff} change={0} destroy={0} />,
    };
  }
  if (diff < 0) {
    return {
      ...s,
      servers: s.servers.slice(0, wanted),
      fresh: [],
      msg: <PlanSummary add={0} change={0} destroy={-diff} />,
    };
  }
  return { ...s, fresh: [], msg: <PlanSummary add={0} change={0} destroy={0} /> };
}

function deleteByHand(s: Side): Side {
  if (s.servers.length === 0) return s;
  const victim = s.servers[Math.min(1, s.servers.length - 1)];
  return {
    ...s,
    servers: s.servers.filter((id) => id !== victim),
    fresh: [],
    msg: (
      <>
        Server <b>#{victim}</b> was terminated by hand in the console.
      </>
    ),
  };
}

function SidePanel({
  title,
  icon,
  code,
  lang,
  side,
  wanted,
  markExtras,
}: {
  title: string;
  icon: typeof Cloud;
  code: string;
  lang: string;
  side: Side;
  wanted: number;
  markExtras: boolean;
}) {
  const count = side.servers.length;
  const shown = side.servers.slice(0, 32);
  return (
    <Group label={title} icon={icon} dashed={false} className="w-full">
      <CodeCard code={code} lang={lang} />
      <div className="mt-4 flex items-end justify-between gap-3">
        <Stat value={count} label="servers running" tone={count === wanted ? 'ok' : count === 0 ? 'neutral' : 'warn'} />
        <span className="pb-0.5 text-right font-mono text-[11.5px] text-ink-3">wanted: {wanted}</span>
      </div>
      <div className="mt-3 min-h-[64px]">
        {count === 0 ? (
          <div className="grid h-[64px] place-items-center rounded-xl border border-dashed border-line-2 font-mono text-[11.5px] text-ink-4">
            no servers
          </div>
        ) : (
          <Cells
            cols={8}
            size={28}
            items={shown.map((id, i) => ({
              key: String(id),
              label: id,
              active: side.fresh.includes(id),
              tone: markExtras && i >= wanted ? 'warn' : 'neutral',
            }))}
          />
        )}
        {count > shown.length && <div className="mt-1.5 font-mono text-[11px] text-ink-3">+{count - shown.length} more</div>}
      </div>
      <div className="rich mt-3 min-h-[3.2em] border-t border-line pt-3 text-[13px] leading-snug text-ink-2">{side.msg}</div>
    </Group>
  );
}

function RunTwiceLab() {
  const [s, setS] = useState<RunState>(START);
  const run = () => setS((p) => ({ ...p, script: runScript(p.script, p.wanted), tf: runTerraform(p.tf, p.wanted) }));
  const del = () => setS((p) => ({ ...p, script: deleteByHand(p.script), tf: deleteByHand(p.tf) }));
  const want = (n: number) =>
    setS((p) => ({
      ...p,
      wanted: n,
      script: { ...p.script, fresh: [], msg: 'The code changed. Press Run to run it.' },
      tf: { ...p.tf, fresh: [], msg: 'The code changed. Press Run to run it.' },
    }));
  return (
    <Figure
      title="Run it twice: a script vs Terraform"
      kind="play"
      onReset={() => setS(START)}
      controls={
        <Controls>
          <Segmented
            label="Servers wanted"
            value={s.wanted}
            onChange={want}
            options={[
              { value: 2, label: '2' },
              { value: 3, label: '3' },
              { value: 5, label: '5' },
            ]}
          />
          <div className="flex flex-wrap gap-2">
            <Button icon={Play} onClick={run}>
              Run it
            </Button>
            <Button icon={Trash} variant="secondary" onClick={del} disabled={s.tf.servers.length === 0 && s.script.servers.length === 0}>
              Delete one in the console
            </Button>
          </div>
        </Controls>
      }
    >
      <div className="mx-auto grid max-w-[860px] items-start gap-6 md:grid-cols-2">
        <SidePanel
          title="Script · step by step"
          icon={SquareTerminal}
          code={scriptCode(s.wanted)}
          lang="bash"
          side={s.script}
          wanted={s.wanted}
          markExtras
        />
        <SidePanel
          title="Terraform · end result"
          icon={FileCode}
          code={tfCode(s.wanted)}
          lang="hcl"
          side={s.tf}
          wanted={s.wanted}
          markExtras={false}
        />
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 3: anatomy of a resource block                               */
/* ------------------------------------------------------------------ */

type Part = 'kw' | 'type' | 'name' | 'args' | 'ref';
interface Seg {
  t: string;
  cls?: string;
  part?: Part;
  label?: string;
}

const PART_AT: Part[] = ['kw', 'type', 'name', 'args', 'ref'];

const BLOCK: { segs: Seg[]; part?: Part }[] = [
  {
    segs: [
      { t: 'resource', cls: 'tok-k', part: 'kw', label: 'block type' },
      { t: ' ' },
      { t: '"aws_instance"', cls: 'tok-s', part: 'type', label: 'resource type' },
      { t: ' ' },
      { t: '"web"', cls: 'tok-s', part: 'name', label: 'local name' },
      { t: ' {' },
    ],
  },
  {
    part: 'args',
    segs: [{ t: '  ' }, { t: 'ami', cls: 'tok-p' }, { t: '           = ' }, { t: '"ami-0a1b2c3d"', cls: 'tok-s' }],
  },
  {
    part: 'args',
    segs: [{ t: '  ' }, { t: 'instance_type', cls: 'tok-p' }, { t: ' = ' }, { t: '"t3.micro"', cls: 'tok-s' }],
  },
  {
    part: 'args',
    segs: [{ t: '  ' }, { t: 'subnet_id', cls: 'tok-p' }, { t: '     = ' }, { t: 'aws_subnet.app.id', part: 'ref' }],
  },
  { segs: [{ t: '}' }] },
];

const DERIVED: [string, string][] = [
  ['kind', 'managed resource'],
  ['provider', 'hashicorp/aws'],
  ['address', 'aws_instance.web'],
  ['arguments', '3 settings to enforce'],
  ['build after', 'aws_subnet.app'],
];

const anatomySteps = [
  <>
    <code>resource</code> declares something Terraform should <b>create and manage</b>. While the block exists, the thing
    should exist.
  </>,
  <>
    <code>"aws_instance"</code> is the <b>resource type</b>. Its prefix, <code>aws</code>, tells Terraform which provider
    plugin knows how to build it.
  </>,
  <>
    <code>"web"</code> is the <b>local name</b>, yours alone. Type plus name form the address{' '}
    <code>aws_instance.web</code>, unique in your code.
  </>,
  <>
    Inside are the <b>arguments</b>: the settings you want. The provider’s documentation lists which ones each resource
    type accepts.
  </>,
  <>
    <code>aws_subnet.app.id</code> is a <b>reference</b> to another resource’s attribute. Terraform will create that
    subnet first.
  </>,
];

function AnatomyFigure() {
  return (
    <Figure title="Reading a resource block" steps={anatomySteps}>
      {(step) => {
        const active = PART_AT[step];
        return (
          <div className="mx-auto grid max-w-[860px] items-center gap-6 md:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
            <div className="overflow-x-auto rounded-2xl border border-line-2 bg-surface py-4 font-mono text-[13.5px] leading-[1.8] shadow-sm">
              {BLOCK.map((line, i) => {
                const lit = line.part !== undefined && line.part === active;
                return (
                  <div
                    key={i}
                    className={[
                      'relative whitespace-pre px-5 transition-colors duration-300',
                      i === 0 ? 'pb-7' : '',
                      lit ? 'bg-accent-soft' : '',
                    ].join(' ')}
                  >
                    {lit && <span className="absolute inset-y-0 left-0 w-[3px] bg-accent" />}
                    {line.segs.map((s, j) => {
                      const on = s.part !== undefined && s.part === active && s.part !== 'args';
                      return (
                        <span key={j} className="relative inline-block">
                          <span
                            className={[
                              'rounded-[5px] transition-[background-color,box-shadow] duration-300',
                              on ? 'bg-accent-soft text-accent-ink shadow-[0_0_0_2px_var(--accent-line)]' : '',
                              on ? '' : (s.cls ?? 'text-ink'),
                            ].join(' ')}
                          >
                            {s.t}
                          </span>
                          {s.label && (
                            <span
                              className={[
                                'absolute left-0 top-full mt-1 whitespace-nowrap font-sans text-[11px] font-medium transition-colors duration-300',
                                on ? 'text-accent-ink' : 'text-ink-4',
                              ].join(' ')}
                            >
                              {s.label}
                            </span>
                          )}
                        </span>
                      );
                    })}
                  </div>
                );
              })}
            </div>
            <div>
              <div className="eyebrow mb-2 text-ink-3">What Terraform reads from it</div>
              <KV rows={DERIVED} highlight={[step]} />
            </div>
          </div>
        );
      }}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* The lesson                                                          */
/* ------------------------------------------------------------------ */

const PROVIDERS_TF = `terraform {
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 6.0"
    }
  }
}

provider "aws" {
  region = "eu-west-1"
}`;

const COMMANDS = `terraform init    # download the providers this code needs
terraform plan    # show what would change, without changing it
terraform apply   # make the changes (asks you to type "yes" first)`;

export default function InfrastructureAsCode() {
  return (
    <>
      <Lead>
        Every server, network and database in a cloud account got there somehow. If “somehow” means a person clicking
        through a web console, nobody can review it, repeat it or undo it. Infrastructure as code writes the “somehow”
        down, in files a tool like Terraform can read and carry out.
      </Lead>

      <h2>The trouble with clicking</h2>
      <p>
        Cloud consoles are great for exploring. You press <i>Launch instance</i>, fill in a form, and a minute later you
        have a server. The trouble starts when you need the same thing again, or need to know what changed and why.
      </p>
      <p>
        Clicks leave no trail anyone can review, and the next environment gets built from memory. Small differences creep
        in. Watch three environments of the same app drift apart over a couple of months:
      </p>

      <DriftFigure />

      <p>
        Each difference made sense to someone at the time. Together they mean staging no longer predicts how prod will
        behave, and the port opened at 2 a.m. stays open until an audit finds it. This slow divergence has a name:{' '}
        <Term def="When real infrastructure no longer matches what it is supposed to be, usually because of changes made by hand.">
          drift
        </Term>
        .
      </p>

      <h2>Say what you want, not how to get there</h2>
      <p>
        You could automate the clicks with a script that calls the cloud’s API: create a server, then another, then
        another. That style is <b>imperative</b>: a list of steps. The script doesn’t know what already exists, so running
        it twice does every step twice.
      </p>
      <p>
        Terraform is <b>declarative</b>. You describe the end result, “three servers of this size”, and Terraform works out
        the steps: it checks what already exists and does only the difference. Press <i>Run it</i> a few times, delete a
        server by hand, change the number:
      </p>

      <RunTwiceLab />

      <p>
        Running Terraform again with nothing changed does nothing at all. That property, called{' '}
        <Term def="An operation is idempotent when running it again gives the same result as running it once.">
          idempotence
        </Term>
        , is what makes infrastructure code safe to apply over and over, from your laptop or from a CI pipeline. A script
        can be made careful too, but then you are writing the “check what exists first” logic yourself, for every kind of
        resource. That logic is exactly what Terraform gives you.
      </p>

      <Analogy title="A to-do list vs a blueprint">
        A script is a to-do list: “lay 100 bricks”. Hand it to two builders and you get 200 bricks. A Terraform file is a
        blueprint: each builder compares it with the building and lays only the bricks that are missing.
      </Analogy>

      <h2>Anatomy of a resource block</h2>
      <p>
        Terraform code is written in HCL, the HashiCorp Configuration Language: blocks, names and{' '}
        <code>key = value</code> arguments, saved in files ending in <code>.tf</code>. The most important block is{' '}
        <code>resource</code>. Step through one:
      </p>

      <AnatomyFigure />

      <p>
        The resource type’s prefix points to a{' '}
        <Term def="A plugin that teaches Terraform one platform’s API: which resource types exist, which settings they take, and how to create, read, update and delete them.">
          provider
        </Term>
        . Terraform itself knows nothing about AWS; the <code>hashicorp/aws</code> provider does. You declare which
        providers you need and configure them once:
      </p>

      <CodeBlock title="versions.tf" lang="hcl" code={PROVIDERS_TF} />

      <p>Three commands then take you from files to real infrastructure. The next lesson opens up the middle one.</p>

      <CodeBlock lang="bash" code={COMMANDS} />

      <Note title="Not just clouds">
        The Terraform Registry lists thousands of providers: every major cloud, Kubernetes, Cloudflare, GitHub, Datadog
        and many more. The language, the commands and the workflow stay the same; only the resource types change.
      </Note>

      <Warning title="Pick one way to change each resource">
        Once Terraform manages a resource, change it through code only. A setting changed by hand in the console looks
        like drift to Terraform, and the next <code>terraform apply</code> puts it back the way the code says.
      </Warning>

      <Deeper title="Terraform, CloudFormation, Pulumi, Ansible: what’s the difference?">
        <p>
          <b>CloudFormation</b> is AWS’s own infrastructure-as-code service: declarative YAML or JSON, built for AWS, with
          the bookkeeping kept by AWS. <b>Pulumi</b> uses the same desired-state idea as Terraform, but you write it in a
          general-purpose language such as TypeScript, Python or Go. <b>Ansible</b> started as a configuration tool for what runs <i>inside</i> servers;
          it runs tasks in order, though most of its modules are written to be safe to run twice.
        </p>
        <p>
          Terraform’s niche is one declarative language and one workflow for every platform that has a provider.{' '}
          <b>OpenTofu</b>, an open-source fork of Terraform, uses the same language; the last lesson says more.
        </p>
      </Deeper>

      <Quiz
        question="You run terraform apply on a configuration, then run it again straight away without changing anything. What does the second run do?"
        options={[
          'Creates every resource a second time',
          'Fails, because the resources already exist',
          'Reports no changes and does nothing',
          'Deletes everything and recreates it to be safe',
        ]}
        answer={2}
        explain="Terraform compares the code with what already exists and acts only on the difference. With no difference, the plan is empty: “No changes. Your infrastructure matches the configuration.”"
      />

      <Takeaways
        items={[
          <>
            Infrastructure as code turns clicks into <b>files you can review, version and repeat</b>, so environments stop
            drifting apart.
          </>,
          <>
            Terraform is <b>declarative</b>: you describe the end state and it computes the steps by comparing with what
            exists. Running it again changes nothing.
          </>,
          <>
            A resource block is <b>type</b> (which provider) + <b>local name</b> + <b>arguments</b>; together type and name
            form its address, like <code>aws_instance.web</code>.
          </>,
        ]}
      />
    </>
  );
}
