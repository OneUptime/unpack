import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Laptop, Router, Server } from 'lucide-react';
import {
  Analogy,
  Arrow,
  Brick,
  Cells,
  Chip,
  CodeBlock,
  Controls,
  Deeper,
  Figure,
  Group,
  KV,
  Lead,
  Node,
  Quiz,
  Row,
  SceneLabel,
  Segmented,
  Slider,
  Stat,
  Table,
  Takeaways,
  Term,
  Token,
  Warning,
} from '../../../learn';

/* ------------------------------------------------------------------ */
/* Figure 1: envelopes inside envelopes                                */
/* ------------------------------------------------------------------ */

const wrapSteps = [
  <>
    Your browser has something to say: a short <b>HTTP request</b>, 74 bytes of plain text. On its own, it has no idea
    how to reach anyone.
  </>,
  <>
    <b>TCP</b> wraps it in a <b>segment</b>. Its header adds <b>ports</b>, which program sent it and which should
    receive it, and a <b>sequence number</b> to keep pieces in order.
  </>,
  <>
    <b>IP</b> wraps the segment in a <b>packet</b>. Its header adds the <b>source and destination addresses</b>: the
    part every router reads.
  </>,
  <>
    The network card wraps the packet in an <b>Ethernet frame</b> (or a Wi-Fi frame) with <b>MAC addresses</b> for
    this one link only: laptop to router.
  </>,
  <>
    On the wire it is one run of bits, outermost header first. The receiver unwraps in reverse and hands the data to
    the program listening on <b>port 80</b>.
  </>,
];

function Wrapper({
  show,
  active,
  label,
  fields,
  children,
}: {
  show: boolean;
  active: boolean;
  label: string;
  fields: string[];
  children: React.ReactNode;
}) {
  return (
    // Not `dim`: opacity would multiply down through the nested wrappers and hide the data.
    <Group label={label} dashed={!show} active={active} tone={show ? 'neutral' : 'muted'} className="w-full">
      <div className={`mb-3 flex min-h-[22px] flex-wrap gap-1.5 ${show ? '' : 'invisible'}`}>
        {fields.map((f) => (
          <Chip key={f} tone={active ? 'accent' : 'neutral'}>
            {f}
          </Chip>
        ))}
      </div>
      {children}
    </Group>
  );
}

const WIRE_PARTS = [
  { key: 'eth', label: 'Ethernet', bytes: 14, from: 3 },
  { key: 'ip', label: 'IP', bytes: 20, from: 2 },
  { key: 'tcp', label: 'TCP', bytes: 20, from: 1 },
  { key: 'data', label: 'data', bytes: 74, from: 0 },
  { key: 'fcs', label: 'check', bytes: 4, from: 3 },
];

