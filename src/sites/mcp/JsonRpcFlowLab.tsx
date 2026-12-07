import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Bot,
  CheckCircle2,
  Pause,
  Play,
  Plug,
  Server,
  SkipBack,
  SkipForward,
  User,
} from 'lucide-react';
import { InteractiveLab } from '../../components/LearningBlocks';

type ActorIndex = 0 | 1 | 2 | 3;

interface FlowStep {
  id: number;
  shortLabel: string;
  title: string;
  phase: 'Handshake' | 'Discovery' | 'Execution' | 'Synthesis';
  from: ActorIndex;
  to: ActorIndex;
  bidirectional?: boolean;
  messageKind: 'Request / Response' | 'Notification (No ID)' | 'Host Inference' | 'User Prompt';
  summary: string;
  protocolTip: string;
  requestPayload: string;
  responsePayload?: string;
}

const ACTORS = [
  {
    name: 'User',
    role: 'Human / Engineer',
    icon: User,
    accent: 'text-sky-600 dark:text-sky-400',
    bg: 'bg-sky-500/12 border-sky-500/30',
  },
  {
    name: 'Host / LLM',
    role: 'Claude · Cursor · App',
    icon: Bot,
    accent: 'text-violet-600 dark:text-violet-400',
    bg: 'bg-violet-500/12 border-violet-500/30',
  },
  {
    name: 'MCP Client',
    role: '1:1 Protocol Connector',
    icon: Plug,
    accent: 'text-teal-600 dark:text-teal-400',
    bg: 'bg-teal-500/12 border-teal-500/30',
  },
  {
    name: 'MCP Server',
    role: 'OneUptime / Tool Process',
    icon: Server,
    accent: 'text-emerald-600 dark:text-emerald-400',
    bg: 'bg-emerald-500/12 border-emerald-500/30',
  },
] as const;

