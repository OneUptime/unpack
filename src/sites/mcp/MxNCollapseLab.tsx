import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { InteractiveLab } from '../../components/LearningBlocks';
import { useTheme } from '../../utils/theme';

const AI_APPS = [
  { id: 'claude', name: 'Claude', dot: '#d97706' },
  { id: 'cursor', name: 'Cursor', dot: '#6366f1' },
  { id: 'copilot', name: 'Copilot', dot: '#0284c7' },
  { id: 'chatgpt', name: 'ChatGPT', dot: '#10b981' },
  { id: 'agent', name: 'Custom Agent', dot: '#0d9488' },
] as const;

const DATA_TOOLS = [
  { id: 'github', name: 'GitHub', dot: '#64748b' },
  { id: 'postgres', name: 'Postgres', dot: '#2563eb' },
  { id: 'slack', name: 'Slack', dot: '#e11d48' },
  { id: 'oneuptime', name: 'OneUptime', dot: '#0f766e' },
  { id: 'linear', name: 'Linear', dot: '#7c3aed' },
] as const;

function distributeY(count: number, height: number, pad = 54): number[] {
  if (count === 1) return [height / 2];
  const step = (height - pad * 2) / (count - 1);
  return Array.from({ length: count }, (_, i) => pad + i * step);
}

