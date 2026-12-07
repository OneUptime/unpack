import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Check,
  ChevronDown,
  FlaskConical,
  Globe,
  Grid2x2,
  Layers,
  Moon,
  Sun,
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
import { DifficultyBadge, GuideViewContext, type StudioViewMode } from './LearningBlocks';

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
  const [scrollProgress, setScrollProgress] = useState(0);

  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const [lessonMenuOpen, setLessonMenuOpen] = useState(false);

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

  // Reset studio state cleanly when navigating to another site
  useEffect(() => {
    setViewMode('guided');
    setLevelFilter('All');
    setActiveChapterId(chapters?.[0]?.id ?? '');
    setLessonMenuOpen(false);
    setSwitcherOpen(false);
    setLangOpen(false);
  }, [site.slug, chapters]);

  // Subtle top hairline reading progress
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

  const handleSiteClick = (e: React.MouseEvent, target: SiteConfig) => {
    setSwitcherOpen(false);
    setLangOpen(false);
    setLessonMenuOpen(false);
    if (!isExternalSiteLink(target) && onNavigateSite) {
      e.preventDefault();
      onNavigateSite(target.slug);
    }
  };

  const scrollToWorkspace = () => {
    document.getElementById('studio-workspace')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const selectLesson = (chapterId: string, scroll = true) => {
    setActiveChapterId(chapterId);
    setViewMode('guided');
    setLessonMenuOpen(false);
    if (scroll) {
      window.requestAnimationFrame(() => scrollToWorkspace());
    }
  };

  const isHub = site.slug === 'hub';
  const accentColor = theme === 'dark' ? site.accentLight : site.accent;
  const chapterList = chapters ?? [];
  const activeIdx = Math.max(
    0,
    chapterList.findIndex((c) => c.id === activeChapterId),
  );
  const currentChapter = chapterList[activeIdx];
  const prevChapter = activeIdx > 0 ? chapterList[activeIdx - 1] : null;
  const nextChapter = activeIdx < chapterList.length - 1 ? chapterList[activeIdx + 1] : null;

  const progressWidth =
    !isHub && viewMode === 'guided' && chapterList.length > 0
      ? ((activeIdx + 1) / chapterList.length) * 100
      : scrollProgress;

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Ultra-Clean Single 60px Top Bar */}
      <header className="sticky top-0 z-50 border-b border-zinc-200/75 dark:border-zinc-800/75 bg-white/88 dark:bg-[#0b0c10]/88 backdrop-blur-xl">
        <div className="mx-auto flex h-[60px] max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          {/* Brand Lockup + Quiet OneUptime Attribution */}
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
              <UnpackMark accent={accentColor} className="h-7 w-7 transition-transform group-hover:scale-105" />
              <span
                data-no-translate="true"
                className="font-display text-[15.5px] font-semibold tracking-tight text-zinc-950 dark:text-white"
              >
                Unpack
                <span style={{ color: accentColor }}>
                  {site.slug === 'hub' ? 'Dev' : site.shortTitle}
                </span>
              </span>
            </a>

            <span className="hidden sm:inline-block h-3.5 w-px bg-zinc-200 dark:bg-zinc-800" />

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

          {/* Center Lesson Selector Pill (Topic Sites Only) */}
          {!isHub && chapterList.length > 0 && (
            <div className="relative hidden md:block">
              <button
                type="button"
                onClick={() => {
                  setLessonMenuOpen((v) => !v);
                  setSwitcherOpen(false);
                  setLangOpen(false);
                }}
                className="inline-flex items-center gap-2 rounded-full border border-zinc-200/85 dark:border-zinc-800 bg-[#fafaf8] dark:bg-[#13161e] px-3.5 py-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:border-zinc-300 dark:hover:border-zinc-700 transition cursor-pointer"
              >
                <span
                  className="h-1.5 w-1.5 rounded-full shrink-0"
                  style={{ backgroundColor: accentColor }}
                />
                {viewMode === 'labs' ? (
                  <span className="font-mono text-[11px] font-semibold text-zinc-700 dark:text-zinc-200">
                    {`Labs Only (${site.labCount})`}
                  </span>
                ) : viewMode === 'all' ? (
                  <span className="font-mono text-[11px] font-semibold text-zinc-700 dark:text-zinc-200">
                    Full Guide
                  </span>
                ) : (
                  <>
                    <span className="font-mono text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">
                      {`Lesson ${activeIdx + 1} of ${chapterList.length}`}
                    </span>
                    {currentChapter && (
                      <>
                        <span className="text-zinc-300 dark:text-zinc-700">·</span>
                        <span className="max-w-[200px] truncate text-zinc-800 dark:text-zinc-200">
                          {currentChapter.title}
                        </span>
                      </>
                    )}
                  </>
                )}
                <ChevronDown
                  className={`h-3.5 w-3.5 text-zinc-400 transition-transform ${
                    lessonMenuOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              <AnimatePresence>
                {lessonMenuOpen && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setLessonMenuOpen(false)} />
                    <motion.div
                      initial={{ opacity: 0, y: 8, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 6, scale: 0.98 }}
                      transition={{ duration: 0.14 }}
                      className="absolute left-1/2 -translate-x-1/2 mt-2.5 z-50 w-[390px] rounded-2xl studio-card p-2"
                    >
                      <div className="px-3 py-2 text-[11px] font-mono uppercase tracking-[0.12em] text-zinc-400">
                        Lessons
                      </div>
                      <div className="space-y-0.5 max-h-[65vh] overflow-y-auto">
                        {chapterList.map((ch) => {
                          const isCur = ch.id === currentChapter?.id && viewMode === 'guided';
                          return (
                            <button
                              key={ch.id}
                              type="button"
                              onClick={() => selectLesson(ch.id, true)}
                              className={`flex w-full items-start justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition cursor-pointer ${
                                isCur
                                  ? 'bg-zinc-100 dark:bg-zinc-800/80 text-zinc-950 dark:text-white'
                                  : 'text-zinc-600 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800/40'
                              }`}
                            >
                              <span className="flex items-start gap-2.5 min-w-0">
                                <span
                                  className="font-mono text-[11px] font-semibold mt-0.5 shrink-0"
                                  style={isCur ? { color: accentColor } : undefined}
                                >
                                  {ch.number}
                                </span>
                                <span className="text-[13px] font-medium leading-snug">
                                  {ch.title}
                                </span>
                              </span>
                              <span className="shrink-0 pt-0.5">
                                <DifficultyBadge level={ch.difficulty} />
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
          )}

          {/* Right Minimal Utility Controls (All Sites · Language · Theme) */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            {/* All 12 Sites Switcher */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setSwitcherOpen((v) => !v);
                  setLangOpen(false);
                  setLessonMenuOpen(false);
                }}
                className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200/85 dark:border-zinc-800 bg-white dark:bg-[#151821] px-3 py-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:border-zinc-300 dark:hover:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-800/70 transition cursor-pointer"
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
                      initial={{ opacity: 0, y: 8, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 6, scale: 0.98 }}
                      transition={{ duration: 0.14 }}
                      className="absolute right-0 mt-2.5 z-50 w-[330px] sm:w-[560px] rounded-2xl studio-card p-3"
                    >
                      <div className="flex items-center justify-between px-2.5 pb-2.5 mb-2 border-b border-zinc-100 dark:border-zinc-800">
                        <div>
                          <div className="text-xs font-semibold text-zinc-950 dark:text-white">
                            The Unpack Series
                          </div>
                          <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
                            Free visual engineering guides by OneUptime
                          </div>
                        </div>
                        <a
                          href={getSiteUrl(SITE_LIST[0])}
                          onClick={(e) => handleSiteClick(e, SITE_LIST[0])}
                          data-no-translate="true"
                          className="text-xs font-medium text-zinc-900 dark:text-white hover:underline flex items-center gap-1"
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
                                  color: theme === 'dark' ? item.accentLight : item.accent,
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
                                <div className="font-mono text-[10.5px] text-zinc-400 dark:text-zinc-500 truncate">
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
                  setLessonMenuOpen(false);
                }}
                aria-label="Choose language"
                data-no-translate="true"
                className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200/85 dark:border-zinc-800 bg-white dark:bg-[#151821] px-2.5 py-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:border-zinc-300 dark:hover:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-800/70 transition cursor-pointer"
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
                      initial={{ opacity: 0, y: 8, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 6, scale: 0.98 }}
                      transition={{ duration: 0.14 }}
                      data-no-translate="true"
                      className="absolute right-0 mt-2.5 z-50 w-52 rounded-2xl studio-card p-1.5"
                    >
                      <div className="px-3 py-1.5 text-[10.5px] font-mono uppercase tracking-[0.12em] text-zinc-400">
                        Language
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
                                  ? 'bg-zinc-100 dark:bg-zinc-800 font-semibold text-zinc-950 dark:text-white'
                                  : 'text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800/50'
                              }`}
                            >
                              <span className="flex items-center gap-2.5">
                                <span className="font-mono text-[10.5px] text-zinc-400 w-5">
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

            {/* Minimal Light / Dark Theme Toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle color theme"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-zinc-200/85 dark:border-zinc-800 bg-white dark:bg-[#151821] text-zinc-600 dark:text-zinc-300 hover:border-zinc-300 dark:hover:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-800/70 transition cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
            </button>
          </div>
        </div>

        {/* Hairline Progress Indicator */}
        {!isHub && (
          <div className="h-[2px] w-full bg-zinc-100 dark:bg-zinc-900 overflow-hidden">
            <div
              className="h-full transition-[width] duration-300 ease-out"
              style={{
                width: `${progressWidth}%`,
                backgroundColor: accentColor,
              }}
            />
          </div>
        )}
      </header>

      {/* Editorial Centered Hero + FULL-WIDTH Giant Interactive Visualization (Topic Sites) */}
      {!isHub && (
        <section className="relative border-b border-zinc-200/70 dark:border-zinc-800/70 bg-white dark:bg-[#0b0c10]">
          <div className="mx-auto max-w-5xl px-4 sm:px-6 pt-14 pb-14 sm:pt-20 sm:pb-20">
            {/* Spacious Centered Editorial Title Block */}
            <div className="mx-auto max-w-3xl text-center">
              <div className="inline-flex items-center gap-2 text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-5">
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: accentColor }}
                />
                <span>{`~${site.estimatedMinutes} min · ${site.labCount} Interactive Labs`}</span>
              </div>

              <h1 className="font-editorial text-5xl sm:text-6xl lg:text-[4.5rem] font-medium tracking-tight text-zinc-950 dark:text-zinc-50 leading-[1.03]">
                Unpack{' '}
                <span className="italic" style={{ color: accentColor }}>
                  {site.topic}
                </span>
              </h1>

              <p className="mt-5 text-lg sm:text-[21px] text-zinc-500 dark:text-zinc-400 leading-[1.55] font-normal max-w-2xl mx-auto">
                {site.tagline}
              </p>

              {/* Calm Action Row */}
              <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                {chapterList[0] && (
                  <button
                    type="button"
                    onClick={() => selectLesson(chapterList[0].id, true)}
                    className="inline-flex items-center gap-2 rounded-full bg-zinc-950 dark:bg-white px-6 py-3 text-sm font-medium text-white dark:text-zinc-950 hover:bg-zinc-800 dark:hover:bg-zinc-200 transition cursor-pointer"
                  >
                    Start Learning
                    <ArrowRight className="h-4 w-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setViewMode('labs');
                    window.requestAnimationFrame(() => scrollToWorkspace());
                  }}
                  className="inline-flex items-center gap-2 rounded-full border border-zinc-200/90 dark:border-zinc-700/80 bg-white dark:bg-[#151821] px-5 py-3 text-sm font-medium text-zinc-700 dark:text-zinc-200 hover:border-zinc-300 dark:hover:border-zinc-600 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition cursor-pointer"
                >
                  <FlaskConical className="h-4 w-4" style={{ color: accentColor }} />
                  <span>{`Explore ${site.labCount} Labs`}</span>
                </button>
              </div>

              {/* Whisper-quiet OneUptime Credit */}
              <div className="mt-7 flex flex-wrap items-center justify-center gap-2 text-xs text-zinc-400 dark:text-zinc-500">
                <span>Free interactive guide by</span>
                <a
                  href="https://oneuptime.com?ref=unpack-hero"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center hover:opacity-80 transition-opacity"
                >
                  <OneUptimeLogo className="h-3.5 w-auto" />
                </a>
                {site.aliases && site.aliases.length > 0 && (
                  <span className="font-mono text-[11px] text-zinc-400">
                    {`· Also reachable at ${site.aliases.join(', ')}`}
                  </span>
                )}
              </div>
            </div>

            {/* FULL-WIDTH Giant Hero Interactive Stage */}
            {heroVisual && (
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, ease: 'easeOut' }}
                className="mt-12 sm:mt-16"
              >
                <div className="overflow-hidden rounded-[28px] studio-lab-frame">
                  {heroVisual}
                </div>
              </motion.div>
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
            {/* Clean, Non-Intrusive Studio Workspace Bar */}
            {chapterList.length > 0 && (
              <div
                id="studio-workspace"
                className="scroll-mt-16 border-b border-zinc-200/70 dark:border-zinc-800/70 bg-[#fafaf8] dark:bg-[#101218]"
              >
                <div className="mx-auto max-w-[66rem] px-4 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  {/* Simple 3-Mode Studio Switcher */}
                  <div className="inline-flex items-center rounded-full border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-[#151821] p-1 self-start">
                    <button
                      type="button"
                      onClick={() => setViewMode('guided')}
                      className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition cursor-pointer ${
                        viewMode === 'guided'
                          ? 'bg-zinc-950 dark:bg-white text-white dark:text-zinc-950'
                          : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white'
                      }`}
                    >
                      <Layers className="h-3.5 w-3.5" />
                      Guided
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode('labs')}
                      className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition cursor-pointer ${
                        viewMode === 'labs'
                          ? 'bg-zinc-950 dark:bg-white text-white dark:text-zinc-950'
                          : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white'
                      }`}
                    >
                      <FlaskConical className="h-3.5 w-3.5" />
                      <span>{`Labs Only (${site.labCount})`}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode('all')}
                      className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition cursor-pointer ${
                        viewMode === 'all'
                          ? 'bg-zinc-950 dark:bg-white text-white dark:text-zinc-950'
                          : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white'
                      }`}
                    >
                      <BookOpen className="h-3.5 w-3.5" />
                      Full Guide
                    </button>
                  </div>

                  {/* Right Side: Interactive Lesson Stepper (Guided) OR Level Filter (Full Guide) */}
                  {viewMode === 'guided' && (
                    <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                      {chapterList.map((ch, idx) => {
                        const isCur = ch.id === currentChapter?.id;
                        const isPassed = idx < activeIdx;
                        return (
                          <button
                            key={ch.id}
                            type="button"
                            onClick={() => selectLesson(ch.id, false)}
                            title={`${ch.number}. ${ch.title} (${ch.difficulty})`}
                            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 font-mono text-xs font-medium transition cursor-pointer shrink-0 ${
                              isCur
                                ? 'text-white shadow-xs'
                                : isPassed
                                  ? 'bg-zinc-200/75 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-300/70 dark:hover:bg-zinc-700'
                                  : 'bg-white dark:bg-[#151821] border border-zinc-200/80 dark:border-zinc-800 text-zinc-500 dark:text-zinc-400 hover:border-zinc-300 dark:hover:border-zinc-700 hover:text-zinc-900 dark:hover:text-white'
                            }`}
                            style={isCur ? { backgroundColor: accentColor } : undefined}
                          >
                            <span>{ch.number}</span>
                            {isCur && (
                              <span className="font-sans text-xs font-medium max-w-[140px] truncate hidden sm:inline">
                                {ch.title}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {viewMode === 'all' && (
                    <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                      {(['All', 'Beginner', 'Intermediate', 'Advanced'] as const).map((lvl) => (
                        <button
                          key={lvl}
                          type="button"
                          onClick={() => setLevelFilter(lvl)}
                          className={`rounded-full px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                            levelFilter === lvl
                              ? 'bg-zinc-950 dark:bg-white text-white dark:text-zinc-950'
                              : 'text-zinc-500 dark:text-zinc-400 hover:bg-zinc-200/60 dark:hover:bg-zinc-800 hover:text-zinc-900 dark:hover:text-white'
                          }`}
                        >
                          {lvl === 'All' ? 'All Levels' : lvl}
                        </button>
                      ))}
                    </div>
                  )}

                  {viewMode === 'labs' && (
                    <div className="text-xs text-zinc-500 dark:text-zinc-400">
                      Interactive sandbox mode — all labs in one view
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Focused Single-Column Studio Canvas — No Cluttered Left Sidebar! */}
            <div className="mx-auto max-w-[66rem] px-4 sm:px-6">
              <article className={viewMode === 'labs' ? 'labs-only-mode' : ''}>
                {children}
              </article>

              {/* Luxurious Previous / Next Lesson Cards in Guided Mode */}
              {viewMode === 'guided' && chapterList.length > 1 && (
                <div className="mx-auto max-w-[46rem] pt-6 pb-16 border-t border-zinc-200/75 dark:border-zinc-800/75">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {prevChapter ? (
                      <button
                        type="button"
                        onClick={() => selectLesson(prevChapter.id, true)}
                        className="group flex flex-col items-start justify-between rounded-2xl border border-zinc-200/85 dark:border-zinc-800 bg-[#fafaf8] dark:bg-[#13161e] p-5 text-left hover:border-zinc-300 dark:hover:border-zinc-700 hover:bg-white dark:hover:bg-[#171b24] transition cursor-pointer"
                      >
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400 group-hover:text-zinc-700 dark:group-hover:text-zinc-200 transition">
                          <ArrowLeft className="h-3.5 w-3.5" />
                          Previous Lesson
                        </span>
                        <span className="mt-2 font-medium text-[15px] text-zinc-900 dark:text-zinc-100 leading-snug">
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
                        className="group flex flex-col items-end justify-between rounded-2xl border border-zinc-900/15 dark:border-zinc-700 bg-zinc-950 dark:bg-white p-5 text-right text-white dark:text-zinc-950 hover:bg-zinc-800 dark:hover:bg-zinc-200 transition cursor-pointer"
                      >
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-300 dark:text-zinc-600">
                          Next Lesson
                          <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                        </span>
                        <span className="mt-2 font-medium text-[15px] leading-snug">
                          {`${nextChapter.number}. ${nextChapter.title}`}
                        </span>
                      </button>
                    ) : (
                      <a
                        href="#all-unpack-sites"
                        className="group flex flex-col items-end justify-between rounded-2xl border border-zinc-900/15 dark:border-zinc-700 bg-zinc-950 dark:bg-white p-5 text-right text-white dark:text-zinc-950 hover:bg-zinc-800 dark:hover:bg-zinc-200 transition"
                      >
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400 dark:text-emerald-700">
                          Guide Complete
                          <ArrowRight className="h-3.5 w-3.5" />
                        </span>
                        <span className="mt-2 font-medium text-[15px] leading-snug">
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

        {/* Sunlit Architectural OneUptime Editorial Card */}
        <section className="mx-auto max-w-5xl px-4 sm:px-6 pt-10 pb-14">
          <div className="rounded-[28px] studio-card bg-[#fafaf8] dark:bg-[#13161e] p-8 sm:p-12">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-8">
              <div className="max-w-xl">
                <div className="inline-flex items-center gap-2.5 mb-4">
                  <span className="text-xs font-medium text-zinc-400">Built by</span>
                  <OneUptimeLogo className="h-5 w-auto" />
                </div>
                <h2 className="font-editorial text-2xl sm:text-[2rem] font-medium tracking-tight text-zinc-950 dark:text-zinc-50 leading-tight">
                  {site.oneUptimeCta.headline}
                </h2>
                <p className="mt-3 text-[15px] text-zinc-600 dark:text-zinc-400 leading-relaxed">
                  {site.oneUptimeCta.body}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <a
                  href={site.oneUptimeCta.primaryHref}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-full bg-zinc-950 dark:bg-white px-6 py-3 text-sm font-medium text-white dark:text-zinc-950 hover:bg-zinc-800 dark:hover:bg-zinc-200 transition"
                >
                  {site.oneUptimeCta.primaryLabel}
                  <ArrowUpRight className="h-4 w-4" />
                </a>
                <a
                  href={site.oneUptimeCta.secondaryHref}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-full border border-zinc-200/90 dark:border-zinc-700 bg-white dark:bg-[#151821] px-5 py-3 text-sm font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition"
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

        {/* Calm Cross-Linking Gallery: ALL 12 Unpack Domains */}
        <section
          id="all-unpack-sites"
          className="border-t border-zinc-200/75 dark:border-zinc-800/75 bg-[#fafaf8] dark:bg-[#0e1015] py-16 sm:py-20"
        >
          <div className="mx-auto max-w-5xl px-4 sm:px-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
              <div>
                <div className="font-mono text-[11px] uppercase tracking-[0.14em] text-zinc-400 mb-2">
                  The Unpack Network
                </div>
                <h2 className="font-editorial text-3xl sm:text-4xl font-medium text-zinc-950 dark:text-zinc-50">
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
                return (
                  <a
                    key={item.slug}
                    href={getSiteUrl(item)}
                    onClick={(e) => handleSiteClick(e, item)}
                    className={`group flex flex-col justify-between rounded-2xl border p-5 transition-all duration-200 ${
                      isCurrent
                        ? 'border-zinc-900/25 dark:border-zinc-600 bg-white dark:bg-[#171b24] shadow-xs'
                        : 'border-zinc-200/80 dark:border-zinc-800/80 bg-white dark:bg-[#13161e] hover:-translate-y-0.5 hover:border-zinc-300 dark:hover:border-zinc-700'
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
                        {isCurrent && (
                          <span className="font-mono text-[10.5px] font-medium text-emerald-600 dark:text-emerald-400">
                            Viewing
                          </span>
                        )}
                      </div>
                      <h3
                        className="font-display text-[15.5px] font-semibold text-zinc-950 dark:text-white"
                        data-no-translate="true"
                      >
                        {item.name}
                      </h3>
                      <div
                        className="font-mono text-[11px] text-zinc-400 dark:text-zinc-500 mt-0.5"
                        data-no-translate="true"
                      >
                        {item.domain}
                        {item.aliases && item.aliases.length > 0 ? ` · ${item.aliases[0]}` : ''}
                      </div>
                      <p className="mt-2.5 text-[13px] leading-relaxed text-zinc-500 dark:text-zinc-400 line-clamp-2">
                        {item.tagline}
                      </p>
                    </div>
                  </a>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      {/* Whisper-Clean Minimal Footer */}
      <footer className="border-t border-zinc-200/70 dark:border-zinc-800/70 bg-white dark:bg-[#0b0c10] py-8">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <UnpackMark accent={accentColor} className="h-6 w-6" />
            <span className="font-display text-sm font-semibold text-zinc-950 dark:text-white" data-no-translate="true">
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
