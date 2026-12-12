import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Boxes, Database, Funnel } from 'lucide-react';
import {
  Arrow,
  Cells,
  Chip,
  CodeBlock,
  Controls,
  Deeper,
  Figure,
  Group,
  InProduction,
  Lead,
  Node,
  Quiz,
  SceneLabel,
  Slider,
  Stat,
  Takeaways,
  Term,
  Toggle,
  Warning,
  type Tone,
} from '../../../learn';

/* ------------------------------------------------------------------ */
/* Figure 1: reading a plan, one part at a time                        */
/* ------------------------------------------------------------------ */

/** A plan line: plain text, or a marked fragment that lights up when its mark is active. */
type Seg = string | { t: string; m: string };

const QUERY = 'EXPLAIN ANALYZE SELECT * FROM orders WHERE customer_id = 42;';

// orders: 10 million rows in 100,000 pages. The numbers are internally consistent:
// 152083.33 = 100,000 pages × 1.0 + 10M rows × 0.0125 / 2.4 (parallel share).
const BEFORE: Seg[][] = [
  [
    { t: 'Gather', m: 'node' },
    '  (cost=1000.00..153093.13 rows=98 width=52) (actual time=2.135..412.877 rows=103 loops=1)',
  ],
  ['  Workers Planned: 2'],
  ['  Workers Launched: 2'],
  [
    '  ->  ',
    { t: 'Parallel Seq Scan on orders', m: 'node' },
    '  ',
    { t: '(cost=0.00..152083.33 rows=41 width=52)', m: 'est' },
    ' ',
    { t: '(actual time=5.322..406.130 rows=34 loops=3)', m: 'act' },
  ],
  ['        ', { t: 'Filter: (customer_id = 42)', m: 'filter' }],
  ['        ', { t: 'Rows Removed by Filter: 3333299', m: 'filter' }],
  ['Planning Time: 0.095 ms'],
  [{ t: 'Execution Time: 412.926 ms', m: 'total' }],
];

const AFTER: Seg[][] = [
  [
    { t: 'Bitmap Heap Scan on orders', m: 'heap' },
    '  (cost=5.19..393.96 rows=98 width=52) (actual time=0.041..0.212 rows=103 loops=1)',
  ],
  ['  Recheck Cond: (customer_id = 42)'],
  ['  Heap Blocks: exact=103'],
  [
    '  ->  ',
    { t: 'Bitmap Index Scan on orders_customer_id_idx', m: 'idx' },
    '  (cost=0.00..5.17 rows=98 width=0) (actual time=0.023..0.023 rows=103 loops=1)',
  ],
  ['        Index Cond: (customer_id = 42)'],
  ['Planning Time: 0.112 ms'],
  [{ t: 'Execution Time: 0.241 ms', m: 'total' }],
];

function PlanText({ lines, marks, fixed }: { lines: Seg[][]; marks: string[]; fixed: boolean }) {
  return (
    <div className="w-full min-w-0 overflow-hidden rounded-2xl border border-line-2 bg-surface text-left shadow-sm">
      <div className="flex items-start justify-between gap-3 border-b border-line bg-surface-2/60 px-3.5 py-2">
        <span className="min-w-0 font-mono text-[11.5px] leading-snug text-ink-2">{QUERY}</span>
        <Chip tone={fixed ? 'ok' : 'warn'}>{fixed ? 'with index' : 'no index'}</Chip>
      </div>
      <pre className="ltr overflow-x-auto px-3.5 py-3 font-mono text-[12px] leading-[1.8] text-ink-3">
        {lines.map((line, i) => (
          <div key={i} className="w-max min-w-full">
            {line.map((seg, j) =>
              typeof seg === 'string' ? (
                <span key={j}>{seg}</span>
              ) : (
                <span
                  key={j}
                  className={[
                    'rounded-[5px] transition-colors duration-300',
                    marks.includes(seg.m)
                      ? 'bg-accent-soft font-semibold text-accent-ink ring-1 ring-accent-line'
                      : 'text-ink-2',
                  ].join(' ')}
                >
                  {seg.t}
                </span>
              ),
            )}
          </div>
        ))}
      </pre>
    </div>
  );
}

interface Fact {
  term: React.ReactNode;
  text: React.ReactNode;
  /** Show the term as a big number. */
  stat?: boolean;
  tone?: Tone;
}

