import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { ListTree, Table2 } from 'lucide-react';
import {
  Analogy,
  Arrow,
  Brick,
  Chip,
  CodeBlock,
  CodeCard,
  Controls,
  Deeper,
  Figure,
  Lead,
  Meter,
  Quiz,
  SceneLabel,
  Segmented,
  Slider,
  Stat,
  Takeaways,
  Term,
  Warning,
} from '../../../learn';

/* ------------------------------------------------------------------ */
/* Figure 1: sequential scan vs index scan as the table grows          */
/* ------------------------------------------------------------------ */

const SIZES = [1_000, 3_000, 10_000, 30_000, 100_000, 300_000, 1_000_000, 3_000_000, 10_000_000];
const ROWS_PER_PAGE = 100; // ~80-byte rows in an 8 KB page
const LEAF_ENTRIES = 350; // integer keys per leaf page
const FANOUT = 300; // child pointers per inner page

/** Pages on each level of a B-tree, root first. */
function treeLevels(rows: number): number[] {
  const leaves = Math.max(1, Math.ceil(rows / LEAF_ENTRIES));
  const levels = [leaves];
  let n = leaves;
  while (n > 1) {
    n = Math.ceil(n / FANOUT);
    levels.unshift(n);
  }
  return levels;
}

const fmt = (n: number) => n.toLocaleString('en-US');

function fmtBytes(pages: number) {
  const kb = pages * 8;
  if (kb < 1024) return `${fmt(kb)} kB`;
  const mb = kb / 1024;
  if (mb < 1024) return `${mb < 10 ? mb.toFixed(1) : fmt(Math.round(mb))} MB`;
  return `${(mb / 1024).toFixed(1)} GB`;
}

function levelName(i: number, count: number) {
  if (count === 1) return 'root (also the leaf)';
  if (i === 0) return 'root';
  if (i === count - 1) return 'leaf';
  return 'inner';
}

