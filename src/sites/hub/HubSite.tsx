import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, ArrowUpRight, Play } from 'lucide-react';
import { SITES, TOPIC_SITES, type SiteConfig, type SiteSlug } from '../../data/sites';
import { SITE_IDENTITIES, SitePosterArtwork } from '../../data/siteThemes';
import { getSiteUrl, isExternalSiteLink } from '../../utils/siteRouting';
import { useTheme } from '../../utils/theme';
import { SiteLayout } from '../../components/SiteLayout';

interface SimpleStep {
  id: string;
  title: string;
  sublabel: string;
  slug: SiteSlug;
  caption: string;
  x: number;
}

const TAP_STEPS: SimpleStep[] = [
  {
    id: 'internet',
    title: 'The Internet',
    sublabel: 'DNS · HTTPS',
    slug: 'networking',
    caption: 'Your phone finds the server address and locks your request inside an encrypted envelope.',
    x: 100,
  },
  {
    id: 'cluster',
    title: 'Cluster',
    sublabel: 'Kubernetes',
    slug: 'kubernetes',
    caption: 'Kubernetes guides your request to a healthy copy of the app — and replaces any copy that crashes.',
    x: 300,
  },
  {
    id: 'container',
    title: 'Container',
    sublabel: 'Docker · Linux',
    slug: 'docker',
    caption: 'The app runs cleanly inside a lightweight Docker container sharing one Linux kernel.',
    x: 500,
  },
  {
    id: 'database',
    title: 'Database',
    sublabel: 'PostgreSQL',
    slug: 'postgres',
    caption: 'PostgreSQL jumps straight to your account via an index and saves your order safely to disk.',
    x: 700,
  },
  {
    id: 'telemetry',
    title: 'Observability',
    sublabel: 'OTel · SRE',
    slug: 'opentelemetry',
    caption: 'Traces and metrics confirm everything stayed fast — and alert your team before users notice trouble.',
    x: 900,
  },
];

const TRACKS = [
  {
    title: 'How the Web Runs',
    slugs: ['networking', 'linux', 'docker', 'kubernetes', 'terraform'] as SiteSlug[],
  },
  {
    title: 'How Teams Keep It Reliable',
    slugs: ['opentelemetry', 'prometheus', 'observability', 'sre'] as SiteSlug[],
  },
  {
    title: 'Data & AI Tools',
    slugs: ['postgres', 'mcp'] as SiteSlug[],
  },
];

