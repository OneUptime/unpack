export type SiteSlug =
  | 'hub'
  | 'linux'
  | 'networking'
  | 'docker'
  | 'kubernetes'
  | 'terraform'
  | 'postgres'
  | 'opentelemetry'
  | 'prometheus'
  | 'observability'
  | 'sre'
  | 'mcp';

export type TopicSlug = Exclude<SiteSlug, 'hub'>;

export type SiteIconName =
  | 'PackageOpen'
  | 'Terminal'
  | 'Network'
  | 'Container'
  | 'ShipWheel'
  | 'Layers'
  | 'Database'
  | 'Waypoints'
  | 'Flame'
  | 'Telescope'
  | 'LifeBuoy'
  | 'Plug';

export type Shelf = 'Foundations' | 'Build & run' | 'Data' | 'See inside' | 'Keep it running' | 'AI';

export interface SiteConfig {
  slug: SiteSlug;
  /** Position in the Unpack series (1-11). The hub is 0. */
  volume: number;
  domain: string;
  aliases?: string[];
  /** Brand name, e.g. "UnpackDocker". */
  name: string;
  /** Plain topic name, e.g. "Docker". */
  topic: string;
  /** Short hero promise. */
  tagline: string;
  /** Two-sentence description used on cards and the topic home. */
  description: string;
  shelf: Shelf | 'Hub';
  /** Accent for light mode. */
  accent: string;
  /** Accent for dark mode (lighter). */
  accentDark: string;
  icon: SiteIconName;
  oneUptimeCta: {
    headline: string;
    body: string;
    primaryLabel: string;
    primaryHref: string;
    secondaryLabel: string;
    secondaryHref: string;
  };
  seoTitle: string;
  seoDescription: string;
}

