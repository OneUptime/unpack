import React, { useState } from 'react';
import { HardDrive, Laptop, MemoryStick } from 'lucide-react';
import {
  Arrow,
  Brick,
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
  Segmented,
  Slider,
  Stat,
  Table,
  Takeaways,
  Term,
  Token,
  Warning,
  type BrickState,
  type Tone,
} from '../../../learn';

/* ------------------------------------------------------------------ */
/* Figure 1: from UPDATE to crash and back                             */
/* ------------------------------------------------------------------ */

const journeySteps = [
  <>
    T1 runs <code>UPDATE … SET balance = 50</code>. Postgres changes the page in <b>shared buffers</b> only. The page is
    now <b>dirty</b>: newer than its copy on disk.
  </>,
  <>
    It also writes a <b>WAL record</b> into the WAL buffer: a few bytes that say “on this page, Ada’s balance becomes
    50”.
  </>,
  <>
    On <code>COMMIT</code>, Postgres <b>flushes</b> the WAL to disk and waits for the disk to confirm. Only then does
    your app hear “COMMIT”.
  </>,
  <>
    Later, a <b>checkpoint</b> writes every dirty page to the data files. WAL older than the checkpoint is no longer
    needed for recovery.
  </>,
  <>
    Work goes on. T2 changes Bob and commits; T3 changes Cy but hasn’t committed. Their WAL is on disk, their pages
    only in memory.
  </>,
  <>
    <b>Power cut.</b> Memory is wiped. The data files are stale: they miss T2’s change. But the WAL on disk has every
    change T2 made.
  </>,
  <>
    On restart, Postgres <b>replays</b> the WAL from the last checkpoint. T2’s change is back. T3 never committed, so
    its change stays invisible.
  </>,
];

interface Item {
  key: string;
  label: string;
  meta?: React.ReactNode;
  tone?: Tone;
  state?: BrickState;
}

function bufferPages(step: number): Item[] {
  if (step >= 5) {
    const label = step === 5 ? 'gone' : 'empty';
    return ['m3', 'm7', 'm9'].map((key) => ({ key: `${key}-x`, label, state: 'ghost' }));
  }
  return [
    step <= 2
      ? { key: 'm3', label: 'Ada 50', meta: 'dirty', tone: 'warn', state: step === 0 ? 'active' : 'normal' }
      : { key: 'm3', label: 'Ada 50', meta: 'clean' },
    step === 4 ? { key: 'm7', label: 'Bob 80', meta: 'dirty', tone: 'warn' } : { key: 'm7', label: 'Bob 20' },
    step === 4 ? { key: 'm9', label: 'Cy 0', meta: 'dirty', tone: 'warn' } : { key: 'm9', label: 'Cy 70' },
  ];
}

function walBuffer(step: number): Item[] {
  if (step === 1) {
    return [
      { key: 'b1', label: 'T1 Ada=50', state: 'active' },
      { key: 'b2', label: '·', state: 'ghost' },
    ];
  }
  const label = step === 5 ? 'gone' : '·';
  return [
    { key: 'b1-x', label, state: 'ghost' },
    { key: 'b2-x', label, state: 'ghost' },
  ];
}

function dataFiles(step: number): Item[] {
  const ada: Item =
    step <= 2 ? { key: 'd3', label: 'Ada 100', meta: 'old' } : { key: 'd3', label: 'Ada 50', state: step === 3 ? 'active' : 'normal' };
  const bob: Item =
    step === 6
      ? { key: 'd7', label: 'Bob 80', meta: 'redo ✓', tone: 'ok', state: 'active' }
      : { key: 'd7', label: 'Bob 20', meta: step >= 4 ? 'old' : undefined, tone: step === 5 ? 'warn' : undefined };
  const cy: Item = { key: 'd9', label: 'Cy 70' };
  return [ada, bob, cy];
}

// T3's record lands before T2's COMMIT, so T2's flush carries it to disk too:
// the log is one stream, shared by every transaction.
const WAL_RECORDS = [
  { key: 'r1', label: 'T1 Ada=50', at: 2, txn: 'T1' },
  { key: 'r2', label: 'T1 COMMIT', at: 2, txn: 'T1' },
  { key: 'r3', label: 'CHECKPOINT', at: 3, txn: '' },
  { key: 'r4', label: 'T2 Bob=80', at: 4, txn: 'T2' },
  { key: 'r5', label: 'T3 Cy=0', at: 4, txn: 'T3' },
  { key: 'r6', label: 'T2 COMMIT', at: 4, txn: 'T2' },
];

