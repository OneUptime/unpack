import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Camera, Database, Server } from 'lucide-react';
import {
  Analogy,
  Arrow,
  Brick,
  Chip,
  CodeBlock,
  CodeCard,
  CodeTabs,
  Controls,
  Deeper,
  Figure,
  Group,
  InProduction,
  KV,
  Lead,
  Quiz,
  SceneLabel,
  Segmented,
  Slider,
  Takeaways,
  Term,
  TONES,
  Warning,
  Waterfall,
  type BrickState,
  type Tone,
  type WaterfallSpan,
} from '../../../learn';

/* ------------------------------------------------------------------ */
/* Shared pieces                                                       */
/* ------------------------------------------------------------------ */

/** Sideways from sm up; on phones it points down (or up, for `left`). */
function Link({
  dir = 'right',
  label,
  flow = false,
  active = false,
  dashed = false,
}: {
  dir?: 'right' | 'left';
  label: React.ReactNode;
  flow?: boolean;
  active?: boolean;
  dashed?: boolean;
}) {
  return (
    <>
      <div className="hidden w-full sm:flex">
        <Arrow dir={dir} label={label} flow={flow} active={active} dashed={dashed} />
      </div>
      <div className="flex justify-center sm:hidden">
        <Arrow dir={dir === 'left' ? 'up' : 'down'} label={label} flow={flow} active={active} dashed={dashed} length={34} />
      </div>
    </>
  );
}

/** One result under a playground: a short value in its status colour, and what it means. */
function Outcome({ value, label, tone = 'neutral' }: { value: React.ReactNode; label: React.ReactNode; tone?: Tone }) {
  return (
    <div className="rounded-xl border border-line-2 bg-surface px-3.5 py-3">
      <div className={`text-[15.5px] font-semibold leading-snug ${tone === 'neutral' ? 'text-ink' : TONES[tone].text}`}>{value}</div>
      <div className="mt-1 text-[12.5px] leading-snug text-ink-3">{label}</div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 1: how a standby keeps up                                    */
/* ------------------------------------------------------------------ */

const streamSteps = [
  <>
    <code>pg_basebackup</code> copies the primary’s data files while it keeps running, plus the WAL written during the
    copy. That copy is the standby’s <b>starting point</b>.
  </>,
  <>
    The standby starts in <b>recovery mode</b> and connects back. A <b>walsender</b> process on the primary streams it
    WAL from exactly where the copy ended.
  </>,
  <>
    Order 1041 commits on the primary. Its WAL is flushed to the primary’s disk and, by default, the app hears{' '}
    <b>COMMIT</b> straight away.
  </>,
  <>
    The walsender ships the new records. The standby’s <b>walreceiver</b> writes them to its own <code>pg_wal</code>{' '}
    and flushes them. Queries there can’t see the order yet.
  </>,
  <>
    The standby’s <b>startup process</b> replays the records into its pages, just like crash recovery. A read-only query
    on the standby now sees order 1041.
  </>,
  <>
    The standby keeps reporting how far it has <b>written, flushed and replayed</b>. The gap between those positions and
    the primary’s is the <b>replication lag</b>.
  </>,
];

interface Item {
  key: string;
  label: string;
  state?: BrickState;
}

const OLD_LSN = '0/3A000060';
const NEW_LSN = '0/3A000150';

const slot = (key: string): Item => ({ key, label: '·', state: 'ghost' });
const lit = (step: number, at: number): BrickState => (step === at ? 'active' : 'normal');

function primaryWal(step: number): Item[] {
  return [
    { key: 'pw0', label: '…earlier WAL' },
    step >= 2 ? { key: 'pw1', label: 'INSERT 1041', state: lit(step, 2) } : slot('pw1-x'),
    step >= 2 ? { key: 'pw2', label: 'COMMIT', state: lit(step, 2) } : slot('pw2-x'),
  ];
}

function primaryRows(step: number): Item[] {
  return [
    { key: 'pr0', label: 'order 1040' },
    step >= 2 ? { key: 'pr1', label: 'order 1041', state: lit(step, 2) } : slot('pr1-x'),
  ];
}

function standbyWal(step: number): Item[] {
  return [
    { key: 'sw0', label: '…earlier WAL', state: lit(step, 0) },
    step >= 3 ? { key: 'sw1', label: 'INSERT 1041', state: lit(step, 3) } : slot('sw1-x'),
    step >= 3 ? { key: 'sw2', label: 'COMMIT', state: lit(step, 3) } : slot('sw2-x'),
  ];
}

function standbyRows(step: number): Item[] {
  return [
    { key: 'sr0', label: 'order 1040', state: lit(step, 0) },
    step >= 4 ? { key: 'sr1', label: 'order 1041', state: lit(step, 4) } : slot('sr1-x'),
  ];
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
          <Brick key={it.key} label={it.label} state={it.state} size="sm" className="!py-1" />
        ))}
      </div>
    </div>
  );
}