export default function HubSite({
  onNavigateSite,
}: {
  onNavigateSite?: (slug: SiteSlug) => void;
}) {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const [category, setCategory] = useState<string>('All');
  const [stepIdx, setStepIdx] = useState<number>(0);
  const [isStepping, setIsStepping] = useState<boolean>(false);

  // Smooth, single pass when user clicks "Watch One Tap" — never frantic infinite looping!
  useEffect(() => {
    if (!isStepping) return;
    if (stepIdx >= TAP_STEPS.length - 1) {
      setIsStepping(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setStepIdx((prev) => prev + 1);
    }, 1450);
    return () => window.clearTimeout(timer);
  }, [isStepping, stepIdx]);

  const watchJourney = () => {
    setStepIdx(0);
    setIsStepping(true);
  };

  const categories = ['All', 'Core Infra', 'Observability', 'Operations & Data', 'AI & Protocols'];

  const filteredSites = TOPIC_SITES.filter(
    (s) => category === 'All' || s.category === category,
  );

  const handleNav = (e: React.MouseEvent, target: SiteConfig) => {
    if (!isExternalSiteLink(target) && onNavigateSite) {
      e.preventDefault();
      onNavigateSite(target.slug);
    }
  };

  const currentStep = TAP_STEPS[stepIdx];
  const currentSite = SITES[currentStep.slug];
  const activeAccent = isDark ? currentSite.accentLight : currentSite.accent;
  const strokeMuted = isDark ? '#27272a' : '#e4e0d8';
  const nodeFill = isDark ? '#151820' : '#ffffff';
  const ink = isDark ? '#f4f4f5' : '#141416';

  return (
    <SiteLayout site={SITES.hub} onNavigateSite={onNavigateSite}>
      {/* Editorial Museum Hero + Dead-Simple Visual Immediately Above the Fold */}
      <section className="relative overflow-hidden border-b border-zinc-900/6 dark:border-white/8">
        <div className="pointer-events-none absolute inset-0 hero-ambient-wash" aria-hidden="true" />
        <div className="relative mx-auto max-w-5xl px-4 sm:px-6 pt-10 pb-14 sm:pt-14 sm:pb-18">
          {/* Crisp, Tight Editorial Masthead */}
          <div className="mx-auto max-w-3xl text-center pb-8">
            <h1 className="font-site-heading text-5xl sm:text-6xl lg:text-[4.75rem] font-medium tracking-tight text-zinc-950 dark:text-white leading-[1.01]">
              Understand how modern software{' '}
              <span className="italic text-emerald-700 dark:text-emerald-400">works.</span>
            </h1>
            <p className="mt-4 text-lg sm:text-[22px] text-zinc-600 dark:text-zinc-400 leading-[1.45] max-w-2xl mx-auto">
              Eleven standalone visual websites — simple diagrams, crisp points, zero walls of text.
            </p>
          </div>

          {/* Ultra-Simple 5-Step Illustrated Visual (100% Visible Above the Fold!) */}
          <div className="overflow-hidden rounded-[26px] award-stage">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-900/6 dark:border-white/8 px-6 sm:px-8 py-4">
              <div className="text-sm sm:text-base font-medium text-zinc-900 dark:text-zinc-100">
                What happens during one tap in an app?
              </div>
              <button
                type="button"
                onClick={watchJourney}
                className="inline-flex items-center gap-1.5 rounded-full bg-zinc-950 dark:bg-white px-4 py-1.5 text-xs font-medium text-white dark:text-zinc-950 hover:opacity-90 transition cursor-pointer"
              >
                <Play className="h-3 w-3 fill-current" />
                Watch One Tap
              </button>
            </div>

            <div className="px-4 py-7 sm:px-9 sm:py-9 bg-[var(--bg-paper)]/50 dark:bg-[#101218]">
              <div className="w-full overflow-x-auto no-scrollbar">
                <svg
                  viewBox="0 0 1000 185"
                  className="w-full min-w-[660px] h-auto select-none"
                  role="img"
                  aria-label="Simple 5-step diagram: Internet, Cluster, Container, Database, and Observability"
                >
                  <defs>
                    <filter id="hubNodeShadow" x="-30%" y="-30%" width="160%" height="160%">
                      <feDropShadow dx="0" dy="8" stdDeviation="10" floodColor="#0f172a" floodOpacity={isDark ? '0.45' : '0.09'} />
                    </filter>
                    <radialGradient id="hubActiveHalo" cx="50%" cy="50%" r="50%">
                      <stop offset="0%" stopColor={activeAccent} stopOpacity="0.22" />
                      <stop offset="100%" stopColor={activeAccent} stopOpacity="0" />
                    </radialGradient>
                  </defs>

                  {/* Calm base wire */}
                  <line
                    x1="100"
                    y1="72"
                    x2="900"
                    y2="72"
                    stroke={strokeMuted}
                    strokeWidth="3.5"
                    strokeLinecap="round"
                  />

                  {/* Smooth illuminated path up to active step */}
                  <motion.line
                    x1="100"
                    y1="72"
                    y2="72"
                    animate={{ x2: currentStep.x }}
                    transition={{ duration: 0.55, ease: 'easeInOut' }}
                    stroke={activeAccent}
                    strokeWidth="4.5"
                    strokeLinecap="round"
                  />

                  {/* Soft Ambient Light Aura Behind Active Station */}
                  <motion.circle
                    cy="72"
                    r="58"
                    fill="url(#hubActiveHalo)"
                    animate={{ cx: currentStep.x }}
                    transition={{ duration: 0.5, ease: 'easeInOut' }}
                  />

                  {/* 5 Large Sculptural Illustrated Stations */}
                  {TAP_STEPS.map((st, idx) => {
                    const stSite = SITES[st.slug];
                    const stAccent = isDark ? stSite.accentLight : stSite.accent;
                    const isCur = idx === stepIdx;
                    const isDone = idx < stepIdx;

                    return (
                      <g
                        key={st.id}
                        transform={`translate(${st.x}, 72)`}
                        onClick={() => {
                          setIsStepping(false);
                          setStepIdx(idx);
                        }}
                        className="cursor-pointer"
                      >
                        <motion.circle
                          cx="0"
                          cy="0"
                          animate={{ r: isCur ? 40 : 31 }}
                          transition={{ duration: 0.25 }}
                          fill={nodeFill}
                          stroke={isCur || isDone ? stAccent : strokeMuted}
                          strokeWidth={isCur ? 2.8 : 1.5}
                          filter="url(#hubNodeShadow)"
                        />

                        {/* Minimalist Iconic Illustration Inside Each Circle */}
                        {st.id === 'internet' && (
                          <g fill="none" stroke={isCur ? stAccent : ink} strokeWidth="2" opacity={isCur ? 1 : 0.65}>
                            <circle cx="0" cy="0" r="13" />
                            <ellipse cx="0" cy="0" rx="6" ry="13" />
                            <line x1="-13" y1="0" x2="13" y2="0" />
                          </g>
                        )}
                        {st.id === 'cluster' && (
                          <g fill={isCur ? stAccent : ink} opacity={isCur ? 1 : 0.65}>
                            <circle cx="0" cy="-10" r="4.5" />
                            <circle cx="-10" cy="8" r="4.5" />
                            <circle cx="10" cy="8" r="4.5" />
                          </g>
                        )}
                        {st.id === 'container' && (
                          <g fill="none" stroke={isCur ? stAccent : ink} strokeWidth="2" opacity={isCur ? 1 : 0.65}>
                            <rect x="-13" y="-9" width="26" height="18" rx="3" />
                            <line x1="-5" y1="-9" x2="-5" y2="9" />
                            <line x1="5" y1="-9" x2="5" y2="9" />
                          </g>
                        )}
                        {st.id === 'database' && (
                          <g fill="none" stroke={isCur ? stAccent : ink} strokeWidth="2" opacity={isCur ? 1 : 0.65}>
                            <ellipse cx="0" cy="-9" rx="12" ry="4.5" />
                            <path d="M-12 -9 V9 C-12 12 12 12 12 9 V-9" />
                            <path d="M-12 0 C-12 3 12 3 12 0" />
                          </g>
                        )}
                        {st.id === 'telemetry' && (
                          <path
                            d="M-14 3 L-6 3 L-2 -9 L4 9 L8 -2 L14 -2"
                            fill="none"
                            stroke={isCur ? stAccent : ink}
                            strokeWidth="2.2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            opacity={isCur ? 1 : 0.65}
                          />
                        )}

                        <text
                          x="0"
                          y="64"
                          textAnchor="middle"
                          fontSize="16"
                          fontFamily="Inter, sans-serif"
                          fontWeight={isCur ? '700' : '500'}
                          fill={isCur ? ink : '#71717a'}
                        >
                          {st.title}
                        </text>
                        <text
                          x="0"
                          y="84"
                          textAnchor="middle"
                          fontSize="12"
                          fontFamily="JetBrains Mono, monospace"
                          fill="#a1a1aa"
                        >
                          {st.sublabel}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>

              {/* Single Calm Sentence + Link to Standalone Site */}
              <div className="mt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-zinc-900/6 dark:border-white/8 bg-white dark:bg-[#151820] px-6 py-4">
                <p className="text-[15.5px] text-zinc-700 dark:text-zinc-300 leading-relaxed">
                  {currentStep.caption}
                </p>
                <a
                  href={getSiteUrl(currentSite)}
                  onClick={(e) => handleNav(e, currentSite)}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold shrink-0 hover:underline"
                  style={{ color: activeAccent }}
                >
                  <span data-no-translate="true">{currentSite.domain}</span>
                  <ArrowUpRight className="h-4 w-4" />
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Bespoke Collectible Poster Gallery of All 11 Standalone Websites */}
      <section id="catalog" className="mx-auto max-w-5xl px-4 sm:px-6 py-16 sm:py-20">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div>
            <div className="font-mono text-xs uppercase tracking-[0.14em] text-zinc-400 mb-2">
              11 Standalone Websites
            </div>
            <h2 className="font-site-heading text-3xl sm:text-4xl text-zinc-950 dark:text-white">
              Pick any topic to explore
            </h2>
          </div>

          <div className="flex flex-wrap gap-2">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition cursor-pointer ${
                  category === cat
                    ? 'bg-zinc-950 dark:bg-white text-white dark:text-zinc-950'
                    : 'text-zinc-500 dark:text-zinc-400 hover:bg-zinc-900/5 dark:hover:bg-white/5 hover:text-zinc-950 dark:hover:text-white'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Distinct Book/Website Cover Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredSites.map((item) => {
            const itemId = SITE_IDENTITIES[item.slug];
            const itemAccent = isDark ? item.accentLight : item.accent;
            return (
              <a
                key={item.slug}
                href={getSiteUrl(item)}
                onClick={(e) => handleNav(e, item)}
                className="group flex flex-col overflow-hidden rounded-[24px] award-surface transition-all duration-300 hover:-translate-y-1"
              >
                {/* Bespoke Illustrated Poster Cover */}
                <div
                  className="relative h-40 px-6 py-5 flex items-center justify-center border-b border-zinc-900/5 dark:border-white/5"
                  style={{
                    backgroundColor: isDark ? itemId.posterBgDark : itemId.posterBgLight,
                  }}
                >
                  <div className="w-52 h-28 transition-transform duration-300 group-hover:scale-105">
                    <SitePosterArtwork slug={item.slug} accent={itemAccent} isDark={isDark} />
                  </div>
                  <span
                    data-no-translate="true"
                    className="absolute top-3.5 right-4 font-mono text-[11px] font-medium opacity-75"
                    style={{ color: itemAccent }}
                  >
                    {item.domain}
                  </span>
                </div>

                {/* Calm Editorial Metadata */}
                <div className="flex-1 flex flex-col justify-between p-6">
                  <div>
                    <h3
                      className="text-[26px] font-semibold text-zinc-950 dark:text-white tracking-tight leading-tight"
                      style={{ fontFamily: itemId.headingFont }}
                      data-no-translate="true"
                    >
                      {item.name}
                    </h3>
                    <p className="mt-2.5 text-[16px] leading-[1.52] text-zinc-600 dark:text-zinc-400">
                      {itemId.simpleHook}
                    </p>
                  </div>

                  <div className="mt-5 pt-4 border-t border-zinc-900/6 dark:border-white/6 flex items-center justify-between text-xs font-medium">
                    <span className="text-zinc-400">{`${item.labCount} interactive labs`}</span>
                    <span
                      className="inline-flex items-center gap-1 transition-transform group-hover:translate-x-0.5"
                      style={{ color: itemAccent }}
                    >
                      Open Site
                      <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </div>
              </a>
            );
          })}
        </div>
      </section>

      {/* Simple Reading Paths */}
      <section className="mx-auto max-w-5xl px-4 sm:px-6 pb-8">
        <div className="rounded-[28px] award-surface p-7 sm:p-10">
          <h2 className="font-site-heading text-2xl sm:text-3xl text-zinc-950 dark:text-white mb-7">
            Suggested learning paths
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {TRACKS.map((track) => (
              <div key={track.title}>
                <h3 className="text-sm font-semibold text-zinc-950 dark:text-white mb-3">
                  {track.title}
                </h3>
                <ol className="space-y-2">
                  {track.slugs.map((slug, idx) => {
                    const target = SITES[slug];
                    return (
                      <li key={slug}>
                        <a
                          href={getSiteUrl(target)}
                          onClick={(e) => handleNav(e, target)}
                          className="flex items-center justify-between rounded-xl border border-zinc-900/8 dark:border-white/8 bg-[var(--bg-canvas)] px-3.5 py-2.5 text-xs font-medium text-zinc-800 dark:text-zinc-200 hover:border-zinc-900/25 dark:hover:border-white/25 transition"
                        >
                          <span className="flex items-center gap-2.5">
                            <span className="font-mono text-zinc-400">{`0${idx + 1}`}</span>
                            <span data-no-translate="true">{target.name}</span>
                          </span>
                          <span className="font-mono text-[11px] text-zinc-400" data-no-translate="true">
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