function walOnDisk(step: number): Item[] {
  return WAL_RECORDS.map((r) => {
    if (step < r.at) return { key: `${r.key}-x`, label: '·', state: 'ghost' };
    if (step === 6) {
      // Replay: everything after the checkpoint. T3 has no COMMIT record.
      if (r.txn === 'T2') return { key: r.key, label: r.label, state: 'active' };
      if (r.txn === 'T3')
        return {
          key: r.key,
          label: r.label,
          // A narrow column on a phone: the mark alone, the words from sm up.
          meta: (
            <>
              <span className="sm:hidden">✗</span>
              <span className="max-sm:hidden">no commit</span>
            </>
          ),
          state: 'dim',
        };
      return { key: r.key, label: r.label };
    }
    return { key: r.key, label: r.label, state: step === r.at ? 'active' : 'normal' };
  });
}

function Panel({ title, items, active = false }: { title: string; items: Item[]; active?: boolean }) {
  return (
    <div
      className={[
        'min-w-0 rounded-2xl border p-2 transition-colors duration-300',
        active ? 'border-accent-line bg-accent-soft' : 'border-line-2 bg-surface/70',
      ].join(' ')}
    >
      <div className="mb-1.5 truncate px-0.5 font-mono text-[10.5px] text-ink-3">{title}</div>
      <div className="grid gap-1">
        {items.map((it) => (
          <Brick key={it.key} label={it.label} meta={it.meta} tone={it.tone} state={it.state} size="sm" className="!py-1" />
        ))}
      </div>
    </div>
  );
}

const STEP_NOTE: Record<number, { tone: Tone; text: string }> = {
  2: { tone: 'ok', text: 'WAL flushed: T1 is durable' },
  3: { tone: 'accent', text: 'data files caught up to the checkpoint' },
  5: { tone: 'warn', text: 'data files are missing T2’s change' },
  6: { tone: 'ok', text: 'redo from CHECKPOINT: T2 restored' },
};

function appToken(step: number): React.ReactNode {
  if (step === 0) return <Token>UPDATE</Token>;
  if (step === 2 || step === 4) return <Token tone="ok">COMMIT ✓</Token>;
  if (step === 5) return <Token tone="bad">connection lost</Token>;
  return undefined;
}

