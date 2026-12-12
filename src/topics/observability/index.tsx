import type { TopicModule } from '../../content/module';
import { Hero } from './figures/Hero';
import { Overview } from './figures/Overview';

const mod: TopicModule = {
  Hero,
  Overview,
  lessons: {
    'monitoring-vs-observability': () => import('./lessons/monitoring-vs-observability'),
    signals: () => import('./lessons/signals'),
    percentiles: () => import('./lessons/percentiles'),
    'golden-signals': () => import('./lessons/golden-signals'),
    cardinality: () => import('./lessons/cardinality'),
    alerting: () => import('./lessons/alerting'),
    'investigating-the-unknown': () => import('./lessons/investigating-the-unknown'),
  },
};

export default mod;
