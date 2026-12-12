import React from 'react';
import { motion } from 'framer-motion';
import { Cpu, HardDrive, Laptop, ListTree, MemoryStick, Recycle, ScrollText, Table2, type LucideIcon } from 'lucide-react';
import { Arrow, Brick, Cells, Chip, Figure, Group, Node, Token, type BrickState } from '../../../learn';

const steps = [
  <>
    Every app that connects gets its own <b>backend process</b> on the server. A hundred connections means a hundred
    processes.
  </>,
  <>
    Tables live on disk as files cut into <b>8 KB pages</b>. Each page holds a batch of rows.
  </>,
  <>
    Disk is slow, so recently used pages are kept in memory, in <b>shared buffers</b>. Most reads never touch the disk.
  </>,
  <>
    An <b>index</b> is a sorted tree of keys. It leads straight to the right page, so Postgres doesn’t have to read the
    whole table.
  </>,
  <>
    Every change is first appended to the <b>write-ahead log</b> (WAL). Once that is on disk, the commit survives even a
    power cut.
  </>,
  <>
    An UPDATE never overwrites a row. It adds a <b>new version</b> and keeps the old one, so readers never wait for
    writers.
  </>,
  <>
    Old versions become dead rows. <b>Autovacuum</b> clears them out in the background, so the space gets reused.
  </>,
];

const PIDS = [48213, 48240, 48262];

/* ------------------------------------------------------------------ */
/* Clients and their backend processes                                 */
/* ------------------------------------------------------------------ */

function backendToken(step: number, i: number): React.ReactNode {
  if (i === 0 && step === 3) return <Token>id = 2</Token>;
  if (i === 0 && step === 4) return <Token>UPDATE</Token>;
  if (i === 0 && step === 5) return <Token>writes Bobby</Token>;
  if (i === 1 && step === 5) return <Token tone="neutral">sees Bob</Token>;
  return undefined;
}

