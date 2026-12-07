import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  Bot,
  CheckCircle2,
  Database,
  GitBranch,
  Play,
  Plug,
  Sparkles,
} from 'lucide-react';

type ServerKey = 'github' | 'postgres' | 'oneuptime';
type PulsePhase = 'idle' | 'request' | 'processing' | 'response' | 'done';

interface HeroServerSpec {
  id: ServerKey;
  name: string;
  transport: string;
  toolName: string;
  argsPreview: string;
  requestJson: string;
  responseJson: string;
  summary: string;
  color: string;
}

const SERVERS: HeroServerSpec[] = [
  {
    id: 'github',
    name: 'GitHub',
    transport: 'stdio / HTTP',
    toolName: 'list_recent_deploys',
    argsPreview: '{ "repo": "checkout-svc" }',
    requestJson: `{"jsonrpc":"2.0","id":7,"method":"tools/call","params":{"name":"list_recent_deploys","arguments":{"repo":"checkout-svc"}}}`,
    responseJson: `{"jsonrpc":"2.0","id":7,"result":{"content":[{"type":"text","text":"v2.14.3 deployed 6m ago by ci-bot (commit a91f3c)"}]}}`,
    summary: 'Found deploy v2.14.3 (6m ago)',
    color: '#6366f1',
  },
  {
    id: 'postgres',
    name: 'Postgres',
    transport: 'stdio',
    toolName: 'inspect_connections',
    argsPreview: '{ "db": "orders_prod" }',
    requestJson: `{"jsonrpc":"2.0","id":8,"method":"tools/call","params":{"name":"inspect_connections","arguments":{"db":"orders_prod"}}}`,
    responseJson: `{"jsonrpc":"2.0","id":8,"result":{"content":[{"type":"text","text":"active=20/20 (100% pool used), 14 queries waiting"}]}}`,
    summary: 'Pool saturated: 20/20 active connections',
    color: '#0284c7',
  },
  {
    id: 'oneuptime',
    name: 'OneUptime MCP',
    transport: 'Streamable HTTP',
    toolName: 'list_incidents',
    argsPreview: '{ "state": "active" }',
    requestJson: `{"jsonrpc":"2.0","id":9,"method":"tools/call","params":{"name":"list_incidents","arguments":{"state":"active"}}}`,
    responseJson: `{"jsonrpc":"2.0","id":9,"result":{"content":[{"type":"text","text":"INC-8492 [SEV-1] Checkout 500s · Error rate 18.4%"}]}}`,
    summary: 'INC-8492 [SEV-1] Checkout 500s (18.4% errors)',
    color: '#0d9488',
  },
];

