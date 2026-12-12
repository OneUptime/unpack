import type { TopicModule } from '../../content/module';
import { Hero } from './figures/Hero';
import { Overview } from './figures/Overview';

const mod: TopicModule = {
  Hero,
  Overview,
  lessons: {
    'kernel-and-syscalls': () => import('./lessons/kernel-and-syscalls'),
    processes: () => import('./lessons/processes'),
    'files-and-permissions': () => import('./lessons/files-and-permissions'),
    memory: () => import('./lessons/memory'),
    'cpu-and-load': () => import('./lessons/cpu-and-load'),
    'services-and-systemd': () => import('./lessons/services-and-systemd'),
    'namespaces-and-cgroups': () => import('./lessons/namespaces-and-cgroups'),
    'debugging-toolkit': () => import('./lessons/debugging-toolkit'),
  },
};

export default mod;
