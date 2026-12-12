import React from 'react';
import { BookUser, Eye, Laptop, Lock, Router, Server } from 'lucide-react';
import { Arrow, Brick, Cells, Col, Figure, Group, KV, Layers, Node, Row, SceneNote, Token } from '../../../learn';

const steps = [
  <>
    You type <b>example.com</b> and press Enter. But the internet doesn’t deliver to names. It delivers to numbers called{' '}
    <b>IP addresses</b>.
  </>,
  <>
    So first, <b>DNS</b>, the internet’s address book, turns the name into a number: example.com lives at{' '}
    <b>203.0.113.10</b>.
  </>,
  <>
    Everything sent over the internet is chopped into small <b>packets</b>. Each one is labelled with the destination
    address, like a parcel.
  </>,
  <>
    <b>Routers</b> pass each packet along, hop by hop. No router knows the whole route; each one just picks the next step
    towards the address.
  </>,
  <>
    <b>TCP</b> numbers the packets, confirms what arrived and resends anything lost, so the other side gets the data
    complete and in order.
  </>,
  <>
    <b>TLS</b> encrypts everything inside, so the Wi-Fi, your internet provider and every router in between see only
    scrambled bytes.
  </>,
  <>
    On top rides <b>HTTP</b>, the actual conversation: “GET /, please” and “200 OK, here’s the page”. All of this
    usually takes a fraction of a second.
  </>,
];

const PACKETS = [1, 2, 3, 4];

function Lookup({ step }: { step: number }) {
  const found = step >= 1;
  return (
    <Col gap={6}>
      <Row gap={4}>
        <Node
          icon={Laptop}
          label="Your laptop"
          sub={found ? 'now knows the address' : 'wants example.com'}
          active={!found}
          slot={<Token tone={found ? 'info' : 'accent'}>{found ? '203.0.113.10' : 'example.com ?'}</Token>}
        />
        <Arrow label={found ? 'name → number' : undefined} flow={found} active={found} both dashed={!found} />
        <Node
          icon={BookUser}
          label="DNS"
          sub="the internet’s address book"
          active={found}
          dim={!found}
          className="w-full max-w-[250px]"
        >
          <KV rows={[['example.com', found ? '203.0.113.10' : '?']]} highlight={found ? [0] : []} />
        </Node>
      </Row>
      <SceneNote className={found ? 'invisible' : ''}>
        Routers can’t use a name. They need a number: an <b>IP address</b>.
      </SceneNote>
    </Col>
  );
}

function Cut() {
  return (
    <Col gap={3} className="w-full max-w-[600px]">
      <Brick label="your data: a page, a photo…" meta="any size" className="w-full max-w-[420px]" />
      <Arrow dir="down" label="cut into packets" flow active length={44} />
      <div className="grid w-full grid-cols-2 gap-2">
        {PACKETS.map((n, i) => (
          <Brick
            key={n}
            layoutId={`ov-pkt-${n}`}
            label={
              <>
                <span className="min-[480px]:hidden">#{n}</span>
                <span className="max-[480px]:hidden">packet {n}</span>
              </>
            }
            meta="to 203.0.113.10"
            size="sm"
            state="active"
            delay={0.15 + i * 0.08}
          />
        ))}
      </div>
    </Col>
  );
}

function Hops() {
  // A snapshot of a pipeline: the first packet has arrived, the others are still on the way.
  const nodes = [
    { key: 'you', icon: Laptop, label: 'You', sub: '192.168.1.23', packet: 4 },
    { key: 'r1', icon: Router, label: 'Router', sub: 'your ISP', packet: 3 },
    { key: 'r2', icon: Router, label: 'Router', sub: 'another network', packet: 2 },
    { key: 'srv', icon: Server, label: 'Server', sub: '203.0.113.10', packet: 1 },
  ];
  return (
    <Row gap={2}>
      {nodes.map((n, i) => (
        <React.Fragment key={n.key}>
          {i > 0 && <Arrow flow active label={i === 3 ? '~10 more hops' : undefined} />}
          <Node
            icon={n.icon}
            label={n.label}
            sub={n.sub}
            size="sm"
            stacked
            active={n.key === 'srv'}
            slot={
              <Token layoutId={`ov-pkt-${n.packet}`} tone={n.key === 'srv' ? 'accent' : 'info'}>
                {n.packet}
              </Token>
            }
          />
        </React.Fragment>
      ))}
    </Row>
  );
}

function Reliable() {
  return (
    <Col gap={6}>
      <Row gap={4}>
        <Node icon={Laptop} label="Your laptop" sub="sends 1, 2, 3, 4" slot={<Token tone="info">resend 3</Token>} />
        <Arrow label="TCP connection" flow active both />
        <Node icon={Server} label="Server" sub="received, in order" active status="ok">
          <Cells
            cols={4}
            size={26}
            items={PACKETS.map((n) => ({ key: `c${n}`, label: n, tone: n === 3 ? 'warn' : 'ok' }))}
          />
        </Node>
      </Row>
      <SceneNote>
        Packet 3 was lost on the way. The server noticed the gap, the laptop sent it again, and <b>nothing is missing</b>.
      </SceneNote>
    </Col>
  );
}

function Private() {
  return (
    <Col gap={5}>
      <Group label="TLS: encrypted end to end" icon={Lock} tone="accent" dashed={false} fill active>
        <Row gap={4}>
          <Node icon={Laptop} label="Your laptop" sub="has the key" />
          <Arrow label="8f 3a c1 9e 07 …" flow active both />
          <Node icon={Server} label="Server" sub="has the key" />
        </Row>
      </Group>
      <Arrow dir="up" dashed label="listening in" length={34} />
      <Node icon={Eye} label="Anyone in between" sub="sees only scrambled bytes" size="sm" />
    </Col>
  );
}

function Conversation() {
  return (
    <div className="grid w-full max-w-[720px] items-center gap-8 sm:grid-cols-[1.15fr_1fr]">
      <Col gap={3} align="stretch">
        <Row gap={3} stack={false}>
          <Node icon={Laptop} label="Browser" size="sm" stacked />
          <Col gap={2} align="stretch" className="min-w-[110px] flex-1">
            <Arrow dir="right" label="GET /" flow active />
            <Arrow dir="left" label="200 OK + page" active />
          </Col>
          <Node icon={Server} label="Server" size="sm" stacked active />
        </Row>
      </Col>
      <Layers
        compact
        items={[
          { key: 'http', label: 'HTTP · the conversation', state: 'active' },
          { key: 'tls', label: 'TLS · privacy' },
          { key: 'tcp', label: 'TCP · reliability' },
          { key: 'ip', label: 'IP · addresses and routing' },
          { key: 'link', label: 'Wi-Fi, Ethernet · one hop' },
        ]}
      />
    </div>
  );
}

export function Overview() {
  return (
    <Figure title="Networking in 60 seconds" steps={steps}>
      {(step) => (
        <div className="flex min-h-[320px] items-center justify-center">
          {step <= 1 ? (
            <Lookup step={step} />
          ) : step === 2 ? (
            <Cut />
          ) : step === 3 ? (
            <Hops />
          ) : step === 4 ? (
            <Reliable />
          ) : step === 5 ? (
            <Private />
          ) : (
            <Conversation />
          )}
        </div>
      )}
    </Figure>
  );
}