const FLOW_STEPS: FlowStep[] = [
  {
    id: 1,
    shortLabel: '1. initialize',
    title: 'Capability Handshake (initialize)',
    phase: 'Handshake',
    from: 2,
    to: 3,
    bidirectional: true,
    messageKind: 'Request / Response',
    summary:
      'Before anything else happens, the MCP Client introduces itself to the MCP Server, negotiates the protocolVersion, and exchanges supported capabilities (tools, resources, prompts, sampling).',
    protocolTip:
      'Because this is a JSON-RPC request expecting a reply, it carries `"id": 1`. The server replies with the matching `"id": 1`.',
    requestPayload: `{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "initialize",
  "params": {
    "protocolVersion": "2025-03-26",
    "capabilities": { "roots": { "listChanged": true } },
    "clientInfo": { "name": "cursor-ide", "version": "1.2.0" }
  }
}`,
    responsePayload: `{
  "jsonrpc": "2.0",
  "id": 1,
  "result": {
    "protocolVersion": "2025-03-26",
    "capabilities": { "tools": { "listChanged": true }, "resources": {} },
    "serverInfo": { "name": "oneuptime-mcp", "version": "2.4.0" }
  }
}`,
  },
  {
    id: 2,
    shortLabel: '2. initialized',
    title: 'Client Ready Signal (notifications/initialized)',
    phase: 'Handshake',
    from: 2,
    to: 3,
    messageKind: 'Notification (No ID)',
    summary:
      'Once the client accepts the server’s protocol version and capabilities, it fires a one-way JSON-RPC notification signaling that the session is live and ready for normal traffic.',
    protocolTip:
      'Notice there is NO `"id"` field! In JSON-RPC 2.0, omitting `"id"` marks a message as a Notification — the receiver MUST NOT send a response.',
    requestPayload: `{
  "jsonrpc": "2.0",
  "method": "notifications/initialized"
}`,
  },
  {
    id: 3,
    shortLabel: '3. tools/list',
    title: 'Discover Available Tools (tools/list)',
    phase: 'Discovery',
    from: 2,
    to: 3,
    bidirectional: true,
    messageKind: 'Request / Response',
    summary:
      'The client asks the server for its catalog of tools. Each tool comes back with a human-readable description and a strict JSON Schema (`inputSchema`) describing its parameters.',
    protocolTip:
      'The Host passes these tool names, descriptions, and JSON Schemas into the LLM’s system context so the model knows what it can call.',
    requestPayload: `{
  "jsonrpc": "2.0",
  "id": 2,
  "method": "tools/list",
  "params": {}
}`,
    responsePayload: `{
  "jsonrpc": "2.0",
  "id": 2,
  "result": {
    "tools": [
      {
        "name": "list_incidents",
        "description": "List active or resolved production incidents.",
        "inputSchema": {
          "type": "object",
          "properties": {
            "state": { "type": "string", "enum": ["active", "resolved"] },
            "severity": { "type": "string", "enum": ["SEV-1", "SEV-2"] }
          },
          "required": ["state"]
        }
      }
    ]
  }
}`,
  },
  {
    id: 4,
    shortLabel: '4. LLM decides',
    title: 'User Asks & LLM Selects a Tool',
    phase: 'Execution',
    from: 0,
    to: 1,
    messageKind: 'Host Inference',
    summary:
      'The user asks: "Are any SEV-1 incidents open right now?" The LLM reads the prompt + discovered MCP tool catalog and decides it should call `list_incidents({ state: "active", severity: "SEV-1" })`.',
    protocolTip:
      'Crucial mental model: The LLM itself NEVER touches your network or database. It only outputs structured JSON intent to the Host, which decides whether to execute it.',
    requestPayload: `// User → Host Prompt
"Are any SEV-1 incidents open right now?"

// LLM Structured Tool-Use Decision (Internal to Host)
{
  "type": "tool_use",
  "tool_name": "list_incidents",
  "arguments": { "state": "active", "severity": "SEV-1" }
}`,
  },
  {
    id: 5,
    shortLabel: '5. tools/call',
    title: 'Client Executes Tool Call (tools/call)',
    phase: 'Execution',
    from: 2,
    to: 3,
    messageKind: 'Request / Response',
    summary:
      'After checking user permissions/approval policies, the Host instructs its MCP Client to send a standardized `tools/call` JSON-RPC request over the transport to the MCP Server.',
    protocolTip:
      'Every MCP host sends this exact same `tools/call` wire format — whether it is Claude Desktop, Cursor, VS Code, or your custom Python agent.',
    requestPayload: `{
  "jsonrpc": "2.0",
  "id": 3,
  "method": "tools/call",
  "params": {
    "name": "list_incidents",
    "arguments": {
      "state": "active",
      "severity": "SEV-1"
    }
  }
}`,
  },
  {
    id: 6,
    shortLabel: '6. Tool result',
    title: 'Server Returns Structured Tool Result',
    phase: 'Execution',
    from: 3,
    to: 2,
    messageKind: 'Request / Response',
    summary:
      'The MCP Server queries the real upstream API (OneUptime), formats the data cleanly into MCP `content` blocks, sets `isError: false`, and returns the JSON-RPC response matching `"id": 3`.',
    protocolTip:
      'Domain errors (like "incident ID not found") return `isError: true` inside `result` so the LLM can self-correct, rather than crashing the JSON-RPC transport.',
    requestPayload: `{
  "jsonrpc": "2.0",
  "id": 3,
  "result": {
    "isError": false,
    "content": [
      {
        "type": "text",
        "text": "1 active SEV-1 incident:\\n- INC-8492: Checkout API 500 spike (started 6m ago, error rate 18.4%, owner: payments-oncall)"
      }
    ]
  }
}`,
  },
  {
    id: 7,
    shortLabel: '7. Grounded answer',
    title: 'LLM Synthesizes Final Grounded Answer',
    phase: 'Synthesis',
    from: 1,
    to: 0,
    messageKind: 'Host Inference',
    summary:
      'The Host feeds the MCP tool result back into the LLM context window. The model now writes a factual, grounded answer citing real live production state instead of hallucinating.',
    protocolTip:
      'Because the entire lifecycle used standard MCP frames, you can swap the server, swap the LLM, or add 5 more servers without rewriting a single line of integration logic.',
    requestPayload: `// Host / LLM → User Final Response
"Yes — there is 1 active SEV-1 incident right now:

• INC-8492: Checkout API 500 spike
• Started: 6 minutes ago (18.4% error rate)
• Assigned team: payments-oncall

Would you like me to inspect the OpenTelemetry traces for checkout-svc?"`,
  },
];

