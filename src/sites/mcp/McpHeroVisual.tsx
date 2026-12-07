import { useState } from 'react';
import { useTheme } from '../../utils/theme';

interface ToolServer {
  id: string;
  name: string;
  action: string;
  reply: string;
  y: number;
}

const TOOLS: ToolServer[] = [
  {
    id: 'github',
    name: 'GitHub',
    action: 'get_pull_request(482)',
    reply: 'PR #482 lowered pool_size from 100 to 10 in db.ts (merged 12m ago).',
    y: 44,
  },
  {
    id: 'postgres',
    name: 'PostgreSQL',
    action: 'query_slow_locks()',
    reply: 'Found 42 waiting queries blocked on table orders since 14:02 UTC.',
    y: 112,
  },
  {
    id: 'oneuptime',
    name: 'OneUptime',
    action: 'list_active_incidents()',
    reply: 'Incident #918: Checkout p99 latency > 2s in eu-west-1 (Investigating).',
    y: 180,
  },
  {
    id: 'slack',
    name: 'Slack',
    action: 'post_incident_update()',
    reply: 'Posted root-cause summary and rollback PR link to #incidents.',
    y: 248,
  },
];

export function McpHeroVisual() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const [selectedId, setSelectedId] = useState<string>('oneuptime');
  const [pulseCount, setPulseCount] = useState(0);

  const selected = TOOLS.find((t) => t.id === selectedId) ?? TOOLS[0];
  const accent = isDark ? '#2dd4bf' : '#0d9488';

  const pickTool = (id: string) => {
    setSelectedId(id);
    setPulseCount((c) => c + 1);
  };

  return (
    <div className="bg-white dark:bg-[#151821]">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-200/75 dark:border-zinc-800/80 px-6 sm:px-9 py-5">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="h-2 w-2 rounded-full bg-teal-500" />
            <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-zinc-400">
              The USB-C Port for AI
            </span>
          </div>
          <h2 className="font-display text-lg sm:text-xl font-semibold text-zinc-950 dark:text-white">
            One standard protocol connects any AI app to any tool
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {TOOLS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => pickTool(t.id)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition cursor-pointer ${
                t.id === selectedId
                  ? 'bg-zinc-950 dark:bg-white text-white dark:text-zinc-950'
                  : 'border border-zinc-200/90 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-300 hover:border-zinc-400'
              }`}
            >
              {t.name}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-dot-grid px-4 py-8 sm:px-10 sm:py-10">
        <div className="w-full overflow-x-auto no-scrollbar">
          <svg viewBox="0 0 920 292" className="w-full min-w-[640px] h-auto select-none">
            {/* AI App → MCP Universal Cable */}
            <line
              x1="215"
              y1="146"
              x2="390"
              y2="146"
              stroke={accent}
              strokeWidth="4"
              strokeDasharray="8 6"
              className="animate-dash-flow"
            />

            {/* MCP Hub → Each Tool Server */}
            {TOOLS.map((tool) => {
              const isCur = tool.id === selectedId;
              const d = `M 530 146 C 600 146, 610 ${tool.y}, 685 ${tool.y}`;
              return (
                <path
                  key={`${tool.id}-${pulseCount}`}
                  d={d}
                  fill="none"
                  stroke={isCur ? accent : isDark ? '#27272a' : '#d4d4d8'}
                  strokeWidth={isCur ? 3.5 : 2}
                  strokeDasharray={isCur ? '8 6' : undefined}
                  className={isCur ? 'animate-dash-flow' : undefined}
                />
              );
            })}

            {/* Left Node: AI Assistant */}
            <g transform="translate(25, 94)">
              <rect
                width="190"
                height="104"
                rx="22"
                fill={isDark ? '#151821' : '#ffffff'}
                stroke={isDark ? '#3f3f46' : '#d4d4d8'}
                strokeWidth="2"
              />
              <text
                x="95"
                y="46"
                textAnchor="middle"
                fontSize="17"
                fontFamily="Inter, sans-serif"
                fontWeight="700"
                fill={isDark ? '#ffffff' : '#111113'}
              >
                AI Assistant
              </text>
              <text
                x="95"
                y="72"
                textAnchor="middle"
                fontSize="12.5"
                fontFamily="JetBrains Mono, monospace"
                fill="#71717a"
              >
                Claude · Cursor · IDE
              </text>
            </g>

            {/* Center Node: MCP Standard Port */}
            <g transform="translate(390, 96)">
              <rect
                width="140"
                height="100"
                rx="24"
                fill={isDark ? 'rgba(45,212,191,0.14)' : '#f0fdfa'}
                stroke={accent}
                strokeWidth="3"
              />
              <text
                x="70"
                y="46"
                textAnchor="middle"
                fontSize="20"
                fontFamily="Inter, sans-serif"
                fontWeight="800"
                fill={accent}
              >
                MCP
              </text>
              <text
                x="70"
                y="70"
                textAnchor="middle"
                fontSize="11.5"
                fontFamily="JetBrains Mono, monospace"
                fill={isDark ? '#99f6e4' : '#0f766e'}
              >
                JSON-RPC 2.0
              </text>
            </g>

            {/* Right Nodes: 4 Clickable MCP Servers */}
            {TOOLS.map((tool) => {
              const isCur = tool.id === selectedId;
              return (
                <g
                  key={tool.id}
                  transform={`translate(685, ${tool.y - 24})`}
                  onClick={() => pickTool(tool.id)}
                  className="cursor-pointer"
                >
                  <rect
                    width="205"
                    height="48"
                    rx="14"
                    fill={isDark ? '#151821' : '#ffffff'}
                    stroke={isCur ? accent : isDark ? '#3f3f46' : '#d4d4d8'}
                    strokeWidth={isCur ? 2.5 : 1.5}
                  />
                  <circle
                    cx="24"
                    cy="24"
                    r="5"
                    fill={isCur ? accent : '#a1a1aa'}
                  />
                  <text
                    x="42"
                    y="29"
                    fontSize="15"
                    fontFamily="Inter, sans-serif"
                    fontWeight={isCur ? '700' : '600'}
                    fill={isDark ? '#ffffff' : '#111113'}
                  >
                    {tool.name}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Clean Tool Call & Reply Readout */}
        <div
          dir="ltr"
          className="mt-5 rounded-2xl border border-zinc-200/85 dark:border-zinc-800 bg-white dark:bg-[#151821] px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <p className="text-[14.5px] text-zinc-700 dark:text-zinc-300">
            <strong className="text-zinc-950 dark:text-white mr-2">{`${selected.name} replied:`}</strong>
            <span>{selected.reply}</span>
          </p>
          <code className="rounded-lg bg-teal-50 dark:bg-teal-500/12 px-3 py-1 font-mono text-xs font-semibold text-teal-700 dark:text-teal-300 shrink-0">
            {selected.action}
          </code>
        </div>
      </div>
    </div>
  );
}
