import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  ChevronDown,
  Clock,
  ExternalLink,
  Grid2x2,
  Menu,
  Moon,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import {
  SITE_LIST,
  type ChapterMeta,
  type Difficulty,
  type SiteConfig,
} from '../data/sites';
import { getSiteUrl, isExternalSiteLink } from '../utils/siteRouting';
import { useTheme } from '../utils/theme';
import { OneUptimeLogo, SiteIcon, UnpackMark } from './Brand';

export function SiteLayout({
  site,
  chapters,
  heroVisual,
  onNavigateSite,
  children,
}: {
  site: SiteConfig;
  chapters?: ChapterMeta[];
  heroVisual?: React.ReactNode;
  onNavigateSite?: (slug: SiteConfig['slug']) => void;
  children: React.ReactNode;
}) {
  const { theme, toggleTheme } = useTheme();
  const [scrollProgress, setScrollProgress] = useState(0);
  const [activeChapter, setActiveChapter] = useState<string>(chapters?.[0]?.id ?? '');
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Set CSS accent custom properties & document title dynamically
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--accent', theme === 'dark' ? site.accentLight : site.accent);
    root.style.setProperty('--accent-bright', site.accentLight);
    root.style.setProperty('--accent-soft', site.accentSoft);
    root.style.setProperty('--accent-border', site.accentBorder);
    document.title = site.seoTitle;
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) {
      metaDesc.setAttribute('content', site.seoDescription);
    }
  }, [site, theme]);

  // Reading progress bar
  useEffect(() => {
    const onScroll = () => {
      const scrollTop = window.scrollY;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      setScrollProgress(docHeight > 0 ? Math.min(100, Math.max(0, (scrollTop / docHeight) * 100)) : 0);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Scroll spy for chapters
  useEffect(() => {
    if (!chapters || chapters.length === 0) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]?.target.id) {
          setActiveChapter(visible[0].target.id);
        }
      },
      { rootMargin: '-18% 0px -65% 0px', threshold: 0.05 },
    );

    for (const ch of chapters) {
      const el = document.getElementById(ch.id);
      if (el) observer.observe(el);
    }
    return () => observer.disconnect();
  }, [chapters]);

  const handleSiteClick = (e: React.MouseEvent, target: SiteConfig) => {
    setSwitcherOpen(false);
    setMobileMenuOpen(false);
    if (!isExternalSiteLink(target) && onNavigateSite) {
      e.preventDefault();
      onNavigateSite(target.slug);
    }
  };

  const groupedChapters: Record<Difficulty, ChapterMeta[]> = {
    Beginner: (chapters ?? []).filter((c) => c.difficulty === 'Beginner'),
    Intermediate: (chapters ?? []).filter((c) => c.difficulty === 'Intermediate'),
    Advanced: (chapters ?? []).filter((c) => c.difficulty === 'Advanced'),
  };

  const isHub = site.slug === 'hub';

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Top Sticky Navbar */}
      <header className="sticky top-0 z-50 border-b border-zinc-200/80 dark:border-slate-800/80 bg-white/85 dark:bg-[#090d16]/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
          {/* Brand Lockup: Unpack<Topic> + by OneUptime */}
          <div className="flex items-center gap-3 min-w-0">
            <a
              href={getSiteUrl(site)}
              onClick={(e) => {
                if (!isExternalSiteLink(site)) {
                  e.preventDefault();
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }
              }}
              className="flex items-center gap-2.5 group shrink-0"
            >
              <UnpackMark accent={theme === 'dark' ? site.accentLight : site.accent} className="h-8 w-8 transition-transform group-hover:scale-105" />
              <div className="flex flex-col">
                <span className="font-display text-base sm:text-lg font-extrabold tracking-tight leading-none text-slate-900 dark:text-white">
                  Unpack
                  <span style={{ color: 'var(--accent)' }}>
                    {site.slug === 'hub' ? 'Dev' : site.shortTitle}
                  </span>
                </span>
                <span className="font-mono text-[10px] text-slate-400 dark:text-slate-500 leading-tight mt-0.5 hidden sm:inline">
                  {site.domain}
                </span>
              </div>
            </a>

            <span className="hidden md:inline-block h-5 w-px bg-zinc-200 dark:bg-slate-800" />

            <a
              href="https://oneuptime.com?ref=unpack-header"
              target="_blank"
              rel="noreferrer"
              className="hidden md:inline-flex items-center gap-1.5 rounded-full border border-zinc-200/90 dark:border-slate-800 bg-zinc-50/90 dark:bg-slate-900/90 px-2.5 py-1 text-[11px] font-medium text-slate-500 dark:text-slate-400 hover:border-emerald-500/40 hover:text-slate-900 dark:hover:text-white transition"
            >
              <span>by</span>
              <OneUptimeLogo className="h-3.5 w-auto" />
            </a>
          </div>

          {/* Right Controls */}
          <div className="flex items-center gap-2">
            {/* All Unpack Domains Switcher */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setSwitcherOpen((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 dark:border-slate-800 bg-zinc-50 dark:bg-slate-900 px-3 py-1.5 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-zinc-100 dark:hover:bg-slate-800 transition cursor-pointer"
              >
                <Grid2x2 className="h-3.5 w-3.5" style={{ color: 'var(--accent)' }} />
                <span className="hidden sm:inline">All 12 Guides</span>
                <span className="sm:hidden">Guides</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 text-slate-400 transition-transform ${
                    switcherOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              <AnimatePresence>
                {switcherOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-40"
                      onClick={() => setSwitcherOpen(false)}
                    />
                    <motion.div
                      initial={{ opacity: 0, y: 8, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 6, scale: 0.98 }}
                      transition={{ duration: 0.16 }}
                      className="absolute right-0 mt-2 z-50 w-[330px] sm:w-[560px] rounded-2xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-3 shadow-2xl"
                    >
                      <div className="flex items-center justify-between px-2 pb-2.5 mb-2 border-b border-zinc-100 dark:border-slate-800">
                        <div>
                          <div className="text-xs font-bold text-slate-900 dark:text-white">
                            The Unpack Series
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">
                            Free interactive engineering guides by OneUptime
                          </div>
                        </div>
                        <a
                          href={getSiteUrl(SITE_LIST[0])}
                          onClick={(e) => handleSiteClick(e, SITE_LIST[0])}
                          className="text-xs font-semibold hover:underline flex items-center gap-1"
                          style={{ color: 'var(--accent)' }}
                        >
                          unpackdev.com
                          <ArrowRight className="h-3 w-3" />
                        </a>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-[65vh] overflow-y-auto">
                        {SITE_LIST.map((item) => {
                          const active = item.slug === site.slug;
                          return (
                            <a
                              key={item.slug}
                              href={getSiteUrl(item)}
                              onClick={(e) => handleSiteClick(e, item)}
                              className={`flex items-center gap-3 rounded-xl p-2.5 transition border ${
                                active
                                  ? 'border-zinc-300 dark:border-slate-700 bg-zinc-100/90 dark:bg-slate-900'
                                  : 'border-transparent hover:bg-zinc-50 dark:hover:bg-slate-900/70'
                              }`}
                            >
                              <div
                                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
                                style={{
                                  backgroundColor: item.accentSoft,
                                  color: theme === 'dark' ? item.accentLight : item.accent,
                                }}
                              >
                                <SiteIcon name={item.iconName} className="h-4 w-4" />
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center justify-between gap-1">
                                  <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                                    {item.name}
                                  </span>
                                  {active && (
                                    <span className="text-[9.5px] font-mono font-bold uppercase px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                                      Here
                                    </span>
                                  )}
                                </div>
                                <div className="font-mono text-[10.5px] text-slate-500 dark:text-slate-400 truncate">
                                  {item.domain}
                                </div>
                              </div>
                            </a>
                          );
                        })}
                      </div>
                    </motion.div>
                  </>
                )}
              </AnimatePresence>
            </div>

            {/* Theme Toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle color theme"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-zinc-200 dark:border-slate-800 bg-zinc-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-zinc-100 dark:hover:bg-slate-800 transition cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            {/* Try OneUptime Pill */}
            <a
              href={site.oneUptimeCta.primaryHref}
              target="_blank"
              rel="noreferrer"
              className="hidden lg:inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold text-white shadow-sm transition hover:opacity-95"
              style={{
                background: `linear-gradient(135deg, ${site.gradientFrom}, ${site.gradientTo})`,
              }}
            >
              Try OneUptime
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>

            {/* Mobile Chapters Drawer Trigger */}
            {chapters && chapters.length > 0 && (
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open chapters"
                className="lg:hidden flex h-9 w-9 items-center justify-center rounded-xl border border-zinc-200 dark:border-slate-800 bg-zinc-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                <Menu className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {/* Reading Progress Bar */}
        {!isHub && (
          <div className="h-[2.5px] w-full bg-zinc-100 dark:bg-slate-900 overflow-hidden">
            <div
              className="h-full transition-[width] duration-150"
              style={{
                width: `${scrollProgress}%`,
                background: `linear-gradient(90deg, ${site.gradientFrom}, ${site.gradientTo})`,
              }}
            />
          </div>
        )}
      </header>

      {/* Mobile Chapter Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && chapters && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/50 backdrop-blur-xs"
              onClick={() => setMobileMenuOpen(false)}
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 300 }}
              className="relative h-full w-80 max-w-[85vw] bg-white dark:bg-slate-950 p-5 overflow-y-auto shadow-2xl"
            >
              <div className="flex items-center justify-between mb-5">
                <div className="font-display font-bold text-slate-900 dark:text-white">
                  {site.name} Chapters
                </div>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-zinc-100 dark:hover:bg-slate-800"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <ChapterNavList
                groupedChapters={groupedChapters}
                activeChapter={activeChapter}
                onSelect={() => setMobileMenuOpen(false)}
              />
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Hero Section (for Topic Sites; Hub renders its own custom hero) */}
      {!isHub && (
        <section className="relative overflow-hidden border-b border-zinc-200/80 dark:border-slate-800/80 bg-white dark:bg-[#0b1120]">
          {/* Ambient soft gradient orb */}
          <div
            className="pointer-events-none absolute -top-40 left-1/2 -translate-x-1/2 h-[420px] w-[780px] rounded-full opacity-18 dark:opacity-20 blur-3xl"
            style={{
              background: `radial-gradient(circle, ${site.gradientFrom}, ${site.gradientTo}, transparent 70%)`,
            }}
          />

          <div className="relative mx-auto max-w-7xl px-4 sm:px-6 py-12 sm:py-16">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
              <div className={heroVisual ? 'lg:col-span-7' : 'lg:col-span-10'}>
                <div className="flex flex-wrap items-center gap-2.5 mb-5">
                  <span
                    className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold"
                    style={{
                      backgroundColor: site.accentSoft,
                      borderColor: site.accentBorder,
                      color: theme === 'dark' ? site.accentLight : site.accent,
                    }}
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    Beginner → Intermediate → Advanced
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200 dark:border-slate-800 bg-zinc-50 dark:bg-slate-900 px-3 py-1 text-xs font-medium text-slate-600 dark:text-slate-300">
                    <Clock className="h-3.5 w-3.5" />
                    ~{site.estimatedMinutes} min · {site.labCount} Interactive Labs
                  </span>
                </div>

                <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.4rem] font-extrabold tracking-tight text-slate-900 dark:text-white leading-[1.08]">
                  Unpack{' '}
                  <span
                    className="bg-clip-text text-transparent"
                    style={{
                      backgroundImage: `linear-gradient(135deg, ${site.gradientFrom}, ${site.gradientTo})`,
                    }}
                  >
                    {site.topic}
                  </span>
                </h1>

                <p className="mt-4 text-lg sm:text-xl text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
                  {site.description}
                </p>

                <div className="mt-6 flex flex-wrap items-center gap-3">
                  {chapters && chapters[0] && (
                    <a
                      href={`#${chapters[0].id}`}
                      className="inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-bold text-white shadow-md transition hover:scale-[1.01] hover:opacity-95"
                      style={{
                        background: `linear-gradient(135deg, ${site.gradientFrom}, ${site.gradientTo})`,
                      }}
                    >
                      Start Learning
                      <ArrowRight className="h-4 w-4" />
                    </a>
                  )}
                  <a
                    href="#all-unpack-sites"
                    className="inline-flex items-center gap-2 rounded-xl border border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-3 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-zinc-50 dark:hover:bg-slate-800 transition"
                  >
                    Explore All 12 Unpack Guides
                  </a>
                </div>

                {/* Mobile & Desktop "by OneUptime" Attribution Pill */}
                <div className="mt-7 flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                  <span>Open-source interactive guide created by</span>
                  <a
                    href="https://oneuptime.com?ref=unpack-hero"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center rounded-lg border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-2.5 py-1 hover:border-emerald-500/40 transition"
                  >
                    <OneUptimeLogo className="h-4 w-auto" />
                  </a>
                  {site.aliases && site.aliases.length > 0 && (
                    <span className="font-mono text-[11px] text-slate-400">
                      Also reachable at {site.aliases.join(', ')}
                    </span>
                  )}
                </div>
              </div>

              {heroVisual && <div className="lg:col-span-5">{heroVisual}</div>}
            </div>
          </div>
        </section>
      )}

      {/* Main Content Area */}
      <main className="flex-1">
        {isHub ? (
          children
        ) : (
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
              {/* Sticky Desktop Left Chapter Rail */}
              {chapters && chapters.length > 0 && (
                <aside className="hidden lg:block lg:col-span-3 pt-10">
                  <div className="sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto pr-2 pb-10">
                    <div className="mb-4 flex items-center justify-between">
                      <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        Curriculum
                      </span>
                      <span className="font-mono text-[11px] text-slate-400">
                        {Math.round(scrollProgress)}% read
                      </span>
                    </div>
                    <ChapterNavList
                      groupedChapters={groupedChapters}
                      activeChapter={activeChapter}
                    />

                    {/* Subtle OneUptime Sidebar Card */}
                    <div className="mt-8 rounded-2xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 p-4">
                      <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-2">
                        Made by
                      </div>
                      <a
                        href="https://oneuptime.com?ref=unpack-sidebar"
                        target="_blank"
                        rel="noreferrer"
                        className="inline-block mb-2.5"
                      >
                        <OneUptimeLogo className="h-4 w-auto" />
                      </a>
                      <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400 mb-3">
                        Open-source monitoring, OpenTelemetry observability, incidents & status pages.
                      </p>
                      <a
                        href={site.oneUptimeCta.primaryHref}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-bold hover:underline"
                        style={{ color: 'var(--accent)' }}
                      >
                        Try free on Cloud
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </a>
                    </div>
                  </div>
                </aside>
              )}

              {/* Chapters Column */}
              <article className={chapters && chapters.length > 0 ? 'lg:col-span-9 min-w-0' : 'lg:col-span-12'}>
                {children}
              </article>
            </div>
          </div>
        )}

        {/* Contextual OneUptime Banner */}
        <section className="mx-auto max-w-7xl px-4 sm:px-6 pt-10 pb-8">
          <div className="relative overflow-hidden rounded-3xl border border-slate-800 bg-[#0b1120] p-7 sm:p-10 text-white shadow-2xl">
            <div
              className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full opacity-25 blur-3xl"
              style={{
                background: `radial-gradient(circle, ${site.gradientFrom}, #7ed957, transparent 70%)`,
              }}
            />
            <div className="relative flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
              <div className="max-w-2xl">
                <div className="inline-flex items-center gap-2.5 mb-4">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Built & Maintained by
                  </span>
                  <OneUptimeLogo variant="dark" className="h-5 w-auto" />
                </div>
                <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                  {site.oneUptimeCta.headline}
                </h2>
                <p className="mt-2.5 text-sm sm:text-base text-slate-300 leading-relaxed">
                  {site.oneUptimeCta.body}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <a
                  href={site.oneUptimeCta.primaryHref}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#7ed957] px-5 py-3 text-sm font-extrabold text-slate-950 hover:bg-[#8ee268] transition shadow-lg"
                >
                  {site.oneUptimeCta.primaryLabel}
                  <ArrowUpRight className="h-4 w-4" />
                </a>
                <a
                  href={site.oneUptimeCta.secondaryHref}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900/90 px-4 py-3 text-sm font-semibold text-slate-200 hover:bg-slate-800 transition"
                >
                  <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path d="M12 0.5C5.37 0.5 0 5.87 0 12.5c0 5.3 3.438 9.8 8.205 11.387.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61-.546-1.387-1.333-1.756-1.333-1.756-1.09-.745.083-.73.083-.73 1.205.085 1.84 1.237 1.84 1.237 1.07 1.835 2.807 1.305 3.492.998.108-.776.418-1.305.762-1.605-2.665-.305-5.467-1.332-5.467-5.93 0-1.31.468-2.38 1.236-3.22-.124-.303-.536-1.524.117-3.176 0 0 1.008-.322 3.3 1.23a11.5 11.5 0 0 1 3.004-.404c1.02.005 2.047.138 3.006.404 2.29-1.552 3.297-1.23 3.297-1.23.655 1.653.243 2.874.12 3.176.77.84 1.235 1.91 1.235 3.22 0 4.61-2.807 5.624-5.48 5.92.43.372.823 1.102.823 2.222 0 1.606-.014 2.9-.014 3.293 0 .322.216.694.825.576C20.565 22.295 24 17.798 24 12.5 24 5.87 18.627 0.5 12 0.5Z" />
                  </svg>
                  {site.oneUptimeCta.secondaryLabel}
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* Cross-Linking Directory: ALL Unpack Domains */}
        <section
          id="all-unpack-sites"
          className="border-t border-zinc-200/80 dark:border-slate-800/80 bg-zinc-50/70 dark:bg-[#070a12] py-14"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
              <div>
                <div className="font-mono text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 mb-1.5">
                  The Unpack Network
                </div>
                <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
                  Explore all 12 interactive Unpack guides
                </h2>
                <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
                  Every guide is free, visual, interactive, and goes from first principles to production.
                </p>
              </div>
              <a
                href={getSiteUrl(SITE_LIST[0])}
                onClick={(e) => handleSiteClick(e, SITE_LIST[0])}
                className="inline-flex items-center gap-1.5 text-sm font-bold hover:underline shrink-0"
                style={{ color: 'var(--accent)' }}
              >
                Visit unpackdev.com Hub
                <ArrowRight className="h-4 w-4" />
              </a>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
              {SITE_LIST.map((item) => {
                const isCurrent = item.slug === site.slug;
                return (
                  <a
                    key={item.slug}
                    href={getSiteUrl(item)}
                    onClick={(e) => handleSiteClick(e, item)}
                    className={`group relative flex flex-col justify-between rounded-2xl border p-4 transition-all ${
                      isCurrent
                        ? 'border-emerald-500/50 bg-white dark:bg-slate-900 ring-2 ring-emerald-500/20'
                        : 'border-zinc-200/90 dark:border-slate-800 bg-white dark:bg-slate-900/70 hover:-translate-y-0.5 hover:border-zinc-300 dark:hover:border-slate-700 hover:shadow-md'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <div
                          className="flex h-9 w-9 items-center justify-center rounded-xl"
                          style={{
                            backgroundColor: item.accentSoft,
                            color: theme === 'dark' ? item.accentLight : item.accent,
                          }}
                        >
                          <SiteIcon name={item.iconName} className="h-4 w-4" />
                        </div>
                        {isCurrent ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                            <CheckCircle2 className="h-3 w-3" />
                            Viewing
                          </span>
                        ) : (
                          <ExternalLink className="h-3.5 w-3.5 text-slate-400 opacity-0 group-hover:opacity-100 transition" />
                        )}
                      </div>
                      <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                        {item.name}
                      </h3>
                      <div className="font-mono text-[11px] font-medium text-slate-400 dark:text-slate-500 mt-0.5">
                        {item.domain}
                        {item.aliases && item.aliases.length > 0 ? ` · ${item.aliases[0]}` : ''}
                      </div>
                      <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400 line-clamp-2">
                        {item.tagline}
                      </p>
                    </div>
                    <div className="mt-3 pt-2.5 border-t border-zinc-100 dark:border-slate-800/80 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                      <span>{item.labCount} interactive labs</span>
                      <span
                        className="font-semibold group-hover:translate-x-0.5 transition-transform"
                        style={{ color: theme === 'dark' ? item.accentLight : item.accent }}
                      >
                        Unpack →
                      </span>
                    </div>
                  </a>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-zinc-200/80 dark:border-slate-800/80 bg-white dark:bg-[#090d16] py-8">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <UnpackMark accent={theme === 'dark' ? site.accentLight : site.accent} className="h-6 w-6" />
            <span className="font-display text-sm font-bold text-slate-900 dark:text-white">
              {site.name}
            </span>
            <span className="text-xs text-slate-400">by</span>
            <a href="https://oneuptime.com?ref=unpack-footer" target="_blank" rel="noreferrer">
              <OneUptimeLogo className="h-4 w-auto" />
            </a>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
            <a
              href="https://github.com/OneUptime/unpack"
              target="_blank"
              rel="noreferrer"
              className="hover:text-slate-900 dark:hover:text-white transition"
            >
              GitHub (Apache 2.0)
            </a>
            <a
              href="https://oneuptime.com"
              target="_blank"
              rel="noreferrer"
              className="hover:text-slate-900 dark:hover:text-white transition"
            >
              OneUptime
            </a>
            <span>Independent open-source educational resource. All product trademarks belong to their respective owners.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

function ChapterNavList({
  groupedChapters,
  activeChapter,
  onSelect,
}: {
  groupedChapters: Record<Difficulty, ChapterMeta[]>;
  activeChapter: string;
  onSelect?: () => void;
}) {
  const levels: Difficulty[] = ['Beginner', 'Intermediate', 'Advanced'];

  return (
    <nav className="space-y-5" aria-label="Chapters">
      {levels.map((level) => {
        const items = groupedChapters[level];
        if (!items || items.length === 0) return null;
        return (
          <div key={level}>
            <div className="mb-2 flex items-center gap-1.5 px-2">
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  level === 'Beginner'
                    ? 'bg-emerald-500'
                    : level === 'Intermediate'
                      ? 'bg-amber-500'
                      : 'bg-violet-500'
                }`}
              />
              <span className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {level}
              </span>
            </div>
            <ul className="space-y-1">
              {items.map((ch) => {
                const isActive = ch.id === activeChapter;
                return (
                  <li key={ch.id}>
                    <a
                      href={`#${ch.id}`}
                      onClick={onSelect}
                      className={`group flex items-start gap-2.5 rounded-xl px-2.5 py-2 text-xs leading-snug transition ${
                        isActive
                          ? 'font-bold text-slate-900 dark:text-white bg-zinc-100 dark:bg-slate-800/90'
                          : 'font-medium text-slate-600 dark:text-slate-400 hover:bg-zinc-100/70 dark:hover:bg-slate-900 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      <span
                        className="font-mono text-[10.5px] mt-0.5 shrink-0"
                        style={isActive ? { color: 'var(--accent)' } : undefined}
                      >
                        {ch.number}
                      </span>
                      <span>{ch.title}</span>
                    </a>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </nav>
  );
}
