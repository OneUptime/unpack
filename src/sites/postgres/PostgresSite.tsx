import {
  Callout,
  ChapterSection,
  CodeBlock,
  ConceptGrid,
  DeepDive,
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
        subtitle="SQL is declarative: you tell PostgreSQL what data you want, and its internal engine figures out the fastest way to pull it off 8 KB blocks on disk."
        difficulty="Beginner"
        readTime="6 min · Lab 1"
      >
        <p>
          When your app runs{' '}
          <code className="rounded bg-zinc-100 dark:bg-slate-800 px-1.5 py-0.5 font-mono text-xs">
            SELECT email FROM users WHERE id = 4821;
          </code>
          , PostgreSQL does not blindly scan files on disk. Every SQL string passes through a
          four-stage assembly line — <strong>Parser → Rewriter → Cost-Based Planner → Executor</strong>{' '}
          — before touching a single row of data.
        </p>

        <Callout type="analogy" title="Everyday Analogy: A Library Built Out of 8 KB Binder Pages">
          Imagine every table in PostgreSQL as a giant filing cabinet of identical{' '}
          <strong>8 KB pages</strong> (8,192 bytes each). Postgres never reads a single isolated
          row from disk — it always loads an entire 8 KB page into its RAM workbench called{' '}
          <strong>Shared Buffers</strong>. If the next query needs a row on that same page, it hits
          RAM in microseconds instead of waiting on SSD storage.
        </Callout>

        <ConceptGrid
          cols={2}
          items={[
            {
              title: '1. Parser & Analyzer',
              badge: 'AST Tree',
              description:
                'Checks SQL syntax, turns text into a structured Parse Tree, and validates every table, column, and data type against system catalogs (pg_class).',
            },
            {
              title: '2. Rewriter',
              badge: 'pg_rewrite',
              description:
                'Applies database rules and expands Views into their underlying SELECT queries so the planner can optimize the whole query at once.',
            },
            {
              title: '3. Cost-Based Planner',
              badge: 'Optimizer',
              description:
                'Uses table histograms (pg_statistic) to estimate I/O + CPU cost for candidate plans (Seq Scan vs Index Scan, Hash Join vs Nested Loop) and picks the cheapest.',
            },
            {
              title: '4. Executor & Shared Buffers',
              badge: '8 KB Pages',
              description:
                'Runs the chosen plan tree, reading 8 KB heap pages from Shared Buffers (RAM hit) or fetching them from disk, then streams matching rows back to the client.',
            },
          ]}
        />

        <QueryPipelineLab />

        <p>
          Every single row inside a Postgres table has a hidden physical address called{' '}
          <code className="rounded bg-zinc-100 dark:bg-slate-800 px-1.5 py-0.5 font-mono text-xs">
            ctid
          </code>{' '}
          written as <code className="font-mono text-xs">(page_number, slot_offset)</code>. You can
          actually query it directly in SQL to see which 8 KB block stores each row!
        </p>

        <CodeBlock
          filename="inspect-storage-pages.sql"
          language="sql"
          code={`-- See the exact (8 KB page #, line pointer slot) of each row:
SELECT ctid, id, email FROM users LIMIT 5;
--  ctid  |  id  |     email
-- -------+------+----------------
--  (0,1) |    1 | maya@acme.dev
--  (0,2) |    2 | liam@orbital.io

-- Inspect table page count & Shared Buffers size:
SELECT relpages AS pages_8kb,
       pg_size_pretty(pg_relation_size('users')) AS heap_size
FROM pg_class WHERE relname = 'users';

SHOW shared_buffers;  -- Typically set to ~25% of total server RAM`}
        />

        <DeepDive title="TOAST: What If a Single Row or JSONB Column Is Bigger Than 8 KB?">
          <p>
            PostgreSQL strictly forbids a standard heap tuple from spanning across multiple 8 KB
            pages. So what happens when you insert a 50 KB{' '}
            <code className="font-mono text-xs">TEXT</code> article or a 200 KB{' '}
            <code className="font-mono text-xs">JSONB</code> payload?
          </p>
          <p>
            Postgres automatically triggers <strong>TOAST</strong> (<em>The Oversized-Attribute
            Storage Technique</em>). Whenever a row exceeds ~2 KB:
          </p>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>
              <strong>1. Compression first:</strong> Postgres compresses large variable-length
              columns inline (using <code className="font-mono text-xs">pglz</code> or faster{' '}
              <code className="font-mono text-xs">lz4</code> on PG 14+).
            </li>
            <li>
              <strong>2. Out-of-line chunking:</strong> If it is still too large, Postgres slices
              the value into ~2 KB chunks, stores them in a hidden companion{' '}
              <code className="font-mono text-xs">pg_toast_*</code> table, and leaves only an
              18-byte pointer inside the main 8 KB heap page!
            </li>
          </ul>
          <p>
            <strong>Performance bonus:</strong> Queries that don’t select the huge JSONB column
            never even touch the TOAST table — keeping your main heap pages lean and fast to scan!
          </p>
        </DeepDive>
      </ChapterSection>

      {/* ================================================================= */}
      {/* CHAPTER 02: Indexes Decoded                                       */}
      {/* ================================================================= */}
      <ChapterSection
        id="indexes-decoded"
        number="02"
        title="Indexes Decoded (B-Tree, GIN, GiST, BRIN & Composite Order)"
        subtitle="Why a single well-chosen index shrinks a 180 ms full table scan down to 0.4 ms — and why adding too many indexes silently slows down every write."
        difficulty="Beginner"
        readTime="7 min · Lab 2"
      >
        <p>
          Without an index, finding one user out of 1,000,000 forces PostgreSQL to perform a{' '}
          <strong>Sequential Scan</strong>: reading every single 8 KB heap page from start to
          finish. With a <strong>B-Tree Index</strong>, Postgres keeps a compact, sorted map of key
          values pointing directly to each row’s{' '}
          <code className="rounded bg-zinc-100 dark:bg-slate-800 px-1.5 py-0.5 font-mono text-xs">
            ctid
          </code>
          .
        </p>

        <Callout type="analogy" title="Everyday Analogy: 1,000-Page Textbook vs Back-of-Book Index">
          Looking up &ldquo;Write-Ahead Log&rdquo; without an index means flipping through all 1,000
          pages from page 1. Flipping to the alphabetical index at the back takes 3 quick jumps
          (Root → Branch → Leaf) and hands you the exact page number — whether the book has 10,000
          rows or 100,000,000 rows!
        </Callout>

        <IndexRaceLab />

        <p>
          When you index multiple columns together — a <strong>composite index</strong> like{' '}
          <code className="rounded bg-zinc-100 dark:bg-slate-800 px-1.5 py-0.5 font-mono text-xs">
            (tenant_id, created_at)
          </code>{' '}
          — column order is critical. Postgres sorts entries first by{' '}
          <code className="font-mono text-xs">tenant_id</code>, and only sorts by{' '}
          <code className="font-mono text-xs">created_at</code> <em>within</em> each tenant. Put
          your <strong>equality (=) columns first</strong> and your{' '}
          <strong>range (&gt;, BETWEEN) or ORDER BY columns last</strong>.
        </p>

        <Callout type="warning" title="When NOT to Add an Index: Write Amplification & Table Locks">
          Indexes aren’t free! Every <code className="font-mono text-xs">INSERT</code> and most{' '}
          <code className="font-mono text-xs">UPDATE</code>s must update <em>every single index</em>{' '}
          on that table — multiplying disk I/O, WAL size, and memory pressure. Worse, a plain{' '}
          <code className="font-mono text-xs">CREATE INDEX</code> takes a{' '}
          <code className="font-mono text-xs">SHARE</code> lock that blocks all writes until the
          build finishes. In production, always use{' '}
          <code className="font-mono text-xs font-bold">CREATE INDEX CONCURRENTLY</code>!
        </Callout>

        <CodeBlock
          tabs={[
            {
              label: 'Composite & Partial Indexes',
              language: 'sql',
              code: `-- Equality column first (tenant_id), range/sort column second (created_at):
CREATE INDEX CONCURRENTLY idx_orders_tenant_created
  ON orders (tenant_id, created_at DESC);

-- Partial index: ONLY index unpaid orders (10x smaller & faster!):
CREATE INDEX CONCURRENTLY idx_orders_open
  ON orders (created_at)
  WHERE status = 'pending';

-- Covering index (INCLUDE): enables Index-Only Scans without touching the heap!
CREATE INDEX CONCURRENTLY idx_users_email_cover
  ON users (email) INCLUDE (plan, status);`,
            },
            {
              label: 'JSONB (GIN) & Time-Series (BRIN)',
              language: 'sql',
              code: `-- Fast JSONB containment queries (@>) using jsonb_path_ops:
CREATE INDEX CONCURRENTLY idx_events_meta_gin
  ON events USING GIN (metadata jsonb_path_ops);

-- Tiny index for 500 GB append-only log tables (kilobytes instead of gigabytes!):
CREATE INDEX CONCURRENTLY idx_logs_ts_brin
  ON request_logs USING BRIN (created_at) WITH (pages_per_range = 64);`,
            },
          ]}
        />

        <QuickCheck
          question="You created a composite B-Tree index on orders(tenant_id, created_at). Which query CANNOT efficiently seek straight into this index?"
          options={[
            "SELECT * FROM orders WHERE tenant_id = 99;",
            "SELECT * FROM orders WHERE tenant_id = 99 AND created_at > now() - interval '1 day';",
            "SELECT * FROM orders WHERE created_at > now() - interval '1 day';",
            "SELECT * FROM orders WHERE tenant_id = 99 ORDER BY created_at DESC LIMIT 10;",
          ]}
          correctIndex={2}
          explanation="Because tenant_id is the leftmost column, created_at values are only sorted inside each tenant_id bucket. Filtering solely by created_at skips the leading prefix, forcing Postgres to scan the full table (or full index)."
        />
      </ChapterSection>

      {/* ================================================================= */}
      {/* CHAPTER 03: MVCC, Dead Tuples & AUTOVACUUM                        */}
      {/* ================================================================= */}
      <ChapterSection
        id="mvcc-and-autovacuum"
        number="03"
        title="MVCC, Dead Tuples & AUTOVACUUM"
        subtitle="PostgreSQL’s signature superpower: readers never block writers, and writers never block readers — because UPDATE never overwrites a row in place."
        difficulty="Intermediate"
        readTime="7 min · Lab 3"
      >
        <p>
          In naive database designs, updating a row requires locking it so nobody reads half-written
          data — bringing analytical queries and web checkouts to a grinding halt. PostgreSQL solves
          this with <strong>MVCC (Multi-Version Concurrency Control)</strong>: every{' '}
          <code className="rounded bg-zinc-100 dark:bg-slate-800 px-1.5 py-0.5 font-mono text-xs">
            UPDATE
          </code>{' '}
          is secretly a <strong>DELETE + INSERT</strong>.
        </p>

        <p>
          Every tuple stored on an 8 KB heap page carries two hidden system transaction IDs:
        </p>

        <ConceptGrid
          cols={3}
          items={[
            {
              title: 'xmin (Birth TXID)',
              badge: 'Created By',
              description:
                'The transaction ID that inserted this row version. Any snapshot older than xmin pretends this tuple does not exist yet.',
            },
            {
              title: 'xmax (Death TXID)',
              badge: 'Replaced By',
              description:
                '0 while the row is live. Set to the updating/deleting TXID when modified — leaving the old version intact for older snapshots!',
            },
            {
              title: 'AUTOVACUUM',
              badge: 'Garbage Collector',
              description:
                'Background workers sweep pages, mark dead tuples no longer visible to any active transaction as reusable space, and refresh planner stats.',
            },
          ]}
        />

        <Callout type="analogy" title="Everyday Analogy: Immutable Document Versions">
          Imagine you are reading v1 of a printed contract while your coworker prints a revised v2
          on the next desk over. You never have to wait for your coworker, and they never rip v1 out
          of your hands. Only after everyone finishes reading v1 does the office cleaner
          (<strong>AUTOVACUUM</strong>) recycle the old v1 sheets!
        </Callout>

        <MvccVacuumLab />

        <Callout type="warning" title="The #1 Cause of Sudden Table Bloat: Idle-in-Transaction Sessions">
          Try this in Lab 3 above: click <strong>Open Concurrent Snapshot Reader</strong>, click{' '}
          <strong>UPDATE Row</strong> three times, then click <strong>Run VACUUM</strong>. Notice
          that VACUUM <em>cannot</em> reclaim those dead tuples while the snapshot stays open! In
          production, a forgotten{' '}
          <code className="font-mono text-xs">BEGIN; SELECT ...</code> left idle for hours blocks
          AUTOVACUUM across your entire database. Always configure{' '}
          <code className="font-mono text-xs font-bold">
            idle_in_transaction_session_timeout = &apos;60s&apos;
          </code>
          !
        </Callout>

        <CodeBlock
          filename="monitor-bloat-and-autovacuum.sql"
          language="sql"
          code={`-- Inspect live vs dead tuples and when AUTOVACUUM last cleaned each table:
SELECT relname AS table_name,
       n_live_tup,
       n_dead_tup,
       round(100.0 * n_dead_tup / NULLIF(n_live_tup + n_dead_tup, 0), 1) AS dead_pct,
       last_autovacuum,
       last_autoanalyze
FROM pg_stat_user_tables
ORDER BY n_dead_tup DESC
LIMIT 10;

-- Guard production against forgotten open transactions:
ALTER DATABASE app_prod SET idle_in_transaction_session_timeout = '60s';`}
        />

        <DeepDive title="Transaction ID (XID) Wraparound & Why You Never Disable AUTOVACUUM">
          <p>
            PostgreSQL’s internal transaction counter (<code className="font-mono text-xs">xid</code>)
            is a 32-bit unsigned integer — meaning it holds ~4.2 billion numbers arranged in a
            circle, where up to <strong>2 billion</strong> transactions are in the past and 2
            billion are in the future.
          </p>
          <p>
            If a row created 2 billion transactions ago still carries its original{' '}
            <code className="font-mono text-xs">xmin</code>, the circular counter wraps around and
            suddenly that ancient row looks like it was created in the <em>future</em> — making your
            data silently vanish!
          </p>
          <p>
            To prevent this, <code className="font-mono text-xs">AUTOVACUUM</code> periodically runs{' '}
            <strong>anti-wraparound freezing</strong> (<code className="font-mono text-xs">VACUUM FREEZE</code>),
            stamping old committed tuples with a special permanent <em>Frozen</em> flag so they stay
            visible forever regardless of XID wraparound. If autovacuum falls critically behind,
            Postgres will deliberately halt all writes with{' '}
            <code className="font-mono text-xs">
              ERROR: database is not accepting commands to avoid wraparound data loss
            </code>{' '}
            — so monitor{' '}
            <code className="font-mono text-xs">age(datfrozenxid)</code> and tune autovacuum to be{' '}
            <em>more</em> aggressive on hot tables, never disabled!
          </p>
        </DeepDive>
      </ChapterSection>

      {/* ================================================================= */}
      {/* CHAPTER 04: Write-Ahead Log (WAL), Checkpoints & Crash Recovery   */}
      {/* ================================================================= */}
      <ChapterSection
        id="wal-and-crash-recovery"
        number="04"
        title="Write-Ahead Log (WAL), Checkpoints & Crash Recovery"
        subtitle="How PostgreSQL delivers both sub-millisecond commits and rock-solid ACID durability — even if somebody yanks the server power cord mid-transaction."
        difficulty="Intermediate"
        readTime="6 min · Lab 4"
      >
        <p>
          Modifying a single row might touch 4 different 8 KB heap and index pages scattered across
          gigabytes of disk. Flushing all those random disk blocks on every single{' '}
          <code className="rounded bg-zinc-100 dark:bg-slate-800 px-1.5 py-0.5 font-mono text-xs">
            COMMIT
          </code>{' '}
          would destroy throughput. Instead, PostgreSQL follows one golden rule:{' '}
          <strong>Write-Ahead Logging (WAL)</strong>.
        </p>

        <Callout type="analogy" title="Everyday Analogy: The Bank Teller’s Sequential Ledger">
          When you deposit $100, the teller doesn’t run into the vault to reorganize 40 filing
          cabinets while you wait in line. Instead, they write one crisp sequential line into a
          fireproof ledger (<strong>WAL</strong>) and hand you your receipt (
          <strong>COMMIT OK</strong>). Every few minutes, a back-office clerk updates all the
          filing cabinets in one organized batch (<strong>CHECKPOINT</strong>). If the power goes
          out before that batch finishes, the ledger replays every single receipt with zero loss.
        </Callout>

        <WalRecoveryLab />

        <Callout type="takeaway" title="Why Checkpoints Matter for Smooth Production Latency">
          Checkpoints flush dirty 8 KB pages from Shared Buffers to permanent Data Files and let
          Postgres recycle older WAL files. If <code className="font-mono text-xs">max_wal_size</code>{' '}
          is too tiny (like the old 1 GB default on a write-heavy server), Postgres triggers
          constant back-to-back checkpoints — causing periodic latency spikes! Increasing{' '}
          <code className="font-mono text-xs">max_wal_size</code> and keeping{' '}
          <code className="font-mono text-xs">checkpoint_completion_target = 0.9</code> spreads
          writes gently over time.
        </Callout>

        <CodeBlock
          filename="postgresql.conf (WAL & Checkpoint Tuning)"
          language="ini"
          code={`# Durability & Write-Ahead Log (pg_wal)
wal_level = replica                 # Enables PITR backups & streaming replicas
synchronous_commit = on             # Wait for WAL fsync before returning COMMIT OK
wal_compression = lz4               # Shrinks full-page writes & replication bandwidth

# Smooth Checkpoints (avoid I/O storms!)
checkpoint_timeout = 15min
max_wal_size = 8GB
checkpoint_completion_target = 0.9  # Spread dirty page writes over 90% of interval`}
        />

        <QuickCheck
          question="A server loses power 50 milliseconds after PostgreSQL acknowledged COMMIT OK, while the modified 8 KB heap page was still DIRTY only in RAM. What happens when Postgres restarts?"
          options={[
            "The committed transaction is permanently lost because Data Files weren't updated yet.",
            "PostgreSQL reads pg_wal from the last CHECKPOINT LSN forward and replays the committed record into memory & data files — zero data loss.",
            "The database becomes corrupted and must be restored from last night's backup.",
            "PostgreSQL asks the client application to resend the COMMIT automatically.",
          ]}
          correctIndex={1}
          explanation="Because synchronous_commit = on guarantees the sequential WAL record is fsynced to disk BEFORE COMMIT OK returns to the client, Postgres crash recovery replays every committed LSN after the last checkpoint with 100% durability."
        />
      </ChapterSection>

      {/* ================================================================= */}
      {/* CHAPTER 05: Transactions, Isolation Levels & Locks                */}
      {/* ================================================================= */}
      <ChapterSection
        id="transactions-isolation-locks"
        number="05"
        title="Transactions, Isolation Levels & Locks"
        subtitle="When two requests touch the same accounts simultaneously, your Isolation Level decides whether subtle race conditions slip through or get caught cleanly."
        difficulty="Intermediate"
        readTime="7 min · Lab 5"
      >
        <p>
          Every query in PostgreSQL runs inside a transaction (even a single standalone statement
          gets wrapped in an implicit{' '}
          <code className="rounded bg-zinc-100 dark:bg-slate-800 px-1.5 py-0.5 font-mono text-xs">
            BEGIN ... COMMIT
          </code>
          ). When multiple transactions overlap, PostgreSQL offers three real isolation levels
          (note: requesting <code className="font-mono text-xs">READ UNCOMMITTED</code> in Postgres
          automatically upgrades to <code className="font-mono text-xs">READ COMMITTED</code> —
          Dirty Reads are <em>impossible</em> in Postgres!):
        </p>

        <ConceptGrid
          cols={3}
          items={[
            {
              title: 'READ COMMITTED',
              badge: 'Default',
              description:
                'Takes a fresh MVCC snapshot at the start of every SQL statement. Fast and retry-free, but two SELECTs in the same transaction can return different values.',
            },
            {
              title: 'REPEATABLE READ',
              badge: 'Snapshot',
              description:
                'Pins a single snapshot for the entire transaction. Prevents Non-Repeatable & Phantom Reads, and aborts concurrent updates to the same row.',
            },
            {
              title: 'SERIALIZABLE',
              badge: 'Strictest (SSI)',
              description:
                'Tracks predicate read/write dependencies across rows (SIReadLocks) to stop Write Skew. Your app must handle SQLSTATE 40001 with a retry loop!',
            },
          ]}
        />

        <IsolationLab />

        <Callout type="warning" title="Production Lock Queue Trap: Never Run ALTER TABLE Without lock_timeout!">
          Even a fast schema change like{' '}
          <code className="font-mono text-xs">ALTER TABLE orders ADD COLUMN ...</code> needs an{' '}
          <strong>ACCESS EXCLUSIVE</strong> lock. If a slow 30-second analytics{' '}
          <code className="font-mono text-xs">SELECT</code> is running, the{' '}
          <code className="font-mono text-xs">ALTER TABLE</code> waits in line — and{' '}
          <strong>every new SELECT/INSERT arriving behind it queues up and stalls your site!</strong>{' '}
          Always set <code className="font-mono text-xs font-bold">SET lock_timeout = &apos;2s&apos;;</code>{' '}
          before migrations so the migration safely retries instead of freezing traffic.
        </Callout>

        <CodeBlock
          tabs={[
            {
              label: 'Safe Migration (lock_timeout)',
              language: 'sql',
              code: `-- Never let a DDL migration stall your production lock queue:
BEGIN;
SET LOCAL lock_timeout = '2s';
SET LOCAL statement_timeout = '5s';

-- On PG 11+, adding a column with a constant DEFAULT is metadata-only & instant!
ALTER TABLE orders ADD COLUMN currency TEXT NOT NULL DEFAULT 'USD';
COMMIT;`,
            },
            {
              label: 'Concurrent Job Queue (SKIP LOCKED)',
              language: 'sql',
              code: `-- Build a blazing-fast multi-worker queue straight in PostgreSQL!
-- FOR UPDATE SKIP LOCKED lets 50 workers claim distinct jobs without waiting:
WITH next_job AS (
  SELECT id
  FROM background_jobs
  WHERE status = 'queued'
  ORDER BY created_at
  FOR UPDATE SKIP LOCKED
  LIMIT 1
)
UPDATE background_jobs
SET status = 'running', started_at = now()
FROM next_job
WHERE background_jobs.id = next_job.id
RETURNING background_jobs.*;`,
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
        subtitle="Master the two highest-leverage production skills in PostgreSQL: reading real query execution trees bottom-up and multiplexing thousands of app sockets safely."
        difficulty="Advanced"
        readTime="7 min · Lab 6"
      >
        <p>
          When a query is slow, never guess — ask PostgreSQL to run it and print the exact execution
          tree with{' '}
          <code className="rounded bg-zinc-100 dark:bg-slate-800 px-1.5 py-0.5 font-mono text-xs">
            EXPLAIN (ANALYZE, BUFFERS)
          </code>
          . Read the indented tree <strong>bottom-up</strong> (deepest child nodes produce rows
          first), and hunt for three telltale red flags:
        </p>

        <ConceptGrid
          cols={3}
          items={[
            {
              title: '1. Huge Row Misestimates',
              badge: 'Stale ANALYZE',
              description:
                'If rows=120 estimated vs rows=48,920 actual, the planner picked the wrong join or scan strategy! Run ANALYZE or create extended statistics.',
            },
            {
              title: '2. High Buffers: shared read',
              badge: 'Disk I/O',
              description:
                'shared hit means RAM (microseconds); shared read means slow disk fetches. Missing indexes often inflate total buffers by 100x–1,000x.',
            },
            {
              title: '3. Watch the loops=N Multiplier',
              badge: 'Hidden Time',
              description:
                'actual time=0.2..0.4 rows=1 loops=5000 looks tiny per loop — until you multiply 0.4ms × 5,000 = 2,000ms total!',
            },
          ]}
        />

        <p>
          Equally critical at scale is understanding PostgreSQL’s{' '}
          <strong>process-per-connection architecture</strong>. Unlike thread-pool databases, Postgres
          forks a dedicated OS backend process (~9.5 MB RSS + snapshot bookkeeping overhead) for
          every client connection. When 100 microservice pods or serverless functions open 1,500
          mostly-idle connections directly to Postgres, RAM explodes and CPU wastes cycles context
          switching. Putting <strong>PgBouncer</strong> in <strong>Transaction Pooling mode</strong>{' '}
          in front of Postgres cleanly multiplexes thousands of idle app sockets onto 20–50 blazing
          fast Postgres backends!
        </p>

        <ExplainAndPoolerLab />

        <Callout type="takeaway" title="Always Include BUFFERS in EXPLAIN ANALYZE">
          Wall-clock milliseconds fluctuate depending on whether your OS page cache is warm or cold.
          <code className="font-mono text-xs ml-1">BUFFERS</code> tells you the deterministic amount
          of work Postgres did (8 KB pages touched). Cutting total buffers from 1,800 down to 22
          guarantees a dramatic speedup under any load!
        </Callout>

        <CodeBlock
          tabs={[
            {
              label: 'EXPLAIN (ANALYZE, BUFFERS)',
              language: 'sql',
              code: `-- Note: ANALYZE actually executes the query!
-- Wrap write queries in BEGIN; EXPLAIN ANALYZE ...; ROLLBACK;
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
listen_addr = 0.0.0.0
listen_port = 6432
auth_type = scram-sha-256

# Multiplex 2,000+ app sockets onto just 40 Postgres OS backends!
pool_mode = transaction
max_client_conn = 2500
default_pool_size = 40
max_prepared_statements = 200   # Supported natively in PgBouncer 1.21+!`,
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
        subtitle="Scale reads horizontally, achieve zero-data-loss failover across availability zones, and diagnose any live Postgres bottleneck in seconds."
        difficulty="Advanced"
        readTime="5 min"
      >
        <p>
          Remember the Write-Ahead Log from Chapter 04? Because WAL captures every single physical
          byte change on your Primary database, PostgreSQL gets{' '}
          <strong>Streaming Replication</strong> almost for free: a{' '}
          <code className="rounded bg-zinc-100 dark:bg-slate-800 px-1.5 py-0.5 font-mono text-xs">
            walsender
          </code>{' '}
          process on the Primary streams WAL records over TCP in real time to{' '}
          <code className="rounded bg-zinc-100 dark:bg-slate-800 px-1.5 py-0.5 font-mono text-xs">
            walreceiver
          </code>{' '}
          processes on Standby replicas, which continuously replay them while serving live
          read-only traffic!
        </p>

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
                <span className="rounded-full bg-blue-600 px-2 py-0.5 font-mono text-[9.5px] font-bold text-white">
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
                  <span className="font-mono text-[9.5px] font-bold text-emerald-700 dark:text-emerald-300">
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
                  <span className="font-mono text-[9.5px] font-bold text-sky-700 dark:text-sky-300">
                    BI / Analytics
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 dark:text-slate-400">
                  Offloads heavy dashboards & reports without adding write latency to Primary.
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-violet-500/40 bg-violet-500/8 dark:bg-violet-950/25 p-3.5">
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-extrabold text-slate-900 dark:text-white">
                  S3 / Object WAL Archive
                </span>
                <span className="rounded-full bg-violet-500/20 px-2 py-0.5 font-mono text-[9.5px] font-bold text-violet-700 dark:text-violet-300">
                  PITR
                </span>
              </div>
              <p className="text-[11.5px] text-slate-600 dark:text-slate-300">
                Base backups + archived WAL segments let you rewind the entire database to the exact
                second before an accidental <code className="font-mono">DROP TABLE</code>!
              </p>
            </div>
          </div>
        </div>

        <DeepDive title="Streaming Sync vs Async Replication: Trading Latency for RPO = 0">
          <p>
            PostgreSQL lets you pick the exact durability vs latency point per cluster — or even{' '}
            <em>per individual transaction</em> — using{' '}
            <code className="font-mono text-xs">synchronous_commit</code> and{' '}
            <code className="font-mono text-xs">synchronous_standby_names</code>:
          </p>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>
              <strong>Asynchronous (Default):</strong> Primary acknowledges{' '}
              <code className="font-mono text-xs">COMMIT</code> as soon as its local WAL hits disk
              (~0.7 ms). Zero cross-AZ latency penalty, but a few milliseconds of latest commits
              could be lost if the Primary catches fire before streaming them.
            </li>
            <li>
              <strong>Synchronous (<code className="font-mono text-xs">synchronous_commit = on</code>):</strong>{' '}
              Primary waits until at least one standby confirms it has flushed the WAL record to
              disk. Adds ~1–2 ms cross-AZ RTT, guaranteeing <strong>zero data loss (RPO = 0)</strong>{' '}
              on failover!
            </li>
            <li>
              <strong><code className="font-mono text-xs">remote_apply</code>:</strong> Waits until
              the standby has not only written the WAL, but also <em>replayed</em> it so immediate
              read-after-write queries on the replica never see stale data.
            </li>
            <li>
              <strong>Logical Replication (<code className="font-mono text-xs">CREATE PUBLICATION / SUBSCRIPTION</code>):</strong>{' '}
              Instead of copying raw disk blocks, decodes WAL into row-level INSERT/UPDATE/DELETE
              streams — enabling zero-downtime major Postgres version upgrades (e.g., PG 15 → PG 17)
              and CDC pipelines!
            </li>
          </ul>
        </DeepDive>

        <p>
          Bookmark these three production diagnostic queries — every senior Postgres engineer reaches
          for them first during an incident:
        </p>

        <CodeBlock
          tabs={[
            {
              label: 'Slowest Queries (pg_stat_statements)',
              language: 'sql',
              code: `-- Find the queries burning the most total database time right now:
SELECT calls,
       round(total_exec_time::numeric, 1) AS total_ms,
       round(mean_exec_time::numeric, 2)  AS avg_ms,
       rows,
       left(query, 90) AS sql_preview
FROM pg_stat_statements
ORDER BY total_exec_time DESC
LIMIT 10;`,
            },
            {
              label: 'Find Blocking Locks',
              language: 'sql',
              code: `-- See exactly which PID is blocking waiting queries:
SELECT blocked.pid AS blocked_pid,
       blocking.pid AS blocking_pid,
       now() - blocking.query_start AS blocking_duration,
       blocking.state AS blocker_state,
       left(blocking.query, 70) AS blocker_query,
       left(blocked.query, 70)  AS blocked_query
FROM pg_stat_activity blocked
JOIN pg_stat_activity blocking
  ON blocking.pid = ANY(pg_blocking_pids(blocked.pid));`,
            },
            {
              label: 'Unused Indexes Waste',
              language: 'sql',
              code: `-- Spot large indexes that have NEVER been scanned (pure write overhead!):
SELECT schemaname || '.' || relname AS table_name,
       indexrelname AS index_name,
       pg_size_pretty(pg_relation_size(indexrelid)) AS index_size,
       idx_scan
FROM pg_stat_user_indexes
WHERE idx_scan = 0
  AND indexrelname NOT LIKE '%_pkey'
ORDER BY pg_relation_size(indexrelid) DESC
LIMIT 10;`,
            },
          ]}
        />

        <ConceptGrid
          cols={3}
          items={[
            {
              title: 'Pool Connections',
              badge: 'PgBouncer',
              description:
                'Keep Postgres backends near 2×–4× CPU cores via PgBouncer Transaction Pooling instead of opening 1,000 direct app sockets.',
            },
            {
              title: 'Set Guardrail Timeouts',
              badge: 'Safety Nets',
              description:
                'Always configure statement_timeout, lock_timeout (in migrations), and idle_in_transaction_session_timeout.',
            },
            {
              title: 'Test PITR Restores',
              badge: 'Backups',
              description:
                'Combine automated base backups with continuous WAL archiving (pgBackRest / WAL-G) and rehearse restores regularly.',
            },
          ]}
        />

        <QuickCheck
          question="Your microservices scale up to 1,200 open connections directly against PostgreSQL. Even though 95% of connections are idle, RAM usage spikes by ~11 GB and query p99 latency degrades. What is the single best architectural fix?"
          options={[
            "Increase max_connections to 5,000 in postgresql.conf.",
            "Disable AUTOVACUUM so background workers stop using RAM.",
            "Deploy PgBouncer in Transaction Pooling mode to multiplex the 1,200 app sockets onto ~40 warm Postgres backend processes.",
            "Switch all transactions to SERIALIZABLE isolation level.",
          ]}
          correctIndex={2}
          explanation="PostgreSQL forks a full OS process per direct connection (~9–10 MB RAM + snapshot synchronization overhead). Raising max_connections makes thrashing worse; PgBouncer Transaction Pooling lets 1,200+ app sockets share ~40 fast Postgres backends effortlessly."
        />
      </ChapterSection>
    </SiteLayout>
  );
}
