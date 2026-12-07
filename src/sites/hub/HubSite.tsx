import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowRight,
  ArrowUpRight,
  Layers,
  Play,
  RotateCcw,
  Search,
  Sparkles,
} from 'lucide-react';
import { SITES, TOPIC_SITES, type SiteConfig, type SiteSlug } from '../../data/sites';
import { getSiteUrl, isExternalSiteLink } from '../../utils/siteRouting';
import { useTheme } from '../../utils/theme';
import { OneUptimeLogo, SiteIcon } from '../../components/Brand';
import { SiteLayout } from '../../components/SiteLayout';

interface JourneyStage {
  id: string;
  label: string;
  short: string;
  slug: SiteSlug;
  latencyMs: number;
  summary: string;
  detail: string;
}

const REQUEST_JOURNEY: JourneyStage[] = [
  {
    id: 'net',
    label: 'DNS, TCP & TLS 1.3',
    short: 'Networking',
    slug: 'networking',
    latencyMs: 28,
    summary: 'Browser resolves DNS, completes TCP 3-way handshake, negotiates TLS 1.3, and hits the edge load balancer.',
    detail: 'GET /api/checkout HTTP/2 · TLS_AES_256_GCM · RTT 28ms',
  },
  {
    id: 'k8s',
    label: 'Kubernetes Ingress & Pod',
    short: 'Kubernetes',
    slug: 'kubernetes',
    latencyMs: 4,
    summary: 'Ingress routes traffic to a healthy Service endpoint across replicated checkout Pods scheduled by Kubernetes.',
    detail: 'svc/checkout-api → pod/checkout-7d9f (Ready: 3/3)',
  },
  {
    id: 'docker',
    label: 'Container & Linux Kernel',
    short: 'Docker + Linux',
    slug: 'docker',
    latencyMs: 3,
    summary: 'Your app runs inside an isolated Docker container powered by Linux namespaces & cgroups on the host kernel.',
    detail: 'cgroup v2 mem=184MiB/512MiB · netns isolated · pid=1',
  },
  {
    id: 'pg',
    label: 'PostgreSQL Query & WAL',
    short: 'PostgreSQL',
    slug: 'postgres',
    latencyMs: 11,
    summary: 'Postgres uses a B-Tree index scan, enforces MVCC isolation, and flushes the transaction to the Write-Ahead Log.',
    detail: 'Index Scan on orders_pkey (cost=0.43..8.45) · WAL LSN flushed',
  },
  {
    id: 'otel',
    label: 'OpenTelemetry & Prometheus',
    short: 'OTel + Prom',
    slug: 'opentelemetry',
    latencyMs: 2,
    summary: 'Distributed trace spans, structured logs, and latency histograms stream via OTLP to your observability backend.',
    detail: 'traceparent=00-4bf92f35... · http_duration_ms=48ms',
  },
  {
    id: 'sre',
    label: 'SRE, OneUptime & MCP AI',
    short: 'SRE + MCP',
    slug: 'sre',
    latencyMs: 1,
    summary: 'SLO error budgets stay green — and if latency spikes, OneUptime pages on-call and investigates root cause via MCP.',
    detail: 'SLO 99.95% · Error budget 94% left · MCP ready',
  },
];

const LEARNING_PATHS = [
  {
    title: 'Core Infrastructure Track',
    subtitle: 'Go from "what is a packet?" to running production clusters.',
    slugs: ['networking', 'linux', 'docker', 'kubernetes', 'terraform'] as SiteSlug[],
  },
  {
    title: 'Observability & Reliability Track',
    subtitle: 'Master telemetry, alerting, SLOs, and calm incident response.',
    slugs: ['opentelemetry', 'prometheus', 'observability', 'sre'] as SiteSlug[],
  },
  {
    title: 'Data & Modern AI Ops Track',
    subtitle: 'Understand databases under load and connect AI agents safely.',
    slugs: ['postgres', 'mcp'] as SiteSlug[],
  },
];

