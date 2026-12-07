import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  FolderSync,
  HardDrive,
  Plus,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { InteractiveLab } from '../../components/LearningBlocks';

type StorageMode = 'ephemeral' | 'volume' | 'bind';
type RecreatePhase = 'steady' | 'destroying' | 'spawning';

interface DbRow {
  id: number;
  customer: string;
  amount: string;
  source: 'app' | 'host';
}

const SAMPLE_CUSTOMERS = [
  { customer: 'Ada Lovelace', amount: '$49' },
  { customer: 'Linus Torvalds', amount: '$129' },
  { customer: 'Grace Hopper', amount: '$89' },
  { customer: 'Ken Thompson', amount: '$240' },
  { customer: 'Margaret Hamilton', amount: '$175' },
  { customer: 'Barbara Liskov', amount: '$64' },
];

const MODE_META: Record<
  StorageMode,
  {
    label: string;
    flag: string;
    hostPath: string;
    summary: string;
    bestFor: string;
  }
> = {
  ephemeral: {
    label: 'Writable Layer (Ephemeral)',
    flag: 'docker run -d postgres:16',
    hostPath: 'None — trapped inside container upperdir',
    summary: 'Writes go into the container’s thin R/W OverlayFS layer. Fast, zero setup, but deleted forever when the container is removed.',
    bestFor: 'Stateless web apps, caches, temp build artifacts',
  },
  volume: {
    label: 'Named Volume (-v pgdata:...)',
    flag: 'docker run -d -v pgdata:/var/lib/postgresql/data postgres:16',
    hostPath: '/var/lib/docker/volumes/pgdata/_data',
    summary: 'Docker creates and manages a persistent storage directory on the host outside the container’s lifecycle.',
    bestFor: 'Production databases (Postgres, MySQL, Redis), stateful data',
  },
  bind: {
    label: 'Bind Mount (-v ./data:...)',
    flag: 'docker run -d -v ./local-data:/var/lib/postgresql/data postgres:16',
    hostPath: '~/project/local-data/',
    summary: 'Directly mounts an exact directory from your host filesystem into the container with instant two-way sync.',
    bestFor: 'Local development hot-reload, sharing host config files',
  },
};

function randomId() {
  return Math.random().toString(16).slice(2, 8);
}

