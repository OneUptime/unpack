import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Box, Globe, Laptop, Network, Search, Server, Wifi } from 'lucide-react';
import {
  Arrow,
  Chip,
  CodeBlock,
  Controls,
  Figure,
  Group,
  Insight,
  Lead,
  Node,
  Quiz,
  Row,
  SceneLabel,
  Segmented,
  Sequence,
  Table,
  Takeaways,
  Term,
  Token,
  Warning,
} from '../../../learn';

/* ------------------------------------------------------------------ */
/* Figure 1: the path of one request                                   */
/* ------------------------------------------------------------------ */

const pathSteps = [
  <>
    You started nginx with <code>docker run -p 8080:80 nginx</code>. Your browser opens <code>http://localhost:8080</code>.
  </>,
  <>
    The request arrives at <b>port 8080 on the host</b>. When the container started, Docker added a forwarding rule there.
  </>,
  <>
    The rule rewrites the destination to the container’s private address, <b>172.17.0.2, port 80</b>, and sends it across
    the <b>bridge</b>: a virtual network switch inside the host.
  </>,
  <>
    nginx is listening on port 80 <i>inside</i> the container. It receives the request and answers.
  </>,
  <>The reply travels back the same way, and the page loads. Two different port numbers, one path.</>,
];

const HOPS = [
  { key: 'browser', icon: Globe, label: 'Browser', sub: 'localhost:8080' },
  { key: 'host', icon: Server, label: 'Host port 8080', sub: 'forwarding rule' },
  { key: 'bridge', icon: Network, label: 'Bridge', sub: 'docker0 · 172.17.0.1' },
  { key: 'web', icon: Box, label: 'Container web', sub: '172.17.0.2:80' },
];

