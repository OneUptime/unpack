import React, { useState } from 'react';
import { BookUser, Globe, Laptop, Network, Server } from 'lucide-react';
import {
  CodeBlock,
  Controls,
  Deeper,
  Figure,
  InProduction,
  Lead,
  Quiz,
  SceneLabel,
  Segmented,
  Sequence,
  Stat,
  Table,
  Takeaways,
  Term,
  Warning,
  type SeqActor,
  type SeqMessage,
} from '../../../learn';

/* ------------------------------------------------------------------ */
/* Figure 1: one lookup, start to finish                               */
/* ------------------------------------------------------------------ */

const ACTORS: SeqActor[] = [
  { key: 'stub', label: 'Laptop', sub: 'asks once', icon: Laptop },
  { key: 'rec', label: 'Resolver', sub: '1.1.1.1', icon: BookUser },
  { key: 'root', label: 'Root server', sub: '.', icon: Globe, tone: 'info' },
  { key: 'tld', label: 'TLD server', sub: '.com', icon: Network, tone: 'info' },
  { key: 'auth', label: 'Nameserver', sub: 'example.com', icon: Server, tone: 'info' },
];

const MESSAGES: SeqMessage[] = [
  { from: 'stub', to: 'rec', label: 'example.com?' },
  { from: 'rec', to: 'root', label: 'example.com?' },
  { from: 'root', to: 'rec', label: 'ask .com', sub: 'referral', reply: true },
  { from: 'rec', to: 'tld', label: 'example.com?' },
  { from: 'tld', to: 'rec', label: 'ask nameserver', sub: 'ns1.example.com', reply: true },
  { from: 'rec', to: 'auth', label: 'example.com?' },
  { from: 'auth', to: 'rec', label: '203.0.113.10', sub: 'TTL 3600', reply: true },
  { from: 'rec', to: 'stub', label: '203.0.113.10', sub: 'and cached', reply: true },
];

const LAST_MESSAGE = [0, 2, 4, 6, 7];

const lookupSteps = [
  <>
    Your laptop asks its <b>recursive resolver</b>, your internet provider’s or a public one like 1.1.1.1: “What is the
    address of example.com?”
  </>,
  <>
    The resolver starts at the top. A <b>root server</b> doesn’t know example.com, but it knows who runs <b>.com</b>,
    and says “ask them”.
  </>,
  <>
    A <b>.com server</b> doesn’t know the address either, but it knows which <b>nameservers</b> are in charge of
    example.com.
  </>,
  <>
    example.com’s <b>authoritative</b> nameserver holds the real record: <b>203.0.113.10</b>, which may be cached for
    3,600 seconds.
  </>,
  <>
    The resolver hands the answer back and <b>caches</b> it for an hour, along with both referrals. The next person
    who asks skips the whole walk.
  </>,
];

