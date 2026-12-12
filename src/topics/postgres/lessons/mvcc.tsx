import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { FileBarChart, Search } from 'lucide-react';
import {
  Chip,
  CodeBlock,
  CodeCard,
  Controls,
  Deeper,
  Figure,
  InProduction,
  Lead,
  LineChart,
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
/* Figure 1: what an UPDATE really does                                */
/* ------------------------------------------------------------------ */

const versionSteps = [
  <>
    Transaction <b>740</b> inserts Ada’s account with a balance of 100. The new tuple records <b>xmin = 740</b>; an{' '}
    <b>xmax</b> of 0 means nobody has replaced it.
  </>,
  <>
    Transaction <b>741</b> sets the balance to 50. Nothing is overwritten: it writes a <b>new version</b> with xmin = 741
    and stamps the old one with <b>xmax = 741</b>.
  </>,
  <>
    Meanwhile a <b>report</b> starts. In its <b>snapshot</b>, 741 hasn’t committed, so it reads the old version, 100,
    without waiting for anyone.
  </>,
  <>
    741 <b>commits</b>. Queries that start now see 50. The report, still running on its old snapshot, keeps seeing 100.
  </>,
  <>
    The report finishes. No snapshot can see the old version anymore: it is a <b>dead tuple</b>, still taking up space.
  </>,
  <>
    <b>VACUUM</b> finds dead tuples that no one can see and marks their space as free, ready for the next insert or
    update.
  </>,
];

const STATEMENTS: { who: string; sql: string }[] = [
  { who: 'transaction 740', sql: "INSERT INTO accounts VALUES (1, 'ada', 100);" },
  { who: 'transaction 741', sql: 'UPDATE accounts SET balance = 50 WHERE id = 1;' },
  { who: 'a report, meanwhile', sql: 'SELECT sum(balance) FROM accounts;' },
  { who: 'transaction 741', sql: 'COMMIT;' },
  { who: 'the report', sql: '-- finishes; its snapshot is released' },
  { who: 'autovacuum', sql: 'VACUUM accounts;' },
];

interface TupleRow {
  key: string;
  ctid: string;
  xmin?: string;
  xmax?: string;
  balance?: string;
  status?: { label: string; tone: Tone };
  focus?: boolean;
  dead?: boolean;
  free?: boolean;
  hl?: 'xmin' | 'xmax';
}

function tupleRows(step: number): TupleRow[] {
  const v1: TupleRow =
    step >= 5
      ? { key: 'v1-free', ctid: '(0,1)', free: true, focus: true }
      : {
          key: 'v1',
          ctid: '(0,1)',
          xmin: '740',
          xmax: step >= 1 ? '741' : '0',
          balance: '100',
          hl: step === 1 ? 'xmax' : undefined,
          dead: step === 4,
          focus: step === 0 || step === 2 || step === 4,
          status:
            step === 0
              ? { label: 'live', tone: 'ok' }
              : step === 4
                ? { label: 'dead', tone: 'bad' }
                : { label: 'old version', tone: 'neutral' },
        };
  const v2: TupleRow =
    step === 0
      ? { key: 'v2-free', ctid: '(0,2)', free: true }
      : {
          key: 'v2',
          ctid: '(0,2)',
          xmin: '741',
          xmax: '0',
          balance: '50',
          hl: step === 1 ? 'xmin' : undefined,
          focus: step === 1 || step === 3,
          status: step <= 2 ? { label: 'not committed', tone: 'warn' } : { label: 'live', tone: 'ok' },
        };
  return [v1, v2];
}

const COLS = 'grid grid-cols-[46px_38px_38px_minmax(0,1fr)_auto] items-center gap-x-2 px-3';

function Cell({ value, hl }: { value?: string; hl?: boolean }) {
  return (
    <span
      className={[
        'tabular w-fit rounded-md px-1 transition-colors duration-300',
        hl ? 'bg-accent font-semibold text-on-accent' : '',
      ].join(' ')}
    >
      {value}
    </span>
  );
}

function TupleTable({ step }: { step: number }) {
  const rows = tupleRows(step);
  return (
    <div className="overflow-hidden rounded-2xl border border-line-2 bg-surface font-mono text-[12px] shadow-sm">
      <div className="border-b border-line bg-surface-2/60 px-3 py-2 text-[11px] text-ink-3">accounts · page 0</div>
      <div className={`${COLS} border-b border-line py-1.5 text-[10px] uppercase tracking-[0.06em] text-ink-3`}>
        <span>ctid</span>
        <span>xmin</span>
        <span>xmax</span>
        <span>balance</span>
        <span className="text-right">status</span>
      </div>
      {rows.map((r) =>
        r.free ? (
          <div
            key={r.key}
            className={`${COLS} py-2.5 transition-colors duration-300 ${r.focus ? 'bg-accent-soft' : ''}`}
          >
            <span className="text-ink-3">{r.ctid}</span>
            <span className="col-span-3 text-ink-4">free space</span>
            <span className="text-right">{r.focus ? <Chip tone="accent">reusable</Chip> : null}</span>
          </div>
        ) : (
          <motion.div
            key={r.key}
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: r.dead ? 0.75 : 1, y: 0 }}
            className={`${COLS} border-t border-line py-2.5 transition-colors duration-300 first:border-t-0 ${
              r.focus ? 'bg-accent-soft' : ''
            }`}
          >
            <span className="text-ink-3">{r.ctid}</span>
            <Cell value={r.xmin} hl={r.hl === 'xmin'} />
            <Cell value={r.xmax} hl={r.hl === 'xmax'} />
            <span className={`font-semibold ${r.dead ? 'text-ink-4 line-through' : 'text-ink'}`}>{r.balance}</span>
            <span className="text-right">{r.status && <Chip tone={r.status.tone}>{r.status.label}</Chip>}</span>
          </motion.div>
        ),
      )}
    </div>
  );
}

