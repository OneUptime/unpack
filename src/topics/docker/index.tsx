import type { TopicModule } from '../../content/module';
import { Hero } from './figures/Hero';
import { Overview } from './figures/Overview';

const mod: TopicModule = {
  Hero,
  Overview,
  lessons: {
    'what-is-a-container': () => import('./lessons/what-is-a-container'),
    'images-and-layers': () => import('./lessons/images-and-layers'),
    registries: () => import('./lessons/registries'),
    'container-lifecycle': () => import('./lessons/container-lifecycle'),
    volumes: () => import('./lessons/volumes'),
    networking: () => import('./lessons/networking'),
    compose: () => import('./lessons/compose'),
    debugging: () => import('./lessons/debugging'),
    'namespaces-and-cgroups': () => import('./lessons/namespaces-and-cgroups'),
    'production-images': () => import('./lessons/production-images'),
  },
};

export default mod;
