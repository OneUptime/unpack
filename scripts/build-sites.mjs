import fs from 'node:fs';
import path from 'node:path';

const distDir = path.resolve(process.cwd(), 'dist');
const baseHtmlPath = path.join(distDir, 'index.html');

if (!fs.existsSync(baseHtmlPath)) {
  console.error('dist/index.html not found. Run `vite build` first.');
  process.exit(1);
}

const baseHtml = fs.readFileSync(baseHtmlPath, 'utf8');

const SITES = [
  {
    slug: 'hub',
    domain: 'unpackdev.com',
    name: 'UnpackDev',
    title: 'UnpackDev — Interactive Visual Guides to Modern Engineering | by OneUptime',
    description:
      'Free, interactive visual learning guides covering Docker, Kubernetes, Networking, OpenTelemetry, Observability, SRE, Prometheus, Linux, Terraform, PostgreSQL, and MCP — by OneUptime.',
  },
  {
    slug: 'docker',
    domain: 'unpackdocker.com',
    name: 'UnpackDocker',
    title: 'UnpackDocker — Interactive Visual Guide to Docker (Beginner to Advanced) | by OneUptime',
    description:
      'Learn Docker visually from beginner to advanced with interactive labs for containers vs VMs, Dockerfile layer caching, networking, volumes, multi-stage builds, and Linux cgroups.',
  },
  {
    slug: 'kubernetes',
    domain: 'unpackkubernetes.com',
    name: 'UnpackKubernetes',
    title: 'UnpackKubernetes — Interactive Visual Guide to Kubernetes (Beginner to Advanced) | by OneUptime',
    description:
      'Master Kubernetes interactively: control plane reconciliation, pods, rolling updates, probes, services, ingress, scheduling, HPA autoscaling, and CrashLoopBackOff debugging.',
  },
  {
    slug: 'networking',
    domain: 'unpacknetworking.com',
    name: 'UnpackNetworking',
    title: 'UnpackNetworking — Interactive Visual Guide to Computer Networking | by OneUptime',
    description:
      'Learn computer networking visually: live browser-to-server request journey, OSI packet layers, CIDR subnet bitmask visualizer, recursive DNS, TCP congestion control, TLS 1.3, and HTTP/3.',
  },
  {
    slug: 'opentelemetry',
    domain: 'unpackopentelemetry.com',
    name: 'UnpackOpenTelemetry',
    title: 'UnpackOpenTelemetry — Interactive Visual Guide to OpenTelemetry (OTel) | by OneUptime',
    description:
      'Master OpenTelemetry end to end: unified traces/metrics/logs, W3C traceparent context propagation, interactive OTel Collector YAML builder, and head vs tail sampling.',
  },
  {
    slug: 'observability',
    domain: 'unpackobservability.com',
    name: 'UnpackObservability',
    title: 'UnpackObservability — Interactive Visual Guide to Modern Observability | by OneUptime',
    description:
      'Understand observability visually: unknown-unknowns, logs/metrics/traces/CPU flamegraphs/RUM, RED & USE dashboards, high cardinality, and calm symptom-based alerting.',
  },
  {
    slug: 'sre',
    domain: 'unpacksre.com',
    name: 'UnpackSRE',
    title: 'UnpackSRE — Interactive Visual Guide to Site Reliability Engineering | by OneUptime',
    description:
      'Learn SRE interactively: SLA/SLO/SLI error budget calculator, multi-window burn-rate alerts, P1 incident command, on-call escalations, canary rollouts, and blameless postmortems.',
  },
  {
    slug: 'prometheus',
    domain: 'unpackprometheus.com',
    name: 'UnpackPrometheus',
    title: 'UnpackPrometheus — Interactive Visual Guide to Prometheus & PromQL | by OneUptime',
    description:
      'Master Prometheus visually: pull scraping, Counter/Gauge/Histogram/Summary playground, interactive PromQL lab, TSDB WAL & compaction, cardinality, and Alertmanager.',
  },
  {
    slug: 'linux',
    domain: 'unpacklinux.com',
    name: 'UnpackLinux',
    title: 'UnpackLinux — Interactive Visual Guide to Linux Internals & Systems | by OneUptime',
    description:
      'Learn Linux from first principles to advanced internals: user vs kernel syscalls, process trees & signals, virtual memory & OOM killer, inodes & chmod, load average, and cgroups.',
  },
  {
    slug: 'terraform',
    domain: 'unpackterraform.com',
    name: 'UnpackTerraform',
    title: 'UnpackTerraform — Interactive Visual Guide to Terraform & IaC | by OneUptime',
    description:
      'Master Terraform interactively: parallel DAG execution, state files & drift detection, remote state locking, lifecycle rules, for_each vs count, and monitoring-as-code.',
  },
  {
    slug: 'postgres',
    domain: 'unpackpostgres.com',
    name: 'UnpackPostgres',
    title: 'UnpackPostgres — Interactive Visual Guide to PostgreSQL Internals | by OneUptime',
    description:
      'Look inside PostgreSQL visually: query planner, B-Tree vs Sequential Scan race, MVCC & AUTOVACUUM, WAL crash recovery, transaction isolation levels, PgBouncer, and EXPLAIN ANALYZE.',
  },
  {
    slug: 'mcp',
    domain: 'unpackmcp.com',
    name: 'UnpackMCP',
    title: 'UnpackMCP — Interactive Visual Guide to the Model Context Protocol | by OneUptime',
    description:
      'Learn the Model Context Protocol visually: M×N collapse, JSON-RPC 2.0 Host/Client/Server flow, Tools/Resources/Prompts playground, stdio vs Streamable HTTP, security, and AI SRE.',
  },
];

