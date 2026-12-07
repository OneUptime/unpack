import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  AlertOctagon,
  CheckCircle2,
  HeartPulse,
  Rocket,
  RotateCcw,
  ShieldCheck,
  Skull,
} from 'lucide-react';
import { InteractiveLab } from '../../components/LearningBlocks';

type VersionTag = 'v1.0' | 'v2.0' | 'v2.1' | 'v2.2';
type PodRolloutState =
  | 'Starting'
  | 'Ready'
  | 'ReadinessFailed'
  | 'LivenessFailed'
  | 'CrashLoopBackOff'
  | 'Terminating';

interface RolloutPod {
  id: string;
  name: string;
  version: VersionTag;
  revision: 1 | 2;
  state: PodRolloutState;
  inEndpoints: boolean;
  readinessText: string;
  livenessText: string;
  restarts: number;
}

const INITIAL_FLEET: RolloutPod[] = [
  {
    id: 'v1-1',
    name: 'shop-v1-a4f1',
    version: 'v1.0',
    revision: 1,
    state: 'Ready',
    inEndpoints: true,
    readinessText: '/ready 200',
    livenessText: '/healthz 200',
    restarts: 0,
  },
  {
    id: 'v1-2',
    name: 'shop-v1-b9c2',
    version: 'v1.0',
    revision: 1,
    state: 'Ready',
    inEndpoints: true,
    readinessText: '/ready 200',
    livenessText: '/healthz 200',
    restarts: 0,
  },
  {
    id: 'v1-3',
    name: 'shop-v1-d3e8',
    version: 'v1.0',
    revision: 1,
    state: 'Ready',
    inEndpoints: true,
    readinessText: '/ready 200',
    livenessText: '/healthz 200',
    restarts: 0,
  },
  {
    id: 'v1-4',
    name: 'shop-v1-f7a5',
    version: 'v1.0',
    revision: 1,
    state: 'Ready',
    inEndpoints: true,
    readinessText: '/ready 200',
    livenessText: '/healthz 200',
    restarts: 0,
  },
];

