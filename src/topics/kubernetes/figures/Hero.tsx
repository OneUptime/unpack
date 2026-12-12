import React from 'react';
import { RefreshCw } from 'lucide-react';
import { Arrow, Chip, CodeCard, Figure, Node, Row, Token } from '../../../learn';
import { Machine, Pod } from './parts';

const YAML = `kind: Deployment
spec:
  replicas: 3`;

const steps = [
  <>
    You declare what you want: <b>3 copies</b> of your app. Kubernetes runs them across the cluster’s machines.
  </>,
  <>
    <b>node-3 fails</b>, and its pod goes down with it. Only two copies are left.
  </>,
  <>
    A <b>controller</b> notices the gap: want 3, have 2. It creates a replacement pod.
  </>,
  <>
    The <b>scheduler</b> puts it on a healthy node and it starts. Three again, and nobody was paged.
  </>,
];

export function Hero() {
  return (
    <Figure variant="hero" steps={steps} autoplay loop>
      {(step) => {
        const down = step >= 1;
        const have = step === 1 || step === 2 ? 2 : 3;
        const gap = have < 3;
        return (
          <div className="grid gap-5">
            <Row gap={3} align="center">
              <div className="w-full sm:flex-1">
                <CodeCard title="web.yaml" lang="yaml" code={YAML} highlight={step === 0 ? [3] : []} />
              </div>
              <Arrow label="desired" length={56} active={step === 0 || step === 2} />
              <div className="w-full sm:flex-[1.1]">
                <Node
                  icon={RefreshCw}
                  label="controller"
                  sub="the control loop"
                  active={step === 2}
                  tone={step === 2 ? 'accent' : 'neutral'}
                  slot={step === 2 ? <Token layoutId="hero-new">new pod</Token> : undefined}
                >
                  <span className="flex flex-wrap gap-1.5">
                    <Chip>want 3</Chip>
                    <Chip tone={gap ? 'warn' : 'ok'}>have {have}</Chip>
                  </span>
                </Node>
              </div>
            </Row>

            <div className="grid grid-cols-3 gap-2 sm:gap-3">
              <Machine name="node-1">
                <Pod name="web-a" />
                {step === 3 && <Pod name="web-d" phase="new" layoutId="hero-new" />}
              </Machine>
              <Machine name="node-2">
                <Pod name="web-b" />
              </Machine>
              <Machine name="node-3" down={down}>
                {step < 3 && <Pod name="web-c" phase={down ? 'lost' : 'running'} />}
              </Machine>
            </div>
          </div>
        );
      }}
    </Figure>
  );
}
