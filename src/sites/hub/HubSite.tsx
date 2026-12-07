import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  ArrowUpRight,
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
  sublabel: string;
  slug: SiteSlug;
  latencyMs: number;
  summary: string;
  x: number;
}

const REQUEST_JOURNEY: JourneyStage[] = [
  {
    id: 'net',
    label: 'DNS, TCP & TLS 1.3',
    short: 'Network',
    sublabel: 'DNS · TLS',
    slug: 'networking',
    latencyMs: 28,
    summary:
      'Your browser finds the server IP via DNS, completes a TCP handshake, and encrypts the request with TLS 1.3.',
    x: 90,
  },
  {
    id: 'k8s',
    label: 'Kubernetes Routing',
    short: 'Kubernetes',
    sublabel: 'Ingress · Pod',
    slug: 'kubernetes',
    latencyMs: 4,
    summary:
      'Kubernetes Ingress routes the request to a healthy, load-balanced Pod running across your cluster.',
    x: 254,
  },
  {
    id: 'docker',
    label: 'Docker & Linux Kernel',
    short: 'Docker',
    sublabel: 'Container',
    slug: 'docker',
    latencyMs: 3,
    summary:
      'Your app executes inside an isolated container powered by Linux namespaces and cgroups on the host kernel.',
    x: 418,
  },
  {
    id: 'pg',
    label: 'PostgreSQL Query',
    short: 'Postgres',
    sublabel: 'B-Tree · WAL',
    slug: 'postgres',
    latencyMs: 11,
    summary:
      'PostgreSQL jumps straight to your row with a 3-hop B-Tree index scan and safely records writes to the WAL.',
    x: 582,
  },
  {
    id: 'otel',
    label: 'OpenTelemetry & Metrics',
    short: 'Telemetry',
    sublabel: 'Traces · Logs',
    slug: 'opentelemetry',
    latencyMs: 2,
    summary:
      'Correlated traces, structured logs, and Prometheus latency metrics stream out via OpenTelemetry.',
    x: 746,
  },
  {
    id: 'sre',
    label: 'SRE & AI MCP',
    short: 'SRE & AI',
    sublabel: 'SLOs · MCP',
    slug: 'sre',
    latencyMs: 1,
    summary:
      'SLO error budgets confirm users are happy — and if anything breaks, OneUptime alerts on-call and diagnoses via MCP.',
    x: 910,
  },
];

