import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Play, RotateCcw } from 'lucide-react';
import { useTheme } from '../../utils/theme';

interface DagNode {
  id: string;
  label: string;
  wave: number;
  x: number;
  y: number;
}

const NODES: DagNode[] = [
  { id: 'vpc', label: 'VPC Network', wave: 1, x: 130, y: 120 },
  { id: 'subnet', label: 'Subnet', wave: 2, x: 375, y: 60 },
  { id: 'sg', label: 'Firewall Rules', wave: 2, x: 375, y: 180 },
  { id: 'db', label: 'Postgres DB', wave: 3, x: 635, y: 60 },
  { id: 'app', label: 'App Server', wave: 3, x: 635, y: 180 },
  { id: 'lb', label: 'Load Balancer', wave: 4, x: 870, y: 120 },
];

const EDGES: [string, string][] = [
  ['vpc', 'subnet'],
  ['vpc', 'sg'],
  ['subnet', 'db'],
  ['subnet', 'app'],
  ['sg', 'app'],
  ['db', 'lb'],
  ['app', 'lb'],
];

const WAVE_TEXT = [
  'Ready to run. Terraform calculates dependencies automatically so independent resources build in parallel.',
  'Wave 1: Creating VPC Network first because everything else lives inside it.',
  'Wave 2: Subnet and Firewall Rules run at the exact same time in parallel.',
  'Wave 3: Postgres DB and App Server provision in parallel once networking is ready.',
  'Wave 4: Load Balancer attaches last — all 6 cloud resources are live and recorded in state!',
];

export default function HeroDagVisual() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const [wave, setWave] = useState(4);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) return;
    if (wave >= 4) {
      setRunning(false);
      return;
    }
    const id = window.setTimeout(() => setWave((w) => w + 1), 950);
    return () => window.clearTimeout(id);
  }, [running, wave]);

  const runApply = () => {
    setWave(1);
    setRunning(true);
  };

  const reset = () => {
    setRunning(false);
    setWave(0);
  };

  const accent = isDark ? '#c084fc' : '#7e22ce';
  const doneGreen = isDark ? '#34d399' : '#059669';

  const getNode = (id: string) => NODES.find((n) => n.id === id)!;

  return (
    <div className="bg-white dark:bg-[#151821]">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-200/75 dark:border-zinc-800/80 px-6 sm:px-9 py-5">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="h-2 w-2 rounded-full bg-purple-500" />
            <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-zinc-400">
              Parallel Dependency Graph (DAG)
            </span>
          </div>
          <h2 className="font-display text-lg sm:text-xl font-semibold text-zinc-950 dark:text-white">
            Terraform builds cloud infrastructure in parallel waves
          </h2>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={runApply}
            className="inline-flex items-center gap-1.5 rounded-full bg-purple-700 hover:bg-purple-600 px-5 py-2 text-xs font-medium text-white transition cursor-pointer"
          >
            <Play className="h-3.5 w-3.5" />
            Run terraform apply
          </button>
          <button
            type="button"
            onClick={reset}
            aria-label="Reset"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-zinc-200/90 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-500 hover:text-zinc-950 dark:hover:text-white transition cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="bg-dot-grid px-4 py-8 sm:px-10 sm:py-10">
        <div className="w-full overflow-x-auto no-scrollbar">
          <svg viewBox="0 0 1000 240" className="w-full min-w-[660px] h-auto select-none">
            {/* Edges */}
            {EDGES.map(([fromId, toId]) => {
              const a = getNode(fromId);
              const b = getNode(toId);
              const lit = wave >= b.wave;
              return (
                <line
                  key={`${fromId}-${toId}`}
                  x1={a.x + 82}
                  y1={a.y}
                  x2={b.x - 82}
                  y2={b.y}
                  stroke={lit ? accent : isDark ? '#27272a' : '#d4d4d8'}
                  strokeWidth={lit ? 3 : 2}
                />
              );
            })}

            {/* Large Clean Resource Nodes */}
            {NODES.map((node) => {
              const isBuilding = running && wave === node.wave;
              const isDone = wave > node.wave || (!running && wave >= node.wave && wave > 0);
              const stroke = isDone ? doneGreen : isBuilding ? accent : isDark ? '#3f3f46' : '#d4d4d8';

              return (
                <g key={node.id} transform={`translate(${node.x - 82}, ${node.y - 30})`}>
                  <motion.rect
                    width="164"
                    height="60"
                    rx="16"
                    fill={isDark ? '#151821' : '#ffffff'}
                    stroke={stroke}
                    strokeWidth={isBuilding || isDone ? 2.5 : 1.5}
                    animate={{ scale: isBuilding ? 1.04 : 1 }}
                    transition={{ duration: 0.25 }}
                  />
                  <text
                    x="82"
                    y="26"
                    textAnchor="middle"
                    fontSize="14.5"
                    fontFamily="Inter, sans-serif"
                    fontWeight="600"
                    fill={isDark ? '#ffffff' : '#111113'}
                  >
                    {node.label}
                  </text>
                  <text
                    x="82"
                    y="46"
                    textAnchor="middle"
                    fontSize="11.5"
                    fontFamily="JetBrains Mono, monospace"
                    fontWeight="600"
                    fill={isDone ? doneGreen : isBuilding ? accent : '#71717a'}
                  >
                    {isDone ? '✓ Created' : isBuilding ? 'Creating…' : `Wave ${node.wave}`}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        <div className="mt-5 rounded-2xl border border-zinc-200/85 dark:border-zinc-800 bg-white dark:bg-[#151821] px-6 py-4 text-center text-[15px] text-zinc-700 dark:text-zinc-300">
          {WAVE_TEXT[wave]}
        </div>
      </div>
    </div>
  );
}
