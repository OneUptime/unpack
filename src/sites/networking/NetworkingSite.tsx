import { SITES, type ChapterMeta, type SiteSlug } from '../../data/sites';
import { SiteLayout } from '../../components/SiteLayout';
import {
  Callout,
  ChapterSection,
  CodeBlock,
  ConceptGrid,
  DeepDive,
  KeyPoints,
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
    readTime: '3 min',
  },
  {
    id: 'ch-02-layers-encapsulation',
    number: '02',
    title: 'Layers & Packet Encapsulation',
    difficulty: 'Beginner',
    readTime: '3 min',
  },
  {
    id: 'ch-03-ip-cidr-subnetting',
    number: '03',
    title: 'IP Addresses, CIDR & Subnetting',
    difficulty: 'Beginner',
    readTime: '4 min',
  },
  {
    id: 'ch-04-dns-phonebook',
    number: '04',
    title: 'DNS — The Distributed Phonebook',
    difficulty: 'Intermediate',
    readTime: '4 min',
  },
  {
    id: 'ch-05-tcp-tls',
    number: '05',
    title: 'TCP Reliability & TLS 1.3 Security',
    difficulty: 'Intermediate',
    readTime: '4 min',
  },
  {
    id: 'ch-06-http3-load-balancing',
    number: '06',
    title: 'HTTP/3 (QUIC) & Load Balancing',
    difficulty: 'Advanced',
    readTime: '4 min',
  },
  {
    id: 'ch-07-bgp-debugging',
    number: '07',
    title: 'BGP, Anycast & Production Debugging',
    difficulty: 'Advanced',
    readTime: '4 min',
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
        subtitle="Trace how one browser click crosses the planet and paints a page in 150ms."
        difficulty="Beginner"
        readTime="3 min read"
      >
        <KeyPoints
          title="The 150ms Journey"
          points={[
            {
              lead: 'DNS finds the IP.',
              text: 'Your browser translates a human domain name into a routable server IP address.',
            },
            {
              lead: 'TCP opens the pipe.',
              text: 'A three-way SYN/SYN-ACK/ACK handshake establishes a reliable byte stream between endpoints.',
            },
            {
              lead: 'TLS locks encryption.',
              text: 'TLS 1.3 verifies server identity and negotiates encrypted session keys in one round-trip.',
            },
            {
              lead: 'Keep-Alive cuts latency.',
              text: 'Reusing warm sockets skips three setup round-trips and shaves 100–200ms off clicks.',
            },
          ]}
        />

        <RequestJourneyLab />

        <Callout type="analogy" title="Calling a Friend Abroad">
          <strong>DNS</strong> looks up the phone number, <strong>TCP</strong> confirms both sides
          can hear each other, and <strong>TLS</strong> switches to a secret private code. Only then
          does <strong>HTTP</strong> hold the actual conversation.
        </Callout>

        <Callout type="takeaway" title="Latency Beats Bandwidth on Cold Calls">
          Upgrading from 100 Mbps to 1 Gbps barely speeds up small API requests because{' '}
          <strong>Round-Trip Time (RTT)</strong> dominates setup. Keep-Alive reuse and edge CDNs cut
          extra round-trips where fiber physics hurts most.
        </Callout>

        <CodeBlock
          filename="curl-timing.sh"
          language="bash"
          code={`curl -s -o /dev/null -w "\\
  DNS: %{time_namelookup}s | TCP: %{time_connect}s\\n\\
  TLS: %{time_appconnect}s | TTFB: %{time_starttransfer}s\\n\\
  Total: %{time_total}s\\n" https://oneuptime.com
# Cold call: DNS 24ms -> TCP 58ms -> TLS 94ms -> Total 149ms`}
        />
      </ChapterSection>

      {/* =====================================================================
          CHAPTER 02 — BEGINNER: LAYERS & PACKET ENCAPSULATION
      ===================================================================== */}
      <ChapterSection
        id="ch-02-layers-encapsulation"
        number="02"
        title="Layers & Packet Encapsulation"
        subtitle="Every network layer wraps the one above it so hardware never needs to read HTTP."
        difficulty="Beginner"
        readTime="3 min read"
      >
        <KeyPoints
          title="Layered Architecture"
          points={[
            {
              lead: 'Strict separation.',
              text: 'Each layer solves one narrow problem and treats inner bytes as an opaque payload.',
            },
            {
              lead: 'Nested encapsulation.',
              text: 'Outgoing data gets wrapped in L7, L4, L3, and L2 headers before hitting the wire.',
            },
            {
              lead: 'Hop-by-hop MACs.',
              text: 'Routers rewrite L2 MAC headers at every hop while keeping end-to-end L3 IPs intact.',
            },
          ]}
        />

        <PacketEncapsulationLab />

        <ConceptGrid
          cols={2}
          items={[
            {
              title: 'L7 · Application',
              badge: 'HTTP · DNS · TLS',
              description:
                'Speaks URLs, headers, JSON payloads, DNS queries, and encrypted application sessions.',
            },
            {
              title: 'L4 · Transport',
              badge: 'TCP · UDP · Ports',
              description:
                'Routes traffic to specific processes via ports and provides reliability or raw speed.',
            },
            {
              title: 'L3 · Network',
              badge: 'IPv4 · IPv6 · ICMP',
              description:
                'Handles global end-to-end addressing and decrements TTL across every router hop.',
            },
            {
              title: 'L2 · Data Link',
              badge: 'Ethernet · Wi-Fi · MAC',
              description:
                'Moves frames across one local physical link using hardware MAC addresses.',
            },
          ]}
        />

        <Callout type="analogy" title="Envelopes Inside Envelopes">
          Your HTTP letter goes inside a TCP port sleeve, an IP global envelope, and an Ethernet
          local courier pouch. The destination server peels each wrapper off in exact reverse order.
        </Callout>

        <QuickCheck
          question="As your packet hops through 12 routers between New York and Frankfurt, which addresses get rewritten at EVERY router hop?"
          options={[
            'The L3 Source and Destination IP addresses change at every router.',
            'The L2 Source and Destination MAC addresses are rewritten on every hop, while L3 IPs stay end-to-end.',
            'The L4 TCP Destination Port changes from 443 to a new random number at each router.',
            'Nothing changes at all — Ethernet frames travel untouched across the entire internet.',
          ]}
          correctIndex={1}
          explanation="L2 MAC addresses only span one local link. Each router strips the L2 frame, checks Destination IP and decrements TTL, then wraps the packet in a new L2 frame for the next hop."
        />
      </ChapterSection>

      {/* =====================================================================
          CHAPTER 03 — BEGINNER: IP ADDRESSES, CIDR & SUBNETTING
      ===================================================================== */}
      <ChapterSection
        id="ch-03-ip-cidr-subnetting"
        number="03"
        title="IP Addresses, CIDR & Subnetting"
        subtitle="Demystify /24 and /28 by seeing the 32 binary bits, RFC 1918 ranges, and NAT."
        difficulty="Beginner"
        readTime="4 min read"
      >
        <KeyPoints
          title="Addressing Essentials"
          points={[
            {
              lead: '32 binary bits.',
              text: 'Every IPv4 address is one continuous 32-bit number split into four 8-bit octets.',
            },
            {
              lead: 'CIDR prefix split.',
              text: 'The slash number locks network prefix bits and leaves the remaining bits for hosts.',
            },
            {
              lead: 'Private RFC 1918.',
              text: 'Internal networks reuse private ranges behind NAT while IPv6 unlocks 128-bit address space.',
            },
          ]}
        />

        <CidrSubnetLab />

        <ConceptGrid
          cols={3}
          items={[
            {
              title: '10.0.0.0/8',
              badge: '16.7M IPs',
              description:
                'Massive private space favored by cloud VPCs and Kubernetes for clean /16 slicing.',
            },
            {
              title: '172.16.0.0/12',
              badge: '1.04M IPs',
              description:
                'Medium private range famously used for default Docker container bridges (172.17.0.0/16).',
            },
            {
              title: '192.168.0.0/16',
              badge: '65K IPs',
              description:
                'Standard home and small-office Wi-Fi space, never routable on the public internet.',
            },
          ]}
        />

        <Callout type="warning" title="Avoid Overlapping Cloud VPC CIDRs">
          Never assign <code className="font-mono text-xs">10.0.0.0/16</code> to both Staging and
          Production VPCs. Overlapping blocks break VPC peering and VPNs later—carve distinct ranges
          like <code className="font-mono text-xs">10.10.0.0/16</code> and{' '}
          <code className="font-mono text-xs">10.20.0.0/16</code> upfront.
        </Callout>

        <DeepDive title="How NAT, PAT & Hole Punching Let 50 Devices Share 1 IP">
          <ul className="list-disc pl-5 space-y-2">
            <li>
              <strong>Port Address Translation (PAT):</strong> Your router rewrites private source
              IPs to one public IP and assigns unique ephemeral source ports.
            </li>
            <li>
              <strong>Conntrack NAT table:</strong> Reply packets match the mapped port in router
              memory and forward straight back to the originating device.
            </li>
            <li>
              <strong>NAT traversal:</strong> Peer-to-peer apps (WebRTC, Tailscale) use{' '}
              <strong>STUN</strong> and UDP hole punching, falling back to <strong>TURN</strong>{' '}
              relays behind strict CGNAT (<code className="font-mono text-xs">100.64.0.0/10</code>).
            </li>
          </ul>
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
          explanation="A /28 leaves 4 host bits (16 addresses), minus Network ID (.32) and Broadcast (.47), giving 14 usable IPs (AWS reserves 3 more, leaving 11)."
        />
      </ChapterSection>

      {/* =====================================================================
          CHAPTER 04 — INTERMEDIATE: DNS — THE DISTRIBUTED PHONEBOOK
      ===================================================================== */}
      <ChapterSection
        id="ch-04-dns-phonebook"
        number="04"
        title="DNS — The Distributed Phonebook"
        subtitle="See how recursive resolvers, hierarchy, and TTL caches turn domain names into IPs."
        difficulty="Intermediate"
        readTime="4 min read"
      >
        <KeyPoints
          title="How DNS Scales Globally"
          points={[
            {
              lead: 'Hierarchical tree.',
              text: 'DNS splits ownership from Root (.) to TLD (.com) to Authoritative Nameservers.',
            },
            {
              lead: 'Recursive resolvers.',
              text: 'Resolvers like 1.1.1.1 walk the tree on your behalf and cache every answer.',
            },
            {
              lead: 'TTL controls freshness.',
              text: 'Records stay cached until their Time To Live countdown hits zero—nothing gets pushed.',
            },
          ]}
        />

        <DnsResolverLab />

        <ConceptGrid
          cols={3}
          items={[
            {
              title: 'A & AAAA',
              badge: 'IPv4 / IPv6',
              description:
                'Maps a hostname directly to an IPv4 address (A) or 128-bit IPv6 address (AAAA).',
            },
            {
              title: 'CNAME',
              badge: 'Alias',
              description:
                'Points one hostname to another canonical name; disallowed at bare apex domains.',
            },
            {
              title: 'NS',
              badge: 'Delegation',
              description:
                'Identifies the authoritative nameservers holding the official zone records for a domain.',
            },
            {
              title: 'MX',
              badge: 'Email',
              description:
                'Directs incoming mail to exchange servers ordered by lowest priority number first.',
            },
            {
              title: 'TXT',
              badge: 'Auth & Verify',
              description:
                'Carries domain verification tokens plus SPF, DKIM, and DMARC anti-spoofing policies.',
            },
            {
              title: 'TTL',
              badge: 'Cache Clock',
              description:
                'Tells recursive resolvers how many seconds they may cache a DNS response.',
            },
          ]}
        />

        <Callout type="warning" title="DNS Doesn’t Propagate—Caches Expire">
          Updating an <code className="font-mono text-xs">A</code> record never pushes changes
          globally; resolvers keep serving the old IP until its TTL hits zero. Lower TTL from{' '}
          <code className="font-mono text-xs">3600s</code> to{' '}
          <code className="font-mono text-xs">60s</code> a day before cutovers.
        </Callout>

        <CodeBlock
          filename="dns-diagnostics.sh"
          language="bash"
          tabs={[
            {
              label: 'dig +trace',
              code: `# Walk Root (.) -> .com TLD -> Authoritative NS live
dig +trace api.oneuptime.com A
# .                 518400 IN NS a.root-servers.net.
# com.              172800 IN NS a.gtld-servers.net.
# oneuptime.com.    172800 IN NS dana.ns.cloudflare.com.
# api.oneuptime.com.   300 IN A  104.21.48.12`,
            },
            {
              label: 'TTL Check',
              code: `# Query 1.1.1.1 twice and watch cached TTL tick down
dig @1.1.1.1 api.oneuptime.com A +noall +answer
# First run:  api.oneuptime.com. 298 IN A 104.21.48.12
# 10s later:  api.oneuptime.com. 288 IN A 104.21.48.12`,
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
        title="TCP Reliability & TLS 1.3 Security"
        subtitle="How TCP turns lossy IP wires into ordered streams and TLS 1.3 encrypts them."
        difficulty="Intermediate"
        readTime="4 min read"
      >
        <KeyPoints
          title="Reliability & Encryption"
          points={[
            {
              lead: 'Best-effort IP.',
              text: 'Layer 3 routers freely drop, reorder, or duplicate packets whenever queues overflow.',
            },
            {
              lead: 'TCP guarantees order.',
              text: 'Sequence numbers, ACKs, and retransmissions turn chaotic packets into a clean byte stream.',
            },
            {
              lead: 'Dual rate throttles.',
              text: 'Flow control protects receiver memory while congestion control (cwnd) prevents router meltdowns.',
            },
            {
              lead: '1-RTT TLS 1.3.',
              text: 'Ephemeral X25519 key exchange and X.509 certificates encrypt traffic in one round-trip.',
            },
          ]}
        />

        <TcpTlsLab />

        <ConceptGrid
          cols={2}
          items={[
            {
              title: 'TCP',
              badge: 'Reliable · Ordered',
              description:
                'Handshakes, tracks every byte, retransmits drops, and throttles speed under network congestion.',
            },
            {
              title: 'UDP',
              badge: 'Minimal · 8B Header',
              description:
                'Connectionless datagrams with zero handshake—built for calls, games, DNS, and QUIC.',
            },
          ]}
        />

        <DeepDive title="TCP Slow Start, AIMD Sawtooth vs Google BBR">
          <ul className="list-disc pl-5 space-y-2">
            <li>
              <strong>Slow Start:</strong> New connections start around{' '}
              <code className="font-mono text-xs">cwnd = 10 MSS</code> (~14.6 KB) and double every
              clean RTT until hitting <code className="font-mono text-xs">ssthresh</code>.
            </li>
            <li>
              <strong>Loss-based AIMD (CUBIC):</strong> Treats packet drops as congestion, cutting{' '}
              <code className="font-mono text-xs">cwnd</code> sharply into a sawtooth pattern.
            </li>
            <li>
              <strong>Bufferbloat:</strong> Oversized router buffers can add 500ms+ latency before
              dropping a single packet.
            </li>
            <li>
              <strong>TCP BBR:</strong> Probes actual bottleneck bandwidth and minimum RTT instead
              of waiting for queues to overflow.
            </li>
          </ul>
        </DeepDive>

        <CodeBlock
          filename="tls-and-sockets.sh"
          language="bash"
          tabs={[
            {
              label: 'openssl s_client',
              code: `echo | openssl s_client -connect oneuptime.com:443 -servername oneuptime.com 2>/dev/null \\
  | openssl x509 -noout -subject -issuer -dates
# Protocol : TLSv1.3 | Cipher : TLS_AES_256_GCM_SHA384
# notBefore: Jan 12 2026 | notAfter: Apr 12 2026`,
            },
            {
              label: 'ss -tulnp',
              code: `# List listening TCP/UDP sockets and owning processes
ss -tulnp
# tcp LISTEN 0.0.0.0:443    nginx
# tcp LISTEN 127.0.0.1:5432 postgres
# udp UNCONN 0.0.0.0:443    nginx  # HTTP/3 QUIC`,
            },
          ]}
        />
      </ChapterSection>

      {/* =====================================================================
          CHAPTER 06 — ADVANCED: HTTP/3 (QUIC) & LOAD BALANCING
      ===================================================================== */}
      <ChapterSection
        id="ch-06-http3-load-balancing"
        number="06"
        title="HTTP/3 (QUIC) & Load Balancing"
        subtitle="Why HTTP/3 moved to QUIC over UDP and how load balancers scale traffic safely."
        difficulty="Advanced"
        readTime="4 min read"
      >
        <KeyPoints
          title="HTTP Evolution & Load Balancing"
          points={[
            {
              lead: 'HTTP/1.1 connection tax.',
              text: 'One request per socket forced browsers to open six parallel TCP connections per domain.',
            },
            {
              lead: 'HTTP/2 TCP blocking.',
              text: 'Multiplexing shares one TCP pipe, so one dropped packet stalls every sibling stream.',
            },
            {
              lead: 'HTTP/3 independent streams.',
              text: 'QUIC over UDP bakes in TLS 1.3, isolates drops, and survives Wi-Fi-to-5G roaming.',
            },
            {
              lead: 'L4 vs L7 balancers.',
              text: 'L4 forwards raw TCP/UDP at wire speed; L7 inspects URLs, headers, and cookies.',
            },
          ]}
        />

        <HttpLoadBalancerLab />

        <ConceptGrid
          cols={2}
          items={[
            {
              title: 'L4 Load Balancer',
              badge: 'TCP / UDP Pass-Through',
              description:
                'Routes purely by IP and port with ultra-low latency and untouched client TLS.',
            },
            {
              title: 'L7 Load Balancer',
              badge: 'HTTP / gRPC Aware',
              description:
                'Terminates TLS to route by URL path, split canaries, and enforce rate limits.',
            },
          ]}
        />

        <Callout type="takeaway" title="Picking a Load Balancing Algorithm">
          Use <strong>Round Robin</strong> for uniform requests and{' '}
          <strong>Least Connections</strong> when request costs vary wildly. Choose{' '}
          <strong>Consistent Hashing</strong> whenever backends hold warm caches or WebSocket state.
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
          explanation="HTTP/3 stays 100% reliable. QUIC implements per-stream loss recovery and TLS 1.3 over UDP so one dropped packet never freezes sibling streams."
        />
      </ChapterSection>

      {/* =====================================================================
          CHAPTER 07 — ADVANCED: BGP, ANYCAST & PRODUCTION DEBUGGING
      ===================================================================== */}
      <ChapterSection
        id="ch-07-bgp-debugging"
        number="07"
        title="BGP, Anycast & Production Debugging"
        subtitle="How BGP and Anycast route global traffic—plus a crisp CLI triage playbook for outages."
        difficulty="Advanced"
        readTime="4 min read"
      >
        <KeyPoints
          title="Global Routing & Triage"
          points={[
            {
              lead: 'BGP stitches 75K ASNs.',
              text: 'Independent networks announce owned IP prefixes via BGP so routers compute shortest global paths.',
            },
            {
              lead: 'Anycast routes locally.',
              text: 'Advertising one IP from 300+ cities steers users to their nearest edge automatically.',
            },
            {
              lead: 'Debug bottom to top.',
              text: 'Isolate DNS, TCP sockets, TLS chains, and HTTP responses systematically instead of guessing.',
            },
          ]}
        />

        <ConceptGrid
          cols={3}
          items={[
            {
              title: 'NXDOMAIN / Wrong IP',
              badge: 'DNS · L7',
              description:
                'Run dig +trace to spot stale TTLs, wrong records, or broken NS delegation.',
            },
            {
              title: 'Refused / Timeout',
              badge: 'TCP · L3–L4',
              description:
                'RST means nothing listens (ss -tulnp); timeout means a firewall silently dropped SYN.',
            },
            {
              title: 'SSL / Cert Error',
              badge: 'TLS 1.3',
              description:
                'Run openssl s_client -servername to catch expired certs, missing intermediates, or SNI mismatches.',
            },
          ]}
        />

        <CodeBlock
          filename="production-triage-cheatsheet.sh"
          language="bash"
          tabs={[
            {
              label: '1. curl -v',
              code: `# Verify chosen IP, ALPN (h2/h3), TLS 1.3 cipher, and status
curl -v --http2 https://api.oneuptime.com/v1/health
# * Connected to 104.21.48.12:443 | ALPN: h2
# * TLSv1.3 / TLS_AES_256_GCM_SHA384 | < HTTP/2 200`,
            },
            {
              label: '2. dig',
              code: `# Bypass caches and compare public resolvers
dig +trace +nodnssec api.oneuptime.com A
dig @8.8.8.8 api.oneuptime.com A +short
dig @1.1.1.1 api.oneuptime.com A +short`,
            },
            {
              label: '3. ss & mtr',
              code: `# Check local listening sockets (0.0.0.0 vs 127.0.0.1)
ss -tulnp | grep 443
# Trace live per-hop packet loss and latency
mtr --report --report-cycles 10 api.oneuptime.com`,
            },
            {
              label: '4. openssl',
              code: `# Verify TLS certificate expiry and trust chain (0 = ok)
echo | openssl s_client -connect api.oneuptime.com:443 -servername api.oneuptime.com 2>/dev/null \\
  | grep -E "Verify return code|Protocol|Cipher"
# Verify return code: 0 (ok)`,
            },
          ]}
        />

        <DeepDive title="BGP Route Hijacks, Route Leaks & RPKI Protection">
          <ul className="list-disc pl-5 space-y-2">
            <li>
              <strong>BGP hijacks &amp; leaks:</strong> BGP historically ran on trust, letting one
              misconfigured ISP announce someone else’s prefix and blackhole global traffic.
            </li>
            <li>
              <strong>RPKI &amp; ROAs:</strong> Prefix owners cryptographically sign Route Origin
              Authorizations naming which AS may advertise their CIDR block.
            </li>
            <li>
              <strong>Route Origin Validation (ROV):</strong> Tier-1 carriers drop invalid BGP
              announcements automatically before bad routes spread.
            </li>
          </ul>
        </DeepDive>

        <Callout type="takeaway" title="You Own the Full Network Stack">
          Every production outage now maps to a concrete layer—from CIDR bits and DNS TTLs to TCP
          congestion, TLS 1.3, QUIC, and BGP Anycast. Inspect each hop systematically and fix issues
          with confidence.
        </Callout>
      </ChapterSection>
    </SiteLayout>
  );
}