export function LabVolumesPersistence() {
  const [mode, setMode] = useState<StorageMode>('ephemeral');
  const [containerId, setContainerId] = useState('a4f2c1');
  const [containerRows, setContainerRows] = useState<DbRow[]>([
    { id: 1001, customer: 'Ada Lovelace', amount: '$49', source: 'app' },
    { id: 1002, customer: 'Linus Torvalds', amount: '$129', source: 'app' },
  ]);
  const [hostRows, setHostRows] = useState<DbRow[]>([]);
  const [recreatePhase, setRecreatePhase] = useState<RecreatePhase>('steady');
  const [outcome, setOutcome] = useState<'none' | 'lost' | 'survived'>('none');
  const [pulseWrite, setPulseWrite] = useState(false);
  const [nextOrderNum, setNextOrderNum] = useState(1003);
  const timersRef = useRef<number[]>([]);

  const clearTimers = () => {
    for (const t of timersRef.current) window.clearTimeout(t);
    timersRef.current = [];
  };

  useEffect(() => {
    return () => clearTimers();
  }, []);

  const switchMode = (nextMode: StorageMode) => {
    clearTimers();
    setMode(nextMode);
    setRecreatePhase('steady');
    setOutcome('none');
    const seed: DbRow[] = [
      { id: 1001, customer: 'Ada Lovelace', amount: '$49', source: 'app' },
      { id: 1002, customer: 'Linus Torvalds', amount: '$129', source: 'app' },
    ];
    if (nextMode === 'ephemeral') {
      setContainerRows(seed);
      setHostRows([]);
    } else {
      setContainerRows([]);
      setHostRows(seed);
    }
    setNextOrderNum(1003);
  };

  const insertRow = (source: 'app' | 'host') => {
    if (recreatePhase !== 'steady') return;
    const sample = SAMPLE_CUSTOMERS[nextOrderNum % SAMPLE_CUSTOMERS.length];
    const row: DbRow = {
      id: nextOrderNum,
      customer: sample.customer,
      amount: sample.amount,
      source,
    };
    setNextOrderNum((n) => n + 1);
    setOutcome('none');
    setPulseWrite(true);
    const t = window.setTimeout(() => setPulseWrite(false), 600);
    timersRef.current.push(t);

    if (mode === 'ephemeral') {
      setContainerRows((prev) => [...prev, row]);
    } else {
      setHostRows((prev) => [...prev, row]);
    }
  };

  const recreateContainer = () => {
    if (recreatePhase !== 'steady') return;
    clearTimers();
    setOutcome('none');
    setRecreatePhase('destroying');

    const t1 = window.setTimeout(() => {
      if (mode === 'ephemeral') {
        setContainerRows([]);
      }
      setRecreatePhase('spawning');
      setContainerId(randomId());
    }, 850);

    const t2 = window.setTimeout(() => {
      setRecreatePhase('steady');
      if (mode === 'ephemeral') {
        setOutcome('lost');
      } else {
        setOutcome('survived');
      }
    }, 1550);

    timersRef.current.push(t1, t2);
  };

  const meta = MODE_META[mode];
  const visibleRows = mode === 'ephemeral' ? containerRows : hostRows;

  return (
    <InteractiveLab
      title="Ephemeral vs Named Volume vs Bind Mount Simulator"
      subtitle="Write rows into Postgres, then click 'Delete & Recreate Container' to see where data survives and where it vanishes."
      badge="Lab 04 · Storage & Persistence"
      onReset={() => switchMode(mode)}
    >
      {/* Storage Mode Selector Pills */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mb-4">
        {(['ephemeral', 'volume', 'bind'] as StorageMode[]).map((m) => {
          const active = mode === m;
          return (
            <button
              key={m}
              type="button"
              onClick={() => switchMode(m)}
              className={`rounded-xl border px-3.5 py-2.5 text-left transition cursor-pointer ${
                active
                  ? m === 'ephemeral'
                    ? 'border-amber-500 bg-amber-500/12 ring-2 ring-amber-500/20'
                    : m === 'volume'
                      ? 'border-emerald-500 bg-emerald-500/12 ring-2 ring-emerald-500/20'
                      : 'border-sky-500 bg-sky-500/12 ring-2 ring-sky-500/20'
                  : 'border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-zinc-300 dark:hover:border-slate-700'
              }`}
            >
              <div className="text-xs font-bold text-slate-900 dark:text-white">
                {MODE_META[m].label}
              </div>
              <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                {m === 'ephemeral'
                  ? 'No mount — data dies on rm'
                  : m === 'volume'
                    ? 'Docker-managed host storage'
                    : 'Direct host folder mirror'}
              </div>
            </button>
          );
        })}
      </div>

      {/* Live Docker CLI bar + Action Controls */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3">
        <code className="font-mono text-[11.5px] text-sky-700 dark:text-sky-300 bg-sky-500/8 px-2.5 py-1.5 rounded-lg break-all">
          $ {meta.flag}
        </code>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => insertRow('app')}
            disabled={recreatePhase !== 'steady'}
            className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 disabled:opacity-50 px-3 py-1.5 text-xs font-bold text-white transition cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            Insert Row
          </button>
          {mode === 'bind' && (
            <button
              type="button"
              onClick={() => insertRow('host')}
              disabled={recreatePhase !== 'steady'}
              className="inline-flex items-center gap-1.5 rounded-lg border border-sky-300 dark:border-sky-700 bg-sky-50 dark:bg-sky-950/50 hover:bg-sky-100 dark:hover:bg-sky-900/60 px-3 py-1.5 text-xs font-bold text-sky-700 dark:text-sky-300 transition cursor-pointer"
            >
              <FolderSync className="h-3.5 w-3.5" />
              Edit on Host
            </button>
          )}
          <button
            type="button"
            onClick={recreateContainer}
            disabled={recreatePhase !== 'steady'}
            className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 disabled:opacity-50 px-3 py-1.5 text-xs font-bold text-white shadow-xs transition cursor-pointer"
          >
            {recreatePhase === 'steady' ? (
              <Trash2 className="h-3.5 w-3.5" />
            ) : (
              <RefreshCw className="h-3.5 w-3.5 animate-spin" />
            )}
            Delete &amp; Recreate Container
          </button>
        </div>
      </div>

      {/* Main Visual Diagram: Container <-> Mount Pipe <-> Host Machine Disk */}
      <div className="grid grid-cols-1 lg:grid-cols-11 gap-3 items-stretch">
        {/* Container Sandbox */}
        <motion.div
          animate={
            recreatePhase === 'destroying'
              ? { scale: 0.94, opacity: 0.35, x: [-3, 3, -3, 0] }
              : recreatePhase === 'spawning'
                ? { scale: [0.92, 1.02, 1], opacity: 1 }
                : { scale: 1, opacity: 1 }
          }
          transition={{ duration: 0.4 }}
          className={`lg:col-span-5 rounded-2xl border p-4 flex flex-col justify-between transition-colors ${
            recreatePhase === 'destroying'
              ? 'border-rose-500 bg-rose-50/70 dark:bg-rose-950/30'
              : 'border-sky-300 dark:border-sky-700/70 bg-white dark:bg-slate-900'
          }`}
        >
          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-sky-500/15 text-sky-600 dark:text-sky-400">
                  <Database className="h-4 w-4" />
                </span>
                <div>
                  <div className="text-xs font-bold text-slate-900 dark:text-white">
                    Postgres Container
                  </div>
                  <div className="font-mono text-[10.5px] text-slate-500 dark:text-slate-400">
                    ID: <span className="font-bold text-sky-600 dark:text-sky-400">{containerId}</span>
                  </div>
                </div>
              </div>
              <span
                className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-bold ${
                  recreatePhase === 'destroying'
                    ? 'bg-rose-500/20 text-rose-700 dark:text-rose-300'
                    : recreatePhase === 'spawning'
                      ? 'bg-amber-500/20 text-amber-700 dark:text-amber-300'
                      : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                }`}
              >
                {recreatePhase === 'destroying'
                  ? 'DELETING...'
                  : recreatePhase === 'spawning'
                    ? 'RECREATING...'
                    : 'RUNNING'}
              </span>
            </div>

            <div className="rounded-xl border border-dashed border-zinc-300 dark:border-slate-700 bg-zinc-50/80 dark:bg-slate-950/60 p-3">
              <div className="flex items-center justify-between mb-2">
                <span className="font-mono text-[10.5px] font-bold text-slate-700 dark:text-slate-300">
                  /var/lib/postgresql/data
                </span>
                <span className="font-mono text-[9.5px] px-1.5 py-0.5 rounded bg-zinc-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                  {mode === 'ephemeral' ? 'Inside Container R/W' : 'Mounted → Host'}
                </span>
              </div>

              {mode === 'ephemeral' ? (
                <div className="space-y-1.5 min-h-[116px]">
                  <AnimatePresence>
                    {containerRows.length === 0 ? (
                      <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="h-[116px] flex flex-col items-center justify-center text-center text-xs text-rose-600 dark:text-rose-400 font-medium"
                      >
                        <AlertTriangle className="h-5 w-5 mb-1" />
                        Empty table — old writable layer was destroyed!
                      </motion.div>
                    ) : (
                      containerRows.map((r) => (
                        <motion.div
                          key={r.id}
                          initial={{ opacity: 0, y: -4 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, scale: 0.85 }}
                          className="flex items-center justify-between rounded-lg border border-amber-200 dark:border-amber-800/60 bg-amber-50/80 dark:bg-amber-950/30 px-2.5 py-1.5 font-mono text-[11px]"
                        >
                          <span className="text-slate-800 dark:text-slate-200">
                            #{r.id} · {r.customer}
                          </span>
                          <span className="font-bold text-amber-700 dark:text-amber-300">
                            {r.amount}
                          </span>
                        </motion.div>
                      ))
                    )}
                  </AnimatePresence>
                </div>
              ) : (
                <div className="min-h-[116px] flex flex-col items-center justify-center text-center px-2">
                  <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                    Writes bypass the ephemeral container layer!
                  </div>
                  <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                    Postgres reads &amp; writes{' '}
                    <strong className="text-slate-800 dark:text-slate-200">
                      {visibleRows.length} row{visibleRows.length === 1 ? '' : 's'}
                    </strong>{' '}
                    directly through the mount point onto the Host Disk →
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="mt-3 text-[11px] text-slate-500 dark:text-slate-400">
            Notice the Container ID changes on every recreate — containers are designed to be disposable!
          </div>
        </motion.div>

        {/* Center Mount Pipe SVG */}
        <div className="lg:col-span-1 flex items-center justify-center py-2">
          <div className="flex lg:flex-col items-center justify-center gap-1.5">
            {mode === 'ephemeral' ? (
              <div className="rounded-lg border border-dashed border-amber-400/70 bg-amber-50 dark:bg-amber-950/30 px-2 py-1 text-center font-mono text-[9.5px] font-bold text-amber-700 dark:text-amber-300">
                NO MOUNT
              </div>
            ) : (
              <>
                <svg
                  className="w-16 h-8 lg:w-10 lg:h-24"
                  viewBox="0 0 40 80"
                  fill="none"
                >
                  <line
                    x1="20"
                    y1="6"
                    x2="20"
                    y2="74"
                    stroke={mode === 'volume' ? '#10b981' : '#0284c7'}
                    strokeWidth="3"
                    strokeDasharray="6 5"
                    className="animate-dash-flow"
                  />
                  {pulseWrite && (
                    <motion.circle
                      cx="20"
                      r="5"
                      fill={mode === 'volume' ? '#10b981' : '#0ea5e9'}
                      initial={{ cy: 10 }}
                      animate={{ cy: 70 }}
                      transition={{ duration: 0.45 }}
                    />
                  )}
                </svg>
                <span
                  className={`rounded-md px-1.5 py-0.5 font-mono text-[9.5px] font-bold text-center ${
                    mode === 'volume'
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                      : 'bg-sky-500/15 text-sky-700 dark:text-sky-300'
                  }`}
                >
                  {mode === 'volume' ? 'VOL →' : '⇄ BIND'}
                </span>
              </>
            )}
          </div>
        </div>

        {/* Host Machine Disk */}
        <div
          className={`lg:col-span-5 rounded-2xl border p-4 flex flex-col justify-between ${
            mode === 'ephemeral'
              ? 'border-zinc-200 dark:border-slate-800 bg-zinc-50/80 dark:bg-slate-900/50'
              : 'border-emerald-300 dark:border-emerald-700/70 bg-white dark:bg-slate-900'
          }`}
        >
          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <span
                  className={`flex h-7 w-7 items-center justify-center rounded-lg ${
                    mode === 'ephemeral'
                      ? 'bg-zinc-200 dark:bg-slate-800 text-slate-500'
                      : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                  }`}
                >
                  <HardDrive className="h-4 w-4" />
                </span>
                <div>
                  <div className="text-xs font-bold text-slate-900 dark:text-white">
                    Host Machine Storage (Persistent)
                  </div>
                  <div className="font-mono text-[10px] text-slate-500 dark:text-slate-400 truncate max-w-[230px]">
                    {meta.hostPath}
                  </div>
                </div>
              </div>
              <span className="rounded-full bg-zinc-100 dark:bg-slate-800 px-2 py-0.5 font-mono text-[10px] font-bold text-slate-600 dark:text-slate-300">
                OUTSIDE CONTAINER
              </span>
            </div>

            <div className="rounded-xl border border-zinc-200 dark:border-slate-800 bg-zinc-50/70 dark:bg-slate-950/60 p-3 min-h-[144px]">
              {mode === 'ephemeral' ? (
                <div className="h-[120px] flex flex-col items-center justify-center text-center px-3 text-xs text-slate-500 dark:text-slate-400">
                  No host volume attached.
                  <span className="mt-1 text-[11px]">
                    Switch to <strong>Named Volume</strong> or <strong>Bind Mount</strong> to persist data safely on the host disk.
                  </span>
                </div>
              ) : (
                <div className="space-y-1.5">
                  <AnimatePresence>
                    {hostRows.map((r) => (
                      <motion.div
                        key={r.id}
                        initial={{ opacity: 0, x: -8 }}
                        animate={{ opacity: 1, x: 0 }}
                        className="flex items-center justify-between rounded-lg border border-emerald-200 dark:border-emerald-800/60 bg-emerald-50/75 dark:bg-emerald-950/30 px-2.5 py-1.5 font-mono text-[11px]"
                      >
                        <div className="flex items-center gap-1.5">
                          <span className="text-slate-800 dark:text-slate-200">
                            #{r.id} · {r.customer}
                          </span>
                          {r.source === 'host' && (
                            <span className="rounded bg-sky-500/20 px-1 py-0.5 text-[9px] font-bold text-sky-700 dark:text-sky-300">
                              FROM HOST
                            </span>
                          )}
                        </div>
                        <span className="font-bold text-emerald-700 dark:text-emerald-300">
                          {r.amount}
                        </span>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </div>
              )}
            </div>
          </div>

          <div className="mt-3 text-[11px] text-slate-500 dark:text-slate-400">
            <strong>Best for:</strong> {meta.bestFor}
          </div>
        </div>
      </div>

      {/* Outcome Banner */}
      <AnimatePresence>
        {outcome !== 'none' && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className={`mt-4 rounded-xl border p-3.5 flex items-start gap-2.5 text-xs ${
              outcome === 'lost'
                ? 'border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-rose-900 dark:text-rose-200'
                : 'border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200'
            }`}
          >
            {outcome === 'lost' ? (
              <AlertTriangle className="h-4 w-4 text-rose-500 shrink-0 mt-0.5" />
            ) : (
              <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
            )}
            <div>
              {outcome === 'lost' ? (
                <>
                  <strong>DATA LOST!</strong> When the old container was deleted, its writable
                  OverlayFS layer vanished forever. The brand-new container{' '}
                  <code className="font-mono font-bold">#{containerId}</code> booted completely empty!
                </>
              ) : (
                <>
                  <strong>DATA SURVIVED! ({hostRows.length} rows intact)</strong> Container{' '}
                  <code className="font-mono font-bold">#{containerId}</code> mounted the existing{' '}
                  {mode === 'volume' ? 'Named Volume (pgdata)' : 'Host Bind Mount (./local-data)'} and
                  instantly recovered every row with zero data loss.
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </InteractiveLab>
  );
}
