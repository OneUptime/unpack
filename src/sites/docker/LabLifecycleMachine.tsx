import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Download,
  Pause,
  Play,
  PlusSquare,
  Skull,
  Square,
  Terminal,
  Trash2,
  Zap,
} from 'lucide-react';
import { InteractiveLab } from '../../components/LearningBlocks';

type LifecycleState =
  | 'not_found'
  | 'created'
  | 'running'
  | 'paused'
  | 'stopped'
  | 'removed';

interface LogEntry {
  id: number;
  cmd: string;
  output: string;
  detail: string;
  tone: 'info' | 'success' | 'warn' | 'danger';
}

interface StateNodeMeta {
  id: LifecycleState;
  label: string;
  sub: string;
  x: number;
  y: number;
  activeColor: string;
  pillText: string;
}

const STATE_NODES: StateNodeMeta[] = [
  {
    id: 'not_found',
    label: 'Not Found',
    sub: 'Registry only',
    x: 82,
    y: 105,
    activeColor: '#64748b',
    pillText: 'No local container',
  },
  {
    id: 'created',
    label: 'Created',
    sub: 'FS allocated',
    x: 245,
    y: 105,
    activeColor: '#0284c7',
    pillText: 'Waiting for start',
  },
  {
    id: 'running',
    label: 'Running',
    sub: 'PID 1 active',
    x: 425,
    y: 105,
    activeColor: '#10b981',
    pillText: 'Serving traffic',
  },
  {
    id: 'paused',
    label: 'Paused',
    sub: 'cgroup frozen',
    x: 425,
    y: 230,
    activeColor: '#f59e0b',
    pillText: 'CPU suspended',
  },
  {
    id: 'stopped',
    label: 'Stopped',
    sub: 'Exited (R/W kept)',
    x: 605,
    y: 105,
    activeColor: '#e11d48',
    pillText: 'Process exited',
  },
  {
    id: 'removed',
    label: 'Removed',
    sub: 'Layer deleted',
    x: 605,
    y: 230,
    activeColor: '#6366f1',
    pillText: 'Purged from host',
  },
];

interface EdgeDef {
  id: string;
  from: LifecycleState;
  to: LifecycleState;
  label: string;
  path: string;
  labelX: number;
  labelY: number;
}

const EDGES: EdgeDef[] = [
  {
    id: 'e-create',
    from: 'not_found',
    to: 'created',
    label: 'create',
    path: 'M 142 105 L 185 105',
    labelX: 163,
    labelY: 94,
  },
  {
    id: 'e-start',
    from: 'created',
    to: 'running',
    label: 'start',
    path: 'M 305 105 L 365 105',
    labelX: 335,
    labelY: 94,
  },
  {
    id: 'e-pause',
    from: 'running',
    to: 'paused',
    label: 'pause',
    path: 'M 405 137 L 405 198',
    labelX: 378,
    labelY: 170,
  },
  {
    id: 'e-unpause',
    from: 'paused',
    to: 'running',
    label: 'unpause',
    path: 'M 445 198 L 445 137',
    labelX: 478,
    labelY: 170,
  },
  {
    id: 'e-stop',
    from: 'running',
    to: 'stopped',
    label: 'stop / kill',
    path: 'M 485 105 L 545 105',
    labelX: 515,
    labelY: 94,
  },
  {
    id: 'e-restart',
    from: 'stopped',
    to: 'running',
    label: 'start',
    path: 'M 580 73 Q 515 26 450 73',
    labelX: 515,
    labelY: 40,
  },
  {
    id: 'e-rm',
    from: 'stopped',
    to: 'removed',
    label: 'rm',
    path: 'M 605 137 L 605 198',
    labelX: 622,
    labelY: 170,
  },
  {
    id: 'e-rm-created',
    from: 'created',
    to: 'removed',
    label: 'rm',
    path: 'M 245 137 Q 250 288 545 245',
    labelX: 315,
    labelY: 274,
  },
];

