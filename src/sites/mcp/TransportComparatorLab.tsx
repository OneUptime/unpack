import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CheckCircle2,
  Cpu,
  Globe,
  Laptop,
  Lock,
  Play,
  Radio,
  Server,
  Terminal,
  Zap,
} from 'lucide-react';
import { InteractiveLab } from '../../components/LearningBlocks';

type TransportMode = 'stdio' | 'http';
type StreamStep = 'idle' | 'outbound' | 'progress1' | 'progress2' | 'final';

export function TransportComparatorLab() {
  const [mode, setMode] = useState<TransportMode>('stdio');
  const [enableSseStream, setEnableSseStream] = useState(true);
  const [step, setStep] = useState<StreamStep>('final');
  const [pulseCount, setPulseCount] = useState(1);
  const [eventLog, setEventLog] = useState<string[]>([
    'stdin  → {"jsonrpc":"2.0","id":4,"method":"tools/call","params":{"name":"query_schema"}}',
    'stderr ℹ [pg-mcp] Connected to localhost:5432 in 3ms',
    'stdout ← {"jsonrpc":"2.0","id":4,"result":{"content":[{"type":"text","text":"orders(id, total_cents, status)"}]}}',
  ]);
  const timersRef = useRef<number[]>([]);

  const clearTimers = () => {
    for (const id of timersRef.current) window.clearTimeout(id);
    timersRef.current = [];
  };

  useEffect(() => {
    return () => clearTimers();
  }, []);

  const runSimulation = (targetMode: TransportMode, withSse: boolean) => {
    clearTimers();
    setPulseCount((c) => c + 1);
    setStep('outbound');

    if (targetMode === 'stdio') {
      setEventLog([
        'stdin  → {"jsonrpc":"2.0","id":4,"method":"tools/call","params":{"name":"query_schema","arguments":{"table":"orders"}}}',
      ]);
      const t1 = window.setTimeout(() => {
        setStep('progress1');
        setEventLog((prev) => [
          ...prev,
          'stderr ℹ [pg-mcp] Executing PRAGMA/pg_catalog lookup (logged safely to stderr, never stdout!)',
        ]);
      }, 520);
      const t2 = window.setTimeout(() => {
        setStep('final');
        setEventLog((prev) => [
          ...prev,
          'stdout ← {"jsonrpc":"2.0","id":4,"result":{"content":[{"type":"text","text":"orders(id uuid, total_cents int, status text) · 1.2M rows"}]}}',
        ]);
      }, 1150);
      timersRef.current = [t1, t2];
    } else if (withSse) {
      setEventLog([
        'POST /mcp HTTP/1.1 | Authorization: Bearer eyJhbG... | Mcp-Session-Id: sess_9f2a4c',
        'Accept: application/json, text/event-stream',
      ]);
      const t1 = window.setTimeout(() => {
        setStep('progress1');
        setEventLog((prev) => [
          ...prev,
          'SSE id:101 ← data: {"jsonrpc":"2.0","method":"notifications/progress","params":{"progress":35,"total":100,"message":"Querying ClickHouse traces..."}}',
        ]);
      }, 550);
      const t2 = window.setTimeout(() => {
        setStep('progress2');
        setEventLog((prev) => [
          ...prev,
          'SSE id:102 ← data: {"jsonrpc":"2.0","method":"notifications/progress","params":{"progress":80,"total":100,"message":"Correlating checkout-svc error spans..."}}',
        ]);
      }, 1150);
      const t3 = window.setTimeout(() => {
        setStep('final');
        setEventLog((prev) => [
          ...prev,
          'SSE id:103 ← data: {"jsonrpc":"2.0","id":9,"result":{"content":[{"type":"text","text":"Found 142 failed traces (PGPoolExhausted)"}]}}',
        ]);
      }, 1780);
      timersRef.current = [t1, t2, t3];
    } else {
      setEventLog([
        'POST /mcp HTTP/1.1 | Authorization: Bearer eyJhbG... | Mcp-Session-Id: sess_9f2a4c',
        'Accept: application/json',
      ]);
      const t1 = window.setTimeout(() => {
        setStep('final');
        setEventLog((prev) => [
          ...prev,
          'HTTP/1.1 200 OK | Content-Type: application/json',
          'Body ← {"jsonrpc":"2.0","id":9,"result":{"content":[{"type":"text","text":"INC-8492 [SEV-1] Checkout 500s · Active"}]}}',
        ]);
      }, 720);
      timersRef.current = [t1];
    }
  };

  const handleModeChange = (next: TransportMode) => {
    setMode(next);
    runSimulation(next, enableSseStream);
  };

  const handleReset = () => {
    setMode('stdio');
    setEnableSseStream(true);
    runSimulation('stdio', true);
  };

  return (
    <InteractiveLab
      title="Interactive Transport Architecture Comparator"
      subtitle="Compare local OS pipes (stdio) against cloud-scale Streamable HTTP + optional Server-Sent Events (SSE)."
      badge="Lab 04 · Transports"
      onReset={handleReset}
      controls={
        <button
          type="button"
          onClick={() => runSimulation(mode, enableSseStream)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 hover:bg-teal-500 px-3 py-1.5 text-xs font-bold text-white shadow-xs transition cursor-pointer"
        >
          <Play className="h-3.5 w-3.5 fill-current" />
          Send Frame
        </button>
      }
    >
      {/* Transport Mode Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
        <div className="inline-flex rounded-xl border border-zinc-200 dark:border-slate-700 bg-zinc-100/90 dark:bg-slate-950/70 p-1">
          <button
            type="button"
            onClick={() => handleModeChange('stdio')}
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-bold transition cursor-pointer ${
              mode === 'stdio'
                ? 'bg-white dark:bg-slate-800 text-teal-700 dark:text-teal-300 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Terminal className="h-3.5 w-3.5" />
            stdio (Local Subprocess)
          </button>
          <button
            type="button"
            onClick={() => handleModeChange('http')}
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-bold transition cursor-pointer ${
              mode === 'http'
                ? 'bg-white dark:bg-slate-800 text-cyan-700 dark:text-cyan-300 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Globe className="h-3.5 w-3.5" />
            Streamable HTTP (Remote Cloud)
          </button>
        </div>

        {mode === 'http' && (
          <label className="inline-flex items-center gap-2 rounded-xl border border-cyan-500/30 bg-cyan-500/8 px-3 py-2 text-xs font-semibold text-cyan-800 dark:text-cyan-300 cursor-pointer">
            <input
              type="checkbox"
              checked={enableSseStream}
              onChange={(e) => {
                const next = e.target.checked;
                setEnableSseStream(next);
                runSimulation('http', next);
              }}
              className="accent-cyan-600"
            />
            <Radio className="h-3.5 w-3.5" />
            Upgrade response to SSE progress stream
          </label>
        )}
      </div>

      {/* Animated Architecture Diagram */}
      <AnimatePresence mode="wait">
        {mode === 'stdio' ? (
          <motion.div
            key="stdio-diagram"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
            className="rounded-xl border border-dashed border-teal-500/45 bg-teal-50/40 dark:bg-teal-950/15 p-4 sm:p-5"
          >
            <div className="flex items-center justify-between gap-2 mb-4">
              <div className="inline-flex items-center gap-2 text-xs font-bold text-teal-800 dark:text-teal-300">
                <Laptop className="h-4 w-4" />
                Same Machine Boundary (Local OS · Zero Network Ports Opened)
              </div>
              <span className="font-mono text-[10.5px] rounded-md bg-white dark:bg-slate-900 border border-teal-500/30 px-2 py-0.5 text-teal-700 dark:text-teal-300">
                child_process.spawn()
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-11 gap-3 items-center">
              {/* Left: AI Host */}
              <div className="md:col-span-3 rounded-xl border border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3.5 shadow-xs">
                <div className="flex items-center gap-2 mb-1.5">
                  <Cpu className="h-4 w-4 text-teal-500" />
                  <span className="text-xs font-extrabold text-slate-900 dark:text-white">
                    AI Host (Cursor)
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Spawns server binary directly & inherits your local env/files.
                </p>
                <div className="mt-2 font-mono text-[10px] rounded bg-zinc-100 dark:bg-slate-800 px-2 py-1 text-slate-600 dark:text-slate-300">
                  PID 4102 (Parent)
                </div>
              </div>

              {/* Middle: OS Pipes SVG */}
              <div className="md:col-span-5">
                <svg viewBox="0 0 320 120" className="w-full h-28 overflow-visible">
                  {/* stdin pipe */}
                  <line
                    x1="8"
                    y1="26"
                    x2="312"
                    y2="26"
                    stroke="#14b8a6"
                    strokeWidth="2.5"
                    strokeDasharray="6 4"
                    className="animate-dash-flow"
                  />
                  <text
                    x="160"
                    y="16"
                    textAnchor="middle"
                    className="fill-teal-700 dark:fill-teal-300 font-mono text-[10px] font-bold"
                  >
                    stdin → JSON-RPC Requests (FD 0)
                  </text>
                  {step === 'outbound' && (
                    <motion.circle
                      key={`stdin-${pulseCount}`}
                      cy="26"
                      r="5.5"
                      fill="#14b8a6"
                      initial={{ cx: 12 }}
                      animate={{ cx: 308 }}
                      transition={{ duration: 0.48, ease: 'easeInOut' }}
                    />
                  )}

                  {/* stdout pipe */}
                  <line
                    x1="312"
                    y1="66"
                    x2="8"
                    y2="66"
                    stroke="#10b981"
                    strokeWidth="2.5"
                    strokeDasharray="6 4"
                    className="animate-dash-flow"
                  />
                  <text
                    x="160"
                    y="56"
                    textAnchor="middle"
                    className="fill-emerald-700 dark:fill-emerald-300 font-mono text-[10px] font-bold"
                  >
                    ← stdout JSON-RPC Responses ONLY (FD 1)
                  </text>
                  {step === 'final' && (
                    <motion.circle
                      key={`stdout-${pulseCount}`}
                      cy="66"
                      r="5.5"
                      fill="#10b981"
                      initial={{ cx: 308 }}
                      animate={{ cx: 12 }}
                      transition={{ duration: 0.5, ease: 'easeInOut' }}
                    />
                  )}

                  {/* stderr diagnostic pipe */}
                  <line
                    x1="312"
                    y1="104"
                    x2="8"
                    y2="104"
                    stroke="#f59e0b"
                    strokeWidth="1.8"
                    strokeDasharray="4 4"
                  />
                  <text
                    x="160"
                    y="95"
                    textAnchor="middle"
                    className="fill-amber-700 dark:fill-amber-400 font-mono text-[9.5px] font-semibold"
                  >
                    ← stderr Debug Logs (FD 2 · safe side-channel)
                  </text>
                  {step === 'progress1' && (
                    <motion.circle
                      key={`stderr-${pulseCount}`}
                      cy="104"
                      r="4.5"
                      fill="#f59e0b"
                      initial={{ cx: 308 }}
                      animate={{ cx: 12 }}
                      transition={{ duration: 0.55, ease: 'easeInOut' }}
                    />
                  )}
                </svg>
              </div>

              {/* Right: Local Subprocess */}
              <div className="md:col-span-3 rounded-xl border border-teal-500/40 bg-white dark:bg-slate-900 p-3.5 shadow-xs">
                <div className="flex items-center gap-2 mb-1.5">
                  <Terminal className="h-4 w-4 text-emerald-500" />
                  <span className="text-xs font-extrabold text-slate-900 dark:text-white">
                    Local MCP Server
                  </span>
                </div>
                <p className="font-mono text-[10px] leading-snug text-slate-600 dark:text-slate-300 break-all">
                  npx @modelcontextprotocol/server-postgres
                </p>
                <div className="mt-2 font-mono text-[10px] rounded bg-emerald-500/12 px-2 py-1 text-emerald-700 dark:text-emerald-300">
                  PID 4189 (Subprocess)
                </div>
              </div>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="http-diagram"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
            className="rounded-xl border border-cyan-500/40 bg-cyan-50/40 dark:bg-cyan-950/15 p-4 sm:p-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div className="inline-flex items-center gap-2 text-xs font-bold text-cyan-800 dark:text-cyan-300">
                <Globe className="h-4 w-4" />
                Remote Cloud Boundary (HTTPS / TLS 1.3 · Single `/mcp` Endpoint)
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="inline-flex items-center gap-1 font-mono text-[10px] rounded-md bg-white dark:bg-slate-900 border border-cyan-500/30 px-2 py-0.5 text-cyan-700 dark:text-cyan-300">
                  <Lock className="h-3 w-3" />
                  OAuth 2.1 Bearer
                </span>
                <span className="font-mono text-[10px] rounded-md bg-white dark:bg-slate-900 border border-cyan-500/30 px-2 py-0.5 text-slate-600 dark:text-slate-300">
                  Mcp-Session-Id: sess_9f2a4c
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-11 gap-3 items-center">
              {/* Left: Remote AI Host */}
              <div className="md:col-span-3 rounded-xl border border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3.5 shadow-xs">
                <div className="flex items-center gap-2 mb-1.5">
                  <Cpu className="h-4 w-4 text-cyan-500" />
                  <span className="text-xs font-extrabold text-slate-900 dark:text-white">
                    Any MCP Host
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Claude, Cursor, web agents, or CI runners — no local binary install needed.
                </p>
                <div className="mt-2 font-mono text-[10px] rounded bg-zinc-100 dark:bg-slate-800 px-2 py-1 text-slate-600 dark:text-slate-300">
                  Multi-user · Team Auth
                </div>
              </div>

              {/* Middle: HTTPS + Optional SSE Stream */}
              <div className="md:col-span-5">
                <svg viewBox="0 0 320 120" className="w-full h-28 overflow-visible">
                  {/* POST /mcp request */}
                  <line
                    x1="8"
                    y1="30"
                    x2="312"
                    y2="30"
                    stroke="#06b6d4"
                    strokeWidth="2.5"
                    strokeDasharray="6 4"
                    className="animate-dash-flow"
                  />
                  <text
                    x="160"
                    y="19"
                    textAnchor="middle"
                    className="fill-cyan-700 dark:fill-cyan-300 font-mono text-[10px] font-bold"
                  >
                    POST /mcp → JSON-RPC + Bearer Token
                  </text>
                  {step === 'outbound' && (
                    <motion.circle
                      key={`http-post-${pulseCount}`}
                      cy="30"
                      r="5.5"
                      fill="#06b6d4"
                      initial={{ cx: 12 }}
                      animate={{ cx: 308 }}
                      transition={{ duration: 0.48, ease: 'easeInOut' }}
                    />
                  )}

                  {/* Return channel */}
                  <line
                    x1="312"
                    y1="82"
                    x2="8"
                    y2="82"
                    stroke={enableSseStream ? '#14b8a6' : '#10b981'}
                    strokeWidth="2.6"
                    strokeDasharray="6 4"
                    className="animate-dash-flow"
                  />
                  <text
                    x="160"
                    y="70"
                    textAnchor="middle"
                    className="fill-teal-700 dark:fill-teal-300 font-mono text-[10px] font-bold"
                  >
                    {enableSseStream
                      ? '← SSE Stream (notifications/progress + result)'
                      : '← HTTP 200 application/json (Single Response)'}
                  </text>

                  {/* SSE Multi-event bubbles */}
                  {(step === 'progress1' || step === 'progress2' || step === 'final') && (
                    <motion.circle
                      key={`http-ret-${step}-${pulseCount}`}
                      cy="82"
                      r="5.5"
                      fill={step === 'final' ? '#10b981' : '#f59e0b'}
                      initial={{ cx: 308 }}
                      animate={{ cx: 12 }}
                      transition={{ duration: 0.52, ease: 'easeInOut' }}
                    />
                  )}

                  {enableSseStream && (
                    <text
                      x="160"
                      y="104"
                      textAnchor="middle"
                      className="fill-slate-500 dark:fill-slate-400 font-mono text-[9.5px]"
                    >
                      Resumable via Last-Event-ID · Works behind CDNs &amp; load balancers
                    </text>
                  )}
                </svg>
              </div>

              {/* Right: Remote Cloud MCP Server */}
              <div className="md:col-span-3 rounded-xl border border-cyan-500/40 bg-white dark:bg-slate-900 p-3.5 shadow-xs">
                <div className="flex items-center gap-2 mb-1.5">
                  <Server className="h-4 w-4 text-teal-500" />
                  <span className="text-xs font-extrabold text-slate-900 dark:text-white">
                    OneUptime MCP
                  </span>
                </div>
                <p className="font-mono text-[10.5px] font-semibold text-teal-600 dark:text-teal-400 break-all">
                  https://oneuptime.com/mcp
                </p>
                <div className="mt-2 font-mono text-[10px] rounded bg-teal-500/12 px-2 py-1 text-teal-700 dark:text-teal-300">
                  Stateless or Session-backed
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Live Wire Trace Console */}
      <div className="mt-4 rounded-xl border border-slate-800 bg-[#0d1117] overflow-hidden shadow-md">
        <div className="flex items-center justify-between border-b border-slate-800 bg-slate-900/90 px-3.5 py-2">
          <span className="font-mono text-[11px] font-bold text-teal-400">
            LIVE TRANSPORT TRACE ({mode === 'stdio' ? 'OS File Descriptors' : 'HTTP/1.1 + SSE Wire'})
          </span>
          <span className="inline-flex items-center gap-1 font-mono text-[10px] text-emerald-400">
            <CheckCircle2 className="h-3 w-3" />
            {step === 'final' ? 'Complete' : 'In Flight...'}
          </span>
        </div>
        <div className="p-3.5 space-y-1.5 font-mono text-[11px] sm:text-[11.5px] leading-relaxed">
          {eventLog.map((line, idx) => (
            <motion.div
              key={`${pulseCount}-${idx}`}
              initial={{ opacity: 0, x: -6 }}
              animate={{ opacity: 1, x: 0 }}
              className={`overflow-x-auto whitespace-nowrap ${
                line.startsWith('stderr') || line.includes('progress')
                  ? 'text-amber-300'
                  : line.startsWith('stdout') || line.startsWith('Body') || line.includes('id:103')
                    ? 'text-emerald-300'
                    : 'text-cyan-300'
              }`}
            >
              {line}
            </motion.div>
          ))}
        </div>
      </div>

      {/* Trade-Off Comparison Strip */}
      <div className="mt-4 grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        {(mode === 'stdio'
          ? [
              { label: 'Network Ports', val: '0 (OS Pipes)', sub: 'Zero firewall config' },
              { label: 'Auth Model', val: 'Local Env Vars', sub: 'Inherits user shell' },
              { label: 'Latency', val: '< 1 ms IPC', sub: 'Instant local access' },
              { label: 'Best For', val: 'Dev Tools & Files', sub: 'Git, local DB, filesystem' },
            ]
          : [
              { label: 'Endpoint', val: 'POST/GET /mcp', sub: 'Single HTTPS URL' },
              { label: 'Auth Model', val: 'OAuth 2.1 + PKCE', sub: 'Per-user RBAC scopes' },
              { label: 'Streaming', val: 'Optional SSE', sub: 'Long tasks & progress' },
              { label: 'Best For', val: 'SaaS & Team Cloud', sub: 'OneUptime, GitHub, Slack' },
            ]
        ).map((metric) => (
          <div
            key={metric.label}
            className="rounded-xl border border-zinc-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-3"
          >
            <div className="flex items-center justify-between text-[10px] font-mono uppercase text-slate-400">
              <span>{metric.label}</span>
              <Zap className="h-3 w-3 text-teal-500" />
            </div>
            <div className="mt-1 font-display text-sm font-extrabold text-slate-900 dark:text-white">
              {metric.val}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">{metric.sub}</div>
          </div>
        ))}
      </div>
    </InteractiveLab>
  );
}
