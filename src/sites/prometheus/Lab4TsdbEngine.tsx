import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Archive,
  CheckCircle2,
  Cpu,
  Database,
  Download,
  FileText,
  Flame,
  HardDrive,
  Layers,
  ShieldAlert,
  Sparkles,
  Zap,
} from 'lucide-react';
import { InteractiveLab } from '../../components/LearningBlocks';

interface DiskBlock {
  id: string;
  ulid: string;
  hours: number;
  samples: number;
  bytesPerSample: number;
  compacted?: boolean;
}

const INITIAL_BLOCKS: DiskBlock[] = [
  { id: 'b1', ulid: '01J9PROM01', hours: 2, samples: 120000, bytesPerSample: 1.41 },
  { id: 'b2', ulid: '01J9PROM02', hours: 2, samples: 125000, bytesPerSample: 1.39 },
];

type EnginePhase = 'idle' | 'ingesting' | 'flushing' | 'compacting' | 'crashed' | 'replaying';

export function Lab4TsdbEngine() {
  const [walSegments, setWalSegments] = useState<number[]>([40000, 45000]);
  const [headSamples, setHeadSamples] = useState(85000);
  const [twoHourBlocks, setTwoHourBlocks] = useState<DiskBlock[]>(INITIAL_BLOCKS);
  const [compactedBlocks, setCompactedBlocks] = useState<DiskBlock[]>([
    { id: 'c1', ulid: '01J9COMP00', hours: 6, samples: 360000, bytesPerSample: 1.33, compacted: true },
  ]);
  const [phase, setPhase] = useState<EnginePhase>('idle');
  const [blockCounter, setBlockCounter] = useState(3);
  const [statusBanner, setStatusBanner] = useState(
    'TSDB steady state: active samples live in RAM (Head Block) and are mirrored sequentially to WAL on disk.',
  );

  const walTotalSamples = walSegments.reduce((a, b) => a + b, 0);
  const totalSamplesStored =
    headSamples +
    twoHourBlocks.reduce((a, b) => a + b.samples, 0) +
    compactedBlocks.reduce((a, b) => a + b.samples, 0);

  // Realistic dynamic bytes/sample around 1.37 B/sample
  const avgBytesPerSample = (() => {
    const weightedBytes =
      headSamples * 1.46 +
      twoHourBlocks.reduce((a, b) => a + b.samples * b.bytesPerSample, 0) +
      compactedBlocks.reduce((a, b) => a + b.samples * b.bytesPerSample, 0);
    if (totalSamplesStored === 0) return 1.37;
    return Number((weightedBytes / totalSamplesStored).toFixed(2));
  })();

  const rawMB = (totalSamplesStored * 16) / (1024 * 1024);
  const compressedMB = (totalSamplesStored * avgBytesPerSample) / (1024 * 1024);
  const compressionRatio = (16 / avgBytesPerSample).toFixed(1);

  const handleIngest = () => {
    if (phase === 'crashed' || phase === 'replaying') return;
    setPhase('ingesting');
    const batch = 35000;
    setWalSegments((prev) => {
      if (prev.length === 0) return [batch];
      const last = prev[prev.length - 1];
      if (last + batch > 65000) {
        return [...prev.slice(-3), batch];
      }
      return [...prev.slice(0, -1), last + batch];
    });
    setHeadSamples((prev) => prev + batch);
    setStatusBanner(
      `Ingested +${batch.toLocaleString()} samples -> appended to WAL segment on disk & Gorilla-XOR encoded in Head Block chunks.`,
    );
    setTimeout(() => setPhase('idle'), 650);
  };

  const handleFlush2h = () => {
    if (headSamples === 0 || phase === 'crashed' || phase === 'replaying') return;
    setPhase('flushing');
    const flushedSamples = headSamples;
    const nextNum = blockCounter;
    setBlockCounter((n) => n + 1);

    setTimeout(() => {
      setTwoHourBlocks((prev) => [
        ...prev,
        {
          id: `b${nextNum}`,
          ulid: `01J9PROM0${nextNum}`,
          hours: 2,
          samples: flushedSamples,
          bytesPerSample: 1.38,
        },
      ]);
      setHeadSamples(0);
      setWalSegments([]);
      setStatusBanner(
        `2-Hour Block Flush complete! Sealed ${flushedSamples.toLocaleString()} samples into immutable block 01J9PROM0${nextNum}, wrote WAL checkpoint & freed Head RAM.`,
      );
      setPhase('idle');
    }, 550);
  };

  const handleCompaction = () => {
    if (twoHourBlocks.length < 2 || phase === 'crashed' || phase === 'replaying') return;
    setPhase('compacting');
    const mergedSamples = twoHourBlocks.reduce((a, b) => a + b.samples, 0);
    const mergedHours = twoHourBlocks.reduce((a, b) => a + b.hours, 0);
    const nextNum = blockCounter;
    setBlockCounter((n) => n + 1);

    setTimeout(() => {
      setCompactedBlocks((prev) => [
        ...prev.slice(-2),
        {
          id: `c${nextNum}`,
          ulid: `01J9COMP0${nextNum}`,
          hours: mergedHours,
          samples: mergedSamples,
          bytesPerSample: 1.32,
          compacted: true,
        },
      ]);
      setTwoHourBlocks([]);
      setStatusBanner(
        `Compaction merged ${twoHourBlocks.length} small 2h blocks into one ${mergedHours}h block (${mergedSamples.toLocaleString()} samples) — deduplicated label indexes & lowered storage to 1.32 B/sample!`,
      );
      setPhase('idle');
    }, 650);
  };

  const handleCrashAndReplay = () => {
    if (phase === 'crashed' || phase === 'replaying') return;
    const recoverable = walTotalSamples > 0 ? walTotalSamples : headSamples;
    if (recoverable === 0) {
      setStatusBanner('Head Block is currently empty! Click "Ingest Batch of Samples" first so there is in-memory data to crash & replay.');
      return;
    }

    setPhase('crashed');
    setHeadSamples(0);
    setStatusBanner(
      `CRASH (SIGKILL)! Volatile In-Memory Head Block wiped to 0 samples — but ${recoverable.toLocaleString()} samples are safely persisted in WAL segments on disk.`,
    );

    setTimeout(() => {
      setPhase('replaying');
      setStatusBanner(
        `Restarting Prometheus... Replaying ${walSegments.length} WAL segment(s) sequentially into fresh Head Block...`,
      );
    }, 1100);

    setTimeout(() => {
      setHeadSamples(recoverable);
      setPhase('idle');
      setStatusBanner(
        `WAL Replay complete! Restored all ${recoverable.toLocaleString()} in-flight samples to Head Block with 0% data loss.`,
      );
    }, 2300);
  };

  const handleReset = () => {
    setWalSegments([40000, 45000]);
    setHeadSamples(85000);
    setTwoHourBlocks(INITIAL_BLOCKS);
    setCompactedBlocks([
      { id: 'c1', ulid: '01J9COMP00', hours: 6, samples: 360000, bytesPerSample: 1.33, compacted: true },
    ]);
    setPhase('idle');
    setBlockCounter(3);
    setStatusBanner(
      'TSDB steady state: active samples live in RAM (Head Block) and are mirrored sequentially to WAL on disk.',
    );
  };

  const headRamPct = Math.min(100, Math.round((headSamples / 180000) * 100));

  return (
    <InteractiveLab
      title="Interactive TSDB Storage Engine Animator"
      subtitle="Trace scraped samples through WAL segments, the in-memory Head Block, immutable 2h disk blocks, and background compaction."
      badge="Lab 04"
      onReset={handleReset}
    >
      {/* Action Buttons Bar */}
      <div className="flex flex-wrap items-center gap-2 mb-4 rounded-xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-3">
        <button
          type="button"
          onClick={handleIngest}
          disabled={phase === 'crashed' || phase === 'replaying'}
          className="inline-flex items-center gap-1.5 rounded-xl bg-orange-600 hover:bg-orange-500 disabled:opacity-50 px-3 py-2 text-xs font-bold text-white shadow-xs transition cursor-pointer active:scale-95"
        >
          <Download className="h-3.5 w-3.5" />
          Ingest Batch (+35k Samples)
        </button>
        <button
          type="button"
          onClick={handleFlush2h}
          disabled={headSamples === 0 || phase !== 'idle'}
          className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-45 px-3 py-2 text-xs font-bold text-white shadow-xs transition cursor-pointer active:scale-95"
        >
          <HardDrive className="h-3.5 w-3.5" />
          Trigger 2-Hour Block Flush
        </button>
        <button
          type="button"
          onClick={handleCompaction}
          disabled={twoHourBlocks.length < 2 || phase !== 'idle'}
          className="inline-flex items-center gap-1.5 rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-45 px-3 py-2 text-xs font-bold text-white shadow-xs transition cursor-pointer active:scale-95"
        >
          <Archive className="h-3.5 w-3.5" />
          Run Compaction ({twoHourBlocks.length} blocks)
        </button>
        <button
          type="button"
          onClick={handleCrashAndReplay}
          disabled={phase === 'crashed' || phase === 'replaying'}
          className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-50 px-3 py-2 text-xs font-bold text-white shadow-xs transition cursor-pointer active:scale-95"
        >
          <ShieldAlert className="h-3.5 w-3.5" />
          Simulate Crash &amp; WAL Replay
        </button>
      </div>

      {/* Live Engine Status Banner */}
      <div
        className={`mb-5 rounded-xl border px-3.5 py-2.5 font-mono text-xs flex items-center gap-2.5 transition-colors ${
          phase === 'crashed'
            ? 'border-rose-500 bg-rose-500/15 text-rose-800 dark:text-rose-200'
            : phase === 'replaying'
              ? 'border-amber-500 bg-amber-500/15 text-amber-900 dark:text-amber-200'
              : 'border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300'
        }`}
      >
        {phase === 'crashed' ? (
          <ShieldAlert className="h-4 w-4 text-rose-500 shrink-0 animate-bounce" />
        ) : phase === 'replaying' ? (
          <Zap className="h-4 w-4 text-amber-500 shrink-0 animate-pulse" />
        ) : (
          <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
        )}
        <span>{statusBanner}</span>
      </div>

      {/* 4-Stage TSDB Pipeline */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3.5 mb-5">
        {/* Stage 1: WAL Segments */}
        <motion.div
          animate={
            phase === 'ingesting' || phase === 'replaying'
              ? { scale: [1, 1.025, 1] }
              : {}
          }
          className={`rounded-2xl border-2 p-4 transition-colors ${
            phase === 'replaying'
              ? 'border-amber-500 bg-amber-50/80 dark:bg-amber-950/30 shadow-md'
              : phase === 'ingesting'
                ? 'border-orange-400 bg-orange-50/70 dark:bg-orange-950/25'
                : 'border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900'
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-amber-600 dark:text-amber-400" />
              <span className="font-display text-xs font-extrabold text-slate-900 dark:text-white">
                1. WAL Segments
              </span>
            </div>
            <span className="font-mono text-[9.5px] px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-700 dark:text-amber-300 font-bold">
              DISK
            </span>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mb-3">
            Append-only log surviving crashes before Head flushes.
          </p>

          <div className="space-y-1.5 min-h-[84px]">
            <AnimatePresence>
              {walSegments.length === 0 ? (
                <div className="rounded-lg border border-dashed border-zinc-300 dark:border-slate-700 p-3 text-center font-mono text-[10.5px] text-slate-400">
                  Checkpointed (clean)
                </div>
              ) : (
                walSegments.map((count, idx) => (
                  <motion.div
                    key={`wal-${idx}`}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    className="flex items-center justify-between rounded-lg border border-amber-200/80 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/30 px-2.5 py-1.5 font-mono text-[10.5px]"
                  >
                    <span className="text-amber-800 dark:text-amber-300 font-bold">
                      00000{idx + 1}
                    </span>
                    <span className="text-slate-700 dark:text-slate-300">
                      {(count / 1000).toFixed(0)}k pts
                    </span>
                  </motion.div>
                ))
              )}
            </AnimatePresence>
          </div>
          <div className="mt-2.5 pt-2 border-t border-zinc-100 dark:border-slate-800 flex justify-between font-mono text-[10px] text-slate-500 dark:text-slate-400">
            <span>WAL durable</span>
            <span className="font-bold text-slate-900 dark:text-white">
              {(walTotalSamples / 1000).toFixed(0)}k pts
            </span>
          </div>
        </motion.div>

        {/* Stage 2: In-Memory Head Block */}
        <motion.div
          animate={
            phase === 'crashed'
              ? { x: [0, -5, 5, -3, 3, 0] }
              : phase === 'ingesting' || phase === 'replaying'
                ? { scale: [1, 1.03, 1] }
                : {}
          }
          className={`rounded-2xl border-2 p-4 transition-colors ${
            phase === 'crashed'
              ? 'border-rose-500 bg-rose-50/90 dark:bg-rose-950/40'
              : phase === 'ingesting'
                ? 'border-orange-500 bg-orange-50/70 dark:bg-orange-950/30'
                : 'border-orange-200 dark:border-orange-900/60 bg-white dark:bg-slate-900'
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <Cpu className="h-4 w-4 text-orange-600 dark:text-orange-400" />
              <span className="font-display text-xs font-extrabold text-slate-900 dark:text-white">
                2. Head Block
              </span>
            </div>
            <span className="font-mono text-[9.5px] px-1.5 py-0.5 rounded bg-orange-500/15 text-orange-700 dark:text-orange-300 font-bold">
              RAM
            </span>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mb-3">
            Active writable 2h window + inverted label index.
          </p>

          <div className="rounded-xl border border-zinc-200 dark:border-slate-800 bg-zinc-50 dark:bg-slate-950/70 p-3 min-h-[84px] flex flex-col justify-between">
            <div className="flex items-center justify-between font-mono text-[11px]">
              <span className="text-slate-500 dark:text-slate-400">Active Samples</span>
              <span
                className={`font-extrabold ${
                  phase === 'crashed'
                    ? 'text-rose-600 dark:text-rose-400'
                    : 'text-orange-600 dark:text-orange-400'
                }`}
              >
                {phase === 'crashed' ? 'WIPED (0)' : headSamples.toLocaleString()}
              </span>
            </div>

            <div className="my-2">
              <div className="h-3 w-full rounded-full bg-zinc-200 dark:bg-slate-800 overflow-hidden">
                <motion.div
                  animate={{ width: `${headRamPct}%` }}
                  transition={{ type: 'spring', stiffness: 160, damping: 20 }}
                  className={`h-full rounded-full ${
                    headRamPct > 80
                      ? 'bg-rose-500'
                      : 'bg-gradient-to-r from-orange-500 to-amber-400'
                  }`}
                />
              </div>
            </div>

            <div className="flex justify-between font-mono text-[10px] text-slate-500 dark:text-slate-400">
              <span>Chunks: {Math.ceil(headSamples / 120)}</span>
              <span>{headRamPct}% flush threshold</span>
            </div>
          </div>

          <div className="mt-2.5 pt-2 border-t border-zinc-100 dark:border-slate-800 flex justify-between font-mono text-[10px] text-slate-500 dark:text-slate-400">
            <span>Volatile Memory</span>
            <span className="font-bold text-slate-900 dark:text-white">
              {((headSamples * 1.46) / 1024).toFixed(0)} KB
            </span>
          </div>
        </motion.div>

        {/* Stage 3: Immutable 2h Disk Blocks */}
        <motion.div
          animate={phase === 'flushing' ? { scale: [1, 1.03, 1] } : {}}
          className={`rounded-2xl border-2 p-4 transition-colors ${
            phase === 'flushing'
              ? 'border-sky-500 bg-sky-50/80 dark:bg-sky-950/30'
              : 'border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900'
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <Database className="h-4 w-4 text-sky-600 dark:text-sky-400" />
              <span className="font-display text-xs font-extrabold text-slate-900 dark:text-white">
                3. 2h Disk Blocks
              </span>
            </div>
            <span className="font-mono text-[9.5px] px-1.5 py-0.5 rounded bg-sky-500/15 text-sky-700 dark:text-sky-300 font-bold">
              IMMUTABLE
            </span>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mb-3">
            Flushed every 2 hours with own chunks/, index &amp; meta.json.
          </p>

          <div className="space-y-1.5 min-h-[84px]">
            <AnimatePresence>
              {twoHourBlocks.length === 0 ? (
                <div className="rounded-lg border border-dashed border-zinc-300 dark:border-slate-700 p-3 text-center font-mono text-[10.5px] text-slate-400">
                  All 2h blocks compacted!
                </div>
              ) : (
                twoHourBlocks.map((b) => (
                  <motion.div
                    key={b.id}
                    layout
                    initial={{ opacity: 0, scale: 0.88 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, x: 20 }}
                    className="flex items-center justify-between rounded-lg border border-sky-200/80 dark:border-sky-900/60 bg-sky-50/70 dark:bg-sky-950/30 px-2.5 py-1.5 font-mono text-[10.5px]"
                  >
                    <span className="text-sky-800 dark:text-sky-300 font-bold">{b.ulid}</span>
                    <span className="text-slate-700 dark:text-slate-300">
                      {b.hours}h · {(b.samples / 1000).toFixed(0)}k
                    </span>
                  </motion.div>
                ))
              )}
            </AnimatePresence>
          </div>
          <div className="mt-2.5 pt-2 border-t border-zinc-100 dark:border-slate-800 flex justify-between font-mono text-[10px] text-slate-500 dark:text-slate-400">
            <span>Pending merge</span>
            <span className="font-bold text-slate-900 dark:text-white">
              {twoHourBlocks.length} block(s)
            </span>
          </div>
        </motion.div>

        {/* Stage 4: Compacted Long-Term Blocks */}
        <motion.div
          animate={phase === 'compacting' ? { scale: [1, 1.03, 1] } : {}}
          className={`rounded-2xl border-2 p-4 transition-colors ${
            phase === 'compacting'
              ? 'border-violet-500 bg-violet-50/80 dark:bg-violet-950/30'
              : 'border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900'
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <Layers className="h-4 w-4 text-violet-600 dark:text-violet-400" />
              <span className="font-display text-xs font-extrabold text-slate-900 dark:text-white">
                4. Compacted Blocks
              </span>
            </div>
            <span className="font-mono text-[9.5px] px-1.5 py-0.5 rounded bg-violet-500/15 text-violet-700 dark:text-violet-300 font-bold">
              LONG-TERM
            </span>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mb-3">
            Background merger deduplicates indexes &amp; shrinks disk I/O.
          </p>

          <div className="space-y-1.5 min-h-[84px]">
            <AnimatePresence>
              {compactedBlocks.map((b) => (
                <motion.div
                  key={b.id}
                  layout
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="flex items-center justify-between rounded-lg border border-violet-200/80 dark:border-violet-900/60 bg-violet-50/70 dark:bg-violet-950/30 px-2.5 py-1.5 font-mono text-[10.5px]"
                >
                  <span className="text-violet-800 dark:text-violet-300 font-bold">{b.ulid}</span>
                  <span className="text-slate-700 dark:text-slate-300">
                    {b.hours}h · {(b.samples / 1000).toFixed(0)}k
                  </span>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
          <div className="mt-2.5 pt-2 border-t border-zinc-100 dark:border-slate-800 flex justify-between font-mono text-[10px] text-slate-500 dark:text-slate-400">
            <span>Retention (default)</span>
            <span className="font-bold text-slate-900 dark:text-white">15 days</span>
          </div>
        </motion.div>
      </div>

      {/* Bottom Compression Efficiency & Gorilla Delta-of-Delta Bit Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Live Compression Meter */}
        <div className="lg:col-span-6 rounded-xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900/95 p-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Flame className="h-4 w-4 text-orange-500" />
              <span className="font-display text-xs font-extrabold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                Gorilla XOR Compression Readout
              </span>
            </div>
            <span className="font-mono text-xs font-extrabold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
              {compressionRatio}× smaller
            </span>
          </div>

          <div className="space-y-3">
            <div>
              <div className="flex justify-between font-mono text-[11px] mb-1">
                <span className="text-slate-500 dark:text-slate-400">
                  Uncompressed (int64 ts + float64 val)
                </span>
                <span className="font-bold text-slate-700 dark:text-slate-300">
                  16.00 B/sample · {rawMB.toFixed(2)} MB
                </span>
              </div>
              <div className="h-3 rounded-full bg-zinc-200 dark:bg-slate-800 overflow-hidden">
                <div className="h-full w-full bg-slate-400 dark:bg-slate-600 rounded-full" />
              </div>
            </div>

            <div>
              <div className="flex justify-between font-mono text-[11px] mb-1">
                <span className="text-orange-700 dark:text-orange-300 font-semibold">
                  Prometheus TSDB (Delta-of-Delta + XOR)
                </span>
                <span className="font-extrabold text-orange-600 dark:text-orange-400">
                  ~{avgBytesPerSample} B/sample · {compressedMB.toFixed(2)} MB
                </span>
              </div>
              <div className="h-3 rounded-full bg-zinc-200 dark:bg-slate-800 overflow-hidden">
                <motion.div
                  animate={{ width: `${(avgBytesPerSample / 16) * 100}%` }}
                  className="h-full bg-gradient-to-r from-orange-500 to-emerald-500 rounded-full min-w-[24px]"
                />
              </div>
            </div>
          </div>

          <div className="mt-3 pt-2.5 border-t border-zinc-100 dark:border-slate-800 flex items-center justify-between font-mono text-[11px] text-slate-500 dark:text-slate-400">
            <span>Total Samples Tracked:</span>
            <span className="font-bold text-slate-900 dark:text-white">
              {totalSamplesStored.toLocaleString()} samples
            </span>
          </div>
        </div>

        {/* Delta-of-Delta Micro-Explainer */}
        <div className="lg:col-span-6 rounded-xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900/95 p-4">
          <div className="flex items-center gap-2 mb-2.5">
            <Sparkles className="h-4 w-4 text-sky-500" />
            <span className="font-display text-xs font-extrabold uppercase tracking-wider text-slate-700 dark:text-slate-200">
              How Delta-of-Delta Shrinks 64 Bits → 1 Bit
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full font-mono text-[11px] text-left">
              <thead>
                <tr className="border-b border-zinc-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                  <th className="py-1.5 pr-2">Timestamp</th>
                  <th className="py-1.5 px-2">Δt</th>
                  <th className="py-1.5 px-2">Δ(Δt)</th>
                  <th className="py-1.5 pl-2 text-right">Stored Bits</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-slate-800/70">
                <tr>
                  <td className="py-1.5 pr-2 text-slate-800 dark:text-slate-200">1700001000</td>
                  <td className="py-1.5 px-2 text-slate-400">base</td>
                  <td className="py-1.5 px-2 text-slate-400">—</td>
                  <td className="py-1.5 pl-2 text-right text-slate-500">64 bits</td>
                </tr>
                <tr>
                  <td className="py-1.5 pr-2 text-slate-800 dark:text-slate-200">1700001015</td>
                  <td className="py-1.5 px-2 text-sky-600 dark:text-sky-400">+15s</td>
                  <td className="py-1.5 px-2 text-slate-400">init Δ</td>
                  <td className="py-1.5 pl-2 text-right text-sky-600 dark:text-sky-400">14 bits</td>
                </tr>
                <tr className="bg-emerald-50/60 dark:bg-emerald-950/25">
                  <td className="py-1.5 pr-2 text-slate-900 dark:text-white font-semibold">1700001030</td>
                  <td className="py-1.5 px-2 text-emerald-600 dark:text-emerald-400">+15s</td>
                  <td className="py-1.5 px-2 font-bold text-emerald-700 dark:text-emerald-300">0</td>
                  <td className="py-1.5 pl-2 text-right font-extrabold text-emerald-700 dark:text-emerald-300">
                    1 bit (0)
                  </td>
                </tr>
                <tr className="bg-emerald-50/60 dark:bg-emerald-950/25">
                  <td className="py-1.5 pr-2 text-slate-900 dark:text-white font-semibold">1700001045</td>
                  <td className="py-1.5 px-2 text-emerald-600 dark:text-emerald-400">+15s</td>
                  <td className="py-1.5 px-2 font-bold text-emerald-700 dark:text-emerald-300">0</td>
                  <td className="py-1.5 pl-2 text-right font-extrabold text-emerald-700 dark:text-emerald-300">
                    1 bit (0)
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </InteractiveLab>
  );
}
