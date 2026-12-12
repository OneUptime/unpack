import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, LayoutGrid, Menu, Moon, Search, Sun, X } from 'lucide-react';
import { SITES, TOPIC_SITES, type SiteSlug } from '../data/sites';
import { useTheme } from '../utils/theme';
import { accentStyle } from './accent';
import { SiteIcon, UnpackMark, Wordmark } from './Brand';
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

export function Header({ site }: { site: SiteSlug }) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const config = SITES[site];

  return (
    <header
      className={`sticky top-0 z-50 transition-[background-color,border-color,backdrop-filter] duration-300 ${
        scrolled ? 'border-b border-line bg-paper/80 backdrop-blur-xl backdrop-saturate-150' : 'border-b border-transparent bg-paper/0'
      }`}
    >
      <div className="mx-auto flex h-16 max-w-[84rem] items-center gap-3 px-4 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center">
          <Link to={{ site: 'hub' }} className="flex items-center gap-2 rounded-lg" aria-label="Unpack home">
            <UnpackMark className="size-7 text-ink" />
            {site === 'hub' && <Wordmark />}
          </Link>
          {site !== 'hub' && (
            <Link to={{ site }} className="ml-2 flex min-w-0 items-center rounded-lg">
              <Wordmark topic={config.slug} className="truncate" />
            </Link>
          )}
        </div>

        <div className="ml-auto flex items-center gap-1">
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
    </header>
  );
}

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
            <Link
              to={{ site: 'hub' }}
              onClick={() => setOpen(false)}
              className="mt-1 flex items-center justify-between rounded-2xl bg-surface-2 px-4 py-3 text-[13px] text-ink-2 transition hover:text-ink"
            >
              <span>
                All of Unpack on <span className="font-mono">unpackdev.com</span>
              </span>
              <span aria-hidden="true">→</span>
            </Link>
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
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[90] sm:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" onClick={onClose} />
          <motion.div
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
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
