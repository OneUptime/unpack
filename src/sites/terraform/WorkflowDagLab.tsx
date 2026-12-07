import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  CheckCircle2,
  Cloud,
  Cpu,
  Database,
  Download,
  FileSearch,
  Layers,
  Loader2,
  Play,
  Shield,
  Terminal,
  Trash2,
  Zap,
} from 'lucide-react';
import { InteractiveLab } from '../../components/LearningBlocks';

type NodeStatus =
  | 'uninitialized'
  | 'ready'
  | 'planned_create'
  | 'creating'
  | 'created'
  | 'planned_destroy'
  | 'destroying'
  | 'destroyed';

type WorkflowPhase = 'fresh' | 'initialized' | 'planned' | 'applying' | 'applied' | 'destroying';

interface DagResource {
  id: string;
  address: string;
  title: string;
  provider: 'aws' | 'oneuptime';
  wave: number;
  durationSec: number;
  cloudId: string;
  deps: string[];
  hclSnippet: string;
  x: number;
  y: number;
  icon: 'cloud' | 'layers' | 'shield' | 'database' | 'cpu' | 'activity';
}

const DAG_RESOURCES: DagResource[] = [
  {
    id: 'vpc',
    address: 'aws_vpc.main',
    title: 'Virtual Private Cloud',
    provider: 'aws',
    wave: 1,
    durationSec: 1.4,
    cloudId: 'vpc-0a91f3c2d81e',
    deps: [],
    hclSnippet: `resource "aws_vpc" "main" {\n  cidr_block = "10.0.0.0/16"\n  enable_dns_hostnames = true\n}`,
    x: 90,
    y: 120,
    icon: 'cloud',
  },
  {
    id: 'subnet',
    address: 'aws_subnet.private',
    title: 'Private Subnet',
    provider: 'aws',
    wave: 2,
    durationSec: 1.8,
    cloudId: 'subnet-04bc88e1f0',
    deps: ['vpc'],
    hclSnippet: `resource "aws_subnet" "private" {\n  vpc_id     = aws_vpc.main.id  # implicit edge!\n  cidr_block = "10.0.1.0/24"\n}`,
    x: 278,
    y: 62,
    icon: 'layers',
  },
  {
    id: 'sg',
    address: 'aws_security_group.app',
    title: 'App Security Group',
    provider: 'aws',
    wave: 2,
    durationSec: 1.5,
    cloudId: 'sg-09f31d7a22',
    deps: ['vpc'],
    hclSnippet: `resource "aws_security_group" "app" {\n  vpc_id = aws_vpc.main.id      # implicit edge!\n  name   = "prod-app-sg"\n}`,
    x: 278,
    y: 178,
    icon: 'shield',
  },
  {
    id: 'db',
    address: 'aws_db_instance.postgres',
    title: 'PostgreSQL RDS',
    provider: 'aws',
    wave: 3,
    durationSec: 2.8,
    cloudId: 'db-prod-pg-77a1',
    deps: ['subnet', 'sg'],
    hclSnippet: `resource "aws_db_instance" "postgres" {\n  engine                 = "postgres"\n  db_subnet_group_name   = aws_subnet.private.id\n  vpc_security_group_ids = [aws_security_group.app.id]\n}`,
    x: 472,
    y: 62,
    icon: 'database',
  },
  {
    id: 'eks',
    address: 'aws_eks_cluster.prod',
    title: 'EKS Cluster',
    provider: 'aws',
    wave: 3,
    durationSec: 3.1,
    cloudId: 'eks-prod-us-east-1',
    deps: ['subnet', 'sg'],
    hclSnippet: `resource "aws_eks_cluster" "prod" {\n  name = "prod-cluster"\n  vpc_config {\n    subnet_ids         = [aws_subnet.private.id]\n    security_group_ids = [aws_security_group.app.id]\n  }\n}`,
    x: 472,
    y: 178,
    icon: 'cpu',
  },
  {
    id: 'monitor',
    address: 'oneuptime_monitor.health',
    title: 'OneUptime Monitor',
    provider: 'oneuptime',
    wave: 4,
    durationSec: 1.3,
    cloudId: 'mon_01J9K7P4Z8',
    deps: ['eks'],
    hclSnippet: `resource "oneuptime_monitor" "health" {\n  name = "Prod EKS Health"\n  url  = "https://\${aws_eks_cluster.prod.endpoint}/healthz"\n}`,
    x: 662,
    y: 120,
    icon: 'activity',
  },
];

