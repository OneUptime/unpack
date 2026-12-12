import { CATALOG } from '../content/catalog';
import type { LessonMeta } from '../content/types';
import { SITES, TOPIC_SITES, type TopicSlug } from '../data/sites';

export interface SearchItem {
  topic: TopicSlug;
  lesson?: LessonMeta;
  title: string;
  subtitle: string;
  haystack: string;
}

let INDEX: SearchItem[] | null = null;

function buildIndex(): SearchItem[] {
  const items: SearchItem[] = [];
  for (const site of TOPIC_SITES) {
    const topic = site.slug as TopicSlug;
    const meta = CATALOG[topic];
    items.push({
      topic,
      title: site.topic,
      subtitle: site.tagline,
      haystack: [site.topic, site.name, site.tagline, site.description, site.domain].join(' ').toLowerCase(),
    });
    for (const lesson of meta.lessons) {
      items.push({
        topic,
        lesson,
        title: lesson.title,
        subtitle: lesson.summary,
        haystack: [lesson.title, lesson.short, lesson.summary, (lesson.keywords ?? []).join(' '), site.topic, lesson.level]
          .join(' ')
          .toLowerCase(),
      });
    }
  }
  return items;
}

export function search(query: string, limit = 14): SearchItem[] {
  INDEX ??= buildIndex();
  const q = query.trim().toLowerCase();
  if (!q) {
    // Default: the first lesson of every topic.
    return INDEX.filter((i) => i.lesson && CATALOG[i.topic].lessons[0].id === i.lesson.id).slice(0, limit);
  }
  const terms = q.split(/\s+/).filter(Boolean);
  const scored: { item: SearchItem; score: number }[] = [];
  for (const item of INDEX) {
    let score = 0;
    let all = true;
    const title = item.title.toLowerCase();
    const topicName = SITES[item.topic].topic.toLowerCase();
    for (const t of terms) {
      if (!item.haystack.includes(t)) {
        all = false;
        break;
      }
      if (title.startsWith(t)) score += 8;
      else if (title.includes(` ${t}`)) score += 6;
      else if (title.includes(t)) score += 4;
      if (topicName.startsWith(t)) score += 3;
      if (item.lesson?.keywords?.some((k) => k.includes(t))) score += 3;
      score += 1;
    }
    if (!all) continue;
    if (!item.lesson) score += 2;
    scored.push({ item, score });
  }
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map((s) => s.item);
}
