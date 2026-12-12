import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  AppWindow,
  Earth,
  House,
  Laptop,
  Router,
  Server,
  Shield,
  Smartphone,
  SquareTerminal,
  UserRound,
  type LucideIcon,
} from 'lucide-react';
import {
  Analogy,
  Arrow,
  Brick,
  Cells,
  Chip,
  CodeBlock,
  CodeTabs,
  Controls,
  Deeper,
  Figure,
  Group,
  InProduction,
  KV,
  Lead,
  Node,
  Quiz,
  SceneLabel,
  Segmented,
  Stat,
  Takeaways,
  Term,
  Toggle,
  Warning,
  type Tone,
} from '../../../learn';

/** A small uppercase caption above a card in a scene. */
function Caption({ children }: { children: React.ReactNode }) {
  return (
    <div className="mb-1.5 font-mono text-[10.5px] font-medium uppercase tracking-[0.06em] text-ink-3">{children}</div>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 1: socket, bind, listen, accept                              */
/* ------------------------------------------------------------------ */

const listenSteps = [
  <>
    The server asks the kernel for a socket with <code>socket()</code> and gets back a file descriptor, <b>fd 3</b>: a
    handle, like an open file, not yet tied to an address.
  </>,
  <>
    <code>bind()</code> claims an address and a port: <b>0.0.0.0:443</b>, port 443 on every address this machine has. If
    another program holds it already, bind fails: “Address already in use”.
  </>,
  <>
    <code>listen()</code> turns it into a <b>listening socket</b>. From now on the kernel answers handshakes for port 443
    by itself, even while the program is busy.
  </>,
  <>
    A laptop connects from port 51234. The <b>kernel</b> completes the handshake and parks the new connection in the{' '}
    <b>accept queue</b>. The program hasn’t done anything yet.
  </>,
  <>
    <code>accept()</code> takes it off the queue and returns a <b>new socket</b>, fd 4, just for this client. The
    listening socket stays put, waiting for the next.
  </>,
  <>
    A phone connects and gets fd 5. Both sockets use local port 443; the kernel tells them apart by the{' '}
    <b>other end’s address and port</b>.
  </>,
];

const SYSCALLS: (string | null)[] = ['socket()', 'bind(0.0.0.0, 443)', 'listen()', null, 'accept()', 'accept()'];

function listenLabel(step: number) {
  if (step === 0) return 'TCP socket · no address';
  if (step === 1) return 'bound · 0.0.0.0:443';
  return 'LISTEN · 0.0.0.0:443';
}

function SocketsScene({ step }: { step: number }) {
  const call = SYSCALLS[step];
  const queued = step === 3 ? 1 : 0;
  const conn = (at: number): 'ghost' | 'active' | 'normal' => (step < at ? 'ghost' : step === at ? 'active' : 'normal');
  const traffic = step === 3 || step === 5;
  return (
    <div className="mx-auto grid max-w-[860px] items-center gap-4 md:grid-cols-[minmax(0,0.75fr)_auto_minmax(0,1.5fr)] md:gap-5">
      <div className="grid gap-2 sm:grid-cols-2 md:grid-cols-1 md:gap-3">
        <Node
          icon={Laptop}
          label="Laptop"
          sub="198.51.100.7:51234"
          size="sm"
          active={step === 3 || step === 4}
          ghost={step < 3}
        />
        <Node icon={Smartphone} label="Phone" sub="192.0.2.44:60317" size="sm" active={step === 5} ghost={step < 5} />
      </div>

      <div className="flex justify-center">
        <div className="md:hidden">
          <Arrow dir="down" length={30} label="to port 443" flow={traffic} active={step >= 3} dashed={step < 3} />
        </div>
        <div className="hidden w-16 md:flex">
          <Arrow dir="right" label=":443" flow={traffic} active={step >= 3} dashed={step < 3} />
        </div>
      </div>

      <Group label="server · 203.0.113.10" icon={Server} dashed={false} className="w-full">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line-2 bg-surface px-3 py-2.5 shadow-xs">
          <div className="flex items-center gap-2.5">
            <span className="grid size-7 place-items-center rounded-lg bg-surface-2 text-ink-2">
              <AppWindow className="size-[15px]" />
            </span>
            <div>
              <div className="text-[13px] font-semibold leading-tight text-ink">web server</div>
              <div className="font-mono text-[10.5px] text-ink-3">your program</div>
            </div>
          </div>
          <div className="flex flex-wrap gap-1">
            <Chip tone={step <= 2 ? 'accent' : 'neutral'}>fd 3</Chip>
            {step >= 4 && <Chip tone={step === 4 ? 'accent' : 'neutral'}>fd 4</Chip>}
            {step >= 5 && <Chip tone="accent">fd 5</Chip>}
          </div>
        </div>

        <div className="mt-2 flex min-h-[24px] flex-wrap items-center gap-2 px-1 font-mono text-[11px]">
          <span className="text-ink-4">calls</span>
          {call ? (
            <motion.span key={step} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
              <Chip tone="accent" solid>
                {call}
              </Chip>
            </motion.span>
          ) : (
            <span className="text-ink-4">nothing yet: the kernel did all of it</span>
          )}
        </div>

        <div className="mt-3 border-t border-dashed border-line-2 pt-3">
          <Caption>kernel · sockets</Caption>
          <div className="grid gap-1.5">
            <Brick size="sm" label={listenLabel(step)} meta="fd 3" state={step <= 2 ? 'active' : 'normal'} />
            <div className="flex items-center gap-2.5 px-2.5 py-1">
              <span className="font-mono text-[11px] text-ink-3">accept queue</span>
              <Cells
                cols={4}
                size={16}
                items={[0, 1, 2, 3].map((i) => ({ key: `q${i}`, empty: i >= queued, active: i < queued }))}
              />
            </div>
            <Brick
              size="sm"
              label={step >= 4 ? ':443 ↔ 198.51.100.7:51234' : 'no connection yet'}
              meta="fd 4"
              state={conn(4)}
            />
            <Brick size="sm" label={step >= 5 ? ':443 ↔ 192.0.2.44:60317' : 'no connection yet'} meta="fd 5" state={conn(5)} />
          </div>
        </div>
      </Group>
    </div>
  );
}

function ListenFigure() {
  return (
    <Figure title="How a server takes connections" steps={listenSteps}>
      {(step) => <SocketsScene step={step} />}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 2: NAT is a table of ports                                   */
/* ------------------------------------------------------------------ */

const natSteps = [
  <>
    Your laptop opens a connection from <b>192.168.1.23:51234</b> to a web server at <b>203.0.113.10:443</b>. A private
    address like that can’t cross the internet.
  </>,
  <>
    The router swaps in its public address, <b>198.51.100.7</b>, keeping the port if it’s free, and writes the swap down
    in its <b>NAT table</b>.
  </>,
  <>
    The reply comes back to <b>198.51.100.7:51234</b>. The table says who asked, so the router swaps the address back
    and the laptop gets its answer.
  </>,
  <>
    Now a stranger sends a SYN to <b>198.51.100.7:8080</b>. No row matches: nobody inside started this. The router can’t
    know who it’s for, so it <b>drops</b> it.
  </>,
  <>
    A <b>port forward</b> is a row you add by hand: “TCP 8080 → 192.168.1.50:8080”. Now new connections to port 8080 go
    through to your home server.
  </>,
];

type NatActor = 'laptop' | 'homesrv' | 'router' | 'web' | 'stranger';
type Flow = 'out' | 'in' | null;
type RowState = 'ghost' | 'active' | 'normal';

interface NatStep {
  title: string;
  rows: [string, string][];
  changed: number[];
  verdict?: { text: string; tone: Tone };
  active: NatActor[];
  blocked?: boolean;
  inner: Flow;
  outer: Flow;
  dyn: RowState;
  fwd: RowState;
}

const NAT_STEPS: NatStep[] = [
  {
    title: 'leaving the laptop',
    rows: [
      ['from', '192.168.1.23:51234'],
      ['to', '203.0.113.10:443'],
    ],
    changed: [],
    active: ['laptop'],
    inner: 'out',
    outer: null,
    dyn: 'ghost',
    fwd: 'ghost',
  },
  {
    title: 'after the router',
    rows: [
      ['from', '198.51.100.7:51234'],
      ['to', '203.0.113.10:443'],
    ],
    changed: [0],
    active: ['router', 'web'],
    inner: null,
    outer: 'out',
    dyn: 'active',
    fwd: 'ghost',
  },
  {
    title: 'the reply, after the router',
    rows: [
      ['from', '203.0.113.10:443'],
      ['to', '192.168.1.23:51234'],
    ],
    changed: [1],
    active: ['router', 'laptop'],
    inner: 'in',
    outer: 'in',
    dyn: 'active',
    fwd: 'ghost',
  },
  {
    title: 'a stranger’s SYN',
    rows: [
      ['from', '192.0.2.66:40112'],
      ['to', '198.51.100.7:8080'],
    ],
    changed: [],
    verdict: { text: 'no matching row: dropped', tone: 'bad' },
    active: ['stranger', 'router'],
    blocked: true,
    inner: null,
    outer: 'in',
    dyn: 'normal',
    fwd: 'ghost',
  },
  {
    title: 'the same SYN, forwarded',
    rows: [
      ['from', '192.0.2.66:40112'],
      ['to', '192.168.1.50:8080'],
    ],
    changed: [1],
    verdict: { text: 'matches the port forward', tone: 'ok' },
    active: ['router', 'homesrv'],
    inner: 'in',
    outer: 'in',
    dyn: 'normal',
    fwd: 'active',
  },
];

/** An arrow that points out (towards the internet) or in, on phones (vertical) and wider screens (horizontal). */
function FlowArrow({ flow }: { flow: Flow }) {
  const on = flow !== null;
  return (
    <>
      <div className="flex justify-center md:hidden">
        <Arrow dir={flow === 'in' ? 'up' : 'down'} length={28} flow={on} active={on} dashed={!on} both={!on} />
      </div>
      <div className="hidden w-14 self-center md:flex">
        <Arrow dir={flow === 'in' ? 'left' : 'right'} flow={on} active={on} dashed={!on} both={!on} />
      </div>
    </>
  );
}

function NatRow({ inside, outside, note, state }: { inside: string; outside: string; note: string; state: RowState }) {
  const ghost = state === 'ghost';
  return (
    <div
      className={[
        'rounded-xl border px-3 py-2 transition-colors duration-300',
        ghost ? 'border-dashed border-line-2' : state === 'active' ? 'border-accent-line bg-accent-soft' : 'border-line-2 bg-surface',
      ].join(' ')}
    >
      <div className={`flex flex-wrap items-center gap-x-1.5 font-mono text-[11.5px] ${ghost ? 'text-ink-4' : 'text-ink'}`}>
        {ghost ? (
          <span>· · ·</span>
        ) : (
          <>
            <span>{inside}</span>
            <span className="text-ink-4">↔</span>
            <span>{outside}</span>
          </>
        )}
      </div>
      <div className={`mt-0.5 text-[11.5px] leading-snug ${ghost ? 'text-ink-4' : 'text-ink-3'}`}>{ghost ? 'no row yet' : note}</div>
    </div>
  );
}

function NatFigure() {
  return (
    <Figure title="One public address, one table of ports" steps={natSteps}>
      {(step) => {
        const s = NAT_STEPS[step];
        const on = (a: NatActor) => s.active.includes(a);
        return (
          <div className="mx-auto grid max-w-[880px] gap-7">
            <div className="flex flex-col items-center gap-2 md:flex-row md:items-stretch md:justify-center">
              <Group label="home · 192.168.1.0/24" icon={House} className="w-full max-w-[300px] md:w-auto">
                <div className="grid gap-2">
                  <Node icon={Laptop} label="Laptop" sub="192.168.1.23" size="sm" active={on('laptop')} />
                  <Node icon={Server} label="Home server" sub="192.168.1.50" size="sm" active={on('homesrv')} />
                </div>
              </Group>
              <FlowArrow flow={s.inner} />
              <div className="flex items-center">
                <Node
                  icon={Router}
                  label="Home router"
                  sub="public 198.51.100.7"
                  size="sm"
                  stacked
                  tone={s.blocked ? 'bad' : 'neutral'}
                  active={on('router')}
                />
              </div>
              <FlowArrow flow={s.outer} />
              <Group label="internet" icon={Earth} className="w-full max-w-[300px] md:w-auto">
                <div className="grid gap-2">
                  <Node icon={Server} label="Web server" sub="203.0.113.10" size="sm" active={on('web')} />
                  <Node icon={UserRound} label="Stranger" sub="192.0.2.66" size="sm" active={on('stranger')} />
                </div>
              </Group>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div className="min-w-0">
                <Caption>packet · {s.title}</Caption>
                <KV rows={s.rows} highlight={s.changed} />
                <div className="mt-2 min-h-[22px]">
                  {s.verdict && <Chip tone={s.verdict.tone}>{s.verdict.text}</Chip>}
                </div>
              </div>
              <div className="min-w-0">
                <Caption>the router’s NAT table</Caption>
                <div className="grid gap-1.5">
                  <NatRow
                    inside="192.168.1.23:51234"
                    outside="198.51.100.7:51234"
                    note="with 203.0.113.10:443 · added by a packet going out"
                    state={s.dyn}
                  />
                  <NatRow
                    inside="192.168.1.50:8080"
                    outside="198.51.100.7:8080"
                    note="from anyone · a port forward you added"
                    state={s.fwd}
                  />
                </div>
              </div>
            </div>
          </div>
        );
      }}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 3: find the closed gate                                      */
/* ------------------------------------------------------------------ */

type Who = 'local' | 'lan' | 'internet';
type Bind = 'loopback' | 'all' | 'none';
type Fw = 'allow' | 'drop' | 'reject';
type Gate = 'pass' | 'skip' | 'block' | 'idle';
type Result = 'ok' | 'refused' | 'timeout';

const CLIENTS: Record<Who, { icon: LucideIcon; label: string; sub: string; target: string; rtt: string }> = {
  local: { icon: SquareTerminal, label: 'On the server', sub: 'from 127.0.0.1', target: '127.0.0.1', rtt: 'well under 1 ms' },
  lan: { icon: Laptop, label: 'Your laptop', sub: 'from 192.168.1.23', target: '192.168.1.50', rtt: 'about 2 ms' },
  internet: { icon: UserRound, label: 'A friend, online', sub: 'from 192.0.2.66', target: '198.51.100.7', rtt: 'about 30 ms' },
};

interface Verdict {
  router: Gate;
  firewall: Gate;
  socket: Gate;
  result: Result;
  /** Index of the node where the SYN stops: 1 router, 2 firewall, 3 api, 4 = it got through. */
  stop: number;
}

function evaluate(who: Who, bind: Bind, fw: Fw, fwd: boolean): Verdict {
  const router: Gate = who !== 'internet' ? 'skip' : fwd ? 'pass' : 'block';
  if (router === 'block') return { router, firewall: 'idle', socket: 'idle', result: 'timeout', stop: 1 };
  const firewall: Gate = who === 'local' ? 'skip' : fw === 'allow' ? 'pass' : 'block';
  if (firewall === 'block') return { router, firewall, socket: 'idle', result: fw === 'drop' ? 'timeout' : 'refused', stop: 2 };
  const listening = bind === 'all' || (bind === 'loopback' && who === 'local');
  return listening
    ? { router, firewall, socket: 'pass', result: 'ok', stop: 4 }
    : { router, firewall, socket: 'block', result: 'refused', stop: 3 };
}

const RESULT: Record<Result, { word: string; tone: Tone; cls: string }> = {
  ok: { word: 'connected', tone: 'ok', cls: 'text-ok' },
  refused: { word: 'refused', tone: 'bad', cls: 'text-bad' },
  timeout: { word: 'timed out', tone: 'warn', cls: 'text-warn' },
};

function ncOutput(target: string, result: Result) {
  if (result === 'ok') return `Connection to ${target} 8080 port [tcp/http-alt] succeeded!`;
  if (result === 'refused') return `nc: connect to ${target} port 8080 (tcp) failed: Connection refused`;
  return `nc: connect to ${target} port 8080 (tcp) timed out: Operation now in progress`;
}

function diagnosis(who: Who, bind: Bind, fw: Fw, v: Verdict): React.ReactNode {
  if (v.stop === 1) {
    return (
      <>
        The router has no NAT row and no port forward for 8080, so it can’t tell which device the SYN is for. It{' '}
        <b>drops</b> it, and the client waits in silence.
      </>
    );
  }
  if (v.stop === 2) {
    return fw === 'drop' ? (
      <>
        The firewall <b>drops</b> the SYN without a word. The client retries, hears nothing, and gives up when its 5-second
        timeout runs out.
      </>
    ) : (
      <>
        The firewall <b>rejects</b> the SYN with an immediate reset. To the client, that looks exactly like nothing
        listening.
      </>
    );
  }
  if (v.stop === 3) {
    return bind === 'none' ? (
      <>
        The SYN got through, but <b>no program listens</b> on port 8080, so the kernel answers it with a reset at once.
      </>
    ) : (
      <>
        api listens on <b>127.0.0.1</b> only. A SYN for 192.168.1.50:8080 finds no listening socket, so the kernel sends a
        reset. It works on the server and is refused everywhere else.
      </>
    );
  }
  if (who === 'local') {
    return (
      <>
        Loopback traffic never leaves the machine: no router on the way, and firewalls normally let it in. A socket on
        127.0.0.1 or 0.0.0.0 answers.
      </>
    );
  }
  if (who === 'lan') {
    return (
      <>
        Same network, so no router in the way. The firewall allows 8080 and api listens on every address:{' '}
        <b>connected</b>.
      </>
    );
  }
  return (
    <>
      The port forward sends the SYN to 192.168.1.50, the firewall allows it and api listens on every address:{' '}
      <b>connected from anywhere</b>.
    </>
  );
}

function GateNode({ icon, label, sub, gate }: { icon: LucideIcon; label: string; sub: string; gate: Gate }) {
  const tone: Tone = gate === 'pass' ? 'ok' : gate === 'block' ? 'bad' : 'neutral';
  return (
    <Node
      icon={icon}
      label={label}
      sub={sub}
      size="sm"
      tone={tone}
      active={gate === 'block'}
      ghost={gate === 'skip'}
      dim={gate === 'idle'}
      className="w-full max-w-[260px] lg:w-auto"
    />
  );
}

/** Points down on phones and tablets, where the path is a column, and right on wide screens. */
function PathArrow({ on }: { on: boolean }) {
  return (
    <>
      <div className="flex justify-center lg:hidden">
        <Arrow dir="down" length={22} flow={on} active={on} dashed={!on} />
      </div>
      <div className="hidden w-12 self-center lg:flex">
        <Arrow dir="right" flow={on} active={on} dashed={!on} />
      </div>
    </>
  );
}

const GATES_START = { who: 'lan' as Who, bind: 'loopback' as Bind, fw: 'allow' as Fw, fwd: false };

function GatesLab() {
  const [who, setWho] = useState<Who>(GATES_START.who);
  const [bind, setBind] = useState<Bind>(GATES_START.bind);
  const [fw, setFw] = useState<Fw>(GATES_START.fw);
  const [fwd, setFwd] = useState(GATES_START.fwd);
  const v = evaluate(who, bind, fw, fwd);
  const client = CLIENTS[who];
  const r = RESULT[v.result];
  const reached = (i: number) => i + 1 <= v.stop;

  const routerSub = who === 'internet' ? (fwd ? 'forwards 8080 → .50' : 'no port forward') : 'not on this path';
  const firewallSub = who === 'local' ? 'lets loopback in' : `${fw} port 8080`;
  const apiSub = bind === 'none' ? 'not running' : bind === 'all' ? '0.0.0.0:8080' : '127.0.0.1:8080';

  return (
    <Figure
      title="Why can’t they connect? Find the closed gate"
      kind="sim"
      onReset={() => {
        setWho(GATES_START.who);
        setBind(GATES_START.bind);
        setFw(GATES_START.fw);
        setFwd(GATES_START.fwd);
      }}
      controls={
        <Controls>
          <Segmented
            size="sm"
            label="Who connects?"
            value={who}
            onChange={setWho}
            options={[
              { value: 'local', label: 'This server' },
              { value: 'lan', label: 'Same network' },
              { value: 'internet', label: 'Internet' },
            ]}
          />
          <Segmented
            size="sm"
            label="api listens on"
            value={bind}
            onChange={setBind}
            options={[
              { value: 'loopback', label: '127.0.0.1' },
              { value: 'all', label: '0.0.0.0' },
              { value: 'none', label: 'not running' },
            ]}
          />
          <Segmented
            size="sm"
            label="Server firewall, port 8080"
            value={fw}
            onChange={setFw}
            options={[
              { value: 'allow', label: 'allow' },
              { value: 'drop', label: 'drop' },
              { value: 'reject', label: 'reject' },
            ]}
          />
          <Toggle label="Router forwards port 8080" checked={fwd} onChange={setFwd} />
        </Controls>
      }
    >
      <div className="mx-auto grid max-w-[900px] gap-7">
        <div className="flex flex-col items-center gap-1.5 lg:flex-row lg:justify-center lg:gap-2">
          <Node
            icon={client.icon}
            label={client.label}
            sub={client.sub}
            size="sm"
            active
            className="w-full max-w-[260px] lg:w-auto"
          />
          <PathArrow on={reached(0)} />
          <GateNode icon={Router} label="Home router" sub={routerSub} gate={v.router} />
          <PathArrow on={reached(1)} />
          <GateNode icon={Shield} label="Server firewall" sub={firewallSub} gate={v.firewall} />
          <PathArrow on={reached(2)} />
          <GateNode icon={AppWindow} label="api" sub={apiSub} gate={v.socket} />
        </div>

        <div className="grid items-center gap-4 sm:grid-cols-[minmax(150px,auto)_minmax(0,1fr)] sm:gap-6">
          <Stat
            value={r.word}
            tone={r.tone}
            label={v.result === 'timeout' ? 'no answer: nc gave up after 5 s' : `answered in ${client.rtt}`}
          />
          <div className="min-w-0 rounded-xl border border-line-2 bg-surface px-3.5 py-3 font-mono text-[12px] leading-relaxed shadow-xs">
            <div className="text-ink-3 [overflow-wrap:anywhere]">$ nc -zv -w 5 {client.target} 8080</div>
            <div className={`[overflow-wrap:anywhere] ${r.cls}`}>{ncOutput(client.target, v.result)}</div>
          </div>
        </div>
      </div>
      <SceneLabel className="mx-auto min-h-[3.2em] max-w-[640px]">{diagnosis(who, bind, fw, v)}</SceneLabel>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Code                                                                */
/* ------------------------------------------------------------------ */

const SS_ESTAB = `$ ss -tn state established '( sport = :443 )'
Recv-Q Send-Q    Local Address:Port      Peer Address:Port Process
0      0          203.0.113.10:443      198.51.100.7:51234
0      0          203.0.113.10:443      198.51.100.7:51240
0      0          203.0.113.10:443        192.0.2.44:60317`;

const SS_LISTEN = `$ sudo ss -tlnp
State  Recv-Q Send-Q Local Address:Port Peer Address:Port Process
LISTEN 0      128          0.0.0.0:22        0.0.0.0:*     users:(("sshd",pid=842,fd=3))
LISTEN 0      511          0.0.0.0:443       0.0.0.0:*     users:(("nginx",pid=1023,fd=7),("nginx",pid=1022,fd=7),("nginx",pid=1021,fd=7))
LISTEN 0      4096       127.0.0.1:8080      0.0.0.0:*     users:(("api",pid=2318,fd=9))
LISTEN 0      200        127.0.0.1:5432      0.0.0.0:*     users:(("postgres",pid=990,fd=6))
LISTEN 0      128             [::]:22           [::]:*     users:(("sshd",pid=842,fd=4))`;

const UFW_SETUP = `sudo ufw default deny incoming
sudo ufw default allow outgoing
sudo ufw allow 22/tcp      # SSH first, or turning the firewall on locks you out
sudo ufw allow 443/tcp
sudo ufw enable`;

const UFW_STATUS = `$ sudo ufw status verbose
Status: active
Logging: on (low)
Default: deny (incoming), allow (outgoing), disabled (routed)
New profiles: skip

To                         Action      From
--                         ------      ----
22/tcp                     ALLOW IN    Anywhere
443/tcp                    ALLOW IN    Anywhere
22/tcp (v6)                ALLOW IN    Anywhere (v6)
443/tcp (v6)               ALLOW IN    Anywhere (v6)`;

const CONNTRACK = `$ sudo conntrack -L -p tcp --dport 443
tcp      6 431999 ESTABLISHED src=192.168.1.23 dst=203.0.113.10 sport=51234 dport=443 src=203.0.113.10 dst=198.51.100.7 sport=443 dport=51234 [ASSURED] mark=0 use=1
conntrack v1.4.7 (conntrack-tools): 1 flow entries have been shown.`;

const NFT = `table inet filter {
  chain input {
    type filter hook input priority 0; policy drop;
    iif "lo" accept
    ct state established,related accept
    meta l4proto { icmp, ipv6-icmp } accept
    tcp dport { 22, 443 } accept
  }
}`;

/* ------------------------------------------------------------------ */
/* The lesson                                                          */
/* ------------------------------------------------------------------ */

export default function PortsSocketsAndFirewalls() {
  return (
    <>
      <Lead>
        An IP address gets a packet to the right machine, but two more questions decide whether a connection works: which
        program on that machine gets it, and does anything stop it on the way? Ports and sockets answer the first.
        Routers, firewalls and the address a program listens on answer the second, and between them they cause most “but
        it works on my machine” moments.
      </Lead>

      <h2>A port picks the program</h2>
      <p>
        You met ports in the packets lesson: a number from 0 to 65535 in every TCP and UDP header. The IP address picks the
        machine; the port picks the program on it. To take connections, a program has to claim a port, and it does that
        through a{' '}
        <Term def="An endpoint for network traffic that the kernel keeps for a program. The program reads and writes it through a file descriptor, just like a file.">
          socket
        </Term>
        . Watch a web server set one up, then take two connections:
      </p>

      <ListenFigure />

      <p>
        So there are two kinds of socket. The <b>listening socket</b> never carries any data: it only produces new
        connections. Each <b>connected socket</b> is one conversation, named by four numbers, the{' '}
        <Term def="Source address, source port, destination address and destination port. No two TCP connections on a machine share all four.">
          4-tuple
        </Term>
        .
      </p>
      <p>
        For every packet that arrives, the kernel looks for an open connection matching all four numbers. Failing that, it
        looks for a listening socket on the destination address and port. Failing that, it sends back a reset, and a
        client trying to connect sees “Connection refused”. Here is a busy server from the inside: the same local port on
        every line, a different other end.
      </p>

      <CodeBlock lang="bash" title="one port, many connections" code={SS_ESTAB} />

      <p>
        Where do numbers like 51234 come from? For each outgoing connection, the client’s kernel picks a free{' '}
        <Term def="A short-lived port the operating system picks for the client side of a connection. Linux picks from 32768 to 60999 by default.">
          ephemeral port
        </Term>
        , from 32768–60999 on Linux. Two connections from the same laptop to the same server differ only in that number.
      </p>

      <h2>Where it listens: 127.0.0.1 or 0.0.0.0</h2>
      <p>
        The address a program gives to <code>bind()</code> matters as much as the port. A machine has several addresses: at
        least one per network interface, plus{' '}
        <Term def="127.0.0.1, an address every machine has that leads straight back to itself. Packets sent to it never leave the machine.">
          loopback
        </Term>
        . A socket only hears connections sent to the address it bound:
      </p>
      <ul>
        <li>
          <code>127.0.0.1</code>: only programs on this same machine can connect.
        </li>
        <li>
          <code>192.168.1.50</code>, one of the machine’s own addresses: only connections sent to that address.
        </li>
        <li>
          <code>0.0.0.0</code>: every IPv4 address the machine has. <code>[::]</code> is the IPv6 version, and{' '}
          <code>ss</code> shows <code>*</code> for a socket that takes both.
        </li>
      </ul>
      <p>
        <code>ss -tlnp</code> lists every listening TCP socket with its address and its program (<code>-t</code> TCP,{' '}
        <code>-l</code> listening, <code>-n</code> numbers, <code>-p</code> process):
      </p>

      <CodeBlock lang="bash" title="who is listening, and where?" code={SS_LISTEN} />

      <p>
        A sensible setup: sshd and nginx face the network, while the API and PostgreSQL listen on loopback only. nginx
        passes requests to the API, the API talks to the database, and neither can be reached from outside. Many servers
        and databases default to <code>127.0.0.1</code> for exactly this reason, so it’s the first thing to check when
        something works on the server and nowhere else.
      </p>
      <p>
        One twist: inside a container, <code>127.0.0.1</code> is the container’s own loopback. A server there must listen on{' '}
        <code>0.0.0.0</code> to be reachable from outside the container, even through a published port.
      </p>

      <h2>NAT: why nobody can call in</h2>
      <p>
        As the IP lesson showed, your home network shares one public address through NAT. Follow one connection out and
        one stranger in, and you’ll see that NAT is really a table of ports, and why it shuts out incoming connections as a
        side effect:
      </p>

      <NatFigure />

      <p>
        That’s why the server in the first figure saw the laptop as 198.51.100.7. Apart from port forwards, a row appears
        only when a packet goes out, and disappears once the conversation goes quiet. So devices behind NAT can call out
        freely, but nobody can call in. To run a server at home you need a port forward, or a tunnel that your server
        opens outwards.
      </p>
      <p>
        And if the router’s own outside address is in <code>100.64.0.0/10</code>, your provider runs a second NAT in front of
        yours, called carrier-grade NAT. No port forward at home can get past it.
      </p>

      <Analogy title="A switchboard with a careful operator">
        The public address is an office’s main phone number, and a port is an extension. When someone inside calls out, the
        operator notes who called whom, so the call back is put straight through. A cold call for an extension nobody
        mentioned goes nowhere, unless there’s a standing order: “calls for 8080 go to the server room”. That standing order
        is a port forward.
      </Analogy>

      <h2>Firewalls, and finding the closed gate</h2>
      <p>
        A{' '}
        <Term def="Software that checks each packet against rules about addresses, ports and direction, and lets it through or blocks it.">
          firewall
        </Term>{' '}
        checks packets against rules. Modern ones are <b>stateful</b>: they track connections just as NAT does, so one rule,
        “accept anything that belongs to a connection we already know”, lets every reply back in. That makes the safe
        default easy: allow outgoing, deny incoming, then open only the ports you serve. With <code>ufw</code> on Ubuntu:
      </p>

      <CodeTabs
        tabs={[
          { label: 'set it up', lang: 'bash', code: UFW_SETUP },
          { label: 'check it', lang: 'text', code: UFW_STATUS },
        ]}
      />

      <p>A firewall can turn a packet away in two ways, and the client feels the difference:</p>
      <ul>
        <li>
          <b>Drop</b>: discard it silently. The client hears nothing, retries, and eventually <b>times out</b>.
        </li>
        <li>
          <b>Reject</b>: answer at once, usually with a reset, so the client sees <b>Connection refused</b> straight away.
        </li>
      </ul>
      <p>
        Drop is usual on the internet side, since it tells a scanner nothing. Reject is kinder inside your own network,
        where a fast, clear failure beats a puzzling wait.
      </p>
      <p>
        Now put it all together. A connection must pass every gate between the client and the program, and the client’s
        error tells you which gate stopped it. Your laptop can’t reach the API on your home server. Find out why, then try
        it from the internet:
      </p>

      <GatesLab />

      <p>
        Read the symptom before you touch anything. <b>Timed out</b> means something dropped the packets: look at routers,
        port forwards and firewalls. <b>Refused</b> means something said no: usually nothing listens on that address and
        port (check <code>ss -tlnp</code>), sometimes a reject rule.
      </p>

      <Warning title="Docker can open ports your firewall blocks">
        <code>docker run -p 5432:5432</code> publishes a port by adding its own NAT rules, and those redirect the traffic
        before ufw’s rules ever see it. The database is open to the internet even though <code>ufw status</code> says deny.
        If only the host needs the port, publish it on loopback: <code>-p 127.0.0.1:5432:5432</code>.
      </Warning>

      <InProduction title="In the cloud, the firewall is in the network">
        Cloud servers sit behind a stateful firewall that the provider runs: security groups on AWS, VPC firewall rules on
        Google Cloud. They start from the same model as above: inbound blocked unless a rule allows it, outbound allowed.
        A typical setup opens 443 on the load balancer only, lets only the app servers reach the database port, and has
        the database listen on a private address. Three gates, any one of which would stop a stranger.
      </InProduction>

      <Deeper title="Inside the router: one table for NAT and the firewall">
        <p>
          On Linux, which runs many home routers and most cloud servers, NAT and stateful filtering share one kernel
          table: <b>conntrack</b>. Here is the laptop’s connection from earlier, as the router sees it. The original
          direction comes first, then the reply direction, with the router’s public address in it:
        </p>
        <CodeBlock lang="bash" code={CONNTRACK} />
        <p>
          Entries expire when idle: by default after five days for an established TCP connection on Linux, but often far
          sooner on home routers and carrier NAT, sometimes within minutes. That’s why long-lived, mostly idle connections
          send keepalives.
        </p>
        <p>
          Firewall rules read the same table. Underneath ufw and firewalld sits the kernel’s own firewall, netfilter, and
          its modern rule language is nftables. A minimal stateful ruleset drops by default, then accepts loopback, packets
          of known connections (<code>ct state</code> reads conntrack), ICMP, and new connections to SSH and HTTPS:
        </p>
        <CodeBlock lang="text" title="a minimal stateful firewall in nftables" code={NFT} />
      </Deeper>

      <Quiz
        question="curl localhost:8080 works on your server. From your laptop on the same network, nc -zv 192.168.1.50 8080 says “Connection refused” straight away. What is the most likely cause?"
        options={[
          'The router has no port forward for 8080.',
          'The app listens on 127.0.0.1, so nothing listens on 192.168.1.50:8080.',
          'A firewall is silently dropping the packets.',
          'The laptop has run out of ephemeral ports.',
        ]}
        answer={1}
        explain="Refused means the server answered with a reset: it is reachable, but no socket listens on that address and port. A server bound to 127.0.0.1 only accepts connections from the machine itself. On the same network no router is involved, and a silent drop would time out instead. Check with ss -tlnp, then bind to 0.0.0.0 (a reject rule in the firewall is the other suspect)."
      />

      <Takeaways
        items={[
          <>
            The IP address picks the machine and the <b>port</b> picks the program. A server <b>binds</b> and{' '}
            <b>listens</b>; each accepted connection gets its own socket, named by the <b>4-tuple</b>.
          </>,
          <>
            <b>Where</b> it listens decides who can reach it: <code>127.0.0.1</code> is this machine only,{' '}
            <code>0.0.0.0</code> is every address. <code>ss -tlnp</code> shows both, with the program’s name.
          </>,
          <>
            A connection must pass every gate: NAT needs a <b>port forward</b> to let strangers in, a <b>firewall</b> lets
            replies through but not strangers, and a <b>listening socket</b> must be there. Timed out: something dropped it.
            Refused: nothing listening, or a reject rule.
          </>,
        ]}
      />
    </>
  );
}
