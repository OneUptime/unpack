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
      id: 'replication-and-backups',
      title: 'How do replicas and backups protect your data?',
      short: 'Replicas & backups',
      summary:
        'Standbys replay the primary’s WAL to keep a live copy you can fail over to, but they copy mistakes too, so base backups plus archived WAL let you rewind to any moment.',
      level: 'Advanced',
      minutes: 9,
      keywords: [
        'streaming replication',
        'standby',
        'read replica',
        'synchronous_commit',
        'replication lag',
        'failover',
        'pg_basebackup',
        'replication slot',
        'point-in-time recovery',
        'wal archiving',
      ],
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
  outcomes: [
    'Explain the four stages every query passes through — parse, rewrite, plan, execute — and why the plan decides how fast it runs.',
    'Predict whether a query will use an index or scan the whole table, and fix the ones that can’t, such as a search on `lower(email)`.',
    'Explain how MVCC lets readers and writers share a table without waiting, and debug the bloat that builds up when VACUUM falls behind.',
    'Choose between Read Committed, Repeatable Read and Serializable, and prevent lost updates and deadlocks in your own code.',
    'Describe how the write-ahead log brings back every committed transaction after a crash, and what `synchronous_commit = off` really risks.',
    'Find your costliest queries with `pg_stat_statements`, read an `EXPLAIN ANALYZE` plan to see where the time goes, and pool connections with PgBouncer.',
  ],
  glossary: [
    {
      term: 'Backend process',
      def: 'The server process Postgres starts for each client connection. It parses, plans and runs every query sent on that connection, and exits when the client disconnects.',
      lesson: 'life-of-a-query',
    },
    {
      term: 'Planner',
      def: 'The part of Postgres that decides how to run a query. It estimates a cost for each possible plan from table statistics, collected by `ANALYZE`, and hands the cheapest to the executor.',
      lesson: 'life-of-a-query',
    },
    {
      term: 'Shared buffers',
      def: 'Memory shared by every connection, where Postgres caches recently used 8 KB pages. A page found there costs about a microsecond; reading one from disk costs 100 to 1,000 times more.',
      lesson: 'life-of-a-query',
    },
    {
      term: 'Sequential scan',
      def: 'Reading a whole table, page by page, and testing every row. Postgres does it when no index fits, or when so many rows match that reading in order is cheaper.',
      lesson: 'indexes',
    },
    {
      term: 'B-tree index',
      def: 'Postgres’s default index: a column’s values kept sorted, each with its row’s address, in a wide, shallow tree of pages. Three or four page reads find one row among millions.',
      lesson: 'indexes',
    },
    {
      term: 'MVCC',
      def: 'Multiversion concurrency control. An update writes a new row version instead of overwriting the old one, and each query reads the versions committed as of its snapshot, so readers and writers never block each other.',
      lesson: 'mvcc',
    },
    {
      term: 'Dead tuple',
      def: 'An old row version, left behind by an `UPDATE` or `DELETE`, that no transaction can see anymore. It still takes space in its page and its indexes until VACUUM removes it.',
      lesson: 'mvcc',
    },
    {
      term: 'VACUUM',
      def: 'The cleanup that removes dead tuples and marks their space free for new rows, usually without shrinking the file. Autovacuum runs it for you once about 20% of a table’s rows are dead.',
      lesson: 'mvcc',
    },
    {
      term: 'Transaction',
      def: 'A group of statements that takes effect all together or not at all. Its changes stay invisible to everyone else until `COMMIT`, and disappear if it fails or ends with `ROLLBACK`.',
      lesson: 'transactions',
    },
    {
      term: 'Isolation level',
      def: 'How much of other transactions’ committed work yours can notice while it runs. Read Committed is the default; Repeatable Read and Serializable are stricter, and can fail with errors your code must retry.',
      lesson: 'transactions',
    },
    {
      term: 'Deadlock',
      def: 'Two transactions each waiting for a lock the other holds. Postgres detects the cycle and fails one of them with an error; locking rows in the same order everywhere prevents it.',
      lesson: 'transactions',
    },
    {
      term: 'Write-ahead log (WAL)',
      def: 'An append-only record of every change, forced to disk before `COMMIT` returns. Data files are updated later; after a crash, Postgres replays the log so no committed change is lost.',
      lesson: 'wal',
    },
    {
      term: 'Checkpoint',
      def: 'Writing every changed page from memory to the data files, so crash recovery only has to replay the WAL written after it. Postgres runs one every five minutes by default, or sooner under heavy writes.',
      lesson: 'wal',
    },
    {
      term: 'Streaming replication',
      def: 'A standby server that receives the primary’s WAL as it is written and replays it, so it stays a few milliseconds behind and can take over or serve reads.',
      lesson: 'replication-and-backups',
    },
    {
      term: 'Point-in-time recovery',
      def: 'Restoring a base backup, then replaying archived WAL up to a chosen moment, such as a second before a bad `DROP TABLE`. A replica can’t do this for you: it replays the mistake almost at once.',
      lesson: 'replication-and-backups',
    },
    {
      term: 'EXPLAIN ANALYZE',
      def: 'Runs a query for real and shows the plan Postgres chose, with estimated and actual rows and timings for every step. Plain `EXPLAIN` shows the plan and its estimates without running anything.',
      lesson: 'explain-and-pooling',
    },
    {
      term: 'Connection pooler',
      def: 'A proxy such as PgBouncer that apps connect to instead of Postgres. Every real connection is a whole backend process, so the pooler lets thousands of clients share a few dozen of them.',
      lesson: 'explain-and-pooling',
    },
  ],
  faq: [
    {
      q: 'Why is my Postgres query slow even with an index?',
      a: 'Usually because the index can’t help that query, or the planner decides it won’t. An index is sorted by exactly what you indexed, so `lower(email) = …` or a `LIKE` pattern starting with `%` can’t use a plain index on `email`. When a query matches a large share of the rows, a sequential scan really is cheaper. If `EXPLAIN ANALYZE` shows estimated and actual rows 10× apart or more, run `ANALYZE` to refresh the statistics.',
    },
    {
      q: 'Do reads block writes in Postgres?',
      a: 'No. Thanks to MVCC, a plain `SELECT` reads the row versions in its snapshot while writers add new versions alongside, so neither waits for the other. Writers do wait for each other when they change the same row, and most schema changes, such as `ALTER TABLE`, wait for running reads. To stop others changing a row between your read and your write, read it with `SELECT … FOR UPDATE`.',
    },
    {
      q: 'Why doesn’t my Postgres table get smaller after I delete rows?',
      a: 'Because `DELETE` only marks row versions as dead; other transactions may still need them. VACUUM, usually run by autovacuum, later makes the space reusable inside the table, but rarely returns it to the operating system. If the table keeps growing anyway, look for a session stuck `idle in transaction`, which stops VACUUM from cleaning up. `VACUUM FULL` shrinks the file, but blocks all reads and writes while it rewrites the table.',
    },
    {
      q: 'Which transaction isolation level should I use in Postgres?',
      a: 'Usually the default, Read Committed, plus care wherever you read a value and write it back: do the arithmetic in SQL (`SET balance = balance + 10`) or lock the row with `SELECT … FOR UPDATE`. Pick Repeatable Read when a report needs one consistent picture across several queries, and Serializable when correctness depends on what other transactions read. Both can fail with error `40001`, so use them only with code that retries the transaction.',
    },
    {
      q: 'Can Postgres lose data if the server crashes?',
      a: 'Not committed data, with default settings. `COMMIT` returns only after the transaction’s WAL records are flushed to disk, and on restart Postgres replays the log, so every committed change comes back. Setting `synchronous_commit = off` risks the last fraction of a second of commits; `fsync = off` risks corrupting the database. A crash is not a dead disk, though: for that you need replicas and backups.',
    },
    {
      q: 'Do I need PgBouncer if my app already has a connection pool?',
      a: 'Often, yes, once you run more than a few app instances. Each instance keeps its own pool open, so 10 instances with 20 connections each can hold 200, double the default `max_connections` of 100, and every one is a backend process using memory. PgBouncer sits in between and lets thousands of clients share a few dozen real connections. With a handful of instances well under the limit, the app’s pool is enough.',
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
      { cmd: 'SELECT application_name, state, sync_state, replay_lag FROM pg_stat_replication;', does: 'How far behind each standby is' },
      { cmd: 'SELECT slot_name, active, restart_lsn FROM pg_replication_slots;', does: 'Replication slots, and whether a standby is still using each one' },
      { cmd: '\\d+ orders', does: 'psql: columns, indexes and size of a table' },
    ],
  },
};
