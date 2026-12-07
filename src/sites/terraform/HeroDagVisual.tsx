import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Activity,
  CheckCircle2,
  Cloud,
  Cpu,
  Layers,
  Loader2,
  Play,
  RotateCcw,
  Shield,
} from 'lucide-react';

type MiniNodeStatus = 'idle' | 'planned' | 'creating' | 'created';

interface MiniNode {
  id: string;
  label: string;
  tfType: string;
  wave: number;
  x: number;
  y: number;
  deps: string[];
  icon: 'cloud' | 'layers' | 'shield' | 'cpu' | 'activity';
}

const MINI_NODES: MiniNode[] = [
  {
    id: 'vpc',
    label: 'VPC',
    tfType: 'aws_vpc.main',
    wave: 1,
    x: 190,
    y: 38,
    deps: [],
    icon: 'cloud',
  },
  {
    id: 'subnet',
    label: 'Subnet',
    tfType: 'aws_subnet.app',
    wave: 2,
    x: 92,
    y: 126,
    deps: ['vpc'],
    icon: 'layers',
  },
  {
    id: 'sg',
    label: 'Security Group',
    tfType: 'aws_security_group.web',
    wave: 2,
    x: 288,
    y: 126,
    deps: ['vpc'],
    icon: 'shield',
  },
  {
    id: 'cluster',
    label: 'Cluster',
    tfType: 'aws_eks_cluster.prod',
    wave: 3,
    x: 92,
    y: 218,
    deps: ['subnet', 'sg'],
    icon: 'cpu',
  },
  {
    id: 'monitor',
    label: 'Monitor',
    tfType: 'oneuptime_monitor.api',
    wave: 3,
    x: 288,
    y: 218,
    deps: ['sg', 'subnet'],
    icon: 'activity',
  },
];

const MINI_EDGES: { from: string; to: string }[] = [
  { from: 'vpc', to: 'subnet' },
  { from: 'vpc', to: 'sg' },
  { from: 'subnet', to: 'cluster' },
  { from: 'sg', to: 'cluster' },
  { from: 'sg', to: 'monitor' },
  { from: 'subnet', to: 'monitor' },
];

function NodeGlyph({ icon, className }: { icon: MiniNode['icon']; className?: string }) {
  switch (icon) {
    case 'cloud':
      return <Cloud className={className} />;
    case 'layers':
      return <Layers className={className} />;
    case 'shield':
      return <Shield className={className} />;
    case 'cpu':
      return <Cpu className={className} />;
    case 'activity':
      return <Activity className={className} />;
  }
}