function WalJourney() {
  return (
    <Figure title="Write-ahead, crash, replay" steps={journeySteps}>
      {(step) => {
        const crashed = step === 5;
        const note = STEP_NOTE[step];
        return (
          <div className="mx-auto flex max-w-[620px] flex-col">
            <div className="flex flex-col items-center">
              <Node icon={Laptop} label="Your app" size="sm" active={step === 0 || step === 2} slot={appToken(step)} />
              <Arrow dir="down" length={26} flow={step === 0} active={step === 0} />
            </div>

            <Group
              label={crashed ? 'memory · wiped' : 'memory'}
              icon={MemoryStick}
              tone={crashed ? 'bad' : 'neutral'}
              dashed={false}
              active={crashed}
            >
              <div className="grid grid-cols-2 gap-2 sm:gap-4">
                <Panel title="shared buffers" items={bufferPages(step)} active={step === 0} />
                <Panel title="WAL buffer" items={walBuffer(step)} active={step === 1} />
              </div>
            </Group>

            <div className="grid grid-cols-2 gap-2 sm:gap-4">
              <div className="flex justify-center">
                <Arrow dir="down" length={40} label="checkpoint" flow={step === 3} active={step === 3} />
              </div>
              <div className="flex justify-center">
                <Arrow
                  dir="down"
                  length={40}
                  label={
                    <>
                      <span className="sm:hidden">flush</span>
                      <span className="hidden sm:inline">flush at COMMIT</span>
                    </>
                  }
                  flow={step === 2 || step === 4}
                  active={step === 2 || step === 4}
                />
              </div>
            </div>

            <Group label="disk" icon={HardDrive} dashed={false}>
              <div className="grid grid-cols-2 gap-2 sm:gap-4">
                <Panel title="data files" items={dataFiles(step)} active={step === 3 || step === 6} />
                <Panel title="pg_wal" items={walOnDisk(step)} active={step === 2 || step === 5} />
              </div>
            </Group>

            <div className="mt-4 flex h-6 justify-center">{note && <Chip tone={note.tone}>{note.text}</Chip>}</div>
          </div>
        );
      }}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 2: pull the plug                                             */
/* ------------------------------------------------------------------ */

const COMMITS = [60, 170, 290, 410, 520, 640, 760, 880].map((t, i) => ({ id: `T${i + 1}`, t }));
const FLUSHES = [200, 400, 600, 800, 1000]; // the WAL writer wakes about every 200 ms

type Fate = 'saved' | 'lost' | 'never';

function fateOf(t: number, crash: number, sync: boolean): Fate {
  if (t > crash) return 'never';
  if (sync) return 'saved';
  return FLUSHES.some((f) => f >= t && f <= crash) ? 'saved' : 'lost';
}

const FATE_TONE: Record<Fate, Tone> = { saved: 'ok', lost: 'bad', never: 'muted' };

function CrashLab() {
  const [mode, setMode] = useState<'on' | 'off'>('on');
  const [crash, setCrash] = useState(700);
  const sync = mode === 'on';
  const fates = COMMITS.map((c) => fateOf(c.t, crash, sync));
  const acked = fates.filter((f) => f !== 'never').length;
  const saved = fates.filter((f) => f === 'saved').length;
  const lost = fates.filter((f) => f === 'lost').length;

  return (
    <Figure
      title="Pull the plug: which commits survive?"
      kind="sim"
      onReset={() => {
        setMode('on');
        setCrash(700);
      }}
      controls={
        <Controls>
          <Segmented
            label="synchronous_commit"
            value={mode}
            onChange={setMode}
            options={[
              { value: 'on', label: 'on (default)' },
              { value: 'off', label: 'off' },
            ]}
          />
          <Slider
            label="Power cut at"
            value={crash}
            min={0}
            max={1000}
            step={10}
            onChange={setCrash}
            format={(v) => `${v} ms`}
          />
        </Controls>
      }
    >
      <div className="mx-auto grid max-w-[760px] gap-6">
        <div className="relative mx-3 h-28">
          <div className="absolute inset-x-0 top-[58%] h-px bg-line-3" />
          {!sync &&
            FLUSHES.map((f) => (
              <div key={f} className="absolute top-[36%] h-[44%] w-px bg-ok" style={{ left: `${f / 10}%` }}>
                <span className="absolute left-1/2 top-full mt-1 -translate-x-1/2 font-mono text-[10px] text-ok">flush</span>
              </div>
            ))}
          {COMMITS.map((c, i) => (
            <div
              key={c.id}
              className="absolute top-[58%] -translate-x-1/2 -translate-y-1/2"
              style={{ left: `${c.t / 10}%` }}
            >
              <Token tone={FATE_TONE[fates[i]]}>{c.id}</Token>
            </div>
          ))}
          <div className="absolute inset-y-0 w-[2px] -translate-x-1/2 bg-bad" style={{ left: `${crash / 10}%` }}>
            <span
              className={[
                'absolute top-0 -translate-y-1/2',
                crash < 100 ? 'left-0' : crash > 900 ? 'right-0' : 'left-1/2 -translate-x-1/2',
              ].join(' ')}
            >
              <Chip tone="bad" solid>
                power cut
              </Chip>
            </span>
          </div>
        </div>
        <div className="mx-3 -mt-3 flex justify-between font-mono text-[10px] text-ink-4">
          <span>0 ms</span>
          <span>500 ms</span>
          <span>1 s</span>
        </div>

        <div className="grid grid-cols-3 gap-4">
          <Stat size="sm" value={acked} label="told “COMMIT” before the power cut" />
          <Stat size="sm" value={saved} label="still there after recovery" tone="ok" />
          <Stat size="sm" value={lost} label="lost, though the app was told they committed" tone={lost > 0 ? 'bad' : 'neutral'} />
        </div>

        <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[12.5px] text-ink-3">
          <span className="inline-flex items-center gap-1.5">
            <span className="size-3 rounded-full bg-ok" /> survives
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-3 rounded-full bg-bad" /> lost
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-3 rounded-full bg-surface-3" /> hadn’t committed yet
          </span>
          {!sync && (
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-px bg-ok" /> WAL writer flush, about every 200 ms
            </span>
          )}
        </div>

        <SceneLabel className="!mt-0 !text-[14px]">
          {acked === 0 ? (
            <>The power cut came before any transaction committed. Drag it later.</>
          ) : sync ? (
            <>
              Every COMMIT waited for its WAL to reach the disk, so every transaction the app heard about survives. The
              price: each COMMIT waits for a disk flush.
            </>
          ) : lost > 0 ? (
            <>
              <b>
                {lost} {lost === 1 ? 'transaction was' : 'transactions were'}
              </b>{' '}
              confirmed to the app, but the WAL writer hadn’t flushed {lost === 1 ? 'it' : 'them'} yet. After recovery,{' '}
              {lost === 1 ? 'it is' : 'they are'} gone.
            </>
          ) : (
            <>Lucky timing: the WAL writer flushed just before the power cut. Move the cut a little later.</>
          )}
        </SceneLabel>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* The lesson                                                          */
/* ------------------------------------------------------------------ */

export default function Wal() {
  return (
    <>
      <Lead>
        Pull the plug on a busy Postgres server and it comes back with every committed transaction intact. The trick is an
        old one, also used by filesystems: before changing anything, write down what you are about to do in a journal,
        make sure the journal is safely on disk, and only then say “done”.
      </Lead>

      <h2>Write the log first, the data later</h2>
      <p>
        Changing a row means changing an 8 KB page. Writing that page back to its data file on every commit would be
        slow: a whole page for a tiny change, at scattered places on the disk. So Postgres does something cheaper. It
        changes the page in memory and appends a short description of the change to the <b>write-ahead log</b>, or WAL: a
        series of 16 MB files in the <code>pg_wal</code> directory that are only ever appended to.
      </p>
      <p>
        At <code>COMMIT</code>, Postgres forces the log to disk with{' '}
        <Term def="A system call that makes the operating system write a file’s data all the way to the storage device, and wait until the device confirms it is stored.">
          fsync
        </Term>{' '}
        and waits for the disk to confirm. The changed data pages stay in memory and reach their files later, in
        batches. The rule is in the name: the log is always written <i>ahead</i> of the data.
      </p>

      <WalJourney />

      <p>
        A <b>checkpoint</b> runs every five minutes by default, or sooner when a lot of WAL piles up (the soft limit,{' '}
        <code>max_wal_size</code>, defaults to 1 GB). It caps how much log a recovery has to replay, and lets old WAL
        files be recycled. Each record in the log has an address,
        its <b>LSN</b> (log sequence number), which is how Postgres knows where replay must start and how far a replica
        has caught up.
      </p>

      <h2>What survives a crash?</h2>
      <p>
        After a crash, Postgres starts in recovery mode. It reads the position of the last checkpoint from its control
        file, then replays every WAL record written after it, re-applying each change to its page. When the log runs out,
        every committed change is back in place. Changes from transactions that never committed are replayed too, but
        with no commit record they stay invisible, exactly as MVCC treats a rollback. The server log tells the story:
      </p>
      <CodeBlock
        lang="text"
        title="postgresql.log"
        code={`LOG:  database system was interrupted; last known up at 2026-12-12 09:41:07 UTC
LOG:  database system was not properly shut down; automatic recovery in progress
LOG:  redo starts at 0/5A1F2C8
LOG:  redo done at 0/5B04F10 system usage: CPU: user: 0.21 s, system: 0.08 s, elapsed: 0.43 s
LOG:  checkpoint starting: end-of-recovery immediate wait
LOG:  database system is ready to accept connections`}
        highlight={[3, 4]}
      />
      <p>
        Whether a just-committed transaction survives depends on one setting, <code>synchronous_commit</code>. Set the
        moment of the power cut and compare.
      </p>

      <CrashLab />

      <p>
        With the default, <code>on</code>, a transaction your app was told is committed always survives. With{' '}
        <code>off</code>, COMMIT returns before the WAL is flushed, and the background WAL writer flushes it a moment
        later. A crash can then lose the most recent commits: usually the last 200 ms or so, at worst about 0.6 seconds’
        worth with default settings. The database itself stays consistent either way: you can lose recent transactions,
        but never half of one.
      </p>
      <p>
        That makes <code>off</code> a reasonable trade for data you can afford to lose, like metrics or logs. You can even
        choose per transaction, with <code>SET LOCAL synchronous_commit = off;</code> inside it.
      </p>

      <Warning title="synchronous_commit = off is fine. fsync = off is not.">
        They sound alike but differ completely. With <code>fsync = off</code>, Postgres stops forcing anything to disk,
        and after a power failure the data files can be corrupted beyond repair. It exists for throwaway test databases
        only.
      </Warning>

      <h2>One log, many copies</h2>
      <p>
        The WAL describes every change to every page, so replaying it on another server produces an exact copy. That is{' '}
        <b>streaming replication</b>: the primary keeps sending its WAL to each standby, and each standby replays it as
        it arrives. Standbys can serve read-only queries, and one can be promoted if the primary
        dies.
      </p>
      <CodeBlock
        lang="sql"
        code={`SELECT client_addr, state, replay_lag FROM pg_stat_replication;

 client_addr |   state   |   replay_lag
-------------+-----------+-----------------
 10.0.2.11   | streaming | 00:00:00.001832
 10.0.2.12   | streaming | 00:00:00.002410`}
      />
      <p>
        By default, replication is <b>asynchronous</b>: COMMIT returns once the primary’s own WAL is flushed, and
        standbys trail by a few milliseconds. If the primary is lost for good, a promoted standby may be missing the last
        few commits. Name a standby in <code>synchronous_standby_names</code> and COMMIT also waits for it:
      </p>
      <Table
        head={['Setup', 'COMMIT waits for', 'A crash can lose']}
        rows={[
          [<code key="on">synchronous_commit = on</code>, 'the WAL to be flushed on this server', 'nothing'],
          [<code key="off">synchronous_commit = off</code>, 'nothing; WAL is flushed within ~0.6 s', 'the last fraction of a second of commits'],
          ['on, with a synchronous standby', 'the WAL to be flushed here and on a standby', 'nothing, even if this server is destroyed'],
        ]}
      />

      <InProduction title="Backups are WAL too">
        Keep a copy of every finished WAL file (with <code>archive_command</code>, or tools like pgBackRest or WAL-G)
        next to a periodic base backup, and you can restore the database to any moment, such as one second before a bad{' '}
        <code>DELETE</code>. This is <b>point-in-time recovery</b>, and it is how most production databases are backed
        up.
      </InProduction>

      <Deeper title="Why WAL volume spikes right after a checkpoint">
        <p>
          A page is 8 KB, but a disk may only guarantee that 4 KB (or less) is written in one piece. If power fails in the
          middle of writing a page, the page is <b>torn</b>: half old, half new. A WAL record that says “change these few
          bytes” can’t repair that.
        </p>
        <p>
          So the first time a page is modified after each checkpoint, Postgres logs a <b>full image</b> of the page
          (<code>full_page_writes</code>, on by default). Recovery starts from that clean copy and applies the later
          records on top. That is why WAL volume jumps after every checkpoint, and why checkpointing too often makes the
          WAL bigger rather than smaller.
        </p>
      </Deeper>

      <Quiz
        question="Postgres reports COMMIT, and one millisecond later the server loses power, before that change reached any data file. With default settings, what happens to the transaction?"
        options={[
          'It’s lost, because the data files were never updated',
          'It survives: its WAL was flushed before COMMIT returned, and recovery replays it',
          'It comes back half-applied and needs manual repair',
          'It survives only if a checkpoint happened to run in that millisecond',
        ]}
        answer={1}
        explain="With synchronous_commit on, COMMIT returns only after the transaction’s WAL records are on disk. On restart, Postgres replays the WAL from the last checkpoint and re-applies the change to the data files."
      />

      <Takeaways
        items={[
          <>
            Every change is written to the <b>WAL</b>, which is flushed at COMMIT. Data pages are written later, at{' '}
            <b>checkpoints</b>.
          </>,
          <>
            After a crash, Postgres <b>replays the WAL</b> from the last checkpoint, so every committed transaction comes
            back and unfinished ones stay invisible.
          </>,
          <>
            The same WAL builds <b>replicas</b> and point-in-time backups. <code>synchronous_commit = off</code> trades
            the last fraction of a second of commits for speed.
          </>,
        ]}
      />
    </>
  );
}