function ScanLab() {
  const [idx, setIdx] = useState(6);
  const rows = SIZES[idx];
  const seqPages = Math.ceil(rows / ROWS_PER_PAGE);
  const levels = treeLevels(rows);
  const idxPages = levels.length + 1;
  const widest = Math.log10(levels[levels.length - 1] + 1);

  return (
    <Figure
      title="Read everything, or walk the tree?"
      kind="play"
      controls={
        <Controls>
          <Slider
            label="Rows in the table"
            value={idx}
            min={0}
            max={SIZES.length - 1}
            onChange={setIdx}
            format={(v) => fmt(SIZES[v])}
            hint="Finding one row by its id. About 100 rows fit in each 8 KB table page."
          />
        </Controls>
      }
    >
      <div className="mx-auto grid max-w-[780px] gap-8 md:grid-cols-2">
        <div className="grid content-start gap-5">
          <div>
            <div className="text-[13px] font-semibold text-ink">Sequential scan</div>
            <div className="text-[12.5px] text-ink-3">reads every page of the table</div>
          </div>
          <Stat value={`${fmt(seqPages)}`} label={`pages read · ${fmtBytes(seqPages)}`} tone="warn" />
          <Meter value={seqPages} max={seqPages} tone="warn" height={10} />
          <div className="h-px bg-line" />
          <div>
            <div className="text-[13px] font-semibold text-ink">Index scan</div>
            <div className="text-[12.5px] text-ink-3">one page per tree level, then the row itself</div>
          </div>
          <Stat value={`${idxPages}`} label={`pages read · ${fmtBytes(idxPages)}`} tone="accent" />
          <Meter value={idxPages} max={seqPages} tone="accent" height={10} />
        </div>

        <div className="flex flex-col">
          <div className="mb-3 flex items-center gap-1.5 font-mono text-[11px] text-ink-3">
            <ListTree className="size-3.5" /> the B-tree for {fmt(rows)} rows
          </div>
          <div className="grid gap-1.5">
            {levels.map((pages, i) => {
              const w = 22 + 78 * (Math.log10(pages + 1) / (widest || 1));
              return (
                <motion.div
                  key={i}
                  initial={false}
                  animate={{ width: `${Math.min(100, w)}%` }}
                  transition={{ type: 'spring', stiffness: 200, damping: 26 }}
                  className="mx-auto min-w-[150px]"
                >
                  <Brick
                    size="sm"
                    state="active"
                    label={levelName(i, levels.length)}
                    meta={`${fmt(pages)} ${pages === 1 ? 'page' : 'pages'}`}
                  />
                </motion.div>
              );
            })}
            <div className="flex justify-center">
              <Arrow dir="down" length={22} active />
            </div>
            <div className="mx-auto w-[60%] min-w-[150px]">
              <Brick size="sm" icon={Table2} label="table row" meta="1 page" tone="ok" />
            </div>
          </div>
          <SceneLabel>
            <b>{levels.length}</b> {levels.length === 1 ? 'level' : 'levels'} deep. The tree gets <b>wider</b> as rows are
            added, but only <b>one page per level</b> is read.
          </SceneLabel>
        </div>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 2: one B-tree lookup, page by page                           */
/* ------------------------------------------------------------------ */

const lookupSteps = [
  <>
    Looking for <code>maya@example.com</code>. The search starts at the <b>root page</b>, whose keys split the alphabet:
    everything from <code>g</code> up to <code>n</code> is under its second entry.
  </>,
  <>
    One level down, an <b>inner page</b> narrows it again. <code>maya</code> sorts between <code>ma</code> and{' '}
    <code>mi</code>, so the search follows that entry.
  </>,
  <>
    The <b>leaf page</b> holds the actual keys, in order. Here is <code>maya@example.com</code>, stored with its row’s
    address, the ctid <b>(8412,3)</b>.
  </>,
  <>
    Postgres jumps to <b>page 8412</b> of the table, called the <b>heap</b>, and reads item 3: Maya’s row.
  </>,
  <>
    <b>Four page reads</b> out of more than 50,000 in the table. Each level divides the search by a few hundred, so the
    tree stays shallow.
  </>,
];

type PageState = 'idle' | 'active' | 'done';

function KeyPage({
  title,
  keys,
  pick,
  state,
  wide = false,
}: {
  title: string;
  keys: string[];
  pick: number;
  state: PageState;
  wide?: boolean;
}) {
  return (
    <motion.div
      initial={false}
      animate={{ opacity: state === 'idle' ? 0.4 : 1, scale: state === 'active' ? 1.03 : 1 }}
      transition={{ type: 'spring', stiffness: 300, damping: 28 }}
      className={[
        'min-w-0 rounded-xl border bg-surface px-2 pb-2 pt-1.5 transition-[border-color,box-shadow] duration-300',
        state === 'active' ? 'border-accent-line shadow-[0_0_0_4px_var(--accent-soft)]' : 'border-line-2 shadow-xs',
      ].join(' ')}
    >
      <div className="mb-1 font-mono text-[10px] text-ink-3">{title}</div>
      <div className={`grid gap-1 ${wide ? 'grid-cols-2' : 'grid-cols-4'}`}>
        {keys.map((k, i) => (
          <span
            key={k}
            className={[
              'truncate rounded-md px-1.5 py-1 text-center font-mono text-[11px] transition-colors duration-300',
              i === pick && state !== 'idle' ? 'bg-accent font-semibold text-on-accent' : 'bg-surface-2 text-ink-2',
            ].join(' ')}
          >
            {k}
          </span>
        ))}
      </div>
    </motion.div>
  );
}

function Sibling() {
  return (
    <div className="hidden w-14 place-items-center self-stretch rounded-xl border border-dashed border-line-2 font-mono text-[12px] text-ink-4 sm:grid">
      …
    </div>
  );
}

function pageState(level: number, step: number): PageState {
  if (step === level) return 'active';
  return step > level ? 'done' : 'idle';
}

function BTreeLookup() {
  return (
    <Figure title="One lookup, four pages" steps={lookupSteps}>
      {(step) => (
        <div className="mx-auto flex max-w-[560px] flex-col items-stretch">
          <div className="mx-auto w-full max-w-[300px]">
            <KeyPage title="root page" keys={['a', 'g', 'n', 't']} pick={1} state={pageState(0, step)} />
          </div>
          <div className="flex justify-center">
            <Arrow dir="down" length={34} label="g ≤ maya < n" flow={step === 1} active={step >= 1} />
          </div>
          <div className="flex items-stretch justify-center gap-2">
            <Sibling />
            <div className="w-full max-w-[300px]">
              <KeyPage title="inner page" keys={['g', 'j', 'ma', 'mi']} pick={2} state={pageState(1, step)} />
            </div>
            <Sibling />
          </div>
          <div className="flex justify-center">
            <Arrow dir="down" length={34} label="ma ≤ maya < mi" flow={step === 2} active={step >= 2} />
          </div>
          <div className="flex items-stretch justify-center gap-2">
            <Sibling />
            <div className="w-full max-w-[300px]">
              <KeyPage
                title="leaf page"
                wide
                keys={['marco@… (812,1)', 'maria@… (37,5)', 'maya@… (8412,3)', 'mei@… (2204,7)']}
                pick={2}
                state={pageState(2, step)}
              />
            </div>
            <Sibling />
          </div>
          <div className="flex justify-center">
            <Arrow dir="down" length={34} label="ctid (8412,3)" flow={step === 3} active={step >= 3} />
          </div>
          <div className="mx-auto w-full max-w-[300px]">
            <motion.div
              initial={false}
              animate={{ opacity: step >= 3 ? 1 : 0.4 }}
              className={[
                'rounded-xl border bg-surface px-2 pb-2 pt-1.5 transition-[border-color,box-shadow] duration-300',
                step === 3 ? 'border-accent-line shadow-[0_0_0_4px_var(--accent-soft)]' : 'border-line-2 shadow-xs',
              ].join(' ')}
            >
              <div className="mb-1 flex items-center gap-1 font-mono text-[10px] text-ink-3">
                <Table2 className="size-3" /> users table · page 8412
              </div>
              <div className="grid gap-1">
                {['1 · lin@…', '2 · omar@…', '3 · maya@example.com · Maya', '4 · zoe@…'].map((r, i) => (
                  <Brick
                    key={r}
                    size="sm"
                    label={r}
                    state={i === 2 && step >= 3 ? 'active' : 'normal'}
                    className="!py-1"
                  />
                ))}
              </div>
            </motion.div>
          </div>
          <div className="mt-4 flex h-6 justify-center">
            {step === 4 && <Chip tone="accent">4 pages read · table has 50,000+</Chip>}
          </div>
        </div>
      )}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 3: will Postgres use the index?                              */
/* ------------------------------------------------------------------ */

type Verdict = 'ok' | 'bad' | 'warn';
interface IndexCase {
  key: string;
  label: string;
  where: string;
  plan: string;
  verdict: Verdict;
  verdictLabel: string;
  why: React.ReactNode;
  fix?: string;
}

const CASES: IndexCase[] = [
  {
    key: 'eq',
    label: 'email = …',
    where: "WHERE email = 'maya@example.com';",
    plan: `Index Scan using users_email_idx on users
  Index Cond: (email = 'maya@example.com'::text)`,
    verdict: 'ok',
    verdictLabel: 'uses the index',
    why: <>An equality test on the indexed column. The tree leads straight to the one matching entry.</>,
  },
  {
    key: 'fn',
    label: 'lower(email)',
    where: "WHERE lower(email) = 'maya@example.com';",
    plan: `Seq Scan on users
  Filter: (lower(email) = 'maya@example.com'::text)`,
    verdict: 'bad',
    verdictLabel: 'can’t use the index',
    why: (
      <>
        The index is sorted by <code>email</code>. It knows nothing about <code>lower(email)</code>, so Postgres has to
        compute it for every row.
      </>
    ),
    fix: 'CREATE INDEX ON users (lower(email));',
  },
  {
    key: 'like',
    label: "LIKE '%…'",
    where: "WHERE email LIKE '%@gmail.com';",
    plan: `Seq Scan on users
  Filter: (email ~~ '%@gmail.com'::text)`,
    verdict: 'bad',
    verdictLabel: 'can’t use the index',
    why: (
      <>
        A pattern that starts with <code>%</code> has no fixed beginning, so sorted order can’t narrow anything down. (
        <code>~~</code> is how plans spell LIKE.)
      </>
    ),
    fix: 'CREATE EXTENSION pg_trgm;\nCREATE INDEX ON users USING gin (email gin_trgm_ops);',
  },
  {
    key: 'rare',
    label: "country = 'IS'",
    where: "WHERE country = 'IS';",
    plan: `Bitmap Heap Scan on users
  Recheck Cond: (country = 'IS'::text)
  ->  Bitmap Index Scan on users_country_idx
        Index Cond: (country = 'IS'::text)`,
    verdict: 'ok',
    verdictLabel: 'uses the index',
    why: (
      <>
        Statistics say about 0.1% of users live in Iceland. Postgres collects their addresses from the index, sorts them
        by page, then reads each page once: a <b>bitmap scan</b>.
      </>
    ),
  },
  {
    key: 'common',
    label: "country = 'US'",
    where: "WHERE country = 'US';",
    plan: `Seq Scan on users
  Filter: (country = 'US'::text)`,
    verdict: 'warn',
    verdictLabel: 'skips the index, on purpose',
    why: (
      <>
        About 60% of users are in the US. Jumping from index to table for most of the rows costs more than reading the
        table straight through, so the planner ignores the index. It’s right to.
      </>
    ),
  },
];

function IndexUseLab() {
  const [key, setKey] = useState('eq');
  const c = CASES.find((x) => x.key === key) ?? CASES[0];
  const usesIndex = c.verdict === 'ok';
  return (
    <Figure
      title="Will Postgres use the index?"
      kind="play"
      controls={
        <Controls>
          <Segmented
            label="Pick a query"
            size="sm"
            value={key}
            onChange={setKey}
            options={CASES.map((x) => ({ value: x.key, label: x.label }))}
          />
        </Controls>
      }
    >
      <div className="mx-auto grid max-w-[820px] items-start gap-6 md:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
        <div className="grid min-w-0 gap-1">
          <CodeCard title="query" lang="sql" code={`SELECT * FROM users\n${c.where}`} highlight={[2]} />
          <div className="flex justify-center">
            <Arrow dir="down" length={26} label="EXPLAIN (COSTS OFF)" active />
          </div>
          <CodeCard title="the plan Postgres picks" code={c.plan} highlight={usesIndex && c.plan.includes('->') ? [1, 3] : [1]} />
        </div>
        <motion.div
          key={c.key}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="grid min-w-0 content-start gap-3 md:pt-2"
        >
          <div>
            <Chip tone={c.verdict} solid>
              {c.verdictLabel}
            </Chip>
          </div>
          <p className="rich text-[14.5px] leading-relaxed text-ink-2">{c.why}</p>
          {c.fix && (
            <div className="grid gap-1.5">
              <div className="font-mono text-[10.5px] uppercase tracking-[0.08em] text-ink-3">the fix</div>
              <CodeCard lang="sql" code={c.fix} />
            </div>
          )}
          <SceneLabel className="!mt-1 !text-left">
            Table <code>users</code>: 100,000 rows, B-tree indexes on <code>email</code> and <code>country</code>.
          </SceneLabel>
        </motion.div>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* The lesson                                                          */
/* ------------------------------------------------------------------ */

export default function Indexes() {
  return (
    <>
      <Lead>
        Finding one user among five million without an index means checking all five million: about 50,000 pages. With a
        B-tree index, Postgres reads four. That gap grows with every row you add, which is why the right index beats
        almost any other tuning.
      </Lead>

      <h2>Without an index, Postgres reads everything</h2>
      <p>
        With no index on the column you filter by, Postgres has one option: a <b>sequential scan</b>. It reads the
        table’s pages in order, first to last, and tests every row against your <code>WHERE</code> clause. Reading pages
        in order is the fastest kind of disk access, but the work grows in step with the table: ten times the rows, ten
        times the pages.
      </p>
      <p>An index changes the shape of that curve. Drag the slider.</p>

      <ScanLab />

      <p>
        The sequential scan grows in a straight line. The index lookup barely moves: from a thousand rows to ten million,
        it goes from 3 page reads to 4. The reason is the shape of the tree.
      </p>

      <h2>A sorted tree that is wide, not deep</h2>
      <p>
        A <b>B-tree</b> index, the default kind in Postgres, keeps the indexed column’s values in sorted order, each one
        paired with the{' '}
        <Term def="The physical address of a row version: (page number, item number). For example (8412,3) is item 3 on page 8412 of the table.">
          ctid
        </Term>{' '}
        of its row. These entries live in 8 KB pages arranged as a tree:
      </p>
      <ul>
        <li>
          <b>Leaf pages</b> hold the entries themselves, in order: a key and the address of its row.
        </li>
        <li>
          <b>Inner pages</b> hold one entry per page below them: the first key that page covers, and a pointer to it.
        </li>
        <li>
          A single <b>root page</b> sits on top, where every search begins.
        </li>
      </ul>
      <p>
        One page holds a few hundred entries, so every level multiplies the reach by a few hundred. Two levels cover
        about a hundred thousand rows; three cover tens of millions. Follow one lookup down the tree.
      </p>

      <BTreeLookup />

      <Analogy title="A dictionary, not a novel">
        You never read a dictionary from page one. The guide words at the top of each page tell you to go forward or
        back, and a few jumps land you on the right page. A B-tree is a dictionary whose guide words are themselves
        organized as a smaller dictionary, a couple of levels deep.
      </Analogy>

      <h2>When an index can’t help</h2>
      <p>
        An index helps only when the query can use its <b>sorted order</b> to skip most of the table. Pick a query and
        see which plan Postgres chooses.
      </p>

      <IndexUseLab />

      <p>
        Two rules hide in those examples. First, an index is sorted by exactly what you indexed: wrap the column in a
        function, or start a pattern with <code>%</code>, and the order is useless. Second, even a usable index gets
        skipped when a query matches a large share of the rows. Past a few percent, reading the table in order is cheaper
        than jumping back and forth, and the planner knows it from its statistics.
      </p>

      <h2>Indexes aren’t free</h2>
      <p>
        Every index is a second copy of some of your data, and Postgres keeps it in sync on every write. Inserting a row
        into a table with five indexes means writing the row plus five index entries, all of them logged. Most updates
        add index entries too, because the new version of the row lives at a new address.
      </p>
      <p>
        So index what your queries actually filter, join or sort on, and drop the indexes nobody uses. Postgres counts
        every index scan:
      </p>
      <CodeBlock
        lang="sql"
        code={`SELECT indexrelname AS index, idx_scan, pg_size_pretty(pg_relation_size(indexrelid)) AS size
FROM pg_stat_user_indexes
WHERE relname = 'users'
ORDER BY idx_scan;

        index        | idx_scan |  size
---------------------+----------+---------
 users_signup_ip_idx |        0 | 2208 kB
 users_country_idx   |     1840 | 704 kB
 users_email_idx     |  9311402 | 3992 kB`}
        highlight={[8]}
      />
      <p>
        <code>users_signup_ip_idx</code> has never been used once, yet every insert pays to maintain it.
      </p>

      <Warning title="CREATE INDEX blocks writes">
        A plain <code>CREATE INDEX</code> blocks every <code>INSERT</code>, <code>UPDATE</code> and <code>DELETE</code> on
        the table until it finishes, which can take minutes on a big table. In production, use{' '}
        <code>CREATE INDEX CONCURRENTLY</code>: it takes longer but lets writes continue. It can’t run inside a
        transaction block, and if it fails it leaves an invalid index behind that you need to drop.
      </Warning>

      <Deeper title="Indexes on more than one column, and index-only scans">
        <p>
          An index on <code>(customer_id, created_at)</code> is sorted by customer first, then by date within each
          customer, like a phone book sorted by last name, then first name. It’s ideal for{' '}
          <code>WHERE customer_id = 42 AND created_at &gt; …</code> and for{' '}
          <code>WHERE customer_id = 42 ORDER BY created_at</code>. It is far less useful for <code>created_at</code> alone,
          because those dates are scattered across every customer. (PostgreSQL 18 can “skip scan” over the first column,
          but that only pays off when it has few distinct values.)
        </p>
        <p>
          If an index holds every column a query needs, Postgres can answer from the index alone, without visiting the
          table: an <b>index-only scan</b>. It works best on tables that VACUUM keeps up with, because Postgres must
          still check the table for pages it can’t prove are visible to everyone. <code>INCLUDE</code> lets you add extra
          columns to an index just for this.
        </p>
      </Deeper>

      <Quiz
        question="A table grows from 1 million rows to 100 million. Roughly how many more pages does a B-tree lookup of one row read?"
        options={['About 100 times more', 'About 10 times more', 'About one more page', 'Exactly the same number']}
        answer={2}
        explain="Each level of a B-tree multiplies its reach by a few hundred, so 100 times more rows adds at most one level: one more page per lookup. A sequential scan, by contrast, would read 100 times more pages."
      />

      <Takeaways
        items={[
          <>
            Without a usable index, a query reads <b>every page</b> of the table, and the cost grows with the table.
          </>,
          <>
            A <b>B-tree</b> keeps keys sorted in a wide, shallow tree: three or four page reads find a row among
            millions.
          </>,
          <>
            An index helps only when the query can use its <b>sorted order</b> and matches few rows, and every index adds
            work to <b>every write</b>.
          </>,
        ]}
      />
    </>
  );
}
