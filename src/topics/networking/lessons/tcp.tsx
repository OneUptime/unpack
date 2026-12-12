import React, { useState } from 'react';
import { AppWindow, ArrowDown, ArrowUp, Hourglass, Laptop, Server, Timer, type LucideIcon } from 'lucide-react';
import {
  Cells,
  Chip,
  CodeBlock,
  Controls,
  Deeper,
  Figure,
  InProduction,
  Lead,
  LineChart,
  Quiz,
  Segmented,
  Sequence,
  Slider,
  Stat,
  Table,
  Takeaways,
  Term,
  type SeqActor,
  type SeqMessage,
  type Tone,
} from '../../../learn';

/* ------------------------------------------------------------------ */
/* Figure 1: the three-way handshake                                   */
/* ------------------------------------------------------------------ */

const HS_ACTORS: SeqActor[] = [
  { key: 'c', label: 'Client', sub: 'your laptop', icon: Laptop },
  { key: 's', label: 'Server', sub: 'port 443', icon: Server },
];

const HS_MESSAGES: SeqMessage[] = [
  { from: 'c', to: 's', label: 'SYN', sub: 'seq=1000' },
  { from: 's', to: 'c', label: 'SYN-ACK', sub: 'seq=5000 ack=1001', reply: true },
  { from: 'c', to: 's', label: 'ACK', sub: 'ack=5001' },
  { from: 'c', to: 's', label: 'data, 500 bytes', sub: 'seq=1001' },
  { from: 's', to: 'c', label: 'ACK', sub: 'ack=1501', reply: true },
];

const handshakeSteps = [
  <>
    The client sends <b>SYN</b> (“synchronise”) with a random starting number, here 1000: “I’d like to talk, and I’ll
    count my bytes from here.”
  </>,
  <>
    The server answers <b>SYN-ACK</b>: its own starting number, 5000, plus <code>ack=1001</code>, meaning “got your
    SYN; I expect byte 1001 next.”
  </>,
  <>
    The client confirms with <b>ACK</b>. Both sides now know the other is there and listening. That cost{' '}
    <b>one round trip</b> before any data.
  </>,
  <>
    Data flows. The client sends 500 bytes numbered <b>1001 to 1500</b>; the header carries the first one’s number.
  </>,
  <>
    The server replies <code>ack=1501</code>: “I have everything up to 1500.” An ack always names the{' '}
    <b>next byte expected</b>.
  </>,
];

