import React from 'react';
import { Box, Cloud, Laptop, Server } from 'lucide-react';
import { Arrow, CodeCard, Col, Figure, Layers, Node, Token } from '../../../learn';

const DOCKERFILE = `FROM node:20-alpine
COPY . /app
RUN npm ci
CMD ["node", "app.js"]`;

const steps = [
  <>
    A <b>Dockerfile</b> is a short recipe: start from a base, add your code, install what it needs.
  </>,
  <>
    <code>docker build</code> follows the recipe and stacks up an <b>image</b>: one read-only layer per step.
  </>,
  <>
    <code>docker run</code> starts that image as a <b>container</b>: your app, in its own sealed box.
  </>,
  <>
    The same image runs the same way on a laptop, a server or the cloud. <b>Build once, run anywhere.</b>
  </>,
];

const LAYERS = [
  { key: 'cmd', label: 'CMD node app.js' },
  { key: 'npm', label: 'RUN npm ci' },
  { key: 'copy', label: 'COPY . /app' },
  { key: 'base', label: 'node:20-alpine' },
];

const MACHINES = [
  { icon: Laptop, label: 'Laptop', sub: 'macOS' },
  { icon: Server, label: 'Server', sub: 'Ubuntu' },
  { icon: Cloud, label: 'Cloud', sub: 'any region' },
];

export function Hero() {
  return (
    <Figure variant="hero" steps={steps} autoplay loop>
      {(step) => (
        <div className="grid items-center gap-3 sm:grid-cols-[minmax(0,1.3fr)_44px_minmax(0,1fr)_44px_minmax(0,0.85fr)] sm:gap-2">
          <CodeCard
            title="Dockerfile"
            lang="dockerfile"
            code={DOCKERFILE}
            highlight={step === 0 ? [1, 2, 3, 4] : []}
            dim={step >= 2 ? [1, 2, 3, 4] : []}
          />
          <div className="hidden h-full sm:flex">
            <Arrow dir="right" label="build" flow={step === 1} active={step >= 1} />
          </div>
          <Arrow dir="down" label="build" flow={step === 1} active={step >= 1} className="mx-auto sm:hidden" />

          <div className="relative">
            <div className="mb-1.5 flex items-center gap-1.5 font-mono text-[10.5px] uppercase tracking-[0.08em] text-ink-3">
              <Box className="size-3" /> image
            </div>
            <Layers
              compact
              stagger={0.16}
              staggerFrom="bottom"
              items={
                step >= 1
                  ? LAYERS.map((l) => ({ key: l.key, label: l.label, state: step === 1 ? 'active' : 'normal' }))
                  : [
                      { key: 'ghost-1', label: 'empty', state: 'ghost' },
                      { key: 'ghost-2', label: ' ', state: 'ghost' },
                    ]
              }
            />
          </div>

          <div className="hidden h-full sm:flex">
            <Arrow dir="right" label="run" flow={step >= 2} active={step >= 2} />
          </div>
          <Arrow dir="down" label="run" flow={step >= 2} active={step >= 2} className="mx-auto sm:hidden" />

          <Col gap={4} align="stretch" className="sm:pt-3">
            {MACHINES.map((m, i) => {
              const running = step === 3 || (step === 2 && i === 0);
              return (
                <Node
                  key={m.label}
                  icon={m.icon}
                  label={m.label}
                  sub={m.sub}
                  size="sm"
                  active={running}
                  status={running ? 'ok' : undefined}
                  slot={running ? <Token>app ✓</Token> : undefined}
                />
              );
            })}
          </Col>
        </div>
      )}
    </Figure>
  );
}
