import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  Bot,
  Bug,
  Code2,
  Database,
  GitBranch,
  Layers,
  MessageSquare,
  Plug,
  Sparkles,
  Zap,
} from 'lucide-react';
import { InteractiveLab } from '../../components/LearningBlocks';

const AI_APPS = [
  { id: 'claude', name: 'Claude', sub: 'Desktop & Code', color: '#d97706' },
  { id: 'cursor', name: 'Cursor', sub: 'AI Code Editor', color: '#6366f1' },
  { id: 'vscode', name: 'VS Code', sub: 'Copilot Agent', color: '#0284c7' },
  { id: 'agent', name: 'Custom Agent', sub: 'Internal SRE Bot', color: '#0d9488' },
  { id: 'chatgpt', name: 'ChatGPT', sub: 'Apps & Connectors', color: '#10b981' },
] as const;

const DATA_TOOLS = [
  { id: 'github', name: 'GitHub', sub: 'PRs & Issues', icon: GitBranch },
  { id: 'postgres', name: 'Postgres', sub: 'SQL & Schemas', icon: Database },
  { id: 'slack', name: 'Slack', sub: 'Channels & Alerts', icon: MessageSquare },
  { id: 'oneuptime', name: 'OneUptime', sub: 'Telemetry & Incidents', icon: Activity },
  { id: 'linear', name: 'Linear', sub: 'Sprints & Tickets', icon: Layers },
  { id: 'sentry', name: 'Sentry', sub: 'Stack Traces', icon: Bug },
] as const;

function distributeY(count: number, height: number, padTop = 44, padBottom = 44): number[] {
  if (count === 1) return [height / 2];
  const usable = height - padTop - padBottom;
  const step = usable / (count - 1);
  return Array.from({ length: count }, (_, idx) => padTop + idx * step);
}

