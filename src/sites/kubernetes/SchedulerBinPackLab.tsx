import { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  Cpu,
  Flame,
  HardDrive,
  Plus,
  RefreshCw,
  Server,
  Shield,
  Skull,
  Trash2,
} from 'lucide-react';
import { InteractiveLab } from '../../components/LearningBlocks';

type QosClass = 'Guaranteed' | 'Burstable' | 'BestEffort';

interface PodTemplate {
  key: string;
  label: string;
  shortName: string;
  cpuReq: number;
  cpuLim: number;
  memReq: number; // GiB
  memLim: number; // GiB
  toleration?: string;
  qos: QosClass;
  accent: string;
}

interface ScheduledPod {
  id: string;
  name: string;
  nodeId: string | null; // null = Pending
  cpuReq: number;
  cpuLim: number;
  memReq: number;
  memLim: number;
  toleration?: string;
  qos: QosClass;
  state: 'Running' | 'Pending' | 'Throttled' | 'OOMKilled';
  restarts: number;
  pendingReason?: string;
}

interface WorkerNodeSpec {
  id: string;
  name: string;
  pool: string;
  cpuCapacity: number;
  memCapacity: number;
  taint?: string;
}

const POD_TEMPLATES: PodTemplate[] = [
  {
    key: 'small',
    label: 'Small Web',
    shortName: 'web',
    cpuReq: 0.5,
    cpuLim: 1.0,
    memReq: 1,
    memLim: 2,
    qos: 'Burstable',
    accent: 'indigo',
  },
  {
    key: 'payment',
    label: 'Payment API',
    shortName: 'pay',
    cpuReq: 1.0,
    cpuLim: 1.0,
    memReq: 2,
    memLim: 2,
    qos: 'Guaranteed',
    accent: 'emerald',
  },
  {
    key: 'memheavy',
    label: 'Memory-Heavy',
    shortName: 'cache',
    cpuReq: 1.0,
    cpuLim: 1.5,
    memReq: 4,
    memLim: 4,
    qos: 'Burstable',
    accent: 'amber',
  },
  {
    key: 'gpu',
    label: 'GPU Inference',
    shortName: 'ml-gpu',
    cpuReq: 1.5,
    cpuLim: 2.0,
    memReq: 3,
    memLim: 4,
    toleration: 'gpu=true:NoSchedule',
    qos: 'Burstable',
    accent: 'violet',
  },
];

const BASE_NODES: WorkerNodeSpec[] = [
  { id: 'node-1', name: 'node-1', pool: 'general', cpuCapacity: 4, memCapacity: 8 },
  { id: 'node-2', name: 'node-2', pool: 'general', cpuCapacity: 4, memCapacity: 8 },
  {
    id: 'node-3',
    name: 'node-3',
    pool: 'gpu-pool',
    cpuCapacity: 4,
    memCapacity: 8,
    taint: 'gpu=true:NoSchedule',
  },
];

const INITIAL_PODS: ScheduledPod[] = [
  {
    id: 'sp-1',
    name: 'web-01',
    nodeId: 'node-1',
    cpuReq: 0.5,
    cpuLim: 1.0,
    memReq: 1,
    memLim: 2,
    qos: 'Burstable',
    state: 'Running',
    restarts: 0,
  },
  {
    id: 'sp-2',
    name: 'pay-02',
    nodeId: 'node-2',
    cpuReq: 1.0,
    cpuLim: 1.0,
    memReq: 2,
    memLim: 2,
    qos: 'Guaranteed',
    state: 'Running',
    restarts: 0,
  },
];

