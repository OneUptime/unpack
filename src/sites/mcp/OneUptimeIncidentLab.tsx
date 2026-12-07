import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  AlertTriangle,
  Bot,
  CheckCircle2,
  Clock,
  FileText,
  Flame,
  Pause,
  Play,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  User,
} from 'lucide-react';
import { InteractiveLab } from '../../components/LearningBlocks';

interface ToolStepSpec {
  index: number;
  toolName: string;
  capability: string;
  accessType: 'READ' | 'WRITE';
  latencyMs: number;
  requestArgs: string;
  summary: string;
}

const TOOL_STEPS: ToolStepSpec[] = [
  {
    index: 0,
    toolName: 'oneuptime.list_active_incidents',
    capability: 'Incidents',
    accessType: 'READ',
    latencyMs: 92,
    requestArgs: `{ "state": "active", "severity": ["SEV-1", "SEV-2"] }`,
    summary: 'Located INC-8492 (SEV-1): Checkout API 500s spiked to 18.4% at 14:18 UTC.',
  },
  {
    index: 1,
    toolName: 'oneuptime.query_otel_traces',
    capability: 'OTel Traces',
    accessType: 'READ',
    latencyMs: 148,
    requestArgs: `{ "service": "checkout-svc", "status": "ERROR", "window": "15m" }`,
    summary: '142 failed traces all stall in postgres.pool.acquire() waiting on 20/20 busy slots.',
  },
  {
    index: 2,
    toolName: 'oneuptime.search_logs',
    capability: 'Logs',
    accessType: 'READ',
    latencyMs: 114,
    requestArgs: `{ "service": "checkout-svc", "traceId": "9f3a81c4", "level": "ERROR" }`,
    summary: 'Correlated with deploy v2.14.3 (14:16 UTC): early return in applyPromoCode() leaks DB clients.',
  },
  {
    index: 3,
    toolName: 'oneuptime.acknowledge_incident',
    capability: 'Timeline',
    accessType: 'WRITE',
    latencyMs: 85,
    requestArgs: `{ "incidentId": "INC-8492", "note": "Root cause: PG connection leak in v2.14.3 applyPromoCode(). Rolling back." }`,
    summary: 'Incident INC-8492 acknowledged & root-cause note posted to OneUptime timeline.',
  },
];

const TRACE_SPANS = [
  { name: 'api-gateway · POST /api/checkout', startPct: 0, widthPct: 100, ms: '204ms', err: true },
  { name: 'checkout-svc · applyPromoCode()', startPct: 6, widthPct: 92, ms: '188ms', err: true },
  { name: 'redis.get promo:SPRING25', startPct: 10, widthPct: 9, ms: '8ms', err: false },
  {
    name: 'postgres.pool.acquire() · POOL EXHAUSTED (20/20)',
    startPct: 21,
    widthPct: 77,
    ms: '162ms TIMEOUT',
    err: true,
  },
];

