import React, { useState } from 'react';
import { BookUser, Laptop, Server } from 'lucide-react';
import {
  Analogy,
  CodeBlock,
  Controls,
  Deeper,
  Figure,
  InProduction,
  Insight,
  Lead,
  Quiz,
  SceneLabel,
  Segmented,
  Sequence,
  Slider,
  Stat,
  Takeaways,
  Term,
  Toggle,
  Waterfall,
  type SeqActor,
  type SeqMessage,
  type WaterfallSpan,
} from '../../../learn';

/* ------------------------------------------------------------------ */
/* Figure 1: the four conversations, as a sequence diagram             */
/* ------------------------------------------------------------------ */

const ACTORS: SeqActor[] = [
  { key: 'dns', label: 'Resolver', sub: 'DNS', icon: BookUser, tone: 'info' },
  { key: 'browser', label: 'Browser', sub: 'your laptop', icon: Laptop },
  { key: 'server', label: 'Server', sub: '203.0.113.10', icon: Server },
];

const MESSAGES: SeqMessage[] = [
  { from: 'browser', to: 'dns', label: 'example.com?', sub: 'DNS query' },
  { from: 'dns', to: 'browser', label: '203.0.113.10', sub: 'DNS answer', reply: true },
  { from: 'browser', to: 'server', label: 'SYN', sub: 'TCP' },
  { from: 'server', to: 'browser', label: 'SYN-ACK', reply: true },
  { from: 'browser', to: 'server', label: 'ACK' },
  { from: 'browser', to: 'server', label: 'ClientHello', sub: 'TLS' },
  { from: 'server', to: 'browser', label: 'ServerHello', sub: '+ certificate', reply: true },
  { from: 'browser', to: 'server', label: 'GET /', sub: 'HTTP, encrypted' },
  { from: 'server', to: 'browser', label: '200 OK', sub: '+ the HTML', reply: true },
];

/** Which message is the newest visible one at each step. */
const LAST_MESSAGE = [1, 4, 6, 7, 8];

const journeySteps = [
  <>
    <b>DNS.</b> The browser asks a <b>resolver</b> for example.com’s address and gets back <b>203.0.113.10</b>. Now
    it knows where to go.
  </>,
  <>
    <b>TCP.</b> SYN, SYN-ACK, ACK: browser and server agree to talk. That costs one full <b>round trip</b> before any
    data moves.
  </>,
  <>
    <b>TLS.</b> The browser says hello; the server answers with its <b>certificate</b> and its half of a key exchange.
    Another round trip, and the line is private.
  </>,
  <>
    <b>HTTP.</b> Only now does the browser send what you actually asked for: <code>GET /</code>, the home page.
  </>,
  <>
    The server replies <b>200 OK</b> with the HTML. The browser starts drawing, then asks for the styles, scripts and
    images the page mentions.
  </>,
];