function Processes({ step }: { step: number }) {
  return (
    <div className="mx-auto grid max-w-[560px] grid-cols-3 gap-2 sm:grid-cols-4 sm:gap-4">
      {PIDS.map((pid, i) => {
        const busy = (i === 0 && step >= 3 && step <= 5) || (i === 1 && step === 5);
        return (
          <div key={pid} className={`flex-col items-center ${i === 2 ? 'hidden sm:flex' : 'flex'}`}>
            <Node icon={Laptop} label="app" size="sm" stacked active={step === 0} />
            <Arrow dir="down" length={26} flow={step === 0} active={step === 0} />
            <Node
              icon={Cpu}
              label="backend"
              sub={`pid ${pid}`}
              size="sm"
              stacked
              active={step === 0 || busy}
              slot={backendToken(step, i)}
            />
          </div>
        );
      })}
      <div className="flex flex-col items-center justify-end">
        <Node
          icon={Recycle}
          label="vacuum"
          sub="autovacuum"
          size="sm"
          stacked
          ghost={step < 6}
          active={step === 6}
          slot={step === 6 ? <Token>cleans up</Token> : undefined}
        />
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Memory: shared buffers                                              */
/* ------------------------------------------------------------------ */

function bufferCells(step: number) {
  const on = step >= 2;
  return Array.from({ length: 16 }, (_, i) => {
    if (!on) return { key: `m${i}`, empty: true };
    if (step === 2 && i === 0) return { key: `m${i}`, active: true };
    return i < 11 ? { key: `m${i}` } : { key: `m${i}`, empty: true };
  });
}

function Memory({ step }: { step: number }) {
  const on = step >= 2;
  const items = bufferCells(step);
  return (
    <Group
      label="memory · shared buffers"
      icon={MemoryStick}
      dashed={!on}
      dim={!on}
      active={step === 2}
      className="mt-7"
    >
      <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
        <div className="sm:hidden">
          <Cells cols={8} size={22} items={items} />
        </div>
        <div className="hidden sm:block">
          <Cells cols={16} size={24} items={items} />
        </div>
        <span className="font-mono text-[11px] text-ink-3">copies of recently used pages</span>
      </div>
    </Group>
  );
}

/* ------------------------------------------------------------------ */
/* Disk: the table, its index and the write-ahead log                  */
/* ------------------------------------------------------------------ */

function Panel({
  icon: Icon,
  title,
  meta,
  on,
  active,
  children,
}: {
  icon: LucideIcon;
  title: string;
  meta?: string;
  on: boolean;
  active: boolean;
  children: React.ReactNode;
}) {
  return (
    <motion.div
      initial={false}
      animate={{ opacity: on ? 1 : 0.38 }}
      className={[
        'min-w-0 rounded-2xl border p-3 transition-colors duration-300',
        active ? 'border-accent-line bg-accent-soft' : 'border-line-2 bg-surface/70',
        on ? '' : 'border-dashed',
      ].join(' ')}
    >
      <div className="mb-2.5 flex items-center justify-between gap-2 font-mono text-[11px]">
        <span className={`inline-flex items-center gap-1.5 font-medium ${active ? 'text-accent-ink' : 'text-ink-2'}`}>
          <Icon className="size-3.5" /> {title}
        </span>
        {meta && <span className="truncate text-ink-3">{meta}</span>}
      </div>
      {children}
    </motion.div>
  );
}

type RowSpec = { key: string; label: string; meta?: string; state: BrickState };

function tableRows(step: number): RowSpec[] {
  const bob: RowSpec =
    step >= 6
      ? { key: 'free-1', label: 'free space', state: 'ghost' }
      : {
          key: 'bob',
          label: '2 · Bob',
          meta: step === 5 ? 'old' : undefined,
          state: step === 3 ? 'active' : step === 5 ? 'dim' : 'normal',
        };
  const bobby: RowSpec =
    step >= 5
      ? { key: 'bobby', label: '2 · Bobby', meta: step === 5 ? 'new' : undefined, state: step === 5 ? 'active' : 'normal' }
      : { key: 'free-2', label: 'free space', state: 'ghost' };
  return [{ key: 'ada', label: '1 · Ada', state: 'normal' }, bob, { key: 'cy', label: '3 · Cy', state: 'normal' }, bobby];
}

function TablePanel({ step }: { step: number }) {
  return (
    <Panel icon={Table2} title="users table" meta="page 0 · 8 KB" on={step >= 1} active={step === 1 || step === 5 || step === 6}>
      <div className="grid gap-1.5">
        {tableRows(step).map((r) => (
          <Brick key={r.key} label={r.label} meta={r.meta} state={r.state} size="sm" />
        ))}
      </div>
    </Panel>
  );
}

function Connector({ active }: { active: boolean }) {
  const on = active ? 'bg-accent' : 'bg-line-3';
  return (
    <div className="relative h-4 w-full" aria-hidden="true">
      <span className={`absolute left-1/2 top-0 h-2 w-px -translate-x-1/2 ${on}`} />
      <span className={`absolute left-1/4 right-1/2 top-2 h-px ${on}`} />
      <span className="absolute left-1/2 right-1/4 top-2 h-px bg-line-3" />
      <span className={`absolute left-1/4 top-2 h-2 w-px ${on}`} />
      <span className="absolute right-1/4 top-2 h-2 w-px bg-line-3" />
    </div>
  );
}

function IndexPanel({ step }: { step: number }) {
  const path = step === 3;
  return (
    <Panel icon={ListTree} title="index" meta="users_pkey" on={step >= 3} active={path}>
      <div className="flex flex-col items-center">
        <Brick label="root" size="sm" state={path ? 'active' : 'normal'} className="w-1/2 !justify-center" />
        <Connector active={path} />
        <div className="grid w-full grid-cols-2 gap-2">
          <Brick label="1 · 2" size="sm" state={path ? 'active' : 'normal'} className="!justify-center" />
          <Brick label="3 · 4" size="sm" className="!justify-center" />
        </div>
        <div className="mt-2.5 h-[18px]">{path && <Chip tone="accent">id 2 → page 0</Chip>}</div>
      </div>
    </Panel>
  );
}

function WalPanel({ step }: { step: number }) {
  const logged = step >= 4;
  const recs: RowSpec[] = [
    { key: 'w1', label: 'INSERT id=1', state: 'normal' },
    { key: 'w2', label: 'INSERT id=2', state: 'normal' },
    { key: 'w3', label: 'INSERT id=3', state: 'normal' },
    logged
      ? { key: 'w4', label: 'UPDATE id=2', state: step === 4 ? 'active' : 'normal' }
      : { key: 'g4', label: '·', state: 'ghost' },
    logged ? { key: 'w5', label: 'COMMIT', state: step === 4 ? 'active' : 'normal' } : { key: 'g5', label: '·', state: 'ghost' },
  ];
  return (
    <Panel icon={ScrollText} title="WAL" meta="pg_wal/" on={logged} active={step === 4}>
      <div className="grid gap-1">
        {recs.map((r) => (
          <Brick key={r.key} label={r.label} state={r.state} size="sm" className="!py-1" />
        ))}
      </div>
    </Panel>
  );
}

function Disk({ step }: { step: number }) {
  const on = step >= 1;
  return (
    <Group label="disk" icon={HardDrive} dashed={!on} dim={!on}>
      <div className="grid gap-4 sm:grid-cols-[1.2fr_1fr_1fr]">
        <TablePanel step={step} />
        <IndexPanel step={step} />
        <WalPanel step={step} />
      </div>
    </Group>
  );
}

/* ------------------------------------------------------------------ */
/* The whole picture                                                   */
/* ------------------------------------------------------------------ */

export function Overview() {
  return (
    <Figure title="Postgres in 60 seconds" steps={steps}>
      {(step) => (
        <div className="flex min-h-[320px] items-center justify-center">
          <div className="w-full max-w-[740px]">
            <Processes step={step} />
            <Memory step={step} />
            <div className="flex justify-center">
              <Arrow
                dir="down"
                both
                length={40}
                label={step === 4 ? 'WAL records' : '8 KB pages'}
                flow={step === 2 || step === 4}
                active={step === 2 || step === 4}
              />
            </div>
            <Disk step={step} />
          </div>
        </div>
      )}
    </Figure>
  );
}
