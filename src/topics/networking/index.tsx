import type { TopicModule } from '../../content/module';
import { Hero } from './figures/Hero';
import { Overview } from './figures/Overview';

const mod: TopicModule = {
  Hero,
  Overview,
  lessons: {
    'what-happens-when-you-click': () => import('./lessons/what-happens-when-you-click'),
    'packets-and-layers': () => import('./lessons/packets-and-layers'),
    'ip-addresses-and-subnets': () => import('./lessons/ip-addresses-and-subnets'),
    dns: () => import('./lessons/dns'),
    tcp: () => import('./lessons/tcp'),
    'ports-sockets-and-firewalls': () => import('./lessons/ports-sockets-and-firewalls'),
    tls: () => import('./lessons/tls'),
    'http-and-load-balancing': () => import('./lessons/http-and-load-balancing'),
  },
};

export default mod;
