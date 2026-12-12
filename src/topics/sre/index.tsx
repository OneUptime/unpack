import type { TopicModule } from '../../content/module';
import { Hero } from './figures/Hero';
import { Overview } from './figures/Overview';

const mod: TopicModule = {
  Hero,
  Overview,
  lessons: {
    'slis-and-slos': () => import('./lessons/slis-and-slos'),
    'error-budgets': () => import('./lessons/error-budgets'),
    'burn-rate-alerts': () => import('./lessons/burn-rate-alerts'),
    dependencies: () => import('./lessons/dependencies'),
    'on-call': () => import('./lessons/on-call'),
    'incident-response': () => import('./lessons/incident-response'),
    'safe-releases': () => import('./lessons/safe-releases'),
    postmortems: () => import('./lessons/postmortems'),
  },
};

export default mod;
