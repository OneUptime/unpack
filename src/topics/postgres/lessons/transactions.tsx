import React, { useState } from 'react';
import { ArrowLeftRight, Database, Hourglass, Lock, User } from 'lucide-react';
import {
  Chip,
  CodeBlock,
  Controls,
  Deeper,
  Figure,
  InProduction,
  Lead,
  Quiz,
  Segmented,
  Sequence,
  Table,
  Takeaways,
  Term,
  type SeqActor,
  type SeqMessage,
} from '../../../learn';

/* ------------------------------------------------------------------ */
/* Figure 1: the lost update, and three ways to prevent it             */
/* ------------------------------------------------------------------ */

type FixKey = 'naive' | 'atomic' | 'lock' | 'serial';

interface Beat {
  msgs: SeqMessage[];
  caption: React.ReactNode;
  /** Committed balance after this beat. */
  balance: number;
  lock?: 'A' | 'B';
  waiting?: 'A' | 'B';
}

const VARIANTS: Record<FixKey, Beat[]> = {
  naive: [
    {
      msgs: [{ from: 'a', to: 'db', label: 'read', sub: '→ 100' }],
      caption: (
        <>
          Client A reads the balance: <b>100</b>. It will add 10 in application code and write the result back.
        </>
      ),
      balance: 100,
    },
    {
      msgs: [{ from: 'b', to: 'db', label: 'read', sub: '→ 100' }],
      caption: (
        <>
          Before A writes, client B reads it too: also <b>100</b>. Both now hold the same number.
        </>
      ),
      balance: 100,
    },
    {
      msgs: [{ from: 'a', to: 'db', label: 'write 110', sub: 'then COMMIT' }],
      caption: (
        <>
          A writes 100 + 10 and commits. The balance is <b>110</b>.
        </>
      ),
      balance: 110,
    },
    {
      msgs: [{ from: 'b', to: 'db', label: 'write 110', sub: 'then COMMIT' }],
      caption: (
        <>
          B writes its own 100 + 10 and commits, overwriting A’s update with the same <b>110</b>. No error, no warning.
        </>
      ),
      balance: 110,
    },
    {
      msgs: [{ from: 'db', to: 'db', label: '110, not 120', tone: 'bad' }],
      caption: (
        <>
          Two deposits, yet the balance grew by only 10. That is a <b>lost update</b>, and the default isolation level
          allows it.
        </>
      ),
      balance: 110,
    },
  ],
  atomic: [
    {
      msgs: [{ from: 'a', to: 'db', label: 'balance + 10', sub: 'row locked' }],
      caption: (
        <>
          A sends the math to Postgres: <code>SET balance = balance + 10</code>. The row is updated and <b>locked</b>{' '}
          until A commits.
        </>
      ),
      balance: 100,
      lock: 'A',
    },
    {
      msgs: [{ from: 'b', to: 'db', label: 'balance + 10', sub: 'waits for A…' }],
      caption: (
        <>
          B sends the same statement. The row is locked, so B’s UPDATE <b>waits</b>.
        </>
      ),
      balance: 100,
      lock: 'A',
      waiting: 'B',
    },
    {
      msgs: [{ from: 'a', to: 'db', label: 'COMMIT', sub: 'balance 110' }],
      caption: (
        <>
          A commits: the balance is <b>110</b>, and the lock passes to B.
        </>
      ),
      balance: 110,
      lock: 'B',
    },
    {
      msgs: [{ from: 'db', to: 'b', label: 'UPDATE 1', sub: '110 → 120', reply: true }],
      caption: (
        <>
          B’s UPDATE wakes up, <b>re-reads the newest version</b> of the row (110) and adds 10. Then B commits.
        </>
      ),
      balance: 120,
    },
    {
      msgs: [{ from: 'db', to: 'db', label: '120 ✓', tone: 'ok' }],
      caption: (
        <>
          Both deposits count: <b>120</b>. Doing the arithmetic inside the UPDATE is the simplest fix.
        </>
      ),
      balance: 120,
    },
  ],
  lock: [
    {
      msgs: [{ from: 'a', to: 'db', label: 'FOR UPDATE', sub: '→ 100, locked' }],
      caption: (
        <>
          A reads with <code>SELECT … FOR UPDATE</code>. It gets 100, and the row stays <b>locked</b> until A’s
          transaction ends.
        </>
      ),
      balance: 100,
      lock: 'A',
    },
    {
      msgs: [{ from: 'b', to: 'db', label: 'FOR UPDATE', sub: 'waits for A…' }],
      caption: (
        <>
          B tries the same locking read. A holds the lock, so B <b>waits</b>.
        </>
      ),
      balance: 100,
      lock: 'A',
      waiting: 'B',
    },
    {
      msgs: [{ from: 'a', to: 'db', label: 'write 110', sub: 'then COMMIT' }],
      caption: (
        <>
          A writes 110 and commits, which releases the lock.
        </>
      ),
      balance: 110,
      lock: 'B',
    },
    {
      msgs: [
        { from: 'db', to: 'b', label: '→ 110', sub: 'lock granted', reply: true },
        { from: 'b', to: 'db', label: 'write 120', sub: 'then COMMIT' },
      ],
      caption: (
        <>
          B’s read finally returns, with the fresh value: <b>110</b>. B writes 120 and commits.
        </>
      ),
      balance: 120,
    },
    {
      msgs: [{ from: 'db', to: 'db', label: '120 ✓', tone: 'ok' }],
      caption: (
        <>
          Correct again. Use <code>FOR UPDATE</code> when the app must read, decide, then write, like checking a limit
          before withdrawing.
        </>
      ),
      balance: 120,
    },
  ],
  serial: [
    {
      msgs: [
        { from: 'a', to: 'db', label: 'read', sub: '→ 100' },
        { from: 'b', to: 'db', label: 'read', sub: '→ 100' },
      ],
      caption: (
        <>
          Both clients run <code>BEGIN ISOLATION LEVEL SERIALIZABLE</code>. Both read <b>100</b>.
        </>
      ),
      balance: 100,
    },
    {
      msgs: [{ from: 'a', to: 'db', label: 'write 110', sub: 'then COMMIT' }],
      caption: (
        <>
          A writes 110 and commits.
        </>
      ),
      balance: 110,
    },
    {
      msgs: [{ from: 'b', to: 'db', label: 'write 110', sub: 'ERROR 40001', tone: 'bad' }],
      caption: (
        <>
          B tries to update a row that changed after its snapshot. Postgres refuses:{' '}
          <code>could not serialize access due to concurrent update</code>.
        </>
      ),
      balance: 110,
    },
    {
      msgs: [{ from: 'b', to: 'db', label: 'retry', sub: '110 → 120' }],
      caption: (
        <>
          B rolls back and <b>retries</b> the whole transaction. This time it reads 110 and writes 120.
        </>
      ),
      balance: 120,
    },
    {
      msgs: [{ from: 'db', to: 'db', label: '120 ✓', tone: 'ok' }],
      caption: (
        <>
          Correct, at the price of an error your code must catch and retry. Stricter isolation turns silent bugs into
          loud ones.
        </>
      ),
      balance: 120,
    },
  ],
};

