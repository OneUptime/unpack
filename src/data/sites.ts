export type SiteSlug =
  | 'hub'
  | 'docker'
  | 'kubernetes'
  | 'networking'
  | 'opentelemetry'
  | 'observability'
  | 'sre'
  | 'prometheus'
  | 'linux'
  | 'terraform'
  | 'postgres'
  | 'mcp';

export type Difficulty = 'Beginner' | 'Intermediate' | 'Advanced';

export interface ChapterMeta {
  id: string;
  number: string;
  title: string;
  difficulty: Difficulty;
  readTime: string;
}

export interface SiteConfig {
  slug: SiteSlug;
  domain: string;
  aliases?: string[];
  name: string;
  topic: string;
  shortTitle: string;
  tagline: string;
  description: string;
  category: 'Hub' | 'Core Infra' | 'Observability' | 'Operations & Data' | 'AI & Protocols';
  accent: string;
  accentLight: string;
  accentSoft: string;
  accentBorder: string;
  gradientFrom: string;
  gradientTo: string;
  labCount: number;
  estimatedMinutes: number;
  iconName:
    | 'Boxes'
    | 'Container'
    | 'Network'
    | 'Activity'
    | 'Eye'
    | 'ShieldAlert'
    | 'Flame'
    | 'Terminal'
    | 'Layers'
    | 'Database'
    | 'Plug'
    | 'Compass';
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
    domain: 'unpackdev.com',
    name: 'UnpackDev',
    topic: 'Modern Engineering',
    shortTitle: 'UnpackDev Hub',
    tagline: 'Interactive visual guides to the systems that run the internet.',
    description:
      'Open-source, hands-on visual learning guides covering Docker, Kubernetes, Networking, OpenTelemetry, Observability, SRE, Prometheus, Linux, Terraform, PostgreSQL, and MCP — from first principles to production.',
    category: 'Hub',
    accent: '#16a34a',
    accentLight: '#7ed957',
    accentSoft: 'rgba(126, 217, 87, 0.14)',
    accentBorder: 'rgba(22, 163, 74, 0.3)',
    gradientFrom: '#059669',
    gradientTo: '#7ed957',
    labCount: 60,
    estimatedMinutes: 360,
    iconName: 'Compass',
    oneUptimeCta: {
      headline: 'Monitor, observe, and respond in one open-source platform.',
      body: 'Every system you unpack here eventually runs in production. OneUptime unifies uptime monitoring, OpenTelemetry logs/metrics/traces, incidents, on-call, status pages, and AI SRE.',
      primaryLabel: 'Try OneUptime Free',
      primaryHref: 'https://oneuptime.com/accounts/register?ref=unpackdev',
      secondaryLabel: 'Star on GitHub',
      secondaryHref: 'https://github.com/OneUptime/oneuptime',
    },
    seoTitle: 'UnpackDev — Interactive Visual Guides to Modern Engineering | by OneUptime',
    seoDescription:
      'Master Docker, Kubernetes, Networking, OpenTelemetry, Observability, SRE, Prometheus, Linux, Terraform, Postgres, and MCP with interactive visual simulations.',
  },
  docker: {
    slug: 'docker',
    domain: 'unpackdocker.com',
    name: 'UnpackDocker',
    topic: 'Docker',
    shortTitle: 'Docker',
    tagline: 'Containers, image layers, networking, volumes & kernel internals — unpacked visually.',
    description:
      'Go from zero to production-ready containers: explore how images stack with UnionFS, watch layer caching in real time, trace virtual bridge networks, shrink builds with multi-stage Dockerfiles, and inspect Linux namespaces & cgroups.',
    category: 'Core Infra',
    accent: '#0284c7',
    accentLight: '#38bdf8',
    accentSoft: 'rgba(2, 132, 199, 0.12)',
    accentBorder: 'rgba(2, 132, 199, 0.28)',
    gradientFrom: '#0284c7',
    gradientTo: '#06b6d4',
    labCount: 6,
    estimatedMinutes: 35,
    iconName: 'Container',
    oneUptimeCta: {
      headline: 'Monitor your Docker hosts & containers effortlessly.',
      body: 'OneUptime monitors Docker containers, CPU/RAM pressure, logs, and uptime — and you can even self-host OneUptime itself with a single Docker Compose command.',
      primaryLabel: 'Monitor Docker with OneUptime',
      primaryHref: 'https://oneuptime.com/accounts/register?ref=unpackdocker',
      secondaryLabel: 'Self-Host via Docker Compose',
      secondaryHref: 'https://oneuptime.com/docs/installation/docker-compose',
    },
    seoTitle: 'UnpackDocker — Interactive Visual Guide to Docker (Beginner to Advanced)',
    seoDescription:
      'Learn Docker visually with interactive simulations for containers vs VMs, Dockerfile layer caching, networking, volumes, multi-stage builds, and Linux cgroups.',
  },
  kubernetes: {
    slug: 'kubernetes',
    domain: 'unpackkubernetes.com',
    aliases: ['unpackk8s.com'],
    name: 'UnpackKubernetes',
    topic: 'Kubernetes',
    shortTitle: 'Kubernetes',
    tagline: 'Control planes, reconciliation loops, scheduling, networking & debugging — animated live.',
    description:
      'Understand Kubernetes from the inside out: watch the reconciliation loop self-heal crashed pods, simulate rolling updates and probes, pack pods onto nodes with requests/limits, trigger HPA autoscaling, and debug CrashLoopBackOff visually.',
    category: 'Core Infra',
    accent: '#4f46e5',
    accentLight: '#818cf8',
    accentSoft: 'rgba(79, 70, 229, 0.12)',
    accentBorder: 'rgba(79, 70, 229, 0.28)',
    gradientFrom: '#4f46e5',
    gradientTo: '#7c3aed',
    labCount: 6,
    estimatedMinutes: 45,
    iconName: 'Boxes',
    oneUptimeCta: {
      headline: 'Full-stack Kubernetes monitoring & OpenTelemetry in one Helm install.',
      body: 'Track node health, pod restarts, OOMKilled events, cluster logs, metrics, and traces in OneUptime — open-source and Helm-ready.',
      primaryLabel: 'Monitor Kubernetes Free',
      primaryHref: 'https://oneuptime.com/accounts/register?ref=unpackkubernetes',
      secondaryLabel: 'Kubernetes Helm Docs',
      secondaryHref: 'https://oneuptime.com/docs/installation/kubernetes',
    },
    seoTitle: 'UnpackKubernetes — Interactive Visual Guide to Kubernetes (Beginner to Advanced)',
    seoDescription:
      'Master Kubernetes interactively: control plane reconciliation, pods, deployments, services, ingress, scheduling, HPA autoscaling, and CrashLoopBackOff troubleshooting.',
  },
  networking: {
    slug: 'networking',
    domain: 'unpacknetworking.com',
    name: 'UnpackNetworking',
    topic: 'Networking',
    shortTitle: 'Networking',
    tagline: 'DNS, TCP, TLS 1.3, CIDR subnets, load balancers & HTTP/3 — watch every packet move.',
    description:
      'Demystify how bytes cross the planet: trace a live browser request from DNS to TLS 1.3, peel OSI encapsulation layers, slice IPv4 CIDR bitmasks interactively, inject TCP packet loss, and race HTTP/1.1 vs HTTP/2 vs HTTP/3.',
    category: 'Core Infra',
    accent: '#059669',
    accentLight: '#34d399',
    accentSoft: 'rgba(5, 150, 105, 0.12)',
    accentBorder: 'rgba(5, 150, 105, 0.28)',
    gradientFrom: '#059669',
    gradientTo: '#14b8a6',
    labCount: 6,
    estimatedMinutes: 40,
    iconName: 'Network',
    oneUptimeCta: {
      headline: 'Monitor DNS, SSL/TLS certificates, ports, and global HTTP latency.',
      body: 'Catch expiring certificates, DNS hijacks, and regional routing failures from global probes before your customers do — with OneUptime.',
      primaryLabel: 'Start Monitoring Free',
      primaryHref: 'https://oneuptime.com/accounts/register?ref=unpacknetworking',
      secondaryLabel: 'Explore Synthetic Monitoring',
      secondaryHref: 'https://oneuptime.com/docs/monitor/create-monitor',
    },
    seoTitle: 'UnpackNetworking — Interactive Visual Guide to Computer Networking',
    seoDescription:
      'Learn networking interactively: live packet journey, OSI encapsulation, CIDR subnet bitmask calculator, recursive DNS, TCP congestion control, TLS 1.3, and HTTP/3.',
  },
  opentelemetry: {
    slug: 'opentelemetry',
    domain: 'unpackopentelemetry.com',
    aliases: ['unpackotel.com'],
    name: 'UnpackOpenTelemetry',
    topic: 'OpenTelemetry',
    shortTitle: 'OpenTelemetry',
    tagline: 'Traces, metrics, logs, context propagation & Collector pipelines — built interactively.',
    description:
      'Master vendor-neutral telemetry end to end: watch a single failing request light up correlated traces, logs, and metrics, inspect W3C traceparent headers, build live OTel Collector YAML pipelines, and compare head vs tail sampling.',
    category: 'Observability',
    accent: '#7c3aed',
    accentLight: '#a78bfa',
    accentSoft: 'rgba(124, 58, 237, 0.12)',
    accentBorder: 'rgba(124, 58, 237, 0.28)',
    gradientFrom: '#7c3aed',
    gradientTo: '#ec4899',
    labCount: 5,
    estimatedMinutes: 35,
    iconName: 'Activity',
    oneUptimeCta: {
      headline: 'Point your OTLP exporter straight at OneUptime.',
      body: 'OneUptime is natively built on OpenTelemetry — ingest traces, logs, metrics, exceptions, and profiles with zero proprietary agents and transparent pricing.',
      primaryLabel: 'Send OTel to OneUptime',
      primaryHref: 'https://oneuptime.com/accounts/register?ref=unpackopentelemetry',
      secondaryLabel: 'OpenTelemetry Docs',
      secondaryHref: 'https://oneuptime.com/docs/telemetry/open-telemetry',
    },
    seoTitle: 'UnpackOpenTelemetry — Interactive Guide to OpenTelemetry (OTel)',
    seoDescription:
      'Learn OpenTelemetry visually: unified traces/metrics/logs, W3C traceparent propagation, interactive OTel Collector config builder, and head vs tail sampling.',
  },
  observability: {
    slug: 'observability',
    domain: 'unpackobservability.com',
    name: 'UnpackObservability',
    topic: 'Observability',
    shortTitle: 'Observability',
    tagline: 'Unknown-unknowns, RED/USE dashboards, flamegraphs, high cardinality & calm alerting.',
    description:
      'Move beyond basic up/down checks: diagnose subtle production bugs with high-cardinality exploration, navigate CPU flamegraphs, simulate RED & USE dashboards under failure, and eliminate alert fatigue.',
    category: 'Observability',
    accent: '#6d28d9',
    accentLight: '#c084fc',
    accentSoft: 'rgba(109, 40, 217, 0.12)',
    accentBorder: 'rgba(109, 40, 217, 0.28)',
    gradientFrom: '#6d28d9',
    gradientTo: '#3b82f6',
    labCount: 5,
    estimatedMinutes: 35,
    iconName: 'Eye',
    oneUptimeCta: {
      headline: 'Replace 6 fragmented observability tools with one open-source platform.',
      body: 'Logs, metrics, traces, exceptions, continuous profiling, real user monitoring, status pages, and on-call — unified in OneUptime.',
      primaryLabel: 'Try OneUptime Free',
      primaryHref: 'https://oneuptime.com/accounts/register?ref=unpackobservability',
      secondaryLabel: 'Explore on GitHub',
      secondaryHref: 'https://github.com/OneUptime/oneuptime',
    },
    seoTitle: 'UnpackObservability — Interactive Visual Guide to Modern Observability',
    seoDescription:
      'Master observability end to end: monitoring vs observability, logs/metrics/traces/profiling flamegraphs, RED & USE dashboards, high cardinality, and calm alerting.',
  },
  sre: {
    slug: 'sre',
    domain: 'unpacksre.com',
    name: 'UnpackSRE',
    topic: 'SRE',
    shortTitle: 'SRE',
    tagline: 'SLOs, error budgets, burn-rate alerts, on-call rotations & blameless postmortems.',
    description:
      'Learn Site Reliability Engineering hands-on: calculate exact error budgets from 99% to 99.999%, simulate multi-window burn-rate alerts, walk through a live P1 incident command timeline, test canary rollbacks, and write blameless postmortems.',
    category: 'Operations & Data',
    accent: '#e11d48',
    accentLight: '#fb7185',
    accentSoft: 'rgba(225, 29, 72, 0.12)',
    accentBorder: 'rgba(225, 29, 72, 0.28)',
    gradientFrom: '#e11d48',
    gradientTo: '#f97316',
    labCount: 6,
    estimatedMinutes: 40,
    iconName: 'ShieldAlert',
    oneUptimeCta: {
      headline: 'Run incidents, on-call schedules, status pages & AI SRE in one place.',
      body: 'When an SLO burns fast, OneUptime pages the right engineer, opens an incident timeline, investigates root cause with AI, and updates your status page.',
      primaryLabel: 'Start with OneUptime SRE',
      primaryHref: 'https://oneuptime.com/accounts/register?ref=unpacksre',
      secondaryLabel: 'Incidents & On-Call Docs',
      secondaryHref: 'https://oneuptime.com/docs/incidents/index',
    },
    seoTitle: 'UnpackSRE — Interactive Visual Guide to Site Reliability Engineering',
    seoDescription:
      'Master SRE interactively: SLA/SLO error budget calculator, burn-rate alerting, incident command lifecycle, on-call escalations, canary rollouts, and blameless postmortems.',
  },
  prometheus: {
    slug: 'prometheus',
    domain: 'unpackprometheus.com',
    name: 'UnpackPrometheus',
    topic: 'Prometheus',
    shortTitle: 'Prometheus',
    tagline: 'Pull scraping, Counters/Histograms, PromQL queries, TSDB internals & Alertmanager.',
    description:
      'Master time-series metrics end to end: watch Prometheus scrape targets, fire live requests to compare Counters, Gauges, and Histograms, test real PromQL expressions, inspect TSDB WAL & blocks, and tame cardinality explosions.',
    category: 'Observability',
    accent: '#ea580c',
    accentLight: '#fb923c',
    accentSoft: 'rgba(234, 88, 12, 0.12)',
    accentBorder: 'rgba(234, 88, 12, 0.28)',
    gradientFrom: '#ea580c',
    gradientTo: '#f59e0b',
    labCount: 5,
    estimatedMinutes: 35,
    iconName: 'Flame',
    oneUptimeCta: {
      headline: 'Long-term metrics storage, dashboards & alerting without TSDB headaches.',
      body: 'Ingest Prometheus & OpenTelemetry metrics into OneUptime for high-availability retention, unified dashboards, and instant on-call alerting.',
      primaryLabel: 'Try OneUptime Metrics',
      primaryHref: 'https://oneuptime.com/accounts/register?ref=unpackprometheus',
      secondaryLabel: 'Telemetry Docs',
      secondaryHref: 'https://oneuptime.com/docs/telemetry/open-telemetry',
    },
    seoTitle: 'UnpackPrometheus — Interactive Visual Guide to Prometheus & PromQL',
    seoDescription:
      'Learn Prometheus visually: pull scraping, Counter/Gauge/Histogram/Summary lab, interactive PromQL playground, TSDB WAL & compaction, cardinality, and Alertmanager.',
  },
  linux: {
    slug: 'linux',
    domain: 'unpacklinux.com',
    name: 'UnpackLinux',
    topic: 'Linux',
    shortTitle: 'Linux',
    tagline: 'Syscalls, processes, virtual memory, inodes, permissions, load average & cgroups.',
    description:
      'See what really happens inside Linux: trace syscalls across Ring 3 and Ring 0, send signals to process trees, watch Page Cache & OOM Killer manage RAM, master chmod/inodes, decode CPU load averages, and inspect namespaces & cgroups.',
    category: 'Core Infra',
    accent: '#d97706',
    accentLight: '#fbbf24',
    accentSoft: 'rgba(217, 119, 6, 0.12)',
    accentBorder: 'rgba(217, 119, 6, 0.28)',
    gradientFrom: '#d97706',
    gradientTo: '#eab308',
    labCount: 6,
    estimatedMinutes: 45,
    iconName: 'Terminal',
    oneUptimeCta: {
      headline: 'Watch every Linux host with the lightweight OneUptime Infrastructure Agent.',
      body: 'Track CPU saturation, memory pressure, disk I/O, systemd services, and server logs across your entire Linux fleet in real time.',
      primaryLabel: 'Monitor Linux Servers Free',
      primaryHref: 'https://oneuptime.com/accounts/register?ref=unpacklinux',
      secondaryLabel: 'View on GitHub',
      secondaryHref: 'https://github.com/OneUptime/oneuptime',
    },
    seoTitle: 'UnpackLinux — Interactive Visual Guide to Linux Internals & Administration',
    seoDescription:
      'Learn Linux visually from beginner to advanced: user vs kernel syscalls, processes & signals, virtual memory & OOM killer, inodes & chmod, load average, and cgroups.',
  },
  terraform: {
    slug: 'terraform',
    domain: 'unpackterraform.com',
    name: 'UnpackTerraform',
    topic: 'Terraform',
    shortTitle: 'Terraform',
    tagline: 'DAG dependency graphs, state drift, remote locking, lifecycle rules & IaC workflows.',
    description:
      'Understand Infrastructure as Code clearly: watch Terraform construct and execute parallel resource DAGs, simulate console drift and remote state locks, test zero-downtime lifecycle rules, and codify monitoring as code.',
    category: 'Operations & Data',
    accent: '#7e22ce',
    accentLight: '#c084fc',
    accentSoft: 'rgba(126, 34, 206, 0.12)',
    accentBorder: 'rgba(126, 34, 206, 0.28)',
    gradientFrom: '#7e22ce',
    gradientTo: '#6366f1',
    labCount: 5,
    estimatedMinutes: 35,
    iconName: 'Layers',
    oneUptimeCta: {
      headline: 'Manage monitors, status pages & on-call schedules as Terraform code.',
      body: 'Use the official OneUptime Terraform provider to version-control your entire observability and incident setup right alongside your cloud infrastructure.',
      primaryLabel: 'Try OneUptime + Terraform',
      primaryHref: 'https://oneuptime.com/accounts/register?ref=unpackterraform',
      secondaryLabel: 'API & Terraform Docs',
      secondaryHref: 'https://oneuptime.com/docs/api-reference/api-reference',
    },
    seoTitle: 'UnpackTerraform — Interactive Visual Guide to Terraform & Infrastructure as Code',
    seoDescription:
      'Master Terraform interactively: init/plan/apply DAG visualizer, state file & drift simulator, remote state locking, lifecycle rules, modules, and GitOps workflows.',
  },
  postgres: {
    slug: 'postgres',
    domain: 'unpackpostgres.com',
    name: 'UnpackPostgres',
    topic: 'PostgreSQL',
    shortTitle: 'PostgreSQL',
    tagline: 'Query planners, B-Tree indexes, MVCC & VACUUM, WAL crash recovery & isolation levels.',
    description:
      'Look inside the world’s favorite relational database: race Sequential Scans against B-Tree indexes, watch MVCC row versions pile up and get cleaned by AUTOVACUUM, crash and recover via WAL, test transaction isolation anomalies, and read EXPLAIN ANALYZE.',
    category: 'Operations & Data',
    accent: '#1d4ed8',
    accentLight: '#60a5fa',
    accentSoft: 'rgba(29, 78, 216, 0.12)',
    accentBorder: 'rgba(29, 78, 216, 0.28)',
    gradientFrom: '#1d4ed8',
    gradientTo: '#0284c7',
    labCount: 6,
    estimatedMinutes: 45,
    iconName: 'Database',
    oneUptimeCta: {
      headline: 'Catch slow Postgres queries, connection exhaustion & lock contention early.',
      body: 'OneUptime monitors PostgreSQL health, query latency via OpenTelemetry traces, and server metrics — and powers its own core metadata on Postgres.',
      primaryLabel: 'Monitor Postgres Free',
      primaryHref: 'https://oneuptime.com/accounts/register?ref=unpackpostgres',
      secondaryLabel: 'Explore OneUptime',
      secondaryHref: 'https://oneuptime.com',
    },
    seoTitle: 'UnpackPostgres — Interactive Visual Guide to PostgreSQL Internals',
    seoDescription:
      'Learn PostgreSQL visually from beginner to advanced: query planner, B-Tree vs Seq Scan race, MVCC & AUTOVACUUM simulator, WAL crash recovery, isolation levels, and EXPLAIN.',
  },
  mcp: {
    slug: 'mcp',
    domain: 'unpackmcp.com',
    name: 'UnpackMCP',
    topic: 'MCP',
    shortTitle: 'MCP',
    tagline: 'Model Context Protocol: JSON-RPC flows, Tools/Resources/Prompts, transports & security.',
    description:
      'Unpack the USB-C port for AI applications: watch M×N glue code collapse into M+N connectors, step through live JSON-RPC handshakes, test Tools, Resources, and Prompts, compare stdio vs Streamable HTTP, and see AI SRE incident investigation via MCP.',
    category: 'AI & Protocols',
    accent: '#0d9488',
    accentLight: '#2dd4bf',
    accentSoft: 'rgba(13, 148, 136, 0.12)',
    accentBorder: 'rgba(13, 148, 136, 0.28)',
    gradientFrom: '#0d9488',
    gradientTo: '#06b6d4',
    labCount: 6,
    estimatedMinutes: 35,
    iconName: 'Plug',
    oneUptimeCta: {
      headline: 'Connect Claude, Cursor, or Copilot to your production telemetry via OneUptime MCP.',
      body: 'Point any MCP client at https://oneuptime.com/mcp to investigate live incidents, query OpenTelemetry logs and traces, acknowledge alerts, and configure monitors in natural language.',
      primaryLabel: 'Try OneUptime MCP Server',
      primaryHref: 'https://oneuptime.com/docs/ai/mcp-server',
      secondaryLabel: 'Create Free Account',
      secondaryHref: 'https://oneuptime.com/accounts/register?ref=unpackmcp',
    },
    seoTitle: 'UnpackMCP — Interactive Visual Guide to the Model Context Protocol (MCP)',
    seoDescription:
      'Learn Model Context Protocol visually: M×N collapse, JSON-RPC 2.0 Host/Client/Server flow, Tools/Resources/Prompts playground, stdio vs HTTP transports, and security.',
  },
};

export const SITE_LIST: SiteConfig[] = [
  SITES.hub,
  SITES.docker,
  SITES.kubernetes,
  SITES.networking,
  SITES.opentelemetry,
  SITES.observability,
  SITES.sre,
  SITES.prometheus,
  SITES.linux,
  SITES.terraform,
  SITES.postgres,
  SITES.mcp,
];

export const TOPIC_SITES: SiteConfig[] = SITE_LIST.filter((s) => s.slug !== 'hub');

export const DOMAIN_TO_SLUG: Record<string, SiteSlug> = Object.values(SITES).reduce(
  (acc, site) => {
    acc[site.domain] = site.slug;
    acc[`www.${site.domain}`] = site.slug;
    if (site.aliases) {
      for (const alias of site.aliases) {
        acc[alias] = site.slug;
        acc[`www.${alias}`] = site.slug;
      }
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
