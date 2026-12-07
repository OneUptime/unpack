import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  ExternalLink,
  FlaskConical,
  Globe,
  Grid2x2,
  Menu,
  Moon,
  Sun,
  X,
} from 'lucide-react';
import {
  SITE_LIST,
  type ChapterMeta,
  type Difficulty,
  type SiteConfig,
} from '../data/sites';
import { LOCALES, useI18n } from '../i18n';
import { getSiteUrl, isExternalSiteLink } from '../utils/siteRouting';
import { useTheme } from '../utils/theme';
import { OneUptimeLogo, SiteIcon, UnpackMark } from './Brand';
import { GuideViewContext } from './LearningBlocks';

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
  const { locale, localeInfo, isLoading: isLocaleLoading, setLocale, t } = useI18n();
  const [scrollProgress, setScrollProgress] = useState(0);
  const [activeChapter, setActiveChapter] = useState<string>(chapters?.[0]?.id ?? '');
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [levelFilter, setLevelFilter] = useState<'All' | Difficulty>('All');
  const [labsOnly, setLabsOnly] = useState(false);

  // Sync CSS accent variables & localized SEO title/description
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--accent', theme === 'dark' ? site.accentLight : site.accent);
    root.style.setProperty('--accent-bright', site.accentLight);
    root.style.setProperty('--accent-soft', site.accentSoft);
    root.style.setProperty('--accent-border', site.accentBorder);
    document.title = t(site.seoTitle);
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) {
      metaDesc.setAttribute('content', t(site.seoDescription));
    }
  }, [site, theme, t, locale]);

  // Reset filters when switching sites
  useEffect(() => {
    setLevelFilter('All');
    setLabsOnly(false);
  }, [site.slug]);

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

  // Scroll spy for visible chapters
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
      { rootMargin: '-20% 0px -65% 0px', threshold: 0.05 },
    );

    for (const ch of chapters) {
      const el = document.getElementById(ch.id);
      if (el) observer.observe(el);
    }
    return () => observer.disconnect();
  }, [chapters, levelFilter, labsOnly]);

  const handleSiteClick = (e: React.MouseEvent, target: SiteConfig) => {
    setSwitcherOpen(false);
    setLangOpen(false);
    setMobileMenuOpen(false);
    if (!isExternalSiteLink(target) && onNavigateSite) {
      e.preventDefault();
      onNavigateSite(target.slug);
    }
  };

  const visibleChapters = (chapters ?? []).filter(
    (c) => levelFilter === 'All' || c.difficulty === levelFilter,
  );

  const groupedChapters: Record<Difficulty, ChapterMeta[]> = {
    Beginner: visibleChapters.filter((c) => c.difficulty === 'Beginner'),
    Intermediate: visibleChapters.filter((c) => c.difficulty === 'Intermediate'),
    Advanced: visibleChapters.filter((c) => c.difficulty === 'Advanced'),
  };

  const isHub = site.slug === 'hub';
  const accentColor = theme === 'dark' ? site.accentLight : site.accent;

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Calm, Posh Sticky Top Bar */}
      <header className="sticky top-0 z-50 border-b border-zinc-200/80 dark:border-slate-800/80 bg-white/88 dark:bg-[#090c12]/88 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
          {/* Brand Lockup */}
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
              <UnpackMark accent={accentColor} className="h-8 w-8 transition-transform group-hover:scale-105" />
              <div className="flex flex-col" data-no-translate="true">
                <span className="font-display text-[17px] font-extrabold tracking-tight leading-none text-slate-950 dark:text-white">
                  Unpack
                  <span style={{ color: accentColor }}>
                    {site.slug === 'hub' ? 'Dev' : site.shortTitle}
                  </span>
                </span>
                <span className="font-mono text-[10px] text-slate-400 dark:text-slate-500 leading-tight mt-0.5 hidden sm:inline">
                  {site.domain}
                </span>
              </div>
            </a>

            <span className="hidden md:inline-block h-4 w-px bg-zinc-200 dark:bg-slate-800" />

            <a
              href="https://oneuptime.com?ref=unpack-header"
              target="_blank"
              rel="noreferrer"
              className="hidden md:inline-flex items-center gap-1.5 rounded-full border border-zinc-200/80 dark:border-slate-800 bg-zinc-50/70 dark:bg-slate-900/70 px-2.5 py-1 text-[11px] font-medium text-slate-500 dark:text-slate-400 hover:border-zinc-300 dark:hover:border-slate-700 hover:text-slate-900 dark:hover:text-white transition"
            >
              <span>by</span>
              <OneUptimeLogo className="h-3.5 w-auto" />
            </a>
          </div>

          {/* Minimal Right Controls */}
          <div className="flex items-center gap-2">
            {/* All 12 Guides Switcher */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setSwitcherOpen((v) => !v);
                  setLangOpen(false);
                }}
                className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-zinc-300 dark:hover:border-slate-700 hover:bg-zinc-50 dark:hover:bg-slate-800 transition cursor-pointer shadow-2xs"
              >
                <Grid2x2 className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
                <span className="hidden sm:inline">All Sites</span>
                <span className="sm:hidden">Sites</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 text-slate-400 transition-transform ${
                    switcherOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              <AnimatePresence>
                {switcherOpen && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setSwitcherOpen(false)} />
                    <motion.div
                      initial={{ opacity: 0, y: 8, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 6, scale: 0.98 }}
                      transition={{ duration: 0.15 }}
                      className="absolute right-0 mt-2.5 z-50 w-[330px] sm:w-[560px] rounded-2xl border border-zinc-200/90 dark:border-slate-800 bg-white dark:bg-[#111622] p-3 shadow-2xl"
                    >
                      <div className="flex items-center justify-between px-2.5 pb-2.5 mb-2 border-b border-zinc-100 dark:border-slate-800">
                        <div>
                          <div className="text-xs font-bold text-slate-950 dark:text-white">
                            The Unpack Series
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">
                            Free interactive engineering guides by OneUptime
                          </div>
                        </div>
                        <a
                          href={getSiteUrl(SITE_LIST[0])}
                          onClick={(e) => handleSiteClick(e, SITE_LIST[0])}
                          data-no-translate="true"
                          className="text-xs font-semibold text-slate-900 dark:text-white hover:underline flex items-center gap-1"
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
                                  ? 'border-zinc-300 dark:border-slate-700 bg-zinc-50 dark:bg-slate-800/80'
                                  : 'border-transparent hover:bg-zinc-50/90 dark:hover:bg-slate-900/70'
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
                              <div className="min-w-0 flex-1" data-no-translate="true">
                                <div className="flex items-center justify-between gap-1">
                                  <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                                    {item.name}
                                  </span>
                                  {active && (
                                    <span className="text-[9.5px] font-mono font-bold uppercase px-1.5 py-0.5 rounded-full bg-zinc-200/80 dark:bg-slate-700 text-slate-700 dark:text-slate-200">
                                      Here
                                    </span>
                                  )}
                                </div>
                                <div className="font-mono text-[10.5px] text-slate-400 dark:text-slate-500 truncate">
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

            {/* Language Switcher */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setLangOpen((v) => !v);
                  setSwitcherOpen(false);
                }}
                aria-label="Choose language"
                data-no-translate="true"
                className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-zinc-300 dark:hover:border-slate-700 hover:bg-zinc-50 dark:hover:bg-slate-800 transition cursor-pointer shadow-2xs"
              >
                <Globe className={`h-3.5 w-3.5 text-slate-500 dark:text-slate-400 ${isLocaleLoading ? 'animate-spin' : ''}`} />
                <span className="font-mono text-[11px]">{localeInfo.shortLabel}</span>
                <ChevronDown
                  className={`h-3 w-3 text-slate-400 transition-transform ${
                    langOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              <AnimatePresence>
                {langOpen && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setLangOpen(false)} />
                    <motion.div
                      initial={{ opacity: 0, y: 8, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 6, scale: 0.98 }}
                      transition={{ duration: 0.14 }}
                      data-no-translate="true"
                      className="absolute right-0 mt-2.5 z-50 w-56 rounded-2xl border border-zinc-200/90 dark:border-slate-800 bg-white dark:bg-[#111622] p-1.5 shadow-2xl"
                    >
                      <div className="px-3 py-1.5 text-[10.5px] font-mono font-bold uppercase tracking-wider text-slate-400">
                        Language ({LOCALES.length})
                      </div>
                      <div className="space-y-0.5">
                        {LOCALES.map((item) => {
                          const isSelected = item.code === locale;
                          return (
                            <button
                              key={item.code}
                              type="button"
                              onClick={() => {
                                setLocale(item.code);
                                setLangOpen(false);
                              }}
                              className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs transition cursor-pointer ${
                                isSelected
                                  ? 'bg-zinc-100 dark:bg-slate-800 font-bold text-slate-950 dark:text-white'
                                  : 'text-slate-700 dark:text-slate-300 hover:bg-zinc-50 dark:hover:bg-slate-900'
                              }`}
                            >
                              <span className="flex items-center gap-2.5">
                                <span className="font-mono text-[10.5px] font-bold text-slate-400 w-5">
                                  {item.shortLabel}
                                </span>
                                <span>{item.nativeName}</span>
                              </span>
                              <span className="flex items-center gap-1.5">
                                {item.dir === 'rtl' && (
                                  <span className="rounded bg-zinc-200/80 dark:bg-slate-700 px-1 py-0.5 font-mono text-[9px] text-slate-500 dark:text-slate-300">
                                    RTL
                                  </span>
                                )}
                                {isSelected && <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />}
                              </span>
                            </button>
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
              className="flex h-8 w-8 items-center justify-center rounded-full border border-zinc-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:border-zinc-300 dark:hover:border-slate-700 hover:bg-zinc-50 dark:hover:bg-slate-800 transition cursor-pointer shadow-2xs"
            >
              {theme === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
            </button>

            {/* Posh Monochrome Primary Action */}
            <a
              href={site.oneUptimeCta.primaryHref}
              target="_blank"
              rel="noreferrer"
              className="hidden lg:inline-flex items-center gap-1.5 rounded-full bg-slate-950 dark:bg-white px-4 py-1.5 text-xs font-semibold text-white dark:text-slate-950 hover:bg-slate-800 dark:hover:bg-slate-200 transition shadow-2xs"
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
                className="lg:hidden flex h-8 w-8 items-center justify-center rounded-full border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                <Menu className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {/* Hairline Reading Progress Bar */}
        {!isHub && (
          <div className="h-[2px] w-full bg-zinc-100 dark:bg-slate-900 overflow-hidden">
            <div
              className="h-full transition-[width] duration-150"
              style={{
                width: `${scrollProgress}%`,
                backgroundColor: accentColor,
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
              className="absolute inset-0 bg-slate-950/35 backdrop-blur-xs"
              onClick={() => setMobileMenuOpen(false)}
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 300 }}
              className="relative h-full w-80 max-w-[85vw] bg-white dark:bg-[#0e131e] p-5 overflow-y-auto shadow-2xl"
            >
              <div className="flex items-center justify-between mb-5">
                <div className="font-display font-bold text-slate-950 dark:text-white" data-no-translate="true">
                  {site.name}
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

      {/* Sunlit Architectural Hero (Topic Sites) */}
      {!isHub && (
        <section className="relative overflow-hidden border-b border-zinc-200/80 dark:border-slate-800/80 bg-white dark:bg-[#0c101a]">
          <div className="pointer-events-none absolute inset-0 bg-hero-grid [mask-image:linear-gradient(to_bottom,white,transparent_90%)]" />

          <div className="relative mx-auto max-w-7xl px-4 sm:px-6 pt-12 pb-10 sm:pt-16 sm:pb-12">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
              <div className={heroVisual ? 'lg:col-span-6' : 'lg:col-span-10'}>
                <div className="inline-flex flex-wrap items-center gap-2 rounded-full border border-zinc-200/90 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 px-3.5 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 shadow-2xs mb-6">
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: accentColor }}
                  />
                  <span>Beginner → Intermediate → Advanced</span>
                  <span className="text-zinc-300 dark:text-slate-700">·</span>
                  <span className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400">
                    <Clock className="h-3 w-3" />
                    ~{site.estimatedMinutes} min · {site.labCount} Interactive Labs
                  </span>
                </div>

                <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.5rem] font-extrabold tracking-tight text-slate-950 dark:text-white leading-[1.06]">
                  Unpack{' '}
                  <span className="relative inline-block">
                    <span>{site.topic}</span>
                    <span
                      className="absolute -bottom-1 left-0 right-0 h-[5px] rounded-full opacity-35"
                      style={{ backgroundColor: accentColor }}
                    />
                  </span>
                </h1>

                <p className="mt-5 text-base sm:text-[18px] text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
                  {site.description}
                </p>

                <div className="mt-7 flex flex-wrap items-center gap-3">
                  {chapters && chapters[0] && (
                    <a
                      href={`#${chapters[0].id}`}
                      onClick={() => setLabsOnly(false)}
                      className="inline-flex items-center gap-2 rounded-full bg-slate-950 dark:bg-white px-6 py-3 text-sm font-semibold text-white dark:text-slate-950 shadow-posh hover:bg-slate-800 dark:hover:bg-slate-200 transition"
                    >
                      Start Learning
                      <ArrowRight className="h-4 w-4" />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setLabsOnly(true);
                      if (chapters?.[0]?.id) {
                        document.getElementById(chapters[0].id)?.scrollIntoView({ behavior: 'smooth' });
                      }
                    }}
                    className="inline-flex items-center gap-2 rounded-full border border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-5 py-3 text-sm font-semibold text-slate-800 dark:text-slate-200 hover:border-zinc-300 dark:hover:border-slate-600 hover:bg-zinc-50 dark:hover:bg-slate-800 transition cursor-pointer shadow-2xs"
                  >
                    <FlaskConical className="h-4 w-4" style={{ color: accentColor }} />
                    Open Interactive Lab Mode
                  </button>
                </div>

                {/* Clean OneUptime Attribution */}
                <div className="mt-8 flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                  <span>Open-source interactive guide created by</span>
                  <a
                    href="https://oneuptime.com?ref=unpack-hero"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center rounded-full border border-zinc-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1 hover:border-zinc-300 dark:hover:border-slate-700 transition shadow-2xs"
                  >
                    <OneUptimeLogo className="h-3.5 w-auto" />
                  </a>
                  {site.aliases && site.aliases.length > 0 && (
                    <span className="font-mono text-[11px] text-slate-400">
                      Also reachable at {site.aliases.join(', ')}
                    </span>
                  )}
                </div>
              </div>

              {/* Elevated Museum-Grade Hero Interactive Showcase */}
              {heroVisual && (
                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4, ease: 'easeOut' }}
                  className="lg:col-span-6"
                >
                  <div className="rounded-3xl border border-zinc-200/90 dark:border-slate-800 bg-zinc-50/70 dark:bg-slate-900/50 p-2.5 sm:p-3 shadow-lab">
                    {heroVisual}
                  </div>
                </motion.div>
              )}
            </div>

            {/* Clean Visual Chapter Roadmap Pills */}
            {chapters && chapters.length > 0 && (
              <div className="no-scrollbar mt-10 pt-6 border-t border-zinc-200/70 dark:border-slate-800/70 flex items-center gap-2 overflow-x-auto pb-1">
                {chapters.map((ch) => (
                  <a
                    key={ch.id}
                    href={`#${ch.id}`}
                    className="group inline-flex items-center gap-2 shrink-0 rounded-full border border-zinc-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/80 px-3.5 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:border-slate-400 dark:hover:border-slate-600 hover:text-slate-950 dark:hover:text-white transition"
                  >
                    <span className="font-mono text-[10.5px] font-bold" style={{ color: accentColor }}>
                      {ch.number}
                    </span>
                    <span className="max-w-[180px] truncate">{ch.title}</span>
                  </a>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* Interactive Workbench Mode & Level Filter Bar (Topic Sites) */}
      {!isHub && chapters && chapters.length > 0 && (
        <div className="sticky top-[66px] z-30 border-b border-zinc-200/80 dark:border-slate-800/80 bg-[#fbfbfd]/92 dark:bg-[#090c12]/92 backdrop-blur-md">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
            {/* Segmented Mode Control: Full Guide vs Labs Only */}
            <div className="inline-flex items-center rounded-full border border-zinc-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-0.5 shadow-2xs">
              <button
                type="button"
                onClick={() => setLabsOnly(false)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  !labsOnly
                    ? 'bg-slate-950 dark:bg-white text-white dark:text-slate-950 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white'
                }`}
              >
                <BookOpen className="h-3.5 w-3.5" />
                Full Guide
              </button>
              <button
                type="button"
                onClick={() => setLabsOnly(true)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  labsOnly
                    ? 'bg-slate-950 dark:bg-white text-white dark:text-slate-950 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white'
                }`}
              >
                <FlaskConical className="h-3.5 w-3.5" />
                <span>{`Labs Only (${site.labCount})`}</span>
              </button>
            </div>

            {/* Level Filter Pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto">
              {(['All', 'Beginner', 'Intermediate', 'Advanced'] as const).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setLevelFilter(lvl)}
                  className={`rounded-full px-3 py-1 text-xs font-semibold transition cursor-pointer ${
                    levelFilter === lvl
                      ? 'bg-zinc-900 dark:bg-slate-100 text-white dark:text-slate-950'
                      : 'text-slate-500 dark:text-slate-400 hover:bg-zinc-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {lvl === 'All' ? 'All Levels' : lvl}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <main className="flex-1">
        {isHub ? (
          children
        ) : (
          <GuideViewContext.Provider value={{ levelFilter, labsOnly }}>
            <div className="mx-auto max-w-7xl px-4 sm:px-6">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
                {/* Sticky Desktop Left Chapter Rail */}
                {chapters && chapters.length > 0 && (
                  <aside className="hidden lg:block lg:col-span-3 pt-12">
                    <div className="sticky top-32 max-h-[calc(100vh-9rem)] overflow-y-auto pr-2 pb-10">
                      <div className="mb-4 flex items-center justify-between px-2">
                        <span className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
                          Curriculum
                        </span>
                        <span className="font-mono text-[11px] font-medium text-slate-400">
                          {Math.round(scrollProgress)}% read
                        </span>
                      </div>
                      <ChapterNavList
                        groupedChapters={groupedChapters}
                        activeChapter={activeChapter}
                      />

                      {/* Clean Posh OneUptime Sidebar Card */}
                      <div className="mt-8 rounded-2xl border border-zinc-200/90 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-4 shadow-2xs">
                        <div className="text-[11px] font-medium text-slate-400 mb-2">Made by</div>
                        <a
                          href="https://oneuptime.com?ref=unpack-sidebar"
                          target="_blank"
                          rel="noreferrer"
                          className="inline-block mb-2.5"
                        >
                          <OneUptimeLogo className="h-4 w-auto" />
                        </a>
                        <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400 mb-3">
                          Open-source monitoring, OpenTelemetry observability, incidents & status pages.
                        </p>
                        <a
                          href={site.oneUptimeCta.primaryHref}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-bold text-slate-950 dark:text-white hover:underline"
                        >
                          Try free on Cloud
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </a>
                      </div>
                    </div>
                  </aside>
                )}

                {/* Chapters Column */}
                <article
                  className={`${chapters && chapters.length > 0 ? 'lg:col-span-9 min-w-0' : 'lg:col-span-12'} ${
                    labsOnly ? 'labs-only-mode' : ''
                  }`}
                >
                  {children}
                </article>
              </div>
            </div>
          </GuideViewContext.Provider>
        )}

        {/* Posh, Clean OneUptime Contextual Card (Light-first & refined!) */}
        <section className="mx-auto max-w-7xl px-4 sm:px-6 pt-12 pb-10">
          <div className="relative overflow-hidden rounded-3xl border border-zinc-200/90 dark:border-slate-800 bg-white dark:bg-[#111622] p-8 sm:p-11 shadow-posh">
            <div className="pointer-events-none absolute inset-0 bg-blueprint-grid opacity-55 [mask-image:linear-gradient(to_left,white,transparent_75%)]" />
            <div className="relative flex flex-col lg:flex-row lg:items-center lg:justify-between gap-7">
              <div className="max-w-2xl">
                <div className="inline-flex items-center gap-2.5 mb-4">
                  <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Built & Maintained by
                  </span>
                  <OneUptimeLogo className="h-5 w-auto" />
                </div>
                <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-950 dark:text-white">
                  {site.oneUptimeCta.headline}
                </h2>
                <p className="mt-3 text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                  {site.oneUptimeCta.body}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <a
                  href={site.oneUptimeCta.primaryHref}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-full bg-slate-950 dark:bg-white px-6 py-3 text-sm font-semibold text-white dark:text-slate-950 hover:bg-slate-800 dark:hover:bg-slate-200 transition shadow-posh"
                >
                  {site.oneUptimeCta.primaryLabel}
                  <ArrowUpRight className="h-4 w-4" />
                </a>
                <a
                  href={site.oneUptimeCta.secondaryHref}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-full border border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-5 py-3 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-zinc-50 dark:hover:bg-slate-800 transition"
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

        {/* Cross-Linking Directory: ALL 12 Unpack Domains */}
        <section
          id="all-unpack-sites"
          className="border-t border-zinc-200/80 dark:border-slate-800/80 bg-[#f7f8fa] dark:bg-[#070a10] py-16"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-9">
              <div>
                <div className="font-mono text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                  The Unpack Network
                </div>
                <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-950 dark:text-white">
                  Explore all 12 Unpack sites
                </h2>
                <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
                  Every guide is free, visual, interactive, and goes from first principles to production.
                </p>
              </div>
              <a
                href={getSiteUrl(SITE_LIST[0])}
                onClick={(e) => handleSiteClick(e, SITE_LIST[0])}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-900 dark:text-white hover:underline shrink-0"
              >
                Visit unpackdev.com Hub
                <ArrowRight className="h-4 w-4" />
              </a>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {SITE_LIST.map((item) => {
                const isCurrent = item.slug === site.slug;
                return (
                  <a
                    key={item.slug}
                    href={getSiteUrl(item)}
                    onClick={(e) => handleSiteClick(e, item)}
                    className={`group relative flex flex-col justify-between rounded-2xl border p-5 transition-all duration-200 ${
                      isCurrent
                        ? 'border-slate-900/25 dark:border-slate-600 bg-white dark:bg-slate-900 shadow-posh ring-1 ring-slate-900/10 dark:ring-slate-500/20'
                        : 'border-zinc-200/90 dark:border-slate-800 bg-white dark:bg-[#111622] hover:-translate-y-0.5 hover:border-zinc-300 dark:hover:border-slate-700 hover:shadow-posh'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-3.5">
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
                          <span className="inline-flex items-center gap-1 rounded-full bg-zinc-100 dark:bg-slate-800 px-2.5 py-0.5 font-mono text-[10px] font-bold text-slate-700 dark:text-slate-300">
                            <CheckCircle2 className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
                            Viewing
                          </span>
                        ) : (
                          <ExternalLink className="h-3.5 w-3.5 text-slate-300 dark:text-slate-600 group-hover:text-slate-600 dark:group-hover:text-slate-300 transition" />
                        )}
                      </div>
                      <h3 className="font-display text-base font-bold text-slate-950 dark:text-white" data-no-translate="true">
                        {item.name}
                      </h3>
                      <div className="font-mono text-[11px] font-medium text-slate-400 dark:text-slate-500 mt-0.5" data-no-translate="true">
                        {item.domain}
                        {item.aliases && item.aliases.length > 0 ? ` · ${item.aliases[0]}` : ''}
                      </div>
                      <p className="mt-2.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400 line-clamp-2">
                        {item.tagline}
                      </p>
                    </div>
                    <div className="mt-4 pt-3 border-t border-zinc-100 dark:border-slate-800/80 flex items-center justify-between text-[11.5px] text-slate-400">
                      <span>{item.labCount} interactive labs</span>
                      <span className="font-semibold text-slate-900 dark:text-white group-hover:translate-x-0.5 transition-transform">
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

      {/* Clean Minimal Footer */}
      <footer className="border-t border-zinc-200/80 dark:border-slate-800/80 bg-white dark:bg-[#090c12] py-8">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <UnpackMark accent={accentColor} className="h-6 w-6" />
            <span className="font-display text-sm font-bold text-slate-950 dark:text-white" data-no-translate="true">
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
              className="hover:text-slate-950 dark:hover:text-white transition"
            >
              GitHub (Apache 2.0)
            </a>
            <a
              href="https://oneuptime.com"
              target="_blank"
              rel="noreferrer"
              className="hover:text-slate-950 dark:hover:text-white transition"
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
            <div className="mb-2 flex items-center gap-1.5 px-2.5">
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  level === 'Beginner'
                    ? 'bg-emerald-500'
                    : level === 'Intermediate'
                      ? 'bg-amber-500'
                      : 'bg-indigo-500'
                }`}
              />
              <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                {level}
              </span>
            </div>
            <ul className="space-y-0.5">
              {items.map((ch) => {
                const isActive = ch.id === activeChapter;
                return (
                  <li key={ch.id}>
                    <a
                      href={`#${ch.id}`}
                      onClick={onSelect}
                      className={`group flex items-start gap-2.5 rounded-xl px-2.5 py-2 text-[12.5px] leading-snug transition ${
                        isActive
                          ? 'font-semibold text-slate-950 dark:text-white bg-white dark:bg-slate-800/90 shadow-2xs ring-1 ring-zinc-200/80 dark:ring-slate-700'
                          : 'font-medium text-slate-500 dark:text-slate-400 hover:bg-zinc-100/70 dark:hover:bg-slate-900 hover:text-slate-900 dark:hover:text-white'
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
