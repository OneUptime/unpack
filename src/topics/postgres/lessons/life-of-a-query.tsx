import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Cog, Cpu, HardDrive, Laptop, ListTree, MemoryStick, Route, Shuffle, type LucideIcon } from 'lucide-react';
import {
  Analogy,
  Arrow,
  Brick,
  Cells,
  Chip,
  CodeBlock,
  CodeCard,
  Col,
  Controls,
  Deeper,
  Figure,
  Group,
  KV,
  Lead,
  Node,
  Note,
  Quiz,
  SceneLabel,
  SceneNote,
  Segmented,
  Slider,
  Stat,
  Takeaways,
  Term,
  Token,
  type BrickState,
} from '../../../learn';

/* ------------------------------------------------------------------ */
/* Figure 1: the life of one query                                     */
/* ------------------------------------------------------------------ */

const QUERY = 'SELECT * FROM orders WHERE id = 42;';

const PARSE_TREE = `SelectStmt
├─ target:  *
├─ from:    orders
└─ where:   id = 42`;

const RESULT = ` id | customer_id | total | status
----+-------------+-------+---------
 42 |        1337 | 59.90 | shipped
(1 row)`;

const journeySteps = [
  <>
    Your app sends the SQL over its <b>connection</b>. A dedicated <b>backend process</b> on the server receives it as
    plain text.
  </>,
  <>
    The <b>parser</b> checks the grammar and builds a tree. A typo like <code>FORM orders</code> fails right here, before
    any data is touched.
  </>,
  <>
    Next, every name is looked up in the <b>system catalog</b>: does <code>orders</code> exist, which columns does it
    have, and of what types?
  </>,
  <>
    The <b>rewriter</b> applies rules. Its main job is swapping a <b>view</b> for the query behind it.{' '}
    <code>orders</code> is a plain table, so nothing changes.
  </>,
  <>
    The <b>planner</b> lists ways to run the query, estimates a <b>cost</b> for each from table statistics, and keeps the
    cheapest.
  </>,
  <>
    The <b>executor</b> runs the plan. It asks <b>shared buffers</b> for each page it needs; a page that isn’t there is
    read from disk first.
  </>,
  <>
    The matching <b>row</b> goes back over the connection, and the backend waits for the next query.
  </>,
];

const STAGES: { key: string; label: string; meta: string; icon: LucideIcon; at: number[] }[] = [
  { key: 'parse', label: 'Parser', meta: 'grammar, names', icon: ListTree, at: [1, 2] },
  { key: 'rewrite', label: 'Rewriter', meta: 'views, rules', icon: Shuffle, at: [3] },
  { key: 'plan', label: 'Planner', meta: 'cheapest plan', icon: Route, at: [4] },
  { key: 'exec', label: 'Executor', meta: 'runs the plan', icon: Cog, at: [5] },
];

function stageState(at: number[], step: number): BrickState {
  if (at.includes(step)) return 'active';
  if (step > Math.max(...at)) return 'normal';
  return 'dim';
}

const ARTIFACT_TITLE = [
  'what arrives: a string',
  'the parse tree',
  'names checked in the catalog',
  'after rewriting: unchanged',
  'two candidate plans',
  'pages the executor reads',
  'what goes back',
];

function PlanOption({ name, cost, note, chosen }: { name: string; cost: string; note: string; chosen: boolean }) {
  return (
    <div
      className={[
        'rounded-2xl border px-3.5 py-3 transition-colors duration-300',
        chosen ? 'border-ok-line bg-ok-soft' : 'border-line-2 bg-surface opacity-60',
      ].join(' ')}
    >
      <div className="flex items-baseline justify-between gap-3">
        <span className="font-mono text-[12.5px] font-semibold text-ink">{name}</span>
        <span className="tabular shrink-0 font-mono text-[12px] text-ink-2">cost {cost}</span>
      </div>
      <div className="mt-1 flex items-center justify-between gap-3 text-[12.5px] text-ink-3">
        <span>{note}</span>
        {chosen && <Chip tone="ok">cheapest ✓</Chip>}
      </div>
    </div>
  );
}