export const SITES: Record<SiteSlug, SiteConfig> = {
  hub: {
    slug: 'hub',
    volume: 0,
    domain: 'unpackdev.com',
    name: 'Unpack',
    topic: 'Modern Software',
    tagline: 'See how modern software actually works.',
    description:
      'Free, visual, interactive guides to the systems that run the internet — from the Linux kernel to AI agents. Watch it move, poke at it, and understand it for good.',
    shelf: 'Hub',
    accent: '#0b0b0f',
    accentDark: '#f4f4f5',
    icon: 'PackageOpen',
    oneUptimeCta: {
      headline: 'Everything you learn here, monitored in one open-source platform.',
      body: 'OneUptime brings uptime monitoring, OpenTelemetry logs, metrics and traces, incidents, on-call, status pages and an AI SRE together — free to start and fully open source.',
      primaryLabel: 'Try OneUptime free',
      primaryHref: 'https://oneuptime.com/accounts/register?ref=unpackdev',
      secondaryLabel: 'Star on GitHub',
      secondaryHref: 'https://github.com/OneUptime/oneuptime',
    },
    seoTitle: 'Unpack — See how modern software actually works | by OneUptime',
    seoDescription:
      'Free, visual, interactive guides to Linux, Networking, Docker, Kubernetes, Terraform, PostgreSQL, OpenTelemetry, Prometheus, Observability, SRE and MCP.',
  },
  linux: {
    slug: 'linux',
    volume: 1,
    domain: 'unpacklinux.com',
    name: 'UnpackLinux',
    topic: 'Linux',
    tagline: 'The operating system under everything, made visible.',
    description:
      'Processes, memory, files and the kernel — the ideas every other tool is built on. See what really happens when you run a command.',
    shelf: 'Foundations',
    accent: '#ca8a04',
    accentDark: '#facc15',
    icon: 'Terminal',
    oneUptimeCta: {
      headline: 'Watch every Linux server with one lightweight agent.',
      body: 'OneUptime tracks CPU, memory pressure, disk, processes and logs across your whole fleet — and alerts the right person before a box tips over.',
      primaryLabel: 'Monitor Linux servers free',
      primaryHref: 'https://oneuptime.com/accounts/register?ref=unpacklinux',
      secondaryLabel: 'View on GitHub',
      secondaryHref: 'https://github.com/OneUptime/oneuptime',
    },
    seoTitle: 'UnpackLinux — Linux internals, explained visually | by OneUptime',
    seoDescription:
      'Learn Linux visually: the kernel and system calls, processes and signals, files and permissions, memory and the OOM killer, CPU load, systemd, namespaces and cgroups.',
  },
  networking: {
    slug: 'networking',
    volume: 2,
    domain: 'unpacknetworking.com',
    name: 'UnpackNetworking',
    topic: 'Networking',
    tagline: 'How a click crosses the planet, one packet at a time.',
    description:
      'DNS, IP, TCP, TLS and HTTP — the relay race behind every web request. Follow a single click from your browser to a server and back.',
    shelf: 'Foundations',
    accent: '#059669',
    accentDark: '#34d399',
    icon: 'Network',
    oneUptimeCta: {
      headline: 'Know the moment DNS, TLS or latency breaks — anywhere.',
      body: 'OneUptime probes your endpoints from around the world, watches certificates and DNS, and pages you before customers notice.',
      primaryLabel: 'Start monitoring free',
      primaryHref: 'https://oneuptime.com/accounts/register?ref=unpacknetworking',
      secondaryLabel: 'Synthetic monitoring docs',
      secondaryHref: 'https://oneuptime.com/docs/monitor/create-monitor',
    },
    seoTitle: 'UnpackNetworking — How the internet works, explained visually | by OneUptime',
    seoDescription:
      'Learn networking visually: what happens when you open a URL, packets and layers, IP addresses and subnets, DNS, TCP, ports and firewalls, TLS and HTTP/3.',
  },
  docker: {
    slug: 'docker',
    volume: 3,
    domain: 'unpackdocker.com',
    name: 'UnpackDocker',
    topic: 'Docker',
    tagline: 'Containers, finally explained.',
    description:
      'Images, registries, volumes, networks and Compose — shown, not told. Learn what a container really is, how to debug one, and how to ship it to production with confidence.',
    shelf: 'Build & run',
    accent: '#0284c7',
    accentDark: '#38bdf8',
    icon: 'Container',
    oneUptimeCta: {
      headline: 'Know when a container is sick before your users do.',
      body: 'OneUptime watches containers, hosts, logs and uptime in one place — and you can self-host it with a single Docker Compose command.',
      primaryLabel: 'Monitor Docker free',
      primaryHref: 'https://oneuptime.com/accounts/register?ref=unpackdocker',
      secondaryLabel: 'Self-host with Compose',
      secondaryHref: 'https://oneuptime.com/docs/installation/docker-compose',
    },
    seoTitle: 'UnpackDocker — Docker and containers, explained visually | by OneUptime',
    seoDescription:
      'Learn Docker visually: containers, images and layers, registries, volumes, networking, Docker Compose, debugging, namespaces and cgroups, and production-ready images.',
  },
  kubernetes: {
    slug: 'kubernetes',
    volume: 4,
    domain: 'unpackkubernetes.com',
    aliases: ['unpackk8s.com'],
    name: 'UnpackKubernetes',
    topic: 'Kubernetes',
    tagline: 'How Kubernetes keeps your apps alive.',
    description:
      'Desired state, scheduling, services and self-healing — animated. Watch the control plane notice a failure and fix it before you can.',
    shelf: 'Build & run',
    accent: '#4f46e5',
    accentDark: '#818cf8',
    icon: 'ShipWheel',
    oneUptimeCta: {
      headline: 'See every node, pod and restart in one place.',
      body: 'OneUptime collects Kubernetes metrics, events, logs and traces with one Helm install, then turns them into alerts, incidents and status pages.',
      primaryLabel: 'Monitor Kubernetes free',
      primaryHref: 'https://oneuptime.com/accounts/register?ref=unpackkubernetes',
      secondaryLabel: 'Helm install docs',
      secondaryHref: 'https://oneuptime.com/docs/installation/kubernetes',
    },
    seoTitle: 'UnpackKubernetes — Kubernetes, explained visually | by OneUptime',
    seoDescription:
      'Learn Kubernetes visually: the control loop and control plane, pods and deployments, ConfigMaps and Secrets, services, scheduling, autoscaling and debugging.',
  },
  terraform: {
    slug: 'terraform',
    volume: 5,
    domain: 'unpackterraform.com',
    name: 'UnpackTerraform',
    topic: 'Terraform',
    tagline: 'Infrastructure you can read, review and replay.',
    description:
      'Plans, state and the dependency graph — the ideas behind infrastructure as code. See exactly what Terraform does before it touches your cloud.',
    shelf: 'Build & run',
    accent: '#7c3aed',
    accentDark: '#a78bfa',
    icon: 'Layers',
    oneUptimeCta: {
      headline: 'Manage monitors, on-call and status pages as code.',
      body: 'The OneUptime Terraform provider lets you version your monitoring and incident setup right next to the infrastructure it watches.',
      primaryLabel: 'Try OneUptime + Terraform',
      primaryHref: 'https://oneuptime.com/accounts/register?ref=unpackterraform',
      secondaryLabel: 'API & Terraform docs',
      secondaryHref: 'https://oneuptime.com/docs/api-reference/api-reference',
    },
    seoTitle: 'UnpackTerraform — Terraform and IaC, explained visually | by OneUptime',
    seoDescription:
      'Learn Terraform visually: infrastructure as code, plan and apply, the dependency graph, state, drift and locking, providers and init, lifecycle rules and modules.',
  },
  postgres: {
    slug: 'postgres',
    volume: 6,
    domain: 'unpackpostgres.com',
    name: 'UnpackPostgres',
    topic: 'PostgreSQL',
    tagline: 'What really happens inside your database.',
    description:
      'Query plans, indexes, MVCC and the write-ahead log — the machinery behind every SELECT. Learn why queries are fast, slow, or stuck.',
    shelf: 'Data',
    accent: '#2563eb',
    accentDark: '#60a5fa',
    icon: 'Database',
    oneUptimeCta: {
      headline: 'Catch slow queries and connection storms early.',
      body: 'OneUptime traces queries with OpenTelemetry, watches Postgres health and alerts on latency and saturation before they become outages.',
      primaryLabel: 'Monitor Postgres free',
      primaryHref: 'https://oneuptime.com/accounts/register?ref=unpackpostgres',
      secondaryLabel: 'Explore OneUptime',
      secondaryHref: 'https://oneuptime.com',
    },
    seoTitle: 'UnpackPostgres — PostgreSQL internals, explained visually | by OneUptime',
    seoDescription:
      'Learn PostgreSQL visually: how a query runs, B-tree indexes, MVCC and VACUUM, transactions, the WAL and crash recovery, replication and backups, and EXPLAIN.',
  },
  opentelemetry: {
    slug: 'opentelemetry',
    volume: 7,
    domain: 'unpackopentelemetry.com',
    aliases: ['unpackotel.com'],
    name: 'UnpackOpenTelemetry',
    topic: 'OpenTelemetry',
    tagline: 'Follow one request through every service.',
    description:
      'Traces, spans, context and the Collector — one open standard for telemetry. See how a request leaves a trail you can actually follow.',
    shelf: 'See inside',
    accent: '#c026d3',
    accentDark: '#e879f9',
    icon: 'Waypoints',
    oneUptimeCta: {
      headline: 'Point your OTLP exporter at OneUptime. That is the whole setup.',
      body: 'OneUptime is built natively on OpenTelemetry — traces, logs, metrics and exceptions with no proprietary agents and no lock-in.',
      primaryLabel: 'Send OTel to OneUptime',
      primaryHref: 'https://oneuptime.com/accounts/register?ref=unpackopentelemetry',
      secondaryLabel: 'OpenTelemetry docs',
      secondaryHref: 'https://oneuptime.com/docs/telemetry/open-telemetry',
    },
    seoTitle: 'UnpackOpenTelemetry — OpenTelemetry, explained visually | by OneUptime',
    seoDescription:
      'Learn OpenTelemetry visually: traces and spans, context propagation, instrumentation, metrics and logs, the Collector pipeline, and head vs tail sampling.',
  },
  prometheus: {
    slug: 'prometheus',
    volume: 8,
    domain: 'unpackprometheus.com',
    name: 'UnpackPrometheus',
    topic: 'Prometheus',
    tagline: 'Numbers over time that tell you the truth.',
    description:
      'Scraping, labels, PromQL and alerts — how Prometheus turns thousands of numbers into answers. Write queries and watch the graphs respond.',
    shelf: 'See inside',
    accent: '#ea580c',
    accentDark: '#fb923c',
    icon: 'Flame',
    oneUptimeCta: {
      headline: 'Long-term metrics, dashboards and alerting without the TSDB pager.',
      body: 'Send Prometheus and OpenTelemetry metrics to OneUptime for durable storage, shared dashboards and on-call alerting in one place.',
      primaryLabel: 'Try OneUptime metrics',
      primaryHref: 'https://oneuptime.com/accounts/register?ref=unpackprometheus',
      secondaryLabel: 'Telemetry docs',
      secondaryHref: 'https://oneuptime.com/docs/telemetry/open-telemetry',
    },
    seoTitle: 'UnpackPrometheus — Prometheus and PromQL, explained visually | by OneUptime',
    seoDescription:
      'Learn Prometheus visually: the pull model, metric types, labels and time series, instrumenting your code, PromQL, rate() and histograms, alerting and the TSDB.',
  },
  observability: {
    slug: 'observability',
    volume: 9,
    domain: 'unpackobservability.com',
    name: 'UnpackObservability',
    topic: 'Observability',
    tagline: 'Ask any question about production.',
    description:
      'Signals, percentiles, cardinality and calm alerts — how teams understand systems they cannot see. Learn to debug what you never predicted.',
    shelf: 'See inside',
    accent: '#db2777',
    accentDark: '#f472b6',
    icon: 'Telescope',
    oneUptimeCta: {
      headline: 'Logs, metrics, traces and incidents — finally in one place.',
      body: 'OneUptime replaces a drawer of disconnected tools with one open-source platform for telemetry, alerting, on-call and status pages.',
      primaryLabel: 'Try OneUptime free',
      primaryHref: 'https://oneuptime.com/accounts/register?ref=unpackobservability',
      secondaryLabel: 'Explore on GitHub',
      secondaryHref: 'https://github.com/OneUptime/oneuptime',
    },
    seoTitle: 'UnpackObservability — Observability, explained visually | by OneUptime',
    seoDescription:
      'Learn observability visually: monitoring vs observability, logs, metrics and traces, percentiles, golden signals, cardinality, alerting and debugging the unknown.',
  },
  sre: {
    slug: 'sre',
    volume: 10,
    domain: 'unpacksre.com',
    name: 'UnpackSRE',
    topic: 'SRE',
    tagline: 'Reliability as a number you can manage.',
    description:
      'SLOs, error budgets, incidents and postmortems — how the best teams balance shipping fast with staying up. Do the math, then run the incident.',
    shelf: 'Keep it running',
    accent: '#e11d48',
    accentDark: '#fb7185',
    icon: 'LifeBuoy',
    oneUptimeCta: {
      headline: 'Page the right person, run the incident, update the status page.',
      body: 'OneUptime ties SLOs, alerts, on-call schedules, incident timelines and status pages together — with an AI SRE to help find the cause.',
      primaryLabel: 'Start with OneUptime',
      primaryHref: 'https://oneuptime.com/accounts/register?ref=unpacksre',
      secondaryLabel: 'Incidents & on-call docs',
      secondaryHref: 'https://oneuptime.com/docs/incidents/index',
    },
    seoTitle: 'UnpackSRE — Site Reliability Engineering, explained visually | by OneUptime',
    seoDescription:
      'Learn SRE visually: SLIs, SLOs and SLAs, error budgets, burn-rate alerts, humane on-call rotations, incident response, safe releases and blameless postmortems.',
  },
  mcp: {
    slug: 'mcp',
    volume: 11,
    domain: 'unpackmcp.com',
    name: 'UnpackMCP',
    topic: 'MCP',
    tagline: 'How AI agents safely use real tools.',
    description:
      'Hosts, clients, servers, tools and transports — the Model Context Protocol, piece by piece. See every message an agent sends when it takes an action.',
    shelf: 'AI',
    accent: '#65a30d',
    accentDark: '#a3e635',
    icon: 'Plug',
    oneUptimeCta: {
      headline: 'Give your AI assistant eyes on production.',
      body: 'Point Claude, Cursor or any MCP client at the OneUptime MCP server to query logs and traces, investigate incidents and manage monitors in plain language.',
      primaryLabel: 'Try the OneUptime MCP server',
      primaryHref: 'https://oneuptime.com/docs/ai/mcp-server',
      secondaryLabel: 'Create a free account',
      secondaryHref: 'https://oneuptime.com/accounts/register?ref=unpackmcp',
    },
    seoTitle: 'UnpackMCP — The Model Context Protocol, explained visually | by OneUptime',
    seoDescription:
      'Learn MCP visually: why it exists, hosts, clients and servers, JSON-RPC messages, tools, resources and prompts, transports, security, tool design and building a server.',
  },
};

/** All sites, hub first, then topics in series order. */
export const SITE_LIST: SiteConfig[] = Object.values(SITES).sort((a, b) => a.volume - b.volume);

export const TOPIC_SITES: SiteConfig[] = SITE_LIST.filter((s) => s.slug !== 'hub');

export const DOMAIN_TO_SLUG: Record<string, SiteSlug> = Object.values(SITES).reduce(
  (acc, site) => {
    acc[site.domain] = site.slug;
    acc[`www.${site.domain}`] = site.slug;
    for (const alias of site.aliases ?? []) {
      acc[alias] = site.slug;
      acc[`www.${alias}`] = site.slug;
    }
    return acc;
  },
  {} as Record<string, SiteSlug>,
);

export const REDIRECT_DOMAINS: Record<string, string> = {
  'unpackk8s.com': 'https://unpackkubernetes.com',
  'www.unpackk8s.com': 'https://unpackkubernetes.com',
  'unpackotel.com': 'https://unpackopentelemetry.com',
  'www.unpackotel.com': 'https://unpackopentelemetry.com',
};

export function isTopicSlug(value: string | undefined | null): value is TopicSlug {
  return !!value && value !== 'hub' && value in SITES;
}