export function RolloutProbesLab() {
  const [pods, setPods] = useState<RolloutPod[]>(INITIAL_FLEET);
  const [targetVersion, setTargetVersion] = useState<VersionTag>('v1.0');
  const [rolloutStatus, setRolloutStatus] = useState<
    'idle' | 'rolling' | 'complete' | 'halted-readiness' | 'halted-crashloop'
  >('idle');
  const [narration, setNarration] = useState(
    '4/4 v1.0 Pods are serving live traffic. Launch a healthy rollout or inject a buggy release to see probes protect users.',
  );
  const [trafficTick, setTrafficTick] = useState(0);

  const timersRef = useRef<number[]>([]);
  const seqRef = useRef(20);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((t) => window.clearTimeout(t));
    timersRef.current = [];
  }, []);

  useEffect(() => {
    const iv = window.setInterval(() => {
      setTrafficTick((t) => (t + 1) % 100);
    }, 850);
    return () => {
      window.clearInterval(iv);
      clearTimers();
    };
  }, [clearTimers]);

  const schedule = useCallback((ms: number, fn: () => void) => {
    const id = window.setTimeout(() => {
      timersRef.current = timersRef.current.filter((t) => t !== id);
      fn();
    }, ms);
    timersRef.current.push(id);
  }, []);

  const deployHealthyV2 = () => {
    clearTimers();
    setPods(INITIAL_FLEET);
    setTargetVersion('v2.0');
    setRolloutStatus('rolling');
    setNarration(
      'Starting RollingUpdate (maxSurge: 1, maxUnavailable: 0) → spinning up 1 surge Pod of v2.0 before stopping any v1.0 Pod.',
    );

    const v1Order = ['v1-1', 'v1-2', 'v1-3', 'v1-4'];
    const v2Tags = ['k1x9', 'm4p2', 'q8r5', 'z2w7'];

    v1Order.forEach((oldId, idx) => {
      const base = idx * 1750;
      const newId = `v2-${idx + 1}`;
      const newName = `shop-v2-${v2Tags[idx]}`;

      // 1. Surge new pod
      schedule(base + 150, () => {
        setPods((prev) => [
          ...prev,
          {
            id: newId,
            name: newName,
            version: 'v2.0',
            revision: 2,
            state: 'Starting',
            inEndpoints: false,
            readinessText: '/ready ...',
            livenessText: '/healthz ...',
            restarts: 0,
          },
        ]);
        setNarration(
          `Step ${idx + 1}/4: Created surge Pod ${newName} (5 total Pods temporarily). Running Startup & Readiness probes...`,
        );
      });

      // 2. Readiness passes -> enters Endpoints, old pod starts Terminating
      schedule(base + 900, () => {
        setPods((prev) =>
          prev.map((p) => {
            if (p.id === newId) {
              return {
                ...p,
                state: 'Ready',
                inEndpoints: true,
                readinessText: '/ready 200',
                livenessText: '/healthz 200',
              };
            }
            if (p.id === oldId) {
              return {
                ...p,
                state: 'Terminating',
                inEndpoints: false,
                readinessText: 'draining...',
              };
            }
            return p;
          }),
        );
        setNarration(
          `${newName} passed /ready 200 OK → added to Service traffic. Gracefully terminating ${oldId} (zero dropped requests!).`,
        );
      });

      // 3. Remove terminated v1 pod
      schedule(base + 1550, () => {
        setPods((prev) => prev.filter((p) => p.id !== oldId));
        if (idx === v1Order.length - 1) {
          setRolloutStatus('complete');
          setNarration(
            'Rollout complete! 4/4 v2.0 Pods Ready. Old ReplicaSet (rev 1) stays at 0 replicas for instant rollback.',
          );
        }
      });
    });
  };

  const deployBuggyReadiness = () => {
    clearTimers();
    setPods(INITIAL_FLEET);
    setTargetVersion('v2.1');
    setRolloutStatus('rolling');
    seqRef.current += 1;
    const badId = `v21-${seqRef.current}`;
    const badName = 'shop-v21-err1';

    setNarration(
      'Deploying v2.1 (missing DB connection string). Creating 1 surge Pod while keeping all 4 v1.0 Pods serving...',
    );

    schedule(250, () => {
      setPods((prev) => [
        ...prev,
        {
          id: badId,
          name: badName,
          version: 'v2.1',
          revision: 2,
          state: 'Starting',
          inEndpoints: false,
          readinessText: '/ready probing...',
          livenessText: '/healthz 200',
          restarts: 0,
        },
      ]);
    });

    schedule(1200, () => {
      setPods((prev) =>
        prev.map((p) =>
          p.id === badId
            ? {
                ...p,
                state: 'ReadinessFailed',
                inEndpoints: false,
                readinessText: '/ready 503 FAIL',
                livenessText: '/healthz 200',
              }
            : p,
        ),
      );
      setRolloutStatus('halted-readiness');
      setNarration(
        'Readiness probe failed (503)! Kubernetes paused the rollout and excluded v2.1 from Service Endpoints — 100% of users stayed on healthy v1.0! Click "kubectl rollout undo" to clean up.',
      );
    });
  };

  const deployCrashingLiveness = () => {
    clearTimers();
    setPods(INITIAL_FLEET);
    setTargetVersion('v2.2');
    setRolloutStatus('rolling');
    seqRef.current += 1;
    const crashId = `v22-${seqRef.current}`;
    const crashName = 'shop-v22-oom9';

    setNarration(
      'Deploying v2.2 (contains deadlock bug). Creating 1 surge Pod while 4 v1.0 Pods remain untouched...',
    );

    schedule(250, () => {
      setPods((prev) => [
        ...prev,
        {
          id: crashId,
          name: crashName,
          version: 'v2.2',
          revision: 2,
          state: 'Starting',
          inEndpoints: false,
          readinessText: '/ready 503',
          livenessText: '/healthz probing...',
          restarts: 0,
        },
      ]);
    });

    schedule(1100, () => {
      setPods((prev) =>
        prev.map((p) =>
          p.id === crashId
            ? {
                ...p,
                state: 'LivenessFailed',
                inEndpoints: false,
                readinessText: '/ready 503',
                livenessText: '/healthz TIMEOUT (1/3)',
                restarts: 1,
              }
            : p,
        ),
      );
      setNarration(
        'Liveness probe failed! Kubelet kills the deadlocked container and restarts it (Restart #1)...',
      );
    });

    schedule(2100, () => {
      setPods((prev) =>
        prev.map((p) =>
          p.id === crashId
            ? {
                ...p,
                state: 'CrashLoopBackOff',
                inEndpoints: false,
                readinessText: '/ready 503',
                livenessText: '/healthz FAIL → backoff 20s',
                restarts: 3,
              }
            : p,
        ),
      );
      setRolloutStatus('halted-crashloop');
      setNarration(
        'Repeated liveness failures triggered CrashLoopBackOff (exponential backoff: 10s → 20s → 40s). Rollout halted automatically — zero user impact!',
      );
    });
  };

  const handleRollback = () => {
    clearTimers();
    setTargetVersion('v1.0');
    setRolloutStatus('rolling');
    setNarration(
      'Running: kubectl rollout undo deployment/shop → scaling ReplicaSet rev 1 (v1.0) back to 4 and terminating rev 2 immediately!',
    );

    setPods((prev) =>
      prev.map((p) =>
        p.revision === 2
          ? { ...p, state: 'Terminating', inEndpoints: false, readinessText: 'rolling back...' }
          : p,
      ),
    );

    schedule(650, () => {
      setPods(INITIAL_FLEET);
      setRolloutStatus('idle');
      setNarration(
        'Instant rollback complete! ReplicaSet rev 1 (v1.0) restored to 4/4 Ready with zero container rebuilds.',
      );
    });
  };

  const handleReset = () => {
    clearTimers();
    setPods(INITIAL_FLEET);
    setTargetVersion('v1.0');
    setRolloutStatus('idle');
    setNarration(
      '4/4 v1.0 Pods are serving live traffic. Launch a healthy rollout or inject a buggy release to see probes protect users.',
    );
  };

  const rev1Pods = pods.filter((p) => p.revision === 1);
  const rev2Pods = pods.filter((p) => p.revision === 2);
  const activeEndpoints = pods.filter((p) => p.inEndpoints);
  const canRollback =
    rev2Pods.length > 0 || rolloutStatus === 'complete' || targetVersion !== 'v1.0';

  return (
    <InteractiveLab
      title="Rolling Update, Health Probes & Instant Rollback Simulator"
      subtitle="Compare healthy zero-downtime rollouts against failing Readiness and Liveness probes."
      badge="Lab 02 · Rollouts & Probes"
      onReset={handleReset}
    >
      <div className="space-y-4">
        {/* Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-950/75 p-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={deployHealthyV2}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 px-3 py-1.5 text-xs font-bold text-white shadow-xs transition cursor-pointer"
            >
              <Rocket className="h-3.5 w-3.5" />
              Deploy Healthy v2.0
            </button>
            <button
              type="button"
              onClick={deployBuggyReadiness}
              className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/12 hover:bg-amber-500/20 px-3 py-1.5 text-xs font-bold text-amber-800 dark:text-amber-300 transition cursor-pointer"
            >
              <AlertOctagon className="h-3.5 w-3.5" />
              Deploy Buggy v2.1 (Readiness Fail)
            </button>
            <button
              type="button"
              onClick={deployCrashingLiveness}
              className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-500/12 hover:bg-rose-500/20 px-3 py-1.5 text-xs font-bold text-rose-700 dark:text-rose-300 transition cursor-pointer"
            >
              <Skull className="h-3.5 w-3.5" />
              Deploy Crashing v2.2 (Liveness Fail)
            </button>
          </div>

          <button
            type="button"
            onClick={handleRollback}
            disabled={!canRollback}
            className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-500/40 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-35 disabled:cursor-not-allowed px-3 py-1.5 font-mono text-xs font-bold text-white shadow-xs transition cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            kubectl rollout undo
          </button>
        </div>

        {/* Live User Traffic Protection Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-500/30 bg-emerald-50/70 dark:bg-emerald-950/25 px-4 py-2.5">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-5 w-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-emerald-950 dark:text-emerald-200">
                  Live Production Traffic: 100% HTTP 200 OK
                </span>
                <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-800 dark:text-emerald-300">
                  {activeEndpoints.length} Ready Endpoints
                </span>
              </div>
              <div className="font-mono text-[10.5px] text-emerald-800/80 dark:text-emerald-300/80">
                Strategy: maxSurge=1, maxUnavailable=0 · Serving:{' '}
                {activeEndpoints.map((p) => p.version).filter((v, i, a) => a.indexOf(v) === i).join(' + ')}
              </div>
            </div>
          </div>

          {/* Animated packet dots */}
          <div className="flex items-center gap-1.5">
            {[0, 1, 2, 3, 4].map((dot) => (
              <motion.span
                key={dot}
                animate={{
                  opacity: (trafficTick + dot) % 5 === 0 ? 1 : 0.3,
                  scale: (trafficTick + dot) % 5 === 0 ? 1.25 : 0.9,
                }}
                transition={{ duration: 0.3 }}
                className="h-2 w-2 rounded-full bg-emerald-500"
              />
            ))}
            <span className="ml-1 font-mono text-[10.5px] font-semibold text-emerald-700 dark:text-emerald-300">
              120 req/s
            </span>
          </div>
        </div>

        {/* Narration Box */}
        <div
          className={`rounded-xl border px-3.5 py-2.5 text-xs font-medium leading-relaxed ${
            rolloutStatus === 'halted-crashloop'
              ? 'border-rose-500/40 bg-rose-50/70 dark:bg-rose-950/30 text-rose-900 dark:text-rose-200'
              : rolloutStatus === 'halted-readiness'
                ? 'border-amber-500/40 bg-amber-50/70 dark:bg-amber-950/30 text-amber-950 dark:text-amber-200'
                : 'border-indigo-200 dark:border-indigo-800/60 bg-indigo-50/70 dark:bg-indigo-950/30 text-indigo-950 dark:text-indigo-200'
          }`}
        >
          {narration}
        </div>

        {/* Two ReplicaSet Lanes */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <ReplicaSetLane
            title="ReplicaSet · Revision 1 (v1.0)"
            badge={rev1Pods.length > 0 ? `${rev1Pods.length} pods` : '0 pods (kept for rollback)'}
            accent="indigo"
            pods={rev1Pods}
            trafficTick={trafficTick}
          />
          <ReplicaSetLane
            title={`ReplicaSet · Revision 2 (${targetVersion === 'v1.0' ? 'v2.x' : targetVersion})`}
            badge={rev2Pods.length > 0 ? `${rev2Pods.length} pods` : 'not deployed'}
            accent={
              targetVersion === 'v2.0'
                ? 'emerald'
                : targetVersion === 'v2.1'
                  ? 'amber'
                  : targetVersion === 'v2.2'
                    ? 'rose'
                    : 'slate'
            }
            pods={rev2Pods}
            trafficTick={trafficTick}
          />
        </div>

        {/* Probe Quick Legend */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-[11.5px]">
          <div className="rounded-lg border border-zinc-200 dark:border-slate-800 bg-white/80 dark:bg-slate-950/60 px-3 py-2">
            <span className="font-bold text-indigo-600 dark:text-indigo-400">Startup Probe:</span>{' '}
            <span className="text-slate-600 dark:text-slate-400">
              Gives slow-booting apps time before Liveness checks begin.
            </span>
          </div>
          <div className="rounded-lg border border-zinc-200 dark:border-slate-800 bg-white/80 dark:bg-slate-950/60 px-3 py-2">
            <span className="font-bold text-amber-600 dark:text-amber-400">Readiness Probe:</span>{' '}
            <span className="text-slate-600 dark:text-slate-400">
              Fails → Pod removed from Service traffic, NOT restarted.
            </span>
          </div>
          <div className="rounded-lg border border-zinc-200 dark:border-slate-800 bg-white/80 dark:bg-slate-950/60 px-3 py-2">
            <span className="font-bold text-rose-600 dark:text-rose-400">Liveness Probe:</span>{' '}
            <span className="text-slate-600 dark:text-slate-400">
              Fails → Kubelet kills &amp; restarts container (CrashLoopBackOff).
            </span>
          </div>
        </div>
      </div>
    </InteractiveLab>
  );
}

function ReplicaSetLane({
  title,
  badge,
  accent,
  pods,
  trafficTick,
}: {
  title: string;
  badge: string;
  accent: 'indigo' | 'emerald' | 'amber' | 'rose' | 'slate';
  pods: RolloutPod[];
  trafficTick: number;
}) {
  const headerAccent = {
    indigo: 'text-indigo-700 dark:text-indigo-300 bg-indigo-500/12',
    emerald: 'text-emerald-700 dark:text-emerald-300 bg-emerald-500/12',
    amber: 'text-amber-800 dark:text-amber-300 bg-amber-500/15',
    rose: 'text-rose-700 dark:text-rose-300 bg-rose-500/15',
    slate: 'text-slate-500 dark:text-slate-400 bg-zinc-200/70 dark:bg-slate-800',
  }[accent];

  return (
    <div className="rounded-2xl border border-zinc-200 dark:border-slate-800 bg-white/90 dark:bg-slate-950/70 p-3.5">
      <div className="flex items-center justify-between gap-2 mb-3">
        <span className="font-mono text-xs font-bold text-slate-900 dark:text-white">{title}</span>
        <span className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-bold ${headerAccent}`}>
          {badge}
        </span>
      </div>

      <div className="space-y-2 min-h-[210px]">
        <AnimatePresence mode="popLayout">
          {pods.length === 0 ? (
            <div className="flex h-[200px] items-center justify-center rounded-xl border border-dashed border-zinc-200 dark:border-slate-800 text-xs text-slate-400 dark:text-slate-500 font-mono">
              replicas: 0
            </div>
          ) : (
            pods.map((pod, idx) => {
              const receivingTraffic = pod.inEndpoints && (trafficTick + idx) % 2 === 0;
              const borderClass =
                pod.state === 'Ready'
                  ? 'border-emerald-500/35 bg-emerald-50/40 dark:bg-emerald-950/15'
                  : pod.state === 'ReadinessFailed'
                    ? 'border-amber-500/50 bg-amber-50/60 dark:bg-amber-950/25'
                    : pod.state === 'CrashLoopBackOff' || pod.state === 'LivenessFailed'
                      ? 'border-rose-500/55 bg-rose-50/70 dark:bg-rose-950/30'
                      : pod.state === 'Terminating'
                        ? 'border-zinc-300 dark:border-slate-700 bg-zinc-100/70 dark:bg-slate-900 opacity-65'
                        : 'border-indigo-400/50 bg-indigo-50/50 dark:bg-indigo-950/20';

              return (
                <motion.div
                  key={pod.id}
                  layout
                  initial={{ opacity: 0, y: -8, scale: 0.94 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9, y: 8 }}
                  transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                  className={`rounded-xl border p-2.5 ${borderClass}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-extrabold ${
                          pod.version === 'v1.0'
                            ? 'bg-indigo-600 text-white'
                            : pod.version === 'v2.0'
                              ? 'bg-emerald-600 text-white'
                              : pod.version === 'v2.1'
                                ? 'bg-amber-600 text-white'
                                : 'bg-rose-600 text-white'
                        }`}
                      >
                        {pod.version}
                      </span>
                      <span className="font-mono text-[11.5px] font-bold text-slate-900 dark:text-white truncate">
                        {pod.name}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {pod.inEndpoints ? (
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[9.5px] font-bold transition-colors ${
                            receivingTraffic
                              ? 'bg-emerald-500 text-white'
                              : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          }`}
                        >
                          <Activity className="h-2.5 w-2.5" />
                          In Traffic
                        </span>
                      ) : (
                        <span className="rounded-full bg-zinc-200/80 dark:bg-slate-800 px-2 py-0.5 font-mono text-[9.5px] font-bold text-slate-600 dark:text-slate-400">
                          No Traffic
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Probes Row */}
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-1.5 font-mono text-[10px]">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 ${
                          pod.readinessText.includes('200')
                            ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300'
                            : pod.readinessText.includes('503')
                              ? 'bg-amber-500/20 text-amber-800 dark:text-amber-300 font-bold'
                              : 'bg-zinc-200/70 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        <CheckCircle2 className="h-2.5 w-2.5" />
                        Ready: {pod.readinessText}
                      </span>

                      <span
                        className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 ${
                          pod.livenessText.includes('200')
                            ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300'
                            : pod.livenessText.includes('FAIL') || pod.livenessText.includes('TIMEOUT')
                              ? 'bg-rose-500/20 text-rose-700 dark:text-rose-300 font-bold'
                              : 'bg-zinc-200/70 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        <HeartPulse className="h-2.5 w-2.5" />
                        Live: {pod.livenessText}
                      </span>
                    </div>

                    {pod.restarts > 0 && (
                      <span className="rounded bg-rose-600 px-1.5 py-0.5 text-[9.5px] font-bold text-white">
                        {pod.state} · Restarts: {pod.restarts}
                      </span>
                    )}
                  </div>
                </motion.div>
              );
            })
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
