import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CheckCircle2,
  Cpu,
  Database,
  Gauge,
  GitCompare,
  Radio,
  Server,
  ServerOff,
  Skull,
  Terminal,
} from 'lucide-react';
import { InteractiveLab } from '../../components/LearningBlocks';

type ControlComponentId =
  | 'kubectl'
  | 'apiserver'
  | 'etcd'
  | 'controller'
  | 'scheduler'
  | 'kubelet';

type LabPodPhase = 'Pending' | 'Creating' | 'Running' | 'Terminating';

interface ClusterPod {
  id: string;
  name: string;
  node: 'node-1' | 'node-2' | 'unassigned';
  phase: LabPodPhase;
}

interface ClusterEvent {
  id: string;
  time: string;
  type: 'Normal' | 'Warning';
  reason: string;
  source: string;
  message: string;
}

const COMPONENT_INFO: Record<
  ControlComponentId,
  { title: string; subtitle: string; role: string }
> = {
  kubectl: {
    title: 'kubectl (User / CI)',
    subtitle: 'Declarative CLI',
    role: 'Sends your desired state YAML/JSON over HTTPS to kube-apiserver. Never talks to worker nodes directly.',
  },
  apiserver: {
    title: 'kube-apiserver',
    subtitle: 'Front Door & Hub',
    role: 'Authenticates, validates, and persists requests to etcd. Every single component communicates strictly through the API Server.',
  },
  etcd: {
    title: 'etcd',
    subtitle: 'Cluster Brain (KV Store)',
    role: 'Distributed, Raft-consistent key-value store holding the single source of truth for desired and actual cluster state.',
  },
  controller: {
    title: 'kube-controller-manager',
    subtitle: 'Reconciliation Loop',
    role: 'Continuously compares Desired vs Actual state. When replicas fall short (or exceed target), it creates or deletes Pod specs via the API Server.',
  },
  scheduler: {
    title: 'kube-scheduler',
    subtitle: 'Pod Matchmaker',
    role: 'Watches for newly created Pods with nodeName="" (Pending), filters healthy nodes with capacity, scores them, and binds the Pod to the best node.',
  },
  kubelet: {
    title: 'kubelet (on Worker Nodes)',
    subtitle: 'Node Agent',
    role: 'Watches the API Server for Pods bound to its node, pulls container images via containerd, starts containers, and reports status back.',
  },
};

const HOP_ORDER: { id: ControlComponentId; label: string }[] = [
  { id: 'kubectl', label: 'kubectl' },
  { id: 'apiserver', label: 'API Server' },
  { id: 'etcd', label: 'etcd' },
  { id: 'controller', label: 'Controller' },
  { id: 'scheduler', label: 'Scheduler' },
  { id: 'kubelet', label: 'Kubelet' },
];

const INITIAL_PODS: ClusterPod[] = [
  { id: 'p-1', name: 'web-a1c4', node: 'node-1', phase: 'Running' },
  { id: 'p-2', name: 'web-b8e2', node: 'node-2', phase: 'Running' },
  { id: 'p-3', name: 'web-c5f9', node: 'node-1', phase: 'Running' },
];

function formatTime(): string {
  const d = new Date();
  return d.toTimeString().slice(0, 8);
}

const SHORT_CHARS = 'abcdefghjkmnpqrstuvwxyz23456789';
function shortHash(n: number): string {
  let s = '';
  let v = n * 9301 + 49297;
  for (let i = 0; i < 4; i++) {
    v = (v * 9301 + 49297) % 233280;
    s += SHORT_CHARS[v % SHORT_CHARS.length];
  }
  return s;
}

