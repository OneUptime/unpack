import React, { useState } from 'react';
import { House, Laptop, Monitor, Printer, Router, Server } from 'lucide-react';
import {
  Arrow,
  Button,
  Cells,
  Chip,
  CodeBlock,
  Controls,
  Deeper,
  Figure,
  Group,
  InProduction,
  KV,
  Lead,
  Node,
  Note,
  Quiz,
  Row,
  SceneLabel,
  Segmented,
  Slider,
  Stat,
  Table,
  Takeaways,
  Term,
  Warning,
  type Tone,
} from '../../../learn';

/* ------------------------------------------------------------------ */
/* IPv4 helpers                                                        */
/* ------------------------------------------------------------------ */

function parseIp(s: string): number | null {
  const m = s.trim().match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (!m) return null;
  const parts = m.slice(1).map(Number);
  if (parts.some((p) => p > 255)) return null;
  return ((parts[0] << 24) | (parts[1] << 16) | (parts[2] << 8) | parts[3]) >>> 0;
}

function ipToString(n: number) {
  return [24, 16, 8, 0].map((s) => (n >>> s) & 255).join('.');
}

function maskOf(prefix: number) {
  return prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
}

function bitsOf(n: number) {
  return Array.from({ length: 32 }, (_, i) => (n >>> (31 - i)) & 1);
}

function inRange(ip: number, base: string, prefix: number) {
  const b = parseIp(base)!;
  const m = maskOf(prefix);
  return ((ip & m) >>> 0) === ((b & m) >>> 0);
}

function classify(ip: number): { label: string; tone: Tone } {
  if (inRange(ip, '10.0.0.0', 8) || inRange(ip, '172.16.0.0', 12) || inRange(ip, '192.168.0.0', 16))
    return { label: 'private range', tone: 'info' };
  if (inRange(ip, '100.64.0.0', 10)) return { label: 'shared range (carrier NAT)', tone: 'info' };
  if (inRange(ip, '127.0.0.0', 8)) return { label: 'loopback: this machine', tone: 'warn' };
  if (inRange(ip, '169.254.0.0', 16)) return { label: 'link-local: no DHCP answer', tone: 'warn' };
  if (inRange(ip, '192.0.2.0', 24) || inRange(ip, '198.51.100.0', 24) || inRange(ip, '203.0.113.0', 24))
    return { label: 'reserved for examples', tone: 'neutral' };
  if (inRange(ip, '224.0.0.0', 4)) return { label: 'multicast', tone: 'warn' };
  if (inRange(ip, '240.0.0.0', 4)) return { label: 'reserved', tone: 'warn' };
  if (inRange(ip, '0.0.0.0', 8)) return { label: 'reserved', tone: 'warn' };
  return { label: 'public address', tone: 'accent' };
}

/* ------------------------------------------------------------------ */
/* The bits picture, shared by the first two figures                   */
/* ------------------------------------------------------------------ */

function OctetRows({
  value,
  prefix,
  showBits = true,
  showSplit = true,
  dividerAfterRow,
  showDivider = true,
}: {
  value: number;
  prefix: number;
  showBits?: boolean;
  showSplit?: boolean;
  /** Draw a dashed "/n" line under this row (for octet-aligned prefixes). */
  dividerAfterRow?: number;
  /** The divider keeps its space while hidden, so the scene doesn't jump. */
  showDivider?: boolean;
}) {
  const bits = bitsOf(value);
  return (
    <div className="inline-grid gap-1.5">
      {[0, 1, 2, 3].map((row) => (
        <React.Fragment key={row}>
          <div className="flex items-center gap-3">
            <span className="tabular w-10 text-right font-mono text-[17px] font-semibold text-ink">
              {(value >>> (24 - row * 8)) & 255}
            </span>
            <Cells
              cols={8}
              size={26}
              items={bits.slice(row * 8, row * 8 + 8).map((b, j) => {
                const index = row * 8 + j;
                return {
                  key: `b${index}`,
                  label: showBits ? b : '',
                  empty: !showBits,
                  tone: showSplit ? (index < prefix ? 'accent' : 'info') : 'neutral',
                };
              })}
            />
          </div>
          {dividerAfterRow === row && (
            <div
              className={`flex items-center gap-2 py-0.5 pl-[52px] transition-opacity duration-300 ${showDivider ? '' : 'opacity-0'}`}
            >
              <span className="h-0 flex-1 border-t-[1.5px] border-dashed border-accent" />
              <Chip tone="accent" solid>
                /{prefix}
              </Chip>
            </div>
          )}
        </React.Fragment>
      ))}
    </div>
  );
}

