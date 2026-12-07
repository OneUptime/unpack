import { useState } from 'react';
import { motion } from 'framer-motion';
import { useTheme } from '../../utils/theme';

const AI_APPS = [
  { name: 'Claude', y: 66 },
  { name: 'Cursor', y: 132 },
  { name: 'Copilot', y: 198 },
];

const TOOLS = [
  { name: 'GitHub', y: 48 },
  { name: 'Postgres', y: 104 },
  { name: 'Slack', y: 160 },
  { name: 'OneUptime', y: 216 },
];

export function McpHeroVisual() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const [withMcp, setWithMcp] = useState(true);

  const teal = isDark ? '#2dd4bf' : '#0f766e';
  const rose = isDark ? '#fb7185' : '#e11d48';
  const card = isDark ? '#122222' : '#ffffff';
  const ink = isDark ? '#f4f4f5' : '#141416';
  const stroke = isDark ? '#233b3b' : '#d5eae7';

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-900/6 dark:border-white/8 px-6 sm:px-8 py-4">
        <div className="text-sm sm:text-base font-medium text-zinc-900 dark:text-zinc-100">
          {withMcp
            ? 'With MCP: one universal plug connects every AI app to every tool'
            : 'Before MCP: every AI app needed custom glue code for every single tool'}
        </div>

        <div className="inline-flex rounded-full border border-zinc-900/10 dark:border-white/10 bg-[var(--bg-paper)] p-1">
          <button
            type="button"
            onClick={() => setWithMcp(true)}
            className={`rounded-full px-4 py-1.5 text-xs font-medium transition cursor-pointer ${
              withMcp
                ? 'bg-zinc-950 dark:bg-white text-white dark:text-zinc-950'
                : 'text-zinc-600 dark:text-zinc-400'
            }`}
          >
            With MCP (USB-C)
          </button>
          <button
            type="button"
            onClick={() => setWithMcp(false)}
            className={`rounded-full px-4 py-1.5 text-xs font-medium transition cursor-pointer ${
              !withMcp
                ? 'bg-zinc-950 dark:bg-white text-white dark:text-zinc-950'
                : 'text-zinc-600 dark:text-zinc-400'
            }`}
          >
            Before MCP
          </button>
        </div>
      </div>

      <div className="px-4 py-6 sm:px-10 sm:py-8 bg-gradient-to-b from-white via-[var(--bg-paper)]/50 to-[var(--bg-paper)]/80 dark:from-[#101e1e] dark:to-[#0a1414]">
        <svg
          viewBox="0 0 920 264"
          className="w-full h-auto select-none"
          role="img"
          aria-label="Simple diagram comparing 12 tangled custom integrations before MCP versus one universal USB-C style MCP hub"
        >
          <defs>
            <filter id="mcpShadow" x="-25%" y="-25%" width="150%" height="150%">
              <feDropShadow dx="0" dy="10" stdDeviation="12" floodColor="#115e59" floodOpacity={isDark ? '0.45' : '0.09'} />
            </filter>
          </defs>
          {/* Wires: Clean Hub vs Tangled Mesh */}
          {withMcp ? (
            <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.28 }}>
              {AI_APPS.map((app) => (
                <path
                  key={`l-${app.name}`}
                  d={`M 215 ${app.y} C 295 ${app.y}, 315 132, 385 132`}
                  fill="none"
                  stroke={teal}
                  strokeWidth="2.8"
                />
              ))}
              {TOOLS.map((tool) => (
                <path
                  key={`r-${tool.name}`}
                  d={`M 535 132 C 605 132, 625 ${tool.y}, 705 ${tool.y}`}
                  fill="none"
                  stroke={teal}
                  strokeWidth="2.8"
                />
              ))}

              {/* Center Universal USB-C Hub */}
              <rect
                x="385"
                y="84"
                width="150"
                height="96"
                rx="24"
                fill={isDark ? 'rgba(45,212,191,0.16)' : '#f0fdfa'}
                stroke={teal}
                strokeWidth="2.5"
                filter="url(#mcpShadow)"
              />
              <text x="460" y="128" textAnchor="middle" fontSize="22" fontFamily="Plus Jakarta Sans, Inter, sans-serif" fontWeight="800" fill={teal}>
                MCP
              </text>
              <text x="460" y="152" textAnchor="middle" fontSize="12" fontFamily="JetBrains Mono, monospace" fill={isDark ? '#99f6e4' : '#0f766e'}>
                1 Standard Port
              </text>
            </motion.g>
          ) : (
            <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.28 }}>
              {AI_APPS.map((app) =>
                TOOLS.map((tool) => (
                  <line
                    key={`${app.name}-${tool.name}`}
                    x1="215"
                    y1={app.y}
                    x2="705"
                    y2={tool.y}
                    stroke={rose}
                    strokeOpacity="0.45"
                    strokeWidth="2"
                  />
                )),
              )}
              <rect
                x="355"
                y="108"
                width="210"
                height="48"
                rx="24"
                fill={isDark ? '#2a1218' : '#fff1f2'}
                stroke={rose}
                strokeWidth="2"
              />
              <text x="460" y="137" textAnchor="middle" fontSize="14" fontFamily="JetBrains Mono, monospace" fontWeight="700" fill={rose}>
                3 × 4 = 12 custom wires
              </text>
            </motion.g>
          )}

          {/* Left: 3 AI Apps */}
          {AI_APPS.map((app) => (
            <g key={app.name} transform={`translate(45, ${app.y - 22})`}>
              <rect width="170" height="44" rx="13" fill={card} stroke={stroke} strokeWidth="1.8" />
              <text x="85" y="27" textAnchor="middle" fontSize="15" fontFamily="Plus Jakarta Sans, Inter, sans-serif" fontWeight="600" fill={ink}>
                {app.name}
              </text>
            </g>
          ))}

          {/* Right: 4 Tools */}
          {TOOLS.map((tool) => (
            <g key={tool.name} transform={`translate(705, ${tool.y - 20})`}>
              <rect width="170" height="40" rx="13" fill={card} stroke={stroke} strokeWidth="1.8" />
              <text x="85" y="25" textAnchor="middle" fontSize="14.5" fontFamily="Plus Jakarta Sans, Inter, sans-serif" fontWeight="600" fill={ink}>
                {tool.name}
              </text>
            </g>
          ))}
        </svg>

        <div className="mt-4 rounded-2xl border border-zinc-900/6 dark:border-white/8 bg-white dark:bg-[#122222] px-6 py-3.5 text-center text-sm sm:text-[15px] text-zinc-700 dark:text-zinc-300">
          {withMcp
            ? 'Build an MCP server once — like a USB-C cable, it instantly works with Claude, Cursor, Copilot, and any future AI app.'
            : 'Without a standard protocol, adding one new tool meant rewriting custom plugins for every AI assistant.'}
        </div>
      </div>
    </div>
  );
}