const LANE_X = [100, 290, 480, 670];

export function JsonRpcFlowLab() {
  const [stepIdx, setStepIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);

  const step = FLOW_STEPS[stepIdx];

  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setInterval(() => {
      setStepIdx((prev) => {
        if (prev >= FLOW_STEPS.length - 1) {
          setIsPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 2600);
    return () => window.clearInterval(timer);
  }, [isPlaying]);

  const handleReset = () => {
    setIsPlaying(false);
    setStepIdx(0);
  };

  const handleTogglePlay = () => {
    if (stepIdx >= FLOW_STEPS.length - 1) {
      setStepIdx(0);
      setIsPlaying(true);
    } else {
      setIsPlaying((p) => !p);
    }
  };

  const fromX = LANE_X[step.from];
  const toX = LANE_X[step.to];
  const isRightward = toX > fromX;

  return (
    <InteractiveLab
      title="Live JSON-RPC 2.0 Handshake & Tool-Call Animator"
      subtitle="Step through all 7 protocol frames from initial capability negotiation to the final grounded LLM answer."
      badge="Lab 02 · Protocol Flow"
      onReset={handleReset}
      controls={
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setIsPlaying(false);
              setStepIdx((s) => Math.max(0, s - 1));
            }}
            disabled={stepIdx === 0}
            aria-label="Previous step"
            className="inline-flex items-center justify-center rounded-lg border border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-1.5 text-slate-600 dark:text-slate-300 hover:bg-zinc-100 dark:hover:bg-slate-700 disabled:opacity-40 cursor-pointer"
          >
            <SkipBack className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={handleTogglePlay}
            className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 hover:bg-teal-500 px-3 py-1.5 text-xs font-bold text-white shadow-xs transition cursor-pointer"
          >
            {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5 fill-current" />}
            {isPlaying ? 'Pause' : stepIdx === FLOW_STEPS.length - 1 ? 'Replay' : 'Auto-Play'}
          </button>
          <button
            type="button"
            onClick={() => {
              setIsPlaying(false);
              setStepIdx((s) => Math.min(FLOW_STEPS.length - 1, s + 1));
            }}
            disabled={stepIdx === FLOW_STEPS.length - 1}
            aria-label="Next step"
            className="inline-flex items-center justify-center rounded-lg border border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-1.5 text-slate-600 dark:text-slate-300 hover:bg-zinc-100 dark:hover:bg-slate-700 disabled:opacity-40 cursor-pointer"
          >
            <SkipForward className="h-3.5 w-3.5" />
          </button>
        </div>
      }
    >
      {/* Step Selector Pills */}
      <div className="flex flex-wrap gap-1.5 mb-5">
        {FLOW_STEPS.map((s, idx) => {
          const active = idx === stepIdx;
          const completed = idx < stepIdx;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => {
                setIsPlaying(false);
                setStepIdx(idx);
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 font-mono text-[11px] font-semibold transition cursor-pointer ${
                active
                  ? 'border-teal-500 bg-teal-500/15 text-teal-700 dark:text-teal-300 shadow-xs'
                  : completed
                    ? 'border-emerald-500/30 bg-emerald-500/8 text-emerald-700 dark:text-emerald-300'
                    : 'border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-500 dark:text-slate-400 hover:border-zinc-300 dark:hover:border-slate-700'
              }`}
            >
              {completed && <CheckCircle2 className="h-3 w-3 shrink-0" />}
              <span>{s.shortLabel}</span>
            </button>
          );
        })}
      </div>

      {/* Visual 4-Lane Sequence Diagram */}
      <div className="overflow-x-auto rounded-xl border border-zinc-200/90 dark:border-slate-800 bg-white/95 dark:bg-slate-950/75 p-4">
        <div className="min-w-[620px]">
          {/* Actor Cards Header */}
          <div className="grid grid-cols-4 gap-3 mb-2">
            {ACTORS.map((actor, idx) => {
              const Icon = actor.icon;
              const isInvolved = step.from === idx || step.to === idx;
              return (
                <div
                  key={actor.name}
                  className={`flex items-center gap-2.5 rounded-xl border p-2.5 transition-all ${
                    isInvolved
                      ? `${actor.bg} ring-2 ring-teal-500/25 shadow-xs`
                      : 'border-zinc-200 dark:border-slate-800 bg-zinc-50/70 dark:bg-slate-900/60 opacity-75'
                  }`}
                >
                  <div
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white dark:bg-slate-900 border border-zinc-200/80 dark:border-slate-800 ${actor.accent}`}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                      {actor.name}
                    </div>
                    <div className="font-mono text-[9.5px] text-slate-500 dark:text-slate-400 truncate">
                      {actor.role}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Animated SVG Swimlane Arrows */}
          <svg
            viewBox="0 0 770 148"
            className="w-full h-36 overflow-visible"
            aria-label={`Sequence step ${step.id}: ${step.title}`}
          >
            <defs>
              <linearGradient id="rpcArrowGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#0d9488" />
                <stop offset="100%" stopColor="#06b6d4" />
              </linearGradient>
              <marker
                id="arrowHeadRight"
                markerWidth="8"
                markerHeight="8"
                refX="7"
                refY="4"
                orient="auto"
              >
                <path d="M0,0 L8,4 L0,8 Z" fill="#14b8a6" />
              </marker>
              <marker
                id="arrowHeadReturn"
                markerWidth="8"
                markerHeight="8"
                refX="7"
                refY="4"
                orient="auto"
              >
                <path d="M0,0 L8,4 L0,8 Z" fill="#10b981" />
              </marker>
            </defs>

            {/* Vertical lifelines */}
            {LANE_X.map((lx, idx) => (
              <line
                key={lx}
                x1={lx}
                y1="4"
                x2={lx}
                y2="142"
                stroke="currentColor"
                className={
                  step.from === idx || step.to === idx
                    ? 'text-teal-500/50'
                    : 'text-zinc-200 dark:text-slate-800'
                }
                strokeWidth="2"
                strokeDasharray="5 5"
              />
            ))}

            {/* Subtle host-to-client internal handoff cue on steps 4 & 6 */}
            {step.id === 4 && (
              <line
                x1={LANE_X[1]}
                y1="108"
                x2={LANE_X[2]}
                y2="108"
                stroke="#8b5cf6"
                strokeWidth="1.5"
                strokeDasharray="3 3"
                opacity="0.7"
              />
            )}

            {/* Primary Animated Message Arrow */}
            <motion.line
              key={`primary-line-${step.id}`}
              x1={fromX}
              y1="52"
              x2={toX}
              y2="52"
              stroke="#14b8a6"
              strokeWidth="2.8"
              markerEnd="url(#arrowHeadRight)"
              initial={{ pathLength: 0, opacity: 0.2 }}
              animate={{ pathLength: 1, opacity: 1 }}
              transition={{ duration: 0.45, ease: 'easeOut' }}
            />

            {/* Primary Traveling Packet Orb */}
            <motion.circle
              key={`primary-orb-${step.id}`}
              cy="52"
              r="6"
              fill="#14b8a6"
              initial={{ cx: fromX, opacity: 1 }}
              animate={{ cx: toX, opacity: [1, 1, 0.85] }}
              transition={{ duration: 0.75, ease: 'easeInOut' }}
            />

            {/* Label Pill on Primary Arrow */}
            <g transform={`translate(${(fromX + toX) / 2}, 26)`}>
              <rect
                x="-102"
                y="-14"
                width="204"
                height="24"
                rx="12"
                className="fill-teal-50 dark:fill-teal-950/90 stroke-teal-500/60"
                strokeWidth="1.2"
              />
              <text
                x="0"
                y="2"
                textAnchor="middle"
                className="fill-teal-700 dark:fill-teal-300 font-mono text-[10.5px] font-bold"
              >
                {isRightward ? '→ ' : '← '}
                {step.shortLabel}
              </text>
            </g>

            {/* Bidirectional Return Arrow for Request/Response steps */}
            {step.bidirectional && (
              <>
                <motion.line
                  key={`return-line-${step.id}`}
                  x1={toX}
                  y1="106"
                  x2={fromX}
                  y2="106"
                  stroke="#10b981"
                  strokeWidth="2.4"
                  strokeDasharray="6 4"
                  markerEnd="url(#arrowHeadReturn)"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.48, duration: 0.35 }}
                />
                <motion.circle
                  key={`return-orb-${step.id}`}
                  cy="106"
                  r="5.5"
                  fill="#10b981"
                  initial={{ cx: toX, opacity: 0 }}
                  animate={{ cx: fromX, opacity: [0, 1, 1] }}
                  transition={{ delay: 0.52, duration: 0.72, ease: 'easeInOut' }}
                />
                <g transform={`translate(${(fromX + toX) / 2}, 130)`}>
                  <rect
                    x="-92"
                    y="-12"
                    width="184"
                    height="22"
                    rx="11"
                    className="fill-emerald-50 dark:fill-emerald-950/90 stroke-emerald-500/50"
                    strokeWidth="1.2"
                  />
                  <text
                    x="0"
                    y="3"
                    textAnchor="middle"
                    className="fill-emerald-700 dark:fill-emerald-300 font-mono text-[10px] font-bold"
                  >
                    ← JSON-RPC Result (id: {step.id === 1 ? 1 : 2})
                  </text>
                </g>
              </>
            )}
          </svg>
        </div>
      </div>

      {/* Step Explanation + Exact JSON-RPC 2.0 Payload Panel */}
      <AnimatePresence mode="wait">
        <motion.div
          key={step.id}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.2 }}
          className="mt-4 grid grid-cols-1 lg:grid-cols-12 gap-4"
        >
          {/* Narrative Explanation */}
          <div className="lg:col-span-5 flex flex-col justify-between rounded-xl border border-zinc-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <span className="rounded-md bg-teal-500/12 px-2 py-0.5 font-mono text-[10.5px] font-bold uppercase text-teal-700 dark:text-teal-300">
                  Phase: {step.phase}
                </span>
                <span className="rounded-md bg-zinc-100 dark:bg-slate-800 px-2 py-0.5 font-mono text-[10.5px] font-medium text-slate-600 dark:text-slate-300">
                  {step.messageKind}
                </span>
              </div>
              <h4 className="font-display text-base font-extrabold text-slate-900 dark:text-white">
                Step {step.id} of {FLOW_STEPS.length}: {step.title}
              </h4>
              <p className="mt-2 text-xs sm:text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {step.summary}
              </p>
            </div>

            <div className="mt-4 rounded-lg border border-teal-500/25 bg-teal-500/8 dark:bg-teal-950/30 p-3 text-xs leading-relaxed text-teal-900 dark:text-teal-200">
              <strong className="font-bold">Protocol detail: </strong>
              {step.protocolTip}
            </div>
          </div>

          {/* Exact Live Wire Payload */}
          <div className="lg:col-span-7 flex flex-col gap-3">
            <div className="rounded-xl border border-slate-800 bg-[#0d1117] overflow-hidden shadow-md">
              <div className="flex items-center justify-between border-b border-slate-800 bg-slate-900/90 px-3.5 py-2">
                <span className="font-mono text-[11px] font-bold text-teal-400">
                  {ACTORS[step.from].name} → {ACTORS[step.to].name}
                </span>
                <span className="font-mono text-[10px] text-slate-400">
                  {step.id === 4 || step.id === 7 ? 'Host Context' : 'JSON-RPC 2.0 Wire Frame'}
                </span>
              </div>
              <pre className="overflow-x-auto p-3.5 font-mono text-[11.5px] sm:text-[12px] leading-relaxed text-slate-200">
                <code>{step.requestPayload}</code>
              </pre>
            </div>

            {step.responsePayload && (
              <div className="rounded-xl border border-emerald-900/60 bg-[#0b1314] overflow-hidden shadow-md">
                <div className="flex items-center justify-between border-b border-emerald-900/50 bg-emerald-950/40 px-3.5 py-2">
                  <span className="font-mono text-[11px] font-bold text-emerald-400">
                    {ACTORS[step.to].name} → {ACTORS[step.from].name} (Response)
                  </span>
                  <span className="font-mono text-[10px] text-emerald-300/75">
                    HTTP 200 / stdout line
                  </span>
                </div>
                <pre className="overflow-x-auto p-3.5 font-mono text-[11.5px] sm:text-[12px] leading-relaxed text-emerald-100/90">
                  <code>{step.responsePayload}</code>
                </pre>
              </div>
            )}
          </div>
        </motion.div>
      </AnimatePresence>
    </InteractiveLab>
  );
}
