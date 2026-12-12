import React, { useState } from 'react';
import { Braces, Check, ImageIcon, Palette, Server, Split, Users, X, type LucideIcon } from 'lucide-react';
import {
  Arrow,
  Cells,
  Chip,
  CodeTabs,
  Controls,
  Deeper,
  Figure,
  InProduction,
  Lead,
  Node,
  Quiz,
  SceneLabel,
  Segmented,
  Stat,
  Table,
  Takeaways,
  Term,
  Toggle,
  Waterfall,
  type Tone,
  type WaterfallSpan,
} from '../../../learn';

function PanelLabel({ children }: { children: React.ReactNode }) {
  return <div className="font-mono text-[10.5px] uppercase tracking-[0.06em] text-ink-3">{children}</div>;
}

/* ------------------------------------------------------------------ */
/* Figure 1: HTTP/1.1 vs 2 vs 3                                        */
/* ------------------------------------------------------------------ */

type Version = 'h1' | 'h2' | 'h3';
type FileKey = 'css' | 'js' | 'img';
type PacketState = 'ok' | 'lost' | 'held' | 'resent';

const RTT_MS = 60;
const PACKET_MS = 4;
const FILES: Record<FileKey, { name: string; icon: LucideIcon; packets: number }> = {
  css: { name: 'style.css', icon: Palette, packets: 3 },
  js: { name: 'app.js', icon: Braces, packets: 3 },
  img: { name: 'photo.jpg', icon: ImageIcon, packets: 6 },
};
const FILE_KEYS: FileKey[] = ['css', 'js', 'img'];
/** HTTP/2 and HTTP/3 interleave the three responses on one connection. */
const MUX_ORDER: FileKey[] = ['css', 'js', 'img', 'css', 'js', 'img', 'css', 'js', 'img', 'img', 'img', 'img'];
const MUX_LOST = 2; // the photo's first packet

/**
 * One already-open connection, a 60 ms round trip, 4 ms per packet.
 * With `loss`, the photo's first packet is dropped and arrives one round trip late.
 */
function loadPage(version: Version, loss: boolean) {
  const start: Record<FileKey, number> = { css: 0, js: 0, img: 0 };
  const end: Record<FileKey, number> = { css: 0, js: 0, img: 0 };
  const wire: { file: FileKey; state: PacketState; gapBefore?: boolean }[] = [];

  if (version === 'h1') {
    // One request at a time: each file is requested once the previous one has fully arrived.
    let t = 0;
    for (const f of FILE_KEYS) {
      const n = FILES[f].packets;
      const lostHere = loss && f === 'img';
      start[f] = t;
      end[f] = Math.max(t + RTT_MS + PACKET_MS * n, lostHere ? t + RTT_MS + PACKET_MS + RTT_MS : 0);
      for (let k = 0; k < n; k++) {
        wire.push({ file: f, state: lostHere ? (k === 0 ? 'lost' : 'held') : 'ok', gapBefore: k === 0 && f !== 'css' });
      }
      t = end[f];
    }
  } else {
    const arrival = MUX_ORDER.map((_, k) => RTT_MS + PACKET_MS * (k + 1));
    const resent = arrival[MUX_LOST] + RTT_MS;
    MUX_ORDER.forEach((f, k) => {
      let t = arrival[k];
      let state: PacketState = 'ok';
      if (loss && k === MUX_LOST) {
        t = resent;
        state = 'lost';
      } else if (loss && k > MUX_LOST && (version === 'h2' || f === 'img')) {
        // HTTP/2: TCP holds back every byte behind the gap. HTTP/3: only the photo's own stream waits.
        t = Math.max(t, resent);
        state = 'held';
      }
      end[f] = Math.max(end[f], t);
      wire.push({ file: f, state });
    });
  }
  if (loss) wire.push({ file: 'img', state: 'resent', gapBefore: true });
  return { start, end, wire };
}

const PACKET_CLS: Record<PacketState, string> = {
  ok: 'border-line-2 bg-surface text-ink-2',
  lost: 'border-bad-line bg-bad-soft text-bad',
  held: 'border-warn-line bg-warn-soft text-warn',
  resent: 'border-transparent bg-accent text-on-accent',
};

