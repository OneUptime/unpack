import { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Check } from 'lucide-react';
import { InteractiveLab } from '../../components/LearningBlocks';
import { useTheme } from '../../utils/theme';

type WorkflowPhase = 'fresh' | 'initialized' | 'planned' | 'applying' | 'applied';
type NodeState = 'idle' | 'ready' | 'planned' | 'creating' | 'created';

interface CloudNode {
  id: string;
  title: string;
  address: string;
  wave: 1 | 2 | 3;
  cx: number;
  cy: number;
}

const CLOUD_NODES: CloudNode[] = [
  { id: 'vpc', title: 'VPC', address: 'aws_vpc.main', wave: 1, cx: 140, cy: 166 },
  { id: 'subnet', title: 'Subnet', address: 'aws_subnet.private', wave: 2, cx: 440, cy: 106 },
  { id: 'firewall', title: 'Firewall', address: 'aws_security_group.app', wave: 2, cx: 440, cy: 226 },
  { id: 'db', title: 'Database', address: 'aws_db_instance.db', wave: 3, cx: 740, cy: 106 },
  { id: 'app', title: 'App Server', address: 'aws_instance.app', wave: 3, cx: 740, cy: 226 },
];

const EDGES: { from: string; to: string }[] = [
  { from: 'vpc', to: 'subnet' },
  { from: 'vpc', to: 'firewall' },
  { from: 'subnet', to: 'db' },
  { from: 'subnet', to: 'app' },
  { from: 'firewall', to: 'db' },
  { from: 'firewall', to: 'app' },
];

const WAVES: { wave: 1 | 2 | 3; x: number; label: string }[] = [
  { wave: 1, x: 28, label: 'WAVE 1 · FOUNDATION' },
  { wave: 2, x: 328, label: 'WAVE 2 · PARALLEL ×2' },
  { wave: 3, x: 628, label: 'WAVE 3 · PARALLEL ×2' },
];

function makeStates(state: NodeState): Record<string, NodeState> {
  return CLOUD_NODES.reduce(
    (acc, node) => {
      acc[node.id] = state;
      return acc;
    },
    {} as Record<string, NodeState>,
  );
}

