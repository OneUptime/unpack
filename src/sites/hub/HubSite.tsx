import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowRight,
  ArrowUpRight,
  FlaskConical,
  Layers,
  Pause,
  Play,
  RotateCcw,
  Search,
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
    }, 2800);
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
  const activeAccent = theme === 'dark' ? currentStageSite.accentLight : currentStageSite.accent;

  return (
    <SiteLayout site={SITES.hub} onNavigateSite={onNavigateSite}>
      {/* Sunlit Editorial Hero */}
      <section className="relative overflow-hidden border-b border-zinc-200/80 dark:border-slate-800/80 bg-white dark:bg-[#0c101a]">
        <div className="pointer-events-none absolute inset-0 bg-hero-grid [mask-image:linear-gradient(to_bottom,white,transparent_88%)]" />

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 pt-14 pb-16 sm:pt-20 sm:pb-20">
          <div className="max-w-3xl">
            <div className="inline-flex flex-wrap items-center gap-2 rounded-full border border-zinc-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 shadow-2xs mb-6">
              <FlaskConical className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>11 Complete Interactive Guides · 60+ Live Simulations · Free & Open Source</span>
            </div>

            <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.75rem] font-extrabold tracking-tight text-slate-950 dark:text-white leading-[1.06]">
              Finally understand how{' '}
              <span className="relative inline-block">
                <span>modern infrastructure</span>
                <span className="absolute -bottom-1 left-0 right-0 h-[6px] rounded-full bg-emerald-500/25" />
              </span>{' '}
              actually works.
            </h1>

            <p className="mt-5 text-base sm:text-xl text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
              No walls of dry docs. Every Unpack site takes you from complete beginner to production
              mastery with visual mental models, animated diagrams, and hands-on simulations you can
              break and play with right in your browser.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <a
                href="#catalog"
                className="inline-flex items-center gap-2 rounded-full bg-slate-950 dark:bg-white px-6 py-3 text-sm font-semibold text-white dark:text-slate-950 shadow-posh hover:bg-slate-800 dark:hover:bg-slate-200 transition"
              >
                Browse All 11 Guides
                <ArrowRight className="h-4 w-4" />
              </a>
              <a
                href="https://oneuptime.com?ref=unpackdev-hero"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2.5 rounded-full border border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:border-zinc-300 dark:hover:border-slate-600 transition shadow-2xs"
              >
                <span>Created by</span>
                <OneUptimeLogo className="h-3.5 w-auto" />
              </a>
            </div>
          </div>

          {/* Museum-Grade Interactive Architecture Lab */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: 'easeOut' }}
            className="mt-12 overflow-hidden rounded-3xl border border-zinc-200/90 dark:border-slate-800 bg-white dark:bg-[#111622] shadow-lab"
          >
            {/* Lab Instrument Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200/80 dark:border-slate-800 px-5 sm:px-7 py-4">
              <div>
                <div className="flex items-center gap-2">
                  <span
                    className="h-2 w-2 rounded-full animate-pulse"
                    style={{ backgroundColor: activeAccent }}
                  />
                  <span className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
                    Interactive Architecture Map
                  </span>
                </div>
                <h2 className="font-display text-base sm:text-lg font-bold text-slate-950 dark:text-white mt-0.5">
                  One HTTP Request Touches Every Topic in Unpack
                </h2>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPlaying((p) => !p)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200 dark:border-slate-700 bg-zinc-50 dark:bg-slate-800 px-3.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-zinc-100 dark:hover:bg-slate-700 transition cursor-pointer"
                >
                  {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                  {playing ? 'Pause Tour' : 'Auto-Play'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveStageIdx(0);
                    setPlaying(true);
                  }}
                  aria-label="Reset"
                  className="inline-flex items-center justify-center h-8 w-8 rounded-full border border-zinc-200 dark:border-slate-700 bg-zinc-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-zinc-100 dark:hover:bg-slate-700 transition cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Recessed Architectural Stage */}
            <div className="p-3 sm:p-5">
              <div className="bg-dot-grid rounded-2xl border border-zinc-200/75 dark:border-slate-800/80 p-4 sm:p-6">
                {/* Animated SVG Signal Flow Bar */}
                <div className="hidden lg:block mb-3 px-6">
                  <svg viewBox="0 0 1000 22" className="w-full h-5 overflow-visible" aria-hidden="true">
                    <line
                      x1="40"
                      y1="11"
                      x2="960"
                      y2="11"
                      stroke="currentColor"
                      className="text-zinc-200 dark:text-slate-800"
                      strokeWidth="2"
                      strokeDasharray="4 5"
                    />
                    <motion.line
                      x1="40"
                      y1="11"
                      animate={{ x2: 40 + (920 * activeStageIdx) / (REQUEST_JOURNEY.length - 1) }}
                      transition={{ type: 'spring', stiffness: 180, damping: 24 }}
                      y2="11"
                      stroke={activeAccent}
                      strokeWidth="2.5"
                      strokeLinecap="round"
                    />
                    {REQUEST_JOURNEY.map((st, idx) => {
                      const cx = 40 + (920 * idx) / (REQUEST_JOURNEY.length - 1);
                      const isCur = idx === activeStageIdx;
                      const isDone = idx <= activeStageIdx;
                      return (
                        <g key={st.id}>
                          {isCur && (
                            <motion.circle
                              cx={cx}
                              cy={11}
                              r={10}
                              fill={activeAccent}
                              initial={{ opacity: 0.3, scale: 0.7 }}
                              animate={{ opacity: [0.35, 0.08, 0.35], scale: [0.9, 1.3, 0.9] }}
                              transition={{ duration: 1.8, repeat: Infinity }}
                            />
                          )}
                          <circle
                            cx={cx}
                            cy={11}
                            r={isCur ? 5 : 3.5}
                            fill={isDone ? activeAccent : '#cbd5e1'}
                          />
                        </g>
                      );
                    })}
                  </svg>
                </div>

                {/* Interactive Stage Tiles */}
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                  {REQUEST_JOURNEY.map((stage, idx) => {
                    const stageSite = SITES[stage.slug];
                    const isActive = idx === activeStageIdx;
                    const isPassed = idx < activeStageIdx;
                    const sAccent = theme === 'dark' ? stageSite.accentLight : stageSite.accent;
                    return (
                      <button
                        key={stage.id}
                        type="button"
                        onClick={() => {
                          setPlaying(false);
                          setActiveStageIdx(idx);
                        }}
                        className={`relative rounded-xl border p-3.5 text-left transition-all cursor-pointer ${
                          isActive
                            ? 'bg-white dark:bg-slate-800/95 shadow-posh -translate-y-0.5'
                            : isPassed
                              ? 'border-zinc-200/90 dark:border-slate-700/80 bg-white/80 dark:bg-slate-900/70'
                              : 'border-zinc-200/70 dark:border-slate-800 bg-white/55 dark:bg-slate-900/40 hover:bg-white dark:hover:bg-slate-900/80'
                        }`}
                        style={
                          isActive
                            ? { borderColor: sAccent }
                            : undefined
                        }
                      >
                        <div className="flex items-center justify-between gap-1 mb-2.5">
                          <span
                            className="flex h-7 w-7 items-center justify-center rounded-lg"
                            style={{
                              backgroundColor: stageSite.accentSoft,
                              color: sAccent,
                            }}
                          >
                            <SiteIcon name={stageSite.iconName} className="h-3.5 w-3.5" />
                          </span>
                          <span className="font-mono text-[10px] font-semibold text-slate-400">
                            +{stage.latencyMs}ms
                          </span>
                        </div>
                        <div className="text-xs font-bold text-slate-950 dark:text-white leading-snug">
                          {stage.short}
                        </div>
                        <div className="font-mono text-[10px] text-slate-400 mt-0.5">
                          Step {idx + 1}/6
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Live Inspector Bar */}
                <AnimatePresence mode="wait">
                  <motion.div
                    key={currentStage.id}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.18 }}
                    className="mt-4 flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-xl border border-zinc-200/90 dark:border-slate-800 bg-white dark:bg-[#0d121d] p-4 shadow-2xs"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 mb-1.5">
                        <span
                          className="font-mono text-[10.5px] font-bold uppercase px-2.5 py-0.5 rounded-full"
                          style={{
                            backgroundColor: currentStageSite.accentSoft,
                            color: activeAccent,
                          }}
                        >
                          Stage {activeStageIdx + 1} · {cumulativeMs}ms elapsed
                        </span>
                        <span className="text-sm font-bold text-slate-950 dark:text-white">
                          {currentStage.label}
                        </span>
                      </div>
                      <p className="text-sm text-slate-600 dark:text-slate-300">
                        {currentStage.summary}
                      </p>
                      <code className="mt-2 inline-block rounded-lg border border-zinc-200/80 dark:border-slate-800 bg-zinc-50 dark:bg-slate-900 px-2.5 py-1 font-mono text-[11.5px] text-slate-700 dark:text-emerald-400">
                        {currentStage.detail}
                      </code>
                    </div>
                    <a
                      href={getSiteUrl(currentStageSite)}
                      onClick={(e) => handleNav(e, currentStageSite)}
                      className="inline-flex items-center gap-1.5 rounded-full bg-slate-950 dark:bg-white px-4 py-2.5 text-xs font-semibold text-white dark:text-slate-950 shrink-0 hover:bg-slate-800 dark:hover:bg-slate-200 transition shadow-2xs"
                    >
                      Open {currentStageSite.name}
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </a>
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Catalog Section */}
      <section id="catalog" className="mx-auto max-w-7xl px-4 sm:px-6 py-16">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="font-display text-3xl font-extrabold text-slate-950 dark:text-white">
              Choose a system to unpack
            </h2>
            <p className="mt-1.5 text-sm sm:text-base text-slate-500 dark:text-slate-400">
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
              className="w-full rounded-full border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900 pl-10 pr-4 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 shadow-2xs focus:outline-none focus:ring-2 focus:ring-slate-900/15 dark:focus:ring-white/20"
            />
          </div>
        </div>

        {/* Category Pills */}
        <div className="flex flex-wrap gap-2 mb-8">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold transition cursor-pointer ${
                category === cat
                  ? 'bg-slate-950 dark:bg-white text-white dark:text-slate-950 shadow-2xs'
                  : 'border border-zinc-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-zinc-50 dark:hover:bg-slate-800'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Posh Site Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredSites.map((item) => {
            const itemAccent = theme === 'dark' ? item.accentLight : item.accent;
            return (
              <a
                key={item.slug}
                href={getSiteUrl(item)}
                onClick={(e) => handleNav(e, item)}
                className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-zinc-200/90 dark:border-slate-800 bg-white dark:bg-[#111622] p-6 transition-all duration-200 hover:-translate-y-1 hover:border-zinc-300 dark:hover:border-slate-700 hover:shadow-posh"
              >
                <div>
                  <div className="flex items-start justify-between gap-3 mb-4">
                    <div
                      className="flex h-11 w-11 items-center justify-center rounded-xl"
                      style={{
                        backgroundColor: item.accentSoft,
                        color: itemAccent,
                      }}
                    >
                      <SiteIcon name={item.iconName} className="h-5 w-5" />
                    </div>
                    <span className="rounded-full border border-zinc-200/80 dark:border-slate-800 bg-zinc-50 dark:bg-slate-900 px-2.5 py-0.5 font-mono text-[10.5px] font-medium text-slate-500 dark:text-slate-400">
                      {item.category}
                    </span>
                  </div>
                  <h3 className="font-display text-xl font-extrabold text-slate-950 dark:text-white" data-no-translate="true">
                    {item.name}
                  </h3>
                  <div className="font-mono text-xs text-slate-400 dark:text-slate-500 mt-0.5" data-no-translate="true">
                    {item.domain}
                    {item.aliases && item.aliases.length > 0 ? ` (${item.aliases[0]})` : ''}
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    {item.description}
                  </p>
                </div>

                <div className="mt-6 pt-4 border-t border-zinc-100 dark:border-slate-800 flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-400 dark:text-slate-500">
                    {item.labCount} interactive labs · ~{item.estimatedMinutes} min
                  </span>
                  <span className="inline-flex items-center gap-1 font-semibold text-slate-950 dark:text-white group-hover:translate-x-0.5 transition-transform">
                    Start Guide
                    <ArrowRight className="h-3.5 w-3.5" style={{ color: itemAccent }} />
                  </span>
                </div>
              </a>
            );
          })}
        </div>
      </section>

      {/* Curated Learning Tracks */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 pb-8">
        <div className="rounded-3xl border border-zinc-200/90 dark:border-slate-800 bg-white dark:bg-[#111622] p-6 sm:p-9 shadow-posh">
          <div className="flex items-center gap-2 mb-2">
            <Layers className="h-4 w-4 text-slate-400" />
            <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Guided Tracks
            </span>
          </div>
          <h2 className="font-display text-2xl font-extrabold text-slate-950 dark:text-white mb-6">
            Not sure where to start? Follow a track.
          </h2>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {LEARNING_PATHS.map((track) => (
              <div
                key={track.title}
                className="rounded-2xl border border-zinc-200/80 dark:border-slate-800 bg-[#fafbfd] dark:bg-[#0d121d] p-5"
              >
                <h3 className="font-display text-base font-bold text-slate-950 dark:text-white">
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
                          className="flex items-center justify-between gap-2 rounded-xl border border-zinc-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:border-slate-400 dark:hover:border-slate-600 transition shadow-2xs"
                        >
                          <span className="flex items-center gap-2.5">
                            <span className="font-mono text-[10px] text-slate-400">
                              0{idx + 1}
                            </span>
                            <span data-no-translate="true">{target.name}</span>
                          </span>
                          <span className="font-mono text-[10.5px] text-slate-400" data-no-translate="true">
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
