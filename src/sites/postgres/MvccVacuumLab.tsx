import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  Eye,
  EyeOff,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { InteractiveLab } from '../../components/LearningBlocks';

interface HeapTuple {
  slot: number; // 1-based line pointer inside Page 0 -> ctid (0, slot)
  rowId: number;
  name: string;
  balance: number;
  xmin: number;
  xmax: number; // 0 means still live
  status: 'LIVE' | 'DEAD';
}

const NAMES_POOL = ['Maya', 'Liam', 'Sara', 'Noah', 'Priya', 'Owen', 'Zoe', 'Kai'];

const INITIAL_TUPLES: HeapTuple[] = [
  { slot: 1, rowId: 1, name: 'Maya', balance: 500, xmin: 101, xmax: 0, status: 'LIVE' },
  { slot: 2, rowId: 2, name: 'Liam', balance: 300, xmin: 102, xmax: 0, status: 'LIVE' },
];

const MAX_SLOTS = 12;

export function MvccVacuumLab() {
  const [tuples, setTuples] = useState<HeapTuple[]>(INITIAL_TUPLES);
  const [nextTx, setNextTx] = useState<number>(103);
  const [nextRowId, setNextRowId] = useState<number>(3);
  const [selectedSlot, setSelectedSlot] = useState<number | null>(1);
  const [snapshotTx, setSnapshotTx] = useState<number | null>(null);
  const [lastEvent, setLastEvent] = useState<string>(
    'Page 0 holds 2 LIVE tuples. Try clicking UPDATE Row — notice Postgres NEVER overwrites in place!',
  );

  const liveTuples = tuples.filter((t) => t.status === 'LIVE');
  const deadTuples = tuples.filter((t) => t.status === 'DEAD');

  // Is a tuple visible to the open concurrent snapshot reader?
  const isVisibleToSnapshot = (t: HeapTuple, snapTx: number): boolean => {
    const createdBefore = t.xmin <= snapTx;
    const stillAliveAtSnap = t.xmax === 0 || t.xmax > snapTx;
    return createdBefore && stillAliveAtSnap;
  };

  // A dead tuple is pinned if an active snapshot still sees it (xmax > snapshotTx)
  const isPinnedBySnapshot = (t: HeapTuple): boolean => {
    if (snapshotTx === null || t.status !== 'DEAD') return false;
    return t.xmax > snapshotTx;
  };

  const bloatPct =
    tuples.length === 0 ? 0 : Math.round((deadTuples.length / tuples.length) * 100);

  const findNextFreeSlot = (current: HeapTuple[]): number | null => {
    const used = new Set(current.map((t) => t.slot));
    for (let s = 1; s <= MAX_SLOTS; s++) {
      if (!used.has(s)) return s;
    }
    return null;
  };

  const getTargetLiveTuple = (): HeapTuple | undefined => {
    if (selectedSlot !== null) {
      const match = tuples.find((t) => t.slot === selectedSlot && t.status === 'LIVE');
      if (match) return match;
    }
    return liveTuples[0];
  };

  const handleInsert = () => {
    const freeSlot = findNextFreeSlot(tuples);
    if (freeSlot === null) {
      setLastEvent(
        '8 KB Page 0 is full (12/12 slots used)! Run VACUUM to reclaim DEAD tuple slots before inserting more rows.',
      );
      return;
    }
    const tx = nextTx;
    const name = NAMES_POOL[(nextRowId - 1) % NAMES_POOL.length];
    const newTuple: HeapTuple = {
      slot: freeSlot,
      rowId: nextRowId,
      name,
      balance: 200 + (nextRowId % 5) * 100,
      xmin: tx,
      xmax: 0,
      status: 'LIVE',
    };
    const nextList = [...tuples, newTuple].sort((a, b) => a.slot - b.slot);
    setTuples(nextList);
    setNextTx(tx + 1);
    setNextRowId(nextRowId + 1);
    setSelectedSlot(freeSlot);
    setLastEvent(
      `tx ${tx} INSERTED ${name} ($${newTuple.balance}) at ctid=(0,${freeSlot}) with xmin=${tx}, xmax=0.`,
    );
  };

  const handleUpdate = () => {
    const target = getTargetLiveTuple();
    if (!target) {
      setLastEvent('No LIVE rows left to update! Click INSERT Row first.');
      return;
    }
    const freeSlot = findNextFreeSlot(tuples);
    if (freeSlot === null) {
      setLastEvent(
        'Page 0 has no free slot for the new row version! Run VACUUM to clear DEAD tuples first.',
      );
      return;
    }
    const tx = nextTx;
    const newBalance = target.balance + 50;
    const updated = tuples.map((t) =>
      t.slot === target.slot ? { ...t, xmax: tx, status: 'DEAD' as const } : t,
    );
    const replacement: HeapTuple = {
      slot: freeSlot,
      rowId: target.rowId,
      name: target.name,
      balance: newBalance,
      xmin: tx,
      xmax: 0,
      status: 'LIVE',
    };
    setTuples([...updated, replacement].sort((a, b) => a.slot - b.slot));
    setNextTx(tx + 1);
    setSelectedSlot(freeSlot);
    setLastEvent(
      `tx ${tx} UPDATED ${target.name} → $${newBalance}: marked old ctid=(0,${target.slot}) DEAD (xmax=${tx}) and wrote a brand-new tuple at ctid=(0,${freeSlot}) (xmin=${tx})!`,
    );
  };

  const handleDelete = () => {
    const target = getTargetLiveTuple();
    if (!target) {
      setLastEvent('No LIVE rows left to delete.');
      return;
    }
    const tx = nextTx;
    setTuples((prev) =>
      prev.map((t) =>
        t.slot === target.slot ? { ...t, xmax: tx, status: 'DEAD' as const } : t,
      ),
    );
    setNextTx(tx + 1);
    setLastEvent(
      `tx ${tx} DELETED ${target.name} at ctid=(0,${target.slot}): bytes stay on disk with xmax=${tx} until VACUUM runs!`,
    );
  };

  const handleToggleSnapshot = () => {
    if (snapshotTx === null) {
      const snap = nextTx - 1;
      setSnapshotTx(snap);
      setLastEvent(
        `Opened Concurrent Snapshot Reader at tx=${snap}. Try clicking UPDATE or DELETE now — this reader still sees the exact snapshot at tx=${snap} without locking writers!`,
      );
    } else {
      setSnapshotTx(null);
      setLastEvent(
        `Closed Concurrent Snapshot Reader. Previously pinned dead tuples are now safe for VACUUM to reclaim!`,
      );
    }
  };

  const handleVacuum = () => {
    if (deadTuples.length === 0) {
      setLastEvent('VACUUM checked Page 0: 0 dead tuples found — table is already clean!');
      return;
    }
    const pinned = deadTuples.filter((t) => isPinnedBySnapshot(t));
    const reclaimable = deadTuples.filter((t) => !isPinnedBySnapshot(t));

    if (reclaimable.length === 0 && pinned.length > 0) {
      setLastEvent(
        `VACUUM could NOT reclaim ${pinned.length} dead tuple(s) because the open Snapshot Reader (tx=${snapshotTx}) can still see them! Close the snapshot reader first.`,
      );
      return;
    }

    setTuples((prev) => prev.filter((t) => t.status === 'LIVE' || isPinnedBySnapshot(t)));
    if (pinned.length > 0) {
      setLastEvent(
        `VACUUM reclaimed ${reclaimable.length} dead tuple slot(s) into the Free Space Map, but kept ${pinned.length} tuple(s) pinned for the open snapshot (tx=${snapshotTx}).`,
      );
    } else {
      setLastEvent(
        `VACUUM reclaimed all ${reclaimable.length} dead tuple slot(s)! Free Space Map updated — table bloat dropped to 0%.`,
      );
    }
  };

  const handleReset = () => {
    setTuples(INITIAL_TUPLES);
    setNextTx(103);
    setNextRowId(3);
    setSelectedSlot(1);
    setSnapshotTx(null);
    setLastEvent(
      'Reset Page 0 to 2 LIVE tuples. Click UPDATE Row a few times to watch MVCC dead tuples accumulate!',
    );
  };

  const targetLive = getTargetLiveTuple();
  const snapshotRows =
    snapshotTx !== null ? tuples.filter((t) => isVisibleToSnapshot(t, snapshotTx)) : [];

  return (
    <InteractiveLab
      title="Live MVCC & AUTOVACUUM Simulator"
      subtitle="See why PostgreSQL UPDATEs leave dead row versions behind, how concurrent readers stay lock-free, and how VACUUM reclaims bloat"
      badge="Lab 3 · MVCC Internals"
      onReset={handleReset}
    >
      <div className="space-y-5">
        {/* Top Metrics Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <div className="rounded-xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-3">
            <div className="text-[10.5px] font-semibold uppercase text-slate-400">Next TXID</div>
            <div className="font-mono text-lg font-extrabold text-blue-600 dark:text-blue-400 mt-0.5">
              tx {nextTx}
            </div>
          </div>
          <div className="rounded-xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-3">
            <div className="text-[10.5px] font-semibold uppercase text-slate-400">Live Tuples</div>
            <div className="font-mono text-lg font-extrabold text-emerald-600 dark:text-emerald-400 mt-0.5">
              {liveTuples.length}
            </div>
          </div>
          <div className="rounded-xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-3">
            <div className="text-[10.5px] font-semibold uppercase text-slate-400">Dead Tuples</div>
            <div
              className={`font-mono text-lg font-extrabold mt-0.5 ${
                deadTuples.length > 0
                  ? 'text-amber-600 dark:text-amber-400'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {deadTuples.length}
            </div>
          </div>
          <div className="rounded-xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-3">
            <div className="flex items-center justify-between text-[10.5px] font-semibold uppercase text-slate-400">
              <span>Table Bloat</span>
              <span
                className={`font-mono font-bold ${
                  bloatPct >= 50
                    ? 'text-rose-600 dark:text-rose-400'
                    : bloatPct > 0
                      ? 'text-amber-600 dark:text-amber-400'
                      : 'text-emerald-600 dark:text-emerald-400'
                }`}
              >
                {bloatPct}%
              </span>
            </div>
            <div className="mt-2 h-2 w-full rounded-full bg-zinc-200 dark:bg-slate-800 overflow-hidden">
              <motion.div
                animate={{ width: `${bloatPct}%` }}
                transition={{ duration: 0.35 }}
                className={`h-full rounded-full ${
                  bloatPct >= 50
                    ? 'bg-rose-500'
                    : bloatPct > 0
                      ? 'bg-amber-500'
                      : 'bg-emerald-500'
                }`}
              />
            </div>
          </div>
        </div>

        {/* Action Toolbar */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleInsert}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white px-3.5 py-2 text-xs font-bold shadow-xs transition cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            INSERT Row
          </button>
          <button
            type="button"
            onClick={handleUpdate}
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white px-3.5 py-2 text-xs font-bold shadow-xs transition cursor-pointer"
          >
            <Pencil className="h-3.5 w-3.5" />
            UPDATE {targetLive ? `${targetLive.name} (+$50)` : 'Row'}
          </button>
          <button
            type="button"
            onClick={handleDelete}
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/10 hover:bg-rose-500/20 text-rose-700 dark:text-rose-300 px-3.5 py-2 text-xs font-bold transition cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" />
            DELETE {targetLive ? targetLive.name : 'Row'}
          </button>
          <button
            type="button"
            onClick={handleToggleSnapshot}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition cursor-pointer ${
              snapshotTx !== null
                ? 'border-amber-500 bg-amber-500/18 text-amber-800 dark:text-amber-200'
                : 'border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-amber-400'
            }`}
          >
            {snapshotTx !== null ? (
              <>
                <EyeOff className="h-3.5 w-3.5" />
                Close Snapshot (tx {snapshotTx})
              </>
            ) : (
              <>
                <Eye className="h-3.5 w-3.5" />
                Open Concurrent Snapshot Reader
              </>
            )}
          </button>
          <button
            type="button"
            onClick={handleVacuum}
            className="inline-flex items-center gap-1.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-white px-3.5 py-2 text-xs font-bold shadow-xs transition cursor-pointer ml-auto"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Run VACUUM
          </button>
        </div>

        {/* Visual 8 KB Heap Page Canvas */}
        <div className="rounded-2xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-950/90 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3 pb-2.5 border-b border-zinc-100 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-extrabold text-slate-900 dark:text-white">
                8 KB Heap Page · Block #0 (accounts)
              </span>
              <span className="font-mono text-[10.5px] rounded-full bg-zinc-100 dark:bg-slate-800 px-2 py-0.5 text-slate-500 dark:text-slate-400">
                {tuples.length} / {MAX_SLOTS} tuple slots occupied
              </span>
            </div>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              Click any LIVE tuple to target it for UPDATE / DELETE
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 min-h-[160px]">
            <AnimatePresence mode="popLayout">
              {tuples.map((t) => {
                const pinned = isPinnedBySnapshot(t);
                const selected = t.slot === targetLive?.slot && t.status === 'LIVE';
                const seenBySnap = snapshotTx !== null && isVisibleToSnapshot(t, snapshotTx);

                return (
                  <motion.button
                    key={`${t.slot}-${t.xmin}`}
                    layout
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.75 }}
                    transition={{ duration: 0.22 }}
                    type="button"
                    onClick={() => {
                      if (t.status === 'LIVE') setSelectedSlot(t.slot);
                    }}
                    className={`relative rounded-xl border p-3 text-left transition ${
                      t.status === 'LIVE'
                        ? selected
                          ? 'border-emerald-500 bg-emerald-500/12 dark:bg-emerald-950/35 ring-2 ring-emerald-500/25 cursor-pointer'
                          : 'border-emerald-500/40 bg-emerald-500/6 dark:bg-emerald-950/20 hover:border-emerald-500 cursor-pointer'
                        : pinned
                          ? 'border-amber-500/60 border-dashed bg-amber-500/10 dark:bg-amber-950/25 cursor-default'
                          : 'border-zinc-300 dark:border-slate-700 border-dashed bg-zinc-100/80 dark:bg-slate-900/70 opacity-75 cursor-default'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5 mb-2">
                      <span className="font-mono text-[10.5px] font-bold text-slate-500 dark:text-slate-400">
                        ctid=(0,{t.slot})
                      </span>
                      <div className="flex items-center gap-1">
                        {seenBySnap && (
                          <span className="rounded bg-sky-500/20 px-1.5 py-0.5 font-mono text-[9px] font-bold text-sky-700 dark:text-sky-300">
                            SNAP SEES
                          </span>
                        )}
                        <span
                          className={`rounded-full px-2 py-0.5 font-mono text-[9.5px] font-extrabold ${
                            t.status === 'LIVE'
                              ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                              : pinned
                                ? 'bg-amber-500/20 text-amber-800 dark:text-amber-300'
                                : 'bg-slate-300/60 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                          }`}
                        >
                          {t.status === 'LIVE' ? 'LIVE' : pinned ? 'DEAD · PINNED' : 'DEAD'}
                        </span>
                      </div>
                    </div>

                    <div
                      className={`text-sm font-bold mb-2 ${
                        t.status === 'DEAD'
                          ? 'line-through text-slate-500 dark:text-slate-400'
                          : 'text-slate-900 dark:text-white'
                      }`}
                    >
                      id={t.rowId} · {t.name}{' '}
                      <span className="font-mono text-blue-600 dark:text-blue-400">
                        ${t.balance}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2 font-mono text-[10.5px] pt-1.5 border-t border-zinc-200/70 dark:border-slate-800/80">
                      <span className="text-slate-600 dark:text-slate-300">
                        xmin=<strong className="text-emerald-600 dark:text-emerald-400">{t.xmin}</strong>
                      </span>
                      <span className="text-slate-600 dark:text-slate-300">
                        xmax=
                        <strong
                          className={
                            t.xmax === 0
                              ? 'text-slate-400'
                              : 'text-rose-600 dark:text-rose-400'
                          }
                        >
                          {t.xmax === 0 ? '0 (live)' : t.xmax}
                        </strong>
                      </span>
                    </div>
                  </motion.button>
                );
              })}
            </AnimatePresence>
          </div>
        </div>

        {/* Concurrent Snapshot View Drawer (if open) */}
        <AnimatePresence>
          {snapshotTx !== null && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden"
            >
              <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 dark:bg-amber-950/25 p-3.5 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-amber-900 dark:text-amber-200">
                    <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                    Active Concurrent Snapshot Reader (pinned at tx={snapshotTx})
                  </div>
                  <span className="font-mono text-[10.5px] text-amber-800 dark:text-amber-300">
                    Visible rule: xmin ≤ {snapshotTx} AND (xmax = 0 OR xmax &gt; {snapshotTx})
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {snapshotRows.length === 0 ? (
                    <span className="text-xs text-slate-500">0 rows visible</span>
                  ) : (
                    snapshotRows.map((r) => (
                      <span
                        key={`${r.slot}-${r.xmin}`}
                        className="rounded-lg border border-sky-500/35 bg-white dark:bg-slate-900 px-2.5 py-1 font-mono text-xs text-slate-800 dark:text-slate-200"
                      >
                        {r.name}: <strong>${r.balance}</strong>{' '}
                        <span className="text-[10px] text-slate-400">ctid=(0,{r.slot})</span>
                      </span>
                    ))
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Plain-English Event Explainer */}
        <div className="rounded-xl border border-zinc-200 dark:border-slate-800 bg-zinc-50 dark:bg-slate-900/90 px-4 py-3 text-xs sm:text-[13px] text-slate-700 dark:text-slate-300">
          <span className="font-mono font-bold text-blue-600 dark:text-blue-400 mr-2">
            INTERNALS:
          </span>
          {lastEvent}
        </div>
      </div>
    </InteractiveLab>
  );
}