function escapeHtml(str) {
  return str
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}

const sitesDir = path.join(distDir, '_sites');
const sitemapsDir = path.join(distDir, '_sitemaps');
const robotsDir = path.join(distDir, '_robots');
fs.mkdirSync(sitesDir, { recursive: true });
fs.mkdirSync(sitemapsDir, { recursive: true });
fs.mkdirSync(robotsDir, { recursive: true });

const today = new Date().toISOString().slice(0, 10);

for (const site of SITES) {
  const safeTitle = escapeHtml(site.title);
  const safeDesc = escapeHtml(site.description);
  const canonical = `https://${site.domain}/`;

  let html = baseHtml
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${safeTitle}</title>`)
    .replace(
      /<meta\s+name="description"[\s\S]*?\/>/,
      `<meta name="description" content="${safeDesc}" />`,
    )
    .replace(
      /<meta\s+property="og:title"[\s\S]*?\/>/,
      `<meta property="og:title" content="${safeTitle}" />`,
    )
    .replace(
      /<meta\s+property="og:description"[\s\S]*?\/>/,
      `<meta property="og:description" content="${safeDesc}" />`,
    );

  const extraHead = [
    `    <link rel="canonical" href="${canonical}" />`,
    `    <meta property="og:url" content="${canonical}" />`,
    `    <meta property="og:site_name" content="${escapeHtml(site.name)} by OneUptime" />`,
    `    <script>window.__UNPACK_SITE__=${JSON.stringify(site.slug)};</script>`,
  ].join('\n');

  html = html.replace('</head>', `${extraHead}\n  </head>`);
  fs.writeFileSync(path.join(sitesDir, `${site.slug}.html`), html, 'utf8');

  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${canonical}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>1.0</priority>
  </url>
</urlset>
`;
  fs.writeFileSync(path.join(sitemapsDir, `${site.slug}.xml`), sitemap, 'utf8');

  const robots = `User-agent: *
Allow: /

Sitemap: ${canonical}sitemap.xml
`;
  fs.writeFileSync(path.join(robotsDir, `${site.slug}.txt`), robots, 'utf8');
}

console.log(`Generated SEO-tailored HTML, sitemaps, and robots.txt for ${SITES.length} Unpack sites.`);
