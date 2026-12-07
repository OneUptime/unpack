# Unpack by OneUptime

Interactive, visual, beginner-to-advanced engineering guides — free and open source, created by [OneUptime](https://oneuptime.com).

## Sites Included (14 Domains, 12 Sites + 2 Redirects)

| Site | Domain | Aliases | Focus |
| --- | --- | --- | --- |
| **UnpackDev** | `unpackdev.com` | — | Central hub, interactive full-stack request map & learning tracks |
| **UnpackDocker** | `unpackdocker.com` | — | Containers vs VMs, UnionFS layers, caching, volumes, networking, cgroups |
| **UnpackKubernetes** | `unpackkubernetes.com` | `unpackk8s.com` (301) | Control plane, reconciliation, probes, Ingress, scheduling, HPA, debugging |
| **UnpackNetworking** | `unpacknetworking.com` | — | Request journey, OSI layers, CIDR bitmasks, DNS, TCP, TLS 1.3, HTTP/3 |
| **UnpackOpenTelemetry** | `unpackopentelemetry.com` | `unpackotel.com` (301) | Unified 3 signals, `traceparent`, OTel Collector builder, head vs tail sampling |
| **UnpackObservability** | `unpackobservability.com` | — | Unknown-unknowns, 5 pillars & flamegraphs, RED/USE, cardinality, calm alerting |
| **UnpackSRE** | `unpacksre.com` | — | SLOs & error budgets, burn-rate alerts, P1 incidents, on-call, canary, postmortems |
| **UnpackPrometheus** | `unpackprometheus.com` | — | Pull scraping, 4 metric types, PromQL playground, TSDB WAL, Alertmanager |
| **UnpackLinux** | `unpacklinux.com` | — | Syscalls, process trees & signals, Page Cache & OOM, inodes & chmod, load avg |
| **UnpackTerraform** | `unpackterraform.com` | — | Parallel DAGs, state & drift, remote locking, lifecycle rules, Monitoring-as-Code |
| **UnpackPostgres** | `unpackpostgres.com` | — | Query planner, B-Tree vs Seq Scan, MVCC & VACUUM, WAL crash recovery, EXPLAIN |
| **UnpackMCP** | `unpackmcp.com` | — | M×N collapse, JSON-RPC 2.0, Tools/Resources/Prompts, transports, security, AI SRE |

## Localization (8 Languages + RTL)

Every Unpack site supports **8 global languages** out of the box via the header language switcher (auto-detected from `?lang=`, `localStorage`, or browser locale):

- English (`en`), Español (`es`), Français (`fr`), Deutsch (`de`), Português (`pt`), 日本語 (`ja`), 简体中文 (`zh`), and العربية (`ar` with full RTL layout).
- Translation dictionaries live in `public/i18n/<lang>/<site>.json` and are lazy-loaded per site & language so English visitors download zero translation overhead.

## Local Development

```bash
npm install
npm run dev
```

In local development, visit `/` for the `unpackdev.com` hub or jump directly to any site via its path:
- `http://localhost:5173/` (`unpackdev.com`)
- `http://localhost:5173/docker` (`unpackdocker.com`)
- `http://localhost:5173/kubernetes` (`unpackkubernetes.com`)
- `http://localhost:5173/networking` (`unpacknetworking.com`)
- `http://localhost:5173/opentelemetry` (`unpackopentelemetry.com`)
- `http://localhost:5173/observability` (`unpackobservability.com`)
- `http://localhost:5173/sre` (`unpacksre.com`)
- `http://localhost:5173/prometheus` (`unpackprometheus.com`)
- `http://localhost:5173/linux` (`unpacklinux.com`)
- `http://localhost:5173/terraform` (`unpackterraform.com`)
- `http://localhost:5173/postgres` (`unpackpostgres.com`)
- `http://localhost:5173/mcp` (`unpackmcp.com`)

## Production Build & Deploying All 14 Domains to Cloudflare Workers

```bash
npm run build
npx wrangler deploy
```

`npm run build` bundles all sites with per-site code splitting and generates bespoke SEO HTML (`<title>`, meta description, canonical URL, OpenGraph tags), `sitemap.xml`, and `robots.txt` for every domain. `worker.ts` serves all 14 domains from a single Cloudflare Workers deployment and automatically 301-redirects `unpackk8s.com` → `unpackkubernetes.com`, `unpackotel.com` → `unpackopentelemetry.com`, and `www.*` → apex domains.
