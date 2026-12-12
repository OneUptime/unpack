import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, CornerDownLeft, Search } from 'lucide-react';
import { SITES } from '../data/sites';
import { navigate } from '../utils/router';
import { accentStyle } from './accent';
import { SiteIcon } from './Brand';
import { search, type SearchItem } from './search';

export function useCommandPalette() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      const typing = target.closest('input, textarea, [contenteditable="true"]');
      if ((e.key === 'k' || e.key === 'K') && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((o) => !o);
      } else if (e.key === '/' && !typing) {
        e.preventDefault();
        setOpen(true);
      }
    };
    const onOpen = () => setOpen(true);
    window.addEventListener('keydown', onKey);
    window.addEventListener('unpack:search', onOpen);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('unpack:search', onOpen);
    };
  }, []);
  return { open, setOpen };
}

export function openSearch() {
  window.dispatchEvent(new CustomEvent('unpack:search'));
}

export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const results = useMemo(() => search(query), [query]);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActive(0);
      requestAnimationFrame(() => inputRef.current?.focus());
      const prev = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = prev;
      };
    }
  }, [open]);

  useEffect(() => setActive(0), [query]);

  useEffect(() => {
    listRef.current?.querySelector<HTMLElement>(`[data-index="${active}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  const go = (item: SearchItem) => {
    onClose();
    navigate({ site: item.topic, lesson: item.lesson?.id });
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive((a) => Math.min(results.length - 1, a + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((a) => Math.max(0, a - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const item = results[active];
      if (item) go(item);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[100] flex items-start justify-center px-3 pt-[12vh] sm:px-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
        >
          <div className="absolute inset-0 bg-black/30 backdrop-blur-[3px] dark:bg-black/60" onClick={onClose} />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Search lessons"
            initial={{ opacity: 0, y: -10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 420, damping: 34 }}
            className="relative w-full max-w-[640px] overflow-hidden rounded-[22px] border border-line-2 bg-surface shadow-xl"
            onKeyDown={onKeyDown}
          >
            <div className="flex items-center gap-3 border-b border-line px-5">
              <Search className="size-[18px] shrink-0 text-ink-3" />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search 11 topics and every lesson…"
                className="h-14 w-full bg-transparent text-[16px] text-ink outline-none placeholder:text-ink-4"
                aria-label="Search"
              />
              <kbd className="hidden rounded-md border border-line-2 px-1.5 py-0.5 font-mono text-[10.5px] text-ink-3 sm:block">
                esc
              </kbd>
            </div>
            <div ref={listRef} className="max-h-[56vh] overflow-y-auto p-2">
              {!query && (
                <div className="px-3 pb-1.5 pt-2 font-mono text-[10.5px] uppercase tracking-[0.08em] text-ink-4">
                  Start here
                </div>
              )}
              {results.length === 0 && (
                <div className="px-4 py-10 text-center text-[14px] text-ink-3">
                  Nothing matches “{query}”. Try a broader word like <b className="text-ink">network</b> or{' '}
                  <b className="text-ink">memory</b>.
                </div>
              )}
              {results.map((item, i) => {
                const site = SITES[item.topic];
                const isActive = i === active;
                return (
                  <button
                    key={`${item.topic}-${item.lesson?.id ?? 'home'}`}
                    type="button"
                    data-index={i}
                    onMouseMove={() => setActive(i)}
                    onClick={() => go(item)}
                    style={accentStyle(site)}
                    className={`accent-scope flex w-full items-center gap-3.5 rounded-2xl px-3 py-2.5 text-left transition ${isActive ? 'bg-surface-2' : ''}`}
                  >
                    <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent-ink">
                      <SiteIcon name={site.icon} className="size-[18px]" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2">
                        <span className="truncate text-[14.5px] font-semibold text-ink">{item.title}</span>
                        {item.lesson && (
                          <span className="shrink-0 font-mono text-[10.5px] text-ink-4">{site.topic}</span>
                        )}
                      </span>
                      <span className="mt-0.5 block truncate text-[12.5px] text-ink-3">{item.subtitle}</span>
                    </span>
                    {isActive ? (
                      <CornerDownLeft className="size-4 shrink-0 text-ink-3" />
                    ) : (
                      <ArrowRight className="size-4 shrink-0 text-ink-4" />
                    )}
                  </button>
                );
              })}
            </div>
            <div className="flex items-center justify-between border-t border-line px-5 py-2.5 font-mono text-[10.5px] text-ink-4">
              <span>↑↓ to move · ↵ to open</span>
              <span>⌘K anywhere</span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