function WireBar({ step }: { step: number }) {
  const parts = WIRE_PARTS.filter((p) => step >= p.from);
  const total = parts.reduce((s, p) => s + p.bytes, 0);
  const headers = total - 74;
  return (
    <div>
      <div className="mb-2 flex items-baseline justify-between gap-3 font-mono text-[11px] text-ink-3">
        <span className="uppercase tracking-[0.06em]">In order, on the wire</span>
        <span className="tabular">
          {total} bytes{headers > 0 ? ` · ${headers} of them headers` : ''}
        </span>
      </div>
      <div className="flex gap-1">
        <AnimatePresence initial={false}>
          {parts.map((p) => {
            const isNew = p.from === step && step < 4;
            const isData = p.key === 'data';
            return (
              <motion.div
                key={p.key}
                layout
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ type: 'spring', stiffness: 260, damping: 28 }}
                style={{ flexGrow: p.bytes, flexBasis: 0 }}
                className={[
                  'flex min-w-[44px] flex-col items-center justify-center rounded-lg border px-1 py-1.5 font-mono leading-none transition-colors duration-300',
                  isNew
                    ? 'border-transparent bg-accent text-on-accent'
                    : isData
                      ? 'border-line-2 bg-surface text-ink-2'
                      : 'border-accent-line bg-accent-soft text-accent-ink',
                ].join(' ')}
              >
                <span className="text-[11px] font-semibold">{p.label}</span>
                <span className="mt-1 text-[10px] opacity-80">{p.bytes} B</span>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
      <div className={`mt-2 h-[2px] rounded-full text-accent ${step === 4 ? 'flow-x' : 'bg-transparent'}`} />
    </div>
  );
}

function Encapsulation() {
  return (
    <Figure title="Envelopes inside envelopes" steps={wrapSteps}>
      {(step) => (
        <div className="mx-auto grid w-full max-w-[620px] gap-7">
          <Wrapper
            show={step >= 3}
            active={step === 3}
            label="Ethernet frame · layer 2"
            fields={['to: router · f4:92:bf:10:2e:8c', 'from: laptop · 3c:22:fb:9a:41:07']}
          >
            <Wrapper
              show={step >= 2}
              active={step === 2}
              label="IP packet · layer 3"
              fields={['from: 192.168.1.23', 'to: 203.0.113.10']}
            >
              <Wrapper show={step >= 1} active={step === 1} label="TCP segment · layer 4" fields={['port 51234 → 80', 'seq 1']}>
                <Brick
                  label="GET / HTTP/1.1"
                  meta="74 B"
                  size="sm"
                  state={step === 0 || step === 4 ? 'active' : 'normal'}
                />
              </Wrapper>
            </Wrapper>
          </Wrapper>
          <WireBar step={step} />
        </div>
      )}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 2: one packet, many hops                                     */
/* ------------------------------------------------------------------ */

const hopSteps = [
  <>
    Your laptop puts the packet in a <b>frame</b> addressed to the <b>home router’s MAC address</b>. Inside, the IP
    header names the real destination: <b>203.0.113.10</b>.
  </>,
  <>
    The home router <b>discards the frame</b>, reads the destination IP and builds a <b>new frame</b> for the next
    link. TTL drops to 63. It also swaps in its public address (NAT).
  </>,
  <>
    The ISP’s router does exactly the same: <b>new frame, same destination</b>, TTL 62. It never looks inside at the
    TCP or HTTP parts.
  </>,
  <>
    About ten routers later, the last one delivers to the server. The <b>frame changed at every hop</b>; the{' '}
    <b>destination never did</b>.
  </>,
];

const HOP_NODES = [
  { key: 'laptop', icon: Laptop, label: 'Laptop', sub: '192.168.1.23' },
  { key: 'home', icon: Router, label: 'Home router', sub: 'your Wi-Fi box' },
  { key: 'isp', icon: Router, label: 'ISP router', sub: 'first hop out' },
  { key: 'server', icon: Server, label: 'Server', sub: '203.0.113.10' },
];

const HOP_STATE = [
  { frame: [['from', 'laptop · 3c:22:fb:9a:41:07'], ['to', 'home router · f4:92:bf:10:2e:8c']], src: '192.168.1.23', ttl: 64 },
  { frame: [['from', 'home router · f4:92:bf:10:2e:8d'], ['to', 'ISP router · 00:1b:21:c4:7d:5e']], src: '198.51.100.7', ttl: 63 },
  { frame: [['from', 'ISP router · 00:1b:21:c4:7d:5f'], ['to', 'next router · 8c:1f:64:22:a0:19']], src: '198.51.100.7', ttl: 62 },
  { frame: [['from', 'last router · 52:54:00:6b:3a:10'], ['to', 'server · 0c:42:a1:7e:91:c3']], src: '198.51.100.7', ttl: 52 },
] as const;

function Hops() {
  return (
    <Figure title="One packet, many hops" steps={hopSteps}>
      {(step) => {
        const s = HOP_STATE[step];
        const ipChanged = step === 1 ? [0, 2] : step >= 2 ? [2] : [];
        return (
          <div className="mx-auto grid w-full max-w-[760px] gap-8">
            <Row gap={2}>
              {HOP_NODES.map((n, i) => (
                <React.Fragment key={n.key}>
                  {i > 0 && (
                    <Arrow
                      flow={step === i - 1 || (i === 3 && step === 3)}
                      active={step >= i - 1}
                      dashed={i === 3 && step < 2}
                      label={i === 3 ? '~10 more routers' : undefined}
                    />
                  )}
                  <Node
                    icon={n.icon}
                    label={n.label}
                    sub={n.sub}
                    size="sm"
                    stacked
                    active={i === step || (i === 3 && step === 3)}
                    slot={i === step ? <Token layoutId="hop-packet">packet</Token> : undefined}
                  />
                </React.Fragment>
              ))}
            </Row>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <div className="mb-1.5 font-mono text-[10.5px] uppercase tracking-[0.06em] text-ink-3">
                  Frame · <span className="text-accent-ink">new at every hop</span>
                </div>
                <KV rows={s.frame.map(([k, v]) => [k, v] as [string, string])} highlight={step > 0 ? [0, 1] : []} />
              </div>
              <div>
                <div className="mb-1.5 font-mono text-[10.5px] uppercase tracking-[0.06em] text-ink-3">
                  IP packet · <span className="text-ink-2">kept end to end</span>
                </div>
                <KV
                  rows={[
                    ['from', step === 1 ? `${s.src}  (NAT)` : s.src],
                    ['to', '203.0.113.10'],
                    ['TTL', String(s.ttl)],
                  ]}
                  highlight={ipChanged}
                />
              </div>
            </div>
          </div>
        );
      }}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 3: how many packets is that?                                 */
/* ------------------------------------------------------------------ */

const SIZES = [
  { bytes: 1_000, label: '1 KB', what: 'a small API reply' },
  { bytes: 30_000, label: '30 KB', what: 'the HTML of a web page' },
  { bytes: 500_000, label: '500 KB', what: 'a photo on a news site' },
  { bytes: 5_000_000, label: '5 MB', what: 'a song' },
  { bytes: 100_000_000, label: '100 MB', what: 'a phone app' },
  { bytes: 1_000_000_000, label: '1 GB', what: 'a big software update' },
];

/** Ethernet header (14) + IP header (20) + TCP header (20) + Ethernet checksum (4). */
const OVERHEAD = 58;
const SQUARES = 60;

function fmtBytes(b: number) {
  if (b < 1_000) return `${b} bytes`;
  if (b < 1_000_000) return `${(b / 1_000).toFixed(b < 10_000 ? 1 : 0)} KB`;
  if (b < 1_000_000_000) return `${(b / 1_000_000).toFixed(1)} MB`;
  return `${(b / 1_000_000_000).toFixed(2)} GB`;
}

function PacketCounter() {
  const [sizeIndex, setSizeIndex] = useState(2);
  const [mtu, setMtu] = useState(1500);
  const size = SIZES[sizeIndex];
  const payload = mtu - 40;
  const packets = Math.ceil(size.bytes / payload);
  const headerBytes = packets * OVERHEAD;
  const overheadPct = (headerBytes / (size.bytes + headerBytes)) * 100;
  const per = Math.max(1, Math.ceil(packets / SQUARES));
  const squares = Math.ceil(packets / per);
  const headerShare = (OVERHEAD / (payload + OVERHEAD)) * 100;

  return (
    <Figure
      title="How many packets is that?"
      kind="play"
      controls={
        <Controls>
          <Slider
            label="What you are sending"
            value={sizeIndex}
            min={0}
            max={SIZES.length - 1}
            onChange={setSizeIndex}
            format={(i) => SIZES[i].label}
            hint={`About the size of ${size.what}`}
          />
          <Segmented
            label="Largest packet (MTU)"
            value={mtu}
            onChange={setMtu}
            options={[
              { value: 1500, label: '1,500 B · normal' },
              { value: 9000, label: '9,000 B · jumbo' },
            ]}
          />
        </Controls>
      }
    >
      <div className="mx-auto grid max-w-[720px] gap-7">
        <div className="grid grid-cols-2 gap-x-4 gap-y-5 sm:grid-cols-3">
          <Stat
            size="lg"
            tone="accent"
            value={packets.toLocaleString('en-US')}
            label={packets === 1 ? 'packet' : 'packets'}
            className="col-span-2 sm:col-span-1"
          />
          <Stat value={fmtBytes(headerBytes)} label="of headers added" />
          <Stat value={`${overheadPct.toFixed(1)}%`} label="of all bytes are headers" />
        </div>

        <div>
          <Cells
            cols={12}
            size={18}
            items={Array.from({ length: squares }, (_, i) => ({ key: `p${i}`, tone: 'accent' as const }))}
          />
          <div className="mt-2 font-mono text-[11px] text-ink-3">
            {per === 1 ? 'each square is one packet' : `each square is ${per.toLocaleString('en-US')} packets`}
          </div>
        </div>

        <div>
          <div className="mb-2 font-mono text-[11px] uppercase tracking-[0.06em] text-ink-3">One full packet, to scale</div>
          <div className="flex h-8 overflow-hidden rounded-lg border border-line-2">
            <motion.div
              className="h-full bg-ink-3"
              initial={false}
              animate={{ width: `${headerShare}%` }}
              transition={{ type: 'spring', stiffness: 160, damping: 24 }}
            />
            <div className="h-full flex-1 bg-accent-soft" />
          </div>
          <div className="mt-1.5 flex justify-between gap-3 text-[12px] text-ink-3">
            <span>
              <b className="text-ink-2">{OVERHEAD} bytes</b> of headers
            </span>
            <span>
              <b className="text-ink-2">{payload.toLocaleString('en-US')} bytes</b> of your data
            </span>
          </div>
        </div>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Code                                                                */
/* ------------------------------------------------------------------ */

const TRACEROUTE = `$ traceroute example.com
traceroute to example.com (203.0.113.10), 30 hops max, 60 byte packets
 1  _gateway (192.168.1.1)  1.618 ms  1.502 ms  1.477 ms
 2  100.64.0.1 (100.64.0.1)  8.902 ms  8.874 ms  9.115 ms
 3  ae1.core1.lon.example-isp.net (198.51.100.65)  10.340 ms  10.293 ms  10.211 ms
 4  * * *
 5  ae7.edge2.lon.example-transit.net (198.51.100.142)  11.087 ms  11.010 ms  10.973 ms
 6  203.0.113.1 (203.0.113.1)  12.804 ms  12.710 ms  12.668 ms
 7  203.0.113.10 (203.0.113.10)  12.911 ms  12.874 ms  12.902 ms`;

/* ------------------------------------------------------------------ */
/* The lesson                                                          */
/* ------------------------------------------------------------------ */

export default function PacketsAndLayers() {
  return (
    <>
      <Lead>
        The internet never sends your file in one piece. It chops everything into small <b>packets</b>, usually 1,500
        bytes at most, and sends each one on its own journey. Every packet is wrapped in layers of headers, envelope
        inside envelope, and each layer answers exactly one question.
      </Lead>

      <h2>Why cut data into packets?</h2>
      <p>
        Imagine a 1 GB download holding a cable to itself until it finished. Nobody else could use that link, and one
        damaged bit near the end would mean starting over. Packets fix both problems:
      </p>
      <ul>
        <li>
          <b>Sharing.</b> Packets from thousands of conversations take turns on the same cable, so everyone makes progress
          at once.
        </li>
        <li>
          <b>Recovery.</b> If a packet is damaged or lost, only that packet, about 1.5 KB, needs to be sent again.
        </li>
        <li>
          <b>Freedom of route.</b> Every packet carries its own destination address, so routers can handle each one
          separately, even steering around a broken link mid-download.
        </li>
      </ul>

      <h2>Envelopes inside envelopes</h2>
      <p>
        Each packet is built in layers. Your browser writes the message; then each layer below wraps it in its own{' '}
        <Term def="A few bytes of bookkeeping stuck on the front of the data: addresses, numbers and flags that one layer of the network needs.">
          header
        </Term>{' '}
        without looking at what is inside. This wrapping is called <i>encapsulation</i>. Step through it:
      </p>

      <Encapsulation />

      <p>Each wrapper answers one question, and only that one:</p>
      <ul>
        <li>
          <b>TCP: which program?</b> A{' '}
          <Term def="A number from 0 to 65535 that picks one program on a computer. Web servers listen on 80 (HTTP) and 443 (HTTPS), SSH on 22, PostgreSQL on 5432.">
            port
          </Term>{' '}
          picks the app on each end: 80 for plain HTTP, 443 for HTTPS, 22 for SSH.
        </li>
        <li>
          <b>IP: which computer?</b> The IP address gets the packet across the whole internet, through any number of
          networks.
        </li>
        <li>
          <b>Ethernet or Wi-Fi: which device on this wire?</b> A{' '}
          <Term def="Media Access Control address: a 48-bit hardware address burned into every network card, written like 3c:22:fb:9a:41:07. It only means something on the local network.">
            MAC address
          </Term>{' '}
          gets the frame to the very next box, and no further.
        </li>
      </ul>
      <p>
        We used plain HTTP on port 80 here so you can read the data. With HTTPS, TLS encrypts the data first, adding one
        more wrapper between TCP and HTTP. The TLS lesson opens that one up.
      </p>

      <h2>What changes at each hop?</h2>
      <p>
        A packet rarely reaches its destination in one step. It is passed along a chain of{' '}
        <Term def="A device that connects networks together and forwards each packet one step closer to its destination address.">
          routers
        </Term>
        , typically 10 to 20 of them, and something surprising happens at every one.
      </p>

      <Hops />

      <p>
        This is one of the most useful ideas in networking: <b>IP addresses are for the whole journey; MAC addresses are
        for one hop.</b> A router reads only the IP header to choose the next hop, then rebuilds the outer frame for that
        link. It also lowers a counter called the{' '}
        <Term def="Time to live: a number in every IP packet that each router lowers by one. A packet that reaches zero is dropped, so packets caught in a loop can’t circle forever.">
          TTL
        </Term>{' '}
        by one, so a packet stuck in a loop eventually dies.
      </p>
      <p>
        Your home router does one extra job: it swaps your private address, 192.168.1.23, for its own public one so
        replies can find their way back. That trick, NAT, is in the next lesson.
      </p>

      <Analogy title="A parcel and the vans that carry it">
        The IP packet is a parcel with the destination address written on it. The frame is the van carrying it between
        two depots. At every depot the parcel moves to a different van, but the address on the parcel never changes.
      </Analogy>

      <p>
        You can see the routers on your own path. <code>traceroute</code> sends packets with a TTL of 1, then 2, then
        3, and so on. Each router that has to drop a packet because its TTL hit zero sends back a “time exceeded”
        message, and so reveals itself.
      </p>

      <CodeBlock
        lang="bash"
        title="Every router between you and a server"
        code={TRACEROUTE}
        caption="One line per router, with three round-trip times each. * * * is a router that chose not to answer, which is common and harmless."
      />

      <h2>How big is a packet?</h2>
      <p>
        Standard Ethernet carries at most 1,500 bytes per packet. This limit is called the{' '}
        <Term def="Maximum transmission unit: the largest packet a link can carry in one piece. 1,500 bytes on almost every Ethernet and Wi-Fi network.">
          MTU
        </Term>
        . The IP and TCP headers take 40 of those bytes, leaving at most 1,460 bytes of your data in each packet, and the
        Ethernet frame adds 18 more bytes around the outside. Drag the slider to see what that means for real files.
      </p>

      <PacketCounter />

      <p>
        Headers cost under 4% of the bytes: a fair price for being able to share links, route around trouble and recover
        from losses. Inside data centres, networks often raise the MTU to 9,000 bytes, called <i>jumbo frames</i>, which
        cuts the packet count about six-fold.
      </p>

      <Warning title="VPNs make packets smaller">
        A VPN wraps every packet in yet another envelope, so less room is left inside the 1,500 bytes. If a full-size
        packet gets dropped and the “too big” error never makes it back to the sender, small requests work but large
        downloads hang forever. When “SSH works but big pages stall” over a VPN, suspect the MTU. On Linux,{' '}
        <code>ping -M do -s 1472 1.1.1.1</code> tests whether a full 1,500-byte packet gets through (1,472 bytes of data
        plus 28 bytes of headers).
      </Warning>

      <Deeper title="Seven layers or four?">
        <p>
          Textbooks teach the <b>OSI model</b>, with seven layers. The internet actually runs on the simpler TCP/IP model,
          but the OSI numbers stuck as everyday jargon:
        </p>
        <Table
          head={['Layer', 'Name', 'Examples']}
          rows={[
            ['7', 'Application', 'HTTP, DNS, SSH'],
            ['5–6', 'Session, presentation', 'Rarely separate in practice; TLS sits roughly here'],
            ['4', 'Transport', 'TCP, UDP'],
            ['3', 'Network', 'IP'],
            ['2', 'Data link', 'Ethernet, Wi-Fi'],
            ['1', 'Physical', 'Copper, fibre, radio'],
          ]}
        />
        <p>
          So an “L4 load balancer” looks at addresses and ports, while an “L7 load balancer” understands HTTP itself, and
          a “layer 2 network” is one where devices reach each other by MAC address, without a router in between.
        </p>
      </Deeper>

      <Quiz
        question="A packet travels from your laptop to a server twelve routers away. What changes at every single hop?"
        options={[
          'The destination IP address',
          'The frame around the packet, with new MAC addresses',
          'The destination port',
          'The data inside',
        ]}
        answer={1}
        explain="Each router throws away the old frame and builds a new one addressed to the next device. The IP packet inside keeps its destination address the whole way; only its TTL counts down."
      />

      <Takeaways
        items={[
          <>
            Data travels as <b>packets</b> of at most about 1,500 bytes, so a big file becomes thousands of independent
            pieces.
          </>,
          <>
            Each layer adds its own header: <b>TCP</b> adds ports, <b>IP</b> adds addresses, <b>Ethernet or Wi-Fi</b>{' '}
            adds MAC addresses for one hop.
          </>,
          <>
            Routers <b>swap the frame at every hop but keep the IP packet</b>, using its destination address to pick the
            next step.
          </>,
        ]}
      />
    </>
  );
}
