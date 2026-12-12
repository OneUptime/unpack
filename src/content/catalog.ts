// The single source of truth for every topic's curriculum.
// Pure data (no React) so the build script can import it with plain Node.
import type { TopicSlug } from '../data/sites.ts';
import type { LessonMeta, TopicMeta } from './types.ts';
import { linux } from '../topics/linux/meta.ts';
import { networking } from '../topics/networking/meta.ts';
import { docker } from '../topics/docker/meta.ts';
import { kubernetes } from '../topics/kubernetes/meta.ts';
import { terraform } from '../topics/terraform/meta.ts';
import { postgres } from '../topics/postgres/meta.ts';
import { opentelemetry } from '../topics/opentelemetry/meta.ts';
import { prometheus } from '../topics/prometheus/meta.ts';
import { observability } from '../topics/observability/meta.ts';
import { sre } from '../topics/sre/meta.ts';
import { mcp } from '../topics/mcp/meta.ts';

export const CATALOG: Record<TopicSlug, TopicMeta> = {
  linux,
  networking,
  docker,
  kubernetes,
  terraform,
  postgres,
  opentelemetry,
  prometheus,
  observability,
  sre,
  mcp,
};

export function getLesson(topic: TopicSlug, lessonId: string | undefined): LessonMeta | undefined {
  if (!lessonId) return undefined;
  return CATALOG[topic].lessons.find((l) => l.id === lessonId);
}

export function lessonIndex(topic: TopicSlug, lessonId: string): number {
  return CATALOG[topic].lessons.findIndex((l) => l.id === lessonId);
}

export function topicMinutes(topic: TopicSlug): number {
  return CATALOG[topic].lessons.reduce((sum, l) => sum + l.minutes, 0);
}

export const TOTAL_LESSONS = Object.values(CATALOG).reduce((n, t) => n + t.lessons.length, 0);
