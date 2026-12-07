import { SITES, type ChapterMeta, type SiteSlug } from '../../data/sites';
import { SiteLayout } from '../../components/SiteLayout';
import {
  Callout,
  ChapterSection,
  CodeBlock,
  ConceptGrid,
  DeepDive,
  QuickCheck,
} from '../../components/LearningBlocks';
import { HeroPacketTracer } from './HeroPacketTracer';
import { RequestJourneyLab } from './RequestJourneyLab';
import { PacketEncapsulationLab } from './PacketEncapsulationLab';
import { CidrSubnetLab } from './CidrSubnetLab';
import { DnsResolverLab } from './DnsResolverLab';
import { TcpTlsLab } from './TcpTlsLab';
import { HttpLoadBalancerLab } from './HttpLoadBalancerLab';

const CHAPTERS: ChapterMeta[] = [
  {
    id: 'ch-01-url-journey',
    number: '01',
    title: 'What Happens When You Visit a URL?',
    difficulty: 'Beginner',
    readTime: '6 min',
  },
  {
    id: 'ch-02-layers-encapsulation',
    number: '02',
    title: 'Layers & Packet Encapsulation',
    difficulty: 'Beginner',
    readTime: '6 min',
  },
  {
    id: 'ch-03-ip-cidr-subnetting',
    number: '03',
    title: 'IP Addresses, CIDR & Subnetting',
    difficulty: 'Beginner',
    readTime: '7 min',
  },
  {
    id: 'ch-04-dns-phonebook',
    number: '04',
    title: 'DNS — The Distributed Phonebook',
    difficulty: 'Intermediate',
    readTime: '6 min',
  },
  {
    id: 'ch-05-tcp-tls',
    number: '05',
    title: 'TCP Reliability & TLS 1.3 Security',
    difficulty: 'Intermediate',
    readTime: '7 min',
  },
  {
    id: 'ch-06-http3-load-balancing',
    number: '06',
    title: 'HTTP/1.1 → HTTP/3 (QUIC) & Load Balancing',
    difficulty: 'Advanced',
    readTime: '7 min',
  },
  {
    id: 'ch-07-bgp-debugging',
    number: '07',
    title: 'BGP, Anycast & Production Debugging',
    difficulty: 'Advanced',
    readTime: '5 min',
  },
];