function Proc({ name, shown, on }: { name: string; shown: boolean; on: boolean }) {
  return (
    <motion.span initial={false} animate={{ opacity: shown ? 1 : 0 }} transition={{ duration: 0.3 }}>
      <Chip tone={on ? 'accent' : 'neutral'} solid={on}>
        {name}
      </Chip>
    </motion.span>
  );
}

function Side({
  title,
  icon,
  procs,
  wal,
  rows,
  walActive,
  rowsActive,
  positions,
  highlight,
  client,
}: {
  title: string;
  icon: typeof Database;
  procs: React.ReactNode;
  wal: Item[];
  rows: Item[];
  walActive: boolean;
  rowsActive: boolean;
  positions: [string, string][];
  highlight: number[];
  client: React.ReactNode;
}) {
  return (
    <Group label={title} icon={icon} dashed={false} className="!p-3 !pt-6 sm:!p-4 sm:!pt-7">
      <div className="mb-2.5 flex min-h-[22px] flex-wrap items-center gap-1.5">{procs}</div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-1 lg:grid-cols-2">
        <Panel title="pg_wal" items={wal} active={walActive} />
        <Panel title="orders table" items={rows} active={rowsActive} />
      </div>
      <KV className="mt-2.5 !text-[11px]" rows={positions} highlight={highlight} />
      <div className="mt-2.5 flex min-h-[22px] items-center justify-center">{client}</div>
    </Group>
  );
}

