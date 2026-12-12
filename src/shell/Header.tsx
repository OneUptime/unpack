import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, ArrowUp, Check, ChevronDown, LayoutGrid, Menu, Moon, Search, Sun, TableOfContents, X } from 'lucide-react';
import { CATALOG } from '../content/catalog';
import { SITES, TOPIC_SITES, type SiteSlug } from '../data/sites';
import { goToHeading, useLessonNav, type LessonNavState } from '../utils/lessonNav';
import { useProgress } from '../utils/progress';
import { useTheme } from '../utils/theme';
import { accentStyle } from './accent';
import { ByOneUptime, SiteIcon, UnpackMark, Wordmark } from './Brand';
import { openSearch } from './CommandPalette';
import { Link } from './Link';

function useClickOutside(ref: React.RefObject<HTMLElement | null>, onOutside: () => void, active: boolean) {
  useEffect(() => {
    if (!active) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onOutside();
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onOutside();
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [ref, onOutside, active]);
}

function useLockScroll(active: boolean) {
  useEffect(() => {
    if (!active) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [active]);
}

export function Header({ site }: { site: SiteSlug }) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [contentsOpen, setContentsOpen] = useState(false);
  const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform);
  const nav = useLessonNav();
  const lessonNav = nav && nav.slug === site ? nav : null;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!lessonNav) setContentsOpen(false);
  }, [lessonNav]);

  return (
    <header
      className={`sticky top-0 z-50 transition-[background-color,border-color,backdrop-filter] duration-300 ${
        scrolled ? 'border-b border-line bg-paper/80 backdrop-blur-xl backdrop-saturate-150' : 'border-b border-transparent bg-paper/0'
      }`}
    >
      <div className="relative mx-auto flex h-16 max-w-[84rem] items-center gap-3 px-4 sm:px-6 lg:px-8">
        <BrandLockup site={site} />

        {lessonNav && <LessonPill nav={lessonNav} />}

        <div className="ml-auto flex shrink-0 items-center gap-1">
          <TopicsMenu current={site} />
          <button
            type="button"
            onClick={openSearch}
            className="group hidden h-9 items-center gap-2 rounded-full border border-line-2 bg-surface pl-3 pr-1.5 text-[13px] text-ink-3 shadow-xs transition hover:border-line-3 hover:text-ink-2 md:flex"
          >
            <Search className="size-3.5" />
            <span className="mr-3">Search lessons</span>
            <kbd className="rounded-md border border-line bg-surface-2 px-1.5 py-0.5 font-mono text-[10.5px] text-ink-3">
              {isMac ? '⌘K' : 'Ctrl K'}
            </kbd>
          </button>
          <button
            type="button"
            onClick={openSearch}
            aria-label="Search"
            className="grid size-9 place-items-center rounded-full text-ink-2 transition hover:bg-surface-2 md:hidden"
          >
            <Search className="size-[18px]" />
          </button>
          {lessonNav && (
            <button
              type="button"
              onClick={() => setContentsOpen(true)}
              aria-label="Lesson contents"
              className="grid size-9 place-items-center rounded-full text-ink-2 transition hover:bg-surface-2 hover:text-ink xl:hidden"
            >
              <TableOfContents className="size-[18px]" />
            </button>
          )}
          <div className="hidden items-center gap-1 sm:flex">
            <ThemeToggle />
          </div>
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open menu"
            className="grid size-9 place-items-center rounded-full text-ink-2 transition hover:bg-surface-2 sm:hidden"
          >
            <Menu className="size-[18px]" />
          </button>
        </div>
      </div>
      <MobileSheet open={mobileOpen} onClose={() => setMobileOpen(false)} current={site} />
      {lessonNav && <ContentsSheet open={contentsOpen} onClose={() => setContentsOpen(false)} nav={lessonNav} />}
    </header>
  );
}

/* ------------------------------------------------------------------ */
/* "unpack/docker  |  by OneUptime"                                    */
/* ------------------------------------------------------------------ */