export function MxNCollapseLab() {
  const [appCount, setAppCount] = useState(5);
  const [toolCount, setToolCount] = useState(6);
  const [useMcp, setUseMcp] = useState(false);
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const visibleApps = AI_APPS.slice(0, appCount);
  const visibleTools = DATA_TOOLS.slice(0, toolCount);

  const withoutCount = appCount * toolCount;
  const withCount = appCount + toolCount;
  const activeCount = useMcp ? withCount : withoutCount;
  const savedCount = Math.max(0, withoutCount - withCount);
  const savedPct = withoutCount > 0 ? Math.round((savedCount / withoutCount) * 100) : 0;

  const svgWidth = 760;
  const svgHeight = 368;
  const appYs = distributeY(visibleApps.length, svgHeight, 44, 44);
  const toolYs = distributeY(visibleTools.length, svgHeight, 36, 36);

  const leftEdgeX = 186;
  const rightEdgeX = 574;
  const hubLeftX = 306;
  const hubRightX = 454;
  const hubCenterY = svgHeight / 2;

  const handleReset = () => {
    setAppCount(5);
    setToolCount(6);
    setUseMcp(false);
    setHoveredId(null);
  };

  return (
    <InteractiveLab
      title="The M × N Integration Collapse Visualizer"
      subtitle="Slide M (AI apps) and N (tools), then flip the MCP switch to watch custom glue collapse into one universal standard."
      badge="Lab 01 · Complexity"
      onReset={handleReset}
      controls={
        <button
          type="button"
          onClick={() => setUseMcp((v) => !v)}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition shadow-xs cursor-pointer ${
            useMcp
              ? 'bg-teal-600 text-white hover:bg-teal-500'
              : 'bg-rose-600 text-white hover:bg-rose-500'
          }`}
        >
          <Zap className="h-3.5 w-3.5" />
          {useMcp ? 'MCP Enabled (M + N)' : 'Enable MCP Standard'}
        </button>
      }
    >
      {/* Top Controls Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mb-5">
        {/* Dramatic Mode Toggle */}
        <div className="lg:col-span-6 flex rounded-xl border border-zinc-200 dark:border-slate-700 bg-zinc-100/90 dark:bg-slate-950/70 p-1">
          <button
            type="button"
            onClick={() => setUseMcp(false)}
            className={`flex-1 rounded-lg px-3 py-2 text-xs font-bold transition cursor-pointer ${
              !useMcp
                ? 'bg-white dark:bg-slate-800 text-rose-600 dark:text-rose-400 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Without MCP · Custom Glue ({appCount} × {toolCount} = {withoutCount})
          </button>
          <button
            type="button"
            onClick={() => setUseMcp(true)}
            className={`flex-1 rounded-lg px-3 py-2 text-xs font-bold transition cursor-pointer ${
              useMcp
                ? 'bg-white dark:bg-slate-800 text-teal-600 dark:text-teal-400 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            With MCP · Universal ({appCount} + {toolCount} = {withCount})
          </button>
        </div>

        {/* Sliders */}
        <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="rounded-xl border border-zinc-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2.5">
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="font-semibold text-slate-700 dark:text-slate-200">
                AI Apps (M)
              </span>
              <span className="font-mono font-bold text-teal-600 dark:text-teal-400">
                {appCount}
              </span>
            </div>
            <input
              type="range"
              min={1}
              max={5}
              value={appCount}
              onChange={(e) => setAppCount(Number(e.target.value))}
              aria-label="Number of AI apps"
              className="unpack-slider w-full"
            />
          </div>

          <div className="rounded-xl border border-zinc-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2.5">
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="font-semibold text-slate-700 dark:text-slate-200">
                Tools & Data (N)
              </span>
              <span className="font-mono font-bold text-teal-600 dark:text-teal-400">
                {toolCount}
              </span>
            </div>
            <input
              type="range"
              min={1}
              max={6}
              value={toolCount}
              onChange={(e) => setToolCount(Number(e.target.value))}
              aria-label="Number of tools and data sources"
              className="unpack-slider w-full"
            />
          </div>
        </div>
      </div>

      {/* Animated SVG Graph */}
      <div className="relative overflow-x-auto rounded-xl border border-zinc-200/90 dark:border-slate-800 bg-white/95 dark:bg-slate-950/75 p-2 sm:p-4">
        <svg
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          className="w-full min-w-[600px] h-auto select-none"
          role="img"
          aria-label={
            useMcp
              ? `With MCP: ${appCount} AI apps and ${toolCount} tools connect through one MCP hub using ${withCount} standardized connectors`
              : `Without MCP: ${appCount} AI apps connected directly to ${toolCount} tools using ${withoutCount} custom connectors`
          }
        >
          <defs>
            <linearGradient id="mxnTealGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#0d9488" />
              <stop offset="100%" stopColor="#06b6d4" />
            </linearGradient>
            <linearGradient id="mxnChaosGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#f43f5e" />
              <stop offset="100%" stopColor="#f59e0b" />
            </linearGradient>
          </defs>

          {/* Column Headers */}
          <text
            x="100"
            y="16"
            textAnchor="middle"
            className="fill-slate-400 dark:fill-slate-500 font-mono text-[10px] font-bold uppercase tracking-wider"
          >
            AI APPS (M = {appCount})
          </text>
          <text
            x="380"
            y="16"
            textAnchor="middle"
            className={`font-mono text-[10px] font-bold uppercase tracking-wider ${
              useMcp
                ? 'fill-teal-600 dark:fill-teal-400'
                : 'fill-rose-500 dark:fill-rose-400'
            }`}
          >
            {useMcp
              ? `UNIVERSAL MCP LAYER (${withCount} CONNECTORS)`
              : `CUSTOM GLUE SPAGHETTI (${withoutCount} CONNECTORS)`}
          </text>
          <text
            x="658"
            y="16"
            textAnchor="middle"
            className="fill-slate-400 dark:fill-slate-500 font-mono text-[10px] font-bold uppercase tracking-wider"
          >
            TOOLS & DATA (N = {toolCount})
          </text>

          {/* WITHOUT MCP: M x N Spaghetti Lines */}
          <AnimatePresence>
            {!useMcp &&
              visibleApps.map((app, ai) =>
                visibleTools.map((tool, ti) => {
                  const y1 = appYs[ai];
                  const y2 = toolYs[ti];
                  const bend = ((ai - ti) % 3) * 20;
                  const pathD = `M ${leftEdgeX} ${y1} C ${leftEdgeX + 125} ${y1 + bend}, ${rightEdgeX - 125} ${y2 - bend}, ${rightEdgeX} ${y2}`;
                  const isHighlighted =
                    hoveredId === null || hoveredId === app.id || hoveredId === tool.id;

                  return (
                    <motion.path
                      key={`spaghetti-${app.id}-${tool.id}`}
                      d={pathD}
                      fill="none"
                      stroke="url(#mxnChaosGrad)"
                      strokeWidth={hoveredId && isHighlighted ? 2.2 : 1.35}
                      initial={{ pathLength: 0, opacity: 0 }}
                      animate={{
                        pathLength: 1,
                        opacity: hoveredId ? (isHighlighted ? 0.92 : 0.12) : 0.48,
                      }}
                      exit={{ pathLength: 0, opacity: 0 }}
                      transition={{
                        duration: 0.36,
                        delay: Math.min(0.25, (ai * visibleTools.length + ti) * 0.009),
                      }}
                    />
                  );
                }),
              )}
          </AnimatePresence>

          {/* WITH MCP: Clean M + N Hub-and-Spoke Lines */}
          <AnimatePresence>
            {useMcp && (
              <g key="mcp-spoke-group">
                {visibleApps.map((app, ai) => {
                  const y1 = appYs[ai];
                  const targetY =
                    hubCenterY + (ai - (visibleApps.length - 1) / 2) * 14;
                  const d = `M ${leftEdgeX} ${y1} C ${leftEdgeX + 55} ${y1}, ${hubLeftX - 55} ${targetY}, ${hubLeftX} ${targetY}`;
                  const isHighlighted = hoveredId === null || hoveredId === app.id;
                  return (
                    <motion.path
                      key={`mcp-app-${app.id}`}
                      d={d}
                      fill="none"
                      stroke="url(#mxnTealGrad)"
                      strokeWidth={hoveredId === app.id ? 3.2 : 2.3}
                      strokeDasharray="6 4"
                      className="animate-dash-flow"
                      initial={{ pathLength: 0, opacity: 0 }}
                      animate={{
                        pathLength: 1,
                        opacity: isHighlighted ? 0.95 : 0.25,
                      }}
                      exit={{ pathLength: 0, opacity: 0 }}
                      transition={{ duration: 0.35, delay: ai * 0.04 }}
                    />
                  );
                })}

                {visibleTools.map((tool, ti) => {
                  const y2 = toolYs[ti];
                  const sourceY =
                    hubCenterY + (ti - (visibleTools.length - 1) / 2) * 12;
                  const d = `M ${hubRightX} ${sourceY} C ${hubRightX + 55} ${sourceY}, ${rightEdgeX - 55} ${y2}, ${rightEdgeX} ${y2}`;
                  const isHighlighted = hoveredId === null || hoveredId === tool.id;
                  return (
                    <motion.path
                      key={`mcp-tool-${tool.id}`}
                      d={d}
                      fill="none"
                      stroke="url(#mxnTealGrad)"
                      strokeWidth={hoveredId === tool.id ? 3.2 : 2.3}
                      strokeDasharray="6 4"
                      className="animate-dash-flow"
                      initial={{ pathLength: 0, opacity: 0 }}
                      animate={{
                        pathLength: 1,
                        opacity: isHighlighted ? 0.95 : 0.25,
                      }}
                      exit={{ pathLength: 0, opacity: 0 }}
                      transition={{ duration: 0.35, delay: 0.1 + ti * 0.04 }}
                    />
                  );
                })}

                {/* Central Glowing MCP Hub */}
                <motion.g
                  initial={{ scale: 0.72, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.72, opacity: 0 }}
                  transition={{ type: 'spring', stiffness: 260, damping: 22 }}
                  style={{ transformOrigin: '380px 184px' }}
                >
                  <rect
                    x="306"
                    y="126"
                    width="148"
                    height="116"
                    rx="18"
                    className="fill-teal-50/95 dark:fill-teal-950/90"
                    stroke="url(#mxnTealGrad)"
                    strokeWidth="2.5"
                  />
                  <circle cx="380" cy="156" r="15" className="fill-teal-500/15" />
                  <text
                    x="380"
                    y="160"
                    textAnchor="middle"
                    className="fill-teal-600 dark:fill-teal-300 font-mono text-[11px] font-extrabold"
                  >
                    MCP
                  </text>
                  <text
                    x="380"
                    y="191"
                    textAnchor="middle"
                    className="fill-slate-900 dark:fill-white font-display text-[13px] font-extrabold"
                  >
                    Universal Bus
                  </text>
                  <text
                    x="380"
                    y="209"
                    textAnchor="middle"
                    className="fill-slate-500 dark:fill-slate-400 font-mono text-[9.5px]"
                  >
                    JSON-RPC 2.0 Spec
                  </text>
                  <text
                    x="380"
                    y="225"
                    textAnchor="middle"
                    className="fill-teal-600 dark:fill-teal-400 font-mono text-[9.5px] font-bold"
                  >
                    Write once, plug anywhere
                  </text>
                </motion.g>
              </g>
            )}
          </AnimatePresence>

          {/* Left Column Nodes: AI Apps */}
          {visibleApps.map((app, ai) => {
            const cy = appYs[ai];
            const hovered = hoveredId === app.id;
            return (
              <g
                key={app.id}
                onMouseEnter={() => setHoveredId(app.id)}
                onMouseLeave={() => setHoveredId(null)}
                className="cursor-pointer"
              >
                <rect
                  x="16"
                  y={cy - 21}
                  width="170"
                  height="42"
                  rx="11"
                  className={
                    hovered
                      ? 'fill-teal-50 dark:fill-teal-950/60 stroke-teal-500'
                      : 'fill-white dark:fill-slate-900 stroke-zinc-200 dark:stroke-slate-700'
                  }
                  strokeWidth={hovered ? 2 : 1.3}
                />
                <circle cx="36" cy={cy} r="9" fill={`${app.color}22`} />
                <circle cx="36" cy={cy} r="4" fill={app.color} />
                <text
                  x="53"
                  y={cy - 3}
                  className="fill-slate-900 dark:fill-white font-display text-[12px] font-bold"
                >
                  {app.name}
                </text>
                <text
                  x="53"
                  y={cy + 11}
                  className="fill-slate-500 dark:fill-slate-400 font-mono text-[9.5px]"
                >
                  {app.sub}
                </text>
                <circle
                  cx={leftEdgeX}
                  cy={cy}
                  r="4"
                  className={
                    useMcp
                      ? 'fill-teal-500'
                      : 'fill-rose-500'
                  }
                />
              </g>
            );
          })}

          {/* Right Column Nodes: Tools & Data Sources */}
          {visibleTools.map((tool, ti) => {
            const cy = toolYs[ti];
            const hovered = hoveredId === tool.id;
            return (
              <g
                key={tool.id}
                onMouseEnter={() => setHoveredId(tool.id)}
                onMouseLeave={() => setHoveredId(null)}
                className="cursor-pointer"
              >
                <rect
                  x="574"
                  y={cy - 20}
                  width="170"
                  height="40"
                  rx="11"
                  className={
                    hovered
                      ? 'fill-teal-50 dark:fill-teal-950/60 stroke-teal-500'
                      : 'fill-white dark:fill-slate-900 stroke-zinc-200 dark:stroke-slate-700'
                  }
                  strokeWidth={hovered ? 2 : 1.3}
                />
                <circle
                  cx={rightEdgeX}
                  cy={cy}
                  r="4"
                  className={useMcp ? 'fill-teal-500' : 'fill-amber-500'}
                />
                <text
                  x="592"
                  y={cy - 2}
                  className="fill-slate-900 dark:fill-white font-display text-[12px] font-bold"
                >
                  {tool.name}
                </text>
                <text
                  x="592"
                  y={cy + 11}
                  className="fill-slate-500 dark:fill-slate-400 font-mono text-[9.5px]"
                >
                  {tool.sub}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Live Metrics Readout Strip */}
      <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div
          className={`rounded-xl border p-3.5 transition ${
            useMcp
              ? 'border-teal-500/35 bg-teal-500/8 dark:bg-teal-950/30'
              : 'border-rose-500/35 bg-rose-500/8 dark:bg-rose-950/30'
          }`}
        >
          <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400">
            <span>Connectors To Build</span>
            <Plug className="h-3.5 w-3.5" />
          </div>
          <div className="mt-1 flex items-baseline gap-2">
            <span
              className={`font-display text-2xl font-extrabold ${
                useMcp
                  ? 'text-teal-700 dark:text-teal-300'
                  : 'text-rose-600 dark:text-rose-400'
              }`}
            >
              {activeCount}
            </span>
            <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
              {useMcp
                ? `(${appCount} clients + ${toolCount} servers)`
                : `(${appCount} × ${toolCount} custom adapters)`}
            </span>
          </div>
        </div>

        <div className="rounded-xl border border-zinc-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5">
          <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400">
            <span>Glue Code Eliminated</span>
            <Sparkles className="h-3.5 w-3.5 text-teal-500" />
          </div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="font-display text-2xl font-extrabold text-slate-900 dark:text-white">
              {savedCount > 0 ? `-${savedPct}%` : '0%'}
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {savedCount > 0
                ? `${savedCount} fewer connectors to maintain`
                : 'Try M ≥ 3 and N ≥ 3 to see collapse'}
            </span>
          </div>
        </div>

        <div className="rounded-xl border border-zinc-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5">
          <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400">
            <span>API Change Blast Radius</span>
            {useMcp ? (
              <Bot className="h-3.5 w-3.5 text-teal-500" />
            ) : (
              <Code2 className="h-3.5 w-3.5 text-rose-500" />
            )}
          </div>
          <p className="mt-1 text-xs leading-snug text-slate-600 dark:text-slate-300">
            {useMcp ? (
              <>
                Update <strong className="text-teal-600 dark:text-teal-400">1 MCP server</strong>{' '}
                and all <strong>{appCount}</strong> AI apps immediately get the fix.
              </>
            ) : (
              <>
                If 1 tool API breaks, you must patch{' '}
                <strong className="text-rose-600 dark:text-rose-400">{appCount} separate apps</strong>{' '}
                manually.
              </>
            )}
          </p>
        </div>
      </div>
    </InteractiveLab>
  );
}
