import type { TopicModule } from '../../content/module';
import { Hero } from './figures/Hero';
import { Overview } from './figures/Overview';

const mod: TopicModule = {
  Hero,
  Overview,
  lessons: {
    'desired-state': () => import('./lessons/desired-state'),
    'control-plane': () => import('./lessons/control-plane'),
    'deployments-and-probes': () => import('./lessons/deployments-and-probes'),
    'config-and-secrets': () => import('./lessons/config-and-secrets'),
    'services-and-ingress': () => import('./lessons/services-and-ingress'),
    'scheduling-and-resources': () => import('./lessons/scheduling-and-resources'),
    autoscaling: () => import('./lessons/autoscaling'),
    debugging: () => import('./lessons/debugging'),
  },
};

export default mod;
