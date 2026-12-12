import type { TopicMeta } from '../../content/types.ts';

export const networking: TopicMeta = {
  slug: 'networking',
  headline: 'Networking, unpacked.',
  next: ['docker', 'kubernetes'],
  lessons: [
    {
      id: 'what-happens-when-you-click',
      title: 'What happens when you open a website?',
      short: 'The big picture',
      summary:
        'Your browser finds the server with DNS, opens a TCP connection, secures it with TLS, then asks for the page over HTTP — usually in under a quarter of a second.',
      level: 'Beginner',
      minutes: 7,
      keywords: ['url', 'browser', 'request', 'round trip', 'latency'],
    },
    {
      id: 'packets-and-layers',
      title: 'How does data actually travel?',
      short: 'Packets & layers',
      summary:
        'Data is cut into packets, and each layer of the network wraps them in its own envelope — like a letter inside an envelope inside a shipping box.',
      level: 'Beginner',
      minutes: 7,
      keywords: ['osi model', 'encapsulation', 'ethernet frame', 'ip packet', 'mtu'],
    },
    {
      id: 'ip-addresses-and-subnets',
      title: 'What is an IP address, and what does /24 mean?',
      short: 'IP & subnets',
      summary:
        'An IPv4 address is 32 bits; the number after the slash says how many of those bits name the network and how many name the device.',
      level: 'Beginner',
      minutes: 8,
      keywords: ['cidr', 'subnet mask', 'private ip', 'nat', 'ipv6', 'routing'],
    },
    {
      id: 'dns',
      title: 'How does DNS find a server?',
      short: 'DNS',
      summary:
        'DNS turns names into addresses by asking a chain of servers — root, top-level domain, then the domain’s own — and caching every answer.',
      level: 'Intermediate',
      minutes: 7,
      keywords: ['resolver', 'root server', 'a record', 'cname', 'ttl', 'nameserver'],
    },
    {
      id: 'tcp',
      title: 'How does TCP make an unreliable network reliable?',
      short: 'TCP',
      summary:
        'TCP numbers every byte, waits for acknowledgements, resends what goes missing and slows down when the network gets congested.',
      level: 'Intermediate',
      minutes: 8,
      keywords: ['three-way handshake', 'syn ack', 'retransmission', 'congestion window', 'udp'],
    },
    {
      id: 'tls',
      title: 'How does HTTPS keep secrets on a public network?',
      short: 'TLS',
      summary:
        'TLS uses a certificate to prove who the server is and a key exchange to agree on a secret that nobody watching the wire can work out.',
      level: 'Intermediate',
      minutes: 8,
      keywords: ['https', 'certificate', 'certificate authority', 'handshake', 'diffie-hellman', 'tls 1.3'],
    },
    {
      id: 'http-and-load-balancing',
      title: 'How do HTTP/2, HTTP/3 and load balancers make the web fast?',
      short: 'HTTP & load balancers',
      summary:
        'Newer HTTP versions carry many requests over one connection without blocking each other, and load balancers spread traffic across many servers.',
      level: 'Advanced',
      minutes: 8,
      keywords: ['http/2', 'http/3', 'quic', 'head-of-line blocking', 'l4', 'l7', 'load balancer'],
    },
  ],
  cheatsheet: {
    title: 'Tools for seeing the network',
    items: [
      { cmd: 'curl -v https://example.com', does: 'Watch DNS, TCP, TLS and HTTP happen in order' },
      { cmd: 'dig example.com +trace', does: 'Follow DNS from the root servers down' },
      { cmd: 'ping 1.1.1.1', does: 'Is a host reachable, and how long is the round trip?' },
      { cmd: 'traceroute example.com', does: 'List every router between you and a host' },
      { cmd: 'ip addr', does: 'Your machine’s IP addresses' },
      { cmd: 'ip route', does: 'Where your machine sends packets for each network' },
      { cmd: 'ss -tlnp', does: 'Which TCP ports are listening, and which process owns them' },
      { cmd: 'nc -zv db.internal 5432', does: 'Check whether a TCP port is open' },
      { cmd: 'openssl s_client -connect example.com:443', does: 'Inspect a TLS handshake and certificate chain' },
      { cmd: 'sudo tcpdump -i any port 53', does: 'Watch DNS packets on the wire' },
      { cmd: 'curl -w "%{time_connect} %{time_appconnect}\\n" -o /dev/null -s https://example.com', does: 'Time the TCP and TLS steps separately' },
    ],
  },
};
