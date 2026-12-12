import { useCallback, useSyncExternalStore } from 'react';
import type { TopicSlug } from '../data/sites';

// Lesson progress lives in localStorage, per topic. Tiny external store so
// every component that shows progress stays in sync.

const KEY = (topic: TopicSlug) => `unpack-progress-v2:${topic}`;
const EVENT = 'unpack:progress';

type Progress = { done: string[]; last?: string };

const cache = new Map<TopicSlug, Progress>();

function read(topic: TopicSlug): Progress {
  const cached = cache.get(topic);
  if (cached) return cached;
  let value: Progress = { done: [] };
  try {
    const raw = window.localStorage.getItem(KEY(topic));
    if (raw) {
      const parsed = JSON.parse(raw) as Progress;
      if (Array.isArray(parsed.done)) value = { done: parsed.done, last: parsed.last };
    }
  } catch {
    /* ignore */
  }
  cache.set(topic, value);
  return value;
}

function write(topic: TopicSlug, next: Progress) {
  cache.set(topic, next);
  try {
    window.localStorage.setItem(KEY(topic), JSON.stringify(next));
  } catch {
    /* ignore quota / privacy mode */
  }
  window.dispatchEvent(new CustomEvent(EVENT));
}

function subscribe(cb: () => void) {
  const onStorage = (e: StorageEvent) => {
    if (e.key?.startsWith('unpack-progress-v2:')) {
      cache.clear();
      cb();
    }
  };
  window.addEventListener(EVENT, cb);
  window.addEventListener('storage', onStorage);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener('storage', onStorage);
  };
}

const EMPTY: Progress = { done: [] };

export function useProgress(topic: TopicSlug | null) {
  const progress = useSyncExternalStore(
    subscribe,
    () => (topic ? read(topic) : EMPTY),
    () => EMPTY,
  );

  const markDone = useCallback(
    (lessonId: string) => {
      if (!topic) return;
      const cur = read(topic);
      if (cur.done.includes(lessonId)) return;
      write(topic, { ...cur, done: [...cur.done, lessonId] });
    },
    [topic],
  );

  const markVisited = useCallback(
    (lessonId: string) => {
      if (!topic) return;
      const cur = read(topic);
      if (cur.last === lessonId) return;
      write(topic, { ...cur, last: lessonId });
    },
    [topic],
  );

  const reset = useCallback(() => {
    if (!topic) return;
    write(topic, { done: [] });
  }, [topic]);

  return {
    done: progress.done,
    last: progress.last,
    isDone: (id: string) => progress.done.includes(id),
    markDone,
    markVisited,
    reset,
  };
}