const LEARNING_PATHS = [
  {
    title: 'Core Infrastructure',
    subtitle: 'From raw packets and Linux kernels to production clusters.',
    slugs: ['networking', 'linux', 'docker', 'kubernetes', 'terraform'] as SiteSlug[],
  },
  {
    title: 'Observability & Reliability',
    subtitle: 'Master telemetry, metrics, SLO error budgets, and calm on-call.',
    slugs: ['opentelemetry', 'prometheus', 'observability', 'sre'] as SiteSlug[],
  },
  {
    title: 'Data & Modern AI Ops',
    subtitle: 'Look inside PostgreSQL and connect AI tools safely with MCP.',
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
    const timer = window.setInterval(() => {
      setActiveStageIdx((prev) => (prev + 1) % REQUEST_JOURNEY.length);
    }, 3000);
    return () => window.clearInterval(timer);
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
  const isDark = theme === 'dark';

  return (
    <SiteLayout site={SITES.hub} onNavigateSite={onNavigateSite}>
      {/* Sunlit Centered Editorial Hero + Giant Simple Interactive System Visual */}
      <section className="border-b border-zinc-200/70 dark:border-zinc-800/70 bg-white dark:bg-[#0b0c10]">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 pt-16 pb-16 sm:pt-24 sm:pb-24">
          <div className="mx-auto max-w-3xl text-center">
            <div className="inline-flex items-center gap-2 text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-5">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              <span>11 Interactive Visual Guides · 60+ Live Labs · Free & Open Source</span>
            </div>

            <h1 className="font-editorial text-5xl sm:text-6xl lg:text-[4.6rem] font-medium tracking-tight text-zinc-950 dark:text-zinc-50 leading-[1.03]">
              See how modern systems{' '}
              <span className="italic text-emerald-700 dark:text-emerald-400">actually</span> work.
            </h1>

            <p className="mt-6 text-lg sm:text-[21px] text-zinc-500 dark:text-zinc-400 leading-[1.58] max-w-2xl mx-auto">
              No walls of dry docs. Learn Docker, Kubernetes, Networking, Postgres, OpenTelemetry,
              and more through large, simple visualizations you can play with right in your browser.
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <a
                href="#catalog"
                className="inline-flex items-center gap-2 rounded-full bg-zinc-950 dark:bg-white px-6 py-3 text-sm font-medium text-white dark:text-zinc-950 hover:bg-zinc-800 dark:hover:bg-zinc-200 transition"
              >
                Browse All 11 Guides
                <ArrowRight className="h-4 w-4" />
              </a>
              <a
                href="https://oneuptime.com?ref=unpackdev-hero"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-full border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-[#151821] px-4 py-2.5 text-xs font-medium text-zinc-600 dark:text-zinc-300 hover:border-zinc-300 dark:hover:border-zinc-700 transition"
              >
                <span>Created by</span>
                <OneUptimeLogo className="h-3.5 w-auto" />
              </a>
            </div>
          </div>

          {/* GIANT, ULTRA-SIMPLE INTERACTIVE ARCHITECTURE STAGE */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: 'easeOut' }}
            className="mt-14 sm:mt-16 overflow-hidden rounded-[28px] studio-lab-frame"
          >
            {/* Minimalist Instrument Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200/75 dark:border-zinc-800/80 bg-white dark:bg-[#151821] px-6 sm:px-9 py-5">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: activeAccent }}
                  />
                  <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-zinc-400">
                    Live Request Journey
                  </span>
                </div>
                <h2 className="font-display text-lg sm:text-xl font-semibold text-zinc-950 dark:text-white">
                  One click touches every system in Unpack
                </h2>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPlaying((p) => !p)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200/90 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3.5 py-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition cursor-pointer"
                >
                  {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                  {playing ? 'Pause' : 'Play'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveStageIdx(0);
                    setPlaying(true);
                  }}
                  aria-label="Reset"
                  className="inline-flex items-center justify-center h-8 w-8 rounded-full border border-zinc-200/90 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Wide Architectural SVG Visual Canvas */}
            <div className="bg-dot-grid px-4 py-8 sm:px-9 sm:py-11">
              <div className="w-full overflow-x-auto no-scrollbar">
                <svg
                  viewBox="0 0 1000 215"
                  className="w-full min-w-[680px] h-auto select-none"
                  role="img"
                  aria-label="Interactive diagram showing a single HTTP request travelling through Networking, Kubernetes, Docker, PostgreSQL, OpenTelemetry, and SRE"
                >
                  {/* Base horizontal track */}
                  <line
                    x1="90"
                    y1="96"
                    x2="910"
                    y2="96"
                    stroke={isDark ? '#27272a' : '#e4e4e7'}
                    strokeWidth="4"
                    strokeLinecap="round"
                  />

                  {/* Illuminated progress beam */}
                  <motion.line
                    x1="90"
                    y1="96"
                    y2="96"
                    animate={{ x2: currentStage.x }}
                    transition={{ type: 'spring', stiffness: 140, damping: 22 }}
                    stroke={activeAccent}
                    strokeWidth="4.5"
                    strokeLinecap="round"
                  />

                  {/* Subtle moving request pulse dot */}
                  <motion.circle
                    cy="96"
                    r="16"
                    fill={activeAccent}
                    animate={{
                      cx: currentStage.x,
                      opacity: [0.22, 0.05, 0.22],
                      scale: [0.95, 1.45, 0.95],
                    }}
                    transition={{
                      cx: { type: 'spring', stiffness: 140, damping: 22 },
                      opacity: { duration: 1.8, repeat: Infinity },
                      scale: { duration: 1.8, repeat: Infinity },
                    }}
                  />

                  {/* 6 Large Clean Architectural Stations */}
                  {REQUEST_JOURNEY.map((stage, idx) => {
                    const stSite = SITES[stage.slug];
                    const sAccent = isDark ? stSite.accentLight : stSite.accent;
                    const isActive = idx === activeStageIdx;
                    const isPassed = idx < activeStageIdx;

                    return (
                      <g
                        key={stage.id}
                        transform={`translate(${stage.x}, 96)`}
                        onClick={() => {
                          setPlaying(false);
                          setActiveStageIdx(idx);
                        }}
                        className="cursor-pointer"
                      >
                        {/* Latency pill above active station */}
                        <text
                          x="0"
                          y="-56"
                          textAnchor="middle"
                          fontSize="12"
                          fontFamily="JetBrains Mono, monospace"
                          fontWeight="600"
                          fill={isActive ? sAccent : isDark ? '#71717a' : '#a1a1aa'}
                        >
                          {`+${stage.latencyMs}ms`}
                        </text>

                        {/* Large crisp circular architectural station */}
                        <motion.circle
                          cx="0"
                          cy="0"
                          animate={{ r: isActive ? 36 : 28 }}
                          transition={{ type: 'spring', stiffness: 260, damping: 22 }}
                          fill={isDark ? '#151821' : '#ffffff'}
                          stroke={isActive ? sAccent : isPassed ? sAccent : isDark ? '#3f3f46' : '#d4d4d8'}
                          strokeWidth={isActive ? 3.5 : 2}
                        />

                        {/* Step number inside circle */}
                        <text
                          x="0"
                          y="6"
                          textAnchor="middle"
                          fontSize={isActive ? '19' : '15'}
                          fontFamily="Inter, sans-serif"
                          fontWeight="700"
                          fill={isActive ? sAccent : isPassed ? (isDark ? '#e4e4e7' : '#27272a') : isDark ? '#71717a' : '#71717a'}
                        >
                          {`0${idx + 1}`}
                        </text>

                        {/* Large legible title below */}
                        <text
                          x="0"
                          y="64"
                          textAnchor="middle"
                          fontSize="16"
                          fontFamily="Inter, sans-serif"
                          fontWeight={isActive ? '700' : '600'}
                          fill={isActive ? (isDark ? '#ffffff' : '#111113') : isDark ? '#a1a1aa' : '#52525b'}
                        >
                          {stage.short}
                        </text>

                        {/* Calm subtitle */}
                        <text
                          x="0"
                          y="86"
                          textAnchor="middle"
                          fontSize="12.5"
                          fontFamily="JetBrains Mono, monospace"
                          fill={isDark ? '#71717a' : '#71717a'}
                        >
                          {stage.sublabel}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>

              {/* Single Spacious Plain-English Explanation Card */}
              <AnimatePresence mode="wait">
                <motion.div
                  key={currentStage.id}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.18 }}
                  className="mt-6 flex flex-col md:flex-row md:items-center justify-between gap-5 rounded-2xl border border-zinc-200/85 dark:border-zinc-800 bg-white dark:bg-[#151821] px-6 py-5"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2.5 mb-1.5">
                      <span
                        className="font-mono text-xs font-semibold"
                        style={{ color: activeAccent }}
                      >
                        {`Stage ${activeStageIdx + 1} · ${cumulativeMs}ms elapsed`}
                      </span>
                      <span className="text-zinc-300 dark:text-zinc-700">·</span>
                      <span className="text-base font-semibold text-zinc-950 dark:text-white">
                        {currentStage.label}
                      </span>
                    </div>
                    <p className="text-[15.5px] leading-relaxed text-zinc-600 dark:text-zinc-300 max-w-2xl">
                      {currentStage.summary}
                    </p>
                  </div>

                  <a
                    href={getSiteUrl(currentStageSite)}
                    onClick={(e) => handleNav(e, currentStageSite)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-zinc-950 dark:bg-white px-5 py-2.5 text-xs font-medium text-white dark:text-zinc-950 shrink-0 hover:bg-zinc-800 dark:hover:bg-zinc-200 transition self-start md:self-center"
                  >
                    <span>{`Open ${currentStageSite.name}`}</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </a>
                </motion.div>
              </AnimatePresence>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Spacious Editorial Catalog */}
      <section id="catalog" className="mx-auto max-w-5xl px-4 sm:px-6 py-20">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div>
            <div className="font-mono text-[11px] uppercase tracking-[0.14em] text-zinc-400 mb-2">
              11 Interactive Guides
            </div>
            <h2 className="font-editorial text-3xl sm:text-4xl font-medium text-zinc-950 dark:text-zinc-50">
              Choose a system to unpack
            </h2>
          </div>

          <div className="relative w-full md:w-64">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search topics..."
              className="w-full rounded-full border border-zinc-200/90 dark:border-zinc-800 bg-[#fafaf8] dark:bg-[#13161e] pl-10 pr-4 py-2 text-sm text-zinc-900 dark:text-white placeholder:text-zinc-400 focus:outline-none focus:border-zinc-400 dark:focus:border-zinc-600 transition"
            />
          </div>
        </div>

        {/* Clean Category Tabs */}
        <div className="flex flex-wrap gap-2 mb-10">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`rounded-full px-4 py-1.5 text-xs font-medium transition cursor-pointer ${
                category === cat
                  ? 'bg-zinc-950 dark:bg-white text-white dark:text-zinc-950'
                  : 'border border-zinc-200/85 dark:border-zinc-800 bg-white dark:bg-[#13161e] text-zinc-600 dark:text-zinc-300 hover:border-zinc-300 dark:hover:border-zinc-700'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Uncrowded Gallery Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredSites.map((item) => {
            const itemAccent = theme === 'dark' ? item.accentLight : item.accent;
            return (
              <a
                key={item.slug}
                href={getSiteUrl(item)}
                onClick={(e) => handleNav(e, item)}
                className="group flex flex-col justify-between rounded-[22px] studio-card p-6 sm:p-7 transition-all duration-200 hover:-translate-y-1"
              >
                <div>
                  <div className="flex items-center justify-between gap-3 mb-5">
                    <div
                      className="flex h-11 w-11 items-center justify-center rounded-2xl"
                      style={{
                        backgroundColor: item.accentSoft,
                        color: itemAccent,
                      }}
                    >
                      <SiteIcon name={item.iconName} className="h-5 w-5" />
                    </div>
                    <span className="font-mono text-[11px] text-zinc-400 dark:text-zinc-500">
                      {`${item.labCount} interactive labs`}
                    </span>
                  </div>

                  <h3
                    className="font-editorial text-2xl font-medium text-zinc-950 dark:text-white"
                    data-no-translate="true"
                  >
                    {item.name}
                  </h3>
                  <div
                    className="font-mono text-xs text-zinc-400 dark:text-zinc-500 mt-0.5"
                    data-no-translate="true"
                  >
                    {item.domain}
                    {item.aliases && item.aliases.length > 0 ? ` · ${item.aliases[0]}` : ''}
                  </div>
                  <p className="mt-3.5 text-[14.5px] leading-relaxed text-zinc-600 dark:text-zinc-400">
                    {item.tagline}
                  </p>
                </div>

                <div className="mt-6 pt-4 border-t border-zinc-100 dark:border-zinc-800/80 flex items-center justify-between text-xs font-medium">
                  <span className="text-zinc-400 dark:text-zinc-500">{item.category}</span>
                  <span className="inline-flex items-center gap-1 text-zinc-900 dark:text-white group-hover:translate-x-0.5 transition-transform">
                    Start Guide
                    <ArrowRight className="h-3.5 w-3.5" style={{ color: itemAccent }} />
                  </span>
                </div>
              </a>
            );
          })}
        </div>
      </section>

      {/* Calm Curated Learning Tracks */}
      <section className="mx-auto max-w-5xl px-4 sm:px-6 pb-8">
        <div className="rounded-[28px] studio-card bg-[#fafaf8] dark:bg-[#13161e] p-7 sm:p-10">
          <div className="font-mono text-[11px] uppercase tracking-[0.14em] text-zinc-400 mb-2">
            Guided Tracks
          </div>
          <h2 className="font-editorial text-2xl sm:text-3xl font-medium text-zinc-950 dark:text-zinc-50 mb-8">
            Not sure where to start? Follow a track.
          </h2>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {LEARNING_PATHS.map((track) => (
              <div key={track.title} className="space-y-3">
                <div>
                  <h3 className="font-display text-base font-semibold text-zinc-950 dark:text-white">
                    {track.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
                    {track.subtitle}
                  </p>
                </div>
                <ol className="space-y-2">
                  {track.slugs.map((slug, idx) => {
                    const target = SITES[slug];
                    return (
                      <li key={slug}>
                        <a
                          href={getSiteUrl(target)}
                          onClick={(e) => handleNav(e, target)}
                          className="flex items-center justify-between gap-2 rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-[#151821] px-3.5 py-2.5 text-xs font-medium text-zinc-800 dark:text-zinc-200 hover:border-zinc-400 dark:hover:border-zinc-600 transition"
                        >
                          <span className="flex items-center gap-2.5">
                            <span className="font-mono text-[11px] text-zinc-400">
                              {`0${idx + 1}`}
                            </span>
                            <span data-no-translate="true">{target.name}</span>
                          </span>
                          <ArrowRight className="h-3.5 w-3.5 text-zinc-400" />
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