function Facts({ items, step }: { items: Fact[]; step: number }) {
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      {items.map((f, i) => (
        <motion.div
          key={`${step}-${i}`}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: i * 0.08 }}
          className="rounded-xl border border-line-2 bg-surface px-3.5 py-3"
        >
          {f.stat ? (
            <Stat size="sm" value={f.term} label={f.text} tone={f.tone} />
          ) : (
            <>
              <div className="break-words font-mono text-[12px] font-semibold text-accent-ink">{f.term}</div>
              <div className="mt-1 text-[13px] leading-snug text-ink-2">{f.text}</div>
            </>
          )}
        </motion.div>
      ))}
    </div>
  );
}

const PLAN_STEPS: { lines: Seg[][]; marks: string[]; facts: Fact[]; caption: React.ReactNode }[] = [
  {
    lines: BEFORE,
    marks: ['node', 'total'],
    facts: [
      { term: 'Parallel Seq Scan', text: 'Reads the whole table, split across three processes.' },
      { term: 'Gather', text: 'Collects the rows those processes found into one result.' },
      { term: 'Execution Time', text: '412.9 ms for the whole query, start to finish.' },
    ],
    caption: (
      <>
        <code>EXPLAIN ANALYZE</code> runs the query and prints its plan as a tree. Each <code>-&gt;</code> marks a{' '}
        <b>node</b> that feeds rows to the node above it.
      </>
    ),
  },
  {
    lines: BEFORE,
    marks: ['est'],
    facts: [
      { term: 'cost=0.00..152083.33', text: 'Estimated cost to the first row .. to the last. Planner units, not ms.' },
      { term: 'rows=41', text: 'Rows it expects from each process: 98 in total, as Gather shows.' },
      { term: 'width=52', text: 'Average size of one result row, in bytes.' },
    ],
    caption: (
      <>
        The first parentheses are the planner’s <b>estimates</b>, made before anything ran: a cost in abstract units,
        and how many rows it expects.
      </>
    ),
  },
  {
    lines: BEFORE,
    marks: ['act'],
    facts: [
      { term: 'actual time=5.322..406.130', text: 'Real milliseconds to the first row .. to the last.' },
      { term: 'loops=3', text: 'The node ran three times: the leader plus two workers. Numbers are per loop.' },
      { term: 'rows=34', text: '34 × 3 ≈ 103 rows. The estimate of 98 was close.' },
    ],
    caption: (
      <>
        The second parentheses are what <b>really happened</b>: milliseconds and row counts, averaged per loop. Compare
        them with the estimates.
      </>
    ),
  },
  {
    lines: BEFORE,
    marks: ['filter'],
    facts: [
      { term: '10 million', text: 'rows read and checked against the filter', stat: true, tone: 'bad' },
      { term: '103', text: 'rows that matched and were returned', stat: true },
      {
        term: 'Rows Removed by Filter',
        text: '3,333,299 per loop, × 3. Nothing lets Postgres jump to customer 42, so it checks every row.',
      },
    ],
    caption: (
      <>
        The problem: to return 103 rows, Postgres read all <b>10 million</b> and threw the rest away. There is no index
        on <code>customer_id</code>.
      </>
    ),
  },
  {
    lines: AFTER,
    marks: ['idx', 'heap', 'total'],
    facts: [
      { term: 'Bitmap Index Scan', text: 'Looks up 42 in the new index and notes where the 103 rows live.' },
      { term: 'Bitmap Heap Scan', text: 'Reads only the table pages holding those rows: 103 of them.' },
      { term: '0.24 ms', text: 'down from 412.9 ms, about 1,700× faster', stat: true, tone: 'ok' },
    ],
    caption: (
      <>
        After <code>CREATE INDEX ON orders (customer_id)</code>, an <b>index scan</b> finds the 103 rows directly. The
        query drops from 412.9 ms to 0.24 ms.
      </>
    ),
  },
];

