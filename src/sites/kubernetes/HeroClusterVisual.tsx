import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { RefreshCw, Skull } from 'lucide-react';
import { useTheme } from '../../utils/theme';

type PodState = 'Running' | 'Terminating' | 'Starting';

interface SimplePod {
  id: string;
  name: string;
  node: 'node-a' | 'node-b';
  status: PodState;
}

const INITIAL_PODS: SimplePod[] = [
  { id: 'p-1', name: 'api-1', node: 'node-a', status: 'Running' },
  { id: 'p-2', name: 'api-2', node: 'node-a', status: 'Running' },
  { id: 'p-3', name: 'api-3', node: 'node-b', status: 'Running' },
];

export function HeroClusterVisual() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const [pods, setPods] = useState<SimplePod[]>(INITIAL_PODS);
  const [heals, setHeals] = useState(0);
  const [headline, setHeadline] = useState('3 of 3 pods healthy. Click any pod or Kill a Pod to test self-healing.');
  const seqRef = useRef(4);
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((t) => window.clearTimeout(t));
    };
  }, []);

  const schedule = (fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      timersRef.current = timersRef.current.filter((t) => t !== id);
      fn();
    }, ms);
    timersRef.current.push(id);
  };

  const runningCount = pods.filter((p) => p.status === 'Running').length;
  const isHealing = runningCount < 3 || pods.some((p) => p.status !== 'Running');

  const killPod = (targetId?: string) => {
    const healthy = pods.filter((p) => p.status === 'Running');
    if (healthy.length === 0) return;
    const victim = (targetId ? healthy.find((p) => p.id === targetId) : undefined) ?? healthy[healthy.length - 1];
    if (!victim) return;

    const nextNum = seqRef.current++;
    const replacement: SimplePod = {
      id: `p-${nextNum}`,
      name: `api-${nextNum}`,
      node: victim.node,
      status: 'Starting',
    };

    setHeadline(`${victim.name} crashed — Control Plane notices only ${healthy.length - 1} of 3 pods are healthy.`);
    setPods((prev) => prev.map((p) => (p.id === victim.id ? { ...p, status: 'Terminating' } : p)));

    schedule(() => {
      setHeadline(`Control Plane schedules replacement ${replacement.name} on ${victim.node}...`);
      setPods((prev) => [...prev.filter((p) => p.id !== victim.id), replacement]);
    }, 650);

    schedule(() => {
      setPods((prev) =>
        prev.map((p) => (p.id === replacement.id ? { ...p, status: 'Running' } : p)),
      );
      setHeals((c) => c + 1);
      setHeadline(`Self-healed! ${replacement.name} is Running — cluster is back to 3 of 3 healthy pods.`);
    }, 1550);
  };

  const nodes: { id: 'node-a' | 'node-b'; title: string; zone: string }[] = [
    { id: 'node-a', title: 'Worker Node A', zone: 'Zone 1' },
    { id: 'node-b', title: 'Worker Node B', zone: 'Zone 2' },
  ];

  return (
    <div className="bg-white dark:bg-[#151821]">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-200/75 dark:border-zinc-800/80 px-6 sm:px-9 py-5">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span
              className={`h-2 w-2 rounded-full ${isHealing ? 'bg-amber-500 animate-pulse' : 'bg-emerald-500'}`}
            />
            <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-zinc-400">
              Live Reconciliation Loop
            </span>
          </div>
          <h2 className="font-display text-lg sm:text-xl font-semibold text-zinc-950 dark:text-white">
            Watch Kubernetes heal itself automatically
          </h2>
        </div>

        <button
          type="button"
          onClick={() => killPod()}
          disabled={runningCount === 0}
          className="inline-flex items-center gap-2 rounded-full bg-rose-600 hover:bg-rose-500 disabled:opacity-40 px-5 py-2.5 text-xs font-medium text-white transition active:scale-95 cursor-pointer"
        >
          <Skull className="h-3.5 w-3.5" />
          Kill a Pod
        </button>
      </div>

      {/* Spacious Architectural Diagram */}
      <div className="bg-dot-grid px-5 py-8 sm:px-10 sm:py-10">
        {/* Control Plane Brain */}
        <div
          className={`mx-auto max-w-2xl rounded-2xl border px-6 py-4 flex flex-wrap items-center justify-between gap-4 transition-colors duration-300 ${
            isHealing
              ? 'border-indigo-400 dark:border-indigo-500 bg-indigo-50/90 dark:bg-indigo-500/15'
              : 'border-zinc-200/90 dark:border-zinc-700/80 bg-white dark:bg-[#151821]'
          }`}
        >
          <div className="flex items-center gap-3.5">
            <div
              className={`flex h-10 w-10 items-center justify-center rounded-xl transition-colors ${
                isHealing
                  ? 'bg-indigo-600 text-white'
                  : 'bg-indigo-500/12 text-indigo-600 dark:text-indigo-400'
              }`}
            >
              <RefreshCw className={`h-5 w-5 ${isHealing ? 'animate-spin' : ''}`} />
            </div>
            <div>
              <div className="text-base font-semibold text-zinc-950 dark:text-white">
                Control Plane
              </div>
              <div className="text-sm text-zinc-500 dark:text-zinc-400">
                {isHealing ? 'Drift detected — creating replacement pod' : 'Desired: 3 pods · Actual: 3 pods'}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-4 font-mono text-xs">
            <span className="rounded-full bg-zinc-100 dark:bg-zinc-800 px-3 py-1 font-semibold text-zinc-700 dark:text-zinc-200">
              {`Ready ${runningCount}/3`}
            </span>
            {heals > 0 && (
              <span className="text-indigo-600 dark:text-indigo-400 font-semibold">
                {`${heals} healed`}
              </span>
            )}
          </div>
        </div>

        {/* Clean SVG Control Signal Branches */}
        <div className="mx-auto max-w-2xl">
          <svg viewBox="0 0 600 44" className="w-full h-11 overflow-visible" aria-hidden="true">
            <path
              d="M300 0 V18 H150 V44 M300 18 H450 V44"
              fill="none"
              stroke={isHealing ? '#4f46e5' : isDark ? '#3f3f46' : '#d4d4d8'}
              strokeWidth={isHealing ? 2.5 : 2}
              strokeDasharray={isHealing ? '5 5' : undefined}
            />
            {isHealing && (
              <>
                <motion.circle
                  r="4.5"
                  fill="#4f46e5"
                  animate={{ cx: [300, 300, 150, 150], cy: [2, 18, 18, 42] }}
                  transition={{ duration: 0.9, repeat: Infinity }}
                />
                <motion.circle
                  r="4.5"
                  fill="#4f46e5"
                  animate={{ cx: [300, 300, 450, 450], cy: [2, 18, 18, 42] }}
                  transition={{ duration: 0.9, delay: 0.25, repeat: Infinity }}
                />
              </>
            )}
          </svg>
        </div>

        {/* Two Large Worker Nodes */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {nodes.map((node) => {
            const nodePods = pods.filter((p) => p.node === node.id);
            return (
              <div
                key={node.id}
                className="rounded-2xl border border-zinc-200/85 dark:border-zinc-800 bg-white dark:bg-[#151821] p-5 sm:p-6"
              >
                <div className="flex items-center justify-between mb-4">
                  <span className="text-sm font-semibold text-zinc-950 dark:text-white">
                    {node.title}
                  </span>
                  <span className="font-mono text-xs text-zinc-400">{node.zone}</span>
                </div>

                <div className="grid grid-cols-2 gap-3 min-h-[104px]">
                  <AnimatePresence mode="popLayout">
                    {nodePods.map((pod) => {
                      const isRun = pod.status === 'Running';
                      const isTerm = pod.status === 'Terminating';
                      return (
                        <motion.button
                          key={pod.id}
                          type="button"
                          layout
                          initial={{ opacity: 0, scale: 0.85 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.8 }}
                          transition={{ type: 'spring', stiffness: 320, damping: 24 }}
                          onClick={() => isRun && killPod(pod.id)}
                          disabled={!isRun}
                          className={`flex flex-col justify-between rounded-xl border p-4 text-left transition ${
                            isRun
                              ? 'border-emerald-200 dark:border-emerald-500/30 bg-emerald-50/45 dark:bg-emerald-500/10 hover:border-rose-400 dark:hover:border-rose-500/60 cursor-pointer'
                              : isTerm
                                ? 'border-rose-300 dark:border-rose-500/50 bg-rose-50 dark:bg-rose-500/15'
                                : 'border-dashed border-indigo-400 dark:border-indigo-500 bg-indigo-50/70 dark:bg-indigo-500/15'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 w-full">
                            <span
                              className={`h-2.5 w-2.5 rounded-full ${
                                isRun
                                  ? 'bg-emerald-500'
                                  : isTerm
                                    ? 'bg-rose-500 animate-ping'
                                    : 'bg-indigo-500 animate-pulse'
                              }`}
                            />
                            <span className="font-mono text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                              {pod.status}
                            </span>
                          </div>
                          <div className="mt-3 font-mono text-base font-bold text-zinc-950 dark:text-white">
                            {pod.name}
                          </div>
                        </motion.button>
                      );
                    })}
                  </AnimatePresence>
                </div>
              </div>
            );
          })}
        </div>

        {/* Calm Single-Line Live Status Caption */}
        <div className="mt-5 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-[#151821] px-5 py-3.5 text-center text-sm text-zinc-600 dark:text-zinc-300">
          {headline}
        </div>
      </div>
    </div>
  );
}