function BitsLegend() {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[12px] text-ink-3">
      <span className="inline-flex items-center gap-1.5">
        <span className="size-3 rounded-[4px] border border-accent-line bg-accent-soft" /> network bits
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span className="size-3 rounded-[4px] border border-info-line bg-info-soft" /> device bits
      </span>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 1: four numbers, 32 bits                                     */
/* ------------------------------------------------------------------ */

const HOME = parseIp('192.168.1.23')!;

const bitsSteps = [
  <>
    An IPv4 address is four numbers from 0 to 255, separated by dots: <b>192.168.1.23</b>.
  </>,
  <>
    Each number is one <b>byte</b>: 8 bits. 192 is 11000000, 168 is 10101000, 1 is 00000001 and 23 is 00010111.
  </>,
  <>
    So an address is really one <b>32-bit number</b>. That allows 2³², about 4.3 billion addresses, and the world ran
    out of fresh ones in the 2010s.
  </>,
  <>
    <b>/24</b> draws a line after the first 24 bits. Bits before the line name the <b>network</b> (192.168.1); bits
    after it name the <b>device</b> (23).
  </>,
  <>
    Every device on this network shares those first 24 bits. The 8 device bits allow <b>256 addresses</b>, from
    192.168.1.0 to 192.168.1.255.
  </>,
];

function AddressBits() {
  return (
    <Figure title="Four numbers, 32 bits" steps={bitsSteps}>
      {(step) => (
        <div className="flex flex-col items-center gap-6">
          <div className="font-mono text-[28px] font-semibold tracking-[-0.02em] text-ink sm:text-[34px]">
            192.168.1.23
            <span className={`transition-opacity duration-300 ${step >= 3 ? 'text-accent' : 'opacity-0'}`}>/24</span>
          </div>
          <OctetRows
            value={HOME}
            prefix={24}
            showBits={step >= 1}
            showSplit={step >= 3}
            dividerAfterRow={2}
            showDivider={step >= 3}
          />
          <div className={`flex flex-col items-center gap-3 ${step >= 2 ? '' : 'invisible'}`}>
            <div className={step >= 3 ? '' : 'invisible'}>
              <BitsLegend />
            </div>
            <SceneLabel className="!mt-0">
              {step >= 4 ? (
                <>
                  Device bits from 00000000 to 11111111: <b>192.168.1.0 – 192.168.1.255</b>
                </>
              ) : step === 3 ? (
                <>
                  <b>24</b> network bits + <b>8</b> device bits = 32
                </>
              ) : (
                <>
                  8 + 8 + 8 + 8 = <b>32 bits</b>, so 2³² = 4,294,967,296 possible addresses
                </>
              )}
            </SceneLabel>
          </div>
        </div>
      )}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 2: the subnet calculator                                     */
/* ------------------------------------------------------------------ */

const PRESETS = [
  { label: 'Home', value: '192.168.1.23/24' },
  { label: 'Cloud network', value: '10.0.0.0/16' },
  { label: 'AWS subnet', value: '172.31.32.0/20' },
  { label: 'One host', value: '8.8.8.8/32' },
];

const PREFIX_HINT: Record<number, string> = {
  8: 'Enormous: all of 10.x.x.x is one /8',
  16: 'A typical cloud network (VPC)',
  20: 'The size of AWS’s default subnets',
  24: 'A typical home or office network',
  30: 'Old-style link between two routers',
  31: 'A link between exactly two routers',
  32: 'Exactly one address',
};

/** "10.0.0.1" or "10.0.0.1/16" (prefix 8–32). */
function parseInput(raw: string): { ip: number; prefix?: number } | null {
  const [addr, len, ...rest] = raw.trim().split('/');
  if (rest.length > 0) return null;
  const ip = parseIp(addr);
  if (ip === null) return null;
  if (len === undefined) return { ip };
  const n = Number(len);
  if (len === '' || !Number.isInteger(n) || n < 8 || n > 32) return null;
  return { ip, prefix: n };
}

function SubnetLab() {
  const [text, setText] = useState('192.168.1.23/24');
  const [ip, setIp] = useState(HOME);
  const [prefix, setPrefix] = useState(24);
  const valid = parseInput(text) !== null;

  const onText = (raw: string) => {
    setText(raw);
    const parsed = parseInput(raw);
    if (!parsed) return;
    setIp(parsed.ip);
    if (parsed.prefix !== undefined) setPrefix(parsed.prefix);
  };

  const onPrefix = (p: number) => {
    setPrefix(p);
    // Keep a typed "/n" in step with the slider.
    setText((t) => (t.includes('/') && parseInput(t) ? `${t.split('/')[0]}/${p}` : t));
  };

  const mask = maskOf(prefix);
  const network = (ip & mask) >>> 0;
  const broadcast = (network | (~mask >>> 0)) >>> 0;
  const total = 2 ** (32 - prefix);
  const usable = prefix === 32 ? 1 : prefix === 31 ? 2 : total - 2;
  const first = prefix >= 31 ? network : network + 1;
  const last = prefix >= 31 ? broadcast : broadcast - 1;
  const kind = classify(ip);

  const rows: [React.ReactNode, React.ReactNode][] = [
    ['network', `${ipToString(network)}/${prefix}`],
    ['mask', ipToString(mask)],
    ['first device', ipToString(first)],
    ['last device', ipToString(last)],
    ['broadcast', prefix >= 31 ? 'none (too small)' : ipToString(broadcast)],
  ];

  return (
    <Figure
      title="Subnet calculator: slide the line"
      kind="play"
      onReset={() => onText('192.168.1.23/24')}
      controls={
        <Controls>
          <label className="flex min-w-[200px] flex-1 flex-col gap-1.5">
            <span className="text-[13px] font-medium text-ink-2">Any IPv4 address</span>
            <input
              value={text}
              onChange={(e) => onText(e.target.value)}
              spellCheck={false}
              autoComplete="off"
              inputMode="decimal"
              aria-invalid={!valid}
              className={[
                'h-9 rounded-full border bg-surface px-4 font-mono text-[13.5px] text-ink outline-none transition',
                valid ? 'border-line-2 focus:border-accent-line' : 'border-bad-line',
              ].join(' ')}
            />
            <span className={`text-[12px] ${valid ? 'text-ink-3' : 'text-bad'}`}>
              {valid ? 'Type an address, or one with /prefix' : 'Four numbers from 0 to 255, like 10.0.0.1'}
            </span>
          </label>
          <Slider
            label="Network bits"
            value={prefix}
            min={8}
            max={32}
            onChange={onPrefix}
            format={(v) => `/${v}`}
            hint={PREFIX_HINT[prefix] ?? `${total.toLocaleString('en-US')} addresses`}
          />
          <div className="flex flex-wrap gap-1.5">
            {PRESETS.map((p) => (
              <Button key={p.value} size="sm" variant="secondary" onClick={() => onText(p.value)}>
                {p.label}
              </Button>
            ))}
          </div>
        </Controls>
      }
    >
      <div className="mx-auto grid max-w-[760px] items-center gap-8 md:grid-cols-[auto_minmax(0,1fr)]">
        <div className="flex flex-col items-center gap-3">
          <OctetRows value={ip} prefix={prefix} />
          <BitsLegend />
        </div>
        <div className="grid gap-5">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <Stat
              size="lg"
              tone="accent"
              value={usable.toLocaleString('en-US')}
              label={prefix === 32 ? 'device: just this one' : prefix === 31 ? 'devices: both addresses usable' : `devices (of ${total.toLocaleString('en-US')} addresses)`}
            />
            <Chip tone={kind.tone}>{kind.label}</Chip>
          </div>
          <KV rows={rows} highlight={[0]} />
        </div>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 3: next door, or via the gateway?                            */
/* ------------------------------------------------------------------ */

const MY_IP = HOME;
const MY_MASK = maskOf(24);
const MY_NET = (MY_IP & MY_MASK) >>> 0;

const DESTINATIONS = [
  { key: 'printer', label: 'Printer', ip: '192.168.1.40', icon: Printer },
  { key: 'office', label: 'Office PC', ip: '192.168.2.15', icon: Monitor },
  { key: 'web', label: 'Web server', ip: '203.0.113.10', icon: Server },
] as const;

type DestKey = (typeof DESTINATIONS)[number]['key'];

function GatewayLab() {
  const [key, setKey] = useState<DestKey>('printer');
  const dest = DESTINATIONS.find((d) => d.key === key)!;
  const destIp = parseIp(dest.ip)!;
  const destNet = (destIp & MY_MASK) >>> 0;
  const local = destNet === MY_NET;

  return (
    <Figure
      title="Next door, or via the gateway?"
      kind="play"
      controls={
        <Controls>
          <Segmented
            label="Send a packet to"
            size="sm"
            value={key}
            onChange={setKey}
            options={DESTINATIONS.map((d) => ({ value: d.key, label: d.label, icon: d.icon }))}
          />
        </Controls>
      }
    >
      <div className="mx-auto grid max-w-[820px] gap-8">
        <Row gap={3}>
          <Group label="Your network · 192.168.1.0/24" icon={House} active>
            <Row gap={3}>
              <Node layoutId="gw-laptop" icon={Laptop} label="Laptop" sub="192.168.1.23" size="sm" active />
              <Arrow flow active label={local ? 'direct' : 'to gateway'} />
              {local ? (
                <Node layoutId="gw-end" icon={dest.icon} label={dest.label} sub={dest.ip} size="sm" active status="ok" />
              ) : (
                <Node layoutId="gw-router" icon={Router} label="Router" sub="192.168.1.1" size="sm" active />
              )}
            </Row>
          </Group>
          {!local && (
            <>
              <Arrow flow active label="onwards" />
              <Node layoutId="gw-end" icon={dest.icon} label={dest.label} sub={dest.ip} size="sm" active status="ok" />
            </>
          )}
        </Row>

        <div className="mx-auto w-full max-w-[460px]">
          <div className="overflow-hidden rounded-xl border border-line-2 bg-surface font-mono text-[12.5px]">
            {[
              [dest.ip, 'destination'],
              ['255.255.255.0', 'AND your mask (/24)'],
              [ipToString(destNet), 'its network'],
              [ipToString(MY_NET), 'your network'],
            ].map(([v, k], i) => (
              <div
                key={k}
                className={`flex items-baseline justify-between gap-4 px-3.5 py-1.5 ${i > 0 ? 'border-t border-line' : ''} ${i >= 2 ? 'bg-surface-2/60' : ''}`}
              >
                <span className="tabular text-ink">{v}</span>
                <span className="text-ink-3">{k}</span>
              </div>
            ))}
            <div
              className={`border-t px-3.5 py-2 font-sans text-[13.5px] ${local ? 'border-ok-line bg-ok-soft text-ink' : 'border-info-line bg-info-soft text-ink'}`}
            >
              {local ? (
                <>
                  <b>Same network.</b> Send the frame straight to the {dest.label.toLowerCase()}.
                </>
              ) : (
                <>
                  <b>Different network.</b> Hand it to the default gateway, 192.168.1.1.
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Code                                                                */
/* ------------------------------------------------------------------ */

const IP_ROUTE = `$ ip route
default via 192.168.1.1 dev wlan0 proto dhcp src 192.168.1.23 metric 600
192.168.1.0/24 dev wlan0 proto kernel scope link src 192.168.1.23 metric 600`;

const IP_NEIGH = `$ ip neigh
192.168.1.1 dev wlan0 lladdr f4:92:bf:10:2e:8c REACHABLE
192.168.1.40 dev wlan0 lladdr 9c:8e:99:4a:1d:52 STALE`;

/* ------------------------------------------------------------------ */
/* The lesson                                                          */
/* ------------------------------------------------------------------ */

export default function IpAddressesAndSubnets() {
  return (
    <>
      <Lead>
        An IP address like 192.168.1.23 looks like four numbers, but to a computer it is a single 32-bit number. The /24
        written after it draws a line through those bits: everything before the line names a network, everything after
        it names one device on that network. Once you can see the line, subnets stop being mysterious.
      </Lead>

      <h2>Four numbers, 32 bits</h2>
      <p>
        Every device on a network needs an address, the way every house needs one for the post to arrive. IPv4, the
        version most of the internet still runs on, writes addresses as four numbers separated by dots. Step through
        what that really means:
      </p>

      <AddressBits />

      <p>
        The slash-number is called{' '}
        <Term def="Classless Inter-Domain Routing: writing a network as an address plus /n, where n is how many leading bits are the network part.">
          CIDR
        </Term>{' '}
        notation. A bigger number after the slash means a smaller network: a /24 holds 256 addresses, a /16 holds
        65,536 and a /8 holds over 16 million. Each step of one bit doubles or halves the size.
      </p>
      <p>
        You will also meet an older way of writing the same thing, the <b>subnet mask</b>. /24 is 255.255.255.0, which is
        simply 24 ones followed by 8 zeros, written as four numbers.
      </p>

      <h2>Slide the line</h2>
      <p>
        Type any address and move the line. The calculator shows every address that shares the same network bits. Two
        of them are special: the first, with all device bits set to 0, names the network itself, and the last, with all
        device bits set to 1, is the <i>broadcast</i> address that reaches every device at once. Neither can be given to
        a device.
      </p>

      <SubnetLab />

      <InProduction title="Plan your ranges up front">
        A cloud network starts from a range you choose, like 10.0.0.0/16 for an AWS VPC, which you then cut into subnets
        such as /20 or /24. Ranges are painful to change later and must not overlap with any network you might ever
        connect to: your office, another VPC, a partner’s network. Also note that AWS keeps five addresses in every
        subnet for itself, not two.
      </InProduction>

      <h2>Private addresses and NAT</h2>
      <p>
        There are only about 4.3 billion IPv4 addresses, far fewer than the devices that want one. So three ranges were
        set aside for anyone to use inside their own network, on the condition that they never appear on the public
        internet:
      </p>

      <Table
        head={['Private range', 'As CIDR', 'Where you see it']}
        rows={[
          ['10.0.0.0 – 10.255.255.255', '10.0.0.0/8', 'Companies, cloud networks'],
          ['172.16.0.0 – 172.31.255.255', '172.16.0.0/12', 'Docker, AWS default VPCs'],
          ['192.168.0.0 – 192.168.255.255', '192.168.0.0/16', 'Home routers'],
        ]}
      />

      <p>
        Your home router gets one public address from your internet provider. When your laptop sends a packet out, the
        router rewrites the private source address to its public one and notes which device and port the conversation
        belongs to. Replies come back to the router, which rewrites them again and passes them on. This is{' '}
        <Term def="Network address translation: a router rewrites private source addresses to its own public address on the way out, and reverses it for the replies.">
          NAT
        </Term>
        , and it is why a whole household, or a whole office, can share one public address.
      </p>

      <h2>Next door or far away?</h2>
      <p>
        Every time your computer sends a packet, it makes one decision. It takes the destination address, keeps only
        the network bits (using its own mask) and compares the result with its own network. If they match, the
        destination is on the same network, so it delivers the packet directly. If not, it hands the packet to its{' '}
        <Term def="The router a device sends packets to when the destination is not on its own network. Usually your home router, at an address like 192.168.1.1.">
          default gateway
        </Term>{' '}
        and lets the routers work out the rest. Pick a destination:
      </p>

      <GatewayLab />

      <p>Both rules are visible in the routing table of any Linux machine:</p>

      <CodeBlock
        lang="bash"
        title="Your machine’s two rules"
        code={IP_ROUTE}
        caption="The second line says 192.168.1.0/24 is right here on wlan0: deliver directly. The first says everything else goes via 192.168.1.1, the default gateway."
      />

      <Warning title="A wrong mask fails quietly">
        If a laptop is set to 192.168.1.23/16 on a network that is really a /24, it believes 192.168.2.15 is next door.
        It tries to deliver directly, nobody answers, and connections time out, while the internet and the printer next
        door work fine. When some nearby addresses are unreachable but everything else works, check the mask.
      </Warning>

      <Note title="And IPv6?">
        IPv6 addresses are 128 bits, written as eight groups of hex digits such as 2001:db8::8a2e:370:7334, where{' '}
        <code>::</code> stands for a run of zeros. A normal IPv6 subnet is a /64, which holds about 18 quintillion
        addresses, so every device can have a public address again without NAT. The rules you just learned stay the same:
        a prefix splits network from device, and anything off the network goes to the gateway.
      </Note>

      <Deeper title="How does the laptop find the printer’s MAC address?">
        <p>
          Knowing the printer is next door isn’t enough: the Ethernet or Wi-Fi frame needs the printer’s MAC address. So
          the laptop broadcasts an <b>ARP</b> request to every device on the network: “Who has 192.168.1.40? Tell
          192.168.1.23.” The printer replies with its MAC address, and the laptop remembers it for a while.
        </p>
        <p>
          For a far-away destination, the laptop asks for the <b>gateway’s</b> MAC address instead, because that is
          where the frame has to go. You can see the remembered answers with <code>ip neigh</code>:
        </p>
        <CodeBlock lang="bash" code={IP_NEIGH} />
      </Deeper>

      <Quiz
        question="Your laptop is 10.0.5.20/16. Which address can it reach directly, without going through the router?"
        options={['10.1.5.20', '10.0.200.7', '11.0.5.20', '172.16.5.20']}
        answer={1}
        explain="/16 means the first 16 bits, the first two numbers, name the network: 10.0. Only 10.0.200.7 starts with 10.0. The others are on different networks, so the laptop sends them to its default gateway."
      />

      <Takeaways
        items={[
          <>
            An IPv4 address is a <b>32-bit number</b> written as four bytes. <b>/n</b> says the first n bits name the
            network and the rest name the device.
          </>,
          <>
            One bit less in the prefix doubles the network: a /24 has 256 addresses, a /16 has 65,536. The first is the
            network address and the last is broadcast.
          </>,
          <>
            Same network bits as you: <b>deliver directly</b>. Anything else: <b>send it to the default gateway</b>.
            Private ranges and NAT let many devices share one public address.
          </>,
        ]}
      />
    </>
  );
}
