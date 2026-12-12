import type { TopicModule } from '../../content/module';
import { Hero } from './figures/Hero';
import { Overview } from './figures/Overview';

const mod: TopicModule = {
  Hero,
  Overview,
  lessons: {
    'infrastructure-as-code': () => import('./lessons/infrastructure-as-code'),
    'plan-and-apply': () => import('./lessons/plan-and-apply'),
    'dependency-graph': () => import('./lessons/dependency-graph'),
    state: () => import('./lessons/state'),
    'remote-state-and-locking': () => import('./lessons/remote-state-and-locking'),
    'lifecycle-and-loops': () => import('./lessons/lifecycle-and-loops'),
    'providers-and-init': () => import('./lessons/providers-and-init'),
    'modules-and-workflow': () => import('./lessons/modules-and-workflow'),
  },
};

export default mod;
