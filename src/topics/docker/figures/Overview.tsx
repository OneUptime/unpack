import React from 'react';
import { Box, Cloud, Cpu, FileCode2, Laptop, Server } from 'lucide-react';
import { Arrow, Brick, CodeCard, Col, Figure, Group, Node, Row, Token } from '../../../learn';

const steps = [
  <>
    Your app works on your laptop. It needs <b>Node.js 20</b>, a library called <b>express</b>, and a config file.
  </>,
  <>
    You copy it to a server and it crashes: the server has <b>Node.js 18</b> and no express. The classic <i>“but it works on my machine”</i>.
  </>,
  <>
    Docker’s fix: pack the app <b>together with everything it needs</b> into one bundle, called an <b>image</b>.
  </>,
  <>
    You write the packing list in a <b>Dockerfile</b>. One command, <code>docker build</code>, turns it into the image.
  </>,
  <>
    Any machine with Docker can run that image as a <b>container</b>, and gets exactly the same result. Nothing to install first.
  </>,
  <>
    Containers share the host’s operating-system kernel instead of booting their own, so they start in <b>milliseconds</b> and dozens fit on one server.
  </>,
];

const DOCKERFILE = `FROM node:20-alpine
COPY . /app
RUN npm install express
CMD ["node", "/app/app.js"]`;

function Problem({ step }: { step: number }) {
  const broken = step >= 1;
  return (
    <Row gap={4} align="stretch">
      <Group label="Your laptop" icon={Laptop} className="w-full max-w-[250px]">
        <Col gap={1} align="stretch">
          <Node layoutId="ov-app" icon={FileCode2} label="app.js" sub="running ✓" status="ok" size="sm" className="mb-2" />
          <Brick layoutId="ov-node" label="Node.js 20" tone="ok" size="sm" />
          <Brick layoutId="ov-express" label="express 4.19" tone="ok" size="sm" />
          <Brick layoutId="ov-config" label="config.json" tone="ok" size="sm" />
        </Col>
      </Group>
      <Arrow label="copy the app" flow={step === 1} active={broken} />
      <Group label="The server" icon={Server} dim={!broken} tone={broken ? 'bad' : 'neutral'} className="w-full max-w-[250px]">
        <Col gap={1} align="stretch">
          <Node
            icon={FileCode2}
            label="app.js"
            sub={broken ? 'crashed ✗' : 'not deployed'}
            status={broken ? 'bad' : 'idle'}
            tone={broken ? 'bad' : 'neutral'}
            size="sm"
            className="mb-2"
            slot={broken ? <Token tone="bad">Error</Token> : undefined}
          />
          <Brick label="Node.js 18" tone={broken ? 'bad' : 'neutral'} size="sm" meta={broken ? 'wrong' : undefined} />
          <Brick label="express" state="ghost" size="sm" meta={broken ? 'missing' : undefined} />
          <Brick label="config.json" state={broken ? 'normal' : 'ghost'} size="sm" />
        </Col>
      </Group>
    </Row>
  );
}

function Package({ step }: { step: number }) {
  const withRecipe = step >= 3;
  return (
    <Row gap={4}>
      {withRecipe && (
        <>
          <div className="w-full max-w-[250px]">
            <CodeCard title="Dockerfile" lang="dockerfile" code={DOCKERFILE} highlight={[1, 2, 3, 4]} />
          </div>
          <Arrow label="docker build" flow active />
        </>
      )}
      <Group label="image" icon={Box} tone="accent" dashed={false} fill active className="w-full max-w-[250px]">
        <Col gap={1} align="stretch">
          <Node layoutId="ov-app" icon={FileCode2} label="app.js" sub="your code" size="sm" className="mb-2" />
          <Brick layoutId="ov-express" label="express 4.19" size="sm" />
          <Brick layoutId="ov-node" label="Node.js 20" size="sm" />
          <Brick layoutId="ov-config" label="config.json" size="sm" />
          <Brick label="Alpine Linux files" size="sm" meta="7 MB" />
        </Col>
      </Group>
    </Row>
  );
}

function Ship() {
  const machines = [
    { icon: Laptop, label: 'Your laptop', sub: 'macOS' },
    { icon: Server, label: 'The server', sub: 'Ubuntu 22.04' },
    { icon: Cloud, label: 'Any cloud', sub: 'AWS, GCP, Azure…' },
  ];
  return (
    <Row gap={4}>
      <Group label="image" icon={Box} tone="accent" dashed={false} fill className="w-full max-w-[200px]">
        <Col gap={1} align="stretch">
          <Brick layoutId="ov-app" label="app.js" size="sm" />
          <Brick layoutId="ov-express" label="express 4.19" size="sm" />
          <Brick layoutId="ov-node" label="Node.js 20" size="sm" />
          <Brick layoutId="ov-config" label="config.json" size="sm" />
        </Col>
      </Group>
      <Arrow label="docker run" flow active />
      <Col gap={5} align="stretch">
        {machines.map((m) => (
          <Node
            key={m.label}
            icon={m.icon}
            label={m.label}
            sub={m.sub}
            status="ok"
            active
            slot={<Token>container ✓</Token>}
          />
        ))}
      </Col>
    </Row>
  );
}

function Share() {
  const apps = ['web', 'api', 'worker', 'db', 'cache', 'search', 'cron', 'auth'];
  return (
    <Group label="One server" icon={Server} className="mx-auto w-full max-w-[560px]">
      <div className="grid grid-cols-2 gap-2 min-[480px]:grid-cols-4">
        {apps.map((a, i) => (
          <Brick key={a} icon={Box} label={a} size="sm" state="active" delay={i * 0.06} />
        ))}
      </div>
      <div className="mt-2 grid gap-2">
        <Brick icon={Cpu} label="One Linux kernel, shared" state="solid" />
        <Brick label="Hardware: CPU, RAM, disk" />
      </div>
    </Group>
  );
}

export function Overview() {
  return (
    <Figure title="Docker in 60 seconds" steps={steps}>
      {(step) => (
        <div className="flex min-h-[340px] items-center justify-center">
          {step <= 1 ? <Problem step={step} /> : step <= 3 ? <Package step={step} /> : step === 4 ? <Ship /> : <Share />}
        </div>
      )}
    </Figure>
  );
}
