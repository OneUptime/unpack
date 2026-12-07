import {
  Callout,
  ChapterSection,
  CodeBlock,
  ConceptGrid,
  DeepDive,
  KeyPoints,
  QuickCheck,
} from '../../components/LearningBlocks';
import { SiteLayout } from '../../components/SiteLayout';
import { SITES, type ChapterMeta, type SiteSlug } from '../../data/sites';
import { ExplainAndPoolerLab } from './ExplainAndPoolerLab';
import { IndexRaceLab } from './IndexRaceLab';
import { IsolationLab } from './IsolationLab';
import { MvccVacuumLab } from './MvccVacuumLab';
import { PostgresHeroVisual } from './PostgresHeroVisual';
import { QueryPipelineLab } from './QueryPipelineLab';
import { WalRecoveryLab } from './WalRecoveryLab';

const CHAPTERS: ChapterMeta[] = [
  {
    id: 'query-pipeline-and-pages',
    number: '01',
    title: 'Life of a SQL Query & 8 KB Storage Pages',
    difficulty: 'Beginner',
    readTime: '6 min · Lab 1',
  },
  {
    id: 'indexes-decoded',
    number: '02',
    title: 'Indexes Decoded: B-Tree, GIN, GiST & BRIN',
    difficulty: 'Beginner',
    readTime: '7 min · Lab 2',
  },
  {
    id: 'mvcc-and-autovacuum',
    number: '03',
    title: 'MVCC, Dead Tuples & AUTOVACUUM',
    difficulty: 'Intermediate',
    readTime: '7 min · Lab 3',
  },
  {
    id: 'wal-and-crash-recovery',
    number: '04',
    title: 'Write-Ahead Log (WAL) & Crash Recovery',
    difficulty: 'Intermediate',
    readTime: '6 min · Lab 4',
  },
  {
    id: 'transactions-isolation-locks',
    number: '05',
    title: 'Transactions, Isolation Levels & Locks',
    difficulty: 'Intermediate',
    readTime: '7 min · Lab 5',
  },
  {
    id: 'explain-and-pgbouncer',
    number: '06',
    title: 'EXPLAIN ANALYZE & Connection Pooling (PgBouncer)',
    difficulty: 'Advanced',
    readTime: '7 min · Lab 6',
  },
  {
    id: 'replication-and-production',
    number: '07',
    title: 'Streaming Replication & Production Playbook',
    difficulty: 'Advanced',
    readTime: '5 min',
  },
];

