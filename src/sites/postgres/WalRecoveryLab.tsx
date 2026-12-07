import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CheckCircle2,
  Cpu,
  Database,
  FileText,
  Flame,
  HardDrive,
  Plus,
  Power,
  RefreshCw,
  Save,
  ShieldCheck,
} from 'lucide-react';
import { InteractiveLab } from '../../components/LearningBlocks';

interface WalRecord {
  id: number;
  lsn: string;
  account: 'Maya' | 'Liam';
  delta: number;
  newBalance: number;
  checkpointed: boolean;
}

interface PageState {
  maya: number;
  liam: number;
  mayaDirty: boolean;
  liamDirty: boolean;
}

const TX_SEQUENCE: { account: 'Maya' | 'Liam'; delta: number }[] = [
  { account: 'Maya', delta: 100 },
  { account: 'Liam', delta: 75 },
  { account: 'Maya', delta: -50 },
  { account: 'Liam', delta: 120 },
  { account: 'Maya', delta: 200 },
];

export function WalRecoveryLab() {
  const [status, setStatus] = useState<'online' | 'crashed' | 'recovering' | 'recovered'>('online');
  const [ram, setRam] = useState<PageState | null>({
    maya: 500,
    liam: 300,
    mayaDirty: false,
    liamDirty: false,
  });
  const [diskData, setDiskData] = useState<{ maya: number; liam: number }>({
    maya: 500,
    liam: 300,
  });
  const [wal, setWal] = useState<WalRecord[]>([]);
  const [txIndex, setTxIndex] = useState(0);
  const [replayingId, setReplayingId] = useState<number | null>(null);
  const [pulseTarget, setPulseTarget] = useState<'commit' | 'checkpoint' | 'replay' | null>(null);
  const [log, setLog] = useState<string[]>([
    'Cluster ONLINE. Shared Buffers (RAM) and Data Files (Disk) both show Maya=$500, Liam=$300.',
  ]);

  const timersRef = useRef<number[]>([]);

  const clearTimers = () => {
    for (const t of timersRef.current) {
      window.clearTimeout(t);
    }
    timersRef.current = [];
  };

  useEffect(() => {
    return () => clearTimers();
  }, []);

  const appendLog = (entry: string) => {
    setLog((prev) => [entry, ...prev].slice(0, 6));
  };

  const triggerPulse = (kind: 'commit' | 'checkpoint' | 'replay') => {
    setPulseTarget(kind);
    const t = window.setTimeout(() => setPulseTarget(null), 650);
    timersRef.current.push(t);
  };

  const handleCommit = () => {
    if (status === 'crashed' || status === 'recovering') return;
    const currentRam = ram ?? {
      maya: diskData.maya,
      liam: diskData.liam,
      mayaDirty: false,
      liamDirty: false,
    };

    const nextOp = TX_SEQUENCE[txIndex % TX_SEQUENCE.length];
    const nextId = wal.length + 1;
    const lsnHex = (0x1a00 + nextId * 0x40).toString(16).toUpperCase();
    const lsn = `0/${lsnHex}`;

    const nextMaya =
      nextOp.account === 'Maya' ? currentRam.maya + nextOp.delta : currentRam.maya;
    const nextLiam =
      nextOp.account === 'Liam' ? currentRam.liam + nextOp.delta : currentRam.liam;

    const record: WalRecord = {
      id: nextId,
      lsn,
      account: nextOp.account,
      delta: nextOp.delta,
      newBalance: nextOp.account === 'Maya' ? nextMaya : nextLiam,
      checkpointed: false,
    };

    setStatus('online');
    setRam({
      maya: nextMaya,
      liam: nextLiam,
      mayaDirty: currentRam.mayaDirty || nextOp.account === 'Maya',
      liamDirty: currentRam.liamDirty || nextOp.account === 'Liam',
    });
    setWal((prev) => [...prev, record]);
    setTxIndex((i) => i + 1);
    triggerPulse('commit');

    const sign = nextOp.delta >= 0 ? '+' : '';
    appendLog(
      `COMMIT OK (0.7ms): ${nextOp.account} ${sign}$${nextOp.delta} → written to RAM (DIRTY) & fsynced sequentially to WAL LSN ${lsn}. Data File NOT touched yet!`,
    );
  };

  const handleCheckpoint = () => {
    if (status === 'crashed' || status === 'recovering' || !ram) return;
    setDiskData({ maya: ram.maya, liam: ram.liam });
    setRam({ ...ram, mayaDirty: false, liamDirty: false });
    setWal((prev) => prev.map((r) => ({ ...r, checkpointed: true })));
    triggerPulse('checkpoint');
    appendLog(
      `CHECKPOINT complete: flushed dirty RAM pages to Data Files (Maya=$${ram.maya}, Liam=$${ram.liam}) and recorded Redo Pointer in pg_control.`,
    );
  };

  const handleCrash = () => {
    if (status === 'recovering') return;
    clearTimers();
    setStatus('crashed');
    setRam(null);
    setReplayingId(null);
    appendLog(
      '⚡ SUDDEN POWER CRASH! Shared Buffers (RAM) wiped completely! Data Files on disk are stale, but pg_wal safely survived on disk.',
    );
  };

  const handleRecover = () => {
    if (status !== 'crashed') return;
    clearTimers();
    setStatus('recovering');

    const uncheckpointed = wal.filter((r) => !r.checkpointed);
    let runningMaya = diskData.maya;
    let runningLiam = diskData.liam;

    // Seed RAM from last persisted Data Files
    setRam({
      maya: runningMaya,
      liam: runningLiam,
      mayaDirty: false,
      liamDirty: false,
    });

    if (uncheckpointed.length === 0) {
      const doneTimer = window.setTimeout(() => {
        setStatus('recovered');
        appendLog(
          'Postgres restarted: last checkpoint already matched WAL end. Cluster ONLINE with 0 data loss!',
        );
      }, 600);
      timersRef.current.push(doneTimer);
      return;
    }

    appendLog(
      `Restarting Postgres: found ${uncheckpointed.length} committed WAL record(s) after last CHECKPOINT. Replaying sequentially...`,
    );

    uncheckpointed.forEach((rec, index) => {
      const timer = window.setTimeout(() => {
        setReplayingId(rec.id);
        triggerPulse('replay');
        if (rec.account === 'Maya') {
          runningMaya = rec.newBalance;
        } else {
          runningLiam = rec.newBalance;
        }
        const snapMaya = runningMaya;
        const snapLiam = runningLiam;
        setRam({
          maya: snapMaya,
          liam: snapLiam,
          mayaDirty: snapMaya !== diskData.maya,
          liamDirty: snapLiam !== diskData.liam,
        });
        appendLog(
          `Replayed WAL LSN ${rec.lsn}: restored ${rec.account} = $${rec.newBalance} into Shared Buffers.`,
        );

        if (index === uncheckpointed.length - 1) {
          const finishTimer = window.setTimeout(() => {
            setReplayingId(null);
            setDiskData({ maya: snapMaya, liam: snapLiam });
            setRam({
              maya: snapMaya,
              liam: snapLiam,
              mayaDirty: false,
              liamDirty: false,
            });
            setWal((prev) => prev.map((r) => ({ ...r, checkpointed: true })));
            setStatus('recovered');
            appendLog(
              `✓ RECOVERY COMPLETE! All ${uncheckpointed.length} committed transaction(s) restored with ZERO data loss. End-of-recovery checkpoint flushed.`,
            );
          }, 700);
          timersRef.current.push(finishTimer);
        }
      }, (index + 1) * 780);
      timersRef.current.push(timer);
    });
  };

  const handleReset = () => {
    clearTimers();
    setStatus('online');
    setRam({ maya: 500, liam: 300, mayaDirty: false, liamDirty: false });
    setDiskData({ maya: 500, liam: 300 });
    setWal([]);
    setTxIndex(0);
    setReplayingId(null);
    setPulseTarget(null);
    setLog([
      'Reset lab. Click COMMIT Transaction 2–3 times, then click Simulate Sudden Power Crash!',
    ]);
  };

  const uncheckpointedCount = wal.filter((r) => !r.checkpointed).length;
  const hasDirtyPages = Boolean(ram && (ram.mayaDirty || ram.liamDirty));

  return (
    <InteractiveLab
      title="WAL & Power-Crash Recovery Animator"
      subtitle="Commit transactions, pull the power plug while pages are still dirty in RAM, then watch WAL Replay recover every single commit"
      badge="Lab 4 · Durability & WAL"
      onReset={handleReset}
    >
      <div className="space-y-5">
        {/* Control Bar */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCommit}
            disabled={status === 'crashed' || status === 'recovering'}
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-45 text-white px-3.5 py-2 text-xs font-bold shadow-xs transition cursor-pointer disabled:cursor-not-allowed"
          >
            <Plus className="h-3.5 w-3.5" />
            COMMIT Transaction
          </button>

          <button
            type="button"
            onClick={handleCheckpoint}
            disabled={status === 'crashed' || status === 'recovering' || !hasDirtyPages}
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/12 hover:bg-emerald-500/20 disabled:opacity-45 text-emerald-700 dark:text-emerald-300 px-3.5 py-2 text-xs font-bold transition cursor-pointer disabled:cursor-not-allowed"
          >
            <Save className="h-3.5 w-3.5" />
            Run CHECKPOINT
          </button>

          <button
            type="button"
            onClick={handleCrash}
            disabled={status === 'crashed' || status === 'recovering'}
            className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-45 text-white px-3.5 py-2 text-xs font-bold shadow-xs transition cursor-pointer disabled:cursor-not-allowed"
          >
            <Flame className="h-3.5 w-3.5" />
            Simulate Sudden Power Crash!
          </button>

          <button
            type="button"
            onClick={handleRecover}
            disabled={status !== 'crashed'}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold transition cursor-pointer disabled:cursor-not-allowed ${
              status === 'crashed'
                ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-md animate-pulse'
                : 'border border-zinc-200 dark:border-slate-700 bg-zinc-100 dark:bg-slate-800 text-slate-400'
            }`}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${status === 'recovering' ? 'animate-spin' : ''}`} />
            Restart Postgres (WAL Replay)
          </button>
        </div>

        {/* Status Banner */}
        <div
          className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-bold ${
            status === 'crashed'
              ? 'border-rose-500/50 bg-rose-500/12 text-rose-800 dark:text-rose-200'
              : status === 'recovering'
                ? 'border-amber-500/50 bg-amber-500/12 text-amber-800 dark:text-amber-200'
                : status === 'recovered'
                  ? 'border-emerald-500/50 bg-emerald-500/12 text-emerald-800 dark:text-emerald-200'
                  : 'border-blue-500/35 bg-blue-500/8 text-blue-800 dark:text-blue-200'
          }`}
        >
          <span className="flex items-center gap-2">
            {status === 'crashed' ? (
              <Power className="h-4 w-4 text-rose-500" />
            ) : status === 'recovered' ? (
              <ShieldCheck className="h-4 w-4 text-emerald-500" />
            ) : (
              <CheckCircle2 className="h-4 w-4 text-blue-500" />
            )}
            {status === 'crashed'
              ? 'POWER OUTAGE — RAM WIPED! Click "Restart Postgres (WAL Replay)" to recover.'
              : status === 'recovering'
                ? 'CRASH RECOVERY IN PROGRESS — Replaying committed LSNs from pg_wal...'
                : status === 'recovered'
                  ? 'RECOVERED — Every committed transaction survived the power failure!'
                  : `POSTGRES ONLINE — ${uncheckpointedCount} committed WAL record(s) ahead of Data Files`}
          </span>
          <span className="font-mono text-[11px] opacity-80">
            synchronous_commit = on
          </span>
        </div>

        {/* 4-Zone Architecture Diagram */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
          {/* Zone 1: Client */}
          <div className="rounded-2xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-950/90 p-3.5 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <Cpu className="h-4 w-4 text-blue-500" />
                  1. Client App
                </span>
                <span className="font-mono text-[10px] text-slate-400">ACID</span>
              </div>
              <p className="text-[11.5px] text-slate-600 dark:text-slate-400 leading-relaxed mb-3">
                Receives <code className="font-mono font-bold text-emerald-600 dark:text-emerald-400">COMMIT OK</code> the
                instant the sequential WAL append hits disk (~0.7 ms).
              </p>
            </div>
            <div className="rounded-xl border border-zinc-200 dark:border-slate-800 bg-zinc-50 dark:bg-slate-900 p-2.5 font-mono text-[11px]">
              <div className="text-slate-500 dark:text-slate-400 text-[10px]">
                Committed Txs Acked:
              </div>
              <div className="text-lg font-extrabold text-slate-900 dark:text-white">
                {wal.length}
              </div>
              <div className="text-[10px] text-emerald-600 dark:text-emerald-400 mt-0.5">
                {wal.length > 0
                  ? `Latest: ${wal[wal.length - 1].account} = $${wal[wal.length - 1].newBalance}`
                  : 'Waiting for first write'}
              </div>
            </div>
          </div>

          {/* Zone 2: Shared Buffers (RAM) */}
          <motion.div
            animate={
              status === 'crashed'
                ? { x: [-4, 4, -3, 3, 0] }
                : pulseTarget === 'commit' || pulseTarget === 'replay'
                  ? { scale: [1, 1.02, 1] }
                  : {}
            }
            transition={{ duration: 0.3 }}
            className={`rounded-2xl border p-3.5 flex flex-col justify-between transition-colors ${
              status === 'crashed'
                ? 'border-rose-500 bg-rose-500/10 dark:bg-rose-950/35'
                : hasDirtyPages
                  ? 'border-amber-500/60 bg-amber-500/6 dark:bg-amber-950/20'
                  : 'border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-950/90'
            }`}
          >
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <Database className="h-4 w-4 text-sky-500" />
                  2. Shared Buffers
                </span>
                <span
                  className={`font-mono text-[9.5px] font-bold px-1.5 py-0.5 rounded ${
                    status === 'crashed'
                      ? 'bg-rose-500/20 text-rose-700 dark:text-rose-300'
                      : 'bg-sky-500/15 text-sky-700 dark:text-sky-300'
                  }`}
                >
                  {status === 'crashed' ? 'WIPED' : 'RAM · VOLATILE'}
                </span>
              </div>

              {ram === null ? (
                <div className="rounded-xl border border-dashed border-rose-500/50 bg-rose-950/10 dark:bg-rose-950/40 p-4 text-center my-2">
                  <div className="font-mono text-xs font-extrabold text-rose-600 dark:text-rose-400">
                    0x00000000
                  </div>
                  <div className="text-[11px] text-rose-700 dark:text-rose-300 mt-1">
                    Power lost — all dirty RAM pages vanished!
                  </div>
                </div>
              ) : (
                <div className="space-y-2 my-2">
                  <div className="flex items-center justify-between rounded-xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 font-mono text-xs">
                    <span className="text-slate-700 dark:text-slate-200">
                      Pg#1 Maya: <strong>${ram.maya}</strong>
                    </span>
                    <span
                      className={`text-[9.5px] font-bold px-1.5 py-0.5 rounded ${
                        ram.mayaDirty
                          ? 'bg-amber-500/20 text-amber-700 dark:text-amber-300'
                          : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                      }`}
                    >
                      {ram.mayaDirty ? 'DIRTY' : 'CLEAN'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between rounded-xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 font-mono text-xs">
                    <span className="text-slate-700 dark:text-slate-200">
                      Pg#2 Liam: <strong>${ram.liam}</strong>
                    </span>
                    <span
                      className={`text-[9.5px] font-bold px-1.5 py-0.5 rounded ${
                        ram.liamDirty
                          ? 'bg-amber-500/20 text-amber-700 dark:text-amber-300'
                          : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                      }`}
                    >
                      {ram.liamDirty ? 'DIRTY' : 'CLEAN'}
                    </span>
                  </div>
                </div>
              )}
            </div>
            <div className="text-[10.5px] text-slate-500 dark:text-slate-400">
              Fast in-memory page mutations; flushed lazily later.
            </div>
          </motion.div>

          {/* Zone 3: WAL Sequential Disk Log */}
          <motion.div
            animate={pulseTarget === 'commit' ? { scale: [1, 1.02, 1] } : {}}
            className="rounded-2xl border border-blue-500/40 bg-blue-500/5 dark:bg-blue-950/20 p-3.5 flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <FileText className="h-4 w-4 text-blue-500" />
                  3. WAL (pg_wal)
                </span>
                <span className="font-mono text-[9.5px] font-bold px-1.5 py-0.5 rounded bg-blue-500/15 text-blue-700 dark:text-blue-300">
                  SEQ DISK · SAFE
                </span>
              </div>

              <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1 my-1">
                {wal.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-zinc-300 dark:border-slate-700 p-3 text-center font-mono text-[11px] text-slate-400">
                    No WAL entries yet
                  </div>
                ) : (
                  <AnimatePresence initial={false}>
                    {wal.map((rec) => {
                      const isReplaying = replayingId === rec.id;
                      return (
                        <motion.div
                          key={rec.id}
                          initial={{ opacity: 0, x: -8 }}
                          animate={{ opacity: 1, x: 0 }}
                          className={`flex items-center justify-between gap-1.5 rounded-lg border px-2.5 py-1.5 font-mono text-[10.5px] ${
                            isReplaying
                              ? 'border-emerald-500 bg-emerald-500/20 text-emerald-900 dark:text-emerald-100 ring-2 ring-emerald-500/30'
                              : rec.checkpointed
                                ? 'border-zinc-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/70 text-slate-500 dark:text-slate-400'
                                : 'border-blue-500/45 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100'
                          }`}
                        >
                          <span className="font-bold text-blue-600 dark:text-blue-400">
                            {rec.lsn}
                          </span>
                          <span>
                            {rec.account}→${rec.newBalance}
                          </span>
                          <span className="text-[9px] uppercase font-bold">
                            {isReplaying ? 'REPLAY' : rec.checkpointed ? 'CKPT' : 'FSYNC'}
                          </span>
                        </motion.div>
                      );
                    })}
                  </AnimatePresence>
                )}
              </div>
            </div>
            <div className="text-[10.5px] text-slate-500 dark:text-slate-400 mt-1">
              Append-only log survives power crashes intact!
            </div>
          </motion.div>

          {/* Zone 4: Data Files (Heap Pages on Disk) */}
          <motion.div
            animate={pulseTarget === 'checkpoint' ? { scale: [1, 1.02, 1] } : {}}
            className="rounded-2xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-950/90 p-3.5 flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <HardDrive className="h-4 w-4 text-violet-500" />
                  4. Data Files
                </span>
                <span className="font-mono text-[9.5px] font-bold px-1.5 py-0.5 rounded bg-violet-500/15 text-violet-700 dark:text-violet-300">
                  HEAP ON DISK
                </span>
              </div>

              <div className="space-y-2 my-2">
                <div className="flex items-center justify-between rounded-xl border border-zinc-200 dark:border-slate-800 bg-zinc-50 dark:bg-slate-900 px-3 py-2 font-mono text-xs">
                  <span className="text-slate-700 dark:text-slate-200">
                    Pg#1 Maya: <strong>${diskData.maya}</strong>
                  </span>
                  {uncheckpointedCount > 0 &&
                  wal.some((w) => !w.checkpointed && w.account === 'Maya') ? (
                    <span className="text-[9.5px] font-bold px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-700 dark:text-amber-300">
                      STALE
                    </span>
                  ) : (
                    <span className="text-[9.5px] font-bold px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                      SYNCED
                    </span>
                  )}
                </div>
                <div className="flex items-center justify-between rounded-xl border border-zinc-200 dark:border-slate-800 bg-zinc-50 dark:bg-slate-900 px-3 py-2 font-mono text-xs">
                  <span className="text-slate-700 dark:text-slate-200">
                    Pg#2 Liam: <strong>${diskData.liam}</strong>
                  </span>
                  {uncheckpointedCount > 0 &&
                  wal.some((w) => !w.checkpointed && w.account === 'Liam') ? (
                    <span className="text-[9.5px] font-bold px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-700 dark:text-amber-300">
                      STALE
                    </span>
                  ) : (
                    <span className="text-[9.5px] font-bold px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                      SYNCED
                    </span>
                  )}
                </div>
              </div>
            </div>
            <div className="text-[10.5px] text-slate-500 dark:text-slate-400">
              Random-access heap files updated in batches during Checkpoints.
            </div>
          </motion.div>
        </div>

        {/* Live Timeline Log */}
        <div className="rounded-xl border border-slate-800 bg-[#0d1117] p-3.5 font-mono text-[11.5px] space-y-1.5">
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
            PostgreSQL Engine Log
          </div>
          {log.map((line, i) => (
            <div
              key={`${line}-${i}`}
              className={
                i === 0 ? 'text-emerald-300 font-semibold' : 'text-slate-400 opacity-80'
              }
            >
              <span className="text-slate-600 mr-2">&gt;</span>
              {line}
            </div>
          ))}
        </div>
      </div>
    </InteractiveLab>
  );
}
