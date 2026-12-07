import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  Lock,
  Play,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Unlock,
  User,
  XCircle,
} from 'lucide-react';
import { InteractiveLab } from '../../components/LearningBlocks';

type ActorStatus = 'idle' | 'acquiring' | 'applying' | 'writing' | 'done' | 'blocked' | 'corrupted';

interface TimelineEvent {
  id: number;
  time: string;
  actor: 'Alice' | 'Bob' | 'State';
  message: string;
  tone: 'info' | 'lock' | 'error' | 'success' | 'danger';
}

export default function StateLockingLab() {
  const [lockingEnabled, setLockingEnabled] = useState(false);
  const [running, setRunning] = useState(false);

  const [aliceStatus, setAliceStatus] = useState<ActorStatus>('idle');
  const [bobStatus, setBobStatus] = useState<ActorStatus>('idle');
  const [aliceProgress, setAliceProgress] = useState(0);
  const [bobProgress, setBobProgress] = useState(0);

  const [lockHolder, setLockHolder] = useState<string | null>(null);
  const [lockId, setLockId] = useState<string | null>(null);
  const [serial, setSerial] = useState(14);
  const [stateResources, setStateResources] = useState<string[]>([
    'aws_vpc.main',
    'aws_rds_cluster.prod (100GB)',
  ]);
  const [outcome, setOutcome] = useState<'none' | 'corrupted' | 'blocked_safe' | 'both_safe'>('none');
  const [events, setEvents] = useState<TimelineEvent[]>([
    {
      id: 1,
      time: '0.0s',
      actor: 'State',
      message: 'Ready at serial #14. Toggle State Locking ON/OFF and click "Alice & Bob Run apply Simultaneously".',
      tone: 'info',
    },
  ]);

  const timersRef = useRef<number[]>([]);
  const eventIdRef = useRef(2);

  const clearTimers = () => {
    for (const id of timersRef.current) window.clearTimeout(id);
    timersRef.current = [];
  };

  useEffect(() => {
    return () => clearTimers();
  }, []);

  const pushEvent = (
    time: string,
    actor: TimelineEvent['actor'],
    message: string,
    tone: TimelineEvent['tone'],
  ) => {
    const id = eventIdRef.current++;
    setEvents((prev) => [...prev, { id, time, actor, message, tone }]);
  };

  const resetSim = (nextLock?: boolean) => {
    clearTimers();
    if (typeof nextLock === 'boolean') {
      setLockingEnabled(nextLock);
    }
    setRunning(false);
    setAliceStatus('idle');
    setBobStatus('idle');
    setAliceProgress(0);
    setBobProgress(0);
    setLockHolder(null);
    setLockId(null);
    setSerial(14);
    setStateResources(['aws_vpc.main', 'aws_rds_cluster.prod (100GB)']);
    setOutcome('none');
    setEvents([
      {
        id: eventIdRef.current++,
        time: '0.0s',
        actor: 'State',
        message: 'Clean baseline at serial #14. Click "Alice & Bob Run apply Simultaneously" to start the race.',
        tone: 'info',
      },
    ]);
  };

  const runSimultaneousApply = () => {
    if (running) return;
    clearTimers();
    setRunning(true);
    setOutcome('none');
    setSerial(14);
    setStateResources(['aws_vpc.main', 'aws_rds_cluster.prod (100GB)']);
    setEvents([]);
    setAliceProgress(10);
    setBobProgress(10);

    if (!lockingEnabled) {
      // UNSAFE MODE: Race condition & lost update!
      setAliceStatus('applying');
      setBobStatus('applying');
      pushEvent('0.0s', 'Alice', 'Reads terraform.tfstate (serial #14) — NO LOCK acquired.', 'info');
      pushEvent('0.1s', 'Bob', 'Also reads terraform.tfstate (serial #14) simultaneously!', 'danger');

      const t1 = window.setTimeout(() => {
        setAliceProgress(55);
        setBobProgress(48);
        pushEvent('0.9s', 'Alice', 'Creates aws_security_group_rule.https in AWS API...', 'info');
        pushEvent('1.0s', 'Bob', 'Modifies aws_rds_cluster.prod → 200GB in AWS API...', 'info');
      }, 850);

      const t2 = window.setTimeout(() => {
        setAliceStatus('writing');
        setAliceProgress(95);
        setBobProgress(80);
        setSerial(15);
        setStateResources([
          'aws_vpc.main',
          'aws_security_group_rule.https',
          'aws_rds_cluster.prod (100GB)',
        ]);
        pushEvent(
          '1.7s',
          'Alice',
          'Writes serial #15 to state (includes aws_security_group_rule.https).',
          'success',
        );
      }, 1700);

      const t3 = window.setTimeout(() => {
        setAliceStatus('corrupted');
        setAliceProgress(100);
        setBobStatus('corrupted');
        setBobProgress(100);
        setSerial(15);
        // Bob's stale snapshot overwrites Alice's entry!
        setStateResources(['aws_vpc.main', 'aws_rds_cluster.prod (200GB)']);
        pushEvent(
          '2.4s',
          'Bob',
          'OVERWRITES state with stale snapshot! Alice’s aws_security_group_rule.https is ERASED from tfstate!',
          'danger',
        );
        pushEvent(
          '2.6s',
          'State',
          'CORRUPTED STATE: Resource exists in AWS but missing in state → next apply fails with DUPLICATE RESOURCE!',
          'danger',
        );
        setOutcome('corrupted');
        setRunning(false);
      }, 2500);

      timersRef.current = [t1, t2, t3];
    } else {
      // SAFE MODE: Remote State Lock!
      setAliceStatus('acquiring');
      setBobStatus('acquiring');
      pushEvent('0.0s', 'Alice', 'Requests remote state lock from S3 Lockfile / DynamoDB...', 'lock');

      const t1 = window.setTimeout(() => {
        setLockHolder('alice@acme.io');
        setLockId('9f4c-82a1-7e30');
        setAliceStatus('applying');
        setAliceProgress(35);
        pushEvent('0.3s', 'State', 'Lock ACQUIRED by alice@acme.io (ID: 9f4c-82a1-7e30).', 'lock');
      }, 400);

      const t2 = window.setTimeout(() => {
        setBobStatus('blocked');
        setBobProgress(15);
        pushEvent(
          '0.6s',
          'Bob',
          'Error acquiring the state lock! Held by alice@acme.io (OperationTypeApply). Aborting safely.',
          'error',
        );
      }, 950);

      const t3 = window.setTimeout(() => {
        setAliceProgress(78);
        pushEvent('1.4s', 'Alice', 'Creates aws_security_group_rule.https in AWS API...', 'info');
      }, 1550);

      const t4 = window.setTimeout(() => {
        setAliceStatus('done');
        setAliceProgress(100);
        setSerial(15);
        setStateResources([
          'aws_vpc.main',
          'aws_security_group_rule.https',
          'aws_rds_cluster.prod (100GB)',
        ]);
        setLockHolder(null);
        setLockId(null);
        pushEvent('2.3s', 'Alice', 'Writes serial #15 cleanly & RELEASES state lock.', 'success');
        setOutcome('blocked_safe');
        setRunning(false);
      }, 2350);

      timersRef.current = [t1, t2, t3, t4];
    }
  };

  const runBobRetry = () => {
    if (running || outcome !== 'blocked_safe') return;
    clearTimers();
    setRunning(true);
    setBobStatus('acquiring');
    setBobProgress(20);
    pushEvent('3.0s', 'Bob', 'Retries terraform apply now that lock is free...', 'lock');

    const t1 = window.setTimeout(() => {
      setLockHolder('bob@acme.io');
      setLockId('3d7b-11e9-a4c2');
      setBobStatus('applying');
      setBobProgress(60);
      pushEvent(
        '3.4s',
        'State',
        'Lock ACQUIRED by bob@acme.io (ID: 3d7b-11e9-a4c2). Reads fresh serial #15 (sees Alice’s HTTPS rule!).',
        'lock',
      );
    }, 550);

    const t2 = window.setTimeout(() => {
      setBobStatus('done');
      setBobProgress(100);
      setSerial(16);
      setStateResources([
        'aws_vpc.main',
        'aws_security_group_rule.https',
        'aws_rds_cluster.prod (200GB)',
      ]);
      setLockHolder(null);
      setLockId(null);
      pushEvent(
        '4.3s',
        'Bob',
        'Writes serial #16 & RELEASES lock! Both Alice’s and Bob’s changes are safely preserved.',
        'success',
      );
      setOutcome('both_safe');
      setRunning(false);
    }, 1500);

    timersRef.current = [t1, t2];
  };

  return (
    <InteractiveLab
      title="Remote State Locking Race Simulator"
      subtitle="See what happens when two engineers run terraform apply at the exact same second — with and without remote locking."
      badge="Lab 3 · State Locking"
      onReset={() => resetSim()}
    >
      {/* Locking Toggle + Trigger Row */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl border border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-1">
          <button
            type="button"
            disabled={running}
            onClick={() => resetSim(false)}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
              !lockingEnabled
                ? 'bg-rose-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:bg-zinc-100 dark:hover:bg-slate-800'
            }`}
          >
            <Unlock className="h-3.5 w-3.5" />
            State Locking: OFF (Local / Unsafe)
          </button>
          <button
            type="button"
            disabled={running}
            onClick={() => resetSim(true)}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
              lockingEnabled
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:bg-zinc-100 dark:hover:bg-slate-800'
            }`}
          >
            <Lock className="h-3.5 w-3.5" />
            State Locking: ON (Remote Lock)
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={running}
            onClick={runSimultaneousApply}
            className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 font-mono text-xs font-bold text-white shadow-md transition hover:opacity-95 disabled:opacity-50 cursor-pointer"
            style={{ background: 'linear-gradient(135deg, #7e22ce, #6366f1)' }}
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            Alice & Bob Run apply Simultaneously
          </button>

          {outcome === 'blocked_safe' && (
            <button
              type="button"
              disabled={running}
              onClick={runBobRetry}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 font-mono text-xs font-bold text-white shadow-md hover:bg-emerald-700 transition cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Retry Bob’s apply (Lock Free!)
            </button>
          )}
        </div>
      </div>

      {/* Main Arena: 2 Engineers -> Shared Remote State & Lock */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Left: Alice & Bob Lanes */}
        <div className="lg:col-span-6 space-y-3 flex flex-col justify-between">
          {/* Alice Card */}
          <div
            className={`rounded-xl border p-4 transition-all bg-white dark:bg-slate-900 ${
              aliceStatus === 'corrupted'
                ? 'border-rose-500 ring-2 ring-rose-500/20'
                : aliceStatus === 'done'
                  ? 'border-emerald-500/70'
                  : aliceStatus === 'applying' || aliceStatus === 'writing'
                    ? 'border-purple-500 ring-2 ring-purple-500/25'
                    : 'border-zinc-200 dark:border-slate-800'
            }`}
          >
            <div className="flex items-center justify-between gap-2 mb-2">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-purple-500/15 text-purple-600 dark:text-purple-400">
                  <User className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-900 dark:text-white">
                    Alice (Platform Eng)
                  </div>
                  <div className="font-mono text-[10.5px] text-slate-500">
                    + aws_security_group_rule.https
                  </div>
                </div>
              </div>
              <span
                className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-bold ${
                  aliceStatus === 'done'
                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                    : aliceStatus === 'corrupted'
                      ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                      : aliceStatus === 'idle'
                        ? 'bg-zinc-100 dark:bg-slate-800 text-slate-500'
                        : 'bg-purple-500/15 text-purple-700 dark:text-purple-300'
                }`}
              >
                {aliceStatus === 'corrupted'
                  ? 'write overwritten!'
                  : aliceStatus === 'done'
                    ? 'applied ✓'
                    : aliceStatus}
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-zinc-100 dark:bg-slate-800">
              <motion.div
                className={`h-full rounded-full ${
                  aliceStatus === 'corrupted'
                    ? 'bg-rose-500'
                    : aliceStatus === 'done'
                      ? 'bg-emerald-500'
                      : 'bg-purple-500'
                }`}
                animate={{ width: `${aliceProgress}%` }}
                transition={{ duration: 0.35 }}
              />
            </div>
          </div>

          {/* Bob Card */}
          <div
            className={`rounded-xl border p-4 transition-all bg-white dark:bg-slate-900 ${
              bobStatus === 'corrupted'
                ? 'border-rose-500 ring-2 ring-rose-500/20'
                : bobStatus === 'blocked'
                  ? 'border-amber-500 ring-2 ring-amber-500/25'
                  : bobStatus === 'done'
                    ? 'border-emerald-500/70'
                    : bobStatus === 'applying'
                      ? 'border-indigo-500 ring-2 ring-indigo-500/25'
                      : 'border-zinc-200 dark:border-slate-800'
            }`}
          >
            <div className="flex items-center justify-between gap-2 mb-2">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500/15 text-indigo-600 dark:text-indigo-400">
                  <User className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-900 dark:text-white">
                    Bob (Backend Eng)
                  </div>
                  <div className="font-mono text-[10.5px] text-slate-500">
                    ~ aws_rds_cluster.prod (200GB)
                  </div>
                </div>
              </div>
              <span
                className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-bold ${
                  bobStatus === 'blocked'
                    ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                    : bobStatus === 'done'
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                      : bobStatus === 'corrupted'
                        ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                        : bobStatus === 'idle'
                          ? 'bg-zinc-100 dark:bg-slate-800 text-slate-500'
                          : 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300'
                }`}
              >
                {bobStatus === 'blocked'
                  ? 'blocked by lock'
                  : bobStatus === 'corrupted'
                    ? 'clobbered Alice!'
                    : bobStatus === 'done'
                      ? 'applied ✓'
                      : bobStatus}
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-zinc-100 dark:bg-slate-800">
              <motion.div
                className={`h-full rounded-full ${
                  bobStatus === 'blocked'
                    ? 'bg-amber-500'
                    : bobStatus === 'corrupted'
                      ? 'bg-rose-500'
                      : bobStatus === 'done'
                        ? 'bg-emerald-500'
                        : 'bg-indigo-500'
                }`}
                animate={{ width: `${bobProgress}%` }}
                transition={{ duration: 0.35 }}
              />
            </div>

            {bobStatus === 'blocked' && (
              <motion.div
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-3 rounded-lg border border-amber-500/40 bg-[#0d1117] p-2.5 font-mono text-[10.5px] leading-4 text-amber-300"
              >
                <div className="font-bold text-rose-400">Error: Error acquiring the state lock</div>
                <div className="text-slate-300 mt-1">
                  Lock Info: ID: 9f4c-82a1-7e30 · Who: alice@acme.io
                </div>
                <div className="text-slate-400">Operation: OperationTypeApply (safe abort!)</div>
              </motion.div>
            )}
          </div>
        </div>

        {/* Right: Central Remote Backend + Lock Status */}
        <div className="lg:col-span-6 rounded-xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-3 border-b border-zinc-200/80 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <Database className="h-4 w-4 text-purple-600 dark:text-purple-400" />
                <div>
                  <div className="text-xs font-bold text-slate-900 dark:text-white">
                    {lockingEnabled
                      ? 's3://acme-tf-state/prod.tfstate'
                      : 'local / unlocked prod.tfstate'}
                  </div>
                  <div className="font-mono text-[10px] text-slate-500">
                    serial: #{serial}
                  </div>
                </div>
              </div>

              {/* Live Lock Pill */}
              {lockingEnabled ? (
                lockHolder ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 border border-amber-500/40 px-2.5 py-1 font-mono text-[10px] font-bold text-amber-700 dark:text-amber-300">
                    <Lock className="h-3 w-3" />
                    LOCKED: {lockHolder} ({lockId})
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-1 font-mono text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                    <ShieldCheck className="h-3 w-3" />
                    Lock Ready (Unlocked)
                  </span>
                )
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-500/15 border border-rose-500/30 px-2.5 py-1 font-mono text-[10px] font-bold text-rose-700 dark:text-rose-300">
                  <ShieldAlert className="h-3 w-3" />
                  NO LOCKING
                </span>
              )}
            </div>

            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
              Resources Tracked in State File
            </div>
            <div className="space-y-1.5">
              {stateResources.map((res) => (
                <motion.div
                  key={res}
                  layout
                  initial={{ opacity: 0, x: -6 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="flex items-center justify-between rounded-lg border border-zinc-200 dark:border-slate-800 bg-zinc-50 dark:bg-slate-950 px-3 py-2 font-mono text-[11.5px] text-slate-800 dark:text-slate-200"
                >
                  <span>{res}</span>
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                </motion.div>
              ))}

              {outcome === 'corrupted' && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="flex items-center justify-between rounded-lg border border-dashed border-rose-500 bg-rose-500/10 px-3 py-2 font-mono text-[11px] text-rose-700 dark:text-rose-300"
                >
                  <span className="line-through">aws_security_group_rule.https</span>
                  <span className="font-bold">LOST FROM STATE!</span>
                </motion.div>
              )}
            </div>
          </div>

          {/* Outcome Banner */}
          <AnimatePresence>
            {outcome !== 'none' && (
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                className={`mt-4 rounded-xl border p-3 text-xs leading-relaxed ${
                  outcome === 'corrupted'
                    ? 'border-rose-500/50 bg-rose-500/12 text-rose-900 dark:text-rose-200'
                    : outcome === 'both_safe'
                      ? 'border-emerald-500/50 bg-emerald-500/12 text-emerald-900 dark:text-emerald-200'
                      : 'border-amber-500/50 bg-amber-500/12 text-amber-900 dark:text-amber-200'
                }`}
              >
                {outcome === 'corrupted' ? (
                  <div className="flex items-start gap-2">
                    <XCircle className="h-4 w-4 shrink-0 text-rose-500 mt-0.5" />
                    <div>
                      <strong>DUPLICATE RESOURCE / CORRUPTED STATE!</strong> Both writes collided.
                      Alice’s HTTPS rule still exists in AWS, but Bob overwrote{' '}
                      <code>terraform.tfstate</code> without it. The next run will try to create it
                      a second time and fail!
                    </div>
                  </div>
                ) : outcome === 'blocked_safe' ? (
                  <div className="flex items-start gap-2">
                    <AlertTriangle className="h-4 w-4 shrink-0 text-amber-500 mt-0.5" />
                    <div>
                      <strong>Collision prevented!</strong> Bob was cleanly blocked while Alice held
                      the lock. Now that Alice finished, click{' '}
                      <strong>“Retry Bob’s apply”</strong> above to complete Bob’s change safely.
                    </div>
                  </div>
                ) : (
                  <div className="flex items-start gap-2">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500 mt-0.5" />
                    <div>
                      <strong>Team safety verified!</strong> Serial progressed cleanly #14 → #15 →
                      #16 with zero lost updates. Both Alice’s HTTPS rule and Bob’s 200GB RDS resize
                      are tracked in state.
                    </div>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Race Event Timeline Log */}
      <div className="mt-4 overflow-hidden rounded-xl border border-slate-800 bg-[#0b101d] p-3.5 font-mono text-[11.5px] space-y-1.5">
        {events.map((ev) => (
          <div key={ev.id} className="flex items-start gap-2.5 leading-5">
            <span className="text-slate-500 shrink-0 w-9">{ev.time}</span>
            <span
              className={`shrink-0 rounded px-1.5 py-0.2 text-[10px] font-bold ${
                ev.actor === 'Alice'
                  ? 'bg-purple-500/20 text-purple-300'
                  : ev.actor === 'Bob'
                    ? 'bg-indigo-500/20 text-indigo-300'
                    : 'bg-slate-700 text-slate-200'
              }`}
            >
              {ev.actor}
            </span>
            <span
              className={
                ev.tone === 'danger'
                  ? 'text-rose-400 font-semibold'
                  : ev.tone === 'error'
                    ? 'text-amber-300'
                    : ev.tone === 'success'
                      ? 'text-emerald-400'
                      : ev.tone === 'lock'
                        ? 'text-sky-300'
                        : 'text-slate-300'
              }
            >
              {ev.message}
            </span>
          </div>
        ))}
      </div>
    </InteractiveLab>
  );
}