export function ControlPlaneLab() {
  const [desired, setDesired] = useState(3);
  const [pods, setPods] = useState<ClusterPod[]>(INITIAL_PODS);
  const [node2Healthy, setNode2Healthy] = useState(true);
  const [activeHop, setActiveHop] = useState<ControlComponentId | null>(null);
  const [activeEdge, setActiveEdge] = useState<string | null>(null);
  const [hopMessage, setHopMessage] = useState(
    'Cluster converged: Actual (3) == Desired (3). Change replicas or inject a failure below.',
  );
  const [lastCommand, setLastCommand] = useState('kubectl get pods -w');
  const [slowMo, setSlowMo] = useState(false);
  const [selectedInfo, setSelectedInfo] = useState<ControlComponentId>('apiserver');
  const [isBusy, setIsBusy] = useState(false);
  const [events, setEvents] = useState<ClusterEvent[]>([
    {
      id: 'init-1',
      time: '00:00:01',
      type: 'Normal',
      reason: 'Converged',
      source: 'replicaset-controller',
      message: 'Deployment web converged with 3/3 Running pods across 2 worker nodes.',
    },
  ]);

  const timersRef = useRef<number[]>([]);
  const seqRef = useRef(12);
  const podsRef = useRef<ClusterPod[]>(pods);
  const node2Ref = useRef<boolean>(node2Healthy);
  const desiredRef = useRef<number>(desired);

  useEffect(() => {
    podsRef.current = pods;
  }, [pods]);

  useEffect(() => {
    node2Ref.current = node2Healthy;
  }, [node2Healthy]);

  useEffect(() => {
    desiredRef.current = desired;
  }, [desired]);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((t) => window.clearTimeout(t));
    timersRef.current = [];
  }, []);

  useEffect(() => {
    return () => clearTimers();
  }, [clearTimers]);

  const pushEvent = useCallback(
    (type: 'Normal' | 'Warning', reason: string, source: string, message: string) => {
      seqRef.current += 1;
      const ev: ClusterEvent = {
        id: `ev-${seqRef.current}`,
        time: formatTime(),
        type,
        reason,
        source,
        message,
      };
      setEvents((prev) => [ev, ...prev].slice(0, 8));
    },
    [],
  );

  const scheduleStep = useCallback((delayMs: number, fn: () => void) => {
    const id = window.setTimeout(() => {
      timersRef.current = timersRef.current.filter((t) => t !== id);
      fn();
    }, delayMs);
    timersRef.current.push(id);
  }, []);

  const pickBestNode = useCallback((currentPods: ClusterPod[], n2Healthy: boolean): 'node-1' | 'node-2' => {
    if (!n2Healthy) return 'node-1';
    const n1Count = currentPods.filter((p) => p.node === 'node-1' && p.phase !== 'Terminating').length;
    const n2Count = currentPods.filter((p) => p.node === 'node-2' && p.phase !== 'Terminating').length;
    return n1Count <= n2Count ? 'node-1' : 'node-2';
  }, []);

  const stepMs = slowMo ? 900 : 520;

  const runScaleTo = useCallback(
    (nextDesired: number) => {
      clearTimers();
      const clamped = Math.max(1, Math.min(5, nextDesired));
      setDesired(clamped);
      desiredRef.current = clamped;
      setLastCommand(`kubectl scale deploy/web --replicas=${clamped}`);

      const livePods = podsRef.current.filter((p) => p.phase !== 'Terminating');
      const diff = clamped - livePods.length;

      if (diff === 0) {
        setHopMessage(`Desired is already ${clamped}. Actual == Desired.`);
        return;
      }

      setIsBusy(true);

      // Step 1: kubectl -> API Server
      setActiveHop('kubectl');
      setActiveEdge('kubectl-api');
      setHopMessage(`1/6 kubectl sends PATCH deploy/web { replicas: ${clamped} } to kube-apiserver.`);

      scheduleStep(stepMs, () => {
        setActiveHop('apiserver');
        setActiveEdge('api-etcd');
        setHopMessage(`2/6 kube-apiserver validates request and writes desired=${clamped} into etcd.`);
      });

      scheduleStep(stepMs * 2, () => {
        setActiveHop('etcd');
        setActiveEdge('api-etcd');
        pushEvent(
          'Normal',
          'UpdatedSpec',
          'kube-apiserver',
          `Persisted Deployment/web spec.replicas=${clamped} in etcd.`,
        );
        setHopMessage(`3/6 etcd commits state via Raft consensus and emits a Watch event.`);
      });

      if (diff > 0) {
        // Scale UP
        const newPods: ClusterPod[] = [];
        for (let i = 0; i < diff; i++) {
          seqRef.current += 1;
          newPods.push({
            id: `p-${seqRef.current}`,
            name: `web-${shortHash(seqRef.current)}`,
            node: 'unassigned',
            phase: 'Pending',
          });
        }

        scheduleStep(stepMs * 3, () => {
          setActiveHop('controller');
          setActiveEdge('api-controller');
          setHopMessage(
            `4/6 Controller Manager sees Actual (${livePods.length}) < Desired (${clamped}) → creates ${diff} Pending pod(s).`,
          );
          setPods((prev) => [...prev.filter((p) => p.phase !== 'Terminating'), ...newPods]);
          pushEvent(
            'Normal',
            'ScalingReplicaSet',
            'deployment-controller',
            `Scaled up ReplicaSet web to ${clamped} (+${diff} Pending pod${diff > 1 ? 's' : ''}).`,
          );
        });

        scheduleStep(stepMs * 4, () => {
          setActiveHop('scheduler');
          setActiveEdge('api-scheduler');
          const working = [...podsRef.current.filter((p) => p.phase !== 'Terminating')];
          const assignments: Record<string, 'node-1' | 'node-2'> = {};
          for (const np of newPods) {
            const chosen = pickBestNode(working, node2Ref.current);
            assignments[np.id] = chosen;
            const idx = working.findIndex((x) => x.id === np.id);
            if (idx >= 0) {
              working[idx] = { ...working[idx], node: chosen, phase: 'Creating' };
            }
          }
          setPods(working);
          const summary = newPods.map((p) => `${p.name}→${assignments[p.id]}`).join(', ');
          setHopMessage(`5/6 kube-scheduler scores healthy nodes and binds: ${summary}.`);
          pushEvent('Normal', 'Scheduled', 'default-scheduler', `Successfully assigned ${summary}`);
        });

        scheduleStep(stepMs * 5, () => {
          setActiveHop('kubelet');
          setActiveEdge('api-kubelet');
          setHopMessage(`6/6 Kubelet pulls images, starts containers, and reports Running status.`);
        });

        scheduleStep(stepMs * 6, () => {
          setPods((prev) =>
            prev.map((p) => (p.phase === 'Creating' || p.phase === 'Pending' ? { ...p, phase: 'Running' } : p)),
          );
          setActiveHop(null);
          setActiveEdge(null);
          setIsBusy(false);
          setHopMessage(`Converged! Actual (${clamped}) == Desired (${clamped}). All Pods Running.`);
          pushEvent(
            'Normal',
            'Started',
            'kubelet',
            `Started ${diff} container(s). Actual == Desired (${clamped}/${clamped}).`,
          );
        });
      } else {
        // Scale DOWN
        const toRemoveCount = Math.abs(diff);
        const victims = livePods.slice(-toRemoveCount);
        const victimIds = new Set(victims.map((v) => v.id));

        scheduleStep(stepMs * 3, () => {
          setActiveHop('controller');
          setActiveEdge('api-controller');
          setHopMessage(
            `4/5 Controller Manager sees Actual (${livePods.length}) > Desired (${clamped}) → marks ${toRemoveCount} pod(s) Terminating.`,
          );
          setPods((prev) =>
            prev.map((p) => (victimIds.has(p.id) ? { ...p, phase: 'Terminating' } : p)),
          );
          pushEvent(
            'Normal',
            'ScalingReplicaSet',
            'deployment-controller',
            `Scaled down ReplicaSet web to ${clamped} (terminating ${victims.map((v) => v.name).join(', ')}).`,
          );
        });

        scheduleStep(stepMs * 4, () => {
          setActiveHop('kubelet');
          setActiveEdge('api-kubelet');
          setHopMessage(`5/5 Kubelet sends SIGTERM to containers and removes terminated pods.`);
        });

        scheduleStep(stepMs * 5, () => {
          setPods((prev) => prev.filter((p) => !victimIds.has(p.id)));
          setActiveHop(null);
          setActiveEdge(null);
          setIsBusy(false);
          setHopMessage(`Converged! Actual (${clamped}) == Desired (${clamped}).`);
          pushEvent(
            'Normal',
            'Killing',
            'kubelet',
            `Stopped ${victims.map((v) => v.name).join(', ')}. Cluster converged at ${clamped}/${clamped}.`,
          );
        });
      }
    },
    [clearTimers, pickBestNode, pushEvent, scheduleStep, stepMs],
  );

  const handleKillPod = () => {
    const running = podsRef.current.filter((p) => p.phase === 'Running');
    if (running.length === 0) return;

    clearTimers();
    setIsBusy(true);
    const victim = running[running.length - 1];
    setLastCommand(`kubectl delete pod ${victim.name} --force`);

    seqRef.current += 1;
    const replacement: ClusterPod = {
      id: `p-${seqRef.current}`,
      name: `web-${shortHash(seqRef.current)}`,
      node: 'unassigned',
      phase: 'Pending',
    };

    setActiveHop('kubelet');
    setActiveEdge('api-kubelet');
    setPods((prev) => prev.map((p) => (p.id === victim.id ? { ...p, phase: 'Terminating' } : p)));
    setHopMessage(`1/5 Pod ${victim.name} crashed on ${victim.node} — Kubelet reports failure to API Server.`);
    pushEvent('Warning', 'PodKilled', 'kubelet', `Container in ${victim.name} exited unexpectedly.`);

    scheduleStep(stepMs, () => {
      setActiveHop('etcd');
      setActiveEdge('api-etcd');
      setPods((prev) => prev.filter((p) => p.id !== victim.id));
      setHopMessage(`2/5 API Server updates etcd: actual running pods dropped to ${running.length - 1}/${desiredRef.current}.`);
    });

    scheduleStep(stepMs * 2, () => {
      setActiveHop('controller');
      setActiveEdge('api-controller');
      setPods((prev) => [...prev, replacement]);
      setHopMessage(`3/5 Controller Manager detects drift (${running.length - 1} ≠ ${desiredRef.current}) → creates ${replacement.name}.`);
      pushEvent('Normal', 'SuccessfulCreate', 'replicaset-controller', `Created replacement pod: ${replacement.name}`);
    });

    scheduleStep(stepMs * 3, () => {
      setActiveHop('scheduler');
      setActiveEdge('api-scheduler');
      const targetNode = pickBestNode(podsRef.current, node2Ref.current);
      setPods((prev) =>
        prev.map((p) => (p.id === replacement.id ? { ...p, node: targetNode, phase: 'Creating' } : p)),
      );
      setHopMessage(`4/5 kube-scheduler binds ${replacement.name} → ${targetNode}.`);
      pushEvent('Normal', 'Scheduled', 'default-scheduler', `Assigned ${replacement.name} to ${targetNode}`);
    });

    scheduleStep(stepMs * 4, () => {
      setActiveHop('kubelet');
      setActiveEdge('api-kubelet');
      setPods((prev) => prev.map((p) => (p.id === replacement.id ? { ...p, phase: 'Running' } : p)));
      setHopMessage(`5/5 Kubelet starts ${replacement.name} → Running! Self-healing complete.`);
      pushEvent('Normal', 'Started', 'kubelet', `Started ${replacement.name}. Actual == Desired (${desiredRef.current}/${desiredRef.current}).`);
      scheduleStep(stepMs * 0.7, () => {
        setActiveHop(null);
        setActiveEdge(null);
        setIsBusy(false);
      });
    });
  };

  const handleToggleNode2 = () => {
    clearTimers();
    if (node2Healthy) {
      // Crash worker-node-2
      setIsBusy(true);
      setNode2Healthy(false);
      node2Ref.current = false;
      setLastCommand('# Simulated outage: worker-node-2 power lost!');

      const doomed = podsRef.current.filter((p) => p.node === 'node-2' && p.phase !== 'Terminating');
      const doomedIds = new Set(doomed.map((p) => p.id));

      setActiveHop('apiserver');
      setActiveEdge('api-kubelet');
      setHopMessage(`1/5 Node heartbeat timeout! API Server marks worker-node-2 as NotReady.`);
      pushEvent('Warning', 'NodeNotReady', 'node-controller', `Node worker-node-2 stopped responding to heartbeats.`);

      if (doomed.length === 0) {
        scheduleStep(stepMs * 1.4, () => {
          setActiveHop(null);
          setActiveEdge(null);
          setIsBusy(false);
          setHopMessage(`worker-node-2 is NotReady. No pods were running on it; Actual == Desired.`);
        });
        return;
      }

      const replacements: ClusterPod[] = doomed.map(() => {
        seqRef.current += 1;
        return {
          id: `p-${seqRef.current}`,
          name: `web-${shortHash(seqRef.current)}`,
          node: 'unassigned',
          phase: 'Pending',
        };
      });

      scheduleStep(stepMs, () => {
        setActiveHop('etcd');
        setActiveEdge('api-etcd');
        setPods((prev) => prev.map((p) => (doomedIds.has(p.id) ? { ...p, phase: 'Terminating' } : p)));
        setHopMessage(`2/5 Evicting ${doomed.length} pod(s) from dead worker-node-2 in etcd.`);
      });

      scheduleStep(stepMs * 2, () => {
        setActiveHop('controller');
        setActiveEdge('api-controller');
        setPods((prev) => [...prev.filter((p) => !doomedIds.has(p.id)), ...replacements]);
        setHopMessage(`3/5 Controller spawns ${replacements.length} replacement pod(s) to restore Desired=${desiredRef.current}.`);
        pushEvent(
          'Normal',
          'RecreatingPods',
          'replicaset-controller',
          `Replacing ${doomed.length} evicted pod(s): ${replacements.map((r) => r.name).join(', ')}`,
        );
      });

      scheduleStep(stepMs * 3, () => {
        setActiveHop('scheduler');
        setActiveEdge('api-scheduler');
        const repIds = new Set(replacements.map((r) => r.id));
        setPods((prev) =>
          prev.map((p) => (repIds.has(p.id) ? { ...p, node: 'node-1', phase: 'Creating' } : p)),
        );
        setHopMessage(`4/5 Scheduler filters out NotReady node-2 and schedules all ${replacements.length} pod(s) onto surviving worker-node-1!`);
        pushEvent('Normal', 'Scheduled', 'default-scheduler', `Rescheduled ${replacements.length} pod(s) onto worker-node-1.`);
      });

      scheduleStep(stepMs * 4, () => {
        setActiveHop('kubelet');
        setActiveEdge('api-kubelet');
        setPods((prev) => prev.map((p) => ({ ...p, phase: 'Running' })));
        setHopMessage(`5/5 All ${desiredRef.current} pods now Running on worker-node-1 despite node-2 outage!`);
        pushEvent('Normal', 'Started', 'kubelet', `Cluster recovered on surviving node-1 (${desiredRef.current}/${desiredRef.current} Ready).`);
        scheduleStep(stepMs * 0.7, () => {
          setActiveHop(null);
          setActiveEdge(null);
          setIsBusy(false);
        });
      });
    } else {
      // Restore worker-node-2
      setNode2Healthy(true);
      node2Ref.current = true;
      setLastCommand('kubectl uncordon worker-node-2');
      setHopMessage(`worker-node-2 rejoined Ready! New pods will now spread across both nodes.`);
      pushEvent('Normal', 'NodeReady', 'kubelet', `Node worker-node-2 status is now: Ready.`);
    }
  };

  const handleReset = () => {
    clearTimers();
    setDesired(3);
    desiredRef.current = 3;
    setPods(INITIAL_PODS);
    podsRef.current = INITIAL_PODS;
    setNode2Healthy(true);
    node2Ref.current = true;
    setActiveHop(null);
    setActiveEdge(null);
    setIsBusy(false);
    setLastCommand('kubectl get pods -w');
    setHopMessage('Cluster converged: Actual (3) == Desired (3). Change replicas or inject a failure below.');
    setEvents([
      {
        id: 'reset-1',
        time: formatTime(),
        type: 'Normal',
        reason: 'Reset',
        source: 'cluster',
        message: 'Cluster reset to 3/3 Running pods across 2 healthy nodes.',
      },
    ]);
  };

  const runningCount = pods.filter((p) => p.phase === 'Running').length;
  const pendingPods = pods.filter((p) => p.node === 'unassigned');
  const node1Pods = pods.filter((p) => p.node === 'node-1');
  const node2Pods = pods.filter((p) => p.node === 'node-2');

  const isHighlighted = (id: ControlComponentId) => activeHop === id;

  return (
    <InteractiveLab
      title="Control Plane & Reconciliation Loop Animator"
      subtitle="Adjust desired replicas or crash a pod/node to trace every signal through the Kubernetes control plane."
      badge="Lab 01 · Live Animator"
      onReset={handleReset}
      controls={
        <button
          type="button"
          onClick={() => setSlowMo((s) => !s)}
          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
            slowMo
              ? 'border-indigo-500 bg-indigo-500/15 text-indigo-700 dark:text-indigo-300'
              : 'border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300'
          }`}
        >
          <Gauge className="h-3.5 w-3.5" />
          {slowMo ? 'Slow-Mo: ON' : 'Slow-Mo'}
        </button>
      }
    >
      <div className="space-y-4">
        {/* Interactive Control Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-950/75 p-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs font-bold text-slate-600 dark:text-slate-300">
              Desired Replicas:
            </span>
            <div className="inline-flex rounded-lg border border-zinc-200 dark:border-slate-800 bg-zinc-100/80 dark:bg-slate-900 p-0.5">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => runScaleTo(n)}
                  className={`h-7 w-8 rounded-md font-mono text-xs font-bold transition cursor-pointer ${
                    desired === n
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
            <span
              className={`ml-1 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-mono text-[11px] font-bold ${
                runningCount === desired && !isBusy
                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                  : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
              }`}
            >
              {runningCount === desired && !isBusy ? (
                <CheckCircle2 className="h-3.5 w-3.5" />
              ) : (
                <Radio className="h-3.5 w-3.5 animate-pulse" />
              )}
              Actual: {runningCount} / Desired: {desired}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleKillPod}
              disabled={runningCount === 0}
              className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 disabled:opacity-40 px-3 py-1.5 text-xs font-bold text-rose-700 dark:text-rose-300 transition cursor-pointer"
            >
              <Skull className="h-3.5 w-3.5" />
              Kill Random Pod
            </button>
            <button
              type="button"
              onClick={handleToggleNode2}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                node2Healthy
                  ? 'border-amber-500/35 bg-amber-500/10 hover:bg-amber-500/20 text-amber-800 dark:text-amber-300'
                  : 'border-emerald-500/35 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
              }`}
            >
              <ServerOff className="h-3.5 w-3.5" />
              {node2Healthy ? 'Crash Node 2' : 'Restore Node 2'}
            </button>
          </div>
        </div>

        {/* Live Signal Pipeline Stepper */}
        <div className="rounded-xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-950/70 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
            <div className="flex items-center gap-2 font-mono text-xs text-slate-500 dark:text-slate-400">
              <Terminal className="h-3.5 w-3.5 text-indigo-500" />
              <span className="font-semibold text-slate-800 dark:text-slate-200">{lastCommand}</span>
            </div>
            <div className="flex flex-wrap items-center gap-1">
              {HOP_ORDER.map((hop, i) => {
                const active = activeHop === hop.id;
                return (
                  <div key={hop.id} className="flex items-center gap-1">
                    <span
                      className={`rounded-md px-2 py-0.5 font-mono text-[10.5px] font-bold transition-all ${
                        active
                          ? 'bg-indigo-600 text-white scale-105 shadow-sm'
                          : 'bg-zinc-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {hop.label}
                    </span>
                    {i < HOP_ORDER.length - 1 && (
                      <span className="text-slate-300 dark:text-slate-700 text-xs">→</span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="rounded-lg bg-indigo-50/70 dark:bg-indigo-950/35 border border-indigo-200/80 dark:border-indigo-800/60 px-3 py-2 text-xs font-medium text-indigo-950 dark:text-indigo-200">
            {hopMessage}
          </div>
        </div>

        {/* Architecture Canvas */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          {/* Control Plane Box */}
          <div className="lg:col-span-7 rounded-2xl border-2 border-dashed border-indigo-300/80 dark:border-indigo-700/60 bg-white/85 dark:bg-slate-950/60 p-4">
            <div className="flex items-center justify-between gap-2 mb-3">
              <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                Control Plane (The Brain)
              </span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                Click any component to inspect
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* kubectl + API Server */}
              <ComponentCard
                id="kubectl"
                icon={<Terminal className="h-4 w-4" />}
                title="kubectl"
                subtitle="User / CI Client"
                detail={`spec.replicas = ${desired}`}
                active={isHighlighted('kubectl')}
                selected={selectedInfo === 'kubectl'}
                onClick={() => setSelectedInfo('kubectl')}
              />

              <ComponentCard
                id="apiserver"
                icon={<Radio className="h-4 w-4" />}
                title="kube-apiserver"
                subtitle="Central REST Hub"
                detail={activeEdge ? `Routing: ${activeEdge}` : 'Watching HTTPS :6443'}
                active={isHighlighted('apiserver')}
                selected={selectedInfo === 'apiserver'}
                onClick={() => setSelectedInfo('apiserver')}
              />

              <ComponentCard
                id="etcd"
                icon={<Database className="h-4 w-4" />}
                title="etcd"
                subtitle="Raft KV Store"
                detail={`{ desired: ${desired}, actual: ${runningCount} }`}
                active={isHighlighted('etcd')}
                selected={selectedInfo === 'etcd'}
                onClick={() => setSelectedInfo('etcd')}
              />

              <ComponentCard
                id="controller"
                icon={<GitCompare className="h-4 w-4" />}
                title="Controller Manager"
                subtitle="Reconcile Loop"
                detail={
                  runningCount === desired
                    ? 'Diff: 0 (Converged)'
                    : `Diff: ${desired - runningCount > 0 ? '+' : ''}${desired - runningCount} pod(s)`
                }
                active={isHighlighted('controller')}
                selected={selectedInfo === 'controller'}
                onClick={() => setSelectedInfo('controller')}
              />

              <div className="sm:col-span-2">
                <ComponentCard
                  id="scheduler"
                  icon={<Cpu className="h-4 w-4" />}
                  title="kube-scheduler"
                  subtitle="Filter & Score Engine"
                  detail={
                    pendingPods.length > 0
                      ? `Assigning ${pendingPods.length} Pending pod(s)...`
                      : node2Healthy
                        ? 'Ready · 2/2 nodes schedulable'
                        : 'Ready · 1/2 nodes schedulable (node-2 NotReady)'
                  }
                  active={isHighlighted('scheduler')}
                  selected={selectedInfo === 'scheduler'}
                  onClick={() => setSelectedInfo('scheduler')}
                />
              </div>
            </div>

            {/* Animated Control-to-Worker Signal Wire SVG */}
            <div className="mt-3">
              <svg viewBox="0 0 420 26" className="w-full h-6 overflow-visible">
                <line
                  x1="10"
                  y1="13"
                  x2="410"
                  y2="13"
                  stroke="currentColor"
                  className="text-zinc-300 dark:text-slate-700"
                  strokeWidth="2"
                  strokeDasharray="6 6"
                />
                {activeHop && (
                  <motion.circle
                    key={`${activeHop}-${seqRef.current}`}
                    r="5"
                    cy="13"
                    fill="#6366f1"
                    initial={{ cx: 20, opacity: 0.4 }}
                    animate={{ cx: 400, opacity: 1 }}
                    transition={{ duration: slowMo ? 0.8 : 0.45, ease: 'easeInOut' }}
                  />
                )}
              </svg>
            </div>

            {/* Component Inspector Footer */}
            <div className="rounded-xl border border-zinc-200 dark:border-slate-800 bg-zinc-50/90 dark:bg-slate-900/80 p-3 text-xs">
              <div className="flex items-center gap-2 mb-1">
                <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400">
                  {COMPONENT_INFO[selectedInfo].title}
                </span>
                <span className="text-slate-400">·</span>
                <span className="text-slate-500 dark:text-slate-400">
                  {COMPONENT_INFO[selectedInfo].subtitle}
                </span>
              </div>
              <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                {COMPONENT_INFO[selectedInfo].role}
              </p>
            </div>
          </div>

          {/* Worker Plane (Data Plane) */}
          <div className="lg:col-span-5 flex flex-col gap-3">
            {/* Pending Queue if any */}
            <AnimatePresence>
              {pendingPods.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden rounded-xl border border-dashed border-amber-500/60 bg-amber-50/70 dark:bg-amber-950/30 p-3"
                >
                  <div className="font-mono text-[10.5px] font-bold uppercase text-amber-700 dark:text-amber-300 mb-1.5">
                    Unassigned Queue (Waiting for Scheduler)
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {pendingPods.map((p) => (
                      <span
                        key={p.id}
                        className="rounded-md border border-amber-500/40 bg-white dark:bg-slate-900 px-2 py-1 font-mono text-[11px] font-bold text-amber-700 dark:text-amber-300"
                      >
                        {p.name} · Pending
                      </span>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Worker Node 1 */}
            <WorkerNodeBox
              name="worker-node-1"
              healthy
              kubeletActive={isHighlighted('kubelet')}
              pods={node1Pods}
              onInspectKubelet={() => setSelectedInfo('kubelet')}
            />

            {/* Worker Node 2 */}
            <WorkerNodeBox
              name="worker-node-2"
              healthy={node2Healthy}
              kubeletActive={isHighlighted('kubelet') && node2Healthy}
              pods={node2Pods}
              onInspectKubelet={() => setSelectedInfo('kubelet')}
            />
          </div>
        </div>

        {/* Live kubectl Events Feed */}
        <div className="overflow-hidden rounded-xl border border-slate-800 bg-[#0d1117] text-slate-200">
          <div className="flex items-center justify-between border-b border-slate-800 bg-slate-900/90 px-3.5 py-2">
            <span className="font-mono text-[11px] font-bold text-slate-300">
              kubectl get events --sort-by=.lastTimestamp
            </span>
            <span className="font-mono text-[10px] text-emerald-400">● live stream</span>
          </div>
          <div className="max-h-36 overflow-y-auto p-3 font-mono text-[11.5px] space-y-1.5">
            {events.map((ev) => (
              <div key={ev.id} className="flex items-start gap-2 leading-snug">
                <span className="text-slate-500 shrink-0">{ev.time}</span>
                <span
                  className={`shrink-0 rounded px-1.5 text-[10px] font-bold ${
                    ev.type === 'Warning'
                      ? 'bg-rose-500/20 text-rose-300'
                      : 'bg-indigo-500/20 text-indigo-300'
                  }`}
                >
                  {ev.reason}
                </span>
                <span className="text-slate-300">{ev.message}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </InteractiveLab>
  );
}

function ComponentCard({
  icon,
  title,
  subtitle,
  detail,
  active,
  selected,
  onClick,
}: {
  id: ControlComponentId;
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  detail: string;
  active: boolean;
  selected: boolean;
  onClick: () => void;
}) {
  return (
    <motion.button
      type="button"
      onClick={onClick}
      animate={active ? { scale: [1, 1.03, 1] } : { scale: 1 }}
      transition={{ duration: 0.35 }}
      className={`w-full text-left rounded-xl border p-3 transition cursor-pointer ${
        active
          ? 'border-indigo-500 bg-indigo-500/12 dark:bg-indigo-500/20 ring-2 ring-indigo-500/35 shadow-md'
          : selected
            ? 'border-indigo-400/70 dark:border-indigo-600/70 bg-white dark:bg-slate-900 shadow-xs'
            : 'border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 hover:border-indigo-300 dark:hover:border-slate-700'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div
            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
              active
                ? 'bg-indigo-600 text-white'
                : 'bg-indigo-500/12 text-indigo-600 dark:text-indigo-400'
            }`}
          >
            {icon}
          </div>
          <div className="min-w-0">
            <div className="font-mono text-xs font-bold text-slate-900 dark:text-white truncate">
              {title}
            </div>
            <div className="text-[10.5px] text-slate-500 dark:text-slate-400 truncate">
              {subtitle}
            </div>
          </div>
        </div>
        {active && <span className="h-2 w-2 rounded-full bg-indigo-500 animate-ping shrink-0" />}
      </div>
      <div className="mt-2 rounded-md bg-zinc-100/90 dark:bg-slate-950/90 px-2 py-1 font-mono text-[10.5px] text-slate-700 dark:text-slate-300 truncate">
        {detail}
      </div>
    </motion.button>
  );
}

function WorkerNodeBox({
  name,
  healthy,
  kubeletActive,
  pods,
  onInspectKubelet,
}: {
  name: string;
  healthy: boolean;
  kubeletActive: boolean;
  pods: ClusterPod[];
  onInspectKubelet: () => void;
}) {
  return (
    <div
      className={`flex-1 rounded-2xl border p-3.5 transition-all ${
        !healthy
          ? 'border-rose-500/60 bg-rose-50/70 dark:bg-rose-950/25'
          : kubeletActive
            ? 'border-indigo-500 bg-indigo-50/50 dark:bg-indigo-950/25 ring-2 ring-indigo-500/25'
            : 'border-zinc-200 dark:border-slate-800 bg-white/90 dark:bg-slate-950/70'
      }`}
    >
      <div className="flex items-center justify-between gap-2 mb-2.5">
        <div className="flex items-center gap-2">
          <Server
            className={`h-4 w-4 ${
              healthy ? 'text-indigo-600 dark:text-indigo-400' : 'text-rose-500'
            }`}
          />
          <span className="font-mono text-xs font-bold text-slate-900 dark:text-white">{name}</span>
          <span
            className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-bold ${
              healthy
                ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                : 'bg-rose-500/20 text-rose-700 dark:text-rose-300'
            }`}
          >
            {healthy ? 'Ready' : 'NotReady'}
          </span>
        </div>
        <button
          type="button"
          onClick={onInspectKubelet}
          className={`rounded-md border px-2 py-0.5 font-mono text-[10px] font-semibold transition cursor-pointer ${
            kubeletActive
              ? 'border-indigo-500 bg-indigo-600 text-white'
              : 'border-zinc-200 dark:border-slate-700 bg-zinc-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300'
          }`}
        >
          kubelet
        </button>
      </div>

      {!healthy ? (
        <div className="flex items-center justify-center rounded-xl border border-dashed border-rose-400/60 bg-rose-100/50 dark:bg-rose-950/40 p-4 text-center text-xs text-rose-700 dark:text-rose-300 font-medium">
          Node offline — heartbeats stopped. Scheduler excludes this node.
        </div>
      ) : (
        <div className="flex flex-wrap gap-2 min-h-[58px] items-start">
          <AnimatePresence mode="popLayout">
            {pods.length === 0 ? (
              <span className="text-xs text-slate-400 dark:text-slate-500 italic py-2">
                No pods scheduled on this node yet.
              </span>
            ) : (
              pods.map((pod) => (
                <motion.div
                  key={pod.id}
                  layout
                  initial={{ opacity: 0, scale: 0.85 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.8 }}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 font-mono text-[11px] font-bold ${
                    pod.phase === 'Running'
                      ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300'
                      : pod.phase === 'Terminating'
                        ? 'border-rose-500/45 bg-rose-500/15 text-rose-700 dark:text-rose-300 line-through'
                        : 'border-indigo-500/45 bg-indigo-500/12 text-indigo-700 dark:text-indigo-300'
                  }`}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${
                      pod.phase === 'Running'
                        ? 'bg-emerald-500'
                        : pod.phase === 'Terminating'
                          ? 'bg-rose-500 animate-ping'
                          : 'bg-indigo-500 animate-pulse'
                    }`}
                  />
                  <span>{pod.name}</span>
                  <span className="text-[9.5px] opacity-75">{pod.phase}</span>
                </motion.div>
              ))
            )}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}