export default function NetworkingSite({
  onNavigateSite,
}: {
  onNavigateSite?: (slug: SiteSlug) => void;
}) {
  return (
    <SiteLayout
      site={SITES.networking}
      chapters={CHAPTERS}
      heroVisual={<HeroPacketTracer />}
      onNavigateSite={onNavigateSite}
    >
      {/* =====================================================================
          CHAPTER 01 — BEGINNER: WHAT HAPPENS WHEN YOU VISIT A URL?
      ===================================================================== */}
      <ChapterSection
        id="ch-01-url-journey"
        number="01"
        title="What Happens When You Visit a URL?"
        subtitle="Before touching a single scary acronym, trace the complete human-readable story of how a click in your browser travels across the planet and paints a webpage in 150 milliseconds."
        difficulty="Beginner"
        readTime="6 min read"
      >
        <p>
          Every time you type <code className="font-mono text-sm px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-slate-800 text-emerald-700 dark:text-emerald-300">https://api.oneuptime.com/v1/status</code> and hit Enter, your laptop pulls off a tiny miracle. Inside roughly a tenth of a second, your browser has to find the right server out of billions of machines, establish a reliable wire through dozens of unknown routers, lock down military-grade encryption with a stranger it has never met, ask for data, and render the answer.
        </p>

        <Callout type="analogy" title="Everyday Analogy: Calling a Friend in Another Country">
          Think of a web request like making a confidential phone call:
          <ul className="mt-2 list-disc pl-5 space-y-1">
            <li><strong>DNS</strong> is looking up your friend’s name in a contact book to get their actual phone number (an IP address).</li>
            <li><strong>TCP 3-Way Handshake</strong> is dialing and saying “Hello?” → “I hear you, can you hear me?” → “Loud and clear!”</li>
            <li><strong>TLS 1.3</strong> is verifying their voice ID and switching to a secret private code nobody on the line can eavesdrop on.</li>
            <li><strong>HTTP</strong> is the actual conversation (“Send me the status page” → “200 OK, here it is!”).</li>
          </ul>
        </Callout>

        <p>
          Notice a hidden cost in that story: before your browser can even ask for a single byte of HTML or JSON, a brand-new <strong>cold connection</strong> has to pay for three separate network round-trips (DNS + TCP + TLS). That is why browsers aggressively reuse open sockets with <strong>HTTP Keep-Alive</strong> and remember recent DNS answers in cache.
        </p>

        <RequestJourneyLab />

        <Callout type="takeaway" title="Why Latency Matters More Than Bandwidth">
          Upgrading from 100 Mbps to 1 Gbps Wi-Fi barely speeds up a cold API call, because the request payload is tiny — the bottleneck is <strong>Round-Trip Time (RTT)</strong> dictated by the speed of light through fiber! Cutting 3 setup round-trips with Keep-Alive and edge CDNs easily shaves <strong>100–200ms</strong> off every click.
        </Callout>

        <p>
          You can watch this exact handshake happen live from your own terminal using <code className="font-mono text-sm px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-slate-800">curl</code> with timing variables:
        </p>

        <CodeBlock
          filename="terminal — measure every millisecond phase with curl"
          language="bash"
          code={`curl -s -o /dev/null -w "\\
  DNS Lookup:    %{time_namelookup}s\\n\\
  TCP Connect:   %{time_connect}s\\n\\
  TLS Handshake: %{time_appconnect}s\\n\\
  First Byte:    %{time_starttransfer}s\\n\\
  Total Time:    %{time_total}s\\n" https://oneuptime.com

# Example Output (Cold Connection):
#   DNS Lookup:    0.024s  (24ms)
#   TCP Connect:   0.058s  (+34ms)
#   TLS Handshake: 0.094s  (+36ms)
#   First Byte:    0.138s  (+44ms)
#   Total Time:    0.149s  (149ms total)`}
        />
      </ChapterSection>

      {/* =====================================================================
          CHAPTER 02 — BEGINNER: LAYERS & PACKET ENCAPSULATION
      ===================================================================== */}
      <ChapterSection
        id="ch-02-layers-encapsulation"
        number="02"
        title="Layers & Packet Encapsulation (TCP/IP & OSI)"
        subtitle="How the internet stays sane: every network protocol wraps the layer above it like Russian nesting dolls, so Wi-Fi chips never need to understand HTTP."
        difficulty="Beginner"
        readTime="6 min read"
      >
        <p>
          Imagine if every time engineers invented a new web format like JSON or WebSockets, you had to throw away your Wi-Fi router and buy new fiber cables. That never happens because networking is built in strictly separated <strong>layers</strong>. Each layer solves exactly one job and treats everything inside it as an opaque box of bytes.
        </p>

        <Callout type="analogy" title="Everyday Analogy: Envelopes Inside Envelopes">
          When you ship an HTTP request, your operating system wraps it step by step:
          your <strong>HTTP letter (L7)</strong> goes inside a <strong>TCP tracked sleeve (L4)</strong> stamped with port numbers, which goes inside an <strong>IP global envelope (L3)</strong> stamped with source & destination IPs, which finally goes inside an <strong>Ethernet local courier pouch (L2)</strong> stamped with the next router’s hardware MAC address. When it arrives at the server, the server peels each wrapper off in reverse order!
        </Callout>

        <ConceptGrid
          cols={2}
          items={[
            {
              title: 'L7 · Application (OSI L5–L7)',
              badge: 'HTTP · DNS · TLS · gRPC',
              description:
                'What applications actually speak. Handles URLs, headers, JSON bodies, DNS queries, and encryption sessions.',
            },
            {
              title: 'L4 · Transport (OSI L4)',
              badge: 'TCP · UDP · Ports',
              description:
                'Delivers data to the right program on a machine using Port numbers (e.g., :443 HTTPS, :5432 Postgres) and handles reliability (TCP) or speed (UDP).',
            },
            {
              title: 'L3 · Network / Internet (OSI L3)',
              badge: 'IPv4 · IPv6 · ICMP',
              description:
                'Global end-to-end addressing and routing across networks. Routers read Destination IP and decrement TTL at every hop.',
            },
            {
              title: 'L2 · Data Link (OSI L1–L2)',
              badge: 'Ethernet · Wi-Fi · MAC',
              description:
                'Moves frames across ONE physical hop (your laptop → Wi-Fi router) using burned-in MAC addresses and checks for bit corruption via FCS.',
            },
          ]}
        />

        <PacketEncapsulationLab />

        <QuickCheck
          question="As your packet hops through 12 routers between New York and Frankfurt, which addresses get rewritten at EVERY router hop?"
          options={[
            'The L3 Source and Destination IP addresses change at every router.',
            'The L2 Source and Destination MAC addresses are rewritten on every hop, while L3 IPs stay end-to-end.',
            'The L4 TCP Destination Port changes from 443 to a new random number at each router.',
            'Nothing changes at all — Ethernet frames travel untouched across the entire internet.',
          ]}
          correctIndex={1}
          explanation="Ethernet (L2) MAC addresses only work inside a single local network link. At each hop, a router strips the incoming L2 frame, checks the L3 Destination IP (and decrements TTL by 1), and wraps the IP packet in a brand-new L2 frame addressed to the NEXT hop’s MAC!"
        />
      </ChapterSection>

      {/* =====================================================================
          CHAPTER 03 — BEGINNER: IP ADDRESSES, CIDR & SUBNETTING
      ===================================================================== */}
      <ChapterSection
        id="ch-03-ip-cidr-subnetting"
        number="03"
        title="IP Addresses, CIDR & Subnetting Made Effortless"
        subtitle="Demystify /24, /16, and /28 forever by seeing the real 32 binary bits underneath — plus private RFC 1918 networks and how NAT saved IPv4."
        difficulty="Beginner"
        readTime="7 min read"
      >
        <p>
          An IPv4 address like <code className="font-mono text-sm px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-slate-800">192.168.1.42</code> looks like four separate numbers, but to a router it is just one continuous <strong>32-bit binary number</strong> (four groups of 8 bits, called <em>octets</em>).
        </p>

        <p>
          <strong>CIDR notation</strong> (Classless Inter-Domain Routing) adds a slash like <code className="font-mono text-sm px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-slate-800 text-emerald-700 dark:text-emerald-300">/24</code>. That single number tells every router a simple rule: <em>“Lock the first 24 bits as the shared Network Prefix (street name). The remaining 8 bits identify individual hosts (house numbers) on that street.”</em>
        </p>

        <ConceptGrid
          cols={3}
          items={[
            {
              title: '10.0.0.0/8',
              badge: 'RFC 1918 · 16.7M IPs',
              description:
                'Huge private address space favored by cloud VPCs (AWS, GCP, Azure) and Kubernetes clusters because you can carve clean /16 and /24 blocks.',
            },
            {
              title: '172.16.0.0/12',
              badge: 'RFC 1918 · 1.04M IPs',
              description:
                'Medium private range (172.16.0.0 – 172.31.255.255). Famously used as the default bridge range for Docker containers (172.17.0.0/16).',
            },
            {
              title: '192.168.0.0/16',
              badge: 'RFC 1918 · 65,536 IPs',
              description:
                'Familiar home and small-office Wi-Fi networks (usually sliced into 192.168.1.0/24). Never routable directly on the public internet.',
            },
          ]}
        />

        <p>
          Because there are only 2<sup>32</sup> (~4.3 billion) IPv4 addresses on Earth — far fewer than the tens of billions of phones, laptops, and IoT sensors — homes and offices reuse those private RFC 1918 ranges behind <strong>NAT (Network Address Translation)</strong>, while <strong>IPv6</strong> solves the shortage permanently with 128-bit addresses (3.4 × 10<sup>38</sup> IPs!).
        </p>

        <CidrSubnetLab />

        <Callout type="warning" title="Production Cloud Gotcha: Overlapping VPC CIDRs">
          Never put both your Staging VPC and Production VPC on <code className="font-mono text-xs">10.0.0.0/16</code>! The day you need VPC Peering, VPN access, or multi-cluster Kubernetes routing between them, overlapping CIDR ranges will make routing ambiguous and force a painful re-IP migration. Assign distinct blocks like <code className="font-mono text-xs">10.10.0.0/16</code> (prod) and <code className="font-mono text-xs">10.20.0.0/16</code> (staging).
        </Callout>

        <DeepDive title="How NAT, PAT & Ephemeral Ports Let 50 Devices Share 1 Public IP">
          <p>
            When your laptop (<code className="font-mono text-xs">192.168.1.42:54321</code>) and your phone (<code className="font-mono text-xs">192.168.1.43:54321</code>) both open HTTPS connections to <code className="font-mono text-xs">104.21.48.12:443</code>, your home router uses <strong>PAT (Port Address Translation)</strong> — a flavor of NAT.
          </p>
          <p>
            It rewrites both source IPs to your ISP’s single public IP (say <code className="font-mono text-xs">203.0.113.9</code>), assigns each flow a unique public source port (<code className="font-mono text-xs">:61001</code> for your laptop, <code className="font-mono text-xs">:61002</code> for your phone), and stores the mapping in its <strong>conntrack NAT table</strong>. When replies come back to <code className="font-mono text-xs">203.0.113.9:61001</code>, the router translates it straight back to your laptop!
          </p>
          <p>
            <strong>NAT Traversal:</strong> Because inbound packets with no existing NAT entry are dropped by default, peer-to-peer apps (WebRTC video calls, WireGuard/Tailscale VPNs) use <strong>STUN</strong> to discover their public mapped port, perform <strong>UDP hole punching</strong>, or fall back to a <strong>TURN</strong> relay when stuck behind strict symmetric NATs or Carrier-Grade NAT (<code className="font-mono text-xs">100.64.0.0/10</code>).
          </p>
        </DeepDive>

        <QuickCheck
          question="You carve a small /28 subnet (e.g. 10.0.1.32/28) for a set of database nodes. How many standard usable host IPs can you assign inside it?"
          options={[
            '16 usable IPs (2⁴)',
            '14 usable IPs (2⁴ − 2, reserving Network and Broadcast addresses)',
            '28 usable IPs',
            '254 usable IPs',
          ]}
          correctIndex={1}
          explanation="A /28 leaves 32 − 28 = 4 host bits, giving 2⁴ = 16 total addresses. The lowest address (.32) is the Network ID and the highest (.47) is the Broadcast address, leaving 14 usable IPs (.33 through .46). Note that cloud providers like AWS reserve 3 additional IPs (.33 router, .34 DNS, .35 future), leaving 11 usable in AWS VPCs!"
        />
      </ChapterSection>

      {/* =====================================================================
          CHAPTER 04 — INTERMEDIATE: DNS — THE DISTRIBUTED PHONEBOOK
      ===================================================================== */}
      <ChapterSection
        id="ch-04-dns-phonebook"
        number="04"
        title="DNS — The Internet's Distributed Phonebook"
        subtitle="Why no single computer stores every domain on Earth — and how recursive resolvers, hierarchy, and TTL caches turn human names into IPs in milliseconds."
        difficulty="Intermediate"
        readTime="6 min read"
      >
        <p>
          Humans love names like <code className="font-mono text-sm px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-slate-800">unpacknetworking.com</code>; routers only speak IP numbers. Rather than maintaining one fragile giant spreadsheet of every domain on Earth, the <strong>Domain Name System (DNS)</strong> splits ownership into a global upside-down tree: <strong>Root (.) → Top-Level Domain (.com, .io, .org) → Authoritative Nameservers</strong>.
        </p>

        <ConceptGrid
          cols={3}
          items={[
            {
              title: 'A & AAAA Records',
              badge: 'IPv4 / IPv6',
              description:
                'Maps a hostname directly to an IPv4 address (A, e.g. 104.21.48.12) or a 128-bit IPv6 address (AAAA).',
            },
            {
              title: 'CNAME Record',
              badge: 'Alias',
              description:
                'Points one hostname to another canonical hostname (e.g. www.example.com → example.netlify.app). Cannot be placed on the bare apex domain in standard DNS.',
            },
            {
              title: 'NS Record',
              badge: 'Delegation',
              description:
                'Names the Authoritative Nameservers (e.g. ns1.cloudflare.com) that hold the official source of truth for a domain zone.',
            },
            {
              title: 'MX Record',
              badge: 'Email',
              description:
                'Directs incoming email to mail exchange servers along with a priority number (lower number = tried first).',
            },
            {
              title: 'TXT Record',
              badge: 'Verification & Auth',
              description:
                'Arbitrary text strings widely used for domain ownership verification, SPF, DKIM, and DMARC anti-spoofing email security.',
            },
            {
              title: 'TTL (Time To Live)',
              badge: 'Cache Clock',
              description:
                'Every record carries a TTL in seconds (e.g. 60s or 3600s) telling recursive resolvers how long they may cache the answer before asking again.',
            },
          ]}
        />

        <DnsResolverLab />

        <Callout type="warning" title="Myth Busted: DNS Changes Don't 'Propagate' — Old Caches Expire!">
          When you update an <code className="font-mono text-xs">A</code> record during a server migration, nobody pushes that change out across the planet. Instead, recursive resolvers around the world keep serving the old IP until its previous <strong>TTL</strong> hits zero! <strong>Pro tip:</strong> 24 hours before any production cutover, lower your record’s TTL from <code className="font-mono text-xs">3600s</code> (1 hour) down to <code className="font-mono text-xs">60s</code> so switchover happens cleanly in under a minute.
        </Callout>

        <CodeBlock
          filename="terminal — trace the full DNS hierarchy yourself with dig"
          language="bash"
          tabs={[
            {
              label: 'dig +trace',
              code: `# Walk Root (.) -> .com TLD -> Authoritative NS step by step!
dig +trace api.oneuptime.com A

# Key lines you'll see:
# .                       518400 IN NS a.root-servers.net.
# com.                    172800 IN NS a.gtld-servers.net.
# oneuptime.com.          172800 IN NS dana.ns.cloudflare.com.
# api.oneuptime.com.      300    IN A  104.21.48.12`,
            },
            {
              label: 'dig @1.1.1.1 (TTL check)',
              code: `# Query Cloudflare's recursive resolver and watch the TTL tick down
dig @1.1.1.1 api.oneuptime.com A +noall +answer

# First run:
# api.oneuptime.com.   298   IN   A   104.21.48.12
# Run again 10 seconds later:
# api.oneuptime.com.   288   IN   A   104.21.48.12`,
            },
          ]}
        />
      </ChapterSection>

      {/* =====================================================================
          CHAPTER 05 — INTERMEDIATE: TCP RELIABILITY & TLS 1.3 SECURITY
      ===================================================================== */}
      <ChapterSection
        id="ch-05-tcp-tls"
        number="05"
        title="TCP Reliability, Flow Control & TLS 1.3 Security"
        subtitle="The raw IP layer drops, duplicates, and scrambles packets without apology. Here is how TCP turns chaotic wires into an ordered stream — and how TLS 1.3 encrypts it in 1-RTT."
        difficulty="Intermediate"
        readTime="7 min read"
      >
        <p>
          IP (Layer 3) is strictly <em>best-effort</em>: if a router’s queue overflows in Chicago, it silently throws packets in the trash. At Layer 4, engineers choose between two foundational transport philosophies:
        </p>

        <ConceptGrid
          cols={2}
          items={[
            {
              title: 'TCP (Transmission Control Protocol)',
              badge: 'Reliable · Ordered',
              description:
                'Connection-oriented (SYN/SYN-ACK/ACK). Numbers every byte, detects loss via ACKs, retransmits missing pieces, reorders scrambled arrivals, and throttles speed when the network congests. Powers HTTP/1.1, HTTP/2, SSH, Postgres.',
            },
            {
              title: 'UDP (User Datagram Protocol)',
              badge: 'Fast · Minimal 8B Header',
              description:
                'Fire-and-forget datagrams with zero handshake and zero built-in retransmission. Ideal when stale data is useless (Zoom calls, online games, DNS) — or when a modern protocol like QUIC builds smarter reliability on top!',
            },
          ]}
        />

        <p>
          TCP balances two distinct throttles simultaneously: <strong>Flow Control</strong> (using the receiver’s advertised window so a fast server doesn’t overwhelm a tiny smartphone’s RAM) and <strong>Congestion Control</strong> (using the sender’s <code className="font-mono text-sm px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-slate-800">cwnd</code> so senders don’t melt shared internet routers). On top of TCP, <strong>TLS 1.3</strong> locks down privacy and server identity in a single round-trip using ephemeral <strong>Diffie-Hellman (X25519)</strong> key exchange and <strong>X.509 certificate chains</strong>.
        </p>

        <TcpTlsLab />

        <DeepDive title="TCP Slow Start, AIMD Sawtooth vs Google BBR & Bufferbloat">
          <p>
            A brand-new TCP connection has no idea whether it is running over a 10 Gbps data-center link or a congested airplane Wi-Fi hotspot. So it begins in <strong>Slow Start</strong> (usually initial <code className="font-mono text-xs">cwnd = 10 MSS</code> ≈ 14.6 KB) and doubles <code className="font-mono text-xs">cwnd</code> every clean RTT until hitting <code className="font-mono text-xs">ssthresh</code> or seeing a packet drop.
          </p>
          <p>
            Traditional algorithms (Reno, CUBIC) treat <strong>packet loss</strong> as the signal that a router buffer is full — creating the classic <em>AIMD (Additive Increase, Multiplicative Decrease)</em> sawtooth. On modern routers with huge bloated memory queues (<strong>bufferbloat</strong>), latency can spike by 500ms+ before a single packet finally drops! Modern <strong>TCP BBR</strong> solves this by probing actual bottleneck bandwidth and minimum RTT instead of waiting for queues to overflow.
          </p>
        </DeepDive>

        <CodeBlock
          filename="terminal — inspect live TLS 1.3 certificates & TCP sockets"
          language="bash"
          tabs={[
            {
              label: 'openssl s_client (TLS 1.3)',
              code: `# Inspect the TLS version, cipher suite, and full X.509 certificate chain
echo | openssl s_client -connect oneuptime.com:443 -servername oneuptime.com 2>/dev/null \\
  | openssl x509 -noout -subject -issuer -dates

# Verify negotiated protocol & cipher:
# Protocol  : TLSv1.3
# Cipher    : TLS_AES_256_GCM_SHA384
# notBefore : Jan 12 00:00:00 2026 GMT
# notAfter  : Apr 12 23:59:59 2026 GMT`,
            },
            {
              label: 'ss -tulnp (Linux sockets)',
              code: `# List all listening TCP/UDP sockets, ports, and owning processes
ss -tulnp

# Netid  State   Local Address:Port   Process
# tcp    LISTEN  0.0.0.0:443          users:(("nginx",pid=1402,fd=6))
# tcp    LISTEN  127.0.0.1:5432       users:(("postgres",pid=891,fd=5))
# udp    UNCONN  0.0.0.0:443          users:(("nginx",pid=1402,fd=9)) # HTTP/3 QUIC!`,
            },
          ]}
        />
      </ChapterSection>

      {/* =====================================================================
          CHAPTER 06 — ADVANCED: HTTP/1.1 → HTTP/3 (QUIC) & LOAD BALANCING
      ===================================================================== */}
      <ChapterSection
        id="ch-06-http3-load-balancing"
        number="06"
        title="HTTP/1.1 vs HTTP/2 vs HTTP/3 (QUIC) & Load Balancing"
        subtitle="Why multiplexing over TCP hit a subtle wall called Head-of-Line blocking, how QUIC over UDP solved it, and how load balancers distribute millions of requests safely."
        difficulty="Advanced"
        readTime="7 min read"
      >
        <p>
          Web pages don’t fetch one file — they fetch dozens of scripts, stylesheets, images, and API calls at once. Each generation of HTTP evolved to remove a deeper layer of <strong>Head-of-Line (HoL) blocking</strong>:
        </p>

        <ul className="list-disc pl-6 space-y-2">
          <li>
            <strong>HTTP/1.1 (1997):</strong> One request at a time per TCP socket. Browsers hacked around this by opening <strong>6 parallel TCP connections per domain</strong> — wasting handshakes, memory, and slow-start capacity.
          </li>
          <li>
            <strong>HTTP/2 (2015):</strong> Introduced binary framing and <strong>multiplexing</strong> so dozens of streams share ONE TCP connection. Huge win on clean links — <em>until a single TCP packet drops!</em> Because TCP enforces strict byte order across the entire socket, every unrelated HTTP/2 stream freezes while TCP retransmits that one missing segment.
          </li>
          <li>
            <strong>HTTP/3 / QUIC (2022):</strong> Moves multiplexing down to <strong>QUIC over UDP</strong>! TLS 1.3 is baked right into the 1-RTT QUIC handshake, every stream recovers independently without freezing neighbors, and a Connection ID lets your phone roam seamlessly from <strong>Wi-Fi to 5G</strong> without dropping the connection!
          </li>
        </ul>

        <p>
          On the server side, a single machine can’t handle global traffic or survive hardware crashes alone. That is where <strong>Load Balancers</strong> step in — operating either at <strong>Layer 4</strong> or <strong>Layer 7</strong>:
        </p>

        <ConceptGrid
          cols={2}
          items={[
            {
              title: 'L4 Load Balancer (Transport)',
              badge: 'TCP / UDP Pass-Through',
              description:
                'Routes purely on IP + Port (e.g. AWS NLB, IPVS, HAProxy TCP mode). Ultra-low latency, preserves client TLS untouched straight to backends, handles millions of packets/sec — but cannot read HTTP paths or headers.',
            },
            {
              title: 'L7 Load Balancer (Application)',
              badge: 'HTTP / gRPC / TLS Aware',
              description:
                'Terminates TLS and inspects URLs, cookies, headers, and gRPC methods (e.g. NGINX, Envoy, AWS ALB). Enables path routing (/api vs /static), canary splits, rate limiting, and smart HTTP/2 → backend connection pooling.',
            },
          ]}
        />

        <HttpLoadBalancerLab />

        <Callout type="takeaway" title="Choosing Load Balancing Algorithms in Production">
          <strong>Round Robin</strong> works great when every request costs roughly the same CPU. Switch to <strong>Least Connections</strong> (or Power-of-Two-Choices) whenever request latency varies wildly (like fast cache hits mixed with heavy PDF exports). Use <strong>Consistent Hashing</strong> when backends hold warm in-memory caches or WebSocket state so the same user key lands on the same node!
        </Callout>

        <QuickCheck
          question="Why does HTTP/3 (QUIC) run on top of UDP instead of TCP?"
          options={[
            'Because UDP is always encrypted by default and doesn’t need TLS certificates.',
            'Because TCP forces strict global byte ordering across a single socket, causing one lost packet to stall ALL multiplexed streams (TCP Head-of-Line blocking). QUIC over UDP implements independent per-stream reliability.',
            'Because HTTP/3 does not care if images or JSON bytes get lost in transit.',
            'Because routers no longer support TCP on port 443.',
          ]}
          correctIndex={1}
          explanation="HTTP/3 is 100% reliable! It doesn’t skip retransmission — instead, QUIC implements loss recovery, congestion control, and TLS 1.3 cleanly inside user-space over UDP so a dropped packet only pauses the single stream it belonged to, never blocking sibling streams."
        />
      </ChapterSection>

      {/* =====================================================================
          CHAPTER 07 — ADVANCED: BGP, ANYCAST & PRODUCTION DEBUGGING
      ===================================================================== */}
      <ChapterSection
        id="ch-07-bgp-debugging"
        number="07"
        title="Global Routing (BGP & Anycast) & Production Debugging"
        subtitle="How independent ISPs glue the internet together with BGP, why Cloudflare's 1.1.1.1 exists in 300+ cities simultaneously, and the battle-tested CLI playbook for real outages."
        difficulty="Advanced"
        readTime="5 min read"
      >
        <p>
          The internet isn’t one company’s network — it is roughly 75,000 independent networks called <strong>Autonomous Systems (AS)</strong> (ISPs, universities, AWS, Cloudflare, Google) stitched together by <strong>BGP (Border Gateway Protocol)</strong>. Every AS announces which IP prefixes it owns (e.g. “AS13335 owns <code className="font-mono text-sm px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-slate-800">1.1.1.0/24</code>”) to its neighbors so routers worldwide compute the shortest path across continents.
        </p>

        <p>
          <strong>Anycast</strong> turns BGP into a global load balancer: instead of advertising an IP prefix from just one city, a CDN or DNS provider advertises the <em>exact same IP prefix</em> from 300+ data centers worldwide. BGP naturally steers a user in Tokyo to the Tokyo edge and a user in London to London — and if a data center loses power, withdrawing its BGP route automatically drains traffic to the next nearest city within seconds!
        </p>

        <DeepDive title="BGP Route Hijacks, Route Leaks & How RPKI Protects the Internet">
          <p>
            Historically, BGP ran completely on the honor system: if a misconfigured ISP accidentally announced <code className="font-mono text-xs">104.21.48.0/24</code> with a shorter path, neighboring routers blindly trusted it and blackholed traffic globally (a <strong>BGP hijack</strong> or <strong>route leak</strong>).
          </p>
          <p>
            Modern networks deploy <strong>RPKI (Resource Public Key Infrastructure)</strong>: prefix owners cryptographically sign a <strong>ROA (Route Origin Authorization)</strong> stating which exact AS number is allowed to originate their CIDR block. Tier-1 carriers run <strong>Route Origin Validation (ROV)</strong> to automatically drop invalid BGP announcements before they spread.
          </p>
        </DeepDive>

        <h3 className="text-lg font-extrabold text-slate-900 dark:text-white pt-2">
          Production Network Triage Playbook
        </h3>
        <p>
          When an alert fires at 3 AM saying <em>“API unreachable”</em>, debug systematically from bottom to top instead of guessing. Match the symptom to the exact diagnostic command:
        </p>

        <ConceptGrid
          cols={3}
          items={[
            {
              title: 'NXDOMAIN / Wrong IP',
              badge: 'DNS · Layer 7',
              description:
                'Run dig +trace to verify authoritative records and check whether stale TTLs or broken NS delegation are returning the wrong address.',
            },
            {
              title: 'Connection Refused / Timeout',
              badge: 'TCP / Firewall · L3–L4',
              description:
                'RST ("Connection refused") means packets reached the host but nothing listens on that port (check ss -tulnp). Timeout means a firewall, security group, or route silently dropped SYN.',
            },
            {
              title: 'SSL_ERROR / Cert Expired',
              badge: 'TLS 1.3 · Crypto',
              description:
                'Run openssl s_client -servername to check expiration dates, missing Intermediate CA certificates, or SNI mismatches on multi-tenant load balancers.',
            },
          ]}
        />

        <CodeBlock
          filename="production-triage-cheatsheet.sh"
          language="bash"
          tabs={[
            {
              label: '1. curl -v (Full Flow)',
              code: `# See DNS IP chosen, TLS 1.3 handshake, ALPN (h2/h3), and HTTP headers
curl -v --http2 https://api.oneuptime.com/v1/health

# Look for:
# * Connected to api.oneuptime.com (104.21.48.12) port 443
# * ALPN: server accepted h2
# * SSL connection using TLSv1.3 / TLS_AES_256_GCM_SHA384
# < HTTP/2 200`,
            },
            {
              label: '2. dig +trace (DNS)',
              code: `# Bypass local caches and prove which nameserver returns what
dig +trace +nodnssec api.oneuptime.com A

# Check if a specific resolver sees your new record yet:
dig @8.8.8.8 api.oneuptime.com A +short
dig @1.1.1.1 api.oneuptime.com A +short`,
            },
            {
              label: '3. ss & mtr (Sockets & Hops)',
              code: `# Verify local process is listening on 0.0.0.0:443 (not just 127.0.0.1!)
ss -tulnp | grep 443

# Trace live per-hop packet loss & RTT across every router to destination
mtr --report --report-cycles 10 api.oneuptime.com`,
            },
            {
              label: '4. openssl (TLS Cert)',
              code: `# Check cert expiry & verify full chain validity (Exit code 0 = trusted)
echo | openssl s_client -connect api.oneuptime.com:443 -servername api.oneuptime.com 2>/dev/null \\
  | grep -E "Verify return code|Protocol|Cipher"

# Verify return code: 0 (ok)`,
            },
          ]}
        />

        <Callout type="takeaway" title="You Now Own the Complete Mental Model">
          From 32 binary CIDR bits and Ethernet MAC frames to recursive DNS caches, TCP congestion sawtooths, TLS 1.3 1-RTT handshakes, QUIC streams, L7 load balancing, and global BGP Anycast — every “mysterious” network error in production now maps to a concrete layer you can inspect, measure, and fix with confidence.
        </Callout>
      </ChapterSection>
    </SiteLayout>
  );
}
