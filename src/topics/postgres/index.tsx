import type { TopicModule } from '../../content/module';
import { Hero } from './figures/Hero';
import { Overview } from './figures/Overview';

const mod: TopicModule = {
  Hero,
  Overview,
  lessons: {
    'life-of-a-query': () => import('./lessons/life-of-a-query'),
    indexes: () => import('./lessons/indexes'),
    mvcc: () => import('./lessons/mvcc'),
    transactions: () => import('./lessons/transactions'),
    wal: () => import('./lessons/wal'),
    'replication-and-backups': () => import('./lessons/replication-and-backups'),
    'explain-and-pooling': () => import('./lessons/explain-and-pooling'),
  },
};

export default mod;
