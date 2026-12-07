import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  GitFork,
  Ghost,
  RefreshCw,
  ShieldCheck,
  Skull,
  Sparkles,
  Zap,
} from 'lucide-react';
import { InteractiveLab } from '../../components/LearningBlocks';

type ProcState = 'R' | 'S' | 'Z' | 'DRAINING';

interface ProcNode {
  pid: number;
  ppid: number;
  name: string;
  state: ProcState;
  cpu: string;
  note: string;
  justReloaded?: boolean;
}

interface LogEntry {
  id: number;
  tone: 'info' | 'warn' | 'danger' | 'success';
  text: string;
}

const INITIAL_PROCS: ProcNode[] = [
  {
    pid: 1,
    ppid: 0,
    name: 'systemd',
    state: 'S',
    cpu: '0.1%',
    note: 'Init process (PID 1). Adopts orphan processes & ignores fatal default signals.',
  },
  {
    pid: 214,
    ppid: 1,
    name: 'sshd',
    state: 'S',
    cpu: '0.0%',
    note: 'OpenSSH daemon sleeping on accept() waiting for incoming logins.',
  },
  {
    pid: 410,
    ppid: 1,
    name: 'nginx: master',
    state: 'S',
    cpu: '0.2%',
    note: 'Supervisor process. Traps SIGHUP (1) for zero-downtime config reload.',
  },
  {
    pid: 412,
    ppid: 410,
    name: 'nginx: worker',
    state: 'R',
    cpu: '3.1%',
    note: 'Handles HTTP connections asynchronously via epoll().',
  },
  {
    pid: 702,
    ppid: 1,
    name: 'node-api',
    state: 'R',
    cpu: '12.4%',
    note: 'Primary Node.js API server. Traps SIGTERM to drain HTTP requests gracefully.',
  },
  {
    pid: 715,
    ppid: 702,
    name: 'api-worker-1',
    state: 'R',
    cpu: '8.7%',
    note: 'Forked child worker processing background webhook jobs.',
  },
];

const STATE_BADGE: Record<
  ProcState,
  { label: string; short: string; className: string }
> = {
  R: {
    label: 'Running',
    short: 'R',
    className:
      'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
  },
  S: {
    label: 'Sleeping',
    short: 'S',
    className:
      'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30',
  },
  Z: {
    label: 'Zombie <defunct>',
    short: 'Z',
    className:
      'bg-violet-500/15 text-violet-700 dark:text-violet-300 border-violet-500/35',
  },
  DRAINING: {
    label: 'Draining...',
    short: 'TERM',
    className:
      'bg-amber-500/20 text-amber-800 dark:text-amber-300 border-amber-500/40 animate-pulse',
  },
};