const FIX_OPTIONS: { value: FixKey; label: string }[] = [
  { value: 'naive', label: 'Read, then write' },
  { value: 'atomic', label: 'balance + 10' },
  { value: 'lock', label: 'FOR UPDATE' },
  { value: 'serial', label: 'SERIALIZABLE' },
];

function depositActors(balance: number, bad: boolean): SeqActor[] {
  return [
    { key: 'a', label: 'Client A', sub: 'deposit +10', icon: User },
    { key: 'db', label: 'Postgres', sub: `balance ${balance}`, icon: Database, tone: bad ? 'bad' : undefined },
    { key: 'b', label: 'Client B', sub: 'deposit +10', icon: User },
  ];
}

/** Index of the last message shown at each beat. */
function beatEnds(beats: { msgs: SeqMessage[] }[]) {
  const ends: number[] = [];
  let n = -1;
  for (const b of beats) {
    n += b.msgs.length;
    ends.push(n);
  }
  return ends;
}

function LostUpdate() {
  const [fix, setFix] = useState<FixKey>('naive');
  const beats = VARIANTS[fix];
  const messages = beats.flatMap((b) => b.msgs);
  const ends = beatEnds(beats);
  return (
    <Figure
      key={fix}
      title="Two deposits, one row"
      kind="compare"
      steps={beats.map((b) => b.caption)}
      controls={
        <Controls>
          <Segmented label="How the app adds 10" size="sm" value={fix} onChange={setFix} options={FIX_OPTIONS} />
        </Controls>
      }
    >
      {(step) => {
        const beat = beats[step];
        const last = step === beats.length - 1;
        return (
          <div className="mx-auto max-w-[620px]">
            <Sequence
              actors={depositActors(beat.balance, last && fix === 'naive')}
              messages={messages}
              step={ends[step]}
              rowHeight={58}
            />
            <div className="mt-4 flex min-h-[24px] flex-wrap items-center justify-center gap-2">
              {beat.lock && (
                <Chip tone="accent" icon={Lock}>
                  row locked by {beat.lock}
                </Chip>
              )}
              {beat.waiting && (
                <Chip tone="warn" icon={Hourglass}>
                  {beat.waiting} is waiting
                </Chip>
              )}
              {last && (
                <Chip tone={fix === 'naive' ? 'bad' : 'ok'} solid>
                  {fix === 'naive' ? 'one deposit lost' : 'both deposits kept'}
                </Chip>
              )}
            </div>
          </div>
        );
      }}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 2: a deadlock                                                */
/* ------------------------------------------------------------------ */

/** Full label from sm up, a short one on narrow phones (four actors share 360 px). */
function fit(full: string, brief: string) {
  return (
    <>
      <span className="sm:hidden">{brief}</span>
      <span className="hidden sm:inline">{full}</span>
    </>
  );
}

const DEADLOCK_ACTORS: SeqActor[] = [
  { key: 'a', label: fit('Transfer A', 'A'), sub: '1 → 2', icon: ArrowLeftRight },
  { key: 'r1', label: fit('Account 1', 'Acct 1'), sub: 'row' },
  { key: 'r2', label: fit('Account 2', 'Acct 2'), sub: 'row' },
  { key: 'b', label: fit('Transfer B', 'B'), sub: '2 → 1', icon: ArrowLeftRight },
];

const DEADLOCK_BEATS: { msgs: SeqMessage[]; caption: React.ReactNode }[] = [
  {
    msgs: [{ from: 'a', to: 'r1', label: 'UPDATE', sub: 'locked by A' }],
    caption: (
      <>
        Transfer A moves money from account 1 to account 2. Its first UPDATE <b>locks</b> account 1’s row until A ends.
      </>
    ),
  },
  {
    msgs: [{ from: 'b', to: 'r2', label: 'UPDATE', sub: 'locked by B' }],
    caption: (
      <>
        At the same moment, transfer B moves money the other way. Its first UPDATE locks <b>account 2</b>.
      </>
    ),
  },
  {
    msgs: [{ from: 'a', to: 'r2', label: 'UPDATE', sub: 'waits for B…', tone: 'warn' }],
    caption: (
      <>
        A moves on to account 2, but B holds that lock, so A <b>waits</b>.
      </>
    ),
  },
  {
    msgs: [{ from: 'b', to: 'r1', label: 'UPDATE', sub: 'waits for A…', tone: 'warn' }],
    caption: (
      <>
        B moves on to account 1, held by A, so B waits too. Each waits for the other, forever: a <b>deadlock</b>.
      </>
    ),
  },
  {
    msgs: [
      { from: 'a', to: 'a', label: 'deadlock error', tone: 'bad' },
      { from: 'r1', to: 'b', label: 'lock granted', reply: true, tone: 'ok' },
    ],
    caption: (
      <>
        After <code>deadlock_timeout</code> (1 s by default) Postgres finds the cycle and <b>cancels one transaction</b>{' '}
        with an error. The other gets its lock and finishes.
      </>
    ),
  },
];

function Deadlock() {
  const ends = beatEnds(DEADLOCK_BEATS);
  const messages = DEADLOCK_BEATS.flatMap((b) => b.msgs);
  return (
    <Figure title="A deadlock, step by step" steps={DEADLOCK_BEATS.map((b) => b.caption)}>
      {(step) => (
        <div className="mx-auto max-w-[680px]">
          <Sequence actors={DEADLOCK_ACTORS} messages={messages} step={ends[step]} rowHeight={56} />
        </div>
      )}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* The lesson                                                          */
/* ------------------------------------------------------------------ */

export default function Transactions() {
  return (
    <>
      <Lead>
        Moving 100 dollars between two accounts takes two UPDATEs. If the server dies between them, the money vanishes.
        If two people change the same balance at once, one change can silently disappear. Transactions exist to rule out
        the first problem, and isolation levels decide how much of the second you are protected from.
      </Lead>

      <h2>All or nothing</h2>
      <p>
        A <b>transaction</b> wraps several statements into one unit. Either all of them take effect, or none do:
      </p>
      <CodeBlock
        lang="sql"
        code={`BEGIN;
UPDATE accounts SET balance = balance - 100 WHERE id = 1;
UPDATE accounts SET balance = balance + 100 WHERE id = 2;
COMMIT;`}
      />
      <p>
        If anything fails before <code>COMMIT</code>, whether an error, a <code>ROLLBACK</code> or a crash, neither
        update ever becomes visible. Thanks to MVCC that is cheap: the new row versions are simply never marked as
        committed. And if you don’t write <code>BEGIN</code>, Postgres runs each statement as its own tiny transaction.
      </p>
      <p>
        Databases describe these guarantees with the letters <b>ACID</b>:
      </p>
      <Table
        head={['', 'The promise', 'How Postgres keeps it']}
        rows={[
          ['Atomic', 'All of a transaction’s changes happen, or none do.', 'Row versions of an unfinished transaction never count as committed.'],
          ['Consistent', 'Rules like UNIQUE, CHECK and foreign keys hold before and after.', 'Constraints are checked on every change, or at COMMIT if deferred.'],
          ['Isolated', 'Concurrent transactions don’t trip over each other.', 'Snapshots and row locks. How strictly depends on the isolation level.'],
          ['Durable', 'Once COMMIT returns, the change survives a crash.', 'The write-ahead log is flushed to disk before COMMIT returns.'],
        ]}
      />

      <h2>The lost update</h2>
      <p>
        Atomicity doesn’t protect you from the most common concurrency bug in web apps. Two requests deposit 10 into the
        same account at the same moment. Each reads the balance, adds 10 in application code, and writes the result back.
        Step through it, then pick a fix.
      </p>

      <LostUpdate />

      <p>Each fix works for a different reason:</p>
      <ul>
        <li>
          <b>Let the database do the math.</b> <code>SET balance = balance + 10</code> is evaluated against the newest
          committed row, after waiting for any lock. Best when the new value depends only on the old one.
        </li>
        <li>
          <b>Lock what you read.</b> <code>SELECT … FOR UPDATE</code> makes everyone else who wants that row wait until you
          finish. Best when the app must decide something between the read and the write.
        </li>
        <li>
          <b>Raise the isolation level.</b> Under <code>REPEATABLE READ</code> or <code>SERIALIZABLE</code>, Postgres
          detects the conflict and fails one transaction with SQLSTATE <code>40001</code>. Your code must retry it.
        </li>
      </ul>

      <h2>Isolation levels: how much can change under you?</h2>
      <p>
        While your transaction runs, others keep committing. The <b>isolation level</b> decides which of their changes
        you can notice. The SQL standard names four surprises:
      </p>
      <ul>
        <li>
          <b>Dirty read</b>: seeing another transaction’s changes before it commits.
        </li>
        <li>
          <b>Non-repeatable read</b>: reading the same row twice and getting different values.
        </li>
        <li>
          <b>Phantom read</b>: running the same query twice and getting extra rows that someone else inserted.
        </li>
        <li>
          <b>Serialization anomaly</b>: a result that couldn’t happen if the transactions had run one after another.
        </li>
      </ul>
      <Table
        head={['Level', 'Dirty read', 'Non-repeatable read', 'Phantom read', 'Serialization anomaly']}
        rows={[
          ['Read Committed (default)', 'never', 'possible', 'possible', 'possible'],
          ['Repeatable Read', 'never', 'never', 'never in Postgres', 'possible'],
          ['Serializable', 'never', 'never', 'never', 'never'],
        ]}
      />
      <p>
        <b>Read Committed</b>, the default, takes a fresh snapshot for every statement, so each statement sees everything
        committed before it began. Two identical SELECTs in one transaction can disagree. (Postgres accepts{' '}
        <code>READ UNCOMMITTED</code>, but treats it as Read Committed: dirty reads never happen.)
      </p>
      <p>
        <b>Repeatable Read</b> takes one snapshot at the first statement and uses it until the end: the world looks
        frozen. <b>Serializable</b> adds a watchful eye on top: it tracks what each transaction read, and aborts one
        whenever their combination might produce a result that no one-at-a-time order could. Both of the stricter levels can fail with{' '}
        <code>could not serialize access</code>, so use them only with retry logic.
      </p>

      <Deeper title="An anomaly that only Serializable catches">
        <p>
          A hospital needs at least one doctor on call. Alice and Bob are both on call and both feel ill. Each, in their
          own transaction, counts the doctors on call, sees 2, and takes themselves off. Under Repeatable Read, both
          commit: they changed different rows, so nothing conflicted. Now nobody is on call.
        </p>
        <p>
          This is <b>write skew</b>: each transaction made a decision based on data the other one changed. Under
          Serializable, Postgres notices the dependency cycle and aborts one of them with a serialization error. On
          retry, that doctor sees only one colleague on call and stays.
        </p>
      </Deeper>

      <h2>Deadlocks</h2>
      <p>
        Row locks are held until the transaction ends. So two transactions that lock the same rows in opposite orders
        can end up waiting for each other, with no way out.
      </p>

      <Deadlock />

      <p>The transaction that loses gets an error like this, and its work is rolled back:</p>
      <CodeBlock
        lang="text"
        code={`ERROR:  deadlock detected
DETAIL:  Process 48213 waits for ShareLock on transaction 9203; blocked by process 48240.
Process 48240 waits for ShareLock on transaction 9202; blocked by process 48213.
HINT:  See server log for query details.`}
      />
      <p>
        The cure is to always lock rows in the same order, for example lowest id first:{' '}
        <code>SELECT … WHERE id IN (1, 2) ORDER BY id FOR UPDATE</code> before updating. Then the second transfer simply
        waits its turn. Deadlocks (SQLSTATE <code>40P01</code>) are also safe to retry.
      </p>

      <InProduction title="Keep transactions short">
        Every lock a transaction takes is held until it ends, and an open transaction also stops VACUUM from cleaning up.
        Do slow work, like calling another service or waiting for a user, <i>outside</i> the transaction, then open one
        just for the writes. A{' '}
        <Term def="A Postgres setting that cancels any statement waiting longer than this for a lock, e.g. SET lock_timeout = '2s'.">
          lock_timeout
        </Term>{' '}
        keeps one stuck transaction from freezing every request behind it.
      </InProduction>

      <Quiz
        question="Two sessions run UPDATE accounts SET balance = balance + 10 WHERE id = 1 at the same moment, under the default Read Committed level. The balance was 100. What is it after both commit?"
        options={[
          '110: one of the updates is lost',
          '120: the second waits for the first, then adds 10 to the new value',
          'An error for the second session',
          '100: both roll back',
        ]}
        answer={1}
        explain="The second UPDATE waits for the first one’s row lock. When the first commits, the second re-reads the newest version of the row (110) and adds 10. Updates are only lost when the app reads the value and writes back a number it computed itself."
      />

      <Takeaways
        items={[
          <>
            A <b>transaction</b> makes a group of changes all-or-nothing, and nobody else sees them until COMMIT.
          </>,
          <>
            Reading a value and writing back a computed one can <b>lose updates</b>. Do the math in SQL, lock with{' '}
            <code>FOR UPDATE</code>, or use a stricter level and retry.
          </>,
          <>
            <b>Read Committed</b> is the default: every statement sees fresh data. Repeatable Read and Serializable give
            stronger guarantees but can fail with errors you must retry.
          </>,
        ]}
      />
    </>
  );
}