export function LabLifecycleMachine() {
  const [state, setState] = useState<LifecycleState>('not_found');
  const [imagePulled, setImagePulled] = useState(false);
  const [lastEdge, setLastEdge] = useState<string | null>(null);
  const [exitCode, setExitCode] = useState<number | null>(null);
  const [logs, setLogs] = useState<LogEntry[]>([
    {
      id: 1,
      cmd: '# Host ready — image nginx:alpine not yet pulled',
      output: 'Run `docker pull` first, or jump straight in with `docker create` / `docker run`!',
      detail: 'Images are read-only blueprints stored in registries like Docker Hub.',
      tone: 'info',
    },
  ]);

  const appendLog = (
    cmd: string,
    output: string,
    detail: string,
    tone: LogEntry['tone'],
  ) => {
    setLogs((prev) => [
      { id: Date.now() + Math.random(), cmd, output, detail, tone },
      ...prev.slice(0, 5),
    ]);
  };

  const reset = () => {
    setState('not_found');
    setImagePulled(false);
    setLastEdge(null);
    setExitCode(null);
    setLogs([
      {
        id: Date.now(),
        cmd: '# State machine reset',
        output: 'Local image cache cleared. Start with `docker pull` or `docker run`.',
        detail: 'Follow the highlighted arrows to trace every Docker lifecycle command.',
        tone: 'info',
      },
    ]);
  };

  const actions = [
    {
      id: 'pull',
      label: 'docker pull',
      icon: Download,
      enabled: !imagePulled && (state === 'not_found' || state === 'removed'),
      disabledReason: 'Image nginx:alpine is already cached locally',
      run: () => {
        setImagePulled(true);
        setLastEdge(null);
        appendLog(
          'docker pull nginx:alpine',
          'Digest: sha256:9f5a... · Status: Downloaded newer image for nginx:alpine (41 MB)',
          'Fetched read-only image layers from Docker Hub into local cache. No container exists yet.',
          'info',
        );
      },
    },
    {
      id: 'create',
      label: 'docker create',
      icon: PlusSquare,
      enabled: state === 'not_found' || state === 'removed',
      disabledReason: 'Remove or stop the existing container before creating a new one',
      run: () => {
        setImagePulled(true);
        setState('created');
        setExitCode(null);
        setLastEdge('e-create');
        appendLog(
          'docker create --name web -p 8080:80 nginx:alpine',
          'c8a91f0e3d12b4a79e10f81c2e39a7d5c6f120ab',
          'Allocated a thin writable OverlayFS layer + network config. Process has NOT started yet.',
          'info',
        );
      },
    },
    {
      id: 'run',
      label: 'docker run',
      icon: Zap,
      enabled: state === 'not_found' || state === 'removed',
      disabledReason: 'Container already exists — use docker start/stop/rm',
      run: () => {
        setImagePulled(true);
        setState('running');
        setExitCode(null);
        setLastEdge('e-start');
        appendLog(
          'docker run -d --name web -p 8080:80 nginx:alpine',
          'c8a91f0e3d12 · Status: Up Less than a second (0.0.0.0:8080->80/tcp)',
          'Shortcut! Combined `docker pull` + `docker create` + `docker start` in one command.',
          'success',
        );
      },
    },
    {
      id: 'start',
      label: 'docker start',
      icon: Play,
      enabled: state === 'created' || state === 'stopped',
      disabledReason: 'Only Created or Stopped containers can be started',
      run: () => {
        const edge = state === 'stopped' ? 'e-restart' : 'e-start';
        setState('running');
        setExitCode(null);
        setLastEdge(edge);
        appendLog(
          'docker start web',
          'web · PID 1 (nginx) started inside isolated Linux namespaces',
          'runc spawned the entrypoint process with its own PID, NET, and MNT namespaces.',
          'success',
        );
      },
    },
    {
      id: 'pause',
      label: 'docker pause',
      icon: Pause,
      enabled: state === 'running',
      disabledReason: 'Container must be Running to pause',
      run: () => {
        setState('paused');
        setLastEdge('e-pause');
        appendLog(
          'docker pause web',
          'web · Status: Up 12 seconds (Paused)',
          'Linux cgroups freezer suspended all processes in memory (0% CPU, RAM preserved).',
          'warn',
        );
      },
    },
    {
      id: 'unpause',
      label: 'docker unpause',
      icon: Play,
      enabled: state === 'paused',
      disabledReason: 'Only Paused containers can be unpaused',
      run: () => {
        setState('running');
        setLastEdge('e-unpause');
        appendLog(
          'docker unpause web',
          'web · Status: Up 19 seconds (Running)',
          'Thawed the cgroup freezer — processes resumed from the exact CPU instruction where they froze.',
          'success',
        );
      },
    },
    {
      id: 'stop',
      label: 'docker stop',
      icon: Square,
      enabled: state === 'running',
      disabledReason: 'Container must be Running to stop gracefully',
      run: () => {
        setState('stopped');
        setExitCode(0);
        setLastEdge('e-stop');
        appendLog(
          'docker stop web',
          'web · Exited (0) gracefully after SIGTERM',
          'Sent SIGTERM to PID 1, allowing in-flight HTTP connections to drain cleanly (10s grace period before SIGKILL). Writable layer is still preserved on disk!',
          'warn',
        );
      },
    },
    {
      id: 'kill',
      label: 'docker kill',
      icon: Skull,
      enabled: state === 'running' || state === 'paused',
      disabledReason: 'Only Running or Paused containers can be killed',
      run: () => {
        setState('stopped');
        setExitCode(137);
        setLastEdge('e-stop');
        appendLog(
          'docker kill web',
          'web · Exited (137) immediately via SIGKILL',
          'Sent uncatchable SIGKILL (128 + 9 = Exit 137). Process terminated instantly without cleanup!',
          'danger',
        );
      },
    },
    {
      id: 'rm',
      label: 'docker rm',
      icon: Trash2,
      enabled: state === 'stopped' || state === 'created',
      disabledReason: 'Stop a running container first (or pass -f)',
      run: () => {
        setLastEdge(state === 'created' ? 'e-rm-created' : 'e-rm');
        setState('removed');
        setExitCode(null);
        appendLog(
          'docker rm web',
          'web · Container & writable layer permanently deleted',
          'Destroyed container metadata and its thin R/W layer. The read-only nginx:alpine image remains cached locally!',
          'danger',
        );
      },
    },
  ];

  const activeNodeMeta = STATE_NODES.find((n) => n.id === state) ?? STATE_NODES[0];

  return (
    <InteractiveLab
      title="Interactive Container Lifecycle State Machine"
      subtitle="Click any valid Docker CLI command below to drive the container through its lifecycle and watch real daemon transitions & exit codes."
      badge="Lab 03 · Container Lifecycle"
      onReset={reset}
      controls={
        <div className="flex items-center gap-2 text-xs font-mono">
          <span
            className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
              imagePulled
                ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                : 'bg-zinc-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
            }`}
          >
            Image: {imagePulled ? 'nginx:alpine ✓' : 'not pulled'}
          </span>
          {exitCode !== null && (
            <span
              className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                exitCode === 0
                  ? 'bg-sky-500/15 text-sky-700 dark:text-sky-300'
                  : 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
              }`}
            >
              Exit {exitCode}
            </span>
          )}
        </div>
      }
    >
      {/* Interactive State Machine SVG */}
      <div className="rounded-2xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-950/70 p-3 sm:p-4 overflow-x-auto">
        <svg
          viewBox="0 0 700 300"
          className="w-full min-w-[560px] h-auto select-none"
          role="img"
          aria-label="Docker container lifecycle state machine"
        >
          <defs>
            <marker
              id="arrow-muted"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1.5 L 9 5 L 0 8.5 z" className="fill-slate-400 dark:fill-slate-600" />
            </marker>
            <marker
              id="arrow-active"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#0ea5e9" />
            </marker>
          </defs>

          {/* Edges */}
          {EDGES.map((edge) => {
            const isValidNext = edge.from === state;
            const isRecent = edge.id === lastEdge;
            return (
              <g key={edge.id}>
                <path
                  d={edge.path}
                  fill="none"
                  stroke={isValidNext || isRecent ? '#0ea5e9' : undefined}
                  className={
                    isValidNext
                      ? 'animate-dash-flow'
                      : isRecent
                        ? ''
                        : 'stroke-slate-300 dark:stroke-slate-700'
                  }
                  strokeWidth={isValidNext || isRecent ? 2.4 : 1.6}
                  strokeDasharray={isValidNext ? '6 5' : undefined}
                  markerEnd={isValidNext || isRecent ? 'url(#arrow-active)' : 'url(#arrow-muted)'}
                />
                <rect
                  x={edge.labelX - 28}
                  y={edge.labelY - 10}
                  width={56}
                  height={16}
                  rx={5}
                  className="fill-white/95 dark:fill-slate-900/95"
                />
                <text
                  x={edge.labelX}
                  y={edge.labelY + 1}
                  textAnchor="middle"
                  className={`font-mono text-[10px] font-semibold ${
                    isValidNext || isRecent
                      ? 'fill-sky-600 dark:fill-sky-400'
                      : 'fill-slate-500 dark:fill-slate-400'
                  }`}
                >
                  {edge.label}
                </text>
              </g>
            );
          })}

          {/* State Nodes */}
          {STATE_NODES.map((node) => {
            const isActive = node.id === state;
            return (
              <g key={node.id} transform={`translate(${node.x - 58}, ${node.y - 30})`}>
                {isActive && (
                  <motion.rect
                    x={-5}
                    y={-5}
                    width={126}
                    height={70}
                    rx={18}
                    fill="none"
                    stroke={node.activeColor}
                    strokeWidth={2.5}
                    initial={{ opacity: 0.3, scale: 0.96 }}
                    animate={{ opacity: [0.35, 0.9, 0.35], scale: [0.98, 1.02, 0.98] }}
                    transition={{ duration: 1.8, repeat: Infinity }}
                  />
                )}
                <rect
                  width={116}
                  height={60}
                  rx={14}
                  className={
                    isActive
                      ? 'fill-white dark:fill-slate-900'
                      : 'fill-zinc-50 dark:fill-slate-900/70'
                  }
                  stroke={isActive ? node.activeColor : undefined}
                  strokeWidth={isActive ? 2.5 : 1.5}
                  style={
                    isActive
                      ? { filter: 'drop-shadow(0 6px 14px rgba(2,132,199,0.16))' }
                      : undefined
                  }
                />
                {!isActive && (
                  <rect
                    width={116}
                    height={60}
                    rx={14}
                    fill="none"
                    className="stroke-zinc-200 dark:stroke-slate-700"
                    strokeWidth={1.5}
                  />
                )}
                <circle
                  cx={16}
                  cy={21}
                  r={4.5}
                  fill={isActive ? node.activeColor : '#94a3b8'}
                />
                <text
                  x={27}
                  y={25}
                  className={`font-sans text-[12.5px] font-bold ${
                    isActive
                      ? 'fill-slate-900 dark:fill-white'
                      : 'fill-slate-600 dark:fill-slate-300'
                  }`}
                >
                  {node.label}
                </text>
                <text
                  x={12}
                  y={45}
                  className="font-mono text-[9.5px] fill-slate-500 dark:fill-slate-400"
                >
                  {node.sub}
                </text>
              </g>
            );
          })}
        </svg>

        {/* Active State Status Strip */}
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-zinc-100 dark:border-slate-800 pt-2.5 text-xs">
          <div className="flex items-center gap-2">
            <span
              className="h-2.5 w-2.5 rounded-full animate-pulse"
              style={{ backgroundColor: activeNodeMeta.activeColor }}
            />
            <span className="font-bold text-slate-900 dark:text-white">
              Current State: {activeNodeMeta.label}
            </span>
            <span className="text-slate-500 dark:text-slate-400">
              — {activeNodeMeta.pillText}
            </span>
          </div>
          <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
            Container: <strong className="text-slate-800 dark:text-slate-200">web</strong> (nginx:alpine)
          </span>
        </div>
      </div>

      {/* Interactive Command Buttons */}
      <div className="mt-4">
        <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
          Click a valid CLI transition:
        </div>
        <div className="flex flex-wrap gap-2">
          {actions.map((action) => {
            const Icon = action.icon;
            return (
              <button
                key={action.id}
                type="button"
                disabled={!action.enabled}
                onClick={action.run}
                title={action.enabled ? `Execute ${action.label}` : action.disabledReason}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 font-mono text-xs font-bold transition ${
                  action.enabled
                    ? 'border-sky-300 dark:border-sky-600/60 bg-white dark:bg-slate-900 text-slate-900 dark:text-white hover:bg-sky-50 dark:hover:bg-sky-950/50 hover:border-sky-500 shadow-xs cursor-pointer'
                    : 'border-zinc-200/70 dark:border-slate-800 bg-zinc-100/60 dark:bg-slate-900/40 text-slate-400 dark:text-slate-600 cursor-not-allowed'
                }`}
              >
                <Icon
                  className={`h-3.5 w-3.5 ${
                    action.enabled ? 'text-sky-600 dark:text-sky-400' : 'text-slate-400 dark:text-slate-600'
                  }`}
                />
                {action.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Live Terminal Output */}
      <div className="mt-4 rounded-xl border border-slate-800 bg-[#0d1117] text-slate-100 overflow-hidden shadow-md">
        <div className="flex items-center justify-between border-b border-slate-800 bg-slate-900/90 px-3.5 py-2">
          <div className="flex items-center gap-2">
            <Terminal className="h-3.5 w-3.5 text-sky-400" />
            <span className="font-mono text-xs font-semibold text-slate-300">
              docker-cli · live daemon output
            </span>
          </div>
          <span className="font-mono text-[10px] text-slate-500">newest first</span>
        </div>
        <div className="p-3.5 space-y-2.5 max-h-52 overflow-y-auto font-mono text-xs">
          {logs.map((entry, idx) => (
            <motion.div
              key={entry.id}
              initial={idx === 0 ? { opacity: 0, y: -6 } : false}
              animate={{ opacity: 1, y: 0 }}
              className={`rounded-lg border p-2.5 ${
                idx === 0
                  ? 'border-slate-700 bg-slate-900/90'
                  : 'border-slate-800/70 bg-slate-950/40 opacity-65'
              }`}
            >
              <div className="text-sky-400 font-bold">$ {entry.cmd}</div>
              <div
                className={`mt-1 ${
                  entry.tone === 'success'
                    ? 'text-emerald-300'
                    : entry.tone === 'warn'
                      ? 'text-amber-300'
                      : entry.tone === 'danger'
                        ? 'text-rose-300'
                        : 'text-slate-300'
                }`}
              >
                {entry.output}
              </div>
              <div className="mt-1 font-sans text-[11.5px] text-slate-400">
                ↳ {entry.detail}
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </InteractiveLab>
  );
}
