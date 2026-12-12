import type { TopicModule } from '../../content/module';
import { Hero } from './figures/Hero';
import { Overview } from './figures/Overview';

const mod: TopicModule = {
  Hero,
  Overview,
  lessons: {
    'how-prometheus-works': () => import('./lessons/how-prometheus-works'),
    'metric-types': () => import('./lessons/metric-types'),
    'labels-and-series': () => import('./lessons/labels-and-series'),
    'instrumenting-your-app': () => import('./lessons/instrumenting-your-app'),
    promql: () => import('./lessons/promql'),
    alerting: () => import('./lessons/alerting'),
    storage: () => import('./lessons/storage'),
  },
};

export default mod;