export function ProcessTreeLab() {
  const [procs, setProcs] = useState<ProcNode[]>(INITIAL_PROCS);
  const [selectedPid, setSelectedPid] = useState<number>(702);
  const [nextPid, setNextPid] = useState<number>(801);
  const [logs, setLogs] = useState<LogEntry[]>([
    {
      id: 1,
      tone: 'info',
      text: 'Booted kernel -> started PID 1 (systemd) -> spawned sshd, nginx, node-api.',
    },
  ]);

  const logIdRef = useRef<number>(2);
  const timersRef = useRef<number[]>([]);

  const pushLog = (tone: LogEntry['tone'], text: string) => {
    const id = logIdRef.current++;
    setLogs((prev) => [{ id, tone, text }, ...prev].slice(0, 6));
  };

  const clearTimers = () => {
    for (const t of timersRef.current) {
      window.clearTimeout(t);
    }
    timersRef.current = [];
  };

  useEffect(() => {
    return () => clearTimers();
  }, []);

  const selectedProc = procs.find((p) => p.pid === selectedPid) ?? procs[0];
  const zombies = procs.filter((p) => p.state === 'Z');

  const handleForkWorker = () => {
    if (procs.length >= 10) {
      pushLog('warn', 'Process tree demo capped at 10 nodes — terminate a worker first.');
      return;
    }
    const parent =
      selectedProc && selectedProc.state !== 'Z' && selectedProc.state !== 'DRAINING'
        ? selectedProc
        : procs.find((p) => p.pid === 702) ?? procs[0];

    const pid = nextPid;
    setNextPid((n) => n + Math.floor(Math.random() * 14 + 3));

    const baseName = parent.name.startsWith('nginx')
      ? 'nginx: worker'
      : parent.name.startsWith('sshd')
        ? 'sshd: session'
        : parent.pid === 1
          ? 'cron-job'
          : 'api-worker';

    const newNode: ProcNode = {
      pid,
      ppid: parent.pid,
      name: `${baseName}-${pid % 100}`,
      state: 'R',
      cpu: `${(Math.random() * 9 + 1.5).toFixed(1)}%`,
      note: `Cloned from PID ${parent.pid} (${parent.name}) via fork() + Copy-on-Write.`,
    };

    setProcs((prev) => [...prev, newNode]);
    setSelectedPid(pid);
    pushLog(
      'success',
      `fork(): PID ${parent.pid} (${parent.name}) cloned child PID ${pid} (${newNode.name}) [state: R]`,
    );
  };

  const removeProcessAndAdoptOrphans = (targetPid: number, reason: string) => {
    setProcs((prev) => {
      const orphans = prev.filter((p) => p.ppid === targetPid);
      const remaining = prev
        .filter((p) => p.pid !== targetPid)
        .map((p) => {
          if (p.ppid === targetPid) {
            return {
              ...p,
              ppid: 1,
              note:
                p.state === 'Z'
                  ? 'Parent died! Reparented to PID 1 (systemd), which automatically reaps orphans.'
                  : 'Orphan process adopted by PID 1 (systemd) after original parent exited.',
            };
          }
          return p;
        });

      if (orphans.length > 0) {
        const hadZombies = orphans.some((o) => o.state === 'Z');
        pushLog(
          'info',
          `Orphan adoption: ${orphans.length} child(ren) of PID ${targetPid} reparented to PID 1 (systemd)${
            hadZombies ? ' — systemd reaped orphaned zombies!' : '.'
          }`,
        );
        // systemd automatically reaps orphaned zombies!
        return remaining.filter((p) => !(p.ppid === 1 && p.state === 'Z'));
      }
      return remaining;
    });
    setSelectedPid((curr) => (curr === targetPid ? 1 : curr));
    pushLog('info', reason);
  };

  const handleSigterm = () => {
    if (!selectedProc) return;
    if (selectedProc.pid === 1) {
      pushLog(
        'warn',
        'kill -15 1: Blocked! The Linux kernel protects PID 1 (systemd) from unhandled SIGTERM.',
      );
      return;
    }
    if (selectedProc.state === 'Z') {
      pushLog(
        'warn',
        `kill -15 ${selectedProc.pid}: Ignored — PID ${selectedProc.pid} is already a Zombie (dead). Parent PID ${selectedProc.ppid} must call wait()!`,
      );
      return;
    }
    if (selectedProc.state === 'DRAINING') return;

    const target = selectedProc;
    setProcs((prev) =>
      prev.map((p) =>
        p.pid === target.pid
          ? {
              ...p,
              state: 'DRAINING',
              note: 'Caught SIGTERM (15) — draining active connections & flushing logs to disk...',
            }
          : p,
      ),
    );
    pushLog(
      'info',
      `kill -15 ${target.pid} (${target.name}): SIGTERM delivered -> graceful shutdown handler running...`,
    );

    const t = window.setTimeout(() => {
      removeProcessAndAdoptOrphans(
        target.pid,
        `PID ${target.pid} (${target.name}) closed sockets cleanly and exited (code 0).`,
      );
    }, 950);
    timersRef.current.push(t);
  };

  const handleSigkill = () => {
    if (!selectedProc) return;
    if (selectedProc.pid === 1) {
      pushLog(
        'warn',
        'kill -9 1: Denied! Even SIGKILL cannot kill PID 1 — the kernel refuses to panic itself.',
      );
      return;
    }
    if (selectedProc.state === 'Z') {
      pushLog(
        'danger',
        `kill -9 ${selectedProc.pid}: No effect! You cannot SIGKILL a Zombie because it is already dead. Click "Reap Zombie" (or kill its parent PID ${selectedProc.ppid}).`,
      );
      return;
    }

    const target = selectedProc;
    removeProcessAndAdoptOrphans(
      target.pid,
      `kill -9 ${target.pid} (${target.name}): Kernel instantly terminated process! Buffers & sockets dropped without cleanup.`,
    );
  };

  const handleSighup = () => {
    if (!selectedProc) return;
    if (selectedProc.state === 'Z') {
      pushLog('warn', `SIGHUP ignored on Zombie PID ${selectedProc.pid}.`);
      return;
    }
    const target = selectedProc;
    setProcs((prev) =>
      prev.map((p) =>
        p.pid === target.pid
          ? {
              ...p,
              justReloaded: true,
              note: 'Caught SIGHUP (1) — reloaded configuration files with zero downtime!',
            }
          : p,
      ),
    );
    pushLog(
      'success',
      `kill -1 ${target.pid} (${target.name}): SIGHUP received -> reloaded config in place (PID unchanged).`,
    );
    const t = window.setTimeout(() => {
      setProcs((prev) =>
        prev.map((p) => (p.pid === target.pid ? { ...p, justReloaded: false } : p)),
      );
    }, 1100);
    timersRef.current.push(t);
  };

  const handleCreateZombie = () => {
    // Prefer turning an existing non-zombie child of node-api/nginx into a Zombie, or spawning one
    const parent =
      procs.find((p) => p.pid === 702 && p.state !== 'Z') ??
      procs.find((p) => p.pid === 410 && p.state !== 'Z') ??
      procs.find((p) => p.pid !== 1 && p.state !== 'Z');

    if (!parent) {
      pushLog('warn', 'Reset the tree to spawn a non-init parent first (PID 1 always reaps zombies).');
      return;
    }

    const pid = nextPid;
    setNextPid((n) => n + 5);
    const zombieNode: ProcNode = {
      pid,
      ppid: parent.pid,
      name: `batch-task <defunct>`,
      state: 'Z',
      cpu: '0.0%',
      note: `Exited with code 0, RAM freed, but parent PID ${parent.pid} (${parent.name}) never called wait()! Try sending SIGKILL — it won't die!`,
    };
    setProcs((prev) => [...prev, zombieNode]);
    setSelectedPid(pid);
    pushLog(
      'danger',
      `ZOMBIE created: Child PID ${pid} exited, but parent PID ${parent.pid} hasn't called wait(). Entry stuck in process table [Z]!`,
    );
  };

  const handleReapZombies = () => {
    if (zombies.length === 0) {
      pushLog('info', 'No Zombie processes to reap — the process table is clean!');
      return;
    }
    const count = zombies.length;
    const pids = zombies.map((z) => z.pid).join(', ');
    setProcs((prev) => prev.filter((p) => p.state !== 'Z'));
    setSelectedPid((curr) => (zombies.some((z) => z.pid === curr) ? 702 : curr));
    pushLog(
      'success',
      `waitpid() called by parent -> collected exit status & reaped ${count} zombie(s) (PID ${pids}). PID table slots freed!`,
    );
  };

  const handleReset = () => {
    clearTimers();
    setProcs(INITIAL_PROCS);
    setSelectedPid(702);
    setNextPid(801);
    setLogs([
      {
        id: logIdRef.current++,
        tone: 'info',
        text: 'Reset process tree to clean boot state rooted at PID 1 (systemd).',
      },
    ]);
  };

  const renderBranch = (parentPid: number, depth = 0) => {
    const children = procs.filter((p) => p.ppid === parentPid);
    if (children.length === 0) return null;

    return (
      <div className={depth === 0 ? 'space-y-2.5' : 'mt-2.5 ml-5 sm:ml-7 pl-4 border-l-2 border-zinc-200 dark:border-slate-700/80 space-y-2.5'}>
        <AnimatePresence initial={false}>
          {children.map((proc) => {
            const isSelected = proc.pid === selectedPid;
            const badge = STATE_BADGE[proc.state];
            return (
              <motion.div
                key={proc.pid}
                layout
                initial={{ opacity: 0, x: -12, scale: 0.96 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                exit={{ opacity: 0, x: 18, scale: 0.92 }}
                transition={{ duration: 0.22 }}
              >
                <button
                  type="button"
                  onClick={() => setSelectedPid(proc.pid)}
                  className={`w-full text-left rounded-xl border px-3.5 py-2.5 transition-all cursor-pointer flex flex-wrap items-center justify-between gap-2 ${
                    proc.state === 'Z'
                      ? isSelected
                        ? 'border-violet-500 bg-violet-50/90 dark:bg-violet-950/35 ring-2 ring-violet-500/25'
                        : 'border-violet-400/60 dark:border-violet-700/70 bg-violet-50/50 dark:bg-violet-950/20'
                      : proc.justReloaded
                        ? 'border-emerald-500 bg-emerald-50/90 dark:bg-emerald-950/30 ring-2 ring-emerald-500/25'
                        : isSelected
                          ? 'border-amber-500 bg-amber-50/80 dark:bg-amber-950/25 ring-2 ring-amber-500/20 shadow-xs'
                          : 'border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 hover:border-zinc-300 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="font-mono text-[11px] font-extrabold rounded-md bg-zinc-100 dark:bg-slate-800 px-2 py-0.5 text-slate-700 dark:text-slate-200 shrink-0">
                      PID {proc.pid}
                    </span>
                    <span className="font-mono text-xs sm:text-[13px] font-bold text-slate-900 dark:text-white truncate flex items-center gap-1.5">
                      {proc.state === 'Z' && <Ghost className="h-3.5 w-3.5 text-violet-500 shrink-0" />}
                      {proc.pid === 1 && <ShieldCheck className="h-3.5 w-3.5 text-amber-500 shrink-0" />}
                      {proc.name}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[10.5px] text-slate-500 dark:text-slate-400 hidden sm:inline">
                      PPID {proc.ppid} · CPU {proc.cpu}
                    </span>
                    <span
                      className={`inline-flex items-center rounded-full border px-2 py-0.5 font-mono text-[10px] font-bold ${badge.className}`}
                    >
                      {badge.short} · {badge.label}
                    </span>
                  </div>
                </button>
                {renderBranch(proc.pid, depth + 1)}
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    );
  };

  return (
    <InteractiveLab
      title="Live Process Tree & Signals Simulator"
      subtitle="Click any process in the tree, fork new workers, send SIGTERM vs SIGKILL, or spawn & reap a Zombie process."
      badge="Lab 02 · Processes & Signals"
      onReset={handleReset}
    >
      {/* Action Toolbar */}
      <div className="mb-5 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={handleForkWorker}
          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 px-3 py-2 text-xs font-bold text-white shadow-xs transition cursor-pointer"
        >
          <GitFork className="h-3.5 w-3.5" />
          fork() Worker
        </button>

        <button
          type="button"
          onClick={handleSigterm}
          className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 hover:bg-amber-500 px-3 py-2 text-xs font-bold text-white shadow-xs transition cursor-pointer"
        >
          <Activity className="h-3.5 w-3.5" />
          Send SIGTERM (15)
        </button>

        <button
          type="button"
          onClick={handleSigkill}
          className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 px-3 py-2 text-xs font-bold text-white shadow-xs transition cursor-pointer"
        >
          <Zap className="h-3.5 w-3.5" />
          Send SIGKILL (9)
        </button>

        <button
          type="button"
          onClick={handleSighup}
          className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-zinc-100 dark:hover:bg-slate-700 transition cursor-pointer"
        >
          <RefreshCw className="h-3.5 w-3.5 text-sky-500" />
          SIGHUP (1) Reload
        </button>

        <button
          type="button"
          onClick={handleCreateZombie}
          className="inline-flex items-center gap-1.5 rounded-xl border border-violet-400/50 bg-violet-500/12 hover:bg-violet-500/20 px-3 py-2 text-xs font-bold text-violet-800 dark:text-violet-300 transition cursor-pointer"
        >
          <Skull className="h-3.5 w-3.5" />
          Create Zombie Process
        </button>

        <button
          type="button"
          onClick={handleReapZombies}
          className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition cursor-pointer ${
            zombies.length > 0
              ? 'bg-violet-600 hover:bg-violet-500 text-white shadow-md ring-2 ring-violet-500/30'
              : 'border border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-500 dark:text-slate-400'
          }`}
        >
          <Sparkles className="h-3.5 w-3.5" />
          Reap Zombie ({zombies.length})
        </button>
      </div>

      {/* Main Split: Interactive Tree + Selected Process Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 rounded-2xl border border-zinc-200 dark:border-slate-800 bg-zinc-50/70 dark:bg-slate-950/60 p-4">
          <div className="mb-3 flex items-center justify-between">
            <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              pstree -p (click any node to target)
            </span>
            <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
              {procs.length} tasks · {zombies.length} zombie
            </span>
          </div>
          {renderBranch(0, 0)}
        </div>

        <div className="lg:col-span-5 flex flex-col gap-4">
          {/* Selected Process Details */}
          {selectedProc && (
            <div className="rounded-2xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-4">
              <div className="flex items-center justify-between gap-2 mb-2.5">
                <span className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
                  Selected Target
                </span>
                <span
                  className={`rounded-full border px-2 py-0.5 font-mono text-[10px] font-bold ${
                    STATE_BADGE[selectedProc.state].className
                  }`}
                >
                  State: {STATE_BADGE[selectedProc.state].short} ({STATE_BADGE[selectedProc.state].label})
                </span>
              </div>
              <div className="font-mono text-base font-extrabold text-slate-900 dark:text-white">
                PID {selectedProc.pid} · {selectedProc.name}
              </div>
              <div className="mt-1 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                Parent PPID: {selectedProc.ppid} · CPU: {selectedProc.cpu}
              </div>
              <p className="mt-3 text-xs sm:text-[13px] leading-relaxed text-slate-600 dark:text-slate-300">
                {selectedProc.note}
              </p>
              <div className="mt-3 pt-3 border-t border-zinc-100 dark:border-slate-800 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                CLI equivalent:{' '}
                <code className="text-amber-700 dark:text-amber-300 font-bold">
                  kill -15 {selectedProc.pid}
                </code>{' '}
                or{' '}
                <code className="text-rose-600 dark:text-rose-400 font-bold">
                  kill -9 {selectedProc.pid}
                </code>
              </div>
            </div>
          )}

          {/* Live Kernel Event Log */}
          <div className="rounded-2xl border border-slate-800 bg-[#0d1117] p-4 flex-1">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2 mb-2.5">
              <span className="font-mono text-[11px] font-bold text-amber-400">
                Kernel Signal & Lifecycle Log
              </span>
              <span className="font-mono text-[10px] text-slate-500">live</span>
            </div>
            <div className="space-y-2 font-mono text-[11px] leading-relaxed">
              <AnimatePresence initial={false}>
                {logs.map((entry) => (
                  <motion.div
                    key={entry.id}
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={
                      entry.tone === 'danger'
                        ? 'text-rose-400'
                        : entry.tone === 'warn'
                          ? 'text-amber-300'
                          : entry.tone === 'success'
                            ? 'text-emerald-400'
                            : 'text-slate-300'
                    }
                  >
                    &gt; {entry.text}
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>
    </InteractiveLab>
  );
}
