import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronDown,
  Globe,
  Grid2x2,
  Moon,
  Sun,
} from 'lucide-react';
import {
  SITE_LIST,
  type ChapterMeta,
  type Difficulty,
  type SiteConfig,
} from '../data/sites';
import { SITE_IDENTITIES, SitePosterArtwork } from '../data/siteThemes';
import { LOCALES, useI18n } from '../i18n';
import { getSiteUrl, isExternalSiteLink } from '../utils/siteRouting';
import { useTheme } from '../utils/theme';
import { OneUptimeLogo, SiteIcon, UnpackMark } from './Brand';
import { GuideViewContext, type StudioViewMode } from './LearningBlocks';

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

  const [viewMode, setViewMode] = useState<StudioViewMode>('guided');
  const [activeChapterId, setActiveChapterId] = useState<string>(chapters?.[0]?.id ?? '');
  const [levelFilter, setLevelFilter] = useState<'All' | Difficulty>('All');
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);

  const identity = SITE_IDENTITIES[site.slug];
  const isDark = theme === 'dark';
  const accentColor = isDark ? site.accentLight : site.accent;

  // Apply this standalone website's bespoke paper tone, typography & accent palette
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--accent', accentColor);
    root.style.setProperty('--accent-bright', site.accentLight);
    root.style.setProperty('--accent-soft', site.accentSoft);
    root.style.setProperty('--accent-border', site.accentBorder);
    root.style.setProperty('--hero-glow', site.accentSoft);
    root.style.setProperty('--bg-canvas', isDark ? identity.canvasDark : identity.canvasLight);
    root.style.setProperty('--bg-paper', isDark ? identity.paperDark : identity.paperLight);
    root.style.setProperty('--bg-stage', isDark ? identity.stageDark : identity.stageLight);
    root.style.setProperty('--font-heading', identity.headingFont);

    document.title = t(site.seoTitle);
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) {
      metaDesc.setAttribute('content', t(site.seoDescription));
    }
  }, [site, identity, isDark, accentColor, t, locale]);

  // Reset chapter state when switching standalone websites
  useEffect(() => {
    setViewMode('guided');
    setLevelFilter('All');
    setActiveChapterId(chapters?.[0]?.id ?? '');
    setSwitcherOpen(false);
    setLangOpen(false);
  }, [site.slug, chapters]);

  const handleSiteClick = (e: React.MouseEvent, target: SiteConfig) => {
    setSwitcherOpen(false);
    setLangOpen(false);
    if (!isExternalSiteLink(target) && onNavigateSite) {
      e.preventDefault();
      onNavigateSite(target.slug);
    }
  };

  const scrollToChapters = () => {
    document.getElementById('chapters-start')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const selectLesson = (chapterId: string, scroll = true) => {
    setActiveChapterId(chapterId);
    setViewMode('guided');
    if (scroll) {
      window.requestAnimationFrame(() => scrollToChapters());
    }
  };

  const isHub = site.slug === 'hub';
  const chapterList = chapters ?? [];
  const activeIdx = Math.max(
    0,
    chapterList.findIndex((c) => c.id === activeChapterId),
  );
  const currentChapter = chapterList[activeIdx];
  const prevChapter = activeIdx > 0 ? chapterList[activeIdx - 1] : null;
  const nextChapter = activeIdx < chapterList.length - 1 ? chapterList[activeIdx + 1] : null;

  const backdropClass =
    identity.backdrop === 'blueprint'
      ? 'bg-blueprint-hairline'
      : identity.backdrop === 'dots'
        ? 'bg-dot-grid'
        : '';

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Whisper-Clean Standalone Website Top Bar (56px, domain-native) */}
      <header className="sticky top-0 z-50 border-b border-zinc-900/6 dark:border-white/8 bg-[var(--bg-canvas)]/88 backdrop-blur-xl">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-3 px-4 sm:px-6">
          {/* Standalone Domain Brand + Quiet OneUptime Credit */}
          <div className="flex items-center gap-3 min-w-0">
            <a
              href={getSiteUrl(site)}
              onClick={(e) => {
                if (!isExternalSiteLink(site)) {
                  e.preventDefault();
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }
              }}
              className="flex items-center gap-2.5 shrink-0"
            >
              <UnpackMark accent={accentColor} className="h-7 w-7" />
              <div className="flex items-baseline gap-2" data-no-translate="true">
                <span className="font-site-heading text-[17px] font-semibold tracking-tight text-zinc-950 dark:text-white">
                  {site.slug === 'hub' ? 'Unpack' : site.name}
                </span>
                <span className="hidden md:inline font-mono text-[11px] text-zinc-400">
                  {site.domain}
                </span>
              </div>
            </a>

            <span className="hidden sm:inline-block h-3.5 w-px bg-zinc-300/80 dark:bg-zinc-700" />

            <a
              href="https://oneuptime.com?ref=unpack-header"
              target="_blank"
              rel="noreferrer"
              className="hidden sm:inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-zinc-900 dark:hover:text-white transition"
            >
              <span>by</span>
              <OneUptimeLogo className="h-3.5 w-auto opacity-85 hover:opacity-100 transition-opacity" />
            </a>
          </div>

          {/* ONLY 3 Quiet Right Controls: All Sites · Language · Theme */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            {/* All 12 Unpack Websites Switcher */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setSwitcherOpen((v) => !v);
                  setLangOpen(false);
                }}
                className="inline-flex items-center gap-1.5 rounded-full border border-zinc-900/10 dark:border-white/10 bg-white/75 dark:bg-white/5 px-3 py-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-white dark:hover:bg-white/10 transition cursor-pointer"
              >
                <Grid2x2 className="h-3.5 w-3.5 text-zinc-500 dark:text-zinc-400" />
                <span className="hidden sm:inline">All Sites</span>
                <ChevronDown
                  className={`h-3 w-3 text-zinc-400 transition-transform ${
                    switcherOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              <AnimatePresence>
                {switcherOpen && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setSwitcherOpen(false)} />
                    <motion.div
                      initial={{ opacity: 0, y: 6, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 4, scale: 0.98 }}
                      transition={{ duration: 0.14 }}
                      className="absolute right-0 mt-2.5 z-50 w-[330px] sm:w-[540px] rounded-2xl award-surface p-3"
                    >
                      <div className="flex items-center justify-between px-2.5 pb-2.5 mb-2 border-b border-zinc-200/70 dark:border-zinc-800">
                        <span className="text-xs font-semibold text-zinc-950 dark:text-white">
                          The Unpack Series
                        </span>
                        <a
                          href={getSiteUrl(SITE_LIST[0])}
                          onClick={(e) => handleSiteClick(e, SITE_LIST[0])}
                          data-no-translate="true"
                          className="text-xs font-medium text-zinc-600 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white flex items-center gap-1"
                        >
                          unpackdev.com
                          <ArrowRight className="h-3 w-3" />
                        </a>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 max-h-[65vh] overflow-y-auto">
                        {SITE_LIST.map((item) => {
                          const active = item.slug === site.slug;
                          return (
                            <a
                              key={item.slug}
                              href={getSiteUrl(item)}
                              onClick={(e) => handleSiteClick(e, item)}
                              className={`flex items-center gap-3 rounded-xl p-2.5 transition ${
                                active
                                  ? 'bg-zinc-100 dark:bg-zinc-800/80'
                                  : 'hover:bg-zinc-50 dark:hover:bg-zinc-800/40'
                              }`}
                            >
                              <div
                                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
                                style={{
                                  backgroundColor: item.accentSoft,
                                  color: isDark ? item.accentLight : item.accent,
                                }}
                              >
                                <SiteIcon name={item.iconName} className="h-4 w-4" />
                              </div>
                              <div className="min-w-0 flex-1" data-no-translate="true">
                                <div className="flex items-center justify-between gap-1">
                                  <span className="text-xs font-semibold text-zinc-900 dark:text-white truncate">
                                    {item.name}
                                  </span>
                                  {active && (
                                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 shrink-0" />
                                  )}
                                </div>
                                <div className="font-mono text-[11px] text-zinc-400 truncate">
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
                className="inline-flex items-center gap-1.5 rounded-full border border-zinc-900/10 dark:border-white/10 bg-white/75 dark:bg-white/5 px-2.5 py-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-white dark:hover:bg-white/10 transition cursor-pointer"
              >
                <Globe
                  className={`h-3.5 w-3.5 text-zinc-500 dark:text-zinc-400 ${
                    isLocaleLoading ? 'animate-spin' : ''
                  }`}
                />
                <span className="font-mono text-[11px]">{localeInfo.shortLabel}</span>
              </button>

              <AnimatePresence>
                {langOpen && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setLangOpen(false)} />
                    <motion.div
                      initial={{ opacity: 0, y: 6, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 4, scale: 0.98 }}
                      transition={{ duration: 0.14 }}
                      data-no-translate="true"
                      className="absolute right-0 mt-2.5 z-50 w-52 rounded-2xl award-surface p-1.5"
                    >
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
                                  ? 'bg-zinc-100 dark:bg-zinc-800 font-semibold text-zinc-950 dark:text-white'
                                  : 'text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800/50'
                              }`}
                            >
                              <span className="flex items-center gap-2.5">
                                <span className="font-mono text-[11px] text-zinc-400 w-5">
                                  {item.shortLabel}
                                </span>
                                <span>{item.nativeName}</span>
                              </span>
                              {isSelected && (
                                <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </motion.div>
                  </>
                )}
              </AnimatePresence>
            </div>

            {/* Light / Dark Toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle color theme"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-zinc-900/10 dark:border-white/10 bg-white/75 dark:bg-white/5 text-zinc-600 dark:text-zinc-300 hover:bg-white dark:hover:bg-white/10 transition cursor-pointer"
            >
              {isDark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
            </button>
          </div>
        </div>
      </header>

      {/* Bespoke Above-the-Fold Hero per Domain with Soft Studio Light Aura */}
      {!isHub && (
        <section className={`relative overflow-hidden border-b border-zinc-900/6 dark:border-white/8 ${backdropClass}`}>
          <div className="pointer-events-none absolute inset-0 hero-ambient-wash" aria-hidden="true" />
          <div className="relative mx-auto max-w-5xl px-4 sm:px-6 pt-9 pb-12 sm:pt-12 sm:pb-16">
            {/* Distinct Editorial Header Composition per Website */}
            {identity.heroStyle === 'editorial' && (
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 mb-7 border-b border-zinc-900/10 dark:border-white/10">
                <div className="max-w-2xl">
                  <div
                    className="font-mono text-xs font-medium uppercase tracking-[0.14em] mb-2"
                    style={{ color: accentColor }}
                  >
                    {identity.editionLabel}
                  </div>
                  <h1 className="font-site-heading text-5xl sm:text-6xl lg:text-[4.25rem] font-bold tracking-tight text-zinc-950 dark:text-white leading-[1.02]">
                    {`Unpack ${site.topic}`}
                  </h1>
                  <p className="mt-3 text-lg sm:text-[21px] text-zinc-600 dark:text-zinc-400 leading-[1.45]">
                    {identity.simpleHook}
                  </p>
                </div>
                <div className="flex flex-col md:items-end gap-1 shrink-0 text-xs text-zinc-400">
                  <span className="font-mono text-zinc-600 dark:text-zinc-300" data-no-translate="true">
                    {site.domain}
                  </span>
                  <span>{`${chapterList.length} Chapters · ${site.labCount} Interactive Labs`}</span>
                </div>
              </div>
            )}

            {identity.heroStyle === 'monograph' && (
              <div className="mx-auto max-w-3xl text-center pb-7">
                <div className="inline-flex items-center gap-3 text-xs text-zinc-500 dark:text-zinc-400 mb-3">
                  <span className="h-px w-6 bg-zinc-300 dark:bg-zinc-700" />
                  <span className="font-mono uppercase tracking-[0.14em]" style={{ color: accentColor }}>
                    {identity.editionLabel}
                  </span>
                  <span className="h-px w-6 bg-zinc-300 dark:bg-zinc-700" />
                </div>
                <h1 className="font-site-heading text-5xl sm:text-6xl lg:text-[4.5rem] font-medium tracking-tight text-zinc-950 dark:text-white leading-[1.02]">
                  Unpack <span className="italic" style={{ color: accentColor }}>{site.topic}</span>
                </h1>
                <p className="mt-3.5 text-lg sm:text-[21px] text-zinc-600 dark:text-zinc-400 leading-[1.45] max-w-2xl mx-auto">
                  {identity.simpleHook}
                </p>
              </div>
            )}

            {identity.heroStyle === 'gallery' && (
              <div className="mx-auto max-w-3xl text-center pb-7">
                <div className="inline-flex items-center gap-2 text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-3">
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: accentColor }} />
                  <span>{identity.editionLabel}</span>
                </div>
                <h1 className="font-site-heading text-5xl sm:text-6xl lg:text-[4.35rem] font-bold tracking-tight text-zinc-950 dark:text-white leading-[1.03]">
                  Unpack <span style={{ color: accentColor }}>{site.topic}</span>
                </h1>
                <p className="mt-3.5 text-lg sm:text-[21px] text-zinc-600 dark:text-zinc-400 leading-[1.45] max-w-2xl mx-auto">
                  {identity.simpleHook}
                </p>
              </div>
            )}

            {/* GIANT, ULTRA-SIMPLE HERO VISUALIZATION — Immediately Visible Above the Fold! */}
            {heroVisual && (
              <div className="overflow-hidden rounded-[26px] award-stage">
                {heroVisual}
              </div>
            )}
          </div>
        </section>
      )}

      {/* Main Content */}
      <main className="flex-1">
        {isHub ? (
          children
        ) : (
          <GuideViewContext.Provider
            value={{
              viewMode,
              activeChapterId,
              levelFilter,
              labsOnly: viewMode === 'labs',
            }}
          >
            {/* Ultra-Simple Chapter Bar — One Calm Row, Zero Clutter */}
            {chapterList.length > 0 && (
              <div
                id="chapters-start"
                className="scroll-mt-14 border-b border-zinc-900/6 dark:border-white/8 bg-[var(--bg-paper)]/65 dark:bg-white/[0.02]"
              >
                <div className="mx-auto max-w-[64rem] px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-4">
                  {/* Simple Chapter Stepper */}
                  <nav
                    aria-label="Chapters"
                    className="flex items-center gap-1.5 overflow-x-auto no-scrollbar"
                  >
                    {chapterList.map((ch) => {
                      const isCur = viewMode === 'guided' && ch.id === currentChapter?.id;
                      return (
                        <button
                          key={ch.id}
                          type="button"
                          onClick={() => selectLesson(ch.id, false)}
                          title={`${ch.number}. ${ch.title}`}
                          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition cursor-pointer shrink-0 ${
                            isCur
                              ? 'text-white'
                              : 'text-zinc-600 dark:text-zinc-400 hover:bg-white/80 dark:hover:bg-white/10 hover:text-zinc-950 dark:hover:text-white'
                          }`}
                          style={isCur ? { backgroundColor: accentColor } : undefined}
                        >
                          <span className="font-mono">{ch.number}</span>
                          {isCur && (
                            <span className="max-w-[190px] truncate hidden sm:inline">
                              {ch.title}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </nav>

                  {/* Refined Frosted Segmented Mode Pill */}
                  <div className="inline-flex items-center rounded-full border border-zinc-900/8 dark:border-white/10 bg-white/90 dark:bg-white/[0.04] p-1 text-xs font-medium shrink-0 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
                    <button
                      type="button"
                      onClick={() => setViewMode('guided')}
                      className={`rounded-full px-3.5 py-1.5 transition cursor-pointer ${
                        viewMode === 'guided'
                          ? 'bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 shadow-xs'
                          : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white'
                      }`}
                    >
                      Guided
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode('labs')}
                      className={`rounded-full px-3.5 py-1.5 transition cursor-pointer ${
                        viewMode === 'labs'
                          ? 'bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 shadow-xs'
                          : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white'
                      }`}
                    >
                      {`Labs Only (${site.labCount})`}
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode('all')}
                      className={`rounded-full px-3.5 py-1.5 transition cursor-pointer ${
                        viewMode === 'all'
                          ? 'bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 shadow-xs'
                          : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white'
                      }`}
                    >
                      Full Guide
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Focused Single-Column Learning Canvas */}
            <div className="mx-auto max-w-[64rem] px-4 sm:px-6">
              <article className={viewMode === 'labs' ? 'labs-only-mode' : ''}>
                {children}
              </article>

              {/* Calm Next / Previous Chapter Turn Cards */}
              {viewMode === 'guided' && chapterList.length > 1 && (
                <div className="mx-auto max-w-[52rem] pt-10 pb-16 border-t border-zinc-900/8 dark:border-white/8">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    {prevChapter ? (
                      <button
                        type="button"
                        onClick={() => selectLesson(prevChapter.id, true)}
                        className="group flex flex-col items-start justify-between rounded-[22px] award-surface p-6 text-left hover:-translate-y-0.5 transition cursor-pointer"
                      >
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400">
                          <ArrowLeft className="h-3.5 w-3.5" />
                          Previous Lesson
                        </span>
                        <span className="mt-2.5 text-[17px] font-semibold text-zinc-950 dark:text-white leading-snug">
                          {`${prevChapter.number}. ${prevChapter.title}`}
                        </span>
                      </button>
                    ) : (
                      <div />
                    )}

                    {nextChapter ? (
                      <button
                        type="button"
                        onClick={() => selectLesson(nextChapter.id, true)}
                        className="group flex flex-col items-end justify-between rounded-[22px] bg-zinc-950 dark:bg-white p-6 text-right text-white dark:text-zinc-950 shadow-[0_18px_40px_-20px_rgba(15,23,42,0.45)] hover:-translate-y-0.5 transition cursor-pointer"
                      >
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium opacity-70">
                          Next Lesson
                          <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                        </span>
                        <span className="mt-2.5 text-[17px] font-semibold leading-snug">
                          {`${nextChapter.number}. ${nextChapter.title}`}
                        </span>
                      </button>
                    ) : (
                      <a
                        href="#all-unpack-sites"
                        className="group flex flex-col items-end justify-between rounded-[22px] bg-zinc-950 dark:bg-white p-6 text-right text-white dark:text-zinc-950 shadow-[0_18px_40px_-20px_rgba(15,23,42,0.45)] hover:-translate-y-0.5 transition"
                      >
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium opacity-75">
                          Guide Complete
                          <ArrowRight className="h-3.5 w-3.5" />
                        </span>
                        <span className="mt-2.5 text-[17px] font-semibold leading-snug">
                          Explore all 12 Unpack sites
                        </span>
                      </a>
                    )}
                  </div>
                </div>
              )}
            </div>
          </GuideViewContext.Provider>
        )}

        {/* Calm Architectural OneUptime Section */}
        <section className="mx-auto max-w-5xl px-4 sm:px-6 pt-12 pb-16">
          <div className="rounded-[28px] award-surface p-8 sm:p-12">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-8">
              <div className="max-w-xl">
                <div className="inline-flex items-center gap-2.5 mb-4">
                  <span className="text-xs font-medium text-zinc-400">Built by</span>
                  <OneUptimeLogo className="h-5 w-auto" />
                </div>
                <h2 className="font-site-heading text-2xl sm:text-[2rem] text-zinc-950 dark:text-white leading-tight">
                  {site.oneUptimeCta.headline}
                </h2>
                <p className="mt-3 text-[15.5px] text-zinc-600 dark:text-zinc-400 leading-relaxed">
                  {site.oneUptimeCta.body}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <a
                  href={site.oneUptimeCta.primaryHref}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-full bg-zinc-950 dark:bg-white px-6 py-3 text-sm font-medium text-white dark:text-zinc-950 hover:opacity-90 transition"
                >
                  {site.oneUptimeCta.primaryLabel}
                  <ArrowUpRight className="h-4 w-4" />
                </a>
                <a
                  href={site.oneUptimeCta.secondaryHref}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-full border border-zinc-900/12 dark:border-white/12 px-5 py-3 text-sm font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-900/5 dark:hover:bg-white/5 transition"
                >
                  {site.oneUptimeCta.secondaryLabel}
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* Cross-Linking Showcase: All 12 Standalone Unpack Websites with Bespoke Poster Previews */}
        <section
          id="all-unpack-sites"
          className="border-t border-zinc-900/6 dark:border-white/8 bg-[var(--bg-paper)]/65 dark:bg-white/[0.02] py-16 sm:py-20"
        >
          <div className="mx-auto max-w-5xl px-4 sm:px-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
              <div>
                <div className="font-mono text-xs uppercase tracking-[0.14em] text-zinc-400 mb-2">
                  The Unpack Network
                </div>
                <h2 className="font-site-heading text-3xl sm:text-4xl text-zinc-950 dark:text-white">
                  Explore all 12 Unpack sites
                </h2>
              </div>
              <a
                href={getSiteUrl(SITE_LIST[0])}
                onClick={(e) => handleSiteClick(e, SITE_LIST[0])}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-700 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white transition shrink-0"
              >
                Visit unpackdev.com Hub
                <ArrowRight className="h-4 w-4" />
              </a>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {SITE_LIST.map((item) => {
                const isCurrent = item.slug === site.slug;
                const itemId = SITE_IDENTITIES[item.slug];
                const itemAccent = isDark ? item.accentLight : item.accent;
                return (
                  <a
                    key={item.slug}
                    href={getSiteUrl(item)}
                    onClick={(e) => handleSiteClick(e, item)}
                    className={`group overflow-hidden rounded-2xl border transition-all duration-200 ${
                      isCurrent
                        ? 'border-zinc-900/25 dark:border-white/25 bg-white dark:bg-[#171b24]'
                        : 'border-zinc-900/8 dark:border-white/8 bg-white dark:bg-[#141720] hover:-translate-y-0.5 hover:border-zinc-900/20 dark:hover:border-white/20'
                    }`}
                  >
                    {/* Distinct Mini Poster Band Showing Each Site's Own Color World */}
                    {item.slug !== 'hub' && (
                      <div
                        className="h-20 px-4 py-2 flex items-center justify-center border-b border-zinc-900/5 dark:border-white/5"
                        style={{
                          backgroundColor: isDark ? itemId.posterBgDark : itemId.posterBgLight,
                        }}
                      >
                        <div className="h-16 w-40">
                          <SitePosterArtwork slug={item.slug} accent={itemAccent} isDark={isDark} />
                        </div>
                      </div>
                    )}
                    <div className="p-5">
                      <div className="flex items-center justify-between gap-2">
                        <h3
                          className="text-[15.5px] font-semibold text-zinc-950 dark:text-white"
                          style={{ fontFamily: itemId.headingFont }}
                          data-no-translate="true"
                        >
                          {item.name}
                        </h3>
                        {isCurrent && (
                          <span className="font-mono text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                            Viewing
                          </span>
                        )}
                      </div>
                      <div
                        className="font-mono text-xs text-zinc-400 mt-0.5"
                        data-no-translate="true"
                      >
                        {item.domain}
                        {item.aliases && item.aliases.length > 0 ? ` · ${item.aliases[0]}` : ''}
                      </div>
                      <p className="mt-2 text-[13px] leading-relaxed text-zinc-500 dark:text-zinc-400 line-clamp-2">
                        {itemId.simpleHook}
                      </p>
                    </div>
                  </a>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      {/* Whisper-Clean Standalone Footer */}
      <footer className="border-t border-zinc-900/6 dark:border-white/8 bg-[var(--bg-canvas)] py-8">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <UnpackMark accent={accentColor} className="h-6 w-6" />
            <span className="text-sm font-semibold text-zinc-950 dark:text-white" data-no-translate="true">
              {site.name}
            </span>
            <span className="text-xs text-zinc-400">by</span>
            <a href="https://oneuptime.com?ref=unpack-footer" target="_blank" rel="noreferrer">
              <OneUptimeLogo className="h-3.5 w-auto" />
            </a>
          </div>
          <div className="flex flex-wrap items-center gap-5 text-xs text-zinc-500 dark:text-zinc-400">
            <a
              href="https://github.com/OneUptime/unpack"
              target="_blank"
              rel="noreferrer"
              className="hover:text-zinc-950 dark:hover:text-white transition"
            >
              GitHub (Apache 2.0)
            </a>
            <a
              href="https://oneuptime.com"
              target="_blank"
              rel="noreferrer"
              className="hover:text-zinc-950 dark:hover:text-white transition"
            >
              OneUptime
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
