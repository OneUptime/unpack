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

/**
 * Plain text for the course page. Wrap code in backticks (`docker ps`) and it is shown as code;
 * the build script strips the backticks for search engines.
 */
export type RichText = string;

export interface GlossaryItem {
  /** The word or short phrase, e.g. "Image" or "Build cache". */
  term: string;
  /** One or two plain sentences. */
  def: RichText;
  /** Id of the lesson that explains it best. */
  lesson?: string;
}

export interface FaqItem {
  /** The question, the way a newcomer would ask it. */
  q: string;
  /** Two to four sentences. */
  a: RichText;
}

export interface TopicMeta {
  slug: TopicSlug;
  /** Hero headline on the topic home, e.g. "Docker, unpacked." */
  headline: string;
  /** Lessons in learning order. */
  lessons: LessonMeta[];
  /** What a reader can do after the course: 6 short items, each starting with a verb. */
  outcomes?: RichText[];
  /** Key terms in plain words, roughly in the order the course teaches them: 10 to 15 items. */
  glossary?: GlossaryItem[];
  /** Questions newcomers ask, with short answers: about 6 items. Also published as FAQ structured data. */
  faq?: FaqItem[];
  /** The most useful commands / snippets for this topic. */
  cheatsheet?: {
    title: string;
    items: CheatItem[];
  };
  /** Which topics to suggest next. */
  next?: TopicSlug[];
}