export default function PostgresSite({
  onNavigateSite,
}: {
  onNavigateSite?: (slug: SiteSlug) => void;
}) {
  return (
    <SiteLayout
      site={SITES.postgres}
      chapters={CHAPTERS}
      heroVisual={<PostgresHeroVisual />}
      onNavigateSite={onNavigateSite}
    >
      {/* ================================================================= */}
      {/* CHAPTER 01: Life of a SQL Query & 8 KB Storage Pages              */}
      {/* ================================================================= */}
      <ChapterSection
        id="query-pipeline-and-pages"
        number="01"
        title="Life of a SQL Query & Storage Pages (8 KB Blocks)"
        subtitle="Every SQL query runs a four-stage pipeline to fetch 8 KB pages from memory or disk."
        difficulty="Beginner"
        readTime="6 min · Lab 1"
      >
        <KeyPoints
          title="How Postgres executes a query"
          points={[
            {
              lead: 'Four-stage pipeline.',
              text: 'Every query passes through Parser, Rewriter, Cost-Based Planner, and Executor before touching rows.',
            },
            {
              lead: '8 KB pages.',
              text: 'Postgres never reads single rows; it loads entire 8,192-byte blocks from disk.',
            },
            {
              lead: 'Shared Buffers RAM.',
              text: 'Hot 8 KB pages stay cached in memory so repeat lookups finish in microseconds.',
            },
            {
              lead: 'Physical ctid addresses.',
              text: 'Every row carries a hidden (page, slot) pointer showing its exact block location.',
            },
          ]}
        />

        <QueryPipelineLab />

        <ConceptGrid
          cols={2}
          items={[
            {
              title: '1. Parser & Analyzer',
              badge: 'AST Tree',
              description:
                'Validates SQL syntax and resolves table, column, and type names from system catalogs.',
            },
            {
              title: '2. Rewriter',
              badge: 'pg_rewrite',
              description:
                'Expands views and database rules into underlying queries before optimization begins.',
            },
            {
              title: '3. Cost-Based Planner',
              badge: 'Optimizer',
              description:
                'Uses table statistics to estimate scan and join costs, choosing the cheapest plan.',
            },
            {
              title: '4. Executor',
              badge: '8 KB Pages',
              description:
                'Runs the plan tree, reading 8 KB pages from Shared Buffers or SSD.',
            },
          ]}
        />

        <Callout type="analogy" title="Analogy: A Library of 8 KB Binder Pages">
          Think of every table as a cabinet of uniform <strong>8 KB pages</strong> loaded whole into
          a RAM desk called <strong>Shared Buffers</strong>. Once a page sits in RAM, neighboring
          rows read in microseconds instead of waiting on SSD.
        </Callout>

        <CodeBlock
          filename="inspect-storage-pages.sql"
          language="sql"
          code={`-- Inspect each row's physical (8 KB page #, slot #) address
SELECT ctid, id, email FROM users LIMIT 5;

-- Check total 8 KB pages and heap size on disk
SELECT relpages AS pages_8kb, pg_size_pretty(pg_relation_size('users')) AS heap_size
FROM pg_class WHERE relname = 'users';

SHOW shared_buffers; -- Typically ~25% of server RAM`}
        />

        <DeepDive title="TOAST: Storing Rows or JSONB Larger Than 8 KB">
          <ul className="list-disc pl-5 space-y-2">
            <li>
              <strong>8 KB tuple ceiling:</strong> Standard heap rows cannot span multiple 8 KB
              pages, so values over ~2 KB trigger TOAST automatically.
            </li>
            <li>
              <strong>Inline compression first:</strong> Postgres compresses wide{' '}
              <code className="font-mono text-xs">TEXT</code> and{' '}
              <code className="font-mono text-xs">JSONB</code> values using{' '}
              <code className="font-mono text-xs">pglz</code> or fast{' '}
              <code className="font-mono text-xs">lz4</code> (PG 14+).
            </li>
            <li>
              <strong>Out-of-line chunking:</strong> Still-oversized values slice into ~2 KB chunks
              in a hidden <code className="font-mono text-xs">pg_toast_*</code> table, leaving an
              18-byte pointer.
            </li>
            <li>
              <strong>Faster scans:</strong> Queries skipping large columns never touch the TOAST
              table, keeping main heap pages lean.
            </li>
          </ul>
        </DeepDive>
      </ChapterSection>

      {/* ================================================================= */}
      {/* CHAPTER 02: Indexes Decoded                                       */}
      {/* ================================================================= */}
      <ChapterSection
        id="indexes-decoded"
        number="02"
        title="Indexes Decoded (B-Tree, GIN, GiST, BRIN & Composite Order)"
        subtitle="A well-chosen index shrinks scans from 180 ms to 0.4 ms, while excess indexes slow writes."
        difficulty="Beginner"
        readTime="7 min · Lab 2"
      >
        <KeyPoints
          title="How Postgres indexes work"
          points={[
            {
              lead: 'Sequential vs index.',
              text: 'Without an index, Postgres reads every 8 KB table page from start to finish.',
            },
            {
              lead: 'Sorted B-Tree jumps.',
              text: 'A B-Tree jumps Root → Branch → Leaf in three hops to locate a ctid.',
            },
            {
              lead: 'Leftmost column order.',
              text: 'Put equality (=) columns first and range or ORDER BY columns last in composite indexes.',
            },
            {
              lead: 'Specialized index types.',
              text: 'Use GIN for JSONB search, GiST for geo ranges, and BRIN for append-only logs.',
            },
          ]}
        />

        <IndexRaceLab />

        <Callout type="analogy" title="Analogy: 1,000-Page Textbook vs Back-of-Book Index">
          Scanning an unindexed table is flipping all 1,000 textbook pages to find one term. A
          B-Tree jumps straight to the alphabetical index and hands you the exact page in three
          hops.
        </Callout>

        <Callout type="warning" title="Write Amplification & Blocking Builds">
          Every <code className="font-mono text-xs">INSERT</code> and most{' '}
          <code className="font-mono text-xs">UPDATE</code>s must maintain every index on that
          table, multiplying I/O and WAL. Plain <code className="font-mono text-xs">CREATE INDEX</code>{' '}
          blocks writes—always use{' '}
          <code className="font-mono text-xs font-bold">CREATE INDEX CONCURRENTLY</code> in
          production.
        </Callout>

        <CodeBlock
          tabs={[
            {
              label: 'Composite, Partial & Covering',
              language: 'sql',
              code: `-- Composite: equality (=) first, range/sort second
CREATE INDEX CONCURRENTLY idx_orders_tenant_created ON orders (tenant_id, created_at DESC);

-- Partial: index only the hot pending subset
CREATE INDEX CONCURRENTLY idx_orders_open ON orders (created_at) WHERE status = 'pending';

-- Covering: enable Index-Only Scans without heap lookups
CREATE INDEX CONCURRENTLY idx_users_email_cover ON users (email) INCLUDE (plan, status);`,
            },
            {
              label: 'JSONB (GIN) & Logs (BRIN)',
              language: 'sql',
              code: `-- Fast JSONB containment (@>) lookups
CREATE INDEX CONCURRENTLY idx_events_meta_gin ON events USING GIN (metadata jsonb_path_ops);

-- Tiny kilobyte-scale index for append-only timestamps
CREATE INDEX CONCURRENTLY idx_logs_ts_brin ON request_logs USING BRIN (created_at);`,
            },
          ]}
        />

        <QuickCheck
          question="You created a composite B-Tree index on orders(tenant_id, created_at). Which query CANNOT seek straight into this index?"
          options={[
            'SELECT * FROM orders WHERE tenant_id = 99;',
            "SELECT * FROM orders WHERE tenant_id = 99 AND created_at > now() - interval '1 day';",
            "SELECT * FROM orders WHERE created_at > now() - interval '1 day';",
            'SELECT * FROM orders WHERE tenant_id = 99 ORDER BY created_at DESC LIMIT 10;',
          ]}
          correctIndex={2}
          explanation="Because tenant_id is the leftmost key, created_at is only sorted inside each tenant bucket. Filtering solely on created_at skips the leading prefix and forces a scan."
        />
      </ChapterSection>

      {/* ================================================================= */}
      {/* CHAPTER 03: MVCC, Dead Tuples & AUTOVACUUM                        */}
      {/* ================================================================= */}
      <ChapterSection
        id="mvcc-and-autovacuum"
        number="03"
        title="MVCC, Dead Tuples & AUTOVACUUM"
        subtitle="Readers never block writers in PostgreSQL because every UPDATE writes a brand-new row version."
        difficulty="Intermediate"
        readTime="7 min · Lab 3"
      >
        <KeyPoints
          title="How MVCC eliminates reader/writer locks"
          points={[
            {
              lead: 'Copy-on-write updates.',
              text: 'Every UPDATE secretly marks the old tuple dead and inserts a new row version.',
            },
            {
              lead: 'Visibility via xmin/xmax.',
              text: 'Each row stores birth and death transaction IDs so snapshots see consistent state.',
            },
            {
              lead: 'Zero reader blocking.',
              text: 'Analytics queries read older row versions cleanly while concurrent checkouts write new ones.',
            },
            {
              lead: 'AUTOVACUUM cleanup.',
              text: 'Background workers reclaim dead tuple space once no active snapshot needs those versions.',
            },
          ]}
        />

        <MvccVacuumLab />

        <ConceptGrid
          cols={3}
          items={[
            {
              title: 'xmin (Birth TXID)',
              badge: 'Created By',
              description:
                'Transaction ID that inserted this row version; older snapshots ignore it completely.',
            },
            {
              title: 'xmax (Death TXID)',
              badge: 'Replaced By',
              description:
                'Stays 0 while live, then records the updating transaction ID for old snapshots.',
            },
            {
              title: 'AUTOVACUUM',
              badge: 'Garbage Collector',
              description:
                'Reclaims dead tuple slots for reuse and refreshes planner statistics automatically.',
            },
          ]}
        />

        <Callout type="analogy" title="Analogy: Immutable Printed Contracts">
          Reading a row during an update is like reading v1 of a contract while a coworker prints v2
          next door. Once everyone finishes reading v1, <strong>AUTOVACUUM</strong> recycles the old
          sheets.
        </Callout>

        <Callout type="warning" title="Idle-in-Transaction Sessions Trigger Table Bloat">
          A forgotten <code className="font-mono text-xs">BEGIN</code> left idle pins the snapshot
          horizon and stops AUTOVACUUM from reclaiming dead tuples database-wide. Always enforce{' '}
          <code className="font-mono text-xs font-bold">
            idle_in_transaction_session_timeout = &apos;60s&apos;
          </code>
          .
        </Callout>

        <CodeBlock
          filename="monitor-bloat-and-autovacuum.sql"
          language="sql"
          code={`-- Spot tables accumulating dead tuples
SELECT relname, n_live_tup, n_dead_tup, last_autovacuum
FROM pg_stat_user_tables
ORDER BY n_dead_tup DESC
LIMIT 10;

-- Terminate forgotten open transactions automatically
ALTER DATABASE app_prod SET idle_in_transaction_session_timeout = '60s';`}
        />

        <DeepDive title="Transaction ID (XID) Wraparound & Anti-Wraparound Freezing">
          <ul className="list-disc pl-5 space-y-2">
            <li>
              <strong>32-bit circular counter:</strong> Postgres transaction IDs hold ~4.2 billion
              values—2 billion in the past and 2 billion in the future.
            </li>
            <li>
              <strong>Wraparound danger:</strong> If a 2-billion-transaction-old row keeps its raw{' '}
              <code className="font-mono text-xs">xmin</code>, wraparound makes it look created in
              the future and vanish.
            </li>
            <li>
              <strong>Automatic freezing:</strong> <code className="font-mono text-xs">AUTOVACUUM</code>{' '}
              runs <code className="font-mono text-xs">VACUUM FREEZE</code> to stamp old committed
              rows as permanently visible forever.
            </li>
            <li>
              <strong>Never disable AUTOVACUUM:</strong> Monitor{' '}
              <code className="font-mono text-xs">age(datfrozenxid)</code> and tune autovacuum to be
              more aggressive on hot tables so writes never halt.
            </li>
          </ul>
        </DeepDive>
      </ChapterSection>

      {/* ================================================================= */}
      {/* CHAPTER 04: Write-Ahead Log (WAL), Checkpoints & Crash Recovery   */}
      {/* ================================================================= */}
      <ChapterSection
        id="wal-and-crash-recovery"
        number="04"
        title="Write-Ahead Log (WAL), Checkpoints & Crash Recovery"
        subtitle="Sequential WAL writes give PostgreSQL fast commits and zero data loss through sudden power cuts."
        difficulty="Intermediate"
        readTime="6 min · Lab 4"
      >
        <KeyPoints
          title="How WAL guarantees ACID durability"
          points={[
            {
              lead: 'Sequential beats random.',
              text: 'Appending one sequential WAL record is far faster than flushing scattered 8 KB pages.',
            },
            {
              lead: 'Log before commit.',
              text: 'Postgres fsyncs the WAL record to disk before acknowledging COMMIT OK to clients.',
            },
            {
              lead: 'Batched checkpoints.',
              text: 'Background checkpoints periodically flush dirty RAM pages to data files and recycle old WAL.',
            },
            {
              lead: 'Automatic crash replay.',
              text: 'After a crash, Postgres replays pg_wal from the last checkpoint with zero lost commits.',
            },
          ]}
        />

        <WalRecoveryLab />

        <Callout type="analogy" title="Analogy: The Bank Teller’s Fireproof Ledger">
          A teller logs each deposit in one sequential ledger before handing you a receipt, rather
          than reorganizing vault cabinets mid-line. Later, a clerk updates the cabinets in
          batches—and if power fails, the ledger replays every receipt.
        </Callout>

        <Callout type="takeaway" title="Tune Checkpoints for Smooth Latency">
          A tiny <code className="font-mono text-xs">max_wal_size</code> triggers back-to-back
          checkpoints and periodic I/O spikes under heavy writes. Raise{' '}
          <code className="font-mono text-xs">max_wal_size</code> and keep{' '}
          <code className="font-mono text-xs">checkpoint_completion_target = 0.9</code> to spread
          disk writes evenly.
        </Callout>

        <CodeBlock
          filename="postgresql.conf (WAL & Checkpoints)"
          language="ini"
          code={`# Durability & Write-Ahead Log
wal_level = replica                 # Enables PITR & streaming replicas
synchronous_commit = on             # Fsync WAL before COMMIT OK
wal_compression = lz4               # Shrinks WAL size & replication traffic

# Smooth Checkpoints
checkpoint_timeout = 15min
max_wal_size = 8GB
checkpoint_completion_target = 0.9  # Spread writes across 90% of interval`}
        />

        <QuickCheck
          question="A server loses power 50 ms after PostgreSQL returns COMMIT OK while the modified 8 KB heap page is still dirty only in RAM. What happens on restart?"
          options={[
            "The committed transaction is permanently lost because Data Files weren't updated yet.",
            'PostgreSQL reads pg_wal from the last CHECKPOINT LSN forward and replays the committed record with zero data loss.',
            "The database becomes corrupted and must be restored from last night's backup.",
            'PostgreSQL asks the client application to resend the COMMIT automatically.',
          ]}
          correctIndex={1}
          explanation="Because synchronous_commit = on guarantees the sequential WAL record is fsynced to disk before COMMIT OK returns, crash recovery replays every committed LSN after the last checkpoint with 100% durability."
        />
      </ChapterSection>

      {/* ================================================================= */}
      {/* CHAPTER 05: Transactions, Isolation Levels & Locks                */}
      {/* ================================================================= */}
      <ChapterSection
        id="transactions-isolation-locks"
        number="05"
        title="Transactions, Isolation Levels & Locks"
        subtitle="Your isolation level decides whether concurrent race conditions slip through or abort safely."
        difficulty="Intermediate"
        readTime="7 min · Lab 5"
      >
        <KeyPoints
          title="Transactions, isolation & locks at a glance"
          points={[
            {
              lead: 'No dirty reads.',
              text: 'PostgreSQL upgrades READ UNCOMMITTED to READ COMMITTED, making dirty reads strictly impossible.',
            },
            {
              lead: 'Three real levels.',
              text: 'Choose between READ COMMITTED (default), REPEATABLE READ (snapshot), and SERIALIZABLE (strictest).',
            },
            {
              lead: 'Retry serialization errors.',
              text: 'Stricter levels abort conflicting writes with SQLSTATE 40001, requiring an application retry loop.',
            },
            {
              lead: 'Guard DDL locks.',
              text: 'ALTER TABLE queues behind slow reads and stalls every incoming query without lock_timeout.',
            },
          ]}
        />

        <IsolationLab />

        <ConceptGrid
          cols={3}
          items={[
            {
              title: 'READ COMMITTED',
              badge: 'Default',
              description:
                'Takes a fresh MVCC snapshot per SQL statement; fast, though repeat reads may change.',
            },
            {
              title: 'REPEATABLE READ',
              badge: 'Snapshot',
              description:
                'Pins one snapshot per transaction, blocking non-repeatable reads and conflicting same-row updates.',
            },
            {
              title: 'SERIALIZABLE',
              badge: 'Strictest · SSI',
              description:
                'Tracks cross-row read/write dependencies to prevent write skew; apps must retry SQLSTATE 40001.',
            },
          ]}
        />

        <Callout type="warning" title="Never Run ALTER TABLE Without lock_timeout">
          A waiting <code className="font-mono text-xs">ALTER TABLE</code> ACCESS EXCLUSIVE lock
          blocks every new SELECT and INSERT behind it, stalling your entire app. Always set{' '}
          <code className="font-mono text-xs font-bold">SET LOCAL lock_timeout = &apos;2s&apos;;</code>{' '}
          so migrations fail fast and retry safely.
        </Callout>

        <CodeBlock
          tabs={[
            {
              label: 'Safe Migration (lock_timeout)',
              language: 'sql',
              code: `BEGIN;
SET LOCAL lock_timeout = '2s';
SET LOCAL statement_timeout = '5s';
-- Instant metadata-only change on PG 11+
ALTER TABLE orders ADD COLUMN currency TEXT NOT NULL DEFAULT 'USD';
COMMIT;`,
            },
            {
              label: 'Job Queue (SKIP LOCKED)',
              language: 'sql',
              code: `-- Let 50 concurrent workers claim distinct jobs without waiting
WITH next_job AS (
  SELECT id FROM background_jobs
  WHERE status = 'queued' ORDER BY created_at
  FOR UPDATE SKIP LOCKED LIMIT 1
)
UPDATE background_jobs SET status = 'running', started_at = now()
FROM next_job WHERE background_jobs.id = next_job.id RETURNING background_jobs.*;`,
            },
          ]}
        />
      </ChapterSection>

      {/* ================================================================= */}
      {/* CHAPTER 06: Reading EXPLAIN ANALYZE & PgBouncer                   */}
      {/* ================================================================= */}
      <ChapterSection
        id="explain-and-pgbouncer"
        number="06"
        title="Reading EXPLAIN ANALYZE & Connection Pooling (PgBouncer)"
        subtitle="Diagnose slow queries bottom-up with BUFFERS, and multiplex thousands of sockets safely via PgBouncer."
        difficulty="Advanced"
        readTime="7 min · Lab 6"
      >
        <KeyPoints
          title="Query diagnostics & connection scaling"
          points={[
            {
              lead: 'Read trees bottom-up.',
              text: 'Start at the deepest indented node in EXPLAIN ANALYZE to trace where rows originate.',
            },
            {
              lead: 'Trust BUFFERS counts.',
              text: 'Page hits and reads measure deterministic I/O work even when cache warmth fluctuates.',
            },
            {
              lead: 'Process-per-connection cost.',
              text: 'Each direct Postgres socket forks an OS backend consuming ~9.5 MB RAM and CPU overhead.',
            },
            {
              lead: 'PgBouncer transaction pooling.',
              text: 'Multiplex 2,000+ mostly-idle app connections onto 20–50 warm Postgres backend processes cleanly.',
            },
          ]}
        />

        <ExplainAndPoolerLab />

        <ConceptGrid
          cols={3}
          items={[
            {
              title: '1. Row Misestimates',
              badge: 'Stale ANALYZE',
              description:
                'Huge gaps between estimated and actual rows mislead the planner; run ANALYZE.',
            },
            {
              title: '2. High shared read',
              badge: 'Disk I/O',
              description:
                'shared hit means RAM microseconds; high shared read signals slow disk scans or missing indexes.',
            },
            {
              title: '3. loops=N Multiplier',
              badge: 'Hidden Time',
              description:
                'Multiply per-loop actual time by loops=N to reveal hidden nested-loop bottlenecks.',
            },
          ]}
        />

        <Callout type="takeaway" title="Always Pass BUFFERS to EXPLAIN ANALYZE">
          Wall-clock milliseconds swing wildly between warm and cold caches, while{' '}
          <code className="font-mono text-xs">BUFFERS</code> counts exact 8 KB pages touched.
          Cutting total buffers from 1,800 to 22 guarantees a dramatic speedup under any load.
        </Callout>

        <CodeBlock
          tabs={[
            {
              label: 'EXPLAIN (ANALYZE, BUFFERS)',
              language: 'sql',
              code: `-- Wrap write queries in BEGIN; ... ROLLBACK; because ANALYZE executes!
EXPLAIN (ANALYZE, BUFFERS)
SELECT o.id, u.email, o.total_cents
FROM orders o
JOIN users u ON u.id = o.user_id
WHERE o.status = 'paid'
ORDER BY o.created_at DESC
LIMIT 20;`,
            },
            {
              label: 'pgbouncer.ini (Transaction Mode)',
              language: 'ini',
              code: `[databases]
app_prod = host=10.0.1.25 port=5432 dbname=app_prod

[pgbouncer]
listen_port = 6432
auth_type = scram-sha-256
pool_mode = transaction
max_client_conn = 2500
default_pool_size = 40          # 2,500 sockets -> 40 backends`,
            },
          ]}
        />
      </ChapterSection>

      {/* ================================================================= */}
      {/* CHAPTER 07: Streaming Replication & Production Playbook           */}
      {/* ================================================================= */}
      <ChapterSection
        id="replication-and-production"
        number="07"
        title="Streaming Replication, High Availability & Production Playbook"
        subtitle="Stream WAL to read replicas, guarantee zero-loss failover, and diagnose live bottlenecks in seconds."
        difficulty="Advanced"
        readTime="5 min"
      >
        <KeyPoints
          title="High availability & production essentials"
          points={[
            {
              lead: 'Real-time WAL streaming.',
              text: 'Primary walsender streams WAL bytes over TCP to standby walreceiver replicas continuously.',
            },
            {
              lead: 'Sync vs async.',
              text: 'Async replicas add zero write latency; sync standbys guarantee zero data loss (RPO = 0).',
            },
            {
              lead: 'Point-in-time recovery.',
              text: 'Continuous WAL archiving to object storage lets you rewind right before an accidental DROP.',
            },
            {
              lead: 'Know diagnostic catalogs.',
              text: 'Bookmark pg_stat_statements, pg_blocking_pids, and pg_stat_user_indexes for rapid incident triage.',
            },
          ]}
        />

        {/* Clean Replication Topology Visual */}
        <div className="my-6 rounded-2xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 p-5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
              High-Availability WAL Replication Topology
            </span>
            <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
              Physical Streaming + PITR Archive
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 items-center">
            <div className="rounded-xl border-2 border-blue-500/60 bg-blue-500/8 dark:bg-blue-950/30 p-3.5">
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-extrabold text-slate-900 dark:text-white">
                  Primary (AZ-a)
                </span>
                <span className="rounded-full bg-blue-600 px-2 py-0.5 font-mono text-xs font-bold text-white">
                  READ + WRITE
                </span>
              </div>
              <p className="text-[11.5px] text-slate-600 dark:text-slate-300">
                Accepts writes, fsyncs <code className="font-mono">pg_wal</code>, and streams LSNs
                via <code className="font-mono">walsender</code>.
              </p>
            </div>

            <div className="space-y-2.5">
              <div className="rounded-xl border border-emerald-500/50 bg-emerald-500/8 dark:bg-emerald-950/25 p-3">
                <div className="flex items-center justify-between mb-0.5">
                  <span className="text-xs font-extrabold text-slate-900 dark:text-white">
                    Sync Standby (AZ-b)
                  </span>
                  <span className="font-mono text-xs font-bold text-emerald-700 dark:text-emerald-300">
                    RPO = 0
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 dark:text-slate-400">
                  Hot failover target; confirms WAL flush before Primary returns COMMIT.
                </p>
              </div>
              <div className="rounded-xl border border-sky-500/40 bg-sky-500/8 dark:bg-sky-950/25 p-3">
                <div className="flex items-center justify-between mb-0.5">
                  <span className="text-xs font-extrabold text-slate-900 dark:text-white">
                    Async Read Replica
                  </span>
                  <span className="font-mono text-xs font-bold text-sky-700 dark:text-sky-300">
                    BI / Analytics
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 dark:text-slate-400">
                  Offloads heavy dashboards &amp; reports without adding write latency to Primary.
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-violet-500/40 bg-violet-500/8 dark:bg-violet-950/25 p-3.5">
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-extrabold text-slate-900 dark:text-white">
                  S3 / Object WAL Archive
                </span>
                <span className="rounded-full bg-violet-500/20 px-2 py-0.5 font-mono text-xs font-bold text-violet-700 dark:text-violet-300">
                  PITR
                </span>
              </div>
              <p className="text-[11.5px] text-slate-600 dark:text-slate-300">
                Base backups + archived WAL segments rewind the database to the exact second before
                an accidental <code className="font-mono">DROP TABLE</code>.
              </p>
            </div>
          </div>
        </div>

        <ConceptGrid
          cols={3}
          items={[
            {
              title: 'Pool Connections',
              badge: 'PgBouncer',
              description:
                'Keep Postgres backends near 2×–4× CPU cores instead of thousands of direct sockets.',
            },
            {
              title: 'Guardrail Timeouts',
              badge: 'Safety Nets',
              description:
                'Always set statement_timeout, migration lock_timeout, and idle_in_transaction_session_timeout to stop runaway locks.',
            },
            {
              title: 'Rehearse PITR Restores',
              badge: 'Backups',
              description:
                'Pair base backups with continuous WAL archiving and regularly test full restores.',
            },
          ]}
        />

        <CodeBlock
          tabs={[
            {
              label: 'Slowest Queries',
              language: 'sql',
              code: `SELECT calls, round(total_exec_time::numeric, 1) AS total_ms,
       round(mean_exec_time::numeric, 2) AS avg_ms, left(query, 80) AS sql
FROM pg_stat_statements
ORDER BY total_exec_time DESC
LIMIT 10;`,
            },
            {
              label: 'Blocking Locks',
              language: 'sql',
              code: `SELECT blocked.pid AS blocked_pid, blocking.pid AS blocking_pid,
       now() - blocking.query_start AS duration,
       left(blocking.query, 70) AS blocker_sql
FROM pg_stat_activity blocked
JOIN pg_stat_activity blocking
  ON blocking.pid = ANY(pg_blocking_pids(blocked.pid));`,
            },
            {
              label: 'Unused Indexes',
              language: 'sql',
              code: `SELECT relname AS table_name, indexrelname AS index_name,
       pg_size_pretty(pg_relation_size(indexrelid)) AS size
FROM pg_stat_user_indexes
WHERE idx_scan = 0 AND indexrelname NOT LIKE '%_pkey'
ORDER BY pg_relation_size(indexrelid) DESC
LIMIT 10;`,
            },
          ]}
        />

        <DeepDive title="Sync vs Async & Logical Replication Modes">
          <ul className="list-disc pl-5 space-y-2">
            <li>
              <strong>Asynchronous (Default):</strong> Primary commits after local WAL fsync (~0.7
              ms) with zero cross-AZ latency, risking milliseconds of lag on crash.
            </li>
            <li>
              <strong>Synchronous (<code className="font-mono text-xs">synchronous_commit = on</code>):</strong>{' '}
              Primary waits for a standby WAL flush (~1–2 ms RTT), guaranteeing zero data loss (RPO
              = 0).
            </li>
            <li>
              <strong>Immediate reads (<code className="font-mono text-xs">remote_apply</code>):</strong>{' '}
              Waits until the standby replays WAL so read-after-write replica queries never see
              stale data.
            </li>
            <li>
              <strong>Logical replication (<code className="font-mono text-xs">PUBLICATION / SUBSCRIPTION</code>):</strong>{' '}
              Streams row-level changes for zero-downtime major upgrades (PG 15 → PG 17) and CDC
              pipelines.
            </li>
          </ul>
        </DeepDive>

        <QuickCheck
          question="Your microservices open 1,200 mostly-idle connections directly to PostgreSQL, spiking RAM by ~11 GB and hurting p99 latency. What is the single best fix?"
          options={[
            'Increase max_connections to 5,000 in postgresql.conf.',
            'Disable AUTOVACUUM so background workers stop using RAM.',
            'Deploy PgBouncer in Transaction Pooling mode to multiplex 1,200 app sockets onto ~40 warm Postgres backends.',
            'Switch all transactions to SERIALIZABLE isolation level.',
          ]}
          correctIndex={2}
          explanation="PostgreSQL forks a full OS process per direct connection (~9–10 MB RAM plus snapshot overhead). PgBouncer Transaction Pooling lets 1,200+ app sockets share ~40 fast Postgres backends effortlessly."
        />
      </ChapterSection>
    </SiteLayout>
  );
}