const VERSION_NOTE: Record<Version, [React.ReactNode, React.ReactNode]> = {
  h1: [
    <>
      One request at a time: each file waits a full round trip for the one before. Browsers open up to six connections
      to soften this.
    </>,
    <>The resent photo packet costs one more round trip, but only the photo was still loading by then.</>,
  ],
  h2: [
    <>
      All three requests go out at once, and their packets take turns on one connection. The page is ready in about one
      round trip.
    </>,
    <>
      One lost photo packet stalls <b>everything</b>: TCP won’t hand over the CSS and JS packets behind it until the gap
      is filled.
    </>,
  ],
  h3: [
    <>The same as HTTP/2 when nothing goes wrong: one connection, many streams at once.</>,
    <>
      QUIC holds back only the photo’s own stream. CSS and JS are delivered on time, and the page renders as if nothing
      happened.
    </>,
  ],
};

function VersionsLab() {
  const [version, setVersion] = useState<Version>('h1');
  const [loss, setLoss] = useState(false);
  const run = loadPage(version, loss);
  const base = loadPage(version, false);
  const render = Math.max(run.end.css, run.end.js);
  const all = Math.max(render, run.end.img);

  const spans: WaterfallSpan[] = FILE_KEYS.map((f) => {
    const Icon = FILES[f].icon;
    return {
      key: f,
      label: FILES[f].name,
      service: <Icon className="size-3.5" strokeWidth={2} />,
      start: run.start[f],
      end: run.end[f],
      tone: run.end[f] > base.end[f] ? 'warn' : 'accent',
    };
  });

  return (
    <Figure
      title="One page, three files, one connection"
      kind="play"
      onReset={() => {
        setVersion('h1');
        setLoss(false);
      }}
      controls={
        <Controls>
          <Segmented
            label="HTTP version"
            value={version}
            onChange={setVersion}
            options={[
              { value: 'h1', label: 'HTTP/1.1' },
              { value: 'h2', label: 'HTTP/2' },
              { value: 'h3', label: 'HTTP/3' },
            ]}
          />
          <Toggle label="Lose one packet of the photo" checked={loss} onChange={setLoss} />
        </Controls>
      }
    >
      <div className="mx-auto grid max-w-[720px] gap-6">
        <div className="grid grid-cols-2 gap-4">
          <Stat size="lg" tone="accent" value={`${render} ms`} label="until the page can render (CSS and JS ready)" />
          <Stat value={`${all} ms`} label="until everything has arrived" />
        </div>

        <div className="grid gap-2">
          <PanelLabel>Packets on the wire, in the order sent</PanelLabel>
          <div className="flex min-h-[56px] flex-wrap content-center items-center gap-1 sm:min-h-[28px]">
            {run.wire.map((p, i) => {
              const Icon = FILES[p.file].icon;
              return (
                <React.Fragment key={i}>
                  {p.gapBefore && <span aria-hidden="true" className="mx-1 w-4 border-t-[1.5px] border-dashed border-line-3" />}
                  <span
                    title={`${FILES[p.file].name}: ${p.state}`}
                    className={`grid size-6 place-items-center rounded-md border transition-colors duration-300 ${PACKET_CLS[p.state]}`}
                  >
                    <Icon className="size-3.5" strokeWidth={2} />
                  </span>
                </React.Fragment>
              );
            })}
          </div>
          <div className={`flex flex-wrap gap-x-4 gap-y-1.5 text-[12px] text-ink-3 ${loss ? '' : 'invisible'}`}>
            <span className="inline-flex items-center gap-1.5">
              <span className="size-3 rounded-[4px] border border-bad-line bg-bad-soft" /> lost
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="size-3 rounded-[4px] border border-warn-line bg-warn-soft" /> arrived, but waiting
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="size-3 rounded-[4px] bg-accent" /> resent a round trip later
            </span>
          </div>
        </div>

        <Waterfall spans={spans} total={280} ticks={4} labelWidth="30%" />

        <SceneLabel className="!mt-0 !text-[14px]">{VERSION_NOTE[version][loss ? 1 : 0]}</SceneLabel>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 2: round robin vs least connections                          */
/* ------------------------------------------------------------------ */

type Algo = 'rr' | 'lc';

const SERVER_NAMES = ['A', 'B', 'C'];
const LB_REQUESTS = 600; // ten seconds at 60 requests a second

/** Requests arrive evenly; each server works on requests in parallel, 20 ms each (B: 200 ms when slow). */
function simulateLb(algo: Algo, slow: boolean) {
  const gap = 1000 / 60;
  const service = [20, slow ? 200 : 20, 20];
  let inFlight: number[][] = [[], [], []];
  let next = 0;
  let last = -1;
  const counts = [0, 0, 0];
  const order: number[] = [];
  let totalMs = 0;
  let slowCount = 0;

  for (let i = 0; i < LB_REQUESTS; i++) {
    const t = i * gap;
    inFlight = inFlight.map((ends) => ends.filter((end) => end > t + 1e-9));
    let pick = 0;
    if (algo === 'rr') {
      pick = next;
      next = (next + 1) % 3;
    } else {
      // Fewest requests in progress; ties go to the next server in turn.
      const fewest = Math.min(...inFlight.map((ends) => ends.length));
      for (let k = 1; k <= 3; k++) {
        const s = (last + k) % 3;
        if (inFlight[s].length === fewest) {
          pick = s;
          break;
        }
      }
    }
    last = pick;
    inFlight[pick].push(t + service[pick]);
    counts[pick]++;
    order.push(pick);
    totalMs += service[pick];
    if (service[pick] >= 100) slowCount++;
  }
  return { counts, order, avg: totalMs / LB_REQUESTS, slowShare: slowCount / LB_REQUESTS };
}

function LbLab() {
  const [algo, setAlgo] = useState<Algo>('rr');
  const [slow, setSlow] = useState(false);
  const { counts, order, avg, slowShare } = simulateLb(algo, slow);
  const bShare = Math.round((counts[1] / LB_REQUESTS) * 100);
  const avgTone: Tone = avg <= 25 ? 'ok' : avg <= 50 ? 'warn' : 'bad';
  const slowTone: Tone = slowShare === 0 ? 'neutral' : slowShare < 0.15 ? 'warn' : 'bad';

  let note: React.ReactNode;
  if (!slow) {
    note =
      algo === 'rr' ? (
        <>Round robin goes A, B, C, A, B, C… With identical servers, that’s all you need.</>
      ) : (
        <>With identical servers, least connections behaves just like round robin.</>
      );
  } else {
    note =
      algo === 'rr' ? (
        <>
          Round robin keeps sending B every third request, so <b>a third of your users</b> wait ten times longer.
        </>
      ) : (
        <>
          B holds each request for longer, so it rarely has the fewest. It gets about <b>{bShare}%</b> of requests, and
          most users never meet it.
        </>
      );
  }

  return (
    <Figure
      title="Round robin or least connections?"
      kind="sim"
      onReset={() => {
        setAlgo('rr');
        setSlow(false);
      }}
      controls={
        <Controls>
          <Segmented
            label="How the balancer picks"
            value={algo}
            onChange={setAlgo}
            options={[
              { value: 'rr', label: 'Round robin' },
              { value: 'lc', label: 'Least connections' },
            ]}
          />
          <Toggle label="Server B becomes 10× slower" checked={slow} onChange={setSlow} />
        </Controls>
      }
    >
      <div className="mx-auto grid max-w-[560px] gap-5">
        <div className="flex justify-center">
          <Node
            icon={Split}
            label="Load balancer"
            sub={algo === 'rr' ? 'round robin' : 'least connections'}
            active
          />
        </div>

        <div className="grid grid-cols-3 gap-2 sm:gap-4">
          {SERVER_NAMES.map((name, i) => {
            const isSlow = slow && i === 1;
            const share = Math.round((counts[i] / LB_REQUESTS) * 100);
            return (
              <div key={name} className="flex min-w-0 flex-col items-center gap-1">
                <Arrow dir="down" length={34} label={`${share}%`} flow tone={isSlow ? 'warn' : undefined} />
                <Node
                  icon={Server}
                  label={`Server ${name}`}
                  sub={isSlow ? '200 ms each' : '20 ms each'}
                  size="sm"
                  stacked
                  status={isSlow ? 'warn' : 'ok'}
                  className="w-full"
                />
              </div>
            );
          })}
        </div>

        <div className="grid justify-items-center gap-2">
          <PanelLabel>The first 24 requests went to</PanelLabel>
          <Cells
            cols={12}
            size={20}
            items={order.slice(0, 24).map((s, i) => ({
              key: `q${i}`,
              label: SERVER_NAMES[s],
              tone: slow && s === 1 ? ('warn' as Tone) : ('neutral' as Tone),
            }))}
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Stat size="lg" tone={avgTone} value={`${Math.round(avg)} ms`} label="average response time" />
          <Stat size="lg" tone={slowTone} value={`${Math.round(slowShare * 100)}%`} label="of requests took 200 ms" />
        </div>

        <SceneLabel className="!mt-0 !text-[14px]">{note}</SceneLabel>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 3: health checks                                             */
/* ------------------------------------------------------------------ */

type CheckResult = 'pass' | 'fail';

const C_CHECKS: CheckResult[][] = [
  ['pass', 'pass', 'pass'],
  ['pass', 'pass', 'fail'],
  ['fail', 'fail', 'fail'],
  ['fail', 'fail', 'pass'],
  ['fail', 'pass', 'pass'],
];
const C_STATE: { status: 'ok' | 'warn' | 'bad'; sub: string }[] = [
  { status: 'ok', sub: 'up' },
  { status: 'bad', sub: 'crashed' },
  { status: 'bad', sub: 'marked down' },
  { status: 'warn', sub: '1 pass of 2' },
  { status: 'ok', sub: 'up again' },
];

const healthSteps = [
  <>
    Every 5 seconds, the balancer sends <code>GET /healthz</code> to each server. All three answer <b>200 OK</b>, so
    each gets a third of the traffic.
  </>,
  <>
    Server C crashes. Until the balancer notices, it keeps sending C its share, and those users get{' '}
    <b>502 Bad Gateway</b>.
  </>,
  <>
    C fails <b>three checks in a row</b>, about 15 seconds. The balancer marks it down and splits the traffic between A
    and B. The errors stop.
  </>,
  <>
    C is restarted and passes a check. One pass isn’t enough: a server still starting up might fail again, so the
    balancer waits.
  </>,
  <>
    After <b>two passes in a row</b>, C is marked up and gets its third of the traffic back. No one had to step in.
  </>,
];

function CheckDots({ results }: { results: CheckResult[] }) {
  return (
    <div className="flex items-center gap-1">
      {results.map((r, i) => (
        <span
          key={i}
          className={`grid size-4 place-items-center rounded-full transition-colors duration-300 ${r === 'pass' ? 'bg-ok-soft text-ok' : 'bg-bad-soft text-bad'}`}
        >
          {r === 'pass' ? <Check className="size-2.5" strokeWidth={3} /> : <X className="size-2.5" strokeWidth={3} />}
        </span>
      ))}
    </div>
  );
}

function HealthScene({ step }: { step: number }) {
  const cOut = step === 2 || step === 3;
  const failing = step === 1;
  return (
    <div className="mx-auto grid max-w-[520px] gap-1">
      <div className="flex flex-col items-center gap-2">
        <Node icon={Users} label="Users" size="sm" />
        <div className="flex h-6 items-center">
          {failing ? (
            <Chip tone="bad" icon={X}>
              1 in 3 requests fails
            </Chip>
          ) : (
            <Chip tone="ok" icon={Check}>
              every request succeeds
            </Chip>
          )}
        </div>
      </div>
      <div className="flex justify-center">
        <Arrow dir="down" length={28} flow />
      </div>
      <div className="flex justify-center">
        <Node icon={Split} label="Load balancer" sub="checks every 5 s" active={step === 2 || step === 4} />
      </div>
      <div className="mt-1 grid grid-cols-3 gap-2 sm:gap-4">
        {SERVER_NAMES.map((name, i) => {
          const isC = i === 2;
          const out = isC && cOut;
          const share = cOut ? (isC ? 'none' : '½') : '⅓';
          const state = isC ? C_STATE[step] : { status: 'ok' as const, sub: 'up' };
          return (
            <div key={name} className="flex min-w-0 flex-col items-center gap-1.5">
              <Arrow
                dir="down"
                length={34}
                label={share}
                flow={!out}
                dashed={out}
                tone={isC && failing ? 'bad' : out ? 'muted' : undefined}
              />
              <Node
                icon={Server}
                label={`Server ${name}`}
                sub={state.sub}
                size="sm"
                stacked
                status={state.status}
                active={isC && step >= 1}
                tone={isC && step >= 1 && step <= 2 ? 'bad' : 'neutral'}
                className="w-full"
              />
              <CheckDots results={isC ? C_CHECKS[step] : ['pass', 'pass', 'pass']} />
            </div>
          );
        })}
      </div>
      <p className="mt-2 text-center text-[11.5px] text-ink-3">Dots: the last three health checks, newest on the right</p>
    </div>
  );
}

function HealthChecks() {
  return (
    <Figure title="Health checks route around a failure" steps={healthSteps}>
      {(step) => <HealthScene step={step} />}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Code                                                                */
/* ------------------------------------------------------------------ */

const REQUEST = `GET /api/orders/42 HTTP/1.1
Host: example.com
Accept: application/json
Cookie: session=8f2a61c9e4`;

const RESPONSE = `HTTP/1.1 200 OK
Content-Type: application/json
Content-Length: 41
Cache-Control: max-age=60

{"id":42,"status":"shipped","total":31.5}`;

const HAPROXY = `frontend www
    bind :80
    default_backend web

backend web
    balance leastconn
    option httpchk GET /healthz
    http-check expect status 200
    server a 10.0.1.11:8080 check inter 5s fall 3 rise 2
    server b 10.0.1.12:8080 check inter 5s fall 3 rise 2
    server c 10.0.1.13:8080 check inter 5s fall 3 rise 2`;

const NGINX = `upstream web {
    least_conn;
    server 10.0.1.11:8080 max_fails=3 fail_timeout=15s;
    server 10.0.1.12:8080 max_fails=3 fail_timeout=15s;
    server 10.0.1.13:8080 max_fails=3 fail_timeout=15s;
}

server {
    listen 80;
    location / {
        proxy_pass http://web;
    }
}`;

/* ------------------------------------------------------------------ */
/* The lesson                                                          */
/* ------------------------------------------------------------------ */

export default function HttpAndLoadBalancing() {
  return (
    <>
      <Lead>
        Every web page is a conversation in HTTP: the browser asks, a server answers. The earlier lessons got the bytes
        there; this one is about doing it quickly for millions of people. Newer versions of HTTP carry many requests at
        once and cope better with lost packets, and load balancers spread the work across many servers while routing
        around the ones that fail.
      </Lead>

      <h2>What does an HTTP request look like?</h2>
      <p>
        HTTP is text with a simple shape: a first line, some headers, a blank line, then an optional body. A request names
        a <b>method</b> (<code>GET</code> to fetch, <code>POST</code> to send, and a few more) and a <b>path</b>. A
        response starts with a <b>status code</b>, then the content.
      </p>

      <CodeTabs
        tabs={[
          { label: 'Request', code: REQUEST, lang: 'http', highlight: [1] },
          { label: 'Response', code: RESPONSE, lang: 'http', highlight: [1] },
        ]}
      />

      <p>When something breaks, the status code is the first clue. Its first digit tells you whose problem it is:</p>

      <Table
        head={['Code', 'Meaning', 'Common examples']}
        rows={[
          ['2xx', 'It worked', '200 OK, 201 Created, 204 No Content'],
          ['3xx', 'Look elsewhere', '301 Moved Permanently, 304 Not Modified'],
          ['4xx', 'The client got it wrong', '400 Bad Request, 401 Unauthorized, 404 Not Found, 429 Too Many Requests'],
          ['5xx', 'The server failed', '500 Internal Server Error, 502 Bad Gateway, 503 Service Unavailable, 504 Gateway Timeout'],
        ]}
      />

      <p>
        502 and 504 usually come from a proxy or load balancer, not from your app. 502 means the server behind it sent a
        broken answer or none at all; 504 means it took too long. Either way, look at the server behind the proxy first.
      </p>

      <h2>Why did HTTP need new versions?</h2>
      <p>
        HTTP/1.1 sends one request at a time on a connection and waits for the whole response before sending the next.
        <b> HTTP/2</b> cuts every response into small frames tagged with a stream number, so many requests can share one
        connection at once. <b>HTTP/3</b> does the same over{' '}
        <Term def="A transport protocol built on UDP that provides reliable streams, congestion control and built-in TLS 1.3. Each stream is delivered independently.">
          QUIC
        </Term>{' '}
        instead of TCP.
      </p>
      <p>
        Below, a page needs three files from a server 60 ms away, over a connection that is already open. Compare the
        versions, then lose a single packet:
      </p>

      <VersionsLab />

      <p>
        HTTP/2’s weak spot is TCP itself. TCP delivers one stream of bytes in order, so when a packet of the photo goes
        missing, the CSS and JavaScript behind it wait too, even though they arrived safely. That is the head-of-line
        blocking from the TCP lesson. QUIC knows which stream every packet belongs to, so a loss only holds up its own
        file. On lossy networks, like a phone on a train, the difference is easy to feel.
      </p>

      <h2>How does a load balancer choose a server?</h2>
      <p>
        One server can only do so much, so busy sites run many copies of their app behind a{' '}
        <Term def="A server that receives incoming requests and passes each one to one of several backend servers.">
          load balancer
        </Term>
        . Clients only ever see the balancer’s address; it picks a backend for every request. The simplest rule is{' '}
        <b>round robin</b>: A, B, C, A, B, C. It is perfectly fair to the servers, but blind to how they are coping. Make
        one of them slow:
      </p>

      <LbLab />

      <p>
        <b>Least connections</b> sends each request to the server with the fewest requests in progress. A slow server holds
        on to its requests for longer, so it naturally gets fewer new ones, without anyone measuring its speed.
      </p>
      <p>
        Balancers also differ in how much they can see. A <b>layer 4</b> balancer forwards TCP connections without looking
        inside them. A <b>layer 7</b> balancer terminates TLS and reads each HTTP request, so it can make smarter choices:
      </p>

      <Table
        head={['', 'Layer 4', 'Layer 7']}
        rows={[
          ['Sees', 'IP addresses and ports', 'Whole HTTP requests: paths, headers, cookies'],
          ['Can route by', 'Address and port', 'Host name, URL path, any header'],
          ['TLS', 'Usually passes it through', 'Usually terminates it'],
          ['Examples', 'AWS Network Load Balancer, Linux IPVS', 'AWS Application Load Balancer, nginx, Envoy'],
        ]}
      />

      <h2>What happens when a server dies?</h2>
      <p>
        A balancer that keeps sending traffic to a dead server turns one failure into errors for a share of your users.
        So it runs{' '}
        <Term def="A small request a load balancer sends to every backend on a schedule, such as GET /healthz every few seconds, to check it can still serve traffic.">
          health checks
        </Term>
        :
      </p>

      <HealthChecks />

      <p>Here is the same setup in two popular balancers:</p>

      <CodeTabs
        tabs={[
          { label: 'haproxy.cfg', code: HAPROXY, lang: 'conf', highlight: [6, 7, 9] },
          { label: 'nginx.conf', code: NGINX, lang: 'conf', highlight: [2, 3] },
        ]}
      />

      <p>
        HAProxy checks <i>actively</i>, probing <code>/healthz</code> whether or not traffic is flowing. Open-source nginx
        checks <i>passively</i>: after three failed requests within 15 seconds, it skips that server for 15 seconds. A good
        health endpoint checks what the server needs to do its job, such as reaching its database, and answers quickly.
        Make it too strict, though, and one slow dependency can mark every server down at once.
      </p>

      <InProduction title="Balancers all the way down">
        Large sites stack several layers. DNS or anycast sends you to a nearby data centre. There, a layer 4 balancer
        spreads connections across a fleet of layer 7 proxies, which route each request to the right service. Inside a
        Kubernetes cluster, a Service, and often a service mesh, balances once more.
      </InProduction>

      <Deeper title="What exactly is QUIC?">
        <p>
          QUIC is a transport protocol that runs on UDP. It rebuilds what TCP and TLS did separately: reliable delivery,
          congestion control and TLS 1.3 encryption, all in one, so a new connection is ready after one round trip instead
          of two. Each stream inside a connection is delivered independently, which is how HTTP/3 avoids head-of-line
          blocking.
        </p>
        <p>
          A QUIC connection is identified by an ID rather than by IP addresses and ports, so a phone can switch from Wi-Fi
          to mobile data without starting again. And because it runs inside apps rather than the operating system’s
          kernel, browsers and servers can improve it without waiting for OS updates.
        </p>
      </Deeper>

      <Quiz
        question="Three servers sit behind a round-robin load balancer. One becomes ten times slower but still passes its health checks. What do users notice?"
        options={[
          'Nothing: load balancers route around slow servers automatically',
          'About a third of requests become slow',
          'Every request becomes ten times slower',
          'The slow server is removed after three failed checks',
        ]}
        answer={1}
        explain="Round robin sends every third request to each server, whatever its state, and the health checks still pass, so nothing removes it. About a third of requests are slow. Least connections, or a health check that also measures response time, would limit the damage."
      />

      <Takeaways
        items={[
          <>
            HTTP is a request (method, path, headers) and a response with a <b>status code</b>: 4xx means the client got
            it wrong, 5xx means the server failed.
          </>,
          <>
            <b>HTTP/2</b> carries many requests on one connection. <b>HTTP/3</b> runs over QUIC, so one lost packet only
            stalls its own stream.
          </>,
          <>
            Load balancers spread requests and use <b>health checks</b> to drop dead servers. <b>Least connections</b>{' '}
            copes with a slow server far better than round robin.
          </>,
        ]}
      />
    </>
  );
}