function StandbyStream() {
  return (
    <Figure title="How a standby keeps up" steps={streamSteps}>
      {(step) => {
        const status: React.ReactNode =
          step === 5
            ? ['write_lag 0.4 ms', 'flush_lag 0.7 ms', 'replay_lag 0.9 ms'].map((t) => (
                <Chip key={t} tone="accent">
                  {t}
                </Chip>
              ))
            : [
                <Chip key="s0">copying the data files</Chip>,
                <Chip key="s1" tone="accent">
                  state: streaming
                </Chip>,
                <Chip key="s2" tone="warn">
                  the standby is one commit behind
                </Chip>,
                <Chip key="s3" tone="warn">
                  received, not yet replayed
                </Chip>,
                <Chip key="s4" tone="ok">
                  caught up
                </Chip>,
              ][step];
        return (
          <div className="mx-auto max-w-[880px]">
            <div className="grid items-stretch gap-3 sm:grid-cols-[minmax(0,1fr)_6.5rem_minmax(0,1fr)]">
              <Side
                title="primary"
                icon={Database}
                procs={<Proc name="walsender" shown={step >= 1} on={step === 1 || step === 3} />}
                wal={primaryWal(step)}
                rows={primaryRows(step)}
                walActive={step === 2}
                rowsActive={false}
                positions={[
                  ['flushed', step >= 2 ? NEW_LSN : OLD_LSN],
                  ['sent', step >= 3 ? NEW_LSN : OLD_LSN],
                ]}
                highlight={step === 2 ? [0] : step === 3 ? [1] : []}
                client={
                  step === 2 ? (
                    <Chip tone="ok" solid>
                      app: COMMIT ✓
                    </Chip>
                  ) : (
                    <Chip>reads and writes</Chip>
                  )
                }
              />

              <div className="grid grid-cols-2 justify-items-center py-1 sm:flex sm:flex-col sm:items-center sm:justify-center sm:gap-8 sm:py-0">
                <Link label={step === 0 ? 'pg_basebackup' : 'WAL stream'} flow={step === 0 || step === 3} active={step === 1} />
                <motion.div
                  initial={false}
                  animate={{ opacity: step >= 1 ? 1 : 0 }}
                  transition={{ duration: 0.3 }}
                  className="flex justify-center sm:w-full"
                >
                  <Link dir="left" label="positions" dashed active={step === 5} />
                </motion.div>
              </div>

              <Side
                title="standby"
                icon={Server}
                procs={
                  <>
                    <Proc name="walreceiver" shown={step >= 1} on={step === 3} />
                    <Proc name="startup" shown={step >= 1} on={step === 4} />
                  </>
                }
                wal={standbyWal(step)}
                rows={standbyRows(step)}
                walActive={step === 0 || step === 3}
                rowsActive={step === 0 || step === 4}
                positions={[
                  ['flushed', step >= 3 ? NEW_LSN : OLD_LSN],
                  ['replayed', step >= 4 ? NEW_LSN : OLD_LSN],
                ]}
                highlight={step === 3 ? [0] : step === 4 ? [1] : []}
                client={
                  step === 0 ? (
                    <Chip tone="muted">not started yet</Chip>
                  ) : step === 3 ? (
                    <Chip tone="warn">SELECT max(id) → 1040</Chip>
                  ) : step >= 4 ? (
                    <Chip tone="ok">SELECT max(id) → 1041</Chip>
                  ) : (
                    <Chip>read-only queries</Chip>
                  )
                }
              />
            </div>

            <div className="mt-5 flex min-h-[1.75rem] flex-wrap items-center justify-center gap-1.5">{status}</div>
          </div>
        );
      }}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 2: what does COMMIT wait for?                                */
/* ------------------------------------------------------------------ */

type Wait = 'async' | 'remote_write' | 'on' | 'remote_apply';
type Where = 'dc' | 'zone' | 'region';

// Round trip to the standby, in ms. Illustrative: same data centre, another zone, another region.
const RTT: Record<Where, number> = { dc: 0.5, zone: 2, region: 70 };
const AXIS: Record<Where, { total: number; ticks: number }> = {
  dc: { total: 3, ticks: 3 },
  zone: { total: 5, ticks: 5 },
  region: { total: 80, ticks: 4 },
};
const FLUSH_MS = 1; // one WAL flush on a typical cloud disk
const WRITE_MS = 0.1;
const REPLAY_MS = 0.3;

/** The steps each setting makes COMMIT wait for. */
const WAITS_FOR: Record<Wait, string[]> = {
  async: ['pflush'],
  remote_write: ['pflush', 'send', 'write', 'reply'],
  on: ['pflush', 'send', 'write', 'sflush', 'reply'],
  remote_apply: ['pflush', 'send', 'write', 'sflush', 'replay', 'reply'],
};

const ms = (v: number) => `${v >= 10 ? Math.round(v) : +v.toFixed(1)} ms`;

function commitTimeline(wait: Wait, where: Where): { spans: WaterfallSpan[]; done: number } {
  const half = RTT[where] / 2;
  const arrived = FLUSH_MS + half;
  const written = arrived + WRITE_MS;
  const flushed = written + FLUSH_MS;
  const replayed = flushed + REPLAY_MS;
  // The standby answers once it has done what the primary waits for (an async standby reports after its flush).
  const replyAt = wait === 'remote_write' ? written : wait === 'remote_apply' ? replayed : flushed;
  const done = wait === 'async' ? FLUSH_MS : replyAt + half;
  const waited = WAITS_FOR[wait];
  const row = (key: string, service: string, label: string, start: number, end: number): WaterfallSpan => ({
    key,
    service,
    label,
    start,
    end,
    tone: waited.includes(key) ? 'accent' : 'neutral',
    state: waited.includes(key) ? 'normal' : 'dim',
  });
  return {
    done,
    spans: [
      { key: 'wait', service: 'app', label: 'waits for COMMIT', start: 0, end: done, tone: 'accent', state: 'active', note: ms(done) },
      row('pflush', 'primary', 'flush WAL', 0, FLUSH_MS),
      row('send', 'network', 'WAL to standby', FLUSH_MS, arrived),
      row('write', 'standby', 'write', arrived, written),
      row('sflush', 'standby', 'flush', written, flushed),
      row('replay', 'standby', 'replay', flushed, replayed),
      row('reply', 'network', 'reply to primary', replyAt, replyAt + half),
    ],
  };
}

const COMMIT_OUTCOME: Record<Wait, { where: string; whereTone: Tone; read: string; readTone: Tone; story: React.ReactNode }> = {
  async: {
    where: 'nowhere',
    whereTone: 'bad',
    read: 'may miss it',
    readTone: 'warn',
    story: (
      <>
        COMMIT returns after the primary’s own flush, without waiting for the WAL to reach the standby. If the primary
        is destroyed now, the standby may never get this transaction.
      </>
    ),
  },
  remote_write: {
    where: 'standby’s memory',
    whereTone: 'warn',
    read: 'may miss it',
    readTone: 'warn',
    story: (
      <>
        COMMIT waits one round trip, until the standby has <b>received</b> the WAL and handed it to its operating
        system. It may not be on the standby’s disk yet, so losing both machines at once could still lose it.
      </>
    ),
  },
  on: {
    where: 'standby’s disk',
    whereTone: 'ok',
    read: 'may miss it',
    readTone: 'warn',
    story: (
      <>
        COMMIT waits until the WAL is <b>on the standby’s disk</b>. Lose the primary now and the standby has every
        transaction the app was told about.
      </>
    ),
  },
  remote_apply: {
    where: 'replayed on the standby',
    whereTone: 'ok',
    read: 'sees it',
    readTone: 'ok',
    story: (
      <>
        COMMIT waits until the standby has <b>replayed</b> the change, so a query there sees it at once. The price: a
        busy standby slows down every commit.
      </>
    ),
  },
};

function standbyConfig(wait: Wait) {
  return wait === 'async'
    ? `synchronous_standby_names = ''   # the default: none
synchronous_commit = on            # the default`
    : `synchronous_standby_names = 'replica_a'
synchronous_commit = ${wait}`;
}

function CommitLab() {
  const [wait, setWait] = useState<Wait>('async');
  const [where, setWhere] = useState<Where>('zone');
  const { spans, done } = commitTimeline(wait, where);
  const axis = AXIS[where];
  const o = COMMIT_OUTCOME[wait];

  return (
    <Figure
      title="What does COMMIT wait for?"
      kind="play"
      onReset={() => {
        setWait('async');
        setWhere('zone');
      }}
      controls={
        <Controls>
          <Segmented
            label="synchronous_commit, with a synchronous standby"
            value={wait}
            onChange={setWait}
            options={[
              { value: 'async', label: 'none (async)' },
              { value: 'remote_write', label: 'remote_write' },
              { value: 'on', label: 'on' },
              { value: 'remote_apply', label: 'remote_apply' },
            ]}
          />
          <Segmented
            label="The standby is"
            value={where}
            onChange={setWhere}
            options={[
              { value: 'dc', label: 'next door · 0.5 ms' },
              { value: 'zone', label: 'another zone · 2 ms' },
              { value: 'region', label: 'another region · 70 ms' },
            ]}
          />
        </Controls>
      }
    >
      <div className="mx-auto grid max-w-[900px] gap-6">
        <Waterfall
          spans={spans}
          total={axis.total}
          ticks={axis.ticks}
          labelWidth="40%"
          format={(v) => (v === 0 ? '0' : ms(v))}
        />
        <div className="grid items-start gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
          <CodeCard title="postgresql.conf · primary" lang="ini" code={standbyConfig(wait)} highlight={[1, 2]} />
          <div className="grid gap-3 sm:grid-cols-3">
            <Outcome value={ms(done)} label="until the app hears COMMIT" tone="accent" />
            <Outcome value={o.where} label="where else it’s guaranteed to be" tone={o.whereTone} />
            <Outcome value={o.read} label="a query on the standby, right after" tone={o.readTone} />
          </div>
        </div>
        <SceneLabel className="!mt-0 min-h-[3em] !text-[14px]">
          {o.story}
          {where === 'region' && wait !== 'async' && (
            <> At 70 ms a round trip, no commit can finish in less than 70 ms.</>
          )}
        </SceneLabel>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 3: rewind to before the mistake                              */
/* ------------------------------------------------------------------ */

type Kept = 'replicas' | 'dump' | 'pitr';

const NOW = 15 * 60; // 15:00, in minutes since midnight
const BACKUP_AT = 60; // the nightly backup runs at 01:00
const DROP_AT = 14 * 60 + 2; // DROP TABLE orders, committed at 14:02:13
const OLDER_ORDERS = 48210; // already in the table at midnight
const PER_HOUR = [4, 2, 1, 1, 2, 6, 14, 35, 70, 95, 110, 120, 140, 130, 125]; // orders placed in each hour today

const hhmm = (min: number) => `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;
const pct = (min: number) => (min / NOW) * 100;
const fmt = (n: number) => n.toLocaleString('en-US');

/** Orders placed between midnight and `min`. After the DROP, every new order failed. */
function placed(min: number) {
  const m = Math.min(min, DROP_AT);
  const hour = Math.floor(m / 60);
  let n = 0;
  for (let h = 0; h < hour; h++) n += PER_HOUR[h];
  return n + Math.floor(((m % 60) / 60) * (PER_HOUR[hour] ?? 0));
}

const ALL_ORDERS = OLDER_ORDERS + placed(DROP_AT);

function restoreFrom(kept: Kept, target: number) {
  if (kept === 'replicas') return { point: null, rows: null, missing: ALL_ORDERS };
  const point = kept === 'dump' ? BACKUP_AT : target;
  // 14:02 means 14:02:00, still before the DROP committed at 14:02:13.
  if (point > DROP_AT) return { point, rows: null, missing: ALL_ORDERS };
  return { point, rows: OLDER_ORDERS + placed(point), missing: placed(DROP_AT) - placed(point) };
}

function Lane({ label, active = false, children }: { label: React.ReactNode; active?: boolean; children: React.ReactNode }) {
  return (
    <div>
      <div className={`truncate font-mono text-[11px] transition-colors duration-300 ${active ? 'text-accent-ink' : 'text-ink-3'}`}>
        {label}
      </div>
      <div className="relative mt-1 h-8">{children}</div>
    </div>
  );
}

/** A server's history: a line up to the DROP, a red dashed line after it. */
function History({ chip }: { chip: string }) {
  const x = pct(DROP_AT);
  return (
    <>
      <div className="absolute left-0 top-1/2 h-[2px] -translate-y-1/2 rounded-full bg-line-3" style={{ width: `${x}%` }} />
      <div className="absolute right-0 top-1/2 -translate-y-1/2 border-t-2 border-dashed border-bad-line" style={{ left: `${x}%` }} />
      <span
        className="absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-bad shadow-[0_0_0_3px_var(--bad-soft)]"
        style={{ left: `${x}%` }}
      />
      <span className="absolute top-1/2 -translate-y-1/2" style={{ right: `calc(${100 - x}% + 12px)` }}>
        <Chip tone="bad">{chip}</Chip>
      </span>
    </>
  );
}

function RestoreLab() {
  const [kept, setKept] = useState<Kept>('replicas');
  const [target, setTarget] = useState(NOW);
  const { point, rows, missing } = restoreFrom(kept, target);
  const backed = kept !== 'replicas';

  let story: React.ReactNode;
  if (kept === 'replicas') {
    story = (
      <>
        Both replicas replayed the <code>DROP</code> within milliseconds, exactly as designed. There is no older copy to
        go back to.
      </>
    );
  } else if (kept === 'dump') {
    story = (
      <>
        The dump brings the table back as it was at <b>01:00</b>. Every order placed since then, <b>{fmt(missing)} of
        them</b>, is gone.
      </>
    );
  } else if (rows === null) {
    story = (
      <>
        Replay ran past 14:02:13, so it replayed the <code>DROP</code> too. Drag the restore point earlier.
      </>
    );
  } else if (missing === 0) {
    story = (
      <>
        Restore the 01:00 base backup, replay 13 hours of archived WAL and stop just before the <code>DROP</code>:{' '}
        <b>every order is back</b>.
      </>
    );
  } else {
    story = (
      <>
        The table is back as it was at {hhmm(point ?? 0)}, but the <b>{fmt(missing)} orders</b> placed after that are
        missing. Move the restore point closer to 14:02.
      </>
    );
  }

  return (
    <Figure
      title="Rewind to before the mistake"
      kind="play"
      onReset={() => {
        setKept('replicas');
        setTarget(NOW);
      }}
      controls={
        <Controls>
          <Segmented
            label="What you kept"
            value={kept}
            onChange={setKept}
            options={[
              { value: 'replicas', label: 'Two replicas' },
              { value: 'dump', label: 'Nightly pg_dump' },
              { value: 'pitr', label: 'Base backup + WAL archive' },
            ]}
          />
          <Slider
            label="Restore to"
            value={target}
            min={BACKUP_AT}
            max={NOW}
            onChange={setTarget}
            format={hhmm}
            hint={
              kept === 'pitr'
                ? 'Any minute after the 01:00 base backup. The DROP committed at 14:02:13.'
                : 'Only an archive of every WAL file lets you pick the moment.'
            }
          />
        </Controls>
      }
    >
      <div className="mx-auto grid max-w-[820px] gap-6">
        <div>
          <div className="relative grid gap-3 pt-8">
            {point !== null && (
              <motion.div
                className="pointer-events-none absolute bottom-0 top-1 z-10 w-[2px] -translate-x-1/2 bg-accent"
                initial={false}
                animate={{ left: `${pct(point)}%` }}
                transition={{ type: 'spring', stiffness: 300, damping: 34 }}
              >
                <span
                  className={[
                    'absolute -top-1',
                    pct(point) < 18 ? 'left-0' : pct(point) > 82 ? 'right-0' : 'left-1/2 -translate-x-1/2',
                  ].join(' ')}
                >
                  <Chip tone="accent" solid>
                    restore to {hhmm(point)}
                  </Chip>
                </span>
              </motion.div>
            )}

            <Lane label="primary">
              <History chip="DROP TABLE" />
            </Lane>
            <Lane label="2 replicas" active={kept === 'replicas'}>
              <History chip="DROP replayed" />
            </Lane>
            <Lane
              label={
                kept === 'replicas'
                  ? 'backups · none'
                  : kept === 'dump'
                    ? 'backups · a pg_dump every night at 01:00'
                    : 'backups · base backup at 01:00, plus every WAL file since'
              }
              active={backed}
            >
              {kept === 'replicas' && (
                <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 border-t-2 border-dashed border-line-2" />
              )}
              {kept === 'pitr' && (
                <motion.div
                  initial={{ opacity: 0, scaleX: 0.6 }}
                  animate={{ opacity: 1, scaleX: 1 }}
                  style={{ left: `${pct(BACKUP_AT)}%`, originX: 0 }}
                  className="absolute inset-y-1 right-0 flex items-center justify-center rounded-lg border border-accent-line bg-accent-soft font-mono text-[10.5px] text-accent-ink"
                >
                  archived WAL
                </motion.div>
              )}
              {backed && (
                <span
                  className="absolute top-1/2 z-[1] grid size-6 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-md bg-ink text-paper shadow-sm"
                  style={{ left: `${pct(BACKUP_AT)}%` }}
                  title={kept === 'dump' ? 'pg_dump' : 'base backup'}
                >
                  <Camera className="size-3.5" />
                </span>
              )}
            </Lane>
          </div>
          <div className="relative mt-2 h-4 font-mono text-[10px] text-ink-4">
            {[0, 3, 6, 9, 12, 15].map((h) => (
              <span
                key={h}
                className={`absolute whitespace-nowrap ${h === 0 ? '' : h === 15 ? '-translate-x-full' : '-translate-x-1/2'}`}
                style={{ left: `${(h / 15) * 100}%` }}
              >
                {hhmm(h * 60)}
              </span>
            ))}
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <Outcome
            value={rows === null ? (kept === 'replicas' ? 'gone everywhere' : 'gone again') : `${fmt(rows)} rows`}
            label="the orders table after the restore"
            tone={rows === null ? 'bad' : missing === 0 ? 'ok' : 'warn'}
          />
          <Outcome
            value={fmt(missing)}
            label="orders missing from it"
            tone={missing === 0 ? 'ok' : rows === null ? 'bad' : 'warn'}
          />
          <Outcome value={point === null ? 'none' : hhmm(point)} label="the moment you can restore" />
        </div>

        <SceneLabel className="!mt-0 min-h-[3em] !text-[14px]">{story}</SceneLabel>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* The lesson                                                          */
/* ------------------------------------------------------------------ */

const BASEBACKUP = `# on the new server, into an empty data directory
$ pg_basebackup -h 10.0.1.5 -U replicator -D /var/lib/postgresql/data -R -C -S replica_a
$ ls /var/lib/postgresql/data/standby.signal
/var/lib/postgresql/data/standby.signal
$ grep primary_ /var/lib/postgresql/data/postgresql.auto.conf
primary_conninfo = 'user=replicator … host=10.0.1.5 port=5432 …'
primary_slot_name = 'replica_a'`;

const SLOTS = `SELECT slot_name, active,
       pg_size_pretty(pg_wal_lsn_diff(pg_current_wal_lsn(), restart_lsn)) AS wal_kept
FROM pg_replication_slots;

  slot_name  | active | wal_kept
-------------+--------+----------
 replica_a   | t      | 1352 kB
 replica_old | f      | 41 GB`;

const LAG = `SELECT application_name, state, sync_state,
       pg_size_pretty(pg_wal_lsn_diff(pg_current_wal_lsn(), replay_lsn)) AS behind,
       replay_lag
FROM pg_stat_replication;

 application_name |   state   | sync_state | behind  |   replay_lag
------------------+-----------+------------+---------+-----------------
 replica_a        | streaming | sync       | 0 bytes | 00:00:00.000912
 replica_b        | streaming | async      | 48 MB   | 00:00:07.418255`;

const ARCHIVE = `# postgresql.conf on the primary
archive_mode = on        # takes effect after a restart
archive_command = 'test ! -f /mnt/wal_archive/%f && cp %p /mnt/wal_archive/%f'
archive_timeout = 60     # close and archive a WAL file at least once a minute`;

const RESTORE = `# postgresql.conf on a spare server, after unpacking the 01:00 base backup
restore_command = 'cp /mnt/wal_archive/%f %p'
recovery_target_time = '2026-12-12 14:02:12 UTC'
recovery_target_action = 'pause'
# then create an empty recovery.signal file in the data directory and start Postgres`;

const RECOVERY_LOG = `LOG:  starting point-in-time recovery to 2026-12-12 14:02:12+00
LOG:  restored log file "00000001000000020000001C" from archive
LOG:  redo starts at 2/1C000028
LOG:  restored log file "00000001000000020000001D" from archive
…
LOG:  recovery stopping before commit of transaction 913542, time 2026-12-12 14:02:13.204811+00
LOG:  pausing at the end of recovery
HINT:  Execute pg_wal_replay_resume() to promote.`;

export default function ReplicationAndBackups() {
  return (
    <>
      <Lead>
        Crash recovery brings back a server that lost power, not one that lost its disk. For that, Postgres streams its
        write-ahead log to other servers that keep a live copy. But a copy that repeats every change repeats your mistakes
        too, so undoing a bad <code>DROP TABLE</code> takes something else: a backup you can rewind.
      </Lead>

      <h2>A standby is a recovery that never ends</h2>
      <p>
        The WAL lesson showed crash recovery: after a crash, Postgres replays the log from the last checkpoint until it
        runs out. A{' '}
        <Term def="A server that keeps a copy of the primary by replaying its WAL. It can serve read-only queries, and it can be promoted to take over. Also called a replica.">
          standby
        </Term>{' '}
        does the same thing, forever. It starts from a copy of the primary’s data files, then replays WAL as the{' '}
        <b>primary</b>, the one server that accepts writes, streams it over.
      </p>

      <StandbyStream />

      <p>
        Because the standby replays the same WAL, it becomes a copy of the whole server: every database, table and index,
        down to the disk pages. It can serve read-only queries while it replays (Postgres calls this{' '}
        <b>hot standby</b>, and it’s on by default), so standbys double as read replicas. To create one, the primary needs a role with the <code>REPLICATION</code>{' '}
        attribute and a <code>replication</code> line in <code>pg_hba.conf</code>. Then one command clones it:
      </p>

      <CodeBlock lang="bash" code={BASEBACKUP} highlight={[2]} />

      <p>
        <code>-R</code> writes the settings that make the copy start as a standby of this primary, and{' '}
        <code>-C -S replica_a</code> creates a{' '}
        <Term def="A record on the primary of how much WAL one standby has received. The primary keeps every WAL file the standby still needs, however long it is away.">
          replication slot
        </Term>
        . The slot makes the primary keep every WAL file until <code>replica_a</code> has received it, so a standby that
        goes offline for an hour can catch up where it left off instead of being cloned again.
      </p>

      <Warning title="A forgotten slot can fill the primary’s disk">
        If you switch a standby off for good and leave its slot behind, the primary keeps its WAL forever.{' '}
        <code>pg_wal</code> grows until the disk is full, and then the primary stops. Drop slots you no longer need with{' '}
        <code>pg_drop_replication_slot()</code>, and since Postgres 13 you can cap how much WAL any slot may hold with{' '}
        <code>max_slot_wal_keep_size</code>.
      </Warning>

      <CodeBlock lang="sql" code={SLOTS} highlight={[8]} />

      <h2>Sync or async: what can you lose?</h2>
      <p>
        Replication is <b>asynchronous</b> by default: COMMIT returns as soon as the primary’s own WAL is on disk, and
        the standby gets it a moment later. If the primary is lost for good, a promoted standby is missing whatever was
        still in flight: usually a few milliseconds of commits, more if the standby was lagging.
      </p>
      <p>
        Name a standby in <code>synchronous_standby_names</code> and COMMIT also waits for it. Then{' '}
        <code>synchronous_commit</code> decides how far the standby must get first: the WAL received, flushed to its disk,
        or replayed so that queries there can see it. Each step adds safety, and waiting:
      </p>

      <CommitLab />

      <p>
        Every synchronous commit waits at least one network round trip, which is why synchronous standbys usually sit in
        another zone of the same region, not across an ocean. You can also choose per transaction:{' '}
        <code>SET LOCAL synchronous_commit = remote_apply</code> for the few writes that must be visible on replicas at
        once, <code>local</code> for a bulk load you could simply run again.
      </p>
      <p>
        One trap: if the only synchronous standby goes down, every COMMIT on the primary waits for it, indefinitely. So
        name two standbys and wait for whichever answers first:{' '}
        <code>synchronous_standby_names = 'ANY 1 (replica_a, replica_b)'</code>.
      </p>

      <h2>Lag, stale reads and failover</h2>
      <p>
        <b>Replication lag</b> is how far a standby trails the primary. On a healthy network it’s usually a millisecond or two,
        but a burst of writes, a slow disk on the standby or a long query there can stretch it to seconds or minutes. The
        primary reports it for every standby, in bytes and in time:
      </p>

      <CodeBlock lang="sql" code={LAG} highlight={[9]} />

      <p>
        Lag matters as soon as your app reads from replicas. A customer saves a new delivery address on the primary, the
        next page load reads from a replica 300 ms behind, and the old address is back. The usual fixes: read from the
        primary for a few seconds after a user writes, use <code>remote_apply</code> for those writes, or keep anything
        that must be fresh off the replicas entirely.
      </p>

      <Deeper title="Why a query on a standby can be cancelled">
        <p>
          On the primary, VACUUM removes row versions that no transaction can see any more, as in the MVCC lesson. The
          standby replays that cleanup like any other change, but a long query running on the standby may still need
          those rows.
        </p>
        <p>
          Replay can’t skip ahead, so Postgres pauses it and lets the query run, for up to 30 seconds by default (
          <code>max_standby_streaming_delay</code>). Lag grows in the meantime, as with <code>replica_b</code> above.
          Then it cancels the query with <code>ERROR: canceling statement due to conflict with recovery</code>. Turning
          on <code>hot_standby_feedback</code> tells the primary which rows the standby still needs, so VACUUM leaves them
          alone: fewer cancelled queries, at the price of some bloat on the primary.
        </p>
      </Deeper>

      <p>
        When the primary dies, you <b>promote</b> a standby. <code>SELECT pg_promote();</code> makes it replay the WAL it
        already has, start a new timeline and accept writes. Then the apps must find it, the other standbys must follow
        it, and the old primary must never come back as a second writable primary. That is a{' '}
        <Term def="Two servers that both believe they are the primary and both accept writes. Their data drifts apart, and the two histories can’t be merged automatically.">
          split brain
        </Term>
        , and it is far worse than downtime.
      </p>
      <p>
        Doing all that by hand at 3 a.m. goes wrong, so production setups automate it. Patroni, a widely used tool, runs
        beside every Postgres server and uses a consensus store such as etcd to agree on exactly one leader, promoting a
        standby when the leader disappears, usually within a minute. Managed services such as Amazon RDS and Cloud SQL do
        the same behind a single endpoint.
      </p>

      <h2>A replica is not a backup</h2>
      <p>
        Replication copies every change, including the ones you regret. Run <code>DROP TABLE orders;</code> on the
        primary and every standby drops it a few milliseconds later, exactly as designed. The same goes for a{' '}
        <code>DELETE</code> that forgot its <code>WHERE</code>, or a migration with a bug in it.
      </p>

      <Analogy title="A mirror, not a photo album">
        A replica is a mirror: it shows the room as it is right now, mess included. A backup is a photo album: you can
        look up how the room was at noon yesterday, before anyone spilled anything.
      </Analogy>

      <p>
        There are two kinds of backup. <code>pg_dump</code> exports a database as SQL or an archive file: simple, and
        portable between Postgres versions, but it can only bring back the moment it was taken, and restoring a large
        database from it can take hours. A <b>physical backup</b> copies the data files, just as{' '}
        <code>pg_basebackup</code> does for a standby. Keep it together with a copy of every WAL file the primary
        finishes, and you can replay from the backup to any moment since it was taken. This is{' '}
        <b>point-in-time recovery</b>, or PITR, which the WAL lesson hinted at when it said backups are WAL too.
      </p>
      <p>
        Someone ran <code>DROP TABLE orders</code> at 14:02. Compare what each kind of copy gives back:
      </p>

      <RestoreLab />

      <p>
        Archiving takes two settings on the primary. A restore unpacks the base backup on a spare server and tells
        Postgres where to find the WAL and when to stop:
      </p>

      <CodeTabs
        tabs={[
          { label: 'archive WAL', lang: 'ini', code: ARCHIVE, highlight: [2, 3] },
          { label: 'restore to 14:02:12', lang: 'ini', code: RESTORE, highlight: [2, 3, 4] },
        ]}
      />

      <CodeBlock title="postgresql.log on the restored server" lang="text" code={RECOVERY_LOG} highlight={[6, 7]} />

      <p>
        With <code>pause</code>, the restored server stops just before the <code>DROP</code> and lets you look around,
        read-only. You might simply copy the table back into production with <code>pg_dump -t orders</code>; or, if this
        server should take over, <code>SELECT pg_wal_replay_resume();</code> ends recovery and makes it writable. The{' '}
        <code>cp</code> commands above are the documentation’s minimal example. In practice, tools such as pgBackRest,
        WAL-G and Barman take the base backups, archive WAL with compression and checksums, often to object storage, and
        run the restore for you.
      </p>
      <p>
        A <b>delayed standby</b> sits in between. With <code>recovery_min_apply_delay = '1h'</code> it receives WAL at
        once but replays it an hour late, which gives you an hour to notice a mistake and pause replay before the mistake
        reaches it.
      </p>

      <InProduction title="A backup you haven’t restored is only a hope">
        Teams that rely on backups restore them on a schedule: an automated job unpacks the latest base backup on a
        scratch server, replays the WAL and checks the data. That also measures how long a real restore would take. Keep
        backups in a different account or region, too, so whatever wipes the database, a mistake or an attacker, can’t
        delete its backups as well.
      </InProduction>

      <Quiz
        question="At 14:02 someone runs DROP TABLE orders on the primary by mistake. You have two streaming replicas, and a nightly base backup with every WAL file archived. How do you get the table back with the least data lost?"
        options={[
          'Promote one of the replicas: it still has the table',
          'Restore the base backup and replay the archived WAL up to just before 14:02',
          'Restore last night’s base backup on its own',
          'Run ROLLBACK on the primary',
        ]}
        answer={1}
        explain="The DROP committed, so there’s nothing to roll back, and both replicas replayed it within milliseconds. Replaying the archived WAL on top of the base backup, and stopping just before the DROP, brings back every order up to that moment. The backup alone would lose the whole day."
      />

      <Takeaways
        items={[
          <>
            A <b>standby</b> starts from a copy of the primary and replays its WAL forever. Replication is asynchronous by
            default, so standbys trail by milliseconds, and reads from them can be <b>stale</b>.
          </>,
          <>
            With a synchronous standby, COMMIT also waits for it to <b>receive, flush or replay</b> the WAL. Failover
            loses nothing, at the cost of a network round trip per commit.
          </>,
          <>
            Replicas copy mistakes too. A <b>base backup plus archived WAL</b> lets you rewind to any moment, and only a
            restore you have practised proves it works.
          </>,
        ]}
      />
    </>
  );
}