const DAG_EDGES: { from: string; to: string }[] = [
  { from: 'vpc', to: 'subnet' },
  { from: 'vpc', to: 'sg' },
  { from: 'subnet', to: 'db' },
  { from: 'sg', to: 'db' },
  { from: 'subnet', to: 'eks' },
  { from: 'sg', to: 'eks' },
  { from: 'eks', to: 'monitor' },
];

interface CliLog {
  id: number;
  text: string;
  tone: 'cmd' | 'info' | 'add' | 'destroy' | 'success' | 'wave';
}

function ResourceIcon({ icon, className }: { icon: DagResource['icon']; className?: string }) {
  switch (icon) {
    case 'cloud':
      return <Cloud className={className} />;
    case 'layers':
      return <Layers className={className} />;
    case 'shield':
      return <Shield className={className} />;
    case 'database':
      return <Database className={className} />;
    case 'cpu':
      return <Cpu className={className} />;
    case 'activity':
      return <Activity className={className} />;
  }
}

function makeInitialStatuses(status: NodeStatus): Record<string, NodeStatus> {
  return DAG_RESOURCES.reduce(
    (acc, r) => {
      acc[r.id] = status;
      return acc;
    },
    {} as Record<string, NodeStatus>,
  );
}

export default function WorkflowDagLab() {
  const [phase, setPhase] = useState<WorkflowPhase>('fresh');
  const [statuses, setStatuses] = useState<Record<string, NodeStatus>>(() =>
    makeInitialStatuses('uninitialized'),
  );
  const [activeWave, setActiveWave] = useState<number | null>(null);
  const [speed, setSpeed] = useState<1 | 2>(1);
  const [selectedId, setSelectedId] = useState<string>('eks');
  const [logs, setLogs] = useState<CliLog[]>([
    {
      id: 1,
      text: 'Ready. Step 1: Click "terraform init" to download AWS & OneUptime provider plugins.',
      tone: 'info',
    },
  ]);

  const timersRef = useRef<number[]>([]);
  const logCounterRef = useRef(2);
  const terminalRef = useRef<HTMLDivElement | null>(null);

  const clearTimers = () => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  };

  useEffect(() => {
    return () => clearTimers();
  }, []);

  useEffect(() => {
    if (terminalRef.current) {
      terminalRef.current.scrollTop = terminalRef.current.scrollHeight;
    }
  }, [logs]);

  const appendLog = (text: string, tone: CliLog['tone'] = 'info') => {
    const id = logCounterRef.current++;
    setLogs((prev) => [...prev.slice(-40), { id, text, tone }]);
  };

  const handleReset = () => {
    clearTimers();
    setPhase('fresh');
    setActiveWave(null);
    setStatuses(makeInitialStatuses('uninitialized'));
    setLogs([
      {
        id: logCounterRef.current++,
        text: 'Workspace reset. Run "terraform init" to begin the workflow.',
        tone: 'info',
      },
    ]);
  };

  const isBusy = phase === 'applying' || phase === 'destroying';

  const handleInit = () => {
    if (isBusy) return;
    clearTimers();
    appendLog('$ terraform init', 'cmd');
    appendLog('Initializing provider plugins...', 'info');
    appendLog('- Installed hashicorp/aws v5.68.0 (signed by HashiCorp)', 'add');
    appendLog('- Installed oneuptime/oneuptime v1.4.2 (verified)', 'add');
    appendLog('Terraform has been successfully initialized! Lockfile .terraform.lock.hcl created.', 'success');
    setStatuses(makeInitialStatuses('ready'));
    setPhase('initialized');
    setActiveWave(null);
  };

  const handlePlan = () => {
    if (isBusy || phase === 'fresh') return;
    clearTimers();
    appendLog('$ terraform plan', 'cmd');
    appendLog('Building dependency DAG from HCL references (6 nodes, 7 edges, 4 waves)...', 'wave');
    for (const res of DAG_RESOURCES) {
      appendLog(`  + ${res.address} (will be created in Wave ${res.wave})`, 'add');
    }
    appendLog('Plan: 6 to add, 0 to change, 0 to destroy.', 'success');
    setStatuses(makeInitialStatuses('planned_create'));
    setPhase('planned');
    setActiveWave(null);
  };

  const handleApply = () => {
    if (isBusy || (phase !== 'planned' && phase !== 'initialized')) return;
    clearTimers();
    setPhase('applying');
    appendLog('$ terraform apply -auto-approve', 'cmd');

    const stepMs = speed === 2 ? 650 : 1200;

    // Ensure all start as planned_create
    setStatuses(makeInitialStatuses('planned_create'));

    const waves = [1, 2, 3, 4];
    waves.forEach((waveNum, idx) => {
      const startDelay = idx * stepMs;
      const waveNodes = DAG_RESOURCES.filter((r) => r.wave === waveNum);

      const tStart = window.setTimeout(() => {
        setActiveWave(waveNum);
        appendLog(
          `[Wave ${waveNum}/4${waveNodes.length > 1 ? ' · PARALLEL' : ''}] Creating ${waveNodes
            .map((n) => n.address)
            .join(' + ')}...`,
          'wave',
        );
        setStatuses((prev) => {
          const next = { ...prev };
          for (const n of waveNodes) next[n.id] = 'creating';
          return next;
        });
      }, startDelay);

      const tDone = window.setTimeout(() => {
        setStatuses((prev) => {
          const next = { ...prev };
          for (const n of waveNodes) next[n.id] = 'created';
          return next;
        });
        for (const n of waveNodes) {
          appendLog(
            `  ✓ ${n.address}: Creation complete after ${n.durationSec}s [id=${n.cloudId}]`,
            'add',
          );
        }
        if (idx === waves.length - 1) {
          setActiveWave(null);
          setPhase('applied');
          appendLog(
            'Apply complete! Resources: 6 added, 0 changed, 0 destroyed. (Parallel DAG: 7.6s vs 11.9s sequential)',
            'success',
          );
        }
      }, startDelay + stepMs - 140);

      timersRef.current.push(tStart, tDone);
    });
  };

  const handleDestroy = () => {
    if (isBusy || phase !== 'applied') return;
    clearTimers();
    setPhase('destroying');
    appendLog('$ terraform destroy -auto-approve', 'cmd');
    appendLog('Reversing DAG topological order (Wave 4 → 3 → 2 → 1) so dependents vanish first!', 'wave');

    const stepMs = speed === 2 ? 620 : 1150;
    const reverseWaves = [4, 3, 2, 1];

    setStatuses(makeInitialStatuses('planned_destroy'));

    reverseWaves.forEach((waveNum, idx) => {
      const startDelay = idx * stepMs;
      const waveNodes = DAG_RESOURCES.filter((r) => r.wave === waveNum);

      const tStart = window.setTimeout(() => {
        setActiveWave(waveNum);
        appendLog(
          `[Reverse Wave ${waveNum}${waveNodes.length > 1 ? ' · PARALLEL' : ''}] Destroying ${waveNodes
            .map((n) => n.address)
            .join(' + ')}...`,
          'destroy',
        );
        setStatuses((prev) => {
          const next = { ...prev };
          for (const n of waveNodes) next[n.id] = 'destroying';
          return next;
        });
      }, startDelay);

      const tDone = window.setTimeout(() => {
        setStatuses((prev) => {
          const next = { ...prev };
          for (const n of waveNodes) next[n.id] = 'destroyed';
          return next;
        });
        for (const n of waveNodes) {
          appendLog(`  - ${n.address}: Destruction complete [id=${n.cloudId}]`, 'destroy');
        }
        if (idx === reverseWaves.length - 1) {
          setActiveWave(null);
          setPhase('initialized');
          appendLog('Destroy complete! Resources: 6 destroyed. Cloud account is clean.', 'success');
        }
      }, startDelay + stepMs - 140);

      timersRef.current.push(tStart, tDone);
    });
  };

  const selectedNode = DAG_RESOURCES.find((r) => r.id === selectedId) ?? DAG_RESOURCES[0];
  const nodeById = (id: string) => DAG_RESOURCES.find((r) => r.id === id)!;

  const badgeText = (s: NodeStatus): string => {
    switch (s) {
      case 'uninitialized':
        return 'no plugin';
      case 'ready':
        return 'ready';
      case 'planned_create':
        return '+ create';
      case 'creating':
        return 'creating...';
      case 'created':
        return 'created ✓';
      case 'planned_destroy':
        return '- destroy';
      case 'destroying':
        return 'destroying...';
      case 'destroyed':
        return 'destroyed';
    }
  };

  const sequentialTotal = DAG_RESOURCES.reduce((s, r) => s + r.durationSec, 0).toFixed(1);
  const parallelTotal = (1.4 + 1.8 + 3.1 + 1.3).toFixed(1);

  return (
    <InteractiveLab
      title="Terraform Workflow & Parallel DAG Visualizer"
      subtitle="Run init → plan → apply → destroy and watch Terraform parallelize independent waves and tear down in exact reverse order."
      badge="Lab 1 · DAG Engine"
      onReset={handleReset}
      controls={
        <div className="flex items-center gap-1 rounded-lg border border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-0.5 text-[11px] font-mono">
          <button
            type="button"
            onClick={() => setSpeed(1)}
            className={`rounded-md px-2 py-1 transition cursor-pointer ${
              speed === 1
                ? 'bg-purple-600 text-white font-bold'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            1x
          </button>
          <button
            type="button"
            onClick={() => setSpeed(2)}
            className={`rounded-md px-2 py-1 transition cursor-pointer ${
              speed === 2
                ? 'bg-purple-600 text-white font-bold'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            2x
          </button>
        </div>
      }
    >
      {/* Workflow Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={isBusy}
            onClick={handleInit}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 font-mono text-xs font-bold transition cursor-pointer disabled:opacity-45 ${
              phase === 'fresh'
                ? 'bg-purple-600 text-white shadow-md ring-2 ring-purple-500/30 hover:bg-purple-700'
                : 'border border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-zinc-100 dark:hover:bg-slate-700'
            }`}
          >
            <Download className="h-3.5 w-3.5" />
            1. terraform init
          </button>

          <button
            type="button"
            disabled={isBusy || phase === 'fresh'}
            onClick={handlePlan}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 font-mono text-xs font-bold transition cursor-pointer disabled:opacity-40 ${
              phase === 'initialized'
                ? 'bg-indigo-600 text-white shadow-md ring-2 ring-indigo-500/30 hover:bg-indigo-700'
                : 'border border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-zinc-100 dark:hover:bg-slate-700'
            }`}
          >
            <FileSearch className="h-3.5 w-3.5" />
            2. terraform plan
          </button>

          <button
            type="button"
            disabled={isBusy || (phase !== 'planned' && phase !== 'initialized')}
            onClick={handleApply}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 font-mono text-xs font-bold transition cursor-pointer disabled:opacity-40 ${
              phase === 'planned'
                ? 'bg-emerald-600 text-white shadow-md ring-2 ring-emerald-500/30 hover:bg-emerald-700'
                : 'border border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-zinc-100 dark:hover:bg-slate-700'
            }`}
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            3. terraform apply
          </button>

          <button
            type="button"
            disabled={isBusy || phase !== 'applied'}
            onClick={handleDestroy}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 font-mono text-xs font-bold transition cursor-pointer disabled:opacity-40 ${
              phase === 'applied'
                ? 'bg-rose-600 text-white shadow-md ring-2 ring-rose-500/30 hover:bg-rose-700'
                : 'border border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-zinc-100 dark:hover:bg-slate-700'
            }`}
          >
            <Trash2 className="h-3.5 w-3.5" />
            4. terraform destroy
          </button>
        </div>

        {/* Parallelism metric badge */}
        <div className="inline-flex items-center gap-1.5 rounded-xl border border-purple-200 dark:border-purple-800/60 bg-purple-50/80 dark:bg-purple-950/40 px-3 py-1.5 text-[11px] font-medium text-purple-800 dark:text-purple-200">
          <Zap className="h-3.5 w-3.5 text-purple-600 dark:text-purple-400" />
          <span>
            Parallel DAG: <strong>{parallelTotal}s</strong> vs Sequential{' '}
            <span className="line-through opacity-70">{sequentialTotal}s</span>
          </span>
        </div>
      </div>

      {/* Interactive DAG SVG Stage */}
      <div className="overflow-x-auto rounded-2xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-[#0b1120] p-3 sm:p-4">
        <div className="min-w-[680px]">
          <svg
            viewBox="0 0 755 245"
            className="w-full h-auto select-none"
            role="img"
            aria-label="Six-node Terraform resource DAG spanning four parallel waves"
          >
            {/* Wave column columns */}
            {[
              { wave: 1, x: 14, w: 152, label: 'WAVE 1 · Foundation' },
              { wave: 2, x: 194, w: 168, label: 'WAVE 2 · Parallel (×2)' },
              { wave: 3, x: 388, w: 168, label: 'WAVE 3 · Parallel (×2)' },
              { wave: 4, x: 584, w: 156, label: 'WAVE 4 · Observability' },
            ].map((col) => {
              const isActive = activeWave === col.wave;
              const isDestroyWave = isActive && phase === 'destroying';
              return (
                <g key={col.wave}>
                  <rect
                    x={col.x}
                    y={6}
                    width={col.w}
                    height={232}
                    rx={12}
                    className={
                      isDestroyWave
                        ? 'fill-rose-500/8 stroke-rose-500/40'
                        : isActive
                          ? 'fill-purple-500/8 stroke-purple-500/45'
                          : 'fill-zinc-50/70 dark:fill-slate-900/50 stroke-zinc-200/80 dark:stroke-slate-800'
                    }
                    strokeWidth={isActive ? 1.5 : 1}
                    strokeDasharray={isActive ? '5 3' : undefined}
                  />
                  <text
                    x={col.x + col.w / 2}
                    y={23}
                    textAnchor="middle"
                    className={`font-mono text-[9.5px] font-bold uppercase ${
                      isDestroyWave
                        ? 'fill-rose-600 dark:fill-rose-400'
                        : isActive
                          ? 'fill-purple-700 dark:fill-purple-300'
                          : 'fill-slate-400 dark:fill-slate-500'
                    }`}
                  >
                    {col.label}
                  </text>
                </g>
              );
            })}

            {/* Dependency Edges */}
            {DAG_EDGES.map((edge) => {
              const from = nodeById(edge.from);
              const to = nodeById(edge.to);
              const fromStatus = statuses[edge.from];
              const toStatus = statuses[edge.to];

              const startX = from.x + 71;
              const startY = from.y;
              const endX = to.x - 71;
              const endY = to.y;
              const midX = (startX + endX) / 2;

              const forwardPath = `M ${startX} ${startY} C ${midX} ${startY}, ${midX} ${endY}, ${endX} ${endY}`;
              const reversePath = `M ${endX} ${endY} C ${midX} ${endY}, ${midX} ${startY}, ${startX} ${startY}`;

              const isApplyFlow = fromStatus === 'created' && toStatus === 'creating';
              const isDestroyFlow = toStatus === 'destroyed' && fromStatus === 'destroying';
              const isCreatedEdge = fromStatus === 'created' && toStatus === 'created';
              const isSelectedEdge = edge.from === selectedId || edge.to === selectedId;

              return (
                <g key={`${edge.from}-${edge.to}`}>
                  <path
                    d={forwardPath}
                    fill="none"
                    strokeWidth={isSelectedEdge || isApplyFlow || isDestroyFlow ? 2.4 : 1.5}
                    className={
                      isDestroyFlow
                        ? 'stroke-rose-500 dark:stroke-rose-400'
                        : isCreatedEdge
                          ? 'stroke-emerald-500/75 dark:stroke-emerald-400/70'
                          : isApplyFlow
                            ? 'stroke-purple-500 dark:stroke-purple-400'
                            : isSelectedEdge
                              ? 'stroke-indigo-500 dark:stroke-indigo-400'
                              : phase === 'planned'
                                ? 'stroke-purple-400/50 dark:stroke-purple-500/45'
                                : 'stroke-slate-300 dark:stroke-slate-700'
                    }
                  />
                  {isApplyFlow && (
                    <path
                      d={forwardPath}
                      fill="none"
                      strokeWidth={2.6}
                      strokeDasharray="6 6"
                      className="stroke-purple-400 animate-dash-flow"
                    />
                  )}
                  {isDestroyFlow && (
                    <path
                      d={reversePath}
                      fill="none"
                      strokeWidth={2.6}
                      strokeDasharray="6 6"
                      className="stroke-rose-400 animate-dash-flow"
                    />
                  )}
                </g>
              );
            })}

            {/* Resource Cards */}
            {DAG_RESOURCES.map((node) => {
              const st = statuses[node.id];
              const isSelected = selectedId === node.id;
              const cardW = 142;
              const cardH = 64;

              let rectClass =
                'fill-white dark:fill-slate-900 stroke-zinc-300 dark:stroke-slate-700';
              if (st === 'created') {
                rectClass =
                  'fill-emerald-50/90 dark:fill-emerald-950/60 stroke-emerald-500 dark:stroke-emerald-400';
              } else if (st === 'creating') {
                rectClass =
                  'fill-purple-50 dark:fill-purple-950/70 stroke-purple-500 dark:stroke-purple-400';
              } else if (st === 'planned_create') {
                rectClass =
                  'fill-indigo-50/70 dark:fill-indigo-950/45 stroke-indigo-400 dark:stroke-indigo-500';
              } else if (st === 'destroying' || st === 'planned_destroy') {
                rectClass =
                  'fill-rose-50 dark:fill-rose-950/60 stroke-rose-500 dark:stroke-rose-400';
              } else if (st === 'destroyed') {
                rectClass =
                  'fill-zinc-100/80 dark:fill-slate-900/60 stroke-zinc-300 dark:stroke-slate-700 opacity-65';
              }

              return (
                <g
                  key={node.id}
                  transform={`translate(${node.x - cardW / 2}, ${node.y - cardH / 2})`}
                  onClick={() => setSelectedId(node.id)}
                  className="cursor-pointer"
                >
                  <motion.rect
                    x={0}
                    y={0}
                    width={cardW}
                    height={cardH}
                    rx={12}
                    animate={{
                      scale: st === 'creating' || st === 'destroying' ? 1.03 : 1,
                    }}
                    transition={{ duration: 0.2 }}
                    className={rectClass}
                    strokeWidth={isSelected || st === 'creating' || st === 'destroying' ? 2.2 : 1.3}
                  />

                  <foreignObject x={0} y={0} width={cardW} height={cardH}>
                    <div className="flex h-full w-full flex-col justify-between p-2.5">
                      <div className="flex items-center justify-between gap-1.5">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <div
                            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md ${
                              st === 'created'
                                ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                                : st === 'creating'
                                  ? 'bg-purple-500/20 text-purple-600 dark:text-purple-300'
                                  : st === 'destroying'
                                    ? 'bg-rose-500/20 text-rose-600 dark:text-rose-300'
                                    : 'bg-zinc-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                            }`}
                          >
                            {st === 'creating' || st === 'destroying' ? (
                              <Loader2 className="h-3 w-3 animate-spin" />
                            ) : st === 'created' ? (
                              <CheckCircle2 className="h-3 w-3" />
                            ) : (
                              <ResourceIcon icon={node.icon} className="h-3 w-3" />
                            )}
                          </div>
                          <span className="truncate text-[10.5px] font-bold text-slate-900 dark:text-white">
                            {node.title}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-1">
                        <span className="truncate font-mono text-[8.5px] text-slate-500 dark:text-slate-400">
                          {node.address}
                        </span>
                        <span
                          className={`shrink-0 rounded px-1.5 py-0.5 font-mono text-[8px] font-bold ${
                            st === 'created'
                              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                              : st === 'creating'
                                ? 'bg-purple-500/20 text-purple-700 dark:text-purple-300'
                                : st === 'planned_create'
                                  ? 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300'
                                  : st === 'destroying' || st === 'planned_destroy'
                                    ? 'bg-rose-500/20 text-rose-700 dark:text-rose-300'
                                    : 'bg-zinc-200/80 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                          }`}
                        >
                          {badgeText(st)}
                        </span>
                      </div>
                    </div>
                  </foreignObject>
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      {/* Bottom Split: Selected Resource Inspector + Live CLI Output */}
      <div className="mt-4 grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Inspector */}
        <div className="lg:col-span-5 rounded-xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <span className="font-mono text-[11px] font-bold text-purple-700 dark:text-purple-300">
              {selectedNode.address}
            </span>
            <span className="rounded-full bg-zinc-100 dark:bg-slate-800 px-2 py-0.5 font-mono text-[10px] text-slate-600 dark:text-slate-300">
              Wave {selectedNode.wave} · {selectedNode.durationSec}s
            </span>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={selectedNode.id}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
            >
              <pre className="overflow-x-auto rounded-lg bg-[#0d1117] p-3 font-mono text-[11.5px] leading-5 text-slate-200 mb-3">
                <code>{selectedNode.hclSnippet}</code>
              </pre>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-400">
                <div>
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    Depends on:{' '}
                  </span>
                  {selectedNode.deps.length === 0 ? (
                    <span className="font-mono text-[11px] text-emerald-600 dark:text-emerald-400">
                      none (root node)
                    </span>
                  ) : (
                    <span className="font-mono text-[11px]">
                      {selectedNode.deps.map((d) => nodeById(d).address).join(', ')}
                    </span>
                  )}
                </div>
                {statuses[selectedNode.id] === 'created' && (
                  <span className="font-mono text-[10.5px] text-emerald-600 dark:text-emerald-400">
                    id={selectedNode.cloudId}
                  </span>
                )}
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Live CLI Terminal */}
        <div className="lg:col-span-7 overflow-hidden rounded-xl border border-slate-800 bg-[#0b101d] flex flex-col">
          <div className="flex items-center justify-between border-b border-slate-800 bg-slate-900/90 px-3.5 py-2">
            <div className="flex items-center gap-2 text-xs font-mono text-slate-300">
              <Terminal className="h-3.5 w-3.5 text-purple-400" />
              <span>terraform cli output</span>
            </div>
            <span className="font-mono text-[10px] text-slate-500">
              phase: {phase}
            </span>
          </div>
          <div
            ref={terminalRef}
            className="h-44 overflow-y-auto p-3.5 font-mono text-[11.5px] leading-5 space-y-1"
          >
            {logs.map((entry) => (
              <div
                key={entry.id}
                className={
                  entry.tone === 'cmd'
                    ? 'text-white font-bold pt-1'
                    : entry.tone === 'add'
                      ? 'text-emerald-400'
                      : entry.tone === 'destroy'
                        ? 'text-rose-400'
                        : entry.tone === 'wave'
                          ? 'text-purple-300 font-semibold'
                          : entry.tone === 'success'
                            ? 'text-sky-300 font-semibold'
                            : 'text-slate-400'
                }
              >
                {entry.text}
              </div>
            ))}
          </div>
        </div>
      </div>
    </InteractiveLab>
  );
}
