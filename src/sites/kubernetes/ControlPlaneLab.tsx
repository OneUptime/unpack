import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Flame, Server } from 'lucide-react';
import { InteractiveLab } from '../../components/LearningBlocks';
import { useTheme } from '../../utils/theme';

type FlowStage = 'idle' | 'apiserver' | 'etcd' | 'scheduler' | 'workers';
type PodStatus = 'running' | 'creating' | 'crashed';
type WorkerNodeId = 'node-1' | 'node-2';

interface ClusterPod {
  id: string;
  label: string;
  node: WorkerNodeId;
  status: PodStatus;
}

const INITIAL_PODS: ClusterPod[] = [
  { id: 'pod-1', label: 'web-1', node: 'node-1', status: 'running' },
  { id: 'pod-2', label: 'web-2', node: 'node-2', status: 'running' },
  { id: 'pod-3', label: 'web-3', node: 'node-1', status: 'running' },
];

export function ControlPlaneLab() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const [desired, setDesired] = useState<number>(3);
  const [pods, setPods] = useState<ClusterPod[]>(INITIAL_PODS);
  const [stage, setStage] = useState<FlowStage>('idle');
  const [targetNode, setTargetNode] = useState<WorkerNodeId | 'both' | null>(null);
  const [takeaway, setTakeaway] = useState<string>(
    'Cluster in sync — 3 of 3 Pods are running across both Worker Nodes. Adjust Desired Pods or crash one to watch Kubernetes self-heal.',
  );

  const timersRef = useRef<number[]>([]);
  const nextNumRef = useRef<number>(4);
  const podsRef = useRef<ClusterPod[]>(INITIAL_PODS);
  const desiredRef = useRef<number>(3);

  const updatePods = useCallback((next: ClusterPod[]) => {
    podsRef.current = next;
    setPods(next);
  }, []);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  useEffect(() => {
    return () => clearTimers();
  }, [clearTimers]);

  const schedule = useCallback((ms: number, fn: () => void) => {
    const id = window.setTimeout(() => {
      timersRef.current = timersRef.current.filter((t) => t !== id);
      fn();
    }, ms);
    timersRef.current.push(id);
  }, []);

  const pickLeastLoadedNode = useCallback((list: ClusterPod[]): WorkerNodeId => {
    const n1 = list.filter((p) => p.node === 'node-1' && p.status !== 'crashed').length;
    const n2 = list.filter((p) => p.node === 'node-2' && p.status !== 'crashed').length;
    return n1 <= n2 ? 'node-1' : 'node-2';
  }, []);

  const handleScale = useCallback(
    (nextDesired: number) => {
      clearTimers();
      const clamped = Math.max(1, Math.min(5, nextDesired));
      desiredRef.current = clamped;
      setDesired(clamped);

      const cleanLive = podsRef.current
        .filter((p) => p.status !== 'crashed')
        .map((p) => (p.status === 'creating' ? { ...p, status: 'running' as const } : p));
      updatePods(cleanLive);

      const diff = clamped - cleanLive.length;
      if (diff === 0) {
        setStage('idle');
        setTargetNode(null);
        setTakeaway(
          `Already converged — ${clamped} of ${clamped} Pods are healthy and balanced across both Worker Nodes.`,
        );
        return;
      }

      setStage('apiserver');
      setTargetNode(null);
      setTakeaway(
        `API Server received your new goal: Desired Pods = ${clamped}.`,
      );

      schedule(360, () => {
        setStage('etcd');
        setTakeaway(
          `etcd saved Desired = ${clamped} and alerted the Control Plane that reality (${cleanLive.length}) differs from your goal.`,
        );
      });

      if (diff > 0) {
        const working = [...cleanLive];
        const added: ClusterPod[] = [];
        const touchedNodes = new Set<WorkerNodeId>();

        for (let i = 0; i < diff; i++) {
          const num = nextNumRef.current++;
          const chosen = pickLeastLoadedNode(working);
          touchedNodes.add(chosen);
          const pod: ClusterPod = {
            id: `pod-${num}`,
            label: `web-${num}`,
            node: chosen,
            status: 'creating',
          };
          working.push(pod);
          added.push(pod);
        }

        const branchTarget: WorkerNodeId | 'both' =
          touchedNodes.size > 1 ? 'both' : Array.from(touchedNodes)[0] ?? 'node-1';

        schedule(760, () => {
          setStage('scheduler');
          setTargetNode(branchTarget);
          setTakeaway(
            `Scheduler picked the least-loaded Worker Node${touchedNodes.size > 1 ? 's' : ''} for ${added.map((p) => p.label).join(', ')}.`,
          );
        });

        schedule(1140, () => {
          setStage('workers');
          updatePods(working);
        });

        schedule(1620, () => {
          updatePods(working.map((p) => ({ ...p, status: 'running' })));
          setStage('idle');
          setTargetNode(null);
          setTakeaway(
            `Scaled up smoothly — ${clamped} of ${clamped} Pods are now running and evenly balanced across your two Worker Nodes.`,
          );
        });
      } else {
        const keep = cleanLive.slice(0, clamped);
        const removed = cleanLive.slice(clamped);
        const removedNodes = new Set(removed.map((p) => p.node));
        const branchTarget: WorkerNodeId | 'both' =
          removedNodes.size > 1 ? 'both' : Array.from(removedNodes)[0] ?? 'node-1';

        schedule(760, () => {
          setStage('workers');
          setTargetNode(branchTarget);
          updatePods(keep);
          setTakeaway(
            `Worker Nodes gracefully stopped ${removed.length} extra Pod${removed.length > 1 ? 's' : ''} to match Desired = ${clamped}.`,
          );
        });

        schedule(1220, () => {
          setStage('idle');
          setTargetNode(null);
          setTakeaway(
            `Scaled down cleanly — ${clamped} of ${clamped} Pods are running, matching your exact desired state.`,
          );
        });
      }
    },
    [clearTimers, pickLeastLoadedNode, schedule, updatePods],
  );

  const handleCrashPod = useCallback(
    (specificId?: string) => {
      const running = podsRef.current.filter((p) => p.status === 'running');
      if (running.length === 0) return;

      clearTimers();
      const victim =
        (specificId ? running.find((p) => p.id === specificId) : undefined) ??
        running[running.length - 1];

      const marked = podsRef.current
        .filter((p) => p.status !== 'crashed')
        .map((p) => (p.id === victim.id ? { ...p, status: 'crashed' as const } : p));
      updatePods(marked);

      setStage('apiserver');
      setTargetNode(victim.node);
      setTakeaway(
        `${victim.label} crashed on ${victim.node === 'node-1' ? 'Worker Node 1' : 'Worker Node 2'} — the node reported the failure to the API Server.`,
      );

      const survivors = marked
        .filter((p) => p.id !== victim.id)
        .map((p) => (p.status === 'creating' ? { ...p, status: 'running' as const } : p));

      const num = nextNumRef.current++;
      const replacementNode = pickLeastLoadedNode(survivors);
      const replacement: ClusterPod = {
        id: `pod-${num}`,
        label: `web-${num}`,
        node: replacementNode,
        status: 'creating',
      };

      schedule(460, () => {
        updatePods(survivors);
        setStage('etcd');
        setTakeaway(
          `etcd sees ${survivors.length} running ≠ ${desiredRef.current} desired — Kubernetes automatically triggers a replacement.`,
        );
      });

      schedule(920, () => {
        setStage('scheduler');
        setTargetNode(replacementNode);
        setTakeaway(
          `Scheduler assigns fresh Pod ${replacement.label} to ${replacementNode === 'node-1' ? 'Worker Node 1' : 'Worker Node 2'}.`,
        );
      });

      schedule(1340, () => {
        setStage('workers');
        updatePods([...survivors, replacement]);
      });

      schedule(1820, () => {
        updatePods([...survivors, { ...replacement, status: 'running' }]);
        setStage('idle');
        setTargetNode(null);
        setTakeaway(
          `Self-healed! ${replacement.label} replaced ${victim.label} automatically — back to ${desiredRef.current} of ${desiredRef.current} healthy Pods.`,
        );
      });
    },
    [clearTimers, pickLeastLoadedNode, schedule, updatePods],
  );

  const handleReset = useCallback(() => {
    clearTimers();
    desiredRef.current = 3;
    nextNumRef.current = 4;
    setDesired(3);
    updatePods(INITIAL_PODS);
    setStage('idle');
    setTargetNode(null);
    setTakeaway(
      'Cluster in sync — 3 of 3 Pods are running across both Worker Nodes. Adjust Desired Pods or crash one to watch Kubernetes self-heal.',
    );
  }, [clearTimers, updatePods]);

  const runningCount = pods.filter((p) => p.status === 'running').length;
  const isReconciling = stage !== 'idle' || runningCount !== desired;
  const node1Pods = pods.filter((p) => p.node === 'node-1');
  const node2Pods = pods.filter((p) => p.node === 'node-2');

  // Theme-aware museum-grade SVG palette
  const indigo = isDark ? '#818cf8' : '#4f46e5';
  const emerald = isDark ? '#34d399' : '#059669';
  const cardFill = isDark ? '#1a1e2c' : '#ffffff';
  const cardBorder = isDark ? 'rgba(255,255,255,0.1)' : 'rgba(15,23,42,0.09)';
  const wireIdle = isDark ? 'rgba(255,255,255,0.14)' : 'rgba(15,23,42,0.14)';
  const ink = isDark ? '#f5f5f7' : '#0f1115';
  const muted = isDark ? '#9ca3af' : '#64748b';

  const cpNodes: {
    id: Exclude<FlowStage, 'idle' | 'workers'>;
    title: string;
    subtitle: string;
    x: number;
    cx: number;
  }[] = [
    { id: 'apiserver', title: 'API Server', subtitle: 'Front Door', x: 46, cx: 149 },
    { id: 'etcd', title: 'etcd', subtitle: `Goal: ${desired} Pods`, x: 327, cx: 430 },
    { id: 'scheduler', title: 'Scheduler', subtitle: 'Picks Best Node', x: 608, cx: 711 },
  ];

  const stageOrder: FlowStage[] = ['idle', 'apiserver', 'etcd', 'scheduler', 'workers'];
  const stageIdx = stageOrder.indexOf(stage);
  const edgeApiEtcdLit = stageIdx >= 2;
  const edgeEtcdSchedLit = stageIdx >= 3;
  const branch1Lit =
    (stage === 'scheduler' || stage === 'workers') &&
    (targetNode === 'node-1' || targetNode === 'both');
  const branch2Lit =
    (stage === 'scheduler' || stage === 'workers') &&
    (targetNode === 'node-2' || targetNode === 'both');

  return (
    <InteractiveLab
      title="Control Plane & Self-Healing Loop"
      subtitle="Set how many Pods you want or crash a live one to watch Kubernetes converge reality back to your goal."
      onReset={handleReset}
      controls={
        <button
          type="button"
          onClick={() => handleCrashPod()}
          disabled={runningCount === 0}
          className="inline-flex items-center gap-1.5 rounded-full bg-zinc-950 dark:bg-white px-4 py-2 text-xs font-semibold text-white dark:text-zinc-950 hover:opacity-90 disabled:opacity-35 transition cursor-pointer"
        >
          <Flame className="h-3.5 w-3.5" />
          Crash a Pod
        </button>
      }
    >
      <div className="space-y-5">
        {/* Main Luminous Architectural Stage */}
        <div className="rounded-3xl border border-zinc-900/8 dark:border-white/10 bg-white dark:bg-[#151821] p-5 sm:p-8 shadow-[0_18px_50px_-30px_rgba(15,23,42,0.16)] dark:shadow-[0_24px_60px_-24px_rgba(0,0,0,0.6)]">
          {/* Top Bar: Desired Pods Stepper + Big Live Headline Metric */}
          <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-zinc-900/6 dark:border-white/8">
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-sm font-medium text-zinc-600 dark:text-zinc-400">
                Desired Pods
              </span>
              <div
                role="group"
                aria-label="Desired Pods"
                className="inline-flex items-center rounded-full border border-zinc-900/8 dark:border-white/10 bg-zinc-100/80 dark:bg-white/[0.05] p-1"
              >
                {[1, 2, 3, 4, 5].map((n) => {
                  const active = desired === n;
                  return (
                    <button
                      key={n}
                      type="button"
                      onClick={() => handleScale(n)}
                      className={`h-8 w-9 rounded-full font-mono text-sm font-semibold transition cursor-pointer ${
                        active
                          ? 'bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 shadow-xs'
                          : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white'
                      }`}
                    >
                      {n}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center gap-3.5">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                  isReconciling
                    ? 'bg-indigo-500/12 text-indigo-700 dark:text-indigo-300'
                    : 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300'
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    isReconciling ? 'bg-indigo-500' : 'bg-emerald-500'
                  }`}
                />
                {isReconciling ? 'Reconciling' : 'In Sync'}
              </span>
              <div className="flex items-baseline gap-1 font-mono">
                <span
                  className={`text-2xl sm:text-3xl font-bold tracking-tight ${
                    isReconciling
                      ? 'text-indigo-600 dark:text-indigo-400'
                      : 'text-zinc-950 dark:text-white'
                  }`}
                >
                  {runningCount}
                </span>
                <span className="text-lg font-medium text-zinc-400 dark:text-zinc-500">
                  / {desired}
                </span>
              </div>
            </div>
          </div>

          {/* Sculptural Control Plane Flow SVG */}
          <div className="pt-5 pb-1">
            <svg
              viewBox="0 0 860 186"
              className="w-full h-auto select-none"
              role="img"
              aria-label="Kubernetes Control Plane architectural flow from API Server to etcd to Scheduler down to two Worker Nodes"
            >
              <defs>
                <filter id="cpLabShadow" x="-15%" y="-20%" width="130%" height="150%">
                  <feDropShadow
                    dx="0"
                    dy="8"
                    stdDeviation="10"
                    floodColor="#1e1b4b"
                    floodOpacity={isDark ? '0.4' : '0.07'}
                  />
                </filter>
                <radialGradient id="cpLabAura" cx="50%" cy="35%" r="55%">
                  <stop offset="0%" stopColor={indigo} stopOpacity={isDark ? '0.14' : '0.08'} />
                  <stop offset="100%" stopColor={indigo} stopOpacity="0" />
                </radialGradient>
              </defs>

              <ellipse cx="430" cy="70" rx="390" ry="74" fill="url(#cpLabAura)" />

              {/* Subtle Section Eyebrow */}
              <text
                x="46"
                y="14"
                fontSize="11"
                fontFamily="JetBrains Mono, monospace"
                fontWeight="600"
                letterSpacing="1.4"
                fill={muted}
              >
                CONTROL PLANE
              </text>

              {/* Horizontal Connectors: API Server -> etcd -> Scheduler */}
              <line
                x1="252"
                y1="68"
                x2="321"
                y2="68"
                stroke={edgeApiEtcdLit ? indigo : wireIdle}
                strokeWidth={edgeApiEtcdLit ? 2.6 : 1.8}
                strokeLinecap="round"
              />
              <polygon
                points="327,68 318,63 318,73"
                fill={edgeApiEtcdLit ? indigo : wireIdle}
              />

              <line
                x1="533"
                y1="68"
                x2="602"
                y2="68"
                stroke={edgeEtcdSchedLit ? indigo : wireIdle}
                strokeWidth={edgeEtcdSchedLit ? 2.6 : 1.8}
                strokeLinecap="round"
              />
              <polygon
                points="608,68 599,63 599,73"
                fill={edgeEtcdSchedLit ? indigo : wireIdle}
              />

              {/* Curved Branches: Scheduler -> Worker Node 1 & Worker Node 2 */}
              <path
                d="M 711 110 C 711 152, 215 132, 215 182"
                fill="none"
                stroke={branch1Lit ? indigo : wireIdle}
                strokeWidth={branch1Lit ? 2.6 : 1.6}
                strokeDasharray={branch1Lit ? '6 5' : undefined}
                className={branch1Lit ? 'animate-dash-flow' : undefined}
              />
              <path
                d="M 711 110 C 711 152, 645 140, 645 182"
                fill="none"
                stroke={branch2Lit ? indigo : wireIdle}
                strokeWidth={branch2Lit ? 2.6 : 1.6}
                strokeDasharray={branch2Lit ? '6 5' : undefined}
                className={branch2Lit ? 'animate-dash-flow' : undefined}
              />

              {/* End anchor dots above the two Worker Nodes */}
              <circle cx="215" cy="180" r="4" fill={branch1Lit ? indigo : wireIdle} />
              <circle cx="645" cy="180" r="4" fill={branch2Lit ? indigo : wireIdle} />

              {/* Three Sculptural Control Plane Cards */}
              {cpNodes.map((node) => {
                const isActive = stage === node.id;
                const isPassed =
                  stage !== 'idle' && stageOrder.indexOf(node.id) < stageIdx;
                const strokeColor = isActive
                  ? indigo
                  : isPassed
                    ? emerald
                    : cardBorder;

                return (
                  <motion.g
                    key={node.id}
                    filter="url(#cpLabShadow)"
                    initial={false}
                    animate={{ y: isActive ? -3 : 0 }}
                    transition={{ duration: 0.25, ease: 'easeOut' }}
                  >
                    <rect
                      x={node.x}
                      y="28"
                      width="206"
                      height="80"
                      rx="18"
                      fill={
                        isActive
                          ? isDark
                            ? 'rgba(129,140,248,0.14)'
                            : '#eef2ff'
                          : cardFill
                      }
                      stroke={strokeColor}
                      strokeWidth={isActive ? 2.2 : 1.4}
                    />
                    <text
                      x={node.cx}
                      y="62"
                      textAnchor="middle"
                      fontSize="17"
                      fontFamily="Inter, -apple-system, sans-serif"
                      fontWeight="600"
                      fill={ink}
                    >
                      {node.title}
                    </text>
                    <text
                      x={node.cx}
                      y="85"
                      textAnchor="middle"
                      fontSize="12.5"
                      fontFamily="JetBrains Mono, monospace"
                      fill={isActive ? indigo : muted}
                    >
                      {node.subtitle}
                    </text>
                  </motion.g>
                );
              })}

              {/* Calm gliding signal orb across the Control Plane when active */}
              {stage !== 'idle' && (
                <motion.circle
                  r="5.5"
                  cy="28"
                  fill={indigo}
                  initial={false}
                  animate={{
                    cx:
                      stage === 'apiserver'
                        ? 149
                        : stage === 'etcd'
                          ? 430
                          : 711,
                    opacity: stage === 'workers' ? 0 : 1,
                  }}
                  transition={{ type: 'spring', stiffness: 160, damping: 24 }}
                />
              )}
            </svg>
          </div>

          {/* Two Spacious Worker Nodes with Big Green Pod Pills */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {(
              [
                { id: 'node-1' as const, title: 'Worker Node 1', list: node1Pods },
                { id: 'node-2' as const, title: 'Worker Node 2', list: node2Pods },
              ] as const
            ).map((worker) => {
              const workerLit =
                stage === 'workers' &&
                (targetNode === worker.id || targetNode === 'both');
              const runningOnNode = worker.list.filter((p) => p.status === 'running').length;

              return (
                <div
                  key={worker.id}
                  className={`rounded-2xl border p-5 sm:p-6 transition-colors duration-300 ${
                    workerLit
                      ? 'border-indigo-500/40 bg-indigo-50/40 dark:bg-indigo-500/[0.08]'
                      : 'border-zinc-900/8 dark:border-white/10 bg-zinc-50/75 dark:bg-white/[0.025]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-4">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-white dark:bg-[#1c202d] border border-zinc-900/8 dark:border-white/10 text-zinc-700 dark:text-zinc-300">
                        <Server className="h-4 w-4" />
                      </span>
                      <span className="text-sm sm:text-base font-semibold text-zinc-950 dark:text-zinc-50">
                        {worker.title}
                      </span>
                    </div>
                    <span className="font-mono text-xs font-medium text-zinc-500 dark:text-zinc-400">
                      {runningOnNode} {runningOnNode === 1 ? 'Pod' : 'Pods'}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 min-h-[56px]">
                    <AnimatePresence mode="popLayout">
                      {worker.list.length === 0 ? (
                        <motion.span
                          key="empty"
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          className="text-sm text-zinc-400 dark:text-zinc-500"
                        >
                          Idle — ready for Pods
                        </motion.span>
                      ) : (
                        worker.list.map((pod) => {
                          const isRunning = pod.status === 'running';
                          const isCrashed = pod.status === 'crashed';
                          return (
                            <motion.button
                              key={pod.id}
                              type="button"
                              layout
                              initial={{ opacity: 0, scale: 0.88 }}
                              animate={{ opacity: isCrashed ? 0.55 : 1, scale: 1 }}
                              exit={{ opacity: 0, scale: 0.86 }}
                              transition={{ duration: 0.28, ease: 'easeOut' }}
                              onClick={() => isRunning && handleCrashPod(pod.id)}
                              title={isRunning ? 'Click to crash this Pod' : undefined}
                              className={`inline-flex items-center gap-2.5 rounded-full border px-4 py-2 text-sm font-medium transition ${
                                isRunning
                                  ? 'border-emerald-500/25 bg-emerald-500/[0.1] dark:bg-emerald-400/[0.12] text-emerald-900 dark:text-emerald-200 hover:border-rose-400/50 cursor-pointer'
                                  : isCrashed
                                    ? 'border-rose-500/35 bg-rose-500/[0.1] text-rose-700 dark:text-rose-300 line-through cursor-default'
                                    : 'border-indigo-500/35 bg-indigo-500/[0.1] text-indigo-800 dark:text-indigo-200 cursor-default'
                              }`}
                            >
                              <span
                                className={`h-2.5 w-2.5 rounded-full ${
                                  isRunning
                                    ? 'bg-emerald-500'
                                    : isCrashed
                                      ? 'bg-rose-500'
                                      : 'bg-indigo-500'
                                }`}
                              />
                              <span className="font-mono font-semibold">{pod.label}</span>
                              {!isRunning && (
                                <span className="text-xs opacity-80">
                                  {isCrashed ? 'Crashed' : 'Starting…'}
                                </span>
                              )}
                            </motion.button>
                          );
                        })
                      )}
                    </AnimatePresence>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Single Crisp Plain-English Takeaway Line */}
        <div className="flex items-center gap-3 rounded-2xl border border-zinc-900/8 dark:border-white/10 bg-white dark:bg-[#151821] px-6 py-4 shadow-[0_6px_22px_-16px_rgba(15,23,42,0.14)]">
          <span
            className={`h-2.5 w-2.5 shrink-0 rounded-full ${
              isReconciling ? 'bg-indigo-500' : 'bg-emerald-500'
            }`}
          />
          <p className="text-sm sm:text-[15.5px] leading-relaxed text-zinc-700 dark:text-zinc-300">
            {takeaway}
          </p>
        </div>
      </div>
    </InteractiveLab>
  );
}
