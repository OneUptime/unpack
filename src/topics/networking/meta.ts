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
      id: 'ports-sockets-and-firewalls',
      title: 'How does a connection reach the right program?',
      short: 'Ports & firewalls',
      summary:
        'A program listens on a port, the kernel matches each connection to it by address and port, and on the way NAT and firewalls decide which connections get through.',
      level: 'Intermediate',
      minutes: 9,
      keywords: ['port', 'socket', 'bind', 'listen', '0.0.0.0', '127.0.0.1', 'ephemeral port', 'nat', 'port forwarding', 'firewall', 'ufw', 'ss'],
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
  outcomes: [
    'Explain the four steps behind opening a website — DNS, TCP, TLS and HTTP — and why round trips matter more than bandwidth.',
    'Unwrap a packet layer by layer, and explain why its destination IP address stays the same while the MAC addresses change at every hop.',
    'Decode CIDR ranges such as 10.0.0.0/16, tell private addresses from public ones, and predict when a packet goes via the default gateway.',
    'Trace a DNS lookup with `dig +trace`, and lower TTLs before a migration so resolvers stop handing out the old address within minutes.',
    'Test a port with `nc` and a certificate with `openssl s_client`, and explain how TCP and TLS make a connection reliable and private.',
    'Read HTTP status codes such as 502 and 504, and explain how HTTP/2, HTTP/3 and load balancers keep busy sites fast and available.',
  ],
  glossary: [
    {
      term: 'Round trip',
      def: 'The time for a message to reach the other side plus the time for the reply to come back, often written RTT. Distance sets a floor on it: light in fibre covers about 200 km per millisecond.',
      lesson: 'what-happens-when-you-click',
    },
    {
      term: 'Packet',
      def: 'A small piece of data, usually 1,500 bytes at most, that crosses the network on its own. Each layer wraps it in a header holding the addresses and numbers that layer needs.',
      lesson: 'packets-and-layers',
    },
    {
      term: 'Port',
      def: 'A number from 0 to 65535 that picks one program on a computer. HTTPS servers listen on 443, plain HTTP on 80, SSH on 22 and PostgreSQL on 5432.',
      lesson: 'packets-and-layers',
    },
    {
      term: 'MAC address',
      def: 'The hardware address of a network card, written like 3c:22:fb:9a:41:07. It only carries a frame to the next device on the same network; each router builds a new frame with new MAC addresses.',
      lesson: 'packets-and-layers',
    },
    {
      term: 'IP address',
      def: 'A device’s address on a network. An IPv4 address is a 32-bit number written as four parts, like 192.168.1.23; an IPv6 address is 128 bits, like 2001:db8::10.',
      lesson: 'ip-addresses-and-subnets',
    },
    {
      term: 'CIDR',
      def: 'A way to write a network as an address plus /n, where n is how many leading bits name the network. A /24 holds 256 addresses; a /16 holds 65,536.',
      lesson: 'ip-addresses-and-subnets',
    },
    {
      term: 'NAT',
      def: 'Network address translation: a router swaps a device’s private address for its own public one on the way out, and swaps it back on the replies. It lets a whole home or office share one public address.',
      lesson: 'ip-addresses-and-subnets',
    },
    {
      term: 'Default gateway',
      def: 'The router a device sends packets to when the destination isn’t on its own network, usually at an address such as 192.168.1.1.',
      lesson: 'ip-addresses-and-subnets',
    },
    {
      term: 'Recursive resolver',
      def: 'The DNS server your device asks, run by your provider, your company or a service such as 1.1.1.1. It walks from the root servers down to the domain’s own nameservers for you, and caches every answer.',
      lesson: 'dns',
    },
    {
      term: 'TTL',
      def: 'Time to live. On a DNS answer, the number of seconds a resolver may cache it before asking again; on an IP packet, a hop count each router lowers by one so loops can’t last forever.',
      lesson: 'dns',
    },
    {
      term: 'Three-way handshake',
      def: 'The three messages — SYN, SYN-ACK, ACK — that open a TCP connection. They take one round trip and agree the starting numbers both sides use to count every byte.',
      lesson: 'tcp',
    },
    {
      term: 'Head-of-line blocking',
      def: 'When one lost packet holds up everything queued behind it, even data that has already arrived. TCP has it because it delivers bytes strictly in order; QUIC, under HTTP/3, delivers each stream separately.',
      lesson: 'tcp',
    },
    {
      term: 'UDP',
      def: 'User Datagram Protocol: ports and a checksum on top of IP, with no connection, no acknowledgements and no ordering. DNS, video calls, games and QUIC use it.',
      lesson: 'tcp',
    },
    {
      term: 'Socket',
      def: 'The kernel’s handle for one end of a connection. A server’s listening socket waits on a port; each connection it accepts gets its own socket, told apart by both addresses and both ports.',
      lesson: 'ports-sockets-and-firewalls',
    },
    {
      term: 'Certificate',
      def: 'A signed document that ties a public key to a domain name for a limited time. A certificate authority such as Let’s Encrypt signs it after checking that the requester controls the domain.',
      lesson: 'tls',
    },
    {
      term: 'Load balancer',
      def: 'A server that takes incoming requests and passes each to one of several backend servers, using health checks to skip any that have failed. Layer 4 ones forward connections; layer 7 ones read each HTTP request.',
      lesson: 'http-and-load-balancing',
    },
  ],
  faq: [
    {
      q: 'Does faster internet make websites load faster?',
      a: 'For most pages, not by much. Loading one takes several round trips — DNS, TCP, TLS, then HTTP — and each waits for a reply that can travel no faster than light in fibre, about 200 km per millisecond. A London–New York round trip never drops below about 55 ms, whatever your plan. Fewer round trips, or a server closer to you such as a CDN, help far more.',
    },
    {
      q: 'What does /24 mean in an IP address?',
      a: 'It says how many of the address’s 32 bits name the network; the rest pick out a device on it. So 192.168.1.0/24 fixes the first 24 bits (192.168.1) and leaves 8 for devices: 256 addresses, of which 254 are usable, because the first names the network and the last is for broadcast. Each bit fewer doubles the size: a /23 holds 512 addresses, a /16 holds 65,536.',
    },
    {
      q: 'Why is my DNS change taking so long to propagate?',
      a: 'Because resolvers keep serving the old answer until its TTL runs out: “propagation” is just caches expiring. With a TTL of one day, some visitors may reach the old address for up to a day. Next time, lower the TTL to a few minutes, wait at least one old TTL, then make the change, and raise the TTL again once the move is done.',
    },
    {
      q: 'What is the difference between TCP and UDP?',
      a: 'TCP opens a connection first, then numbers every byte, resends what is lost and delivers everything in order. UDP just sends packets: no handshake, no acknowledgements, no ordering. Web pages, APIs, SSH and databases need every byte, so they use TCP; video calls and games would rather skip a late packet than wait for it, so they use UDP. The exception is HTTP/3, which runs over UDP and gets its reliability from QUIC.',
    },
    {
      q: 'Can people on the same Wi-Fi see what I do on HTTPS sites?',
      a: 'They can usually see which sites you visit, but not what you do there. HTTPS encrypts the pages you open, your cookies, form data and passwords. The server’s IP address must stay visible for routing, the site’s name usually travels unencrypted at the start of the TLS handshake, and the size and timing of your traffic show too. On a plain HTTP site, they could read everything.',
    },
    {
      q: 'How do I fix a 502 Bad Gateway error?',
      a: 'Look behind the proxy: a 502 usually comes from a proxy or load balancer, and means the server behind it sent a broken answer or none at all. Most often the app has crashed, is listening on a different port from the one the proxy expects, or closed the connection early. Check the app’s logs and confirm it is listening with `ss -tlnp`. A 504 is different: the proxy gave up waiting for a slow answer.',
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
      { cmd: "ss -tn state established '( sport = :443 )'", does: 'Every open connection to local port 443, one per line' },
      { cmd: 'sudo ufw status verbose', does: 'Firewall rules and default policies on Ubuntu' },
      { cmd: 'openssl s_client -connect example.com:443', does: 'Inspect a TLS handshake and certificate chain' },
      { cmd: 'sudo tcpdump -i any port 53', does: 'Watch DNS packets on the wire' },
      { cmd: 'curl -w "%{time_connect} %{time_appconnect}\\n" -o /dev/null -s https://example.com', does: 'Time the TCP and TLS steps separately' },
    ],
  },
};