export default function HeroDagVisual() {
  const [statuses, setStatuses] = useState<Record<string, MiniNodeStatus>>({
    vpc: 'planned',
    subnet: 'planned',
    sg: 'planned',
    cluster: 'planned',
    monitor: 'planned',
  });
  const [running, setRunning] = useState(false);
  const [activeWave, setActiveWave] = useState<number>(0);
  const [logLine, setLogLine] = useState('Plan: 5 to add, 0 to change, 0 to destroy.');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const timersRef = useRef<number[]>([]);

  const clearTimers = () => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  };

  useEffect(() => {
    return () => clearTimers();
  }, []);

  const allCreated = MINI_NODES.every((n) => statuses[n.id] === 'created');

  const resetDag = () => {
    clearTimers();
    setRunning(false);
    setActiveWave(0);
    setStatuses({
      vpc: 'planned',
      subnet: 'planned',
      sg: 'planned',
      cluster: 'planned',
      monitor: 'planned',
    });
    setLogLine('Plan: 5 to add, 0 to change, 0 to destroy.');
  };

  const runApply = () => {
    clearTimers();
    setRunning(true);
    setActiveWave(1);
    setStatuses({
      vpc: 'creating',
      subnet: 'planned',
      sg: 'planned',
      cluster: 'planned',
      monitor: 'planned',
    });
    setLogLine('Wave 1/3: aws_vpc.main: Creating...');

    const t1 = window.setTimeout(() => {
      setActiveWave(2);
      setStatuses({
        vpc: 'created',
        subnet: 'creating',
        sg: 'creating',
        cluster: 'planned',
        monitor: 'planned',
      });
      setLogLine('Wave 2/3 (parallel): subnet & security_group: Creating...');
    }, 950);

    const t2 = window.setTimeout(() => {
      setActiveWave(3);
      setStatuses({
        vpc: 'created',
        subnet: 'created',
        sg: 'created',
        cluster: 'creating',
        monitor: 'creating',
      });
      setLogLine('Wave 3/3 (parallel): cluster & monitor: Creating...');
    }, 2050);

    const t3 = window.setTimeout(() => {
      setActiveWave(0);
      setRunning(false);
      setStatuses({
        vpc: 'created',
        subnet: 'created',
        sg: 'created',
        cluster: 'created',
        monitor: 'created',
      });
      setLogLine('Apply complete! Resources: 5 added, 0 changed, 0 destroyed.');
    }, 3150);

    timersRef.current = [t1, t2, t3];
  };

  const getNodeById = (id: string) => MINI_NODES.find((n) => n.id === id)!;

  return (
    <div className="relative overflow-hidden rounded-2xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-[#0d1424] shadow-[0_18px_50px_rgba(126,34,206,0.12)] dark:shadow-[0_18px_50px_rgba(0,0,0,0.45)]">
      {/* Top chrome bar */}
      <div className="flex items-center justify-between gap-2 border-b border-zinc-200/80 dark:border-slate-800 bg-zinc-50/90 dark:bg-slate-900/90 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-purple-500 animate-pulse" />
          <span className="font-mono text-[11px] font-bold text-slate-700 dark:text-slate-200">
            Live Terraform DAG
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          {activeWave > 0 && (
            <span className="rounded-full bg-purple-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-purple-700 dark:text-purple-300">
              Wave {activeWave}/3
            </span>
          )}
          {allCreated && (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
              <CheckCircle2 className="h-3 w-3" />
              5/5 Applied
            </span>
          )}
        </div>
      </div>

      {/* Interactive SVG DAG Canvas */}
      <div className="relative bg-dot-grid px-3 pt-4 pb-3">
        <svg
          viewBox="0 0 380 264"
          className="w-full h-auto overflow-visible select-none"
          role="img"
          aria-label="Terraform dependency DAG from VPC to Subnet, Security Group, Cluster, and Monitor"
        >
          {/* Wave guide labels */}
          <text
            x="10"
            y="42"
            className="fill-slate-400 dark:fill-slate-500 font-mono text-[9px] font-semibold"
          >
            W1
          </text>
          <text
            x="10"
            y="130"
            className="fill-slate-400 dark:fill-slate-500 font-mono text-[9px] font-semibold"
          >
            W2
          </text>
          <text
            x="10"
            y="222"
            className="fill-slate-400 dark:fill-slate-500 font-mono text-[9px] font-semibold"
          >
            W3
          </text>

          {/* Connecting Edges */}
          {MINI_EDGES.map((edge) => {
            const from = getNodeById(edge.from);
            const to = getNodeById(edge.to);
            const fromStatus = statuses[edge.from];
            const toStatus = statuses[edge.to];
            const isFlowing = fromStatus === 'created' && toStatus === 'creating';
            const isComplete = fromStatus === 'created' && toStatus === 'created';
            const isHighlighted =
              selectedId !== null && (edge.from === selectedId || edge.to === selectedId);

            const midY = (from.y + to.y) / 2;
            const pathD = `M ${from.x} ${from.y + 22} C ${from.x} ${midY}, ${to.x} ${midY}, ${to.x} ${to.y - 24}`;

            return (
              <g key={`${edge.from}-${edge.to}`}>
                <path
                  d={pathD}
                  fill="none"
                  strokeWidth={isHighlighted || isFlowing ? 2.4 : 1.6}
                  className={
                    isComplete
                      ? 'stroke-emerald-500/70 dark:stroke-emerald-400/65 transition-colors duration-300'
                      : isFlowing
                        ? 'stroke-purple-500 dark:stroke-purple-400'
                        : isHighlighted
                          ? 'stroke-indigo-500 dark:stroke-indigo-400'
                          : 'stroke-slate-300 dark:stroke-slate-700'
                  }
                  strokeDasharray={isFlowing ? '6 4' : undefined}
                />
                {isFlowing && (
                  <path
                    d={pathD}
                    fill="none"
                    strokeWidth={2.5}
                    className="stroke-purple-400 animate-dash-flow"
                    strokeDasharray="6 6"
                  />
                )}
              </g>
            );
          })}

          {/* DAG Nodes */}
          {MINI_NODES.map((node) => {
            const status = statuses[node.id];
            const isSelected = selectedId === node.id;
            const width = 148;
            const height = 46;

            return (
              <g
                key={node.id}
                transform={`translate(${node.x - width / 2}, ${node.y - height / 2})`}
                onClick={() => setSelectedId((prev) => (prev === node.id ? null : node.id))}
                className="cursor-pointer"
              >
                <motion.rect
                  x={0}
                  y={0}
                  width={width}
                  height={height}
                  rx={11}
                  animate={{
                    scale: status === 'creating' ? 1.03 : 1,
                  }}
                  transition={{ duration: 0.25 }}
                  className={
                    status === 'created'
                      ? 'fill-emerald-50 dark:fill-emerald-950/60 stroke-emerald-500 dark:stroke-emerald-400'
                      : status === 'creating'
                        ? 'fill-purple-50 dark:fill-purple-950/70 stroke-purple-500 dark:stroke-purple-400'
                        : isSelected
                          ? 'fill-indigo-50 dark:fill-indigo-950/60 stroke-indigo-500 dark:stroke-indigo-400'
                          : 'fill-white dark:fill-slate-900 stroke-zinc-300 dark:stroke-slate-700'
                  }
                  strokeWidth={status === 'creating' || isSelected ? 2 : 1.4}
                />

                <foreignObject x={0} y={0} width={width} height={height}>
                  <div className="flex h-full w-full items-center justify-between gap-1.5 px-2.5">
                    <div className="flex items-center gap-2 min-w-0">
                      <div
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md ${
                          status === 'created'
                            ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                            : status === 'creating'
                              ? 'bg-purple-500/20 text-purple-600 dark:text-purple-300'
                              : 'bg-zinc-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {status === 'creating' ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : status === 'created' ? (
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        ) : (
                          <NodeGlyph icon={node.icon} className="h-3.5 w-3.5" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="truncate text-[11px] font-bold text-slate-900 dark:text-white leading-tight">
                          {node.label}
                        </div>
                        <div className="truncate font-mono text-[8.5px] text-slate-500 dark:text-slate-400 leading-tight">
                          {node.tfType}
                        </div>
                      </div>
                    </div>
                    <span
                      className={`shrink-0 rounded px-1.5 py-0.5 font-mono text-[8.5px] font-bold ${
                        status === 'created'
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          : status === 'creating'
                            ? 'bg-purple-500/20 text-purple-700 dark:text-purple-300'
                            : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                      }`}
                    >
                      {status === 'created'
                        ? 'created'
                        : status === 'creating'
                          ? 'applying'
                          : '+ create'}
                    </span>
                  </div>
                </foreignObject>
              </g>
            );
          })}
        </svg>

        {/* Controls & Live CLI strip */}
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 px-1">
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={running}
              onClick={runApply}
              className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 font-mono text-xs font-bold text-white shadow-sm transition hover:opacity-95 disabled:opacity-60 cursor-pointer"
              style={{ background: 'linear-gradient(135deg, #7e22ce, #6366f1)' }}
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              {allCreated ? 'Re-run terraform apply' : 'Run terraform apply'}
            </button>
            {allCreated && (
              <button
                type="button"
                onClick={resetDag}
                className="inline-flex items-center gap-1 rounded-xl border border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-zinc-100 dark:hover:bg-slate-700 transition cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </button>
            )}
          </div>
          <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
            Click any node to inspect edges
          </span>
        </div>
      </div>

      {/* Mini terminal output */}
      <div className="border-t border-slate-800 bg-[#0b101d] px-3.5 py-2.5 font-mono text-[11px] text-slate-300 flex items-center gap-2">
        <span className="text-purple-400 font-bold shrink-0">$</span>
        <span
          className={`truncate ${
            allCreated
              ? 'text-emerald-400 font-semibold'
              : running
                ? 'text-purple-300'
                : 'text-slate-300'
          }`}
        >
          {logLine}
        </span>
      </div>
    </div>
  );
}