export function McpHeroVisual() {
  const [selectedServer, setSelectedServer] = useState<ServerKey>('oneuptime');
  const [phase, setPhase] = useState<PulsePhase>('done');
  const [callCount, setCallCount] = useState(1);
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

  const triggerCall = (serverId: ServerKey) => {
    clearTimers();
    setSelectedServer(serverId);
    setPhase('request');
    setCallCount((c) => c + 1);

    const t1 = window.setTimeout(() => setPhase('processing'), 520);
    const t2 = window.setTimeout(() => setPhase('response'), 1040);
    const t3 = window.setTimeout(() => setPhase('done'), 1620);
    timersRef.current = [t1, t2, t3];
  };

  const activeSpec = SERVERS.find((s) => s.id === selectedServer) ?? SERVERS[2];
  const isAnimating = phase === 'request' || phase === 'processing' || phase === 'response';

  const getServerIcon = (id: ServerKey) => {
    switch (id) {
      case 'github':
        return GitBranch;
      case 'postgres':
        return Database;
      case 'oneuptime':
        return Activity;
    }
  };

  const getServerX = (id: ServerKey) => {
    if (id === 'github') return 72;
    if (id === 'postgres') return 210;
    return 348;
  };

  const activeX = getServerX(selectedServer);

  return (
    <div className="relative overflow-hidden rounded-2xl border border-zinc-200/90 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 shadow-[0_18px_50px_rgba(13,148,136,0.12)] dark:shadow-[0_20px_60px_rgba(0,0,0,0.55)]">
      {/* Window Header */}
      <div className="flex items-center justify-between border-b border-zinc-200/80 dark:border-slate-800 bg-zinc-50/90 dark:bg-slate-950/70 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-teal-500 animate-pulse" />
          <span className="font-mono text-[11px] font-bold text-slate-700 dark:text-slate-200">
            LIVE MCP PROTOCOL HUB
          </span>
        </div>
        <span className="font-mono text-[10.5px] rounded-md bg-teal-500/12 text-teal-700 dark:text-teal-300 px-2 py-0.5 font-semibold">
          JSON-RPC 2.0
        </span>
      </div>

      {/* Interactive Topology Canvas */}
      <div className="bg-dot-grid p-4 sm:p-5">
        {/* Top Node: AI Host */}
        <div className="flex justify-center">
          <div
            className={`relative flex items-center gap-3 rounded-xl border px-4 py-2.5 transition-all ${
              phase === 'request' || phase === 'done'
                ? 'border-teal-500/60 bg-white dark:bg-slate-900 shadow-[0_0_24px_rgba(20,184,166,0.18)]'
                : 'border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-900'
            }`}
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-teal-500 to-cyan-500 text-white shadow-sm">
              <Bot className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-extrabold text-slate-900 dark:text-white">
                  AI Host
                </span>
                <span className="rounded bg-zinc-100 dark:bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-slate-600 dark:text-slate-300">
                  Claude / Cursor
                </span>
              </div>
              <div className="font-mono text-[10.5px] text-slate-500 dark:text-slate-400">
                3 MCP Clients · 1 universal protocol
              </div>
            </div>
          </div>
        </div>

        {/* SVG Protocol Bus + Animated Request/Response Pulses */}
        <div className="relative my-1">
          <svg
            viewBox="0 0 420 112"
            className="w-full h-24 sm:h-28 overflow-visible"
            aria-label="MCP protocol bus connecting AI Host to GitHub, Postgres, and OneUptime MCP servers"
          >
            <defs>
              <linearGradient id="mcpBusGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#0d9488" />
                <stop offset="50%" stopColor="#06b6d4" />
                <stop offset="100%" stopColor="#2dd4bf" />
              </linearGradient>
              <filter id="mcpGlow" x="-30%" y="-30%" width="160%" height="160%">
                <feGaussianBlur stdDeviation="3.5" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {/* Vertical trunk from Host to MCP Bus */}
            <line
              x1="210"
              y1="2"
              x2="210"
              y2="46"
              stroke="url(#mcpBusGrad)"
              strokeWidth="2.5"
              strokeDasharray="5 4"
              className="animate-dash-flow"
            />

            {/* Branch lines from MCP Bus to each Server */}
            {SERVERS.map((srv) => {
              const sx = getServerX(srv.id);
              const isSelected = srv.id === selectedServer;
              return (
                <g key={srv.id}>
                  <path
                    d={`M 210 56 L ${sx} 56 L ${sx} 108`}
                    fill="none"
                    stroke={isSelected ? 'url(#mcpBusGrad)' : 'currentColor'}
                    className={
                      isSelected
                        ? 'animate-dash-flow'
                        : 'text-zinc-300 dark:text-slate-700'
                    }
                    strokeWidth={isSelected ? 2.6 : 1.5}
                    strokeDasharray={isSelected ? '5 4' : '4 4'}
                  />
                </g>
              );
            })}

            {/* Glowing Horizontal MCP Protocol Bus Pill */}
            <rect
              x="36"
              y="42"
              width="348"
              height="28"
              rx="14"
              className="fill-white dark:fill-slate-950"
              stroke="url(#mcpBusGrad)"
              strokeWidth="1.8"
              filter="url(#mcpGlow)"
            />
            <text
              x="210"
              y="60"
              textAnchor="middle"
              className="fill-teal-700 dark:fill-teal-300 font-mono text-[10.5px] font-bold tracking-wider"
            >
              MCP PROTOCOL BUS · USB-C FOR AI
            </text>

            {/* Animated Request Packet Orb (Host -> Bus -> Server) */}
            {phase === 'request' && (
              <motion.circle
                key={`req-${callCount}`}
                r="5.5"
                fill="#14b8a6"
                filter="url(#mcpGlow)"
                initial={{ cx: 210, cy: 6, opacity: 1 }}
                animate={{
                  cx: [210, 210, activeX, activeX],
                  cy: [6, 56, 56, 106],
                  opacity: [1, 1, 1, 0.9],
                }}
                transition={{ duration: 0.5, ease: 'easeInOut' }}
              />
            )}

            {/* Animated Response Packet Orb (Server -> Bus -> Host) */}
            {phase === 'response' && (
              <motion.circle
                key={`res-${callCount}`}
                r="5.5"
                fill="#10b981"
                filter="url(#mcpGlow)"
                initial={{ cx: activeX, cy: 106, opacity: 1 }}
                animate={{
                  cx: [activeX, activeX, 210, 210],
                  cy: [106, 56, 56, 6],
                  opacity: [1, 1, 1, 0.9],
                }}
                transition={{ duration: 0.52, ease: 'easeInOut' }}
              />
            )}
          </svg>
        </div>

        {/* Bottom Row: 3 Connected MCP Servers */}
        <div className="grid grid-cols-3 gap-2">
          {SERVERS.map((srv) => {
            const Icon = getServerIcon(srv.id);
            const active = srv.id === selectedServer;
            const pulsing = active && phase === 'processing';
            return (
              <button
                key={srv.id}
                type="button"
                onClick={() => triggerCall(srv.id)}
                className={`group relative rounded-xl border p-2.5 text-left transition-all cursor-pointer ${
                  active
                    ? 'border-teal-500/70 bg-teal-50/70 dark:bg-teal-950/30 shadow-sm'
                    : 'border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-teal-400/50'
                }`}
              >
                <div className="flex items-center justify-between gap-1 mb-1">
                  <div
                    className="flex h-6 w-6 items-center justify-center rounded-md"
                    style={{
                      backgroundColor: `${srv.color}1f`,
                      color: srv.color,
                    }}
                  >
                    <Icon className="h-3.5 w-3.5" />
                  </div>
                  <span
                    className={`h-2 w-2 rounded-full ${
                      pulsing
                        ? 'bg-amber-400 animate-ping'
                        : active
                          ? 'bg-emerald-500'
                          : 'bg-zinc-300 dark:bg-slate-700'
                    }`}
                  />
                </div>
                <div className="text-[11.5px] font-bold text-slate-900 dark:text-white leading-tight truncate">
                  {srv.name}
                </div>
                <div className="font-mono text-[9.5px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                  {srv.toolName}
                </div>
              </button>
            );
          })}
        </div>

        {/* Primary CTA Button inside Hero Visual */}
        <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => triggerCall('oneuptime')}
            disabled={isAnimating}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-teal-600 to-cyan-600 hover:from-teal-500 hover:to-cyan-500 disabled:opacity-70 px-3.5 py-2 text-xs font-bold text-white shadow-md transition cursor-pointer"
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            <span>
              Call Tool: <code className="font-mono">list_incidents</code>
            </span>
          </button>
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
            <Plug className="h-3 w-3 text-teal-500" />
            Click any server to test
          </span>
        </div>

        {/* Live Wire Frame Readout */}
        <div className="mt-3 rounded-xl border border-slate-800 bg-[#0d1117] p-3 text-slate-100">
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-teal-400">
              {phase === 'request'
                ? '→ tools/call (Request)'
                : phase === 'processing'
                  ? `⚙ Executing on ${activeSpec.name}...`
                  : phase === 'response'
                    ? '← JSON-RPC Result (Streaming back)'
                    : `✓ ${activeSpec.name} · ${activeSpec.toolName}`}
            </span>
            <span className="font-mono text-[10px] text-slate-400">
              {activeSpec.transport}
            </span>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={`${selectedServer}-${phase === 'request' || phase === 'processing' ? 'req' : 'res'}`}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18 }}
              className="font-mono text-[11px] leading-relaxed text-slate-300 overflow-x-auto whitespace-nowrap"
            >
              {phase === 'request' || phase === 'processing'
                ? activeSpec.requestJson
                : activeSpec.responseJson}
            </motion.div>
          </AnimatePresence>

          {phase === 'done' && (
            <div className="mt-2 pt-2 border-t border-slate-800 flex items-center gap-1.5 text-[11px] text-emerald-400 font-medium">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{activeSpec.summary}</span>
              <Sparkles className="h-3 w-3 ml-auto shrink-0 text-teal-400" />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
