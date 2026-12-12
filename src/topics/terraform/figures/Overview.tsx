import React from 'react';
import {
  Cloud,
  Database,
  FileText,
  GitCompareArrows,
  Layers,
  MousePointerClick,
  Network,
  Plug,
  Server,
} from 'lucide-react';
import { Arrow, Brick, Chip, CodeCard, Col, Figure, Group, KV, Node, SceneNote, Token } from '../../../learn';

const steps = [
  <>
    You need a network, a server and a database. The quick way: <b>click through the cloud console</b>, one form at a
    time.
  </>,
  <>
    Now build the same for staging. Nobody remembers every click, so the copies <b>drift apart</b>, and nothing records
    who changed what.
  </>,
  <>
    Infrastructure as code: write down what you want in <b>.tf files</b>. Files can be reviewed, kept in Git and reused.
  </>,
  <>
    <code>terraform plan</code> compares your code with the <b>state</b>, Terraform’s record of what it built. The state
    is empty, so the plan is: 3 to add.
  </>,
  <>
    <code>terraform apply</code> carries out the plan through a <b>provider</b>, a plugin that speaks AWS’s API (others
    speak Google Cloud, GitHub…). The state records every new ID.
  </>,
  <>
    Next plan, Terraform also <b>re-reads the real cloud</b>. Someone resized the server by hand? The plan changes it
    back to match the code.
  </>,
  <>
    Same code, different inputs: <b>dev, staging and prod</b> come out alike, and every change is reviewed before it
    ships.
  </>,
];

const MAIN_TF = `resource "aws_vpc" "main" {
  cidr_block = "10.0.0.0/16"
}
resource "aws_instance" "web" {
  instance_type = "t3.small"
}
resource "aws_db_instance" "db" {
  engine = "postgres"
}`;

const MAIN_TF_VAR = MAIN_TF.replace('"t3.small"', 'var.size');

/* ------------------------------------------------------------------ */
/* Steps 1–2: building by hand                                         */
/* ------------------------------------------------------------------ */

/** Horizontal arrow from lg up, vertical below (the scenes stack until there is room). */
function Flow({
  label,
  flow,
  active,
  both,
  dashed,
}: {
  label?: React.ReactNode;
  flow?: boolean;
  active?: boolean;
  both?: boolean;
  dashed?: boolean;
}) {
  return (
    <>
      <div className="hidden self-center lg:flex">
        <Arrow dir="right" label={label} flow={flow} active={active} both={both} dashed={dashed} />
      </div>
      <Arrow
        dir="down"
        label={label}
        flow={flow}
        active={active}
        both={both}
        dashed={dashed}
        length={30}
        className="mx-auto lg:hidden"
      />
    </>
  );
}

function HandBuilt({ name, drift, ghost }: { name: string; drift?: boolean; ghost?: boolean }) {
  const state = ghost ? 'ghost' : 'normal';
  return (
    <Group label={name} icon={Cloud} tone={drift ? 'warn' : 'neutral'} dim={ghost} className="w-full">
      <Col gap={2} align="stretch">
        <Brick icon={Network} label="network" meta="10.0.0.0/16" size="sm" state={state} />
        <Brick
          icon={Server}
          label="server"
          meta={drift ? 't3.large' : 't3.small'}
          tone={drift ? 'warn' : 'neutral'}
          size="sm"
          state={state}
        />
        <Brick
          icon={Database}
          label="database"
          meta={drift ? 'no backups' : 'backups'}
          tone={drift ? 'bad' : 'neutral'}
          size="sm"
          state={state}
        />
      </Col>
    </Group>
  );
}

