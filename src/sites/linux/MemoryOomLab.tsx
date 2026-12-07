import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertOctagon,
  Database,
  Flame,
  HardDriveDownload,
  Layers,
  RefreshCw,
  Shield,
  Skull,
} from 'lucide-react';
import { InteractiveLab } from '../../components/LearningBlocks';

interface MemProcess {
  pid: number;
  name: string;
  rssGb: number;
  oomAdj: number; // -1000 to +1000
  alive: boolean;
  exitCode?: number;
}

const TOTAL_RAM_GB = 16.0;
const KERNEL_GB = 1.2;

const INITIAL_PROCESSES: MemProcess[] = [
  { pid: 502, name: 'postgres', rssGb: 2.2, oomAdj: -300, alive: true },
  { pid: 889, name: 'node-api', rssGb: 1.4, oomAdj: 0, alive: true },
  { pid: 1044, name: 'worker-ml', rssGb: 1.2, oomAdj: 200, alive: true },
];

function computeOomScore(p: MemProcess): number {
  if (!p.alive) return 0;
  const base = Math.round((p.rssGb / TOTAL_RAM_GB) * 1000);
  return Math.max(0, Math.min(1000, base + p.oomAdj));
}

export function MemoryOomLab() {
  const [processes, setProcesses] = useState<MemProcess[]>(INITIAL_PROCESSES);
  const [pageCacheGb, setPageCacheGb] = useState<number>(3.0);
  const [swapUsedGb, setSwapUsedGb] = useState<number>(0);
  const [leaking, setLeaking] = useState<boolean>(false);
  const [oomBanner, setOomBanner] = useState<{
    victimName: string;
    victimPid: number;
    score: number;
    freedGb: number;
    dmesg: string;
  } | null>(null);
  const [statusMessage, setStatusMessage] = useState<string>(
    'Linux keeps 3.0 GB of recent disk reads in Page Cache. Try reading a 4 GB file, then allocating app memory!',
  );

  const appRssGb = +processes
    .filter((p) => p.alive)
    .reduce((sum, p) => sum + p.rssGb, 0)
    .toFixed(1);

  const usedWithoutCache = +(KERNEL_GB + appRssGb).toFixed(1);
  const effectiveCacheGb = +Math.max(0, Math.min(pageCacheGb, TOTAL_RAM_GB - usedWithoutCache)).toFixed(1);
  const freeGb = +Math.max(0, TOTAL_RAM_GB - usedWithoutCache - effectiveCacheGb).toFixed(1);
  const availableGb = +(freeGb + effectiveCacheGb).toFixed(1);

  const triggerOomKill = (currentProcs: MemProcess[], currentCache: number) => {
    const aliveProcs = currentProcs.filter((p) => p.alive);
    if (aliveProcs.length === 0) return;

    // Pick highest oom_score
    const victim = [...aliveProcs].sort((a, b) => computeOomScore(b) - computeOomScore(a))[0];
    const score = computeOomScore(victim);
    const freed = +victim.rssGb.toFixed(1);

    setLeaking(false);
    setProcesses(
      currentProcs.map((p) =>
        p.pid === victim.pid ? { ...p, alive: false, rssGb: 0, exitCode: 137 } : p,
      ),
    );
    setPageCacheGb(Math.max(0.2, currentCache));
    setSwapUsedGb(0.4);

    const dmesg = `[kernel] Out of memory: Killed process ${victim.pid} (${victim.name}) total-vm:${Math.round(
      freed * 1240000,
    )}kB, anon-rss:${Math.round(freed * 1048576)}kB, oom_score:${score} -> Exit 137 (128+SIGKILL)`;

    setOomBanner({
      victimName: victim.name,
      victimPid: victim.pid,
      score,
      freedGb: freed,
      dmesg,
    });
    setStatusMessage(
      `OOM Killer fired! Terminated ${victim.name} (PID ${victim.pid}, score ${score}) with Exit 137 and reclaimed ${freed.toFixed(
        1,
      )} GB RAM.`,
    );
  };

  const applyAllocation = (targetPid: number, deltaGb: number, label: string) => {
    setOomBanner(null);
    const target = processes.find((p) => p.pid === targetPid && p.alive);
    if (!target) {
      setStatusMessage(`Process PID ${targetPid} is not running. Respawn or reset first.`);
      setLeaking(false);
      return;
    }

    const nextProcs = processes.map((p) =>
      p.pid === targetPid ? { ...p, rssGb: +(p.rssGb + deltaGb).toFixed(1) } : p,
    );
    const nextAppRss = nextProcs.filter((p) => p.alive).reduce((s, p) => s + p.rssGb, 0);
    const neededTotal = KERNEL_GB + nextAppRss;

    if (neededTotal > TOTAL_RAM_GB) {
      // RAM completely exhausted — OOM Killer fires!
      setSwapUsedGb(2.0);
      triggerOomKill(nextProcs, 0);
      return;
    }

    // Check if we need to evict Page Cache cleanly
    const headroomForCache = +(TOTAL_RAM_GB - neededTotal).toFixed(1);
    if (effectiveCacheGb > headroomForCache) {
      const evicted = +(effectiveCacheGb - headroomForCache).toFixed(1);
      setPageCacheGb(headroomForCache);
      setProcesses(nextProcs);
      setStatusMessage(
        `${label}: Free RAM wasn’t enough, so Linux instantly evicted ${evicted.toFixed(
          1,
        )} GB of clean Page Cache — zero swap, zero crash!`,
      );
    } else {
      setProcesses(nextProcs);
      setStatusMessage(`${label}: Allocated cleanly from Free RAM.`);
    }

    // Mild swap pressure if available drops below 1.8 GB
    if (TOTAL_RAM_GB - neededTotal < 1.8) {
      setSwapUsedGb(+(Math.min(1.8, (1.8 - (TOTAL_RAM_GB - neededTotal)) * 0.9)).toFixed(1));
    }
  };

  // Runaway memory leak interval
  useEffect(() => {
    if (!leaking) return;
    const timer = window.setTimeout(() => {
      const leakTarget =
        processes.find((p) => p.pid === 1044 && p.alive) ??
        processes.find((p) => p.alive);
      if (!leakTarget) {
        setLeaking(false);
        return;
      }
      applyAllocation(
        leakTarget.pid,
        2.3,
        `Memory Leak on ${leakTarget.name} (+2.3 GB)`,
      );
    }, 680);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [leaking, processes, pageCacheGb]);

  const handleReadLargeFile = () => {
    setOomBanner(null);
    if (freeGb <= 0.1) {
      setStatusMessage(
        'Free RAM is already 0 GB — Linux replaces oldest Page Cache pages (LRU) instead of crashing apps.',
      );
      return;
    }
    const added = +Math.min(4.0, freeGb).toFixed(1);
    setPageCacheGb(+(effectiveCacheGb + added).toFixed(1));
    setStatusMessage(
      `Read 4 GB file from disk -> cached +${added.toFixed(
        1,
      )} GB into Page Cache! Notice "free" dropped, while "available" stayed at ${availableGb.toFixed(
        1,
      )} GB!`,
    );
  };

  const handleAllocateApp = () => {
    const target =
      processes.find((p) => p.pid === 889 && p.alive) ?? processes.find((p) => p.alive);
    if (!target) return;
    applyAllocation(target.pid, 3.0, `Allocated +3.0 GB to ${target.name}`);
  };

  const handleTriggerLeak = () => {
    // If worker-ml was previously killed, respawn it first so leak works cleanly
    const worker = processes.find((p) => p.pid === 1044);
    if (worker && !worker.alive) {
      setProcesses((prev) =>
        prev.map((p) =>
          p.pid === 1044 ? { ...p, alive: true, rssGb: 1.5, exitCode: undefined } : p,
        ),
      );
      setOomBanner(null);
      setSwapUsedGb(0);
    }
    setLeaking((v) => !v);
  };

  const cycleOomAdj = (pid: number) => {
    setProcesses((prev) =>
      prev.map((p) => {
        if (p.pid !== pid) return p;
        const nextAdj = p.oomAdj === -300 ? 0 : p.oomAdj === 0 ? 300 : -300;
        return { ...p, oomAdj: nextAdj };
      }),
    );
  };

  const handleReset = () => {
    setLeaking(false);
    setProcesses(INITIAL_PROCESSES);
    setPageCacheGb(3.0);
    setSwapUsedGb(0);
    setOomBanner(null);
    setStatusMessage(
      'Reset to 16 GB host: 1.2 GB Kernel, 4.8 GB App RSS, 3.0 GB Page Cache, 7.0 GB Free.',
    );
  };

  const aliveSorted = [...processes]
    .filter((p) => p.alive)
    .sort((a, b) => computeOomScore(b) - computeOomScore(a));
  const highestVictimPid = aliveSorted[0]?.pid;

  return (
    <InteractiveLab
      title="16 GB RAM, Page Cache & OOM Killer Simulator"
      subtitle="Watch Page Cache expand on disk reads, gracefully shrink when apps allocate RAM, and trigger the OOM Killer (Exit 137) during a leak."
      badge="Lab 04 · Virtual Memory & OOM"
      onReset={handleReset}
    >
      {/* Controls */}
      <div className="mb-5 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={handleReadLargeFile}
          disabled={leaking}
          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition cursor-pointer"
        >
          <HardDriveDownload className="h-3.5 w-3.5" />
          Read 4GB File (Fills Page Cache)
        </button>

        <button
          type="button"
          onClick={handleAllocateApp}
          disabled={leaking}
          className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 hover:bg-amber-500 disabled:opacity-50 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition cursor-pointer"
        >
          <Layers className="h-3.5 w-3.5" />
          Allocate +3GB App Memory
        </button>

        <button
          type="button"
          onClick={handleTriggerLeak}
          className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold text-white shadow-xs transition cursor-pointer ${
            leaking
              ? 'bg-rose-700 animate-pulse ring-2 ring-rose-500/40'
              : 'bg-rose-600 hover:bg-rose-500'
          }`}
        >
          <Flame className="h-3.5 w-3.5" />
          {leaking ? 'Leaking RAM... (Click to Stop)' : 'Trigger Memory Leak'}
        </button>

        {processes.some((p) => !p.alive) && (
          <button
            type="button"
            onClick={() => {
              setProcesses((prev) =>
                prev.map((p) =>
                  !p.alive ? { ...p, alive: true, rssGb: 1.2, exitCode: undefined } : p,
                ),
              );
              setOomBanner(null);
              setSwapUsedGb(0);
              setStatusMessage('systemd restarted the OOM-killed service with fresh memory.');
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-zinc-100 dark:hover:bg-slate-700 transition cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Respawn Killed Process
          </button>
        )}
      </div>

      {/* Big 16 GB Stacked Bar */}
      <div className="rounded-2xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900/95 p-4 sm:p-5 mb-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
          <span className="font-mono text-xs font-extrabold uppercase tracking-wider text-slate-800 dark:text-slate-200">
            Physical RAM Allocation ({TOTAL_RAM_GB.toFixed(1)} GB Total)
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/12 border border-emerald-500/25 px-2.5 py-0.5 font-mono text-xs font-extrabold text-emerald-700 dark:text-emerald-300">
            Available: {availableGb.toFixed(1)} GB
          </span>
        </div>

        {/* Stacked Progress Bar */}
        <div className="h-10 w-full rounded-xl bg-zinc-100 dark:bg-slate-800 overflow-hidden flex border border-zinc-200 dark:border-slate-700">
          {/* Kernel */}
          <motion.div
            animate={{ width: `${(KERNEL_GB / TOTAL_RAM_GB) * 100}%` }}
            transition={{ type: 'spring', stiffness: 120, damping: 20 }}
            className="h-full bg-indigo-600 flex items-center justify-center overflow-hidden"
            title={`Kernel: ${KERNEL_GB} GB`}
          >
            <span className="font-mono text-[10px] font-bold text-white px-1 truncate">
              Kern {KERNEL_GB}G
            </span>
          </motion.div>

          {/* App RSS */}
          <motion.div
            animate={{ width: `${(appRssGb / TOTAL_RAM_GB) * 100}%` }}
            transition={{ type: 'spring', stiffness: 120, damping: 20 }}
            className={`h-full flex items-center justify-center overflow-hidden ${
              usedWithoutCache > 13.5 ? 'bg-rose-500' : 'bg-amber-500'
            }`}
            title={`App RSS: ${appRssGb} GB`}
          >
            {appRssGb >= 1.5 && (
              <span className="font-mono text-[11px] font-extrabold text-slate-950 px-1 truncate">
                App RSS {appRssGb.toFixed(1)}G
              </span>
            )}
          </motion.div>

          {/* Page Cache */}
          <motion.div
            animate={{ width: `${(effectiveCacheGb / TOTAL_RAM_GB) * 100}%` }}
            transition={{ type: 'spring', stiffness: 120, damping: 20 }}
            className="h-full bg-emerald-500/90 flex items-center justify-center overflow-hidden"
            title={`Page Cache: ${effectiveCacheGb} GB (Reclaimable)`}
          >
            {effectiveCacheGb >= 1.4 && (
              <span className="font-mono text-[11px] font-extrabold text-slate-950 px-1 truncate">
                Page Cache {effectiveCacheGb.toFixed(1)}G
              </span>
            )}
          </motion.div>

          {/* Free */}
          <motion.div
            animate={{ width: `${(freeGb / TOTAL_RAM_GB) * 100}%` }}
            transition={{ type: 'spring', stiffness: 120, damping: 20 }}
            className="h-full bg-zinc-200/80 dark:bg-slate-800 flex items-center justify-center overflow-hidden"
            title={`Free: ${freeGb} GB`}
          >
            {freeGb >= 1.4 && (
              <span className="font-mono text-[10.5px] font-bold text-slate-600 dark:text-slate-300 px-1 truncate">
                Free {freeGb.toFixed(1)}G
              </span>
            )}
          </motion.div>
        </div>

        {/* Legend & Swap */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 font-mono text-[11px] text-slate-600 dark:text-slate-400">
          <div className="flex flex-wrap items-center gap-3.5">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-indigo-600" />
              Kernel {KERNEL_GB.toFixed(1)}G
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-amber-500" />
              App RSS {appRssGb.toFixed(1)}G
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-emerald-500" />
              Page Cache {effectiveCacheGb.toFixed(1)}G
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-zinc-300 dark:bg-slate-700" />
              Free {freeGb.toFixed(1)}G
            </span>
          </div>
          <span
            className={`font-bold ${
              swapUsedGb > 0.5
                ? 'text-rose-600 dark:text-rose-400'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            Swap Used: {swapUsedGb.toFixed(1)} / 2.0 GB
          </span>
        </div>

        {/* Live Narrative Bar */}
        <div className="mt-3 rounded-xl border border-zinc-200/80 dark:border-slate-800 bg-zinc-50 dark:bg-slate-950/70 px-3.5 py-2.5 text-xs text-slate-700 dark:text-slate-300">
          {statusMessage}
        </div>
      </div>

      {/* OOM Kill Alert Banner */}
      <AnimatePresence>
        {oomBanner && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6 }}
            className="mb-5 rounded-2xl border border-rose-500/60 bg-rose-950/90 p-4 text-rose-100 shadow-lg"
          >
            <div className="flex items-start gap-3">
              <AlertOctagon className="h-5 w-5 text-rose-400 shrink-0 mt-0.5" />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <span className="text-sm font-extrabold text-white">
                    OOM Killer Terminated {oomBanner.victimName} (PID {oomBanner.victimPid})
                  </span>
                  <span className="rounded-full bg-rose-500 px-2 py-0.5 font-mono text-[10.5px] font-extrabold text-white">
                    Exit Code 137 (128 + SIGKILL)
                  </span>
                </div>
                <p className="text-xs text-rose-200/90 mb-2">
                  RAM hit 100% and Page Cache couldn&apos;t shrink any further. The kernel selected
                  the process with the highest <code>oom_score</code> ({oomBanner.score}) and
                  reclaimed {oomBanner.freedGb} GB so the rest of the server stayed alive.
                </p>
                <div className="rounded-lg bg-black/50 border border-rose-500/30 px-3 py-2 font-mono text-[11px] text-rose-300 overflow-x-auto">
                  {oomBanner.dmesg}
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bottom Split: free -h Live Output + OOM Score Process Table */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Live free -h Preview */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-800 bg-[#0d1117] p-4 text-slate-200">
          <div className="font-mono text-[11px] font-bold text-amber-400 mb-2.5">
            $ free -h (Live Output)
          </div>
          <pre className="font-mono text-[11.5px] leading-6 overflow-x-auto text-slate-300">
{`               total    used    free  buff/cache  available
Mem:          16.0Gi  ${usedWithoutCache.toFixed(1).padStart(4)}Gi  ${freeGb
  .toFixed(1)
  .padStart(4)}Gi      ${effectiveCacheGb.toFixed(1).padStart(4)}Gi     `}
            <span className="font-extrabold text-emerald-400">
              {availableGb.toFixed(1).padStart(4)}Gi
            </span>
{`
Swap:          2.0Gi  ${swapUsedGb.toFixed(1).padStart(4)}Gi  ${(2.0 - swapUsedGb)
  .toFixed(1)
  .padStart(4)}Gi`}
          </pre>
          <p className="mt-3 text-[11.5px] leading-relaxed text-slate-400">
            Always alert on <code className="text-emerald-400 font-bold">available</code> — NOT{' '}
            <code>free</code>! A healthy Linux server often has almost zero <code>free</code> RAM
            because it puts spare RAM to work caching disk files.
          </p>
        </div>

        {/* Process OOM Score Table */}
        <div className="lg:col-span-7 rounded-2xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              OOM Killer Scoring Table (click adj to protect/expose)
            </span>
            <span className="font-mono text-[10px] text-slate-400">
              score = (RSS/16G)×1000 + adj
            </span>
          </div>

          <div className="space-y-2">
            {processes.map((proc) => {
              const score = computeOomScore(proc);
              const isNextVictim = proc.alive && proc.pid === highestVictimPid;
              return (
                <div
                  key={proc.pid}
                  className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2.5 transition ${
                    !proc.alive
                      ? 'border-rose-500/40 bg-rose-50/60 dark:bg-rose-950/20 opacity-75'
                      : isNextVictim
                        ? 'border-amber-500/50 bg-amber-50/70 dark:bg-amber-950/20'
                        : 'border-zinc-200 dark:border-slate-800 bg-zinc-50/60 dark:bg-slate-950/50'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    {proc.alive ? (
                      proc.name === 'postgres' ? (
                        <Database className="h-4 w-4 text-sky-500 shrink-0" />
                      ) : (
                        <Shield className="h-4 w-4 text-amber-500 shrink-0" />
                      )
                    ) : (
                      <Skull className="h-4 w-4 text-rose-500 shrink-0" />
                    )}
                    <div>
                      <div className="font-mono text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                        <span className={!proc.alive ? 'line-through text-rose-600 dark:text-rose-400' : ''}>
                          {proc.name}
                        </span>
                        <span className="text-[10px] text-slate-400">PID {proc.pid}</span>
                        {!proc.alive && (
                          <span className="rounded bg-rose-500/20 px-1.5 py-0.5 text-[9.5px] font-bold text-rose-700 dark:text-rose-300">
                            Exit 137
                          </span>
                        )}
                        {isNextVictim && (
                          <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[9.5px] font-bold text-amber-800 dark:text-amber-300">
                            #1 OOM Target
                          </span>
                        )}
                      </div>
                      <div className="font-mono text-[10.5px] text-slate-500 dark:text-slate-400">
                        RSS: {proc.rssGb.toFixed(1)} GB
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => cycleOomAdj(proc.pid)}
                      disabled={!proc.alive}
                      className="rounded-lg border border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 py-1 font-mono text-[10.5px] font-bold text-slate-700 dark:text-slate-200 hover:border-amber-500 disabled:opacity-45 cursor-pointer"
                      title="Click to cycle oom_score_adj (-300 / 0 / +300)"
                    >
                      adj: {proc.oomAdj > 0 ? `+${proc.oomAdj}` : proc.oomAdj}
                    </button>
                    <div className="w-20 text-right font-mono text-xs font-extrabold">
                      <span
                        className={
                          !proc.alive
                            ? 'text-slate-400'
                            : isNextVictim
                              ? 'text-rose-600 dark:text-rose-400'
                              : 'text-slate-800 dark:text-slate-200'
                        }
                      >
                        score {score}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </InteractiveLab>
  );
}