function Handshake() {
  return (
    <Figure title="The three-way handshake" steps={handshakeSteps}>
      {(step) => (
        <div className="mx-auto max-w-[520px]">
          <Sequence actors={HS_ACTORS} messages={HS_MESSAGES} step={step} rowHeight={54} />
        </div>
      )}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 2: a lost packet, found and resent                           */
/* ------------------------------------------------------------------ */

type LossCase = 'middle' | 'tail';

const N = 8;
const PACKETS = Array.from({ length: N }, (_, i) => i + 1);
const LOST: Record<LossCase, number> = { middle: 3, tail: N };

const LOSS_STEPS: Record<LossCase, React.ReactNode[]> = {
  middle: [
    <>
      The sender sends packets <b>1 to 8</b> in a burst, without waiting for replies. On the way, a busy router drops{' '}
      <b>packet 3</b>.
    </>,
    <>
      1 and 2 go straight to the app. 4 to 8 arrive too, but must <b>wait in a buffer</b>: TCP hands over data only in
      order.
    </>,
    <>
      Every packet after the gap makes the receiver repeat <code>ack 3</code>: “I still need 3.” The repeats tell the
      sender exactly what went missing.
    </>,
    <>
      So the sender resends 3 at once, without waiting for any timer. This is <b>fast retransmit</b>, and it costs about
      one round trip.
    </>,
    <>
      3 fills the gap. The receiver hands <b>3 to 8</b> to the app in one go and replies <code>ack 9</code>: everything
      has arrived.
    </>,
  ],
  tail: [
    <>
      The sender sends packets <b>1 to 8</b> in a burst, without waiting for replies. On the way, a busy router drops{' '}
      <b>packet 8</b>, the last one.
    </>,
    <>1 to 7 arrive in order and go straight to the app. Nothing is held back, and nothing looks wrong yet.</>,
    <>
      No packet comes after 8, so there are no repeated acks to raise the alarm. The sender can only{' '}
      <b>wait for a timer</b>.
    </>,
    <>
      The timer is set to several round trips, so that it rarely fires by mistake. When it does fire, the sender
      resends 8.
    </>,
    <>
      8 arrives and the receiver replies <code>ack 9</code>. The same single loss cost several round trips, not one:{' '}
      <b>losing the last packet is slowest</b>.
    </>,
  ],
};

function Track({ icon: Icon, label, children }: { icon: LucideIcon; label: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-1.5">
      <div className="flex items-center gap-1.5 font-mono text-[10.5px] uppercase tracking-[0.06em] text-ink-3">
        <Icon className="size-3.5" strokeWidth={2} /> {label}
      </div>
      {children}
    </div>
  );
}

function LossScene({ lost, step }: { lost: number; step: number }) {
  const tail = lost === N;
  const arrived = step >= 1;
  const repaired = step >= 4;

  const sender = PACKETS.map((p) => ({
    key: `s${p}`,
    label: p,
    tone: (p === lost && step < 3 ? 'bad' : 'neutral') as Tone,
    active: p === lost && step === 3,
  }));

  const receiver = PACKETS.map((p) => {
    if (!arrived) return { key: `r${p}`, empty: true };
    if (p === lost && !repaired) return { key: `r${p}`, empty: true, label: '?' };
    return { key: `r${p}`, label: p, tone: (p > lost && !repaired ? 'warn' : 'ok') as Tone };
  });

  const app = PACKETS.map((p) => {
    const delivered = arrived && (p < lost || repaired);
    return { key: `a${p}`, label: delivered ? p : '', empty: !delivered, active: repaired && p >= lost };
  });

  let wire: React.ReactNode;
  if (step === 0) wire = <Chip icon={ArrowDown}>1 to 8, in one burst</Chip>;
  else if (step === 1) wire = <Chip icon={ArrowDown}>7 of 8 arrive</Chip>;
  else if (step === 2)
    wire = tail ? (
      <>
        <Chip tone="info" icon={ArrowUp}>
          ack 8
        </Chip>
        <Chip tone="warn" icon={Hourglass}>
          waiting for the timer…
        </Chip>
      </>
    ) : (
      <>
        <ArrowUp className="size-3.5 shrink-0 text-info" strokeWidth={2.25} />
        {[0, 1, 2, 3, 4].map((i) => (
          <Chip key={i} tone="info">
            ack 3
          </Chip>
        ))}
      </>
    );
  else if (step === 3)
    wire = (
      <>
        {tail && (
          <Chip tone="warn" icon={Timer}>
            timer fired
          </Chip>
        )}
        <Chip tone="accent" solid icon={ArrowDown}>
          {lost} again
        </Chip>
      </>
    );
  else
    wire = (
      <Chip tone="ok" icon={ArrowUp}>
        ack 9: all received
      </Chip>
    );

  return (
    <div className="mx-auto grid w-fit gap-2.5">
      <Track icon={Laptop} label="Sender">
        <Cells items={sender} cols={N} size={30} />
      </Track>
      <div className="flex h-8 items-center justify-center gap-1">{wire}</div>
      <Track icon={Server} label="Receiver’s buffer">
        <Cells items={receiver} cols={N} size={30} />
      </Track>
      <div className="flex h-7 items-center justify-center gap-1.5 text-[11.5px] text-ink-3">
        <ArrowDown className="size-3.5" strokeWidth={2} /> handed over in order only
      </div>
      <Track icon={AppWindow} label="The app has">
        <Cells items={app} cols={N} size={30} />
      </Track>
      <div className="mt-2 flex flex-wrap justify-center gap-x-4 gap-y-1.5 text-[12px] text-ink-3">
        <span className="inline-flex items-center gap-1.5">
          <span className="size-3 rounded-[4px] border border-ok-line bg-ok-soft" /> arrived in order
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="size-3 rounded-[4px] border border-warn-line bg-warn-soft" /> waiting for a gap
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="size-3 rounded-[4px] border border-dashed border-line-3" /> missing
        </span>
      </div>
    </div>
  );
}

function LossLab() {
  const [which, setWhich] = useState<LossCase>('middle');
  return (
    <Figure
      title="A lost packet, noticed and resent"
      steps={LOSS_STEPS[which]}
      controls={
        <Controls>
          <Segmented
            label="Which packet gets lost?"
            size="sm"
            value={which}
            onChange={setWhich}
            options={[
              { value: 'middle', label: 'Packet 3 (middle)' },
              { value: 'tail', label: 'Packet 8 (last)' },
            ]}
          />
        </Controls>
      }
    >
      {(step) => <LossScene lost={LOST[which]} step={step} />}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 3: the congestion window                                     */
/* ------------------------------------------------------------------ */

const ROUNDS = 40;

/** Classic slow start + "halve on loss, then +1 per round trip". A loss happens when the window reaches the limit. */
function simulateCwnd(limit: number) {
  let cwnd = 10;
  let threshold = Infinity;
  const points: number[] = [];
  const losses: number[] = [];
  for (let round = 0; round <= ROUNDS; round++) {
    points.push(cwnd);
    if (cwnd >= limit) {
      losses.push(round);
      threshold = Math.max(2, Math.floor(cwnd / 2));
      cwnd = threshold;
    } else if (cwnd < threshold) {
      cwnd = Math.min(cwnd * 2, threshold);
    } else {
      cwnd += 1;
    }
  }
  return { points, losses };
}

function CwndLab() {
  const [limit, setLimit] = useState(32);
  const { points, losses } = simulateCwnd(limit);
  const climb = limit - Math.floor(limit / 2);
  const seconds = (climb * 50) / 1000;

  return (
    <Figure
      title="Slow start, then the sawtooth"
      kind="play"
      onReset={() => setLimit(32)}
      controls={
        <Controls>
          <Slider
            label="Network limit"
            value={limit}
            min={16}
            max={64}
            step={4}
            onChange={setLimit}
            format={(v) => `${v} packets`}
            hint="How many packets the path holds before a queue overflows"
          />
        </Controls>
      }
    >
      <div className="mx-auto grid max-w-[720px] gap-6">
        <div className="grid grid-cols-2 gap-x-4 gap-y-5 sm:grid-cols-3">
          <Stat
            size="lg"
            tone="accent"
            value={`${seconds.toFixed(1)} s`}
            label="to climb back after each loss, at a 50 ms round trip"
            className="col-span-2 sm:col-span-1"
          />
          <Stat value={climb} label="round trips of +1 to get there" />
          <Stat value={losses.length} label={`losses in ${ROUNDS} round trips`} />
        </div>

        <div>
          <div className="mb-1 font-mono text-[10.5px] uppercase tracking-[0.06em] text-ink-3">Packets in flight</div>
          <LineChart
            height={200}
            yMax={90}
            yTicks={[0, 30, 60, 90]}
            legend={false}
            className="pt-6"
            series={[{ key: 'cwnd', points, tone: 'accent', area: true }]}
            threshold={{ value: limit, label: 'network limit', tone: 'warn' }}
            markers={losses.map((r) => ({ at: r / ROUNDS, label: 'loss', tone: 'bad' as Tone }))}
            band={{ from: 0, to: (losses[0] ?? ROUNDS) / ROUNDS, tone: 'info' }}
            xLabels={['0', '10', '20', '30', '40']}
          />
          <div className="mt-1 pl-10 text-center font-mono text-[10px] text-ink-4">round trips</div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[12px] text-ink-3">
          <span className="inline-flex items-center gap-1.5">
            <span className="size-3 rounded-[3px] border border-info-line bg-info-soft" /> slow start: ×2 per round trip
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-[2px] rounded-full bg-bad" /> loss: the window halves
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-[3px] w-3.5 rounded-full bg-accent" /> then +1 per round trip
          </span>
        </div>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Code                                                                */
/* ------------------------------------------------------------------ */

const NC = `$ nc -zv db.internal 5432
Connection to db.internal (10.0.3.17) 5432 port [tcp/postgresql] succeeded!

$ nc -zv db.internal 5433
nc: connect to db.internal (10.0.3.17) port 5433 (tcp) failed: Connection refused

$ nc -zv -w 5 db.internal 5432     # from a network the firewall blocks
nc: connect to db.internal (10.0.3.17) port 5432 (tcp) timed out: Operation now in progress`;

const SYSCTL = `$ sysctl net.ipv4.tcp_congestion_control
net.ipv4.tcp_congestion_control = cubic`;

/* ------------------------------------------------------------------ */
/* The lesson                                                          */
/* ------------------------------------------------------------------ */

export default function Tcp() {
  return (
    <>
      <Lead>
        IP delivers packets on a best-effort basis: some are lost, some arrive out of order, a few arrive twice. TCP turns
        that into something far easier to build on: a stream of bytes that arrives complete and in order, and that slows
        down when the network is busy. It does it all with numbers, acknowledgements and resends.
      </Lead>

      <h2>Saying hello: the three-way handshake</h2>
      <p>
        Before any data moves, TCP sets up a <b>connection</b>. The two sides swap starting numbers, so that every byte
        that follows can be counted. It takes three messages:
      </p>

      <Handshake />

      <p>
        From here on, every byte has a{' '}
        <Term def="The number TCP gives each byte it sends, counting up from the starting number agreed in the handshake.">
          sequence number
        </Term>
        , and the receiver keeps telling the sender which byte it expects next. That is the whole trick of reliability:
        number everything, confirm what arrived, resend what didn’t. The connection exists only in the memory of the two
        machines; the routers in between just see packets.
      </p>
      <p>
        The handshake also makes a handy test. When a service seems unreachable, <code>nc -zv</code> attempts a handshake
        and reports how it went, and each answer points somewhere different:
      </p>

      <CodeBlock
        lang="bash"
        title="Three ways a handshake can go"
        code={NC}
        caption="Succeeded: the handshake completed. Refused: the machine answered with a reset (RST), so it’s up but nothing listens on that port. Timed out: no answer at all, usually a firewall silently dropping the SYN."
      />

      <p>
        Closing is polite too. Each side sends <b>FIN</b> when it has nothing more to say, and the other acknowledges it.
        A side that must abandon a connection at once sends <b>RST</b> instead.
      </p>

      <h2>What happens when a packet goes missing?</h2>
      <p>
        Packets are lost all the time: a router’s queue overflows, or Wi-Fi noise garbles a frame. TCP notices because
        the acknowledgements stop moving forward. Below, the packets are numbered 1 to 8 to keep things readable; real TCP
        numbers every byte, but the idea is the same. Try both cases:
      </p>

      <LossLab />

      <p>
        In the first case, packets 4 to 8 had arrived, yet the app couldn’t have them until 3 turned up. This is{' '}
        <Term def="When one missing piece holds up everything queued behind it, even data that has already arrived.">
          head-of-line blocking
        </Term>
        , the price of TCP’s in-order promise. HTTP/3, at the end of this course, is built on UDP partly to escape it.
      </p>
      <p>
        Real TCP has one more trick. With <b>selective acknowledgements</b> (SACK), the receiver also lists the later
        packets it already holds, so the sender can repair several gaps in a single round trip and resend only what is
        missing.
      </p>

      <h2>How fast should it send?</h2>
      <p>
        Waiting for each ack before sending the next packet would waste most of every round trip. So TCP keeps many
        packets in flight at once, up to a limit called the{' '}
        <Term def="The most data a TCP sender allows itself to have in flight, sent but not yet acknowledged. It grows while things go well and shrinks when packets are lost.">
          congestion window
        </Term>
        . Too small and the link sits idle; too big and router queues overflow, dropping packets for you and for everyone
        else sharing the path.
      </p>
      <p>
        Nobody tells TCP how fast the path is, so it feels its way. It starts at about ten packets and doubles the window
        every round trip. This is called <b>slow start</b>, though it’s only slow compared with sending everything at once.
        When a packet is lost, TCP takes it as a sign of congestion: it halves the window, then grows it by just one packet
        per round trip. Move the limit and watch the sawtooth:
      </p>

      <CwndLab />

      <p>
        Because every connection backs off like this, thousands of them can share one link with no central coordination,
        each settling on roughly a fair share. The cost is that a new connection starts small, and a big one recovers
        slowly after a loss.
      </p>

      <InProduction title="Keep connections open">
        Every new connection pays for a handshake, plus TLS on top, and then starts in slow start. That’s why browsers,
        HTTP clients and database drivers keep connections open and reuse them, often from a <i>connection pool</i>.
        Opening a fresh connection for every request is a classic cause of slow services.
      </InProduction>

      <Deeper title="Smarter than halving: CUBIC and BBR">
        <p>
          The halve-then-add-one rule is the classic algorithm, called Reno. On fast, long links it is far too cautious:
          at 1 Gbit/s with a 50 ms round trip the window is around 4,000 packets, and adding one per round trip would take
          almost two minutes to recover from a single loss.
        </p>
        <p>
          So Linux defaults to <b>CUBIC</b>, which races back towards the window where the last loss happened, eases off
          near it, then probes beyond. <b>BBR</b>, from Google, measures the path’s bandwidth and round trip directly and
          paces packets to match, rather than waiting for losses to find the limit.
        </p>
        <CodeBlock lang="bash" code={SYSCTL} />
      </Deeper>

      <h2>TCP or UDP?</h2>
      <p>
        Not every app wants all of TCP’s promises. A video call would rather skip a late packet than freeze while it is
        resent. For that there is{' '}
        <Term def="User Datagram Protocol: ports and a checksum on top of IP, with no connection, no acknowledgements and no ordering.">
          UDP
        </Term>
        , which adds little more than ports to IP. Apps that use it build only the guarantees they need.
      </p>

      <Table
        head={['', 'TCP', 'UDP']}
        rows={[
          ['Setup', 'A handshake first: one round trip', 'None: just send'],
          ['Delivery', 'Every byte, in order, or an error', 'Best effort: packets may be lost or reordered'],
          ['Speed', 'Backs off when the network is busy', 'Up to the app'],
          ['Used for', 'Web pages, APIs, SSH, databases', 'DNS, video calls, games, HTTP/3'],
        ]}
      />

      <Quiz
        question="TCP sends packets 1 to 10. Packet 5 is lost; all the others arrive. What does the receiving app get, and when?"
        options={[
          '1–4 and 6–10 straight away, then 5 when it is resent',
          '1–4 straight away, then 5–10 together once 5 is resent',
          'Nothing at all until every packet has arrived',
          '1–4 and 6–10; packet 5 is skipped',
        ]}
        answer={1}
        explain="TCP hands the app bytes strictly in order. 1–4 go up at once; 6–10 wait in the receiver’s buffer. When the resent 5 fills the gap, 5–10 are delivered together. Skipping a lost packet is something only UDP apps can choose to do."
      />

      <Takeaways
        items={[
          <>
            A <b>three-way handshake</b> (SYN, SYN-ACK, ACK) opens a connection in one round trip and agrees the starting
            numbers for every byte.
          </>,
          <>
            Every byte is numbered and acknowledged. Gaps are <b>resent</b>, and the app always receives bytes{' '}
            <b>in order</b>, even if that means waiting.
          </>,
          <>
            The <b>congestion window</b> grows until packets are lost, then halves: TCP keeps probing for the network’s
            limit and backs off to share it.
          </>,
        ]}
      />
    </>
  );
}