function ClickOps({ step }: { step: number }) {
  return (
    <div className="grid w-full max-w-[760px] gap-3 lg:grid-cols-[auto_88px_minmax(0,1fr)] lg:gap-2">
      <div className="flex justify-center self-center">
        <Node icon={MousePointerClick} label="You" sub="in the console" active />
      </div>
      <Flow label="clicks" flow active />
      <div className="min-w-0">
        <div className="mx-auto grid w-full max-w-[560px] gap-6 sm:grid-cols-2 sm:gap-4">
          <HandBuilt name="prod" />
          <HandBuilt name="staging" drift={step >= 1} ghost={step === 0} />
        </div>
        <div className="mt-4 flex min-h-[44px] justify-center">
          {step >= 1 && (
            <SceneNote tone="warn">
              Which one is right? There is <b>no history</b>, no review and no undo.
            </SceneNote>
          )}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Steps 3–6: code → Terraform (core + provider) → cloud, with state   */
/* ------------------------------------------------------------------ */

const STATE_ROWS: [string, string][] = [
  ['aws_vpc.main', 'vpc-0c1d2e3f…'],
  ['aws_instance.web', 'i-0a1b2c3d…'],
  ['aws_db_instance.db', 'db-7QK2FZ4X…'],
];

const CLOUD = [
  { key: 'vpc', icon: Network, label: 'Network', sub: '10.0.0.0/16' },
  { key: 'web', icon: Server, label: 'Server', sub: 't3.small' },
  { key: 'db', icon: Database, label: 'Database', sub: 'postgres' },
];

function Pipeline({ step }: { step: number }) {
  const writing = step === 2;
  const planning = step === 3;
  const applying = step === 4;
  const refreshing = step === 5;
  const built = step >= 4;
  return (
    <div className="grid w-full gap-3 lg:grid-cols-[minmax(0,280px)_60px_minmax(0,1fr)_60px_minmax(0,200px)] lg:gap-2">
      <div className="mx-auto w-full max-w-[300px] self-center lg:max-w-none">
        <CodeCard
          title="main.tf"
          lang="hcl"
          code={MAIN_TF}
          highlight={writing ? [1, 4, 7] : refreshing ? [5] : []}
        />
      </div>

      <Flow label={planning || refreshing ? 'read' : undefined} active={!writing} flow={planning || refreshing} />

      <Col gap={1} align="stretch" className="mx-auto w-full max-w-[300px] self-center lg:max-w-none">
        <Group label="Terraform" icon={Layers} dim={writing} dashed={false}>
          <Col gap={2} align="stretch">
            <Node
              icon={GitCompareArrows}
              label="Core"
              sub="compares and plans"
              size="sm"
              active={planning || refreshing}
            >
              {planning && <Chip tone="ok">Plan: 3 to add</Chip>}
              {refreshing && <Chip tone="warn">Plan: 1 to change</Chip>}
            </Node>
            <Node icon={Plug} label="AWS provider" sub="calls the AWS API" size="sm" active={applying || refreshing} />
          </Col>
        </Group>
        <Arrow dir="down" both length={26} active={planning || applying} flow={applying} className="self-center" />
        <Node
          icon={FileText}
          label="terraform.tfstate"
          sub={!built ? 'empty: nothing built yet' : 'code name → real ID'}
          size="sm"
          active={applying}
          dim={writing}
        />
        {applying && <KV rows={STATE_ROWS} highlight={[0, 1, 2]} className="mt-1" />}
      </Col>

      <Flow
        label={applying ? 'API calls' : refreshing ? 'read' : undefined}
        active={applying || refreshing}
        flow={applying}
        both={refreshing}
      />

      <Group label="AWS" icon={Cloud} dim={writing} className="mx-auto w-full max-w-[300px] self-center lg:max-w-none">
        <div className="h-1.5" aria-hidden="true" />
        <Col gap={5} align="stretch">
          {CLOUD.map((r) => {
            const drifted = refreshing && r.key === 'web';
            return (
              <Node
                key={r.key}
                icon={r.icon}
                label={r.label}
                sub={!built ? 'not created' : drifted ? 't3.large, by hand' : r.sub}
                size="sm"
                ghost={!built}
                tone={drifted ? 'warn' : 'neutral'}
                status={built ? (drifted ? 'warn' : 'ok') : undefined}
                active={applying || drifted}
                slot={applying ? <Token tone="ok">created</Token> : drifted ? <Token tone="warn">drift</Token> : undefined}
              />
            );
          })}
        </Col>
      </Group>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Step 7: the same code for every environment                         */
/* ------------------------------------------------------------------ */

const ENVS = [
  { name: 'dev', size: 't3.small' },
  { name: 'staging', size: 't3.medium' },
  { name: 'prod', size: 't3.large' },
];

function Environments() {
  return (
    <div className="flex w-full max-w-[720px] flex-col items-center">
      <div className="w-full max-w-[290px]">
        <CodeCard title="main.tf" lang="hcl" code={MAIN_TF_VAR} highlight={[5]} />
      </div>
      <Arrow dir="down" label="same code, different inputs" flow active length={36} />
      <div className="mt-3 grid w-full gap-6 md:grid-cols-3 md:gap-4">
        {ENVS.map((e) => (
          <Group key={e.name} label={e.name} icon={Cloud} tone="ok" className="w-full">
            <Col gap={2} align="stretch">
              <Brick icon={Network} label="network" size="sm" tone="ok" />
              <Brick icon={Server} label="server" meta={e.size} size="sm" state="active" />
              <Brick icon={Database} label="database" size="sm" tone="ok" />
            </Col>
          </Group>
        ))}
      </div>
    </div>
  );
}

export function Overview() {
  return (
    <Figure title="Terraform in 60 seconds" steps={steps}>
      {(step) => (
        <div className="flex min-h-[340px] items-center justify-center">
          {step <= 1 ? <ClickOps step={step} /> : step <= 5 ? <Pipeline step={step} /> : <Environments />}
        </div>
      )}
    </Figure>
  );
}