const PAGE_READS: { label: string; meta: string; tone: 'ok' | 'warn' }[] = [
  { label: 'orders_pkey · root page', meta: 'memory', tone: 'ok' },
  { label: 'orders_pkey · inner page', meta: 'memory', tone: 'ok' },
  { label: 'orders_pkey · leaf page', meta: 'memory', tone: 'ok' },
  { label: 'orders · table page 0', meta: 'disk', tone: 'warn' },
];

function Artifact({ step }: { step: number }) {
  switch (step) {
    case 0:
      return (
        <div className="grid gap-3">
          <CodeCard title="query text" lang="sql" code={QUERY} highlight={[1]} />
          <div>
            <SceneNote>Just characters so far. Postgres doesn’t know yet what any of them mean.</SceneNote>
          </div>
        </div>
      );
    case 1:
      return <CodeCard title="parse tree" code={PARSE_TREE} highlight={[1, 2, 3, 4]} />;
    case 2:
      return (
        <KV
          rows={[
            ['orders', 'a table ✓'],
            ['*', 'id, customer_id, total, status'],
            ['id = 42', 'integer = integer ✓'],
          ]}
          highlight={[0, 1, 2]}
        />
      );
    case 3:
      return (
        <div className="grid gap-3">
          <CodeCard title="query tree" code={PARSE_TREE} dim={[1, 2, 3, 4]} />
          <div>
            <SceneNote>If orders were a view, its definition would be pasted into the tree here.</SceneNote>
          </div>
        </div>
      );
    case 4:
      return (
        <div className="grid gap-2">
          <PlanOption name="Seq Scan on orders" cost="20,834" note="reads all 8,334 pages" chosen={false} />
          <PlanOption name="Index Scan using orders_pkey" cost="8.44" note="reads about 4 pages" chosen />
        </div>
      );
    case 5:
      return (
        <div className="grid gap-1.5">
          {PAGE_READS.map((p, i) => (
            <Brick key={p.label} label={p.label} meta={p.meta} tone={p.tone} size="sm" delay={i * 0.12} />
          ))}
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            <Chip tone="ok">3 cache hits</Chip>
            <Chip tone="warn">1 read from disk</Chip>
          </div>
        </div>
      );
    default:
      return <CodeCard title="result" code={RESULT} highlight={[3]} />;
  }
}