export default function WorkflowDagLab() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const [phase, setPhase] = useState<WorkflowPhase>('fresh');
  const [nodeStates, setNodeStates] = useState<Record<string, NodeState>>(() =>
    makeStates('idle'),
  );
  const [activeWave, setActiveWave] = useState<1 | 2 | 3 | null>(null);
  const timersRef = useRef<number[]>([]);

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

  const handleInit = () => {
    if (phase === 'applying') return;
    clearTimers();
    setPhase('initialized');
    setActiveWave(null);
    setNodeStates(makeStates('ready'));
  };

  const handlePlan = () => {
    if (phase === 'fresh' || phase === 'applying') return;
    clearTimers();
    setPhase('planned');
    setActiveWave(null);
    setNodeStates(makeStates('planned'));
  };

  const handleApply = () => {
    if (phase !== 'planned') return;
    clearTimers();
    setPhase('applying');
    setActiveWave(1);
    setNodeStates({
      vpc: 'creating',
      subnet: 'planned',
      firewall: 'planned',
      db: 'planned',
      app: 'planned',
    });

    schedule(680, () => {
      setActiveWave(2);
      setNodeStates({
        vpc: 'created',
        subnet: 'creating',
        firewall: 'creating',
        db: 'planned',
        app: 'planned',
      });
    });

    schedule(1420, () => {
      setActiveWave(3);
      setNodeStates({
        vpc: 'created',
        subnet: 'created',
        firewall: 'created',
        db: 'creating',
        app: 'creating',
      });
    });

    schedule(2160, () => {
      setActiveWave(null);
      setPhase('applied');
      setNodeStates(makeStates('created'));
    });
  };

  const handleReset = () => {
    clearTimers();
    setPhase('fresh');
    setActiveWave(null);
    setNodeStates(makeStates('idle'));
  };

  const createdCount = Object.values(nodeStates).filter((s) => s === 'created').length;
  const initDone = phase !== 'fresh';
  const planDone = phase === 'planned' || phase === 'applying' || phase === 'applied';
  const applyDone = phase === 'applied';

  // Theme-aware museum-grade SVG colors
  const purple = isDark ? '#c084fc' : '#7e22ce';
  const indigo = isDark ? '#818cf8' : '#4f46e5';
  const emerald = isDark ? '#34d399' : '#059669';
  const cardFill = isDark ? '#1a1e2c' : '#ffffff';
  const trayFill = isDark ? 'rgba(255,255,255,0.025)' : 'rgba(244,244,245,0.65)';
  const cardStroke = isDark ? 'rgba(255,255,255,0.1)' : 'rgba(15,23,42,0.09)';
  const wireIdle = isDark ? 'rgba(255,255,255,0.13)' : 'rgba(15,23,42,0.13)';
  const ink = isDark ? '#f5f5f7' : '#0f1115';
  const muted = isDark ? '#9ca3af' : '#64748b';

  const nodeById = (id: string) => CLOUD_NODES.find((n) => n.id === id) ?? CLOUD_NODES[0];

  const statusLabel = (s: NodeState): string => {
    switch (s) {
      case 'idle':
        return 'Waiting';
      case 'ready':
        return 'Provider Ready';
      case 'planned':
        return '+ Create';
      case 'creating':
        return 'Creating…';
      case 'created':
        return 'Live ✓';
    }
  };

  const takeaway =
    phase === 'fresh'
      ? 'Start with 1. init to download the cloud provider plugin before planning or creating any resources.'
      : phase === 'initialized'
        ? 'Provider ready! Now run 2. plan to inspect the 5-node dependency graph safely before anything is created.'
        : phase === 'planned'
          ? 'Plan verified — Terraform mapped 6 dependency edges into 3 parallel waves (+5 to add, 0 live changes yet). Click 3. apply to build.'
          : phase === 'applying'
            ? activeWave === 1
              ? 'Wave 1 running — creating the foundational VPC first because every other resource depends on it.'
              : activeWave === 2
                ? 'Wave 2 running in parallel — Subnet and Firewall have no dependency on each other, so Terraform creates both at once.'
                : 'Wave 3 running in parallel — Database and App Server now launch simultaneously inside your Subnet and Firewall.'
            : 'Apply complete! Building Subnet + Firewall and Database + App Server in parallel waves finished in 5.4 s instead of 9.2 s sequentially.';

  return (
    <InteractiveLab
      title="Terraform Workflow & Parallel Dependency Graph"
      subtitle="Step through init → plan → apply to watch Terraform build 5 cloud resources in parallel waves."
      onReset={handleReset}
      controls={
        <div
          role="group"
          aria-label="Terraform workflow steps"
          className="inline-flex items-center rounded-full border border-zinc-900/8 dark:border-white/10 bg-zinc-100/85 dark:bg-white/[0.06] p-1 gap-0.5"
        >
          <button
            type="button"
            disabled={phase === 'applying'}
            onClick={handleInit}
            className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 font-mono text-xs font-semibold transition cursor-pointer disabled:opacity-40 ${
              phase === 'fresh'
                ? 'bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 shadow-xs'
                : 'text-emerald-700 dark:text-emerald-300 hover:bg-white/60 dark:hover:bg-white/10'
            }`}
          >
            {initDone && <Check className="h-3 w-3" />}
            1. init
          </button>

          <button
            type="button"
            disabled={phase === 'fresh' || phase === 'applying'}
            onClick={handlePlan}
            className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 font-mono text-xs font-semibold transition cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed ${
              phase === 'initialized'
                ? 'bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 shadow-xs'
                : planDone
                  ? 'text-emerald-700 dark:text-emerald-300 hover:bg-white/60 dark:hover:bg-white/10'
                  : 'text-zinc-500 dark:text-zinc-400'
            }`}
          >
            {planDone && <Check className="h-3 w-3" />}
            2. plan
          </button>

          <button
            type="button"
            disabled={phase !== 'planned'}
            onClick={handleApply}
            className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 font-mono text-xs font-semibold transition cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed ${
              phase === 'planned'
                ? 'bg-purple-600 text-white shadow-xs hover:bg-purple-500'
                : applyDone
                  ? 'text-emerald-700 dark:text-emerald-300'
                  : 'text-zinc-500 dark:text-zinc-400'
            }`}
          >
            {applyDone && <Check className="h-3 w-3" />}
            3. apply
          </button>
        </div>
      }
    >
      <div className="space-y-5">
        {/* Main Luminous Porcelain Stage */}
        <div className="rounded-3xl border border-zinc-900/8 dark:border-white/10 bg-white dark:bg-[#151821] p-5 sm:p-8 shadow-[0_18px_50px_-30px_rgba(15,23,42,0.16)] dark:shadow-[0_24px_60px_-24px_rgba(0,0,0,0.6)]">
          {/* Top Bar: Current Phase Label + Headline Resource Counter */}
          <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-zinc-900/6 dark:border-white/8">
            <div className="flex items-center gap-3">
              <span
                className={`rounded-full px-3 py-1 font-mono text-xs font-semibold ${
                  phase === 'applied'
                    ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300'
                    : phase === 'applying'
                      ? 'bg-purple-500/15 text-purple-700 dark:text-purple-300'
                      : phase === 'planned'
                        ? 'bg-indigo-500/12 text-indigo-700 dark:text-indigo-300'
                        : 'bg-zinc-100 dark:bg-white/[0.06] text-zinc-600 dark:text-zinc-300'
                }`}
              >
                {phase === 'fresh'
                  ? 'Step 1 · Run init'
                  : phase === 'initialized'
                    ? 'Step 2 · Run plan'
                    : phase === 'planned'
                      ? 'Step 3 · Ready to apply'
                      : phase === 'applying'
                        ? `Applying Wave ${activeWave} / 3`
                        : 'All 5 Resources Live'}
              </span>
              <span className="hidden sm:inline text-sm text-zinc-500 dark:text-zinc-400">
                Parallel DAG: <strong className="font-mono text-zinc-900 dark:text-zinc-100">5.4 s</strong> vs{' '}
                <span className="font-mono line-through opacity-70">9.2 s</span>
              </span>
            </div>

            <div className="flex items-baseline gap-1.5 font-mono">
              <span
                className={`text-2xl sm:text-3xl font-bold tracking-tight ${
                  applyDone
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : phase === 'applying'
                      ? 'text-purple-600 dark:text-purple-400'
                      : phase === 'planned'
                        ? 'text-indigo-600 dark:text-indigo-400'
                        : 'text-zinc-950 dark:text-white'
                }`}
              >
                {phase === 'planned' ? '+5' : createdCount}
              </span>
              <span className="text-lg font-medium text-zinc-400 dark:text-zinc-500">
                {phase === 'planned' ? 'planned' : '/ 5 live'}
              </span>
            </div>
          </div>

          {/* Spacious 5-Node Cloud Dependency Graph SVG */}
          <div className="pt-6 overflow-x-auto">
            <div className="min-w-[640px]">
              <svg
                viewBox="0 0 880 306"
                className="w-full h-auto select-none"
                role="img"
                aria-label="Five-node Terraform cloud dependency graph across three parallel waves: VPC to Subnet and Firewall to Database and App Server"
              >
                <defs>
                  <filter id="wfLabShadow" x="-15%" y="-20%" width="130%" height="150%">
                    <feDropShadow
                      dx="0"
                      dy="8"
                      stdDeviation="10"
                      floodColor="#0f172a"
                      floodOpacity={isDark ? '0.42' : '0.07'}
                    />
                  </filter>
                  <radialGradient id="wfLabAura" cx="50%" cy="52%" r="48%">
                    <stop
                      offset="0%"
                      stopColor={applyDone ? emerald : purple}
                      stopOpacity={isDark ? '0.13' : '0.07'}
                    />
                    <stop
                      offset="100%"
                      stopColor={applyDone ? emerald : purple}
                      stopOpacity="0"
                    />
                  </radialGradient>
                </defs>

                <ellipse cx="440" cy="160" rx="410" ry="125" fill="url(#wfLabAura)" />

                {/* 3 Parallel Wave Trays */}
                {WAVES.map((col) => {
                  const isWaveLit = activeWave === col.wave;
                  return (
                    <g key={col.wave}>
                      <rect
                        x={col.x}
                        y="12"
                        width="224"
                        height="282"
                        rx="22"
                        fill={
                          isWaveLit
                            ? isDark
                              ? 'rgba(192,132,252,0.08)'
                              : 'rgba(126,34,206,0.045)'
                            : trayFill
                        }
                        stroke={isWaveLit ? purple : cardStroke}
                        strokeOpacity={isWaveLit ? 0.55 : 0.7}
                        strokeWidth={isWaveLit ? 1.6 : 1}
                        strokeDasharray={isWaveLit ? '6 4' : undefined}
                      />
                      <text
                        x={col.x + 112}
                        y="38"
                        textAnchor="middle"
                        fontSize="11"
                        fontFamily="JetBrains Mono, monospace"
                        fontWeight="600"
                        letterSpacing="1.1"
                        fill={isWaveLit ? purple : muted}
                      >
                        {col.label}
                      </text>
                    </g>
                  );
                })}

                {/* Smooth Cubic Bezier Dependency Edges */}
                {EDGES.map((edge) => {
                  const from = nodeById(edge.from);
                  const to = nodeById(edge.to);
                  const fromState = nodeStates[edge.from];
                  const toState = nodeStates[edge.to];

                  const x1 = from.cx + 90;
                  const y1 = from.cy;
                  const x2 = to.cx - 90;
                  const y2 = to.cy;
                  const midX = (x1 + x2) / 2;
                  const d = `M ${x1} ${y1} C ${midX} ${y1}, ${midX} ${y2}, ${x2} ${y2}`;

                  const isLiveEdge = fromState === 'created' && toState === 'created';
                  const isFlowingEdge = fromState === 'created' && toState === 'creating';
                  const isPlannedEdge = phase === 'planned';

                  const strokeColor = isLiveEdge
                    ? emerald
                    : isFlowingEdge
                      ? purple
                      : isPlannedEdge
                        ? indigo
                        : wireIdle;

                  return (
                    <g key={`${edge.from}-${edge.to}`}>
                      <path
                        d={d}
                        fill="none"
                        stroke={strokeColor}
                        strokeOpacity={isLiveEdge || isFlowingEdge ? 0.9 : isPlannedEdge ? 0.55 : 1}
                        strokeWidth={isLiveEdge || isFlowingEdge ? 2.4 : 1.6}
                      />
                      {isFlowingEdge && (
                        <path
                          d={d}
                          fill="none"
                          stroke={purple}
                          strokeWidth="2.6"
                          strokeDasharray="6 6"
                          className="animate-dash-flow"
                        />
                      )}
                    </g>
                  );
                })}

                {/* 5 Sculptural Cloud Resource Nodes */}
                {CLOUD_NODES.map((node) => {
                  const st = nodeStates[node.id];
                  const cardW = 180;
                  const cardH = 82;
                  const x = node.cx - cardW / 2;
                  const y = node.cy - cardH / 2;

                  const fill =
                    st === 'created'
                      ? isDark
                        ? 'rgba(52,211,153,0.12)'
                        : '#ecfdf5'
                      : st === 'creating'
                        ? isDark
                          ? 'rgba(192,132,252,0.15)'
                          : '#faf5ff'
                        : st === 'planned'
                          ? isDark
                            ? 'rgba(129,140,248,0.12)'
                            : '#eef2ff'
                          : cardFill;

                  const stroke =
                    st === 'created'
                      ? emerald
                      : st === 'creating'
                        ? purple
                        : st === 'planned'
                          ? indigo
                          : st === 'ready'
                            ? isDark
                              ? 'rgba(192,132,252,0.35)'
                              : 'rgba(126,34,206,0.28)'
                            : cardStroke;

                  const badgeColor =
                    st === 'created'
                      ? emerald
                      : st === 'creating'
                        ? purple
                        : st === 'planned'
                          ? indigo
                          : muted;

                  return (
                    <motion.g
                      key={node.id}
                      filter="url(#wfLabShadow)"
                      initial={false}
                      animate={{ y: st === 'creating' ? -3 : 0 }}
                      transition={{ duration: 0.25, ease: 'easeOut' }}
                    >
                      <rect
                        x={x}
                        y={y}
                        width={cardW}
                        height={cardH}
                        rx="18"
                        fill={fill}
                        stroke={stroke}
                        strokeWidth={st === 'creating' || st === 'created' ? 2 : 1.4}
                      />

                      {/* Resource Title */}
                      <text
                        x={node.cx}
                        y={y + 31}
                        textAnchor="middle"
                        fontSize="16.5"
                        fontFamily="Inter, -apple-system, sans-serif"
                        fontWeight="700"
                        fill={ink}
                      >
                        {node.title}
                      </text>

                      {/* HCL Address */}
                      <text
                        x={node.cx}
                        y={y + 50}
                        textAnchor="middle"
                        fontSize="11"
                        fontFamily="JetBrains Mono, monospace"
                        fill={muted}
                      >
                        {node.address}
                      </text>

                      {/* Clean Status Label */}
                      <text
                        x={node.cx}
                        y={y + 70}
                        textAnchor="middle"
                        fontSize="11.5"
                        fontFamily="JetBrains Mono, monospace"
                        fontWeight="600"
                        fill={badgeColor}
                      >
                        {statusLabel(st)}
                      </text>
                    </motion.g>
                  );
                })}
              </svg>
            </div>
          </div>
        </div>

        {/* Single Crisp Plain-English Takeaway Line */}
        <div className="flex items-center gap-3 rounded-2xl border border-zinc-900/8 dark:border-white/10 bg-white dark:bg-[#151821] px-6 py-4 shadow-[0_6px_22px_-16px_rgba(15,23,42,0.14)]">
          <span
            className="h-2.5 w-2.5 shrink-0 rounded-full"
            style={{
              backgroundColor: applyDone
                ? emerald
                : phase === 'applying'
                  ? purple
                  : phase === 'planned'
                    ? indigo
                    : purple,
            }}
          />
          <p className="text-sm sm:text-[15.5px] leading-relaxed text-zinc-700 dark:text-zinc-300">
            {takeaway}
          </p>
        </div>
      </div>
    </InteractiveLab>
  );
}
