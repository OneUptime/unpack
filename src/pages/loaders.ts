import type React from 'react';
import type { TopicSlug } from '../data/sites';
import type { TopicModule } from '../content/module';
import { TOPIC_MODULES } from '../topics/registry';

// Promise caches so React 19's use() can suspend on lazy topic and lesson modules.

const topicCache = new Map<TopicSlug, Promise<TopicModule>>();
const lessonCache = new Map<string, Promise<React.ComponentType | null>>();

export function loadTopic(slug: TopicSlug): Promise<TopicModule> {
  let p = topicCache.get(slug);
  if (!p) {
    p = TOPIC_MODULES[slug]().then((m) => m.default);
    topicCache.set(slug, p);
  }
  return p;
}

export function loadLesson(slug: TopicSlug, mod: TopicModule, lessonId: string): Promise<React.ComponentType | null> {
  const key = `${slug}/${lessonId}`;
  let p = lessonCache.get(key);
  if (!p) {
    const loader = mod.lessons[lessonId];
    p = loader ? loader().then((m) => m.default) : Promise.resolve(null);
    lessonCache.set(key, p);
  }
  return p;
}

/** Warm the cache for the next lesson so navigation feels instant. */
export function prefetchLesson(slug: TopicSlug, mod: TopicModule, lessonId: string | undefined) {
  if (lessonId && mod.lessons[lessonId]) void loadLesson(slug, mod, lessonId);
}
