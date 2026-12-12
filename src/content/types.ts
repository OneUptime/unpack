import type { TopicSlug } from '../data/sites';

export type Level = 'Beginner' | 'Intermediate' | 'Advanced';

export interface LessonMeta {
  /** URL slug, e.g. "images-and-layers". Must be unique within the topic. */
  id: string;
  /** The lesson title, phrased as the question it answers. */
  title: string;
  /** 1–3 word label for navigation, e.g. "Images & layers". */
  short: string;
  /** One plain sentence: the short answer. Shown under the title and in search. */
  summary: string;
  level: Level;
  /** Honest reading + playing time in minutes. */
  minutes: number;
  /** Extra words people might search for. */
  keywords?: string[];
}

export interface CheatItem {
  /** The command or snippet, exactly as typed. */
  cmd: string;
  /** What it does, in plain words. */
  does: string;
}

export interface TopicMeta {
  slug: TopicSlug;
  /** Hero headline on the topic home, e.g. "Docker, unpacked." */
  headline: string;
  /** Lessons in learning order. */
  lessons: LessonMeta[];
  /** The most useful commands / snippets for this topic. */
  cheatsheet?: {
    title: string;
    items: CheatItem[];
  };
  /** Which topics to suggest next. */
  next?: TopicSlug[];
}