function RequestPath() {
  return (
    <Figure title="How a request reaches a container" steps={pathSteps}>
      {(step) => {
        const at = step <= 3 ? step : 0;
        const reply = step === 4;
        return (
          <Row gap={2}>
            {HOPS.map((h, i) => (
              <React.Fragment key={h.key}>
                {i > 0 && <Arrow flow={!reply && step === i} active={reply || step >= i} both={reply} />}
                <Node
                  icon={h.icon}
                  label={h.label}
                  sub={h.sub}
                  size="sm"
                  active={i === at}
                  status={reply && i === 0 ? 'ok' : undefined}
                  slot={
                    i === at ? (
                      <Token layoutId="req" tone={reply ? 'ok' : 'accent'}>
                        {reply ? '200 OK' : 'GET /'}
                      </Token>
                    ) : undefined
                  }
                />
              </React.Fragment>
            ))}
          </Row>
        );
      }}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 2: who can reach the container?                              */
/* ------------------------------------------------------------------ */

type Publish = 'none' | 'all' | 'local';

const REQUESTERS = [
  { key: 'you', icon: Laptop, label: 'Your browser', sub: 'same machine · localhost:8080' },
  { key: 'lan', icon: Wifi, label: 'A laptop on your Wi-Fi', sub: '192.168.1.20:8080' },
  { key: 'peer', icon: Box, label: 'Another container', sub: 'same network · web:80' },
];

const REACH: Record<Publish, Record<string, { ok: boolean; why: string; warn?: boolean }>> = {
  none: {
    you: { ok: false, why: 'Connection refused: nothing listens on host port 8080.' },
    lan: { ok: false, why: 'Connection refused: the container has no published port.' },
    peer: { ok: true, why: 'Containers on the same network always reach each other directly.' },
  },
  all: {
    you: { ok: true, why: 'Port 8080 on the host forwards to port 80 in the container.' },
    lan: { ok: true, warn: true, why: 'Published on every interface: anyone who can reach your machine can reach it.' },
    peer: { ok: true, why: 'Unchanged: containers talk over the network, not through published ports.' },
  },
  local: {
    you: { ok: true, why: 'Published only on 127.0.0.1, which your own machine can use.' },
    lan: { ok: false, why: 'Refused: 127.0.0.1 is unreachable from other machines.' },
    peer: { ok: true, why: 'Unchanged: containers talk over the network, not through published ports.' },
  },
};

function ReachLab() {
  const [publish, setPublish] = useState<Publish>('all');
  const flag = { none: 'docker run nginx', all: 'docker run -p 8080:80 nginx', local: 'docker run -p 127.0.0.1:8080:80 nginx' }[publish];
  return (
    <Figure
      title="Who can reach the container?"
      kind="play"
      controls={
        <Controls>
          <Segmented
            label="Start nginx with…"
            value={publish}
            onChange={setPublish}
            options={[
              { value: 'none', label: 'no -p' },
              { value: 'all', label: '-p 8080:80' },
              { value: 'local', label: '-p 127.0.0.1:8080:80' },
            ]}
          />
        </Controls>
      }
    >
      <div className="mx-auto max-w-[760px]">
        <div className="mb-5 text-center font-mono text-[12.5px] text-ink-2">
          <span className="text-ink-4">$ </span>
          {flag}
        </div>
        <div className="grid gap-3">
          {REQUESTERS.map((r) => {
            const res = REACH[publish][r.key];
            return (
              <motion.div
                key={r.key}
                layout
                className="grid items-center gap-3 rounded-2xl border border-line-2 bg-surface p-3 shadow-xs sm:grid-cols-[minmax(0,240px)_auto_minmax(0,1fr)]"
              >
                <Node icon={r.icon} label={r.label} sub={r.sub} size="sm" className="!border-0 !shadow-none" />
                <Chip tone={res.ok ? (res.warn ? 'warn' : 'ok') : 'bad'} solid>
                  {res.ok ? 'reaches it' : 'blocked'}
                </Chip>
                <span className="text-[13.5px] leading-snug text-ink-2">{res.why}</span>
              </motion.div>
            );
          })}
        </div>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 3: finding each other by name                                */
/* ------------------------------------------------------------------ */

const dnsSteps = [
  <>
    Your code in <b>web</b> connects to <code>db:5432</code>. First it asks Docker’s built-in DNS server, which every
    container sees at <code>127.0.0.11</code>: who is <code>db</code>?
  </>,
  <>Docker keeps track of every container on the network, so it answers with db’s current address.</>,
  <>web opens a connection to that address on port 5432, and Postgres answers.</>,
  <>
    Later, db is recreated and gets a <b>new IP</b>. The next lookup simply returns the new address: the name keeps
    working. Never hard-code container IPs.
  </>,
];

function NameLookup() {
  return (
    <Figure title="Containers find each other by name" steps={dnsSteps}>
      {(step) => (
        <div className="mx-auto max-w-[640px]">
          <Sequence
            step={step === 3 ? 5 : step === 0 ? 0 : step === 1 ? 1 : 3}
            actors={[
              { key: 'web', label: 'web', sub: 'your app', icon: Box },
              { key: 'dns', label: 'Docker DNS', sub: '127.0.0.11', icon: Search },
              { key: 'db', label: 'db', sub: 'postgres', icon: Box },
            ]}
            messages={[
              { from: 'web', to: 'dns', label: 'who is db?' },
              { from: 'dns', to: 'web', label: '172.18.0.3', reply: true },
              { from: 'web', to: 'db', label: 'connect :5432' },
              { from: 'db', to: 'web', label: 'ready', reply: true },
              { from: 'web', to: 'dns', label: 'who is db?', sub: 'after db was recreated' },
              { from: 'dns', to: 'web', label: '172.18.0.7', reply: true },
            ]}
          />
        </div>
      )}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* The lesson                                                          */
/* ------------------------------------------------------------------ */

export default function Networking() {
  return (
    <>
      <Lead>
        Every container gets its own little network stack: its own IP address, its own ports, even its own{' '}
        <code>localhost</code>. Docker then wires these stacks together with a virtual switch and opens doors to the outside
        world only where you ask.
      </Lead>

      <h2>Publishing a port opens a door</h2>
      <p>
        By default a container sits on a private network inside your machine, at an address like <code>172.17.0.2</code>{' '}
        that nothing outside can reach. To let traffic in, you <b>publish</b> a port with{' '}
        <code>-p host-port:container-port</code>. Follow one request through:
      </p>

      <RequestPath />

      <p>
        The left number is the door on your machine; the right number is the port the app listens on inside the container.
        They don’t have to match, which is how you can run three web servers that all listen on port 80, published as 8080,
        8081 and 8082.
      </p>

      <h2>Who gets in?</h2>
      <p>
        Publishing a port is a decision about who can reach your container. The default is more open than most people expect.
        Switch between the three options:
      </p>

      <ReachLab />

      <Warning title="Published ports can skip your firewall">
        On Linux, Docker writes its own firewall rules for published ports, and they take effect before tools like{' '}
        <code>ufw</code> get a say. A database started with <code>-p 5432:5432</code> on a cloud server can end up open to the
        whole internet. Publish on <code>127.0.0.1</code> unless you really mean everyone.
      </Warning>

      <h2>Containers find each other by name</h2>
      <p>
        Containers on the same user-defined network can reach each other on any port, no publishing needed. Even better,
        they can use each other’s <b>names</b>, because Docker runs a small{' '}
        <Term def="The Domain Name System: the phone book that turns names like db or example.com into IP addresses.">DNS</Term>{' '}
        server for every such network.
      </p>

      <NameLookup />

      <p>
        One catch: name lookup only works on networks you create. The built-in default network, called <code>bridge</code>,
        doesn’t offer it. So always create a network, or let Docker Compose create one for you: it puts every service in a
        file on a shared network automatically.
      </p>

      <CodeBlock
        lang="yaml"
        title="compose.yaml"
        code={`services:
  web:
    build: .
    ports:
      - "127.0.0.1:8080:3000"   # only you can reach the web app
    environment:
      DATABASE_URL: postgres://app:secret@db:5432/app   # "db" is a name, not localhost
  db:
    image: postgres:16
    environment:
      POSTGRES_USER: app
      POSTGRES_PASSWORD: secret
    # no "ports": only other services on this network can reach the database`}
      />

      <Insight title="localhost means “this container”">
        Inside a container, <code>localhost</code> is the container itself, not your laptop and not the other containers. If
        your app can’t reach the database at <code>localhost:5432</code>, that’s why: use the service name,{' '}
        <code>db:5432</code>. To reach something running on your laptop from a container, Docker Desktop provides the name{' '}
        <code>host.docker.internal</code>.
      </Insight>

      <h2>Other kinds of networks</h2>
      <p>The bridge network covers almost everything on a single machine. A few other drivers exist for special cases:</p>

      <Table
        head={['Driver', 'What it does', 'Use it for']}
        rows={[
          [<code key="b">bridge</code>, 'A private network on one machine; each container gets its own IP (the default)', 'Almost everything'],
          [<code key="h">host</code>, 'The container shares the host’s network directly: no isolation, no -p needed', 'Squeezing out the last bit of network speed'],
          [<code key="n">none</code>, 'No network at all', 'Jobs that must not talk to anything'],
          [<code key="o">overlay</code>, 'One network that spans many machines', 'Docker Swarm services'],
          [<code key="m">macvlan</code>, 'The container appears as its own device on your local network', 'Older apps that expect a real LAN address'],
        ]}
      />

      <Quiz
        question="Your web container connects to localhost:5432, but Postgres runs in another container named db on the same network. What address should it use?"
        options={['localhost:5432, but publish the port with -p 5432:5432', 'db:5432', '127.0.0.11:5432', 'The host machine’s IP address']}
        answer={1}
        explain="Inside web, localhost is web itself. Containers on the same user-defined network reach each other by name through Docker’s DNS, on the container’s own port, with no publishing needed."
      />

      <Takeaways
        items={[
          <>Each container has its own IP, ports and <code>localhost</code>; a virtual <b>bridge</b> connects containers on one machine.</>,
          <><code>-p 8080:80</code> forwards a host port to a container port, on every interface unless you add <code>127.0.0.1:</code>.</>,
          <>On a user-defined network (or in Compose), containers reach each other <b>by name</b> through Docker’s built-in DNS.</>,
        ]}
      />
    </>
  );
}