export function MxNCollapseLab() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const [appCount, setAppCount] = useState(4);
  const [toolCount, setToolCount] = useState(5);
  const [useMcp, setUseMcp] = useState(false);
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const visibleApps = AI_APPS.slice(0, appCount);
  const visibleTools = DATA_TOOLS.slice(0, toolCount);

  const beforeCount = appCount * toolCount;
  const withCount = appCount + toolCount;
  const activeCount = useMcp ? withCount : beforeCount;
  const savedCount = Math.max(0, beforeCount - withCount);
  const savedPct = beforeCount > 0 ? Math.round((savedCount / beforeCount) * 100) : 0;

  const svgWidth = 840;
  const svgHeight = 340;
  const appYs = distributeY(visibleApps.length, svgHeight, 56);
  const toolYs = distributeY(visibleTools.length, svgHeight, 56);

  const leftEdgeX = 204;
  const rightEdgeX = 636;
  const hubLeftX = 344;
  const hubRightX = 496;
  const hubCenterY = svgHeight / 2;

  const teal = isDark ? '#2dd4bf' : '#0f766e';
  const rose = isDark ? '#fb7185' : '#e11d48';
  const amber = isDark ? '#fbbf24' : '#d97706';
  const ink = isDark ? '#f4f4f5' : '#0f172a';
  const muted = isDark ? '#94a3b8' : '#71717a';
  const cardBg = isDark ? '#151821' : '#ffffff';
  const cardStroke = isDark ? 'rgba(255,255,255,0.12)' : 'rgba(15,23,42,0.10)';
  const hubFill = isDark ? 'rgba(45,212,191,0.12)' : '#f0fdfa';

  const handleReset = () => {
    setAppCount(4);
    setToolCount(5);
    setUseMcp(false);
    setHoveredId(null);
  };

  return (
    <InteractiveLab
      title="The M × N Collapse: Why One Standard Wins"
      subtitle="Slide the number of AI apps and tools, then switch to With MCP to watch tangled glue code collapse into clean hub spokes."
      onReset={handleReset}
      controls={
        <div className="inline-flex rounded-full border border-zinc-900/10 dark:border-white/10 bg-[var(--bg-paper)] dark:bg-[#151821] p-1">
          <button
            type="button"
            onClick={() => setUseMcp(false)}
            className={`rounded-full px-4 py-1.5 text-xs sm:text-sm font-medium transition cursor-pointer ${
              !useMcp
                ? 'bg-rose-600 text-white shadow-xs'
                : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white'
            }`}
          >
            Before MCP
          </button>
          <button
            type="button"
            onClick={() => setUseMcp(true)}
            className={`rounded-full px-4 py-1.5 text-xs sm:text-sm font-medium transition cursor-pointer ${
              useMcp
                ? 'bg-teal-600 text-white shadow-xs'
                : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white'
            }`}
          >
            With MCP
          </button>
        </div>
      }
    >
      {/* Main Luminous Surface */}
      <div className="rounded-3xl border border-zinc-900/8 dark:border-white/10 bg-white dark:bg-[#151821] p-6 sm:p-8 shadow-[0_16px_44px_-22px_rgba(15,23,42,0.13)] dark:shadow-[0_20px_50px_-22px_rgba(0,0,0,0.68)]">
        {/* Giant Headline Formula + 2 Clean Sliders */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center pb-6 mb-6 border-b border-zinc-900/6 dark:border-white/8">
          <div className="lg:col-span-5">
            <div className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-zinc-400">
              {useMcp ? 'Universal MCP Connectors' : 'Custom Point-to-Point Integrations'}
            </div>
            <div className="mt-1.5 flex flex-wrap items-baseline gap-3">
              <motion.span
                key={`${useMcp}-${activeCount}`}
                initial={{ opacity: 0.4, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.22 }}
                className={`font-mono text-3xl sm:text-4xl font-bold tabular-nums ${
                  useMcp
                    ? 'text-teal-600 dark:text-teal-400'
                    : 'text-rose-600 dark:text-rose-400'
                }`}
              >
                {useMcp
                  ? `${appCount} + ${toolCount} = ${withCount}`
                  : `${appCount} × ${toolCount} = ${beforeCount}`}
              </motion.span>
              {useMcp && savedCount > 0 && (
                <span className="rounded-full bg-teal-500/12 px-3 py-1 font-mono text-xs font-semibold text-teal-700 dark:text-teal-300">
                  -{savedPct}% less glue
                </span>
              )}
            </div>
          </div>

          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-2xl border border-zinc-900/8 dark:border-white/10 bg-zinc-50/75 dark:bg-[#0f121a] px-4 py-3.5">
              <div className="flex items-center justify-between text-sm mb-2">
                <span className="font-medium text-zinc-700 dark:text-zinc-300">AI Apps (M)</span>
                <span className="font-mono text-base font-bold text-zinc-950 dark:text-white tabular-nums">
                  {appCount}
                </span>
              </div>
              <input
                type="range"
                min={2}
                max={5}
                step={1}
                value={appCount}
                onChange={(e) => setAppCount(Number(e.target.value))}
                aria-label="Number of AI apps"
                className="unpack-slider w-full"
              />
            </div>

            <div className="rounded-2xl border border-zinc-900/8 dark:border-white/10 bg-zinc-50/75 dark:bg-[#0f121a] px-4 py-3.5">
              <div className="flex items-center justify-between text-sm mb-2">
                <span className="font-medium text-zinc-700 dark:text-zinc-300">Tools (N)</span>
                <span className="font-mono text-base font-bold text-zinc-950 dark:text-white tabular-nums">
                  {toolCount}
                </span>
              </div>
              <input
                type="range"
                min={2}
                max={5}
                step={1}
                value={toolCount}
                onChange={(e) => setToolCount(Number(e.target.value))}
                aria-label="Number of tools"
                className="unpack-slider w-full"
              />
            </div>
          </div>
        </div>

        {/* Sculptural Interactive SVG */}
        <div className="overflow-x-auto">
          <svg
            viewBox={`0 0 ${svgWidth} ${svgHeight}`}
            className="w-full min-w-[620px] h-auto select-none"
            role="img"
            aria-label={
              useMcp
                ? `With MCP: ${appCount} AI apps and ${toolCount} tools connect cleanly through one central hub using ${withCount} spokes`
                : `Before MCP: ${appCount} AI apps connect directly to ${toolCount} tools using ${beforeCount} tangled custom lines`
            }
          >
            <defs>
              <linearGradient id="mxnChaosLine" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor={rose} />
                <stop offset="100%" stopColor={amber} />
              </linearGradient>
              <filter id="mxnHubGlow" x="-25%" y="-25%" width="150%" height="150%">
                <feDropShadow
                  dx="0"
                  dy="12"
                  stdDeviation="14"
                  floodColor="#0f766e"
                  floodOpacity={isDark ? '0.42' : '0.12'}
                />
              </filter>
            </defs>

            {/* Subtle Column Headers */}
            <text
              x="114"
              y="20"
              textAnchor="middle"
              fontSize="11.5"
              fontFamily="JetBrains Mono, monospace"
              fontWeight="600"
              fill={muted}
            >
              {`AI APPS (M = ${appCount})`}
            </text>
            <text
              x="420"
              y="20"
              textAnchor="middle"
              fontSize="11.5"
              fontFamily="JetBrains Mono, monospace"
              fontWeight="600"
              fill={useMcp ? teal : rose}
            >
              {useMcp ? `UNIVERSAL MCP HUB (${withCount})` : `CUSTOM GLUE (${beforeCount})`}
            </text>
            <text
              x="726"
              y="20"
              textAnchor="middle"
              fontSize="11.5"
              fontFamily="JetBrains Mono, monospace"
              fontWeight="600"
              fill={muted}
            >
              {`TOOLS (N = ${toolCount})`}
            </text>

            {/* BEFORE MCP: Tangled M x N Mesh */}
            <AnimatePresence>
              {!useMcp && (
                <motion.g
                  key="before-mcp"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.28 }}
                >
                  {visibleApps.map((app, ai) =>
                    visibleTools.map((tool, ti) => {
                      const y1 = appYs[ai];
                      const y2 = toolYs[ti];
                      const bend = ((ai - ti) % 3) * 18;
                      const d = `M ${leftEdgeX} ${y1} C ${leftEdgeX + 140} ${y1 + bend}, ${rightEdgeX - 140} ${y2 - bend}, ${rightEdgeX} ${y2}`;
                      const highlighted =
                        hoveredId === null || hoveredId === app.id || hoveredId === tool.id;

                      return (
                        <path
                          key={`${app.id}-${tool.id}`}
                          d={d}
                          fill="none"
                          stroke="url(#mxnChaosLine)"
                          strokeWidth={hoveredId && highlighted ? 2.4 : 1.5}
                          strokeOpacity={hoveredId ? (highlighted ? 0.9 : 0.12) : 0.44}
                        />
                      );
                    }),
                  )}

                  {/* Center Complexity Callout Pill */}
                  <rect
                    x="336"
                    y="142"
                    width="168"
                    height="56"
                    rx="28"
                    fill={isDark ? '#241319' : '#fff1f2'}
                    stroke={rose}
                    strokeWidth="2"
                  />
                  <text
                    x="420"
                    y="176"
                    textAnchor="middle"
                    fontSize="18"
                    fontFamily="JetBrains Mono, monospace"
                    fontWeight="700"
                    fill={rose}
                  >
                    {`${appCount} × ${toolCount} = ${beforeCount}`}
                  </text>
                </motion.g>
              )}
            </AnimatePresence>

            {/* WITH MCP: Clean M + N Hub Spokes */}
            <AnimatePresence>
              {useMcp && (
                <motion.g
                  key="with-mcp"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.3 }}
                >
                  {visibleApps.map((app, ai) => {
                    const y1 = appYs[ai];
                    const targetY = hubCenterY + (ai - (visibleApps.length - 1) / 2) * 16;
                    const d = `M ${leftEdgeX} ${y1} C ${leftEdgeX + 64} ${y1}, ${hubLeftX - 64} ${targetY}, ${hubLeftX} ${targetY}`;
                    const highlighted = hoveredId === null || hoveredId === app.id;

                    return (
                      <motion.path
                        key={`spoke-app-${app.id}`}
                        d={d}
                        fill="none"
                        stroke={teal}
                        strokeWidth={hoveredId === app.id ? 3.2 : 2.5}
                        strokeOpacity={highlighted ? 0.92 : 0.25}
                        initial={{ pathLength: 0 }}
                        animate={{ pathLength: 1 }}
                        transition={{ duration: 0.36, delay: ai * 0.04 }}
                      />
                    );
                  })}

                  {visibleTools.map((tool, ti) => {
                    const y2 = toolYs[ti];
                    const sourceY = hubCenterY + (ti - (visibleTools.length - 1) / 2) * 16;
                    const d = `M ${hubRightX} ${sourceY} C ${hubRightX + 64} ${sourceY}, ${rightEdgeX - 64} ${y2}, ${rightEdgeX} ${y2}`;
                    const highlighted = hoveredId === null || hoveredId === tool.id;

                    return (
                      <motion.path
                        key={`spoke-tool-${tool.id}`}
                        d={d}
                        fill="none"
                        stroke={teal}
                        strokeWidth={hoveredId === tool.id ? 3.2 : 2.5}
                        strokeOpacity={highlighted ? 0.92 : 0.25}
                        initial={{ pathLength: 0 }}
                        animate={{ pathLength: 1 }}
                        transition={{ duration: 0.36, delay: 0.08 + ti * 0.04 }}
                      />
                    );
                  })}

                  {/* Central Sculptural MCP Hub */}
                  <motion.g
                    initial={{ scale: 0.85, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ type: 'spring', stiffness: 240, damping: 22 }}
                    style={{ transformOrigin: '420px 170px' }}
                  >
                    <rect
                      x={hubLeftX}
                      y="108"
                      width={hubRightX - hubLeftX}
                      height="124"
                      rx="26"
                      fill={hubFill}
                      stroke={teal}
                      strokeWidth="2.5"
                      filter="url(#mxnHubGlow)"
                    />
                    <text
                      x="420"
                      y="156"
                      textAnchor="middle"
                      fontSize="24"
                      fontFamily="Inter, sans-serif"
                      fontWeight="800"
                      fill={teal}
                    >
                      MCP
                    </text>
                    <text
                      x="420"
                      y="182"
                      textAnchor="middle"
                      fontSize="13"
                      fontFamily="JetBrains Mono, monospace"
                      fontWeight="700"
                      fill={ink}
                    >
                      {`${appCount} + ${toolCount} = ${withCount}`}
                    </text>
                    <text
                      x="420"
                      y="204"
                      textAnchor="middle"
                      fontSize="11.5"
                      fontFamily="Inter, sans-serif"
                      fill={muted}
                    >
                      1 standard port
                    </text>
                  </motion.g>
                </motion.g>
              )}
            </AnimatePresence>

            {/* Left Column: AI App Nodes */}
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
                    x="24"
                    y={cy - 22}
                    width="180"
                    height="44"
                    rx="14"
                    fill={hovered ? (isDark ? '#1e2430' : '#f8fafc') : cardBg}
                    stroke={hovered ? (useMcp ? teal : rose) : cardStroke}
                    strokeWidth={hovered ? 2 : 1.5}
                  />
                  <circle cx="48" cy={cy} r="5" fill={app.dot} />
                  <text
                    x="64"
                    y={cy + 5}
                    fontSize="14.5"
                    fontFamily="Inter, sans-serif"
                    fontWeight="600"
                    fill={ink}
                  >
                    {app.name}
                  </text>
                  <circle cx={leftEdgeX} cy={cy} r="4.5" fill={useMcp ? teal : rose} />
                </g>
              );
            })}

            {/* Right Column: Tool Nodes */}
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
                    x={rightEdgeX}
                    y={cy - 22}
                    width="180"
                    height="44"
                    rx="14"
                    fill={hovered ? (isDark ? '#1e2430' : '#f8fafc') : cardBg}
                    stroke={hovered ? (useMcp ? teal : amber) : cardStroke}
                    strokeWidth={hovered ? 2 : 1.5}
                  />
                  <circle cx={rightEdgeX} cy={cy} r="4.5" fill={useMcp ? teal : amber} />
                  <circle cx={rightEdgeX + 24} cy={cy} r="5" fill={tool.dot} />
                  <text
                    x={rightEdgeX + 40}
                    y={cy + 5}
                    fontSize="14.5"
                    fontFamily="Inter, sans-serif"
                    fontWeight="600"
                    fill={ink}
                  >
                    {tool.name}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      {/* Crisp Plain-English Takeaway */}
      <div className="mt-6 rounded-2xl border border-zinc-900/8 dark:border-white/10 bg-white dark:bg-[#151821] px-6 py-4 text-center text-sm sm:text-base text-zinc-700 dark:text-zinc-300">
        {useMcp
          ? savedCount > 0
            ? `With MCP, ${appCount} AI apps and ${toolCount} tools need only ${withCount} standard connectors — cutting ${savedCount} custom integrations (${savedPct}% less glue code) compared to point-to-point wiring.`
            : 'At 2 apps and 2 tools, both approaches need 4 connectors — drag either slider up to watch M × N explode while MCP stays linear.'
          : `Without a shared protocol, connecting ${appCount} AI apps to ${toolCount} tools requires ${beforeCount} custom integrations — click With MCP above to watch the tangle collapse.`}
      </div>
    </InteractiveLab>
  );
}
