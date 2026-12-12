import type { TopicMeta } from '../../content/types.ts';

export const postgres: TopicMeta = {
  slug: 'postgres',
  headline: 'Postgres, unpacked.',
  next: ['observability', 'opentelemetry'],
  lessons: [
    {
      id: 'life-of-a-query',
      title: 'What happens when Postgres runs a query?',
      short: 'Life of a query',
      summary:
        'Every query is parsed, rewritten, planned and executed — and the plan the planner picks decides whether it takes a millisecond or a minute.',
      level: 'Beginner',
      minutes: 7,
      keywords: ['parser', 'planner', 'executor', 'query plan', 'statistics'],
    },
    {
      id: 'indexes',
      title: 'Why do indexes make queries fast?',
      short: 'Indexes',
      summary:
        'A B-tree index keeps keys sorted in a shallow tree, so Postgres can jump straight to the rows it needs instead of reading the whole table.',
      level: 'Beginner',
      minutes: 8,
      keywords: ['b-tree', 'sequential scan', 'index scan', 'selectivity', 'composite index'],
    },
    {
      id: 'mvcc',
      title: 'How can people read and write the same table at once?',
      short: 'MVCC & VACUUM',
      summary:
        'Postgres never overwrites a row in place — it writes a new version, so readers keep a consistent snapshot, and VACUUM later clears out old versions.',
      level: 'Intermediate',
      minutes: 8,
      keywords: ['mvcc', 'xmin', 'xmax', 'dead tuples', 'vacuum', 'autovacuum', 'bloat'],
    },
    {
      id: 'transactions',
      title: 'What do transactions and isolation levels protect you from?',
      short: 'Transactions',
      summary:
        'A transaction makes a group of changes all-or-nothing; the isolation level decides which surprises from other transactions you can still see.',
      level: 'Intermediate',
      minutes: 8,
      keywords: ['acid', 'read committed', 'repeatable read', 'serializable', 'lost update', 'locks'],
    },
    {
      id: 'wal',
      title: 'How does Postgres survive a crash?',
      short: 'WAL & recovery',
      summary:
        'Every change is written to the write-ahead log before the data files, so after a crash Postgres replays the log and loses nothing that was committed.',
      level: 'Advanced',
      minutes: 7,
      keywords: ['write-ahead log', 'checkpoint', 'fsync', 'crash recovery', 'replication'],
    },
    {
      id: 'explain-and-pooling',
      title: 'How do you find and fix a slow query?',
      short: 'EXPLAIN & pooling',
      summary:
        'EXPLAIN ANALYZE shows the plan Postgres chose and where the time went; connection pooling stops thousands of clients from exhausting the server.',
      level: 'Advanced',
      minutes: 8,
      keywords: ['explain analyze', 'pgbouncer', 'max_connections', 'slow query', 'pg_stat_statements'],
    },
  ],
  cheatsheet: {
    title: 'SQL and psql for looking under the hood',
    items: [
      { cmd: 'EXPLAIN ANALYZE SELECT * FROM orders WHERE customer_id = 42;', does: 'Run a query and show the plan with real timings' },
      { cmd: 'CREATE INDEX CONCURRENTLY idx_orders_customer ON orders (customer_id);', does: 'Add an index without blocking writes' },
      { cmd: "SELECT pid, state, query FROM pg_stat_activity WHERE state <> 'idle';", does: 'What every connection is doing right now' },
      { cmd: 'SELECT relname, n_dead_tup FROM pg_stat_user_tables ORDER BY n_dead_tup DESC;', does: 'Tables with the most dead row versions' },
      { cmd: 'VACUUM (VERBOSE, ANALYZE) orders;', does: 'Clean dead rows and refresh planner statistics' },
      { cmd: 'BEGIN ISOLATION LEVEL REPEATABLE READ;', does: 'Start a transaction that sees one stable snapshot' },
      { cmd: 'SELECT * FROM pg_locks WHERE NOT granted;', does: 'Find queries waiting on a lock' },
      { cmd: 'SELECT pg_cancel_backend(12345);', does: 'Cancel a running query politely' },
      { cmd: "SELECT pg_size_pretty(pg_total_relation_size('orders'));", does: 'How much disk a table and its indexes use' },
      { cmd: 'SHOW max_connections;', does: 'How many connections the server allows' },
      { cmd: '\\d+ orders', does: 'psql: columns, indexes and size of a table' },
    ],
  },
};