function Viewers({ step }: { step: number }) {
  const reportOn = step >= 2 && step <= 3;
  const newOn = step >= 3;
  return (
    <div className="grid gap-4">
      <Node
        icon={FileBarChart}
        label="Report"
        sub={step < 2 ? 'not started' : reportOn ? 'snapshot: 741 not committed' : 'finished'}
        size="sm"
        ghost={!reportOn}
        active={step === 2}
      >
        {reportOn ? <Chip tone="neutral">sees (0,1) · 100</Chip> : null}
      </Node>
      <Node
        icon={Search}
        label="New query"
        sub={newOn ? 'snapshot: 741 committed' : 'not started'}
        size="sm"
        ghost={!newOn}
        active={step === 3}
      >
        {newOn ? <Chip tone="neutral">sees (0,2) · 50</Chip> : null}
      </Node>
    </div>
  );
}

function UpdateVersions() {
  return (
    <Figure title="What an UPDATE really does" steps={versionSteps}>
      {(step) => (
        <div className="mx-auto grid max-w-[820px] items-start gap-6 md:grid-cols-[minmax(0,1.35fr)_minmax(0,0.65fr)]">
          <div className="grid min-w-0 gap-3">
            <CodeCard title={STATEMENTS[step].who} lang="sql" code={STATEMENTS[step].sql} highlight={[1]} />
            <TupleTable step={step} />
          </div>
          <div className="md:pt-[52px]">
            <Viewers step={step} />
          </div>
        </div>
      )}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 2: dead rows, autovacuum and bloat                           */
/* ------------------------------------------------------------------ */

const LIVE_ROWS = 10_000_000;
const MINUTES = 6 * 60;
const TRIGGER = 50 + 0.2 * LIVE_ROWS; // autovacuum_vacuum_threshold + scale_factor × rows
const OPENED_AT = 60; // minute the forgotten transaction starts

function simulate(perSecond: number, autovacuum: boolean, openTx: boolean) {
  const perMinute = perSecond * 60;
  let removable = 0; // dead versions nobody can see
  let pinned = 0; // dead versions the open transaction might still need
  let peak = LIVE_ROWS;
  let runs = 0;
  const points: number[] = [];
  for (let m = 0; m <= MINUTES; m++) {
    if (m > 0) {
      if (openTx && m > OPENED_AT) pinned += perMinute;
      else removable += perMinute;
    }
    peak = Math.max(peak, LIVE_ROWS + removable + pinned);
    if (autovacuum && removable + pinned > TRIGGER && removable > 0) {
      removable = 0;
      runs += 1;
    }
    if (m % 5 === 0) points.push((removable + pinned) / 1e6);
  }
  return { points, peak, deadNow: removable + pinned, runs };
}

const gb = (rows: number) => (rows / 100) * 8 / 1024 / 1024; // ~100 rows per 8 KB page

function BloatLab() {
  const [rate, setRate] = useState(500);
  const [autovacuum, setAutovacuum] = useState(true);
  const [openTx, setOpenTx] = useState(false);
  const sim = useMemo(() => simulate(rate, autovacuum, openTx), [rate, autovacuum, openTx]);
  const maxDead = Math.max(...sim.points);
  const yMax = Math.max(2.6, maxDead * 1.15);
  const growth = Math.round(((sim.peak - LIVE_ROWS) / LIVE_ROWS) * 100);
  const pinnedNow = openTx && autovacuum;

  return (
    <Figure
      title="Dead rows over six hours"
      kind="sim"
      onReset={() => {
        setRate(500);
        setAutovacuum(true);
        setOpenTx(false);
      }}
      controls={
        <Controls>
          <Slider
            label="Updates per second"
            value={rate}
            min={100}
            max={1000}
            step={100}
            onChange={setRate}
            format={(v) => v.toLocaleString('en-US')}
          />
          <div className="flex flex-col gap-3">
            <Toggle label="Autovacuum on" checked={autovacuum} onChange={setAutovacuum} />
            <Toggle label="A session runs BEGIN at 1h and never commits" checked={openTx} onChange={setOpenTx} />
          </div>
        </Controls>
      }
    >
      <div className="mx-auto grid max-w-[800px] gap-6">
        <div className="grid grid-cols-3 gap-4">
          <Stat
            size="sm"
            value={`${(sim.deadNow / 1e6).toFixed(1)}M`}
            label="dead rows after 6 hours"
            tone={sim.deadNow > TRIGGER ? 'bad' : 'neutral'}
          />
          <Stat
            size="sm"
            value={`${gb(sim.peak).toFixed(1)} GB`}
            label={`table size (+${growth}% over its 0.8 GB of live rows)`}
            tone={growth > 40 ? 'bad' : growth > 25 ? 'warn' : 'neutral'}
          />
          <Stat size="sm" value={autovacuum ? sim.runs : '—'} label="autovacuum runs that freed space" />
        </div>
        <LineChart
          height={210}
          yMax={yMax}
          yFormat={(v) => `${v.toFixed(1)}M`}
          xLabels={['0h', '1h', '2h', '3h', '4h', '5h', '6h']}
          series={[{ key: 'dead', points: sim.points, tone: 'bad', area: true, label: 'dead row versions' }]}
          threshold={autovacuum ? { value: TRIGGER / 1e6, label: 'autovacuum trigger: 20% of rows', tone: 'warn' } : undefined}
          markers={openTx ? [{ at: OPENED_AT / MINUTES, label: 'BEGIN', tone: 'bad' }] : []}
        />
        <SceneLabel className="!mt-0 !text-[14px]">
          {!autovacuum ? (
            <>Nothing removes dead rows, so the table keeps growing for as long as updates continue.</>
          ) : pinnedNow ? (
            <>
              Autovacuum still runs, but it can’t remove versions the open transaction might need. Everything updated
              since <b>1h</b> piles up until that session ends.
            </>
          ) : (
            <>
              Each time dead rows reach 20% of the table, autovacuum clears them and their space is reused. The table
              stays close to its live size.
            </>
          )}
        </SceneLabel>
        <div className="text-center font-mono text-[10.5px] text-ink-4">
          10 million live rows · every update leaves one dead version · default autovacuum settings
        </div>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* The lesson                                                          */
/* ------------------------------------------------------------------ */

export default function Mvcc() {
  return (
    <>
      <Lead>
        A long report reads a table while hundreds of users update it, and neither side waits for the other. Postgres
        pulls that off with one rule: it never changes a row in place. Every update writes a new version of the row, and
        every query sees only the versions that fit its own moment in time.
      </Lead>

      <h2>Every row version has a birth and a death</h2>
      <p>
        Each version of a row, called a <b>tuple</b>, carries two hidden fields next to your columns:
      </p>
      <ul>
        <li>
          <b>xmin</b>: the ID of the transaction that created this version.
        </li>
        <li>
          <b>xmax</b>: the ID of the transaction that deleted or replaced it, or 0 if nobody has.
        </li>
      </ul>
      <p>
        Every transaction that changes data gets the next number from a counter, its{' '}
        <Term def="A 32-bit number Postgres assigns to each transaction that writes. Later transactions get higher numbers.">
          transaction ID
        </Term>{' '}
        (XID). An UPDATE never edits a tuple. It stamps the current version’s xmax with its own XID, then writes a
        complete new version whose xmin is that same XID.
      </p>

      <UpdateVersions />

      <p>
        This is <b>multiversion concurrency control</b>, MVCC for short: several versions of the same row coexist, and
        each reader picks the one that matches its snapshot. A DELETE works the same way: it only sets xmax.
      </p>

      <h2>Snapshots: a consistent moment for everyone</h2>
      <p>
        A <b>snapshot</b> is a record of which transactions had committed at one instant. To decide whether a tuple is
        visible, Postgres asks two questions: had its xmin committed in my snapshot, and had its xmax? A version is
        visible when its creator had committed and its deleter, if any, had not.
      </p>
      <p>
        Every tuple is checked against the same snapshot, so the result is consistent. A report summing a million
        balances never mixes values from before and after a transfer. Two practical consequences follow:
      </p>
      <ul>
        <li>
          <b>Readers never wait for writers</b>, and writers never wait for readers.
        </li>
        <li>
          <b>Nobody sees half-finished work.</b> Uncommitted versions are invisible to every other transaction.
        </li>
      </ul>
      <p>
        Writers do wait for each other when they change the <i>same</i> row; that is the next lesson. You can see the
        hidden fields on any table:
      </p>
      <CodeBlock
        lang="sql"
        code={`SELECT ctid, xmin, xmax, * FROM accounts;

 ctid  | xmin | xmax | id | owner | balance
-------+------+------+----+-------+---------
 (0,2) |  741 |    0 |  1 | ada   |      50`}
        highlight={[5]}
      />
      <p>
        Only the version visible to your snapshot comes back: the old one at <code>(0,1)</code> is still on the page, but
        your query skips it.
      </p>

      <h2>Dead rows and VACUUM</h2>
      <p>
        Once no snapshot can see an old version, it is <b>dead</b>: invisible to everyone, yet still taking space in its
        page and in every index that points to it. A busy table produces millions of them. <b>VACUUM</b> walks the table,
        removes the index entries that point to dead tuples and marks their space as free, so new versions can reuse it.
      </p>
      <p>
        You rarely run it by hand. <b>Autovacuum</b> starts a worker on a table once about 20% of its rows are dead.
        Plain VACUUM usually doesn’t shrink the file, though: it makes the space reusable inside the table. Watch what
        happens when dead rows arrive faster than they are cleaned.
      </p>

      <BloatLab />

      <p>
        When dead rows outrun cleanup, the table and its indexes grow far beyond their live data. That is <b>bloat</b>:
        every sequential scan reads more pages, and the cache holds fewer live rows.
      </p>

      <Warning title="One forgotten transaction can bloat the whole database">
        <p>
          VACUUM can’t remove a version that any open transaction might still see. A single session sitting{' '}
          <code>idle in transaction</code>, such as a script that ran <code>BEGIN</code> and hung, or a psql window left
          open, pins every dead row created since it started, in every table.
        </p>
        <p>
          Setting <code>idle_in_transaction_session_timeout</code> (for example to <code>'10min'</code>) makes Postgres
          end such sessions for you.
        </p>
      </Warning>

      <p>To find the oldest open transactions, ask <code>pg_stat_activity</code>:</p>
      <CodeBlock
        lang="sql"
        code={`SELECT pid, now() - xact_start AS open_for, state
FROM pg_stat_activity
WHERE xact_start IS NOT NULL
ORDER BY xact_start
LIMIT 3;

  pid  |    open_for     |        state
-------+-----------------+---------------------
 51022 | 05:12:44.302195 | idle in transaction
 48240 | 00:00:00.004113 | active`}
        highlight={[9]}
      />

      <InProduction title="Tune autovacuum per table">
        On a table with 500 million rows, “20% dead” means 100 million dead rows before cleanup starts. Big, busy tables
        usually get a smaller trigger, so autovacuum runs earlier and more often:{' '}
        <code>ALTER TABLE orders SET (autovacuum_vacuum_scale_factor = 0.02);</code> Check how each table is doing in{' '}
        <code>pg_stat_user_tables</code>, which shows <code>n_dead_tup</code> and <code>last_autovacuum</code>.
      </InProduction>

      <Deeper title="HOT updates, and why transaction IDs must be frozen">
        <p>
          If an update changes no indexed column and the new version fits on the same page, Postgres makes it a{' '}
          <b>heap-only tuple</b> (HOT) update: the indexes keep pointing at the old version, which links to the new one,
          so no index entries are written at all. Old versions in such chains can be pruned page by page during normal
          reads, without waiting for VACUUM. Leaving some free space in each page, with a <code>fillfactor</code> below
          100, makes HOT updates more likely.
        </p>
        <p>
          Transaction IDs are 32-bit, so the counter wraps around after about 4 billion transactions. To keep very old
          rows from suddenly looking like they come from the future, VACUUM <b>freezes</b> them: it marks them as visible
          to everyone, forever. If freezing falls too far behind, Postgres eventually refuses to start new transactions
          to protect your data. Autovacuum handles freezing on its own, which is one more reason never to turn it off.
        </p>
      </Deeper>

      <Quiz
        question="A single long SELECT starts at 10:00. At 10:01 another transaction updates a row the SELECT hasn’t reached yet, and commits. What does the SELECT see when it gets to that row?"
        options={[
          'The new value: it was committed before the SELECT got there',
          'The old value: its snapshot was taken at 10:00',
          'It waits until the update finishes, then reads the new value',
          'An error: the row changed while it was being read',
        ]}
        answer={1}
        explain="The SELECT’s snapshot dates from 10:00, when the updating transaction hadn’t committed, so the new version is invisible to it. The old version is still on the page, so the SELECT reads it without waiting."
      />

      <Takeaways
        items={[
          <>
            An UPDATE writes a <b>new row version</b> and stamps the old one with its transaction ID (xmax). Nothing is
            overwritten in place.
          </>,
          <>
            Every query reads from a <b>snapshot</b>, so readers never wait for writers and never see half-finished
            work.
          </>,
          <>
            Old versions become <b>dead tuples</b>. Autovacuum reclaims their space, and a transaction left open stops
            it, causing <b>bloat</b>.
          </>,
        ]}
      />
    </>
  );
}