function QueryJourney() {
  return (
    <Figure title="The life of one query" steps={journeySteps}>
      {(step) => (
        <div className="mx-auto grid max-w-[860px] items-center gap-8 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
          <Col gap={0} align="stretch" className="mx-auto w-full max-w-[300px]">
            <Node
              icon={Laptop}
              label="Your app"
              sub="any Postgres client"
              size="sm"
              active={step === 0 || step === 6}
              slot={
                step === 0 ? (
                  <Token layoutId="pg-journey-token">SQL</Token>
                ) : step === 6 ? (
                  <Token layoutId="pg-journey-token">1 row</Token>
                ) : undefined
              }
            />
            <Arrow
              dir={step === 6 ? 'up' : 'down'}
              length={30}
              label="port 5432"
              flow={step === 0 || step === 6}
              active={step === 0 || step === 6}
            />
            <Group label="backend process · pid 48240" icon={Cpu} dashed={false} active={step === 0}>
              <div className="grid gap-1.5">
                {STAGES.map((s) => (
                  <Brick key={s.key} icon={s.icon} label={s.label} meta={s.meta} size="sm" state={stageState(s.at, step)} />
                ))}
              </div>
            </Group>
            <Arrow dir="down" length={30} label="needs pages" flow={step === 5} active={step === 5} />
            <div className="grid grid-cols-2 gap-2">
              <Node icon={MemoryStick} label="Shared buffers" size="sm" active={step === 5} dim={step !== 5} />
              <Node icon={HardDrive} label="Disk" size="sm" dim={step !== 5} />
            </div>
          </Col>

          <div className="flex min-h-[230px] flex-col justify-center">
            <div className="mb-2.5 font-mono text-[10.5px] uppercase tracking-[0.08em] text-ink-3">
              {ARTIFACT_TITLE[step]}
            </div>
            <motion.div
              key={step}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
            >
              <Artifact step={step} />
            </motion.div>
          </div>
        </div>
      )}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 2: a table is a file of 8 KB pages                           */
/* ------------------------------------------------------------------ */

const pageSteps = [
  <>
    The <code>orders</code> table is a file on disk, cut into <b>8 KB pages</b> numbered from 0. A million small rows fill
    about 8,300 of them.
  </>,
  <>
    Inside a page: a small <b>header</b>, then <b>item pointers</b> growing forward, and the rows, called{' '}
    <b>tuples</b>, packed in from the back. Free space sits in between.
  </>,
  <>
    Every tuple has an address, its <b>ctid</b>: page number and item number. Indexes store these addresses so they can
    jump straight to a row.
  </>,
];

const TUPLES = [
  { item: 4, text: 'id 364 · 12.50 · shipped' },
  { item: 3, text: 'id 363 · 99.00 · pending' },
  { item: 2, text: 'id 362 · 59.90 · shipped' },
  { item: 1, text: 'id 361 · 18.20 · shipped' },
];

function PageAnatomy() {
  return (
    <Figure title="A table is a stack of 8 KB pages" steps={pageSteps}>
      {(step) => {
        const zoom = step >= 1;
        const addr = step === 2;
        return (
          <div className="mx-auto grid max-w-[820px] items-center gap-8 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
            <div className="flex flex-col items-center">
              <div className="mb-2.5 font-mono text-[11px] text-ink-3">orders · one file, 8,334 pages</div>
              <Cells
                cols={8}
                size={26}
                items={Array.from({ length: 32 }, (_, i) => ({
                  key: `p${i}`,
                  label: i === 31 ? '…' : i,
                  active: step >= 1 && i === 3,
                  empty: i === 31,
                }))}
              />
              <SceneLabel className="!mt-3">each square is one 8 KB page</SceneLabel>
            </div>

            <motion.div
              initial={false}
              animate={{ opacity: zoom ? 1 : 0.3 }}
              className="rounded-2xl border-[1.5px] border-line-3 bg-surface p-3 shadow-sm"
            >
              <div className="mb-2 flex items-center justify-between font-mono text-[11px] text-ink-3">
                <span className="font-semibold text-ink">page 3</span>
                <span>8,192 bytes</span>
              </div>
              <div className="rounded-lg bg-surface-3 px-2.5 py-1 font-mono text-[11px] text-ink-2">header · 24 bytes</div>
              <div className="mt-1.5 flex items-center gap-2">
                <Cells
                  cols={4}
                  size={24}
                  items={[1, 2, 3, 4].map((n) => ({ key: `ip${n}`, label: n, active: addr && n === 2 }))}
                />
                <span className="font-mono text-[10.5px] text-ink-3">item pointers →</span>
              </div>
              <div className="my-1.5 grid h-12 place-items-center rounded-lg border border-dashed border-line-2 font-mono text-[11px] text-ink-4">
                free space
              </div>
              <div className="grid gap-1">
                {TUPLES.map((t) => (
                  <Brick
                    key={t.item}
                    size="sm"
                    label={t.text}
                    meta={addr && t.item === 2 ? 'ctid (3,2)' : `item ${t.item}`}
                    state={addr && t.item === 2 ? 'active' : 'normal'}
                    className="!py-1"
                  />
                ))}
              </div>
              <div className="mt-2 text-center font-mono text-[10.5px] text-ink-4">← tuples fill in from the end</div>
            </motion.div>
          </div>
        );
      }}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 3: how the cache hit ratio changes query time               */
/* ------------------------------------------------------------------ */

const HIT_RATIOS = [50, 80, 90, 95, 98, 99, 99.9, 100];
const PAGES = 1000;
const MEMORY_MS = 0.001; // ~1 µs per page already in shared buffers
const DISKS = {
  ssd: { label: 'Local SSD', ms: 0.1 },
  network: { label: 'Network disk', ms: 1 },
} as const;
type DiskKind = keyof typeof DISKS;

function fmtMs(ms: number) {
  if (ms < 10) return `${ms.toFixed(1)} ms`;
  return `${Math.round(ms).toLocaleString('en-US')} ms`;
}

function squares(amber: number) {
  return Array.from({ length: 100 }, (_, i) => ({
    key: `s${i}`,
    tone: i >= 100 - amber ? ('warn' as const) : ('ok' as const),
  }));
}

function CacheLab() {
  const [idx, setIdx] = useState(5);
  const [disk, setDisk] = useState<DiskKind>('ssd');
  const hitPct = HIT_RATIOS[idx];
  const hits = Math.round((PAGES * hitPct) / 100);
  const misses = PAGES - hits;
  const memMs = hits * MEMORY_MS;
  const diskMs = misses * DISKS[disk].ms;
  const total = memMs + diskMs;
  const diskShare = total > 0 ? diskMs / total : 0;
  const readSquares = Math.round(100 - hitPct);
  const timeSquares = Math.round(diskShare * 100);
  const slower = total / (PAGES * MEMORY_MS);

  return (
    <Figure
      title="Memory or disk: what a cache miss costs"
      kind="play"
      controls={
        <Controls>
          <Slider
            label="Cache hit ratio"
            value={idx}
            min={0}
            max={HIT_RATIOS.length - 1}
            onChange={setIdx}
            format={(v) => `${HIT_RATIOS[v]}%`}
          />
          <Segmented
            label="Where misses are read from"
            value={disk}
            onChange={setDisk}
            options={[
              { value: 'ssd', label: 'Local SSD · ~0.1 ms' },
              { value: 'network', label: 'Network disk · ~1 ms' },
            ]}
          />
        </Controls>
      }
    >
      <div className="mx-auto grid max-w-[760px] gap-7">
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
          <Stat size="lg" value={fmtMs(total)} label={`to read ${PAGES.toLocaleString('en-US')} pages`} tone="accent" />
          <div className="grid grid-cols-2 gap-6">
            <Stat size="sm" value={fmtMs(memMs)} label={`${hits.toLocaleString('en-US')} pages from memory`} />
            <Stat
              size="sm"
              value={fmtMs(diskMs)}
              label={`${misses.toLocaleString('en-US')} pages from disk`}
              tone={misses > 0 ? 'warn' : 'neutral'}
            />
          </div>
        </div>

        <div className="grid gap-8 sm:grid-cols-2">
          {[
            { title: 'Page reads', sub: 'each square ≈ 1% of the pages', amber: readSquares },
            { title: 'Time spent', sub: 'each square ≈ 1% of the time', amber: timeSquares },
          ].map((g) => (
            <div key={g.title} className="flex flex-col items-center">
              <div className="mb-2.5 text-center">
                <div className="text-[13px] font-semibold text-ink">{g.title}</div>
                <div className="font-mono text-[10.5px] text-ink-3">{g.sub}</div>
              </div>
              <Cells cols={10} size={16} items={squares(g.amber)} />
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[12.5px] text-ink-3">
          <span className="inline-flex items-center gap-1.5">
            <span className="size-3 rounded-[4px] border border-ok-line bg-ok-soft" /> from shared buffers (~1 µs)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-3 rounded-[4px] border border-warn-line bg-warn-soft" /> from disk
          </span>
        </div>

        <SceneLabel className="!mt-0 !text-[14px]">
          {misses === 0 ? (
            <>Everything is in memory: the fastest this query can be.</>
          ) : (
            <>
              <b>{(100 - hitPct).toFixed(hitPct % 1 === 0 ? 0 : 1)}%</b> of the reads take <b>{Math.round(diskShare * 100)}%</b>{' '}
              of the time. The query runs <b>{slower < 10 ? slower.toFixed(1) : Math.round(slower)}×</b> slower than with
              everything cached.
            </>
          )}
        </SceneLabel>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* The lesson                                                          */
/* ------------------------------------------------------------------ */

export default function LifeOfAQuery() {
  return (
    <>
      <Lead>
        You send <code>SELECT * FROM orders WHERE id = 42;</code> and the answer comes back, usually in a fraction of a
        millisecond. In that time Postgres turned your text into a tree, weighed several ways to find the row, picked one,
        and fetched a few 8 KB pages, ideally from memory. Every performance problem you will ever debug lives in one of
        those steps.
      </Lead>

      <h2>One connection, one process</h2>
      <p>
        Postgres runs as a group of cooperating processes. The first one, the{' '}
        <Term def="The main Postgres process. It listens for new connections and starts a backend process for each one.">
          postmaster
        </Term>
        , listens on port 5432. Every time a client connects, it starts a new <b>backend process</b> that serves that
        connection, and only that connection, until it disconnects.
      </p>
      <p>
        So an app holding 20 connections means 20 backend processes on the server, next to a few helpers that write data
        to disk and clean up in the background. You can see them with <code>ps</code>:
      </p>
      <CodeBlock
        lang="bash"
        title="on the database server"
        code={`$ ps -u postgres -o pid,cmd
    PID CMD
   1021 /usr/pgsql-17/bin/postgres -D /var/lib/pgsql/17/data/
   1024 postgres: checkpointer
   1025 postgres: background writer
   1027 postgres: walwriter
   1028 postgres: autovacuum launcher
   1029 postgres: logical replication launcher
  48213 postgres: app shop 10.0.1.17(52114) idle
  48240 postgres: app shop 10.0.1.17(52130) SELECT`}
        highlight={[9, 10]}
      />
      <p>
        The last two lines are client connections: user <code>app</code>, database <code>shop</code>, and what each one is
        doing right now. All the backends share one large block of memory, <b>shared buffers</b>, where recently used
        pages of tables and indexes are kept. A page that one connection read from disk is in memory for everyone after it.
      </p>

      <h2>Four stages inside the backend</h2>
      <p>
        Inside its backend, every query goes through the same four stages: <b>parse</b>, <b>rewrite</b>, <b>plan</b> and{' '}
        <b>execute</b>. Step through a simple lookup on a table of a million orders.
      </p>

      <QueryJourney />

      <p>
        Notice that the first three stages never touch a row. They only read your SQL and the{' '}
        <Term def="Postgres’s own tables that describe everything else: tables, columns, types, indexes, functions. They live in the pg_catalog schema.">
          system catalog
        </Term>
        . All the real work happens in the executor, but how much work it does was decided one stage earlier.
      </p>

      <h2>The planner decides the speed</h2>
      <p>
        Most queries can be run in many ways. A table can be read from start to finish, called a <b>sequential scan</b>,
        or through an index. Two tables can be joined three different ways, in either order. Every option returns the
        same rows; the amount of work is wildly different. Above, the sequential scan reads 8,334 pages and the index
        scan reads 4.
      </p>
      <p>
        The planner can’t run every option to see which is fastest, so it <b>estimates</b>. Using{' '}
        <Term def="Per-column summaries gathered by ANALYZE: row counts, distinct values, the most common values and a histogram of the rest. Readable in the pg_stats view.">
          statistics
        </Term>{' '}
        about each table, it predicts how many rows every step will produce and turns that into a <b>cost</b>: a number
        in arbitrary units where reading one page in sequence costs 1. <code>EXPLAIN</code> shows you the plan that won:
      </p>
      <CodeBlock
        lang="sql"
        code={`EXPLAIN SELECT * FROM orders WHERE id = 42;

                                QUERY PLAN
---------------------------------------------------------------------------
 Index Scan using orders_pkey on orders  (cost=0.42..8.44 rows=1 width=31)
   Index Cond: (id = 42)`}
        highlight={[5]}
      />
      <Analogy title="A satnav with old traffic data">
        The planner is a satnav. Many routes reach the same destination, and it picks one using its traffic data, the
        statistics. Good data, good route. If the data is stale, it can confidently send you down a road that has been
        closed for a week. The last lesson shows how to spot that in a plan.
      </Analogy>

      <h2>Where the rows really live</h2>
      <p>
        Below the planner, Postgres doesn’t think in rows. It thinks in <b>pages</b>: fixed blocks of 8 KB that it reads,
        caches and writes as a whole.
      </p>

      <PageAnatomy />

      <p>
        Whenever Postgres output mentions <i>blocks</i> or <i>buffers</i>, it is counting these pages. A query that
        returns one row still reads at least one full page, and a query that touches a million rows spread over 8,000
        pages has to get all 8,000 from somewhere.
      </p>

      <p>
        Those pages live on disk, but the executor never reads a data file directly. It asks the <b>buffer manager</b> for a page. If the page is
        already in shared buffers, that’s a <b>cache hit</b>, costing about a microsecond. If not, it’s a <b>miss</b>:
        the page is read from disk first, which takes around 0.1 ms on a local SSD and roughly 1 ms on a network disk such
        as a cloud volume. One miss costs as much as 100 to 1,000 hits.
      </p>

      <CacheLab />

      <p>
        The hit ratio flatters. At 99% the misses look like a rounding error, yet on an SSD they already take half of the
        query’s time. That is why healthy databases keep their hit ratio above 99%, and why memory is usually the first
        thing to add when a database slows down. You can check yours:
      </p>
      <CodeBlock
        lang="sql"
        code={`SELECT round(100.0 * sum(blks_hit) / nullif(sum(blks_hit) + sum(blks_read), 0), 2) AS hit_pct
FROM pg_stat_database;

 hit_pct
---------
   99.71`}
      />
      <p>
        For a single query, <code>EXPLAIN (ANALYZE, BUFFERS)</code> prints lines like <code>Buffers: shared hit=3 read=1</code>:
        three pages found in memory, one read from outside it.
      </p>

      <Note title="There is a second cache underneath">
        Postgres reads its files through the operating system, which keeps recently read file pages in its own page cache.
        So a “read” in Postgres statistics may still be served from the OS cache in a few microseconds, without touching
        the disk. A common starting point is to give <code>shared_buffers</code> about 25% of the server’s RAM (the
        default is only 128 MB) and leave most of the rest for the OS cache.
      </Note>

      <Deeper title="When the cache is full, which page gets evicted?">
        <p>
          Each buffer has a small <b>usage count</b>, bumped (up to 5) every time a query uses the page. When Postgres
          needs a free buffer, a “clock hand” sweeps around the buffers, lowering each count by one, and takes the first
          page whose count has reached zero and that nobody is using right now. Popular pages keep getting bumped, so they
          survive; pages read once fade out.
        </p>
        <p>
          A big sequential scan could still flush everything else out. To prevent that, a scan of a table larger than a
          quarter of shared buffers reuses a small ring of 256 KB of buffers instead of filling the whole cache with pages
          it will never read again.
        </p>
      </Deeper>

      <Quiz
        question="Which stage decides whether Postgres uses an index for your query?"
        options={['The parser', 'The rewriter', 'The planner', 'The executor']}
        answer={2}
        explain="The planner estimates the cost of each possible plan, such as a sequential scan versus an index scan, and hands the cheapest to the executor. The executor simply follows the plan it was given."
      />

      <Takeaways
        items={[
          <>
            Each connection gets its own <b>backend process</b>, which parses, rewrites, plans and executes every query
            sent on it.
          </>,
          <>
            The <b>planner</b> estimates a cost for each way to run a query using table statistics; the plan it picks
            decides how fast the query is.
          </>,
          <>
            Data lives in <b>8 KB pages</b>. A page found in <b>shared buffers</b> costs about a microsecond; one read
            from disk costs 100 to 1,000 times more.
          </>,
        ]}
      />
    </>
  );
}
