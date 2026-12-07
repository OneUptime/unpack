import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Activity, Cpu, RefreshCw, Server, Skull, Zap } from 'lucide-react';

type HeroPodStatus = 'Running' | 'Terminating' | 'Pending' | 'ContainerCreating';

interface HeroPod {
  id: string;
  name: string;
  node: 'node-a' | 'node-b';
  ip: string;
  status: HeroPodStatus;
}

const HASH_ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789';

function makePodHash(seed: number): string {
  let out = '';
  let n = seed * 2654435761;
  for (let i = 0; i < 5; i++) {
    n = Math.abs((n * 31 + i * 17 + 7) | 0);
    out += HASH_ALPHABET[n % HASH_ALPHABET.length];
  }
  return out;
}

const INITIAL_PODS: HeroPod[] = [
  { id: 'pod-1', name: 'api-7d4b9', node: 'node-a', ip: '10.244.1.14', status: 'Running' },
  { id: 'pod-2', name: 'api-9f2c1', node: 'node-a', ip: '10.244.1.18', status: 'Running' },
  { id: 'pod-3', name: 'api-3e8a4', node: 'node-b', ip: '10.244.2.21', status: 'Running' },
];

export function HeroClusterVisual() {
  const [pods, setPods] = useState<HeroPod[]>(INITIAL_PODS);
  const [healCount, setHealCount] = useState(0);
  const [lastEvent, setLastEvent] = useState(
    'Cluster steady: 3/3 replicas healthy across 2 worker nodes.',
  );
  const [controllerActive, setControllerActive] = useState(false);

  const counterRef = useRef(10);
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((t) => window.clearTimeout(t));
    };
  }, []);

  const scheduleTimer = (fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      timersRef.current = timersRef.current.filter((t) => t !== id);
      fn();
    }, ms);
    timersRef.current.push(id);
  };

  const runningCount = pods.filter((p) => p.status === 'Running').length;
  const isReconciling = runningCount < 3 || pods.some((p) => p.status !== 'Running');

  const killPod = (targetId?: string) => {
    const candidates = pods.filter((p) => p.status === 'Running');
    if (candidates.length === 0) return;

    const victim =
      (targetId ? candidates.find((p) => p.id === targetId) : undefined) ??
      candidates[candidates.length - 1];
    if (!victim) return;

    counterRef.current += 1;
    const seq = counterRef.current;
    const replacementId = `pod-${seq}`;
    const replacementName = `api-${makePodHash(seq)}`;
    const targetNode: 'node-a' | 'node-b' = victim.node;
    const ipLastOctet = 30 + (seq % 180);
    const replacementIp =
      targetNode === 'node-a' ? `10.244.1.${ipLastOctet}` : `10.244.2.${ipLastOctet}`;

    // Step 1: Victim enters Terminating
    setControllerActive(true);
    setLastEvent(`Pod ${victim.name} killed → Terminating (Actual: ${candidates.length - 1}/3)`);
    setPods((prev) =>
      prev.map((p) => (p.id === victim.id ? { ...p, status: 'Terminating' } : p)),
    );

    // Step 2: ReplicaSet Controller creates replacement in Pending
    scheduleTimer(() => {
      setLastEvent(`ReplicaSet detected drift → created ${replacementName} (Pending)`);
      setPods((prev) => [
        ...prev,
        {
          id: replacementId,
          name: replacementName,
          node: targetNode,
          ip: 'assigning...',
          status: 'Pending',
        },
      ]);
    }, 550);

    // Step 3: Scheduler binds to node, Kubelet pulls & starts container; victim finishes terminating
    scheduleTimer(() => {
      setLastEvent(`Scheduler bound ${replacementName} → ${targetNode} (ContainerCreating)`);
      setPods((prev) =>
        prev
          .filter((p) => p.id !== victim.id)
          .map((p) =>
            p.id === replacementId
              ? { ...p, status: 'ContainerCreating', ip: replacementIp }
              : p,
          ),
      );
    }, 1250);

    // Step 4: Replacement passes readiness and becomes Running
    scheduleTimer(() => {
      setPods((prev) =>
        prev.map((p) => (p.id === replacementId ? { ...p, status: 'Running' } : p)),
      );
      setHealCount((c) => c + 1);
      setLastEvent(`Self-healed! ${replacementName} is Running (${replacementIp}) — 3/3 Ready.`);
      scheduleTimer(() => {
        setControllerActive(false);
      }, 450);
    }, 2050);
  };

  const renderStatusPill = (status: HeroPodStatus) => {
    switch (status) {
      case 'Running':
        return {
          badge: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
          dot: 'bg-emerald-500',
          card: 'border-emerald-500/25 bg-white dark:bg-slate-900',
        };
      case 'Terminating':
        return {
          badge: 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30',
          dot: 'bg-rose-500 animate-ping',
          card: 'border-rose-500/40 bg-rose-50/70 dark:bg-rose-950/30',
        };
      case 'Pending':
        return {
          badge: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30',
          dot: 'bg-amber-500 animate-pulse',
          card: 'border-dashed border-amber-500/50 bg-amber-50/60 dark:bg-amber-950/25',
        };
      case 'ContainerCreating':
        return {
          badge: 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-indigo-500/30',
          dot: 'bg-indigo-500 animate-pulse',
          card: 'border-indigo-500/40 bg-indigo-50/60 dark:bg-indigo-950/30',
        };
    }
  };

  const nodes: { id: 'node-a' | 'node-b'; label: string; zone: string }[] = [
    { id: 'node-a', label: 'worker-node-a', zone: 'us-east-1a' },
    { id: 'node-b', label: 'worker-node-b', zone: 'us-east-1b' },
  ];

  return (
    <div className="relative overflow-hidden rounded-2xl border border-zinc-200/90 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 shadow-[0_20px_50px_rgba(79,70,229,0.12)] dark:shadow-[0_20px_50px_rgba(0,0,0,0.55)]">
      {/* Top Chrome */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200/80 dark:border-slate-800 bg-zinc-50/90 dark:bg-slate-950/80 px-4 py-3">
        <div className="flex items-center gap-2">
          <span
            className={`h-2.5 w-2.5 rounded-full ${
              isReconciling ? 'bg-amber-500 animate-pulse' : 'bg-emerald-500'
            }`}
          />
          <span className="font-mono text-xs font-bold text-slate-900 dark:text-white">
            live-cluster
          </span>
          <span className="rounded-md bg-indigo-500/12 px-2 py-0.5 font-mono text-[10.5px] font-semibold text-indigo-700 dark:text-indigo-300">
            Desired: 3 · Ready: {runningCount}
          </span>
        </div>

        <button
          type="button"
          onClick={() => killPod()}
          disabled={runningCount === 0}
          className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 disabled:opacity-45 px-3 py-1.5 text-xs font-bold text-white shadow-sm transition active:scale-95 cursor-pointer"
        >
          <Skull className="h-3.5 w-3.5" />
          Kill a Pod
        </button>
      </div>

      <div className="bg-dot-grid p-4 space-y-3.5">
        {/* Control Plane Reconciliation Strip */}
        <div
          className={`flex items-center justify-between gap-3 rounded-xl border px-3 py-2 transition-colors duration-300 ${
            controllerActive || isReconciling
              ? 'border-indigo-500/60 bg-indigo-500/12 dark:bg-indigo-500/20'
              : 'border-zinc-200 dark:border-slate-800 bg-white/90 dark:bg-slate-950/70'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <div
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
                controllerActive || isReconciling
                  ? 'bg-indigo-600 text-white'
                  : 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-400'
              }`}
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${controllerActive || isReconciling ? 'animate-spin' : ''}`}
              />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="font-mono text-[11px] font-bold text-slate-900 dark:text-white">
                  Control Plane
                </span>
                <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400 hidden sm:inline">
                  reconcile loop
                </span>
              </div>
              <div className="text-[11px] text-slate-600 dark:text-slate-300 truncate">
                {isReconciling
                  ? 'Actual ≠ Desired → Self-healing in progress...'
                  : 'Actual == Desired (replicas: 3)'}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <Zap
              className={`h-3.5 w-3.5 ${
                healCount > 0 ? 'text-amber-500' : 'text-slate-400 dark:text-slate-600'
              }`}
            />
            <span className="font-mono text-[11px] font-bold text-slate-700 dark:text-slate-200">
              {healCount} {healCount === 1 ? 'heal' : 'heals'}
            </span>
          </div>
        </div>

        {/* 2 Worker Nodes Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {nodes.map((node) => {
            const nodePods = pods.filter((p) => p.node === node.id);
            return (
              <div
                key={node.id}
                className="rounded-xl border border-zinc-200/90 dark:border-slate-800 bg-white/90 dark:bg-slate-950/75 p-3"
              >
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <div className="flex items-center gap-1.5">
                    <Server className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
                    <span className="font-mono text-[11.5px] font-bold text-slate-900 dark:text-white">
                      {node.label}
                    </span>
                  </div>
                  <span className="font-mono text-[10px] text-slate-400 dark:text-slate-500">
                    {node.zone}
                  </span>
                </div>

                <div className="space-y-2 min-h-[116px]">
                  <AnimatePresence mode="popLayout">
                    {nodePods.map((pod) => {
                      const styles = renderStatusPill(pod.status);
                      return (
                        <motion.div
                          key={pod.id}
                          layout
                          initial={{ opacity: 0, scale: 0.88, y: -8 }}
                          animate={{ opacity: 1, scale: 1, y: 0 }}
                          exit={{ opacity: 0, scale: 0.84, y: 8 }}
                          transition={{ type: 'spring', stiffness: 360, damping: 26 }}
                          className={`group rounded-lg border p-2 shadow-xs transition-colors ${styles.card}`}
                        >
                          <div className="flex items-center justify-between gap-1.5">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span className={`h-2 w-2 rounded-full shrink-0 ${styles.dot}`} />
                              <span className="font-mono text-[11px] font-bold text-slate-900 dark:text-white truncate">
                                {pod.name}
                              </span>
                            </div>
                            {pod.status === 'Running' && (
                              <button
                                type="button"
                                onClick={() => killPod(pod.id)}
                                title={`Kill ${pod.name}`}
                                className="rounded px-1.5 py-0.5 text-[10px] font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-500/15 transition cursor-pointer"
                              >
                                kill
                              </button>
                            )}
                          </div>
                          <div className="mt-1.5 flex items-center justify-between gap-1">
                            <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
                              {pod.ip}
                            </span>
                            <span
                              className={`rounded-full border px-1.5 py-0.5 font-mono text-[9.5px] font-bold ${styles.badge}`}
                            >
                              {pod.status}
                            </span>
                          </div>
                        </motion.div>
                      );
                    })}
                  </AnimatePresence>
                </div>
              </div>
            );
          })}
        </div>

        {/* Live Micro Event Bar */}
        <div className="flex items-center gap-2 rounded-lg border border-slate-800 bg-[#0d1117] px-3 py-2 font-mono text-[11px] text-slate-200">
          <Activity className="h-3.5 w-3.5 shrink-0 text-indigo-400" />
          <span className="truncate">{lastEvent}</span>
        </div>

        <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 px-0.5">
          <span className="inline-flex items-center gap-1">
            <Cpu className="h-3 w-3 text-indigo-500" />
            Click <strong className="text-slate-700 dark:text-slate-200">Kill a Pod</strong> to
            watch self-healing live
          </span>
          <span className="font-mono text-[10px]">Terminating → Pending → Running</span>
        </div>
      </div>
    </div>
  );
}