function Lookup() {
  return (
    <Figure title="One lookup, start to finish" steps={lookupSteps}>
      {(step) => (
        <Sequence actors={ACTORS} messages={MESSAGES} step={LAST_MESSAGE[step]} rowHeight={50} />
      )}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 2: an hour in the life of a resolver cache                   */
/* ------------------------------------------------------------------ */

const LOOKUP_TIMES = [0, 3, 6.5, 9, 12, 14, 18.5, 21, 24, 26.5, 29, 32, 34.5, 37, 40, 43, 45.5, 48, 51, 54, 56.5, 59];
const MOVE_AT = 25;
const SPAN = 60;

type LookupKind = 'miss' | 'hit' | 'stale';
interface Fill {
  ip: 'old' | 'new';
  from: number;
  until: number;
}

function simulate(ttl: number) {
  let cache: Fill | null = null;
  const lookups: { t: number; kind: LookupKind }[] = [];
  const fills: Fill[] = [];
  for (const t of LOOKUP_TIMES) {
    const truth = t >= MOVE_AT ? 'new' : 'old';
    if (cache && t < cache.until) {
      lookups.push({ t, kind: cache.ip === truth ? 'hit' : 'stale' });
    } else {
      cache = { ip: truth, from: t, until: t + ttl };
      fills.push(cache);
      lookups.push({ t, kind: 'miss' });
    }
  }
  return { lookups, fills };
}

const pct = (m: number) => `${(Math.max(0, Math.min(m, SPAN)) / SPAN) * 100}%`;

function Bar({ from, to, className, children }: { from: number; to: number; className: string; children?: React.ReactNode }) {
  if (to <= from) return null;
  return (
    <div
      className={`absolute inset-y-0 flex items-center justify-center overflow-hidden rounded-md border font-mono text-[10.5px] transition-all duration-300 ${className}`}
      style={{ left: pct(from), width: `calc(${pct(to)} - ${pct(from)} - 1px)` }}
    >
      {children}
    </div>
  );
}

function TrackLabel({ children }: { children: React.ReactNode }) {
  return <div className="mb-1.5 font-mono text-[10.5px] uppercase tracking-[0.06em] text-ink-3">{children}</div>;
}

const DOT: Record<LookupKind, string> = {
  hit: 'bg-accent border-accent',
  miss: 'bg-surface border-info border-2',
  stale: 'bg-bad border-bad',
};

const TTL_OPTIONS = [
  { value: 1, label: '1 min' },
  { value: 5, label: '5 min' },
  { value: 30, label: '30 min' },
  { value: 60, label: '1 hour' },
];

function CacheLab() {
  const [ttl, setTtl] = useState(60);
  const { lookups, fills } = simulate(ttl);
  const misses = lookups.filter((l) => l.kind === 'miss').length;
  const stale = lookups.filter((l) => l.kind === 'stale').length;
  const fromCache = lookups.length - misses;
  const ttlLabel = TTL_OPTIONS.find((o) => o.value === ttl)!.label;

  return (
    <Figure
      title="An hour in the life of a resolver’s cache"
      kind="sim"
      controls={
        <Controls>
          <Segmented label="TTL on the example.com record" value={ttl} onChange={setTtl} options={TTL_OPTIONS} />
        </Controls>
      }
    >
      <div className="mx-auto grid max-w-[760px] gap-7">
        <div className="grid grid-cols-2 gap-x-4 gap-y-5 sm:grid-cols-3">
          <Stat
            size="lg"
            tone="accent"
            value={`${fromCache}/${lookups.length}`}
            label="lookups answered instantly, from the cache"
            className="col-span-2 sm:col-span-1"
          />
          <Stat value={misses} label="slow lookups that walked the chain" />
          <Stat value={stale} tone={stale > 0 ? 'bad' : 'neutral'} label="visitors sent to the old server" />
        </div>

        <div className="relative grid gap-5 pt-6">
          {/* The moment the site moves */}
          <div className="pointer-events-none absolute inset-y-0 z-10 -translate-x-1/2" style={{ left: pct(MOVE_AT) }}>
            <span className="absolute left-1/2 top-0 -translate-x-1/2 whitespace-nowrap rounded-full bg-ink px-2 py-0.5 font-mono text-[10px] font-semibold text-paper">
              site moves
            </span>
            <span className="absolute bottom-0 left-1/2 top-5 w-0 -translate-x-1/2 border-l-[1.5px] border-dashed border-ink-3" />
          </div>

          <div>
            <TrackLabel>example.com’s nameserver says</TrackLabel>
            <div className="relative h-7">
              <Bar from={0} to={MOVE_AT} className="border-line-3 bg-surface-3 text-ink-2">
                203.0.113.10
              </Bar>
              <Bar from={MOVE_AT} to={SPAN} className="border-accent-line bg-accent-soft text-accent-ink">
                203.0.113.99
              </Bar>
            </div>
          </div>

          <div>
            <TrackLabel>The resolver has cached</TrackLabel>
            <div className="relative h-7">
              {fills.map((f) => {
                const end = Math.min(f.until, SPAN);
                if (f.ip === 'new') {
                  return (
                    <Bar key={f.from} from={f.from} to={end} className="border-accent-line bg-accent-soft text-accent-ink">
                      {end - f.from >= 20 ? '203.0.113.99' : null}
                    </Bar>
                  );
                }
                return (
                  <React.Fragment key={f.from}>
                    <Bar from={f.from} to={Math.min(end, MOVE_AT)} className="border-line-3 bg-surface-3 text-ink-2">
                      {Math.min(end, MOVE_AT) - f.from >= 20 ? '203.0.113.10' : null}
                    </Bar>
                    <Bar from={Math.max(f.from, MOVE_AT)} to={end} className="border-bad-line bg-bad-soft text-bad">
                      {end - MOVE_AT >= 12 ? 'old address' : null}
                    </Bar>
                  </React.Fragment>
                );
              })}
            </div>
          </div>

          <div>
            <TrackLabel>Someone looks up example.com</TrackLabel>
            <div className="relative h-5">
              <div className="absolute inset-x-0 top-1/2 h-px bg-line-2" />
              {lookups.map((l) => (
                <span
                  key={l.t}
                  title={`${l.t} min: ${l.kind === 'miss' ? 'cache miss' : l.kind === 'hit' ? 'from cache' : 'old address, from cache'}`}
                  className={`absolute top-1/2 size-[11px] -translate-x-1/2 -translate-y-1/2 rounded-full border transition-colors duration-300 ${DOT[l.kind]}`}
                  style={{ left: pct(l.t) }}
                />
              ))}
            </div>
            <div className="relative mt-2 h-4 font-mono text-[10px] text-ink-4">
              {[0, 15, 30, 45, 60].map((m) => (
                <span
                  key={m}
                  className={`tabular absolute whitespace-nowrap ${m === 0 ? '' : m === 60 ? '-translate-x-full' : '-translate-x-1/2'}`}
                  style={{ left: pct(m) }}
                >
                  {m} min
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[12.5px] text-ink-3">
          <span className="inline-flex items-center gap-1.5">
            <span className="size-[11px] rounded-full border-2 border-info bg-surface" /> cache miss: ask the chain
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-[11px] rounded-full bg-accent" /> answered from cache
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-[11px] rounded-full bg-bad" /> old address, from cache
          </span>
        </div>

        <SceneLabel className="!mt-0 !text-[14px]">
          {ttl <= 1 ? (
            <>
              With a 1-minute TTL, <b>every lookup walks the chain</b>. Always fresh, but every visitor waits, and the
              nameserver answers {lookups.length} times instead of once.
            </>
          ) : stale > 0 ? (
            <>
              With a {ttlLabel} TTL, the cache saves {fromCache} slow lookups, but a change can take <b>up to {ttlLabel}</b>{' '}
              to reach everyone using this resolver.
            </>
          ) : (
            <>With a {ttlLabel} TTL, nobody was sent to the old server this time, but anyone could be for up to {ttlLabel}.</>
          )}
        </SceneLabel>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Code                                                                */
/* ------------------------------------------------------------------ */

const DIG_TWICE = `$ dig +noall +answer +stats example.com
example.com.        3600    IN    A    203.0.113.10
;; Query time: 48 msec
;; SERVER: 1.1.1.1#53(1.1.1.1) (UDP)

$ dig +noall +answer +stats example.com    # a minute later
example.com.        3542    IN    A    203.0.113.10
;; Query time: 1 msec
;; SERVER: 1.1.1.1#53(1.1.1.1) (UDP)`;

/* ------------------------------------------------------------------ */
/* The lesson                                                          */
/* ------------------------------------------------------------------ */

export default function Dns() {
  return (
    <>
      <Lead>
        Computers route by number; people remember names. DNS is the internet’s address book, but no single server holds
        all of it. A lookup walks down a tree, from the root to .com to the domain’s own servers, and every answer along
        the way is cached, so the full walk rarely has to happen.
      </Lead>

      <h2>Following the chain</h2>
      <p>
        Domain names are read right to left. <code>www.example.com</code> really ends in an invisible dot, the{' '}
        <b>root</b>. Below the root sit the{' '}
        <Term def="Top-level domain: the last part of a name, like .com, .org, .uk or .dev. Each one is run by an organisation that keeps a list of every domain under it.">
          top-level domains
        </Term>
        , and below each of those, millions of domains, each with its own{' '}
        <Term def="A DNS server that holds the official records for a domain. Its answers are the source of truth, which is why it is called authoritative.">
          authoritative nameservers
        </Term>
        . Each level only knows about the level directly below it. Watch a lookup walk down:
      </p>

      <Lookup />

      <p>
        Your laptop asks one question and gets one answer. All the legwork is done by the{' '}
        <Term def="The DNS server that answers your laptop’s questions by asking the root, TLD and authoritative servers in turn, then caching what it learns. Run by your ISP, your company, or a public service like 1.1.1.1 or 8.8.8.8.">
          recursive resolver
        </Term>
        , which follows each referral down the tree. The root and .com servers never know the final address; they only
        know who to ask next.
      </p>
      <p>
        In practice the resolver rarely visits the root at all. Referrals for .com are cached for days, so a lookup the
        cache can’t answer usually costs one trip, straight to the domain’s own nameserver.
      </p>

      <InProduction title="Thirteen names, well over a thousand machines">
        There are 13 root server names, from a.root-servers.net to m.root-servers.net, but each name is served by many
        machines around the world that share one IP address. Your packets reach whichever copy is closest, a trick called{' '}
        <i>anycast</i>. Public resolvers like 1.1.1.1 and 8.8.8.8 work the same way, which is why they answer in a few
        milliseconds from almost anywhere.
      </InProduction>

      <h2>Why it’s fast anyway: caching</h2>
      <p>
        Every DNS answer comes with a{' '}
        <Term def="Time to live: the number of seconds a DNS answer may be cached before it must be looked up again.">
          TTL
        </Term>
        , the number of seconds it may be cached. The resolver keeps the answer that long and hands it to everyone who
        asks. Your operating system and browser keep their own small caches too.
      </p>
      <p>
        Below, one resolver handles an hour of lookups for example.com from different people. Twenty-five minutes in,
        you move the site to a new server with a new address. Try each TTL.
      </p>

      <CacheLab />

      <p>
        There is no right TTL, only a trade-off. A long TTL makes lookups fast and spares your nameservers; a short one
        lets changes reach everyone sooner. Many sites settle on five minutes to an hour for records that might change,
        and a day or more for records that never do.
      </p>

      <Warning title="“DNS propagation” is just caches expiring">
        Changing a record doesn’t update anyone’s cache. Resolvers keep the old answer until its TTL runs out, so with a
        TTL of one day, some visitors reach the old server for up to a day. Before a migration, lower the TTL to a few
        minutes, then wait at least one <i>old</i> TTL so every cache has picked up the short one. Raise it again once
        the move is done.
      </Warning>

      <h2>What’s in a DNS record?</h2>
      <p>A domain’s nameserver holds a list of records. Each one has a name, a type, a TTL and a value:</p>

      <Table
        head={['Type', 'Points a name to', 'Example']}
        rows={[
          [<code key="a">A</code>, 'An IPv4 address', 'example.com → 203.0.113.10'],
          [<code key="aaaa">AAAA</code>, 'An IPv6 address', 'example.com → 2001:db8::10'],
          [<code key="cname">CNAME</code>, 'Another name (an alias)', 'www.example.com → example.com'],
          [<code key="mx">MX</code>, 'The servers that receive email', 'example.com → 10 mail.example.com'],
          [<code key="txt">TXT</code>, 'Free text, often for verification', '"v=spf1 include:_spf.example.net ~all"'],
          [<code key="ns">NS</code>, 'The domain’s nameservers', 'example.com → ns1.example.com'],
        ]}
      />

      <p>
        <code>dig</code> shows you exactly what a resolver answers. Run the same lookup twice and you can watch the
        cache at work: the second answer comes back almost instantly, with a TTL that has been counting down.
      </p>

      <CodeBlock
        lang="bash"
        title="The same question, asked twice"
        code={DIG_TWICE}
        highlight={[2, 7]}
        caption="Each answer line reads: name, seconds left in the cache, class (IN for internet), type, value. The first lookup took 48 ms; the cached one took 1 ms and has 58 seconds less to live."
      />

      <Deeper title="UDP, TCP, and who can see your lookups">
        <p>
          A DNS question and its answer usually fit in one small UDP packet each, sent to port 53. There is no
          connection to set up, which is why a lookup can take a single round trip. Answers too big for one packet fall
          back to TCP.
        </p>
        <p>
          Classic DNS is not encrypted. Anyone on the path, like the café Wi-Fi or your internet provider, can see every
          name you look up, and a malicious network could even forge answers. <b>DNS over TLS</b> (port 853) and{' '}
          <b>DNS over HTTPS</b> (port 443) encrypt the conversation with your resolver, and most browsers can use them.
          Separately, <b>DNSSEC</b> lets a resolver check that an answer was really signed by the domain’s owner.
        </p>
      </Deeper>

      <Quiz
        question="You change your site’s A record to a new server. The old record had a TTL of 3,600 seconds. Forty minutes later, some visitors still reach the old server. Why?"
        options={[
          'DNS changes must first spread through the root servers',
          'Their resolvers cached the old answer and may keep it for up to an hour',
          'The authoritative nameserver is still sending the old address',
          'Browsers never look a name up again once they have it',
        ]}
        answer={1}
        explain="The root servers never knew your address in the first place. Resolvers that fetched the record before the change are allowed to keep serving it until its one-hour TTL runs out. That waiting is all “propagation” really is."
      />

      <Takeaways
        items={[
          <>
            DNS is a <b>tree</b>: root servers point to top-level domain servers, which point to a domain’s{' '}
            <b>authoritative nameservers</b>, which hold the actual records.
          </>,
          <>
            Your <b>recursive resolver</b> walks that tree for you and <b>caches every answer</b> for its TTL, so most
            lookups take a millisecond.
          </>,
          <>
            TTL trades speed for freshness: long TTLs are fast and cheap, short ones let changes appear sooner.{' '}
            <b>Lower it before you migrate.</b>
          </>,
        ]}
      />
    </>
  );
}
