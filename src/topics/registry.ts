import type { TopicSlug } from '../data/sites';
import type { TopicModule } from '../content/module';

export const TOPIC_MODULES: Record<TopicSlug, () => Promise<{ default: TopicModule }>> = {
  linux: () => import('./linux'),
  networking: () => import('./networking'),
  docker: () => import('./docker'),
  kubernetes: () => import('./kubernetes'),
  terraform: () => import('./terraform'),
  postgres: () => import('./postgres'),
  opentelemetry: () => import('./opentelemetry'),
  prometheus: () => import('./prometheus'),
  observability: () => import('./observability'),
  sre: () => import('./sre'),
  mcp: () => import('./mcp'),
};
