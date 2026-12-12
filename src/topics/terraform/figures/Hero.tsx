import React from 'react';
import { Cloud, Database, Network, Server } from 'lucide-react';
import { Arrow, CodeCard, Col, Figure, Group, Node, Token } from '../../../learn';
import { ApplyComplete, CommandStrip, PlanSummary } from './shared';

const mainTf = (size: string) => `resource "aws_vpc" "main" {
  cidr_block = "10.0.0.0/16"
}
resource "aws_instance" "web" {
  instance_type = "${size}"
}
resource "aws_db_instance" "db" {
  engine = "postgres"
}`;

const steps = [
  <>
    You describe what you want in <b>main.tf</b>: a network, a server and a database. Nothing exists yet.
  </>,
  <>
    <code>terraform plan</code> compares the code with what exists and prints the difference: <b>3 to add</b>. Nothing
    changes yet.
  </>,
  <>
    <code>terraform apply</code> calls the cloud’s API, and the <b>network, server and database</b> appear.
  </>,
  <>
    Change one line and plan again. Terraform shows <b>only the difference</b>: one server to update in place.
  </>,
];

const RESOURCES = [
  { key: 'vpc', icon: Network, label: 'Network', sub: '10.0.0.0/16' },
  { key: 'web', icon: Server, label: 'Server', sub: 't3.micro' },
  { key: 'db', icon: Database, label: 'Database', sub: 'postgres' },
];

export function Hero() {
  return (
    <Figure variant="hero" steps={steps} autoplay loop>
      {(step) => {
        const built = step >= 2;
        const planning = step === 1 || step === 3;
        const arrowLabel = step === 2 ? 'apply' : planning ? 'plan' : undefined;
        return (
          <div className="@container">
            <div className="mx-auto grid max-w-[600px] items-center gap-3 @min-[530px]:grid-cols-[minmax(0,1fr)_52px_190px] @min-[530px]:gap-x-2 @min-[530px]:gap-y-4">
              <CodeCard
                title="main.tf"
                lang="hcl"
                code={mainTf(step === 3 ? 't3.large' : 't3.micro')}
                highlight={step === 0 ? [1, 4, 7] : step === 3 ? [5] : []}
              />

              <div className="hidden h-full @min-[530px]:flex">
                <Arrow dir="right" label={arrowLabel} dashed={planning} flow={step === 2} active={step >= 1} />
              </div>
              <Arrow
                dir="down"
                label={arrowLabel}
                dashed={planning}
                flow={step === 2}
                active={step >= 1}
                className="mx-auto @min-[530px]:hidden"
              />

              <Group label="AWS account" icon={Cloud} className="mx-auto w-full max-w-[260px] @min-[530px]:max-w-none">
                <div className="h-2" aria-hidden="true" />
                <Col gap={6} align="stretch">
                  {RESOURCES.map((r) => {
                    const changing = step === 3 && r.key === 'web';
                    return (
                      <Node
                        key={r.key}
                        icon={r.icon}
                        label={r.label}
                        sub={!built ? (step === 1 ? 'will be created' : 'not created') : changing ? '→ t3.large' : r.sub}
                        size="sm"
                        ghost={!built}
                        tone={changing ? 'warn' : 'neutral'}
                        active={changing || step === 2}
                        status={built ? (changing ? 'warn' : 'ok') : undefined}
                        slot={
                          step === 1 ? (
                            <Token tone="ok">+ create</Token>
                          ) : changing ? (
                            <Token tone="warn">~ update</Token>
                          ) : undefined
                        }
                      />
                    );
                  })}
                </Col>
              </Group>

              <CommandStrip
                className="@min-[530px]:col-span-3"
                cmd={step === 0 ? undefined : step === 2 ? 'terraform apply' : 'terraform plan'}
              >
                {step === 1 && <PlanSummary add={3} change={0} destroy={0} />}
                {step === 2 && <ApplyComplete added={3} changed={0} destroyed={0} />}
                {step === 3 && <PlanSummary add={0} change={1} destroy={0} />}
              </CommandStrip>
            </div>
          </div>
        );
      }}
    </Figure>
  );
}