export function SchedulerBinPackLab() {
  const [pods, setPods] = useState<ScheduledPod[]>(INITIAL_PODS);
  const [gpuTaintActive, setGpuTaintActive] = useState(true);
  const [schedulerLog, setSchedulerLog] = useState<string>(
    'Scheduler ready. Pods are placed using CPU & Memory REQUESTS (not limits). Add Pods below or trigger a spike!',
  );

  const seqRef = useRef(3);

  const getNodeUsage = (nodeId: string, podList: ScheduledPod[]) => {
    const onNode = podList.filter((p) => p.nodeId === nodeId);
    const cpuUsed = onNode.reduce((acc, p) => acc + p.cpuReq, 0);
    const memUsed = onNode.reduce((acc, p) => acc + p.memReq, 0);
    return { cpuUsed, memUsed, count: onNode.length };
  };

  const evaluatePlacement = (
    pod: Pick<ScheduledPod, 'cpuReq' | 'memReq' | 'toleration'>,
    podList: ScheduledPod[],
    taintEnabled: boolean,
  ): { chosenNode: string | null; reason: string } => {
    const rejections: string[] = [];
    const candidates: { nodeId: string; score: number }[] = [];

    for (const node of BASE_NODES) {
      const activeTaint = node.id === 'node-3' && taintEnabled ? node.taint : undefined;
      if (activeTaint && pod.toleration !== activeTaint) {
        rejections.push(`${node.name}: untolerated taint {${activeTaint}}`);
        continue;
      }

      const { cpuUsed, memUsed } = getNodeUsage(node.id, podList);
      const cpuFree = Number((node.cpuCapacity - cpuUsed).toFixed(2));
      const memFree = Number((node.memCapacity - memUsed).toFixed(2));

      if (pod.cpuReq > cpuFree) {
        rejections.push(`${node.name}: Insufficient cpu (need ${pod.cpuReq}, free ${cpuFree})`);
        continue;
      }
      if (pod.memReq > memFree) {
        rejections.push(`${node.name}: Insufficient memory (need ${pod.memReq}Gi, free ${memFree}Gi)`);
        continue;
      }

      // LeastAllocated scoring + bonus for GPU pod matching GPU pool
      const cpuScore = ((cpuFree - pod.cpuReq) / node.cpuCapacity) * 50;
      const memScore = ((memFree - pod.memReq) / node.memCapacity) * 50;
      const affinityBonus = pod.toleration && node.id === 'node-3' ? 40 : 0;
      candidates.push({ nodeId: node.id, score: Math.round(cpuScore + memScore + affinityBonus) });
    }

    if (candidates.length === 0) {
      return {
        chosenNode: null,
        reason: `0/3 nodes available: ${rejections.join(' · ')}`,
      };
    }

    candidates.sort((a, b) => b.score - a.score);
    const winner = candidates[0];
    const rejectNote = rejections.length > 0 ? ` Filtered out: ${rejections.join('; ')}.` : '';
    return {
      chosenNode: winner.nodeId,
      reason: `Bound to ${winner.nodeId} (score ${winner.score}/100 — LeastAllocated).${rejectNote}`,
    };
  };

  const addPod = (tpl: PodTemplate) => {
    const num = seqRef.current++;
    const name = `${tpl.shortName}-${String(num).padStart(2, '0')}`;
    const decision = evaluatePlacement(tpl, pods, gpuTaintActive);

    const newPod: ScheduledPod = {
      id: `sp-${num}`,
      name,
      nodeId: decision.chosenNode,
      cpuReq: tpl.cpuReq,
      cpuLim: tpl.cpuLim,
      memReq: tpl.memReq,
      memLim: tpl.memLim,
      toleration: tpl.toleration,
      qos: tpl.qos,
      state: decision.chosenNode ? 'Running' : 'Pending',
      restarts: 0,
      pendingReason: decision.chosenNode ? undefined : decision.reason,
    };

    setPods((prev) => [...prev, newPod]);
    setSchedulerLog(
      decision.chosenNode
        ? `Scheduled ${name} (req ${tpl.cpuReq} CPU / ${tpl.memReq}Gi RAM) → ${decision.reason}`
        : `FailedScheduling ${name} → Pending! ${decision.reason}`,
    );
  };

  const retryPendingPods = (nextPods?: ScheduledPod[], nextTaint?: boolean) => {
    const working = [...(nextPods ?? pods)];
    const taintState = nextTaint ?? gpuTaintActive;
    let placed = 0;

    for (let i = 0; i < working.length; i++) {
      if (working[i].nodeId === null) {
        const decision = evaluatePlacement(working[i], working, taintState);
        if (decision.chosenNode) {
          working[i] = {
            ...working[i],
            nodeId: decision.chosenNode,
            state: 'Running',
            pendingReason: undefined,
          };
          placed += 1;
        } else {
          working[i] = { ...working[i], pendingReason: decision.reason };
        }
      }
    }

    setPods(working);
    if (placed > 0) {
      setSchedulerLog(
        `Scheduler reconciliation placed ${placed} previously Pending pod${placed > 1 ? 's' : ''}!`,
      );
    }
  };

  const handleToggleTaint = () => {
    const next = !gpuTaintActive;
    setGpuTaintActive(next);
    setSchedulerLog(
      next
        ? 'Applied taint gpu=true:NoSchedule to node-3. Only pods with a matching toleration can now schedule there.'
        : 'Removed taint from node-3! General workloads can now schedule onto node-3.',
    );
    if (!next) {
      retryPendingPods(pods, next);
    }
  };

  const triggerCpuSpike = (podId: string) => {
    const target = pods.find((p) => p.id === podId);
    if (!target) return;
    setPods((prev) =>
      prev.map((p) => (p.id === podId ? { ...p, state: 'Throttled' } : p)),
    );
    setSchedulerLog(
      `CPU Spike on ${target.name}: hit CPU limit (${target.cpuLim} cores) → Linux CFS throttles execution, adding latency, but container stays ALIVE (CPU is compressible).`,
    );
  };

  const triggerMemSpike = (podId: string) => {
    const target = pods.find((p) => p.id === podId);
    if (!target) return;
    setPods((prev) =>
      prev.map((p) =>
        p.id === podId ? { ...p, state: 'OOMKilled', restarts: p.restarts + 1 } : p,
      ),
    );
    setSchedulerLog(
      `OOMKilled (Exit Code 137) on ${target.name}! Memory usage exceeded limit (${target.memLim} GiB). Because RAM cannot be throttled, Linux OOM Killer immediately sent SIGKILL (Restart #${target.restarts + 1}).`,
    );
  };

  const recoverPod = (podId: string) => {
    const target = pods.find((p) => p.id === podId);
    if (!target) return;
    setPods((prev) =>
      prev.map((p) => (p.id === podId ? { ...p, state: 'Running' } : p)),
    );
    setSchedulerLog(`Kubelet restarted ${target.name} back to Running.`);
  };

  const deletePod = (podId: string) => {
    const remaining = pods.filter((p) => p.id !== podId);
    setPods(remaining);
    setSchedulerLog('Pod deleted — node capacity freed.');
    retryPendingPods(remaining, gpuTaintActive);
  };

  const handleReset = () => {
    setPods(INITIAL_PODS);
    setGpuTaintActive(true);
    seqRef.current = 3;
    setSchedulerLog(
      'Scheduler ready. Pods are placed using CPU & Memory REQUESTS (not limits). Add Pods below or trigger a spike!',
    );
  };

  const pendingPods = pods.filter((p) => p.nodeId === null);

  return (
    <InteractiveLab
      title="Interactive Pod Scheduler & Resource Bin-Packing Lab"
      subtitle="Submit Pods to watch Filter → Score placement, toggle Node Taints, and compare CPU Throttling vs OOMKilled (Exit 137)."
      badge="Lab 04 · Scheduler & OOM"
      onReset={handleReset}
    >
      <div className="space-y-4">
        {/* Pod Template Launcher */}
        <div className="rounded-xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-950/75 p-3">
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <span className="font-mono text-xs font-bold text-slate-800 dark:text-slate-200">
              Submit a Pod to kube-scheduler:
            </span>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              Scheduler packs strictly by <strong className="text-slate-700 dark:text-slate-200">requests</strong>
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
            {POD_TEMPLATES.map((tpl) => (
              <button
                key={tpl.key}
                type="button"
                onClick={() => addPod(tpl)}
                className="group flex flex-col justify-between rounded-xl border border-zinc-200 dark:border-slate-800 bg-zinc-50/80 dark:bg-slate-900/80 hover:border-indigo-400 dark:hover:border-indigo-500 hover:bg-indigo-50/50 dark:hover:bg-indigo-950/30 p-2.5 text-left transition cursor-pointer"
              >
                <div className="flex items-center justify-between gap-1.5">
                  <span className="text-xs font-bold text-slate-900 dark:text-white">
                    {tpl.label}
                  </span>
                  <Plus className="h-3.5 w-3.5 text-indigo-500 group-hover:scale-110 transition-transform" />
                </div>
                <div className="mt-1.5 font-mono text-[10px] text-slate-600 dark:text-slate-400 space-y-0.5">
                  <div>
                    Req: <strong className="text-slate-800 dark:text-slate-200">{tpl.cpuReq} CPU</strong> /{' '}
                    <strong className="text-slate-800 dark:text-slate-200">{tpl.memReq}Gi</strong>
                  </div>
                  <div>
                    Lim: {tpl.cpuLim} CPU / {tpl.memLim}Gi
                  </div>
                </div>
                <div className="mt-1.5 flex flex-wrap items-center gap-1">
                  <span
                    className={`rounded px-1.5 py-0.5 font-mono text-[9.5px] font-bold ${
                      tpl.qos === 'Guaranteed'
                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                        : 'bg-sky-500/15 text-sky-700 dark:text-sky-300'
                    }`}
                  >
                    {tpl.qos}
                  </span>
                  {tpl.toleration && (
                    <span className="rounded bg-violet-500/15 px-1.5 py-0.5 font-mono text-[9.5px] font-bold text-violet-700 dark:text-violet-300">
                      tol: gpu
                    </span>
                  )}
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Scheduler Decision Log Banner */}
        <div
          className={`rounded-xl border px-3.5 py-2.5 text-xs font-medium leading-relaxed ${
            schedulerLog.includes('OOMKilled') || schedulerLog.includes('FailedScheduling')
              ? 'border-rose-500/40 bg-rose-50/75 dark:bg-rose-950/30 text-rose-900 dark:text-rose-200'
              : schedulerLog.includes('CPU Spike')
                ? 'border-amber-500/40 bg-amber-50/75 dark:bg-amber-950/30 text-amber-950 dark:text-amber-200'
                : 'border-indigo-200 dark:border-indigo-800/60 bg-indigo-50/70 dark:bg-indigo-950/30 text-indigo-950 dark:text-indigo-200'
          }`}
        >
          <span className="font-mono font-bold mr-1.5">[kube-scheduler]</span>
          {schedulerLog}
        </div>

        {/* 3 Worker Nodes with Live Capacity Meters */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3.5">
          {BASE_NODES.map((node) => {
            const nodePods = pods.filter((p) => p.nodeId === node.id);
            const { cpuUsed, memUsed } = getNodeUsage(node.id, pods);
            const cpuPct = Math.min(100, (cpuUsed / node.cpuCapacity) * 100);
            const memPct = Math.min(100, (memUsed / node.memCapacity) * 100);
            const hasActiveTaint = node.id === 'node-3' && gpuTaintActive;

            return (
              <div
                key={node.id}
                className="flex flex-col rounded-2xl border border-zinc-200 dark:border-slate-800 bg-white/95 dark:bg-slate-950/75 p-3.5"
              >
                {/* Node Header */}
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <div className="flex items-center gap-1.5">
                    <Server className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                    <span className="font-mono text-xs font-bold text-slate-900 dark:text-white">
                      {node.name}
                    </span>
                    <span className="rounded bg-zinc-100 dark:bg-slate-800 px-1.5 py-0.5 font-mono text-[9.5px] text-slate-500 dark:text-slate-400">
                      {node.pool}
                    </span>
                  </div>

                  {node.id === 'node-3' && (
                    <button
                      type="button"
                      onClick={handleToggleTaint}
                      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[9.5px] font-bold transition cursor-pointer ${
                        hasActiveTaint
                          ? 'border-violet-500/40 bg-violet-500/15 text-violet-700 dark:text-violet-300'
                          : 'border-zinc-300 dark:border-slate-700 bg-zinc-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      <Shield className="h-2.5 w-2.5" />
                      {hasActiveTaint ? 'Taint: gpu=true' : 'Taint: OFF'}
                    </button>
                  )}
                </div>

                {/* Capacity Meters */}
                <div className="space-y-2 mb-3 rounded-xl bg-zinc-50 dark:bg-slate-900/80 border border-zinc-200/80 dark:border-slate-800 p-2.5">
                  <div>
                    <div className="flex items-center justify-between font-mono text-[10px] mb-1">
                      <span className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-400">
                        <Cpu className="h-3 w-3 text-indigo-500" /> CPU Req
                      </span>
                      <span className="font-bold text-slate-800 dark:text-slate-200">
                        {cpuUsed.toFixed(1)} / {node.cpuCapacity} cores
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-zinc-200 dark:bg-slate-800 overflow-hidden">
                      <motion.div
                        animate={{ width: `${cpuPct}%` }}
                        transition={{ type: 'spring', stiffness: 280, damping: 26 }}
                        className={`h-full rounded-full ${
                          cpuPct >= 90
                            ? 'bg-rose-500'
                            : cpuPct >= 70
                              ? 'bg-amber-500'
                              : 'bg-indigo-500'
                        }`}
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between font-mono text-[10px] mb-1">
                      <span className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-400">
                        <HardDrive className="h-3 w-3 text-emerald-500" /> RAM Req
                      </span>
                      <span className="font-bold text-slate-800 dark:text-slate-200">
                        {memUsed} / {node.memCapacity} GiB
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-zinc-200 dark:bg-slate-800 overflow-hidden">
                      <motion.div
                        animate={{ width: `${memPct}%` }}
                        transition={{ type: 'spring', stiffness: 280, damping: 26 }}
                        className={`h-full rounded-full ${
                          memPct >= 90
                            ? 'bg-rose-500'
                            : memPct >= 70
                              ? 'bg-amber-500'
                              : 'bg-emerald-500'
                        }`}
                      />
                    </div>
                  </div>
                </div>

                {/* Scheduled Pods on Node */}
                <div className="space-y-2 flex-1 min-h-[120px]">
                  <AnimatePresence mode="popLayout">
                    {nodePods.length === 0 ? (
                      <div className="flex h-[112px] items-center justify-center rounded-xl border border-dashed border-zinc-200 dark:border-slate-800 px-3 text-center text-[11px] text-slate-400 dark:text-slate-500">
                        {hasActiveTaint
                          ? 'Reserved by Taint gpu=true:NoSchedule'
                          : 'Empty node — ready for scheduling'}
                      </div>
                    ) : (
                      nodePods.map((pod) => (
                        <motion.div
                          key={pod.id}
                          layout
                          initial={{ opacity: 0, scale: 0.9 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.85 }}
                          className={`rounded-xl border p-2.5 transition-colors ${
                            pod.state === 'OOMKilled'
                              ? 'border-rose-500 bg-rose-50/80 dark:bg-rose-950/35'
                              : pod.state === 'Throttled'
                                ? 'border-amber-500 bg-amber-50/80 dark:bg-amber-950/30'
                                : 'border-zinc-200 dark:border-slate-800 bg-zinc-50/60 dark:bg-slate-900/70'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1.5">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span
                                className={`h-2 w-2 rounded-full shrink-0 ${
                                  pod.state === 'OOMKilled'
                                    ? 'bg-rose-500 animate-ping'
                                    : pod.state === 'Throttled'
                                      ? 'bg-amber-500 animate-pulse'
                                      : 'bg-emerald-500'
                                }`}
                              />
                              <span className="font-mono text-[11px] font-bold text-slate-900 dark:text-white truncate">
                                {pod.name}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => deletePod(pod.id)}
                              title="Delete Pod"
                              className="rounded p-1 text-slate-400 hover:bg-rose-500/15 hover:text-rose-500 transition cursor-pointer"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </div>

                          <div className="mt-1 flex flex-wrap items-center justify-between gap-1 font-mono text-[9.5px] text-slate-500 dark:text-slate-400">
                            <span>
                              {pod.cpuReq}c/{pod.memReq}Gi (lim {pod.cpuLim}c/{pod.memLim}Gi)
                            </span>
                            <span
                              className={`font-bold ${
                                pod.state === 'OOMKilled'
                                  ? 'text-rose-600 dark:text-rose-400'
                                  : pod.state === 'Throttled'
                                    ? 'text-amber-700 dark:text-amber-300'
                                    : 'text-emerald-600 dark:text-emerald-400'
                              }`}
                            >
                              {pod.state === 'OOMKilled'
                                ? `OOMKilled (137) · #${pod.restarts}`
                                : pod.state === 'Throttled'
                                  ? 'CPU Throttled'
                                  : pod.qos}
                            </span>
                          </div>

                          {/* Spike Actions */}
                          <div className="mt-2 flex items-center gap-1.5">
                            {pod.state === 'OOMKilled' || pod.state === 'Throttled' ? (
                              <button
                                type="button"
                                onClick={() => recoverPod(pod.id)}
                                className="flex-1 inline-flex items-center justify-center gap-1 rounded-md border border-emerald-500/40 bg-emerald-500/12 hover:bg-emerald-500/20 px-2 py-1 font-mono text-[10px] font-bold text-emerald-700 dark:text-emerald-300 transition cursor-pointer"
                              >
                                <RefreshCw className="h-2.5 w-2.5" />
                                Recover Pod
                              </button>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  onClick={() => triggerCpuSpike(pod.id)}
                                  className="flex-1 inline-flex items-center justify-center gap-1 rounded-md border border-amber-500/35 bg-amber-500/10 hover:bg-amber-500/20 px-1.5 py-1 font-mono text-[10px] font-bold text-amber-800 dark:text-amber-300 transition cursor-pointer"
                                >
                                  <Flame className="h-2.5 w-2.5" />
                                  CPU Spike
                                </button>
                                <button
                                  type="button"
                                  onClick={() => triggerMemSpike(pod.id)}
                                  className="flex-1 inline-flex items-center justify-center gap-1 rounded-md border border-rose-500/35 bg-rose-500/10 hover:bg-rose-500/20 px-1.5 py-1 font-mono text-[10px] font-bold text-rose-700 dark:text-rose-300 transition cursor-pointer"
                                >
                                  <Skull className="h-2.5 w-2.5" />
                                  Mem Spike
                                </button>
                              </>
                            )}
                          </div>
                        </motion.div>
                      ))
                    )}
                  </AnimatePresence>
                </div>
              </div>
            );
          })}
        </div>

        {/* Pending Queue (Visible whenever any pod fails to schedule) */}
        <AnimatePresence>
          {pendingPods.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              className="rounded-2xl border-2 border-dashed border-amber-500/60 bg-amber-50/75 dark:bg-amber-950/30 p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                  <span className="font-mono text-xs font-bold text-amber-950 dark:text-amber-200">
                    Pending Queue ({pendingPods.length} unschedulable pod{pendingPods.length > 1 ? 's' : ''})
                  </span>
                </div>
                <span className="text-[11px] text-amber-800 dark:text-amber-300">
                  Tip: Delete a pod or toggle node-3&apos;s taint OFF to schedule automatically!
                </span>
              </div>

              <div className="space-y-2">
                {pendingPods.map((pod) => (
                  <div
                    key={pod.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/35 bg-white/90 dark:bg-slate-900/90 px-3 py-2"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-slate-900 dark:text-white">
                          {pod.name}
                        </span>
                        <span className="rounded bg-amber-500/20 px-1.5 py-0.5 font-mono text-[10px] font-bold text-amber-800 dark:text-amber-300">
                          Pending
                        </span>
                        <span className="font-mono text-[10.5px] text-slate-500 dark:text-slate-400">
                          req {pod.cpuReq} CPU / {pod.memReq}Gi
                        </span>
                      </div>
                      <div className="mt-0.5 font-mono text-[10.5px] text-amber-800 dark:text-amber-300">
                        {pod.pendingReason}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => deletePod(pod.id)}
                      className="rounded-lg border border-zinc-200 dark:border-slate-700 px-2 py-1 text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:bg-rose-500/15 hover:text-rose-500 transition cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </InteractiveLab>
  );
}