function Journey() {
  return (
    <Figure title="Four conversations before the first byte" steps={journeySteps}>
      {(step) => (
        <div className="mx-auto max-w-[640px]">
          <Sequence actors={ACTORS} messages={MESSAGES} step={LAST_MESSAGE[step]} rowHeight={52} />
        </div>
      )}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 2: round trips decide the wait                               */
/* ------------------------------------------------------------------ */

const DNS_MS = 20;
const SERVER_MS = 20;
const AXIS_MS = 1600;

function distanceHint(rtt: number) {
  if (rtt <= 15) return 'A server in your city, or a CDN nearby';
  if (rtt <= 40) return 'A server in your part of the country';
  if (rtt <= 90) return 'Across a continent, or New York ↔ London (~75 ms)';
  if (rtt <= 180) return 'Halfway round the world, like London ↔ Singapore (~170 ms)';
  return 'The far side of the planet, like London ↔ Sydney (~260 ms)';
}

function RoundTripLab() {
  const [rtt, setRtt] = useState(50);
  const [reuse, setReuse] = useState(false);
  const [tls, setTls] = useState<'1.3' | '1.2'>('1.3');

  const tlsTrips = tls === '1.3' ? 1 : 2;
  const dns = reuse ? 0 : DNS_MS;
  const tcp = reuse ? 0 : rtt;
  const tlsMs = reuse ? 0 : tlsTrips * rtt;
  const request = rtt + SERVER_MS;
  const ttfb = dns + tcp + tlsMs + request;
  const trips = reuse ? 1 : 2 + tlsTrips;

  const t1 = dns;
  const t2 = t1 + tcp;
  const t3 = t2 + tlsMs;
  const spans: WaterfallSpan[] = [
    { key: 'dns', label: 'DNS lookup', start: 0, end: t1, tone: 'info', state: reuse ? 'ghost' : 'normal', note: reuse ? 'cached' : undefined },
    { key: 'tcp', label: 'TCP handshake', start: t1, end: t2, tone: 'neutral', state: reuse ? 'ghost' : 'normal', note: reuse ? 'already open' : undefined },
    { key: 'tls', label: 'TLS handshake', start: t2, end: t3, tone: 'neutral', state: reuse ? 'ghost' : 'normal', note: reuse ? 'already open' : undefined },
    { key: 'req', label: 'HTTP request', start: t3, end: ttfb, tone: 'accent', state: 'active' },
  ];

  return (
    <Figure
      title="What decides how long you wait?"
      kind="play"
      controls={
        <Controls>
          <Slider
            label="Round-trip time to the server"
            value={rtt}
            min={10}
            max={300}
            step={5}
            onChange={setRtt}
            format={(v) => `${v} ms`}
            hint={distanceHint(rtt)}
          />
          <Segmented
            label="TLS version"
            value={tls}
            onChange={setTls}
            options={[
              { value: '1.3', label: 'TLS 1.3' },
              { value: '1.2', label: 'TLS 1.2' },
            ]}
          />
          <Toggle label="Reuse an open connection" checked={reuse} onChange={setReuse} />
        </Controls>
      }
    >
      <div className="mx-auto grid max-w-[760px] gap-7">
        <div className="grid grid-cols-2 gap-x-4 gap-y-5 sm:grid-cols-3">
          <Stat
            size="lg"
            tone="accent"
            value={`${ttfb} ms`}
            label="until the first byte of the page"
            className="col-span-2 sm:col-span-1"
          />
          <Stat value={trips} label={trips === 1 ? 'round trip to the server' : 'round trips to the server'} />
          <Stat value="< 1 ms" label="actually sending bytes (a few KB at 100 Mbps)" />
        </div>
        <Waterfall spans={spans} total={AXIS_MS} ticks={4} format={(v) => `${Math.round(v)} ms`} labelWidth="36%" />
        <SceneLabel className="!mt-0 !text-[14px]">
          {reuse ? (
            <>
              With a connection already open, only the request itself crosses the network: <b>one round trip</b>, plus
              the server’s {SERVER_MS} ms of work.
            </>
          ) : (
            <>
              <b>{trips} round trips</b> at {rtt} ms each: <b>{trips * rtt} ms</b> of the {ttfb} ms is pure waiting for
              replies.
            </>
          )}
        </SceneLabel>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Code                                                                */
/* ------------------------------------------------------------------ */

const CURL_TIMING = `$ curl -s -o /dev/null https://example.com -w '
   dns lookup: %{time_namelookup}s
  tcp connect: %{time_connect}s
tls handshake: %{time_appconnect}s
   first byte: %{time_starttransfer}s
'

   dns lookup: 0.019832s
  tcp connect: 0.048714s
tls handshake: 0.081356s
   first byte: 0.136904s`;

/* ------------------------------------------------------------------ */
/* The lesson                                                          */
/* ------------------------------------------------------------------ */

export default function WhatHappensWhenYouClick() {
  return (
    <>
      <Lead>
        You type a web address and press Enter. Before a single pixel of the page arrives, your browser has held four
        separate conversations with machines that may be thousands of kilometres away. Most of the time you spend waiting
        is not spent moving data. It is spent waiting for replies.
      </Lead>

      <h2>Four conversations before the first byte</h2>
      <p>
        Computers on the internet find each other by number, not by name, and they don’t trust each other by default. So
        loading a page takes four steps, each with its own protocol:
      </p>
      <ul>
        <li>
          <b>DNS</b> (Domain Name System) looks up the server’s number, its <i>IP address</i>, from the name you typed.
        </li>
        <li>
          <b>TCP</b> (Transmission Control Protocol) opens a connection, so both sides know the other is there and
          listening.
        </li>
        <li>
          <b>TLS</b> (Transport Layer Security) makes that connection private and proves the server is who it claims to
          be. It is the S in HTTPS.
        </li>
        <li>
          <b>HTTP</b> is the actual request and reply: “give me the home page” and “here it is”.
        </li>
      </ul>
      <p>Press play and watch each message cross the network.</p>

      <Journey />

      <p>
        Notice the rhythm: send, wait, reply. Each pair of arrows is one{' '}
        <Term def="The time for a message to reach the other side plus the time for the answer to come back. Often written RTT.">
          round trip
        </Term>
        , and the browser can’t start the next step until the answer to the last one has arrived. The DNS lookup usually
        goes to a{' '}
        <Term def="A server, run by your internet provider or a company like Cloudflare (1.1.1.1) or Google (8.8.8.8), that looks up names on your behalf and remembers the answers.">
          resolver
        </Term>{' '}
        close to you, so it is quick. The other three go all the way to the server and back.
      </p>

      <Analogy title="Calling a shop abroad">
        You look up the shop’s number in a directory (DNS). You dial and wait to hear “Hello?” before you start talking
        (TCP). You both switch to a code only the two of you know (TLS). Only then do you ask your question (HTTP). Every
        “wait for the other person” is a round trip, and on a long-distance line, each one takes a noticeable moment.
      </Analogy>

      <h2>Where does the time go?</h2>
      <p>
        Here are the same steps on a timeline. Drag the round-trip time from a server down the road to one on the other
        side of the planet, switch the TLS version, and try reusing a connection that is already open.
      </p>

      <RoundTripLab />

      <p>
        Bandwidth, the number your internet plan advertises, barely shows up. All the setup messages together weigh a few
        kilobytes, which even a modest connection sends in well under a millisecond. What hurts is that each step must
        wait a full round trip for its answer, and round trips are set by distance.
      </p>

      <Insight title="Round trips, not bandwidth">
        Light in optical fibre covers about 200 km per millisecond. London and New York are about 5,600 km apart in a
        straight line, so a round trip between them can never take less than about 55 ms, and real routes take 70 to 80
        ms. A faster internet plan can’t change that. Only fewer round trips, or a closer server, can.
      </Insight>

      <h2>Measure it yourself</h2>
      <p>
        <code>curl</code> can time each step of a real request. The numbers are cumulative: each one is measured from the
        start, so subtract to get the cost of a single step.
      </p>

      <CodeBlock
        lang="bash"
        title="Timing a request with curl"
        code={CURL_TIMING}
        caption="Here DNS took about 20 ms, the TCP handshake about 29 ms (one round trip), TLS about 33 ms (one more), and the first byte came about 56 ms after that: a round trip plus the server’s thinking time."
      />

      <h2>How fast sites cut round trips</h2>
      <p>Since waiting is the enemy, every speed trick on the web is really a way to wait less often or less long:</p>
      <ul>
        <li>
          <b>Keep connections open.</b> Browsers reuse one connection for many requests, so DNS, TCP and TLS are paid
          once per site, not once per file.
        </li>
        <li>
          <b>Use TLS 1.3.</b> Its handshake takes one round trip instead of TLS 1.2’s two.
        </li>
        <li>
          <b>Move closer.</b> A{' '}
          <Term def="Content delivery network: servers in hundreds of cities that answer for a website from somewhere close to each visitor.">
            CDN
          </Term>{' '}
          answers from a city near you, which shrinks every round trip at once.
        </li>
        <li>
          <b>Remember answers.</b> Your browser, operating system and resolver all cache DNS results, so most lookups take
          a millisecond or no time at all.
        </li>
        <li>
          <b>Start early.</b> A page can include <code>{'<link rel="preconnect">'}</code> so the browser opens connections
          to other sites before it needs them.
        </li>
      </ul>

      <InProduction title="Short handshakes at the edge">
        CDNs such as Cloudflare, Fastly and Amazon CloudFront run servers in hundreds of cities. Your TCP and TLS
        handshakes happen with a machine a few milliseconds away, which forwards your request to the real server over
        connections it keeps permanently open. You pay for short round trips; the long one is paid once, in advance.
      </InProduction>

      <Deeper title="Can it take less than one round trip?">
        <p>
          Almost. A browser returning to a site it visited recently can use <b>TLS 1.3 resumption with 0-RTT</b>: it sends
          the request in its very first message, encrypted with a key remembered from last time, so the answer can start
          arriving after a single round trip in total.
        </p>
        <p>
          <b>HTTP/3</b> goes further. It runs over QUIC, which merges the connection handshake and the TLS handshake into
          one round trip for a brand-new connection, and supports the same 0-RTT trick for returning visitors. The catch is
          that 0-RTT data can be captured and replayed by an attacker, so servers only accept it for requests that are safe
          to repeat, like a plain <code>GET</code>.
        </p>
      </Deeper>

      <Quiz
        question="Your site is hosted in London. Visitors in Sydney wait about 900 ms before the page starts to appear. Which change helps them most?"
        options={[
          'Upgrade the London server to a faster network card',
          'Serve the site from a CDN with a server in Australia',
          'Compress the HTML so it is half the size',
          'Move the site to a server with a faster CPU',
        ]}
        answer={1}
        explain="The wait is several round trips of about 260 ms each, set by distance. A nearby CDN server makes every one of those round trips short. More bandwidth, smaller files or a faster CPU barely touch the waiting."
      />

      <Takeaways
        items={[
          <>
            Opening a page is a chain: <b>DNS</b> finds the address, <b>TCP</b> opens a connection, <b>TLS</b> secures it,
            and <b>HTTP</b> asks for the page.
          </>,
          <>
            Each step waits at least one <b>round trip</b>. For most pages, round trips, set by distance and the speed of
            light, matter far more than bandwidth.
          </>,
          <>
            Fast sites <b>cut round trips</b>: they reuse connections, use TLS 1.3, cache DNS and serve from nearby CDNs.
          </>,
        ]}
      />
    </>
  );
}
