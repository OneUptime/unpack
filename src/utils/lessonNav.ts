import { useSyncExternalStore } from 'react';
import type { TopicSlug } from '../data/sites';

// The open lesson's sections, shared between the lesson page (which reads them
// from the DOM and tracks scrolling) and the header (which shows "On this page").

export interface LessonHeading {
  id: string;
  text: string;
}

export interface LessonNavState {
  slug: TopicSlug;
  lessonId: string;
  headings: LessonHeading[];
  /** The section being read, or null above the first one. */
  active: string | null;
  /** The lesson title has scrolled out of view. */
  pastTitle: boolean;
}

let current: LessonNavState | null = null;
const listeners = new Set<() => void>();

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

export function setLessonNav(next: LessonNavState | null) {
  if (current === next) return;
  current = next;
  listeners.forEach((l) => l());
}

export function useLessonNav(): LessonNavState | null {
  return useSyncExternalStore(
    subscribe,
    () => current,
    () => null,
  );
}

/** "Why layers? Because they’re shared" → "why-layers-because-theyre-shared" */
export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[’'`"“”]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
}

/** Give every top-level section heading of a lesson a stable id and list them. */
export function collectHeadings(root: HTMLElement | null): LessonHeading[] {
  if (!root) return [];
  const used = new Set<string>();
  return Array.from(root.querySelectorAll<HTMLHeadingElement>(':scope > h2')).map((h) => {
    const text = (h.textContent ?? '').replace(/\s+/g, ' ').trim();
    const base = h.dataset.anchor || slugify(text) || 'section';
    let id = base;
    for (let n = 2; used.has(id); n++) id = `${base}-${n}`;
    used.add(id);
    h.id = id;
    return { id, text };
  });
}

/** Smooth-scroll to a section and put its anchor in the address bar. */
export function goToHeading(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  try {
    window.history.replaceState(window.history.state, '', `#${id}`);
  } catch {
    /* ignore */
  }
}