function PlanReader() {
  return (
    <Figure title="Reading an EXPLAIN ANALYZE plan" steps={PLAN_STEPS.map((s) => s.caption)}>
      {(step) => {
        const s = PLAN_STEPS[step];
        return (
          <div className="mx-auto grid max-w-[920px] gap-4">
            <PlanText lines={s.lines} marks={s.marks} fixed={s.lines === AFTER} />
            <Facts items={s.facts} step={step} />
          </div>
        );
      }}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 2: connections add up                                        */
/* ------------------------------------------------------------------ */

const MAX_CONNECTIONS = 100; // Postgres default
const BOUNCER_POOL = 20; // PgBouncer default_pool_size
const BUSY_SHARE = 0.05; // assume each app connection is inside a transaction 5% of the time

const fmt = (n: number) => n.toLocaleString('en-US');

/** An arrow that points down in the stacked layout and right once the boxes sit side by side. */
function FlowArrow({ label, tone }: { label: string; tone?: Tone }) {
  return (
    <>
      <div className="py-2 lg:hidden">
        <Arrow dir="down" label={label} flow tone={tone} length={36} />
      </div>
      <div className="hidden min-w-[120px] flex-1 self-stretch lg:flex">
        <Arrow dir="right" label={label} flow tone={tone} />
      </div>
    </>
  );
}

function PoolLab() {
  const [instances, setInstances] = useState(4);
  const [pool, setPool] = useState(20);
  const [bouncer, setBouncer] = useState(false);

  const wanted = instances * pool;
  const server = Math.min(wanted, bouncer ? BOUNCER_POOL : MAX_CONNECTIONS);
  const refused = bouncer ? 0 : Math.max(0, wanted - MAX_CONNECTIONS);
  const full = refused > 0;
  const busy = Math.round(wanted * BUSY_SHARE);
  const queued = bouncer && busy > BOUNCER_POOL;

  const apps = Array.from({ length: instances }, (_, i) => ({ key: `a${i}`, label: pool }));
  const slots = Array.from({ length: MAX_CONNECTIONS }, (_, i) => ({
    key: `s${i}`,
    tone: (i < server ? (full ? 'bad' : 'accent') : 'neutral') as Tone,
  }));

  let message: React.ReactNode;
  if (queued) {
    message = (
      <>
        If each app connection is busy 5% of the time, about <b>{busy} transactions</b> want to run at once, more than
        the pool’s 20. The extra ones wait their turn in PgBouncer instead of failing.
      </>
    );
  } else if (bouncer) {
    message = (
      <>
        <b>{fmt(wanted)}</b> app connections share <b>{server}</b> real ones. PgBouncer lends a Postgres connection out
        for one transaction at a time, then takes it back.
      </>
    );
  } else if (full) {
    message = (
      <>
        The apps want {fmt(wanted)} connections, but Postgres allows 100: <b>{fmt(refused)} are refused</b>, and the
        requests that needed them fail.
      </>
    );
  } else {
    message = (
      <>
        {fmt(wanted)} connections fit under <code>max_connections</code>, and most of them sit idle. Now add
        instances, as autoscaling would during a traffic spike.
      </>
    );
  }

  return (
    <Figure
      title="Where do all the connections go?"
      kind="play"
      onReset={() => {
        setInstances(4);
        setPool(20);
        setBouncer(false);
      }}
      controls={
        <Controls>
          <Slider label="App instances" value={instances} min={1} max={30} onChange={setInstances} />
          <Slider label="Pool size per instance" value={pool} min={5} max={50} step={5} onChange={setPool} />
          <Toggle label="PgBouncer (transaction mode)" checked={bouncer} onChange={setBouncer} />
        </Controls>
      }
    >
      <div className="mx-auto max-w-[900px]">
        {/* Side by side only from lg: the three boxes need ~750 px. Below that, a vertical stack. */}
        <div className="flex flex-col items-center gap-1 lg:flex-row lg:gap-3">
          <Group label="apps" icon={Boxes} dashed={false}>
            <Cells items={apps} cols={6} size={26} />
            <div className="mt-2.5 text-center font-mono text-[11px] text-ink-3">
              {instances} × {pool} = {fmt(wanted)}
            </div>
          </Group>
          <FlowArrow label={`${fmt(wanted)} connections`} />
          <Node
            icon={Funnel}
            label="PgBouncer"
            sub={bouncer ? `${fmt(wanted)} in, ${server} out` : 'not in use'}
            ghost={!bouncer}
            active={bouncer}
          />
          <FlowArrow label={`${server} connections`} tone={full ? 'bad' : undefined} />
          <Group label="postgres" icon={Database} tone={full ? 'bad' : 'neutral'} active={full} dashed={false}>
            <Cells items={slots} cols={10} size={15} />
            <div className="mt-2.5 text-center font-mono text-[11px] text-ink-3">max_connections = 100</div>
          </Group>
        </div>

        <div className="mt-8 grid grid-cols-3 gap-4">
          <Stat size="sm" value={fmt(wanted)} label="connections the apps keep open" />
          <Stat
            size="sm"
            value={server}
            label="Postgres processes serving them"
            tone={full ? 'bad' : bouncer ? 'ok' : 'neutral'}
          />
          <Stat size="sm" value={fmt(refused)} label="connections refused" tone={full ? 'bad' : 'neutral'} />
        </div>

        <div className="mt-5 flex min-h-[22px] justify-center">
          {full && (
            <Chip tone="bad" solid>
              FATAL: sorry, too many clients already
            </Chip>
          )}
          {queued && <Chip tone="warn">~{busy} transactions at once, 20 connections</Chip>}
        </div>

        <SceneLabel className="!text-[14px]">{message}</SceneLabel>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* The lesson                                                          */
/* ------------------------------------------------------------------ */

export default function ExplainAndPooling() {
  return (
    <>
      <Lead>
        When Postgres feels slow, the cause is usually a query doing far more work than it needs to, or more
        connections than the server can handle. You don’t have to guess which: Postgres records what every query costs,
        and will explain exactly how it runs any one of them.
      </Lead>

      <h2>Find the queries that cost the most</h2>
      <p>
        Start with the <code>pg_stat_statements</code>{' '}
        <Term def="An add-on module that adds features to Postgres. Many, like this one, ship with Postgres itself and are enabled with CREATE EXTENSION.">
          extension
        </Term>
        . It groups queries that differ only in their constants, and records how often each ran and how long it took.
        Turn it on once: add it to <code>shared_preload_libraries</code> in <code>postgresql.conf</code>, restart, and run{' '}
        <code>CREATE EXTENSION pg_stat_statements;</code>. Then ask for the biggest total:
      </p>
      <CodeBlock
        lang="sql"
        code={`SELECT calls,
       round(total_exec_time) AS total_ms,
       round(mean_exec_time::numeric, 1) AS mean_ms,
       query
FROM pg_stat_statements
ORDER BY total_exec_time DESC
LIMIT 3;

  calls  | total_ms | mean_ms |                       query
---------+----------+---------+---------------------------------------------------
   18240 |  7531770 |   412.9 | SELECT * FROM orders WHERE customer_id = $1
 2914880 |   932762 |     0.3 | SELECT * FROM users WHERE id = $1
     288 |   410112 |  1424.0 | SELECT count(*) FROM orders WHERE created_at > $1`}
        highlight={[11]}
      />
      <p>
        Sort by total time, not by the time of one call. The top query here isn’t the slowest (the third one is), but
        it runs thousands of times, so it costs the most. To also catch single slow runs, set{' '}
        <code>log_min_duration_statement = '500ms'</code> and Postgres logs every statement that takes longer.
      </p>

      <h2>Read the plan with EXPLAIN ANALYZE</h2>
      <p>
        Once you know which query to fix, ask Postgres how it runs it. <code>EXPLAIN</code> shows the plan the planner
        chose, with its estimates. <code>EXPLAIN ANALYZE</code> also runs the query and records what really happened at
        every step. Here is the top query from above.
      </p>

      <PlanReader />

      <p>Two habits make any plan readable:</p>
      <ul>
        <li>
          <b>Find where the time jumps.</b> A node’s actual time includes its children’s, so walk down the tree until
          the time stops growing. That node is doing the work.
        </li>
        <li>
          <b>Compare estimated and actual rows.</b> When they differ by 10× or more, the planner is working from a wrong
          picture of your data, and the plan it picked may be wrong too.
        </li>
      </ul>
      <p>
        Add <code>BUFFERS</code>, as in <code>EXPLAIN (ANALYZE, BUFFERS)</code>, to also see how many pages came from
        memory and how many from disk. Since Postgres 18 it is included by default.
      </p>

      <Warning title="EXPLAIN ANALYZE really runs the statement">
        That includes <code>INSERT</code>, <code>UPDATE</code> and <code>DELETE</code>. To look at a write without
        keeping it, wrap it: <code>BEGIN; EXPLAIN ANALYZE DELETE FROM …; ROLLBACK;</code>
      </Warning>

      <h2>When the planner guesses wrong</h2>
      <p>
        Row estimates come from <b>statistics</b>: a sample of each column’s values, collected by <code>ANALYZE</code>.
        Autovacuum refreshes them once about 10% of a table has changed, but a big import can outrun it. This plan
        expected 1 pending order and found 48,210:
      </p>
      <CodeBlock
        lang="sql"
        code={`EXPLAIN ANALYZE
SELECT o.*, c.email FROM orders o JOIN customers c ON c.id = o.customer_id
WHERE o.status = 'pending';

Nested Loop  (cost=0.86..16.91 rows=1 width=97) (actual time=0.052..1843.420 rows=48210 loops=1)
  ->  Index Scan using orders_status_idx on orders o  (cost=0.43..8.45 rows=1 width=52) (actual time=0.031..96.528 rows=48210 loops=1)
        Index Cond: (status = 'pending'::text)
  ->  Index Scan using customers_pkey on customers c  (cost=0.43..8.45 rows=1 width=45) (actual time=0.035..0.035 rows=1 loops=48210)
        Index Cond: (id = o.customer_id)
Planning Time: 0.318 ms
Execution Time: 1846.912 ms`}
        highlight={[6, 8]}
      />
      <p>
        Believing one row would match, the planner chose a <b>nested loop</b>: for each pending order, one lookup in{' '}
        <code>customers</code>. Fine once; slow 48,210 times. Run <code>ANALYZE orders;</code> and the estimate becomes
        about 48,000, so the planner can pick a plan built for that many rows, such as a hash join that reads each table
        once.
      </p>

      <h2>Too many connections</h2>
      <p>
        Remember from the first lesson that every connection gets its own backend process. Even idle, it holds a few
        megabytes of memory, and Postgres accepts at most <code>max_connections</code> of them: 100 by default. Apps
        keep a pool of open connections in every instance, so the total multiplies as you scale out. Try it:
      </p>

      <PoolLab />

      <p>
        A <b>connection pooler</b> fixes this from the middle. PgBouncer, the most common one, is a small proxy that
        apps connect to instead of Postgres. Connections to PgBouncer are cheap. In <b>transaction mode</b> it lends a
        real Postgres connection to a client for one transaction only, so a few dozen can serve thousands of clients:
      </p>
      <CodeBlock
        lang="ini"
        title="pgbouncer.ini"
        code={`[databases]
app = host=10.0.1.5 port=5432 dbname=app

[pgbouncer]
listen_addr = 0.0.0.0
listen_port = 6432
auth_type = scram-sha-256
auth_file = /etc/pgbouncer/userlist.txt
pool_mode = transaction
max_client_conn = 5000
default_pool_size = 20`}
        highlight={[9, 10, 11]}
      />
      <p>
        Apps then connect to port 6432 instead of 5432. <code>max_client_conn</code> (100 by default) caps the clients
        PgBouncer accepts, and <code>default_pool_size</code> caps the real connections for each database and user.
      </p>

      <Warning title="Transaction mode changes what a session means">
        Two transactions from the same client may run on different server connections, so anything tied to a session
        can break: <code>SET</code> without <code>LOCAL</code>, <code>LISTEN</code>, session-level advisory locks, and
        temporary tables that outlive a transaction. Prepared statements need PgBouncer 1.21 or later with{' '}
        <code>max_prepared_statements</code> set.
      </Warning>

      <InProduction title="Fewer connections than you think">
        A server runs only about as many queries at once as it has CPU cores, plus some waiting on disk; beyond that,
        connections just take turns. A few connections per core is a common starting point, then measure. Many managed
        services offer a pooler: Azure’s flexible server includes PgBouncer, and AWS has RDS Proxy.
      </InProduction>

      <Deeper title="Why not just raise max_connections?">
        <p>
          You can, and a few hundred is fine on a large server. But every backend costs memory: its own caches, plus up
          to <code>work_mem</code> (4 MB by default) for each sort or hash in the query it is running, which adds up
          fast under load. Some shared structures, like the lock table, are sized by <code>max_connections</code>.
        </p>
        <p>
          With thousands of mostly idle connections, taking snapshots also gets slower (Postgres 14 improved this a
          lot). And changing <code>max_connections</code> needs a restart. A pooler solves the problem where it starts.
        </p>
      </Deeper>

      <Quiz
        question="In EXPLAIN ANALYZE output, a node shows rows=1 in its estimate but rows=48210 in its actual numbers. What should you try first?"
        options={[
          'Add more memory to the server',
          'Run ANALYZE on the table so the planner has fresh statistics',
          'Raise max_connections',
          'Rewrite the query as two separate queries',
        ]}
        answer={1}
        explain="The planner chose its plan believing one row would match. ANALYZE refreshes the statistics behind that estimate, and with a realistic number the planner can choose a plan that suits 48,000 rows."
      />

      <Takeaways
        items={[
          <>
            Find the queries worth fixing with <code>pg_stat_statements</code>, sorted by <b>total</b> time.
          </>,
          <>
            <code>EXPLAIN ANALYZE</code> puts estimates next to reality. Look for where time jumps, rows thrown away by
            a filter, and estimates far from the actual rows.
          </>,
          <>
            Every connection is a process. A <b>pooler</b> like PgBouncer lets thousands of clients share a few dozen
            real connections.
          </>,
        ]}
      />
    </>
  );
}