export function OneUptimeIncidentLab() {
  const [promptInput, setPromptInput] = useState('Checkout is returning 500s — what broke?');
  const [completedStep, setCompletedStep] = useState<number>(-1);
  const [activeStep, setActiveStep] = useState<number>(0);
  const [awaitingWriteApproval, setAwaitingWriteApproval] = useState(false);
  const [acknowledged, setAcknowledged] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);

  const showDiagnosis = completedStep >= 3 && acknowledged;

  useEffect(() => {
    if (!isPlaying) return;

    const timer = window.setTimeout(() => {
      if (completedStep < 2) {
        const next = completedStep + 1;
        setCompletedStep(next);
        setActiveStep(next);
      } else if (completedStep === 2 && !acknowledged) {
        setActiveStep(3);
        setAwaitingWriteApproval(true);
        setIsPlaying(false);
      } else {
        setIsPlaying(false);
      }
    }, 1150);

    return () => window.clearTimeout(timer);
  }, [isPlaying, completedStep, acknowledged]);

  const handleStartInvestigation = () => {
    setCompletedStep(0);
    setActiveStep(0);
    setAcknowledged(false);
    setAwaitingWriteApproval(false);
    setIsPlaying(true);
  };

  const handleStepNext = () => {
    setIsPlaying(false);
    if (completedStep < 2) {
      const next = completedStep + 1;
      setCompletedStep(next);
      setActiveStep(next);
    } else if (completedStep === 2 && !acknowledged) {
      setActiveStep(3);
      setAwaitingWriteApproval(true);
    } else if (awaitingWriteApproval) {
      handleApproveAcknowledge();
    }
  };

  const handleApproveAcknowledge = () => {
    setAwaitingWriteApproval(false);
    setAcknowledged(true);
    setCompletedStep(3);
    setActiveStep(3);
  };

  const handleReset = () => {
    setIsPlaying(false);
    setCompletedStep(-1);
    setActiveStep(0);
    setAwaitingWriteApproval(false);
    setAcknowledged(false);
    setPromptInput('Checkout is returning 500s — what broke?');
  };

  const getCapIcon = (idx: number) => {
    if (idx === 0) return Flame;
    if (idx === 1) return Activity;
    if (idx === 2) return Search;
    return FileText;
  };

  return (
    <InteractiveLab
      title="Live AI Incident Investigation via OneUptime MCP"
      subtitle="Watch an AI SRE connect to https://oneuptime.com/mcp, correlate incidents + OTel traces + logs, and ask for approval before writing."
      badge="Lab 06 · AI SRE + OneUptime MCP"
      onReset={handleReset}
      controls={
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={
              isPlaying
                ? () => setIsPlaying(false)
                : completedStep === -1 || showDiagnosis
                  ? handleStartInvestigation
                  : () => setIsPlaying(true)
            }
            className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 hover:bg-teal-500 px-3 py-1.5 text-xs font-bold text-white shadow-xs transition cursor-pointer"
          >
            {isPlaying ? (
              <>
                <Pause className="h-3.5 w-3.5" />
                Pause
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5 fill-current" />
                {showDiagnosis ? 'Replay' : 'Investigate'}
              </>
            )}
          </button>
          <button
            type="button"
            onClick={handleStepNext}
            disabled={showDiagnosis}
            className="rounded-lg border border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-zinc-100 dark:hover:bg-slate-700 disabled:opacity-40 cursor-pointer"
          >
            Next Tool →
          </button>
        </div>
      }
    >
      {/* Engineer Prompt Input Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleStartInvestigation();
        }}
        className="flex flex-col sm:flex-row gap-2.5 mb-5"
      >
        <div className="relative flex-1">
          <User className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={promptInput}
            onChange={(e) => setPromptInput(e.target.value)}
            aria-label="Incident investigation prompt"
            className="w-full rounded-xl border border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-900 pl-10 pr-4 py-2.5 text-sm font-medium text-slate-900 dark:text-white focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
          />
        </div>
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-teal-600 to-cyan-600 hover:from-teal-500 hover:to-cyan-500 px-4 py-2.5 text-xs sm:text-sm font-bold text-white shadow-md transition cursor-pointer shrink-0"
        >
          <Send className="h-3.5 w-3.5" />
          Ask AI SRE
        </button>
      </form>

      {/* Endpoint Banner + 4 OneUptime MCP Tool Nodes */}
      <div className="rounded-xl border border-zinc-200/90 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-3.5 mb-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-3 border-b border-zinc-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="font-mono text-xs font-bold text-teal-700 dark:text-teal-300">
              https://oneuptime.com/mcp
            </span>
          </div>
          <span className="font-mono text-[10.5px] text-slate-500 dark:text-slate-400">
            Streamable HTTP · OAuth 2.1 · Click any completed call to inspect telemetry
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {TOOL_STEPS.map((st, idx) => {
            const Icon = getCapIcon(idx);
            const isDone = idx <= completedStep && (idx !== 3 || acknowledged);
            const isWaiting = idx === 3 && awaitingWriteApproval;
            const isSelected = activeStep === idx && (isDone || isWaiting);

            return (
              <button
                key={st.toolName}
                type="button"
                onClick={() => {
                  if (idx <= completedStep || isWaiting) {
                    setActiveStep(idx);
                  }
                }}
                className={`rounded-xl border p-3 text-left transition cursor-pointer ${
                  isWaiting
                    ? 'border-amber-500 bg-amber-500/12 ring-2 ring-amber-500/25'
                    : isSelected
                      ? 'border-teal-500 bg-teal-500/10 dark:bg-teal-950/40 ring-2 ring-teal-500/20'
                      : isDone
                        ? 'border-emerald-500/35 bg-emerald-500/6 dark:bg-emerald-950/20 hover:border-teal-400'
                        : 'border-zinc-200 dark:border-slate-800 bg-zinc-50/70 dark:bg-slate-950/50 opacity-55'
                }`}
              >
                <div className="flex items-center justify-between gap-1 mb-1.5">
                  <div className="flex items-center gap-1.5">
                    <Icon
                      className={`h-3.5 w-3.5 ${
                        isWaiting
                          ? 'text-amber-500'
                          : isDone
                            ? 'text-teal-600 dark:text-teal-400'
                            : 'text-slate-400'
                      }`}
                    />
                    <span className="text-[11px] font-bold text-slate-800 dark:text-slate-100">
                      {idx + 1}. {st.capability}
                    </span>
                  </div>
                  <span
                    className={`rounded px-1.5 py-0.5 font-mono text-[9px] font-bold ${
                      st.accessType === 'WRITE'
                        ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                        : 'bg-teal-500/15 text-teal-700 dark:text-teal-300'
                    }`}
                  >
                    {st.accessType}
                  </span>
                </div>
                <div className="font-mono text-[10.5px] font-semibold text-slate-700 dark:text-slate-200 truncate">
                  {st.toolName}
                </div>
                <div className="mt-1.5 flex items-center justify-between text-[10px] font-mono text-slate-500 dark:text-slate-400">
                  <span>{isDone ? `${st.latencyMs}ms` : isWaiting ? 'Needs approval' : 'Queued'}</span>
                  {isDone && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Human-in-the-Loop Approval Banner for Step 4 */}
      <AnimatePresence>
        {awaitingWriteApproval && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className="mb-4 rounded-xl border-2 border-amber-500 bg-amber-50 dark:bg-amber-950/35 p-4 shadow-md"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="h-5 w-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <div className="text-xs font-extrabold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                    Human-in-the-Loop Gate · Mutating Write Tool
                  </div>
                  <p className="mt-0.5 text-xs sm:text-sm text-slate-800 dark:text-slate-100">
                    AI SRE found the root cause and requests permission to run{' '}
                    <code className="rounded bg-amber-500/20 px-1.5 py-0.5 font-mono text-xs font-bold">
                      oneuptime.acknowledge_incident(&quot;INC-8492&quot;)
                    </code>{' '}
                    and post the investigation note to the incident timeline.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleApproveAcknowledge}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 px-4 py-2 text-xs font-bold text-white shadow-sm transition cursor-pointer shrink-0"
              >
                <ShieldCheck className="h-4 w-4" />
                Approve &amp; Acknowledge
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Active Tool Output Telemetry Inspector */}
      {completedStep === -1 ? (
        <div className="rounded-xl border border-dashed border-zinc-300 dark:border-slate-700 bg-white/70 dark:bg-slate-900/50 p-6 text-center">
          <Bot className="mx-auto h-7 w-7 text-teal-500 mb-2" />
          <p className="text-sm font-bold text-slate-900 dark:text-white">
            Ready to investigate live production telemetry via MCP
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            Click <strong>Ask AI SRE</strong> or <strong>Next Tool →</strong> to watch the agent query OneUptime incidents, OpenTelemetry traces, and structured logs step by step.
          </p>
        </div>
      ) : (
        <AnimatePresence mode="wait">
          <motion.div
            key={`detail-${activeStep}-${acknowledged ? 'ack' : 'pending'}`}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.2 }}
            className="grid grid-cols-1 lg:grid-cols-12 gap-4"
          >
            {/* JSON-RPC Tool Call Wire Box */}
            <div className="lg:col-span-5 rounded-xl border border-slate-800 bg-[#0d1117] overflow-hidden flex flex-col">
              <div className="flex items-center justify-between border-b border-slate-800 bg-slate-900/90 px-3.5 py-2">
                <span className="font-mono text-[10.5px] font-bold text-teal-400">
                  tools/call → {TOOL_STEPS[activeStep].toolName}
                </span>
                <span className="font-mono text-[10px] text-slate-400">
                  {TOOL_STEPS[activeStep].latencyMs}ms
                </span>
              </div>
              <pre className="p-3.5 font-mono text-[11px] leading-relaxed text-slate-200 overflow-x-auto">
                <code>{`{
  "jsonrpc": "2.0",
  "id": ${activeStep + 101},
  "method": "tools/call",
  "params": {
    "name": "${TOOL_STEPS[activeStep].toolName}",
    "arguments": ${TOOL_STEPS[activeStep].requestArgs}
  }
}`}</code>
              </pre>
              <div className="mt-auto border-t border-slate-800 bg-slate-950/70 px-3.5 py-2.5 text-xs text-emerald-300">
                {TOOL_STEPS[activeStep].summary}
              </div>
            </div>

            {/* Visualized Telemetry Result Card */}
            <div className="lg:col-span-7 rounded-xl border border-zinc-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
              {activeStep === 0 && (
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-500/15 px-2.5 py-0.5 font-mono text-[11px] font-bold text-rose-600 dark:text-rose-400">
                      <Flame className="h-3.5 w-3.5" />
                      SEV-1 ACTIVE · INC-8492
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono text-[11px] text-slate-500">
                      <Clock className="h-3 w-3" />
                      Started 6m ago (14:18 UTC)
                    </span>
                  </div>
                  <h4 className="font-display text-base font-extrabold text-slate-900 dark:text-white">
                    Checkout API HTTP 500 Spike
                  </h4>
                  <div className="mt-3 grid grid-cols-3 gap-2.5">
                    <div className="rounded-lg bg-rose-500/8 border border-rose-500/20 p-2.5">
                      <div className="font-mono text-[10px] text-slate-500">5xx Error Rate</div>
                      <div className="font-display text-lg font-extrabold text-rose-600 dark:text-rose-400">
                        18.4%
                      </div>
                    </div>
                    <div className="rounded-lg bg-amber-500/8 border border-amber-500/20 p-2.5">
                      <div className="font-mono text-[10px] text-slate-500">p99 Latency</div>
                      <div className="font-display text-lg font-extrabold text-amber-600 dark:text-amber-400">
                        5,012 ms
                      </div>
                    </div>
                    <div className="rounded-lg bg-zinc-100 dark:bg-slate-800 p-2.5">
                      <div className="font-mono text-[10px] text-slate-500">Affected Service</div>
                      <div className="font-mono text-xs font-bold text-slate-800 dark:text-slate-100 mt-1">
                        checkout-svc
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeStep === 1 && (
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="font-mono text-xs font-bold text-teal-600 dark:text-teal-400">
                      OpenTelemetry Trace Waterfall · trace_id=9f3a81c4
                    </span>
                    <span className="font-mono text-[10.5px] text-rose-500 font-bold">
                      HTTP 500
                    </span>
                  </div>
                  <div className="space-y-2.5">
                    {TRACE_SPANS.map((sp) => (
                      <div key={sp.name}>
                        <div className="flex items-center justify-between text-[11px] font-mono mb-1">
                          <span className="text-slate-700 dark:text-slate-200 truncate pr-2">
                            {sp.name}
                          </span>
                          <span
                            className={`shrink-0 font-bold ${
                              sp.err ? 'text-rose-500' : 'text-emerald-500'
                            }`}
                          >
                            {sp.ms}
                          </span>
                        </div>
                        <div className="h-3 w-full rounded-full bg-zinc-100 dark:bg-slate-800 overflow-hidden relative">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${sp.widthPct}%` }}
                            transition={{ duration: 0.45 }}
                            style={{ left: `${sp.startPct}%` }}
                            className={`absolute top-0 bottom-0 rounded-full ${
                              sp.err ? 'bg-rose-500' : 'bg-teal-500'
                            }`}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeStep === 2 && (
                <div>
                  <div className="font-mono text-xs font-bold text-teal-600 dark:text-teal-400 mb-2.5">
                    Correlated Structured Logs (checkout-svc)
                  </div>
                  <div className="rounded-lg bg-[#0d1117] border border-slate-800 p-3 space-y-1.5 font-mono text-[11px] leading-relaxed overflow-x-auto">
                    <div className="text-sky-300">
                      14:16:02 INFO  [deploy] rollout checkout-svc v2.14.3 (commit a91f3c: promo validation)
                    </div>
                    <div className="text-amber-300">
                      14:17:49 WARN  [pg-pool] active=18/20 idle=2 · unreleased client detected in applyPromoCode()
                    </div>
                    <div className="text-rose-400">
                      14:18:11 ERROR [pg-pool] PGPoolExhausted: timeout acquiring client (20/20 busy, 14 queued) trace_id=9f3a81c4
                    </div>
                    <div className="text-rose-300">
                      14:18:11 ERROR [http] POST /api/checkout → 500 Internal Server Error (5003ms)
                    </div>
                  </div>
                </div>
              )}

              {activeStep === 3 && (
                <div>
                  <div className="flex items-center gap-2 mb-2.5">
                    <CheckCircle2
                      className={`h-4 w-4 ${acknowledged ? 'text-emerald-500' : 'text-amber-500'}`}
                    />
                    <span className="font-mono text-xs font-bold text-slate-900 dark:text-white">
                      OneUptime Incident Timeline · INC-8492
                    </span>
                  </div>
                  <div className="space-y-2 text-xs">
                    <div className="rounded-lg border border-zinc-200 dark:border-slate-800 bg-zinc-50 dark:bg-slate-950/60 p-2.5 text-slate-600 dark:text-slate-300">
                      <span className="font-mono text-[10.5px] text-slate-400 mr-2">14:18 UTC</span>
                      Monitor <strong>checkout-api-prod</strong> breached 5xx threshold → SEV-1 opened.
                    </div>
                    <div
                      className={`rounded-lg border p-2.5 ${
                        acknowledged
                          ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-900 dark:text-emerald-200'
                          : 'border-amber-500/40 bg-amber-500/10 text-amber-900 dark:text-amber-200'
                      }`}
                    >
                      <span className="font-mono text-[10.5px] opacity-75 mr-2">14:24 UTC</span>
                      {acknowledged
                        ? 'Acknowledged via OneUptime MCP (human-approved). Note attached: PG pool leak in v2.14.3 applyPromoCode().'
                        : 'Pending your approval to acknowledge INC-8492 and post root-cause note.'}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </AnimatePresence>
      )}

      {/* Final Synthesized Root Cause Diagnosis Card */}
      <AnimatePresence>
        {showDiagnosis && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="mt-4 rounded-xl border border-teal-500/45 bg-gradient-to-br from-teal-50/90 to-cyan-50/70 dark:from-teal-950/45 dark:to-slate-900 p-4 sm:p-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
              <div className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-teal-700 dark:text-teal-300">
                <Sparkles className="h-4 w-4" />
                Grounded AI SRE Root Cause Diagnosis
              </div>
              <span className="font-mono text-[10.5px] rounded-full bg-emerald-500/15 px-2.5 py-0.5 font-bold text-emerald-700 dark:text-emerald-300">
                4 MCP calls · 439ms total · 0 hallucinations
              </span>
            </div>
            <p className="text-xs sm:text-sm leading-relaxed text-slate-800 dark:text-slate-200">
              <strong>Root Cause:</strong> Release <code className="font-mono font-bold">v2.14.3</code>{' '}
              (deployed at 14:16 UTC) introduced an early return path in{' '}
              <code className="font-mono font-bold">applyPromoCode()</code> that skipped{' '}
              <code className="font-mono">client.release()</code>, exhausting all 20 Postgres pool
              connections in <code className="font-mono">checkout-svc</code> within 2 minutes.{' '}
              <strong>INC-8492</strong> is now acknowledged in OneUptime.
            </p>
            <div className="mt-3 rounded-lg bg-[#0d1117] border border-slate-800 px-3.5 py-2.5 font-mono text-xs text-teal-300 overflow-x-auto">
              <span className="text-slate-500 select-none"># Recommended immediate rollback: </span>
              kubectl rollout undo deployment/checkout-svc -n payments
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </InteractiveLab>
  );
}
