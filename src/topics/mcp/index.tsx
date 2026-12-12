import type { TopicModule } from '../../content/module';
import { Hero } from './figures/Hero';
import { Overview } from './figures/Overview';

const mod: TopicModule = {
  Hero,
  Overview,
  lessons: {
    'what-is-mcp': () => import('./lessons/what-is-mcp'),
    architecture: () => import('./lessons/architecture'),
    'tools-resources-prompts': () => import('./lessons/tools-resources-prompts'),
    'a-tool-call': () => import('./lessons/a-tool-call'),
    transports: () => import('./lessons/transports'),
    security: () => import('./lessons/security'),
    'designing-tools': () => import('./lessons/designing-tools'),
    'build-a-server': () => import('./lessons/build-a-server'),
  },
};

export default mod;