function BrandLockup({ site }: { site: SiteSlug }) {
  const isHub = site === 'hub';
  return (
    <div className="flex min-w-0 items-center gap-2.5">
      <Link to={{ site: 'hub' }} className="shrink-0 rounded-lg" aria-label="Unpack home">
        <UnpackMark className="size-7 text-ink" />
      </Link>
      <div className="flex min-w-0 flex-col justify-center gap-[5px] sm:flex-row sm:items-center sm:gap-3">
        <Link
          to={{ site }}
          className="flex min-w-0 rounded-md"
          aria-label={isHub ? 'Unpack' : `Unpack ${SITES[site].topic} home`}
        >
          <Wordmark topic={isHub ? undefined : site} className="text-[17px] sm:text-[19px]" />
        </Link>
        <span aria-hidden="true" className="hidden h-[18px] w-px bg-line-2 sm:block" />
        <ByOneUptime
          site={site}
          placement="header"
          className="text-[10.5px] sm:text-[12.5px]"
          logoClassName="h-[10.5px] w-auto sm:h-[15px]"
        />
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Lesson pill: where you are in the lesson, and a jump menu (xl+)     */
/* ------------------------------------------------------------------ */

function lessonContext(nav: LessonNavState) {
  const lessons = CATALOG[nav.slug].lessons;
  const index = lessons.findIndex((l) => l.id === nav.lessonId);
  return {
    lessons,
    index,
    lesson: lessons[index],
    next: lessons[index + 1],
    activeIndex: nav.headings.findIndex((h) => h.id === nav.active),
  };
}

function LessonPill({ nav }: { nav: LessonNavState }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useClickOutside(ref, () => setOpen(false), open);
  const { lessons, index, lesson, next, activeIndex } = lessonContext(nav);
  const visible = nav.pastTitle && !!lesson;

  useEffect(() => {
    if (!visible) setOpen(false);
  }, [visible]);

  if (!lesson) return null;
  const label = activeIndex >= 0 ? nav.headings[activeIndex].text : lesson.title;

  return (
    <div ref={ref} className="pointer-events-none absolute inset-x-0 top-1/2 hidden -translate-y-1/2 justify-center xl:flex">
      <AnimatePresence>
        {visible && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
            className="pointer-events-auto relative"
          >
            <button
              type="button"
              onClick={() => setOpen((o) => !o)}
              aria-expanded={open}
              aria-label={`On this page: ${label}`}
              className={`flex h-9 max-w-[25rem] items-center gap-2.5 rounded-full border bg-surface/95 pl-1.5 pr-3 shadow-sm backdrop-blur transition ${
                open ? 'border-line-3' : 'border-line-2 hover:border-line-3'
              }`}
            >
              <span className="grid h-6 shrink-0 place-items-center rounded-full bg-accent px-2 font-mono text-[11px] font-semibold tabular text-on-accent">
                {index + 1}/{lessons.length}
              </span>
              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={label}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.16 }}
                  className="truncate text-[13px] font-medium text-ink-2"
                >
                  {label}
                </motion.span>
              </AnimatePresence>
              <ChevronDown className={`size-3.5 shrink-0 text-ink-3 transition ${open ? 'rotate-180' : ''}`} />
            </button>
            <AnimatePresence>
              {open && (
                <motion.div
                  initial={{ opacity: 0, y: -6, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -4, scale: 0.98 }}
                  transition={{ duration: 0.16 }}
                  className="absolute left-1/2 top-[calc(100%+10px)] w-[24rem] -translate-x-1/2 overflow-hidden rounded-[20px] border border-line-2 bg-surface shadow-xl"
                >
                  <div className="border-b border-line px-4 pb-3 pt-3.5">
                    <div className="eyebrow text-ink-4">
                      Lesson {index + 1} of {lessons.length}
                    </div>
                    <div className="mt-1 text-[14.5px] font-semibold leading-snug tracking-[-0.01em] text-ink">{lesson.title}</div>
                  </div>
                  <SectionList nav={nav} onPick={() => setOpen(false)} className="p-1.5" />
                  {next && (
                    <Link
                      to={{ site: nav.slug, lesson: next.id }}
                      onClick={() => setOpen(false)}
                      className="group flex items-center gap-3 border-t border-line bg-surface-2/60 px-4 py-3 transition hover:bg-surface-2"
                    >
                      <span className="min-w-0 flex-1">
                        <span className="eyebrow block text-ink-4">Up next</span>
                        <span className="mt-0.5 block truncate text-[13.5px] font-medium text-ink">{next.title}</span>
                      </span>
                      <ArrowRight className="size-4 shrink-0 text-ink-3 transition group-hover:translate-x-0.5 group-hover:text-accent" />
                    </Link>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** The lesson's sections, the one being read highlighted. */
function SectionList({ nav, onPick, className = '' }: { nav: LessonNavState; onPick: () => void; className?: string }) {
  const activeIndex = nav.headings.findIndex((h) => h.id === nav.active);
  return (
    <ol className={`grid gap-0.5 ${className}`}>
      <li>
        <button
          type="button"
          onClick={() => {
            onPick();
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className={`flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left text-[13.5px] transition hover:bg-surface-2 ${
            activeIndex < 0 ? 'font-semibold text-ink' : 'text-ink-2'
          }`}
        >
          <span
            className={`grid size-6 shrink-0 place-items-center rounded-full ${
              activeIndex < 0 ? 'bg-accent text-on-accent' : 'bg-surface-2 text-ink-3'
            }`}
          >
            <ArrowUp className="size-3" strokeWidth={2.5} />
          </span>
          The short answer
        </button>
      </li>
      {nav.headings.map((h, i) => {
        const active = i === activeIndex;
        const read = i < activeIndex;
        return (
          <li key={h.id}>
            <button
              type="button"
              onClick={() => {
                onPick();
                goToHeading(h.id);
              }}
              className={`flex w-full items-start gap-3 rounded-xl px-2.5 py-2 text-left text-[13.5px] leading-snug transition hover:bg-surface-2 ${
                active ? 'bg-accent-soft font-semibold text-ink' : 'text-ink-2'
              }`}
            >
              <span
                className={`mt-[-1px] grid size-6 shrink-0 place-items-center rounded-full font-mono text-[10.5px] font-semibold ${
                  active ? 'bg-accent text-on-accent' : read ? 'bg-accent-soft text-accent-ink' : 'bg-surface-2 text-ink-3'
                }`}
              >
                {read ? <Check className="size-3" /> : i + 1}
              </span>
              <span className="min-w-0 flex-1 pt-[2px]">{h.text}</span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}

/* ------------------------------------------------------------------ */
/* Contents sheet (phones and tablets)                                 */
/* ------------------------------------------------------------------ */

function ContentsSheet({ open, onClose, nav }: { open: boolean; onClose: () => void; nav: LessonNavState }) {
  useLockScroll(open);
  const { lessons, index, lesson } = lessonContext(nav);
  const progress = useProgress(nav.slug);
  const site = SITES[nav.slug];

  return (
    <AnimatePresence>
      {open && lesson && (
        <motion.div className="fixed inset-0 z-[90] xl:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" onClick={onClose} />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Lesson contents"
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', stiffness: 380, damping: 38 }}
            className="absolute inset-x-0 bottom-0 mx-auto max-h-[86vh] max-w-2xl overflow-y-auto rounded-t-[28px] border-t border-line bg-surface px-3 pb-8 pt-3 sm:px-5"
          >
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-line-2" />
            <div className="mb-1 flex items-start justify-between gap-3 px-2">
              <div className="min-w-0">
                <div className="eyebrow text-ink-4">
                  {site.topic} · Lesson {index + 1} of {lessons.length}
                </div>
                <div className="mt-1 text-[16px] font-semibold leading-snug tracking-[-0.01em] text-ink">{lesson.title}</div>
              </div>
              <button type="button" onClick={onClose} aria-label="Close" className="grid size-9 shrink-0 place-items-center rounded-full hover:bg-surface-2">
                <X className="size-[18px]" />
              </button>
            </div>

            <div className="eyebrow mt-4 px-2 text-ink-3">On this page</div>
            <SectionList nav={nav} onPick={onClose} className="mt-1.5" />

            <div className="eyebrow mt-6 px-2 text-ink-3">All {site.topic} lessons</div>
            <ol className="mt-1.5 grid gap-0.5">
              {lessons.map((l, i) => {
                const isCurrent = i === index;
                const done = progress.isDone(l.id);
                return (
                  <li key={l.id}>
                    <Link
                      to={{ site: nav.slug, lesson: l.id }}
                      onClick={onClose}
                      className={`flex items-center gap-3 rounded-xl px-2.5 py-2 transition hover:bg-surface-2 ${isCurrent ? 'bg-surface-2' : ''}`}
                    >
                      <span
                        className={`grid size-6 shrink-0 place-items-center rounded-full font-mono text-[10.5px] font-semibold ${
                          done ? 'bg-accent text-on-accent' : isCurrent ? 'bg-ink text-paper' : 'bg-surface-2 text-ink-3'
                        }`}
                      >
                        {done ? <Check className="size-3" /> : i + 1}
                      </span>
                      <span className={`min-w-0 flex-1 truncate text-[14px] ${isCurrent ? 'font-semibold text-ink' : 'text-ink-2'}`}>{l.title}</span>
                    </Link>
                  </li>
                );
              })}
            </ol>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ------------------------------------------------------------------ */
/* Topics menu                                                         */
/* ------------------------------------------------------------------ */

function TopicsMenu({ current }: { current: SiteSlug }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useClickOutside(ref, () => setOpen(false), open);

  return (
    <div ref={ref} className="relative hidden sm:block">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className={`flex h-9 items-center gap-1.5 rounded-full px-3 text-[13.5px] font-medium transition ${open ? 'bg-surface-2 text-ink' : 'text-ink-2 hover:bg-surface-2 hover:text-ink'}`}
      >
        <LayoutGrid className="size-4" />
        Topics
        <ChevronDown className={`size-3.5 transition ${open ? 'rotate-180' : ''}`} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.98 }}
            transition={{ duration: 0.16 }}
            className="absolute right-0 top-[calc(100%+8px)] w-[min(92vw,720px)] origin-top-right overflow-hidden rounded-[22px] border border-line-2 bg-surface p-2 shadow-xl"
          >
            <div className="grid grid-cols-2 gap-0.5 md:grid-cols-3">
              {TOPIC_SITES.map((s) => (
                <Link
                  key={s.slug}
                  to={{ site: s.slug }}
                  onClick={() => setOpen(false)}
                  style={accentStyle(s)}
                  className={`accent-scope group flex items-start gap-3 rounded-2xl p-3 transition hover:bg-surface-2 ${current === s.slug ? 'bg-surface-2' : ''}`}
                >
                  <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent-ink transition group-hover:bg-accent group-hover:text-on-accent">
                    <SiteIcon name={s.icon} className="size-[18px]" />
                  </span>
                  <span className="min-w-0">
                    <span className="flex items-center gap-1.5 text-[14px] font-semibold text-ink">
                      {s.topic}
                      {current === s.slug && <span className="size-1.5 rounded-full bg-accent" />}
                    </span>
                    <span className="mt-0.5 line-clamp-2 block text-[12.5px] leading-snug text-ink-3">{s.tagline}</span>
                  </span>
                </Link>
              ))}
            </div>
            <div className="mt-1 flex items-center justify-between gap-3 rounded-2xl bg-surface-2 px-4 py-3 text-[13px] text-ink-2">
              <Link to={{ site: 'hub' }} onClick={() => setOpen(false)} className="transition hover:text-ink">
                All of Unpack on <span className="font-mono">unpackdev.com</span> →
              </Link>
              <ByOneUptime site={current} placement="menu" className="text-[12px]" logoClassName="h-[13px] w-auto" />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
      className="grid size-9 place-items-center rounded-full text-ink-2 transition hover:bg-surface-2 hover:text-ink"
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={theme}
          initial={{ opacity: 0, rotate: -40, scale: 0.7 }}
          animate={{ opacity: 1, rotate: 0, scale: 1 }}
          exit={{ opacity: 0, rotate: 40, scale: 0.7 }}
          transition={{ duration: 0.18 }}
        >
          {theme === 'dark' ? <Sun className="size-[18px]" /> : <Moon className="size-[18px]" />}
        </motion.span>
      </AnimatePresence>
    </button>
  );
}

function MobileSheet({ open, onClose, current }: { open: boolean; onClose: () => void; current: SiteSlug }) {
  useLockScroll(open);

  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[90] sm:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" onClick={onClose} />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Menu"
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', stiffness: 380, damping: 38 }}
            className="absolute inset-x-0 bottom-0 max-h-[86vh] overflow-y-auto rounded-t-[28px] border-t border-line bg-surface px-4 pb-8 pt-3"
          >
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-line-2" />
            <div className="mb-2 flex items-center justify-between px-2">
              <span className="eyebrow text-ink-3">Topics</span>
              <button type="button" onClick={onClose} aria-label="Close menu" className="grid size-9 place-items-center rounded-full hover:bg-surface-2">
                <X className="size-[18px]" />
              </button>
            </div>
            <div className="grid gap-0.5">
              {TOPIC_SITES.map((s) => (
                <Link
                  key={s.slug}
                  to={{ site: s.slug }}
                  onClick={onClose}
                  style={accentStyle(s)}
                  className={`accent-scope flex items-center gap-3 rounded-2xl p-2.5 ${current === s.slug ? 'bg-surface-2' : ''}`}
                >
                  <span className="grid size-9 place-items-center rounded-xl bg-accent-soft text-accent-ink">
                    <SiteIcon name={s.icon} className="size-[18px]" />
                  </span>
                  <span className="text-[15px] font-semibold text-ink">{s.topic}</span>
                </Link>
              ))}
            </div>
            <div className="mt-4 flex items-center justify-between rounded-2xl bg-surface-2 px-3 py-2">
              <span className="text-[14px] font-medium text-ink-2">Appearance</span>
              <ThemeToggle />
            </div>
            <div className="mt-2 flex items-center justify-between rounded-2xl bg-surface-2 px-3 py-3">
              <span className="text-[14px] font-medium text-ink-2">Made with care</span>
              <ByOneUptime site={current} placement="menu" className="text-[13px]" logoClassName="h-[15px] w-auto" />
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
