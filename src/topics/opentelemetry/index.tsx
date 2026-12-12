import type { TopicModule } from '../../content/module';
import { Hero } from './figures/Hero';
import { Overview } from './figures/Overview';

const mod: TopicModule = {
  Hero,
  Overview,
  lessons: {
    'what-is-opentelemetry': () => import('./lessons/what-is-opentelemetry'),
    'traces-and-spans': () => import('./lessons/traces-and-spans'),
    'context-propagation': () => import('./lessons/context-propagation'),
    instrumentation: () => import('./lessons/instrumentation'),
    'metrics-and-logs': () => import('./lessons/metrics-and-logs'),
    collector: () => import('./lessons/collector'),
    sampling: () => import('./lessons/sampling'),
  },
};

export default mod;