export default function HubSite({
  onNavigateSite,
}: {
  onNavigateSite?: (slug: SiteSlug) => void;
}) {
  const { theme } = useTheme();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<string>('All');
  const [activeStageIdx, setActiveStageIdx] = useState<number>(0);
  const [playing, setPlaying] = useState<boolean>(true);

  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => {
      setActiveStageIdx((prev) => (prev + 1) % REQUEST_JOURNEY.length);
    }, 2600);
    return () => clearInterval(timer);
  }, [playing]);

  const categories = ['All', 'Core Infra', 'Observability', 'Operations & Data', 'AI & Protocols'];

  const filteredSites = TOPIC_SITES.filter((s) => {
    const matchesCat = category === 'All' || s.category === category;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      s.name.toLowerCase().includes(q) ||
      s.topic.toLowerCase().includes(q) ||
      s.domain.toLowerCase().includes(q) ||
      s.tagline.toLowerCase().includes(q) ||
      s.description.toLowerCase().includes(q);
    return matchesCat && matchesSearch;
  });

  const handleNav = (e: React.MouseEvent, target: SiteConfig) => {
    if (!isExternalSiteLink(target) && onNavigateSite) {
      e.preventDefault();
      onNavigateSite(target.slug);
    }
  };

  const currentStage = REQUEST_JOURNEY[activeStageIdx];
  const currentStageSite = SITES[currentStage.slug];
  const cumulativeMs = REQUEST_JOURNEY.slice(0, activeStageIdx + 1).reduce(
    (sum, s) => sum + s.latencyMs,
    0,
  );

  return (
    <SiteLayout site={SITES.hub} onNavigateSite={onNavigateSite}>
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-zinc-200/80 dark:border-slate-800/80 bg-white dark:bg-[#0b1120]">
        <div
          className="pointer-events-none absolute -top-48 left-1/2 -translate-x-1/2 h-[500px] w-[960px] rounded-full opacity-20 blur-3xl"
          style={{
            background: 'radial-gradient(circle, #059669, #7ed957, #0284c7, transparent 72%)',
          }}
        />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 py-14 sm:py-20">
          <div className="max-w-3xl">
            <div className="inline-flex flex-wrap items-center gap-2.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300 mb-6">
              <Sparkles className="h-3.5 w-3.5" />
              11 Complete Interactive Guides · 60+ Live Simulations · Free & Open Source
            </div>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-slate-900 dark:text-white leading-[1.06]">
              Finally understand how{' '}
              <span className="bg-gradient-to-r from-emerald-600 via-teal-500 to-sky-500 bg-clip-text text-transparent">
                modern infrastructure
              </span>{' '}
              actually works.
            </h1>
            <p className="mt-5 text-lg sm:text-xl text-slate-600 dark:text-slate-300 leading-relaxed">
              No walls of dry docs. Every Unpack site takes you from complete beginner to production
              mastery with visual mental models, animated diagrams, and hands-on simulations you can
              break and play with right in your browser.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <a
                href="#catalog"
                className="inline-flex items-center gap-2 rounded-xl bg-slate-900 dark:bg-[#7ed957] px-5 py-3 text-sm font-bold text-white dark:text-slate-950 shadow-md hover:opacity-95 transition"
              >
                Browse All 11 Guides
                <ArrowRight className="h-4 w-4" />
              </a>
              <a
                href="https://oneuptime.com?ref=unpackdev-hero"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2.5 rounded-xl border border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:border-emerald-500/40 transition"
              >
                <span>Created by</span>
                <OneUptimeLogo className="h-4 w-auto" />
              </a>
            </div>
          </div>

          {/* Interactive Mega-Visualizer: Life of a Production Request */}
          <div className="mt-12 rounded-3xl border border-zinc-200 dark:border-slate-800 bg-zinc-50/80 dark:bg-slate-950/90 p-5 sm:p-7 shadow-xl">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
              <div>
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 animate-pulse" />
                  <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                    Interactive Architecture Map
                  </span>
                </div>
                <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-white mt-0.5">
                  One HTTP Request Touches Every Topic in Unpack
                </h2>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPlaying((p) => !p)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-zinc-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <Play className="h-3.5 w-3.5" />
                  {playing ? 'Pause Tour' : 'Auto-Play'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveStageIdx(0);
                    setPlaying(true);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-zinc-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Interactive Stage Nodes */}
            <div className="bg-dot-grid rounded-2xl border border-zinc-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-4 sm:p-5">
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                {REQUEST_JOURNEY.map((stage, idx) => {
                  const stageSite = SITES[stage.slug];
                  const isActive = idx === activeStageIdx;
                  const isPassed = idx < activeStageIdx;
                  return (
                    <button
                      key={stage.id}
                      type="button"
                      onClick={() => {
                        setPlaying(false);
                        setActiveStageIdx(idx);
                      }}
                      className={`relative rounded-xl border p-3 text-left transition-all cursor-pointer ${
                        isActive
                          ? 'bg-white dark:bg-slate-800 shadow-lg scale-[1.02]'
                          : isPassed
                            ? 'border-emerald-500/30 bg-emerald-500/5 dark:bg-emerald-500/10'
                            : 'border-zinc-200 dark:border-slate-800 bg-zinc-50/70 dark:bg-slate-900/60 hover:border-zinc-300 dark:hover:border-slate-700'
                      }`}
                      style={
                        isActive
                          ? {
                              borderColor:
                                theme === 'dark' ? stageSite.accentLight : stageSite.accent,
                              boxShadow: `0 0 0 2px ${stageSite.accentSoft}`,
                            }
                          : undefined
                      }
                    >
                      <div className="flex items-center justify-between gap-1 mb-2">
                        <span
                          className="flex h-7 w-7 items-center justify-center rounded-lg"
                          style={{
                            backgroundColor: stageSite.accentSoft,
                            color: theme === 'dark' ? stageSite.accentLight : stageSite.accent,
                          }}
                        >
                          <SiteIcon name={stageSite.iconName} className="h-3.5 w-3.5" />
                        </span>
                        <span className="font-mono text-[10px] font-semibold text-slate-400">
                          +{stage.latencyMs}ms
                        </span>
                      </div>
                      <div className="text-xs font-bold text-slate-900 dark:text-white leading-snug">
                        {stage.short}
                      </div>
                      <div className="font-mono text-[10px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                        Step {idx + 1}/6
                      </div>
                      {isActive && (
                        <motion.div
                          layoutId="activeStageGlow"
                          className="absolute -bottom-px left-3 right-3 h-[3px] rounded-full"
                          style={{
                            backgroundColor:
                              theme === 'dark' ? stageSite.accentLight : stageSite.accent,
                          }}
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Detail Card for Active Stage */}
              <AnimatePresence mode="wait">
                <motion.div
                  key={currentStage.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.18 }}
                  className="mt-4 flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-xl border border-zinc-200 dark:border-slate-800 bg-zinc-50 dark:bg-slate-950/90 p-4"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <span
                        className="font-mono text-[11px] font-bold uppercase px-2 py-0.5 rounded-full"
                        style={{
                          backgroundColor: currentStageSite.accentSoft,
                          color:
                            theme === 'dark'
                              ? currentStageSite.accentLight
                              : currentStageSite.accent,
                        }}
                      >
                        Stage {activeStageIdx + 1} · {cumulativeMs}ms elapsed
                      </span>
                      <span className="text-sm font-bold text-slate-900 dark:text-white">
                        {currentStage.label}
                      </span>
                    </div>
                    <p className="text-sm text-slate-600 dark:text-slate-300">
                      {currentStage.summary}
                    </p>
                    <div className="mt-2 inline-block rounded-md bg-slate-900 dark:bg-slate-900 px-2.5 py-1 font-mono text-[11.5px] text-emerald-400">
                      {currentStage.detail}
                    </div>
                  </div>
                  <a
                    href={getSiteUrl(currentStageSite)}
                    onClick={(e) => handleNav(e, currentStageSite)}
                    className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold text-white shrink-0 shadow-sm hover:opacity-95 transition"
                    style={{
                      background: `linear-gradient(135deg, ${currentStageSite.gradientFrom}, ${currentStageSite.gradientTo})`,
                    }}
                  >
                    Open {currentStageSite.name}
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </a>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>
      </section>

      {/* Catalog Section */}
      <section id="catalog" className="mx-auto max-w-7xl px-4 sm:px-6 py-14">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="font-display text-3xl font-extrabold text-slate-900 dark:text-white">
              Choose a system to unpack
            </h2>
            <p className="mt-1.5 text-sm sm:text-base text-slate-600 dark:text-slate-400">
              Each guide lives on its own dedicated domain and covers Beginner, Intermediate, and
              Advanced topics interactively.
            </p>
          </div>
          <div className="relative w-full md:w-72">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter topics (e.g. OTel, SQL)..."
              className="w-full rounded-xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900 pl-10 pr-4 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
            />
          </div>
        </div>

        {/* Category Pills */}
        <div className="flex flex-wrap gap-2 mb-7">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                category === cat
                  ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-950 shadow-sm'
                  : 'border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-zinc-50 dark:hover:bg-slate-800'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Site Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredSites.map((item) => (
            <a
              key={item.slug}
              href={getSiteUrl(item)}
              onClick={(e) => handleNav(e, item)}
              className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-zinc-200/90 dark:border-slate-800 bg-white dark:bg-slate-900/80 p-6 transition-all hover:-translate-y-1 hover:shadow-xl"
            >
              <div
                className="pointer-events-none absolute inset-x-0 top-0 h-1 opacity-85"
                style={{
                  background: `linear-gradient(90deg, ${item.gradientFrom}, ${item.gradientTo})`,
                }}
              />
              <div>
                <div className="flex items-start justify-between gap-3 mb-4">
                  <div
                    className="flex h-11 w-11 items-center justify-center rounded-xl shadow-xs"
                    style={{
                      backgroundColor: item.accentSoft,
                      color: theme === 'dark' ? item.accentLight : item.accent,
                    }}
                  >
                    <SiteIcon name={item.iconName} className="h-5 w-5" />
                  </div>
                  <span className="rounded-full border border-zinc-200 dark:border-slate-800 bg-zinc-50 dark:bg-slate-950 px-2.5 py-0.5 font-mono text-[10.5px] font-medium text-slate-500 dark:text-slate-400">
                    {item.category}
                  </span>
                </div>
                <h3 className="font-display text-xl font-extrabold text-slate-900 dark:text-white group-hover:underline">
                  {item.name}
                </h3>
                <div className="font-mono text-xs text-slate-400 dark:text-slate-500 mt-0.5">
                  {item.domain}
                  {item.aliases && item.aliases.length > 0 ? ` (${item.aliases[0]})` : ''}
                </div>
                <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  {item.description}
                </p>
              </div>

              <div className="mt-5 pt-4 border-t border-zinc-100 dark:border-slate-800 flex items-center justify-between text-xs">
                <span className="font-medium text-slate-500 dark:text-slate-400">
                  {item.labCount} interactive labs · ~{item.estimatedMinutes} min
                </span>
                <span
                  className="inline-flex items-center gap-1 font-bold group-hover:translate-x-0.5 transition-transform"
                  style={{ color: theme === 'dark' ? item.accentLight : item.accent }}
                >
                  Start Guide
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </div>
            </a>
          ))}
        </div>
      </section>

      {/* Curated Learning Tracks */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 pb-8">
        <div className="rounded-3xl border border-zinc-200/90 dark:border-slate-800 bg-white dark:bg-slate-900/60 p-6 sm:p-8">
          <div className="flex items-center gap-2 mb-2">
            <Layers className="h-4 w-4 text-emerald-500" />
            <span className="font-mono text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
              Guided Tracks
            </span>
          </div>
          <h2 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white mb-6">
            Not sure where to start? Follow a track.
          </h2>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {LEARNING_PATHS.map((track) => (
              <div
                key={track.title}
                className="rounded-2xl border border-zinc-200 dark:border-slate-800 bg-zinc-50/70 dark:bg-slate-950/60 p-5"
              >
                <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                  {track.title}
                </h3>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 mb-4">
                  {track.subtitle}
                </p>
                <ol className="space-y-2">
                  {track.slugs.map((slug, idx) => {
                    const target = SITES[slug];
                    return (
                      <li key={slug}>
                        <a
                          href={getSiteUrl(target)}
                          onClick={(e) => handleNav(e, target)}
                          className="flex items-center justify-between gap-2 rounded-xl border border-zinc-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:border-emerald-500/40 transition"
                        >
                          <span className="flex items-center gap-2">
                            <span className="font-mono text-[10px] text-slate-400">
                              0{idx + 1}
                            </span>
                            {target.name}
                          </span>
                          <span className="font-mono text-[10.5px] text-slate-400">
                            {target.domain}
                          </span>
                        </a>
                      </li>
                    );
                  })}
                </ol>
              </div>
            ))}
          </div>
        </div>
      </section>
    </SiteLayout>
  );
}
