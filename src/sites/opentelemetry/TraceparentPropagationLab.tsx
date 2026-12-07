import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Database,
  Globe,
  Link2,
  Package,
  Pause,
  Play,
  Unlink2,
  Waypoints,
} from 'lucide-react';
import { InteractiveLab } from '../../components/LearningBlocks';

interface ServiceNode {
  id: string;
  name: string;
  shortRole: string;
  operation: string;
  spanId: string;
  icon: 'browser' | 'gateway' | 'order' | 'payment' | 'db';
}

const TRACE_ID_MAIN = '4bf92f3577b34da6a3ce929d0e0e4736';
const TRACE_ID_ORPHAN = '9e11a840c21b48f1b66a701e330cb902';

const NODES: ServiceNode[] = [
  {
    id: 'browser',
    name: 'Browser',
    shortRole: 'SPA Frontend',
    operation: 'click: Pay Now',
    spanId: '10a4c8e200000001',
    icon: 'browser',
  },
  {
    id: 'gateway',
    name: 'API Gateway',
    shortRole: 'Edge Proxy',
    operation: 'POST /orders',
    spanId: '28f910ab00000002',
    icon: 'gateway',
  },
  {
    id: 'order',
    name: 'Order Service',
    shortRole: 'Node.js API',
    operation: 'order.create',
    spanId: '3c77d19000000003',
    icon: 'order',
  },
  {
    id: 'payment',
    name: 'Payment Service',
    shortRole: 'Go Worker',
    operation: 'payment.charge',
    spanId: '4e02bb5400000004',
    icon: 'payment',
  },
  {
    id: 'postgres',
    name: 'Postgres',
    shortRole: 'Primary DB',
    operation: 'INSERT payments',
    spanId: '59d84f1100000005',
    icon: 'db',
  },
];

function NodeIcon({ kind }: { kind: ServiceNode['icon'] }) {
  switch (kind) {
    case 'browser':
      return <Globe className="h-4 w-4" />;
    case 'gateway':
      return <Waypoints className="h-4 w-4" />;
    case 'order':
      return <Package className="h-4 w-4" />;
    case 'payment':
      return <CreditCard className="h-4 w-4" />;
    case 'db':
      return <Database className="h-4 w-4" />;
  }
}

export function TraceparentPropagationLab() {
  // activeStep: 0..4 represents which service currently holds the request
  const [activeStep, setActiveStep] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [brokenPropagation, setBrokenPropagation] = useState(false);

  useEffect(() => {
    if (!isPlaying) return;
    const interval = window.setInterval(() => {
      setActiveStep((prev) => {
        if (prev >= NODES.length - 1) {
          setIsPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 1500);
    return () => window.clearInterval(interval);
  }, [isPlaying]);

  const handleReset = () => {
    setIsPlaying(false);
    setActiveStep(0);
    setBrokenPropagation(false);
  };

  const handleTogglePlay = () => {
    if (!isPlaying && activeStep >= NODES.length - 1) {
      setActiveStep(0);
    }
    setIsPlaying((v) => !v);
  };

  const handleToggleBroken = () => {
    setBrokenPropagation((v) => !v);
  };

  // Compute each node's effective trace_id and parent_span_id given brokenPropagation
  // Drop happens on hop 2 -> 3 (Order Service -> Payment Service)
  const getNodeContext = (idx: number) => {
    const isOrphaned = brokenPropagation && idx >= 3;
    const traceId = isOrphaned ? TRACE_ID_ORPHAN : TRACE_ID_MAIN;
    const parentSpanId =
      idx === 0 ? null : brokenPropagation && idx === 3 ? null : NODES[idx - 1].spanId;
    const incomingDropped = brokenPropagation && idx === 3;
    return { traceId, parentSpanId, isOrphaned, incomingDropped };
  };

  const currentNode = NODES[activeStep];
  const currentCtx = getNodeContext(activeStep);
  const prevNode = activeStep > 0 ? NODES[activeStep - 1] : null;
  const prevCtx = activeStep > 0 ? getNodeContext(activeStep - 1) : null;

  const incomingHeader =
    activeStep === 0
      ? null
      : currentCtx.incomingDropped
        ? null
        : {
            version: '00',
            traceId: prevCtx!.traceId,
            parentId: prevNode!.spanId,
            flags: '01',
          };

  const outgoingHeader =
    activeStep < NODES.length - 1
      ? {
          version: '00',
          traceId: currentCtx.traceId,
          parentId: currentNode.spanId,
          flags: '01',
          willBeDropped: brokenPropagation && activeStep === 2,
        }
      : null;

  const stepExplanation = (() => {
    if (activeStep === 0) {
      return `Browser starts a brand-new distributed trace. The OTel SDK generates a globally unique 128-bit trace_id (${TRACE_ID_MAIN.slice(0, 8)}…) and a 64-bit root span_id (${NODES[0].spanId}).`;
    }
    if (activeStep === 1) {
      return `API Gateway reads the incoming W3C traceparent header, keeps the EXACT same trace_id, sets parent_span_id = Browser's span_id (${NODES[0].spanId}), and mints its own new span_id (${NODES[1].spanId}).`;
    }
    if (activeStep === 2) {
      return brokenPropagation
        ? `Order Service creates its span normally — BUT when calling Payment Service, a custom HTTP client forgets to inject the traceparent header (propagation broken!).`
        : `Order Service extracts traceparent from API Gateway, continues trace ${TRACE_ID_MAIN.slice(0, 8)}…, and injects its own span_id (${NODES[2].spanId}) into the outbound request to Payment Service.`;
    }
    if (activeStep === 3) {
      return brokenPropagation
        ? `Uh-oh! Payment Service received NO traceparent header. Because it has no incoming context, its OTel SDK assumes this is a brand-new request and generates a DIFFERENT trace_id (${TRACE_ID_ORPHAN.slice(0, 8)}…) with parent_span_id = null!`
        : `Payment Service receives Order Service's traceparent, keeping the identical trace_id while chaining parent_span_id → ${NODES[2].spanId}.`;
    }
    return brokenPropagation
      ? `Postgres query runs inside Payment Service's orphaned trace (${TRACE_ID_ORPHAN.slice(0, 8)}…). Your backend now shows TWO broken, disconnected traces instead of one unified checkout trace!`
      : `Postgres executes the SQL query as the final child span. All 5 services share trace_id ${TRACE_ID_MAIN.slice(0, 8)}…, assembling into one complete waterfall!`;
  })();

  return (
    <InteractiveLab
      title="W3C traceparent Context Propagation Animator"
      subtitle="Step through the microservice chain and watch trace_id stay locked while span_id shifts on every hop."
      badge="Lab 02"
      onReset={handleReset}
      controls={
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setIsPlaying(false);
              setActiveStep((s) => Math.max(0, s - 1));
            }}
            disabled={activeStep === 0}
            aria-label="Step back"
            className="inline-flex items-center justify-center rounded-lg border border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-1.5 text-slate-600 dark:text-slate-300 hover:bg-zinc-100 dark:hover:bg-slate-700 disabled:opacity-40 cursor-pointer"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={handleTogglePlay}
            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-bold text-white cursor-pointer"
            style={{ background: 'linear-gradient(135deg, #7c3aed, #ec4899)' }}
          >
            {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {isPlaying ? 'Pause' : 'Auto-Play'}
          </button>
          <button
            type="button"
            onClick={() => {
              setIsPlaying(false);
              setActiveStep((s) => Math.min(NODES.length - 1, s + 1));
            }}
            disabled={activeStep === NODES.length - 1}
            aria-label="Step forward"
            className="inline-flex items-center justify-center rounded-lg border border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-1.5 text-slate-600 dark:text-slate-300 hover:bg-zinc-100 dark:hover:bg-slate-700 disabled:opacity-40 cursor-pointer"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      }
    >
      {/* Break Propagation Toggle Banner */}
      <div className="mb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-950/80 px-4 py-3">
        <div className="flex items-start sm:items-center gap-2.5">
          {brokenPropagation ? (
            <Unlink2 className="h-4 w-4 text-rose-500 mt-0.5 sm:mt-0 shrink-0" />
          ) : (
            <Link2 className="h-4 w-4 text-emerald-500 mt-0.5 sm:mt-0 shrink-0" />
          )}
          <div>
            <div className="text-xs font-bold text-slate-900 dark:text-white">
              {brokenPropagation
                ? 'Fault Active: traceparent Header Dropped at Order → Payment'
                : 'Healthy Context Propagation (W3C traceparent injected at every hop)'}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              Toggle fault injection to see how a missing HTTP header splits one trace into orphaned fragments.
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={handleToggleBroken}
          className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition shrink-0 cursor-pointer ${
            brokenPropagation
              ? 'border-rose-500 bg-rose-500/15 text-rose-700 dark:text-rose-300 hover:bg-rose-500/25'
              : 'border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300 hover:bg-amber-500/20'
          }`}
        >
          <AlertTriangle className="h-3.5 w-3.5" />
          {brokenPropagation ? 'Repair Header Propagation' : 'Break Propagation (Drop Header)'}
        </button>
      </div>

      {/* Horizontal Microservice Chain */}
      <div className="mb-5 overflow-x-auto pb-2">
        <div className="flex items-center justify-between min-w-[640px] gap-1">
          {NODES.map((node, idx) => {
            const ctx = getNodeContext(idx);
            const isCurrent = idx === activeStep;
            const visited = idx <= activeStep;
            const showDropAfter = brokenPropagation && idx === 2;

            return (
              <div key={node.id} className="flex items-center flex-1 last:flex-none">
                <button
                  type="button"
                  onClick={() => {
                    setIsPlaying(false);
                    setActiveStep(idx);
                  }}
                  className={`relative flex flex-col items-center rounded-xl border p-3 w-32 transition cursor-pointer ${
                    isCurrent
                      ? ctx.isOrphaned
                        ? 'border-rose-500 bg-rose-50 dark:bg-rose-950/40 ring-2 ring-rose-500/25 shadow-md'
                        : 'border-violet-500 bg-violet-50 dark:bg-violet-950/40 ring-2 ring-violet-500/25 shadow-md'
                      : visited
                        ? ctx.isOrphaned
                          ? 'border-rose-300/80 dark:border-rose-800 bg-white dark:bg-slate-900'
                          : 'border-violet-300/80 dark:border-violet-800/80 bg-white dark:bg-slate-900'
                        : 'border-zinc-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900/50 opacity-65'
                  }`}
                >
                  <div
                    className={`mb-1.5 flex h-8 w-8 items-center justify-center rounded-lg ${
                      ctx.isOrphaned && visited
                        ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                        : visited
                          ? 'bg-violet-500/15 text-violet-600 dark:text-violet-400'
                          : 'bg-zinc-100 dark:bg-slate-800 text-slate-500'
                    }`}
                  >
                    <NodeIcon kind={node.icon} />
                  </div>
                  <div className="text-xs font-bold text-slate-900 dark:text-white text-center leading-tight">
                    {node.name}
                  </div>
                  <div className="font-mono text-[9.5px] text-slate-500 dark:text-slate-400 mt-0.5">
                    span:{node.spanId.slice(0, 4)}…
                  </div>
                  {visited && (
                    <span
                      className={`mt-1.5 rounded-full px-1.5 py-0.5 font-mono text-[9px] font-bold ${
                        ctx.isOrphaned
                          ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                          : 'bg-violet-500/15 text-violet-700 dark:text-violet-300'
                      }`}
                    >
                      tr:{ctx.traceId.slice(0, 4)}
                    </span>
                  )}
                </button>

                {/* Animated Connector Between Hops */}
                {idx < NODES.length - 1 && (
                  <div className="relative flex-1 flex flex-col items-center justify-center px-1 min-w-[44px]">
                    <div
                      className={`h-0.5 w-full rounded-full ${
                        showDropAfter
                          ? 'border-t-2 border-dashed border-rose-500 bg-transparent'
                          : idx < activeStep
                            ? ctx.isOrphaned
                              ? 'bg-rose-500'
                              : 'bg-violet-500'
                            : 'bg-zinc-200 dark:bg-slate-800'
                      }`}
                    />
                    {showDropAfter ? (
                      <span className="mt-1 rounded bg-rose-500/15 px-1.5 py-0.5 font-mono text-[9px] font-bold text-rose-600 dark:text-rose-400 whitespace-nowrap">
                        DROPPED!
                      </span>
                    ) : (
                      <span className="mt-1 font-mono text-[9px] text-slate-400 dark:text-slate-500">
                        {idx === activeStep - 1 ? 'header ✓' : 'HTTP'}
                      </span>
                    )}
                    {idx === activeStep - 1 && !showDropAfter && (
                      <motion.div
                        key={`pkt-${activeStep}-${brokenPropagation}`}
                        initial={{ x: -16, opacity: 0 }}
                        animate={{ x: 16, opacity: [0, 1, 1, 0] }}
                        transition={{ duration: 0.9, repeat: Infinity, repeatDelay: 0.4 }}
                        className="absolute -top-1 h-2.5 w-2.5 rounded-full bg-violet-500 shadow-sm shadow-violet-500/60"
                      />
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Live W3C traceparent Wire Header Inspector */}
      <div className="mb-4 rounded-xl border border-slate-800 bg-[#0d1117] p-4 text-slate-100">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Step {activeStep + 1} of 5 · Inspecting{' '}
            <span className="text-white">{currentNode.name}</span>
          </span>
          <div className="flex flex-wrap items-center gap-2 text-[10px] font-mono">
            <span className="text-slate-400">00=ver</span>
            <span className="text-violet-400">■ trace-id (32 hex)</span>
            <span className="text-sky-400">■ parent-span-id (16 hex)</span>
            <span className="text-emerald-400">■ flags</span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {/* Inbound Header */}
          <div className="rounded-lg border border-slate-800 bg-slate-900/90 p-3">
            <div className="font-mono text-[10px] uppercase tracking-wider text-slate-400 mb-1.5">
              Inbound HTTP Header Received
            </div>
            {activeStep === 0 ? (
              <div className="font-mono text-xs text-slate-400 italic">
                (None — Browser initiates the root trace)
              </div>
            ) : currentCtx.incomingDropped ? (
              <div className="flex items-center gap-2 font-mono text-xs text-rose-400 font-bold">
                <Unlink2 className="h-4 w-4 shrink-0" />
                <span>MISSING HEADER — traceparent was stripped!</span>
              </div>
            ) : (
              <div className="font-mono text-xs break-all leading-relaxed">
                <span className="text-slate-400">traceparent: </span>
                <span className="text-slate-300">{incomingHeader!.version}</span>
                <span className="text-slate-600">-</span>
                <span
                  className={
                    currentCtx.isOrphaned
                      ? 'text-rose-400 font-bold'
                      : 'text-violet-400 font-bold'
                  }
                >
                  {incomingHeader!.traceId}
                </span>
                <span className="text-slate-600">-</span>
                <span className="text-sky-400 font-bold">{incomingHeader!.parentId}</span>
                <span className="text-slate-600">-</span>
                <span className="text-emerald-400 font-bold">{incomingHeader!.flags}</span>
              </div>
            )}
          </div>

          {/* Outbound Header */}
          <div className="rounded-lg border border-slate-800 bg-slate-900/90 p-3">
            <div className="font-mono text-[10px] uppercase tracking-wider text-slate-400 mb-1.5">
              Outbound HTTP Header Injected
            </div>
            {!outgoingHeader ? (
              <div className="font-mono text-xs text-slate-400 italic">
                (Leaf service — executes SQL query and returns response)
              </div>
            ) : outgoingHeader.willBeDropped ? (
              <div className="font-mono text-xs text-rose-400 font-bold">
                ⚠ Custom HTTP call omitted traceparent injection!
              </div>
            ) : (
              <div className="font-mono text-xs break-all leading-relaxed">
                <span className="text-slate-400">traceparent: </span>
                <span className="text-slate-300">{outgoingHeader.version}</span>
                <span className="text-slate-600">-</span>
                <span
                  className={
                    currentCtx.isOrphaned
                      ? 'text-rose-400 font-bold'
                      : 'text-violet-400 font-bold'
                  }
                >
                  {outgoingHeader.traceId}
                </span>
                <span className="text-slate-600">-</span>
                <span className="text-sky-400 font-bold">{outgoingHeader.parentId}</span>
                <span className="text-slate-600">-</span>
                <span className="text-emerald-400 font-bold">{outgoingHeader.flags}</span>
              </div>
            )}
          </div>
        </div>

        <AnimatePresence mode="wait">
          <motion.p
            key={`${activeStep}-${brokenPropagation}`}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.16 }}
            className="mt-3 text-xs leading-relaxed text-slate-300"
          >
            {stepExplanation}
          </motion.p>
        </AnimatePresence>
      </div>

      {/* Resulting Trace View in Observability Backend */}
      <div className="rounded-xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-950/80 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <span className="text-xs font-bold text-slate-900 dark:text-white">
            Resulting Trace Tree in Backend (OneUptime / Jaeger)
          </span>
          <span
            className={`rounded-full px-2.5 py-0.5 font-mono text-[10.5px] font-bold ${
              brokenPropagation && activeStep >= 3
                ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
            }`}
          >
            {brokenPropagation && activeStep >= 3
              ? '2 Disconnected Traces (Broken!)'
              : '1 Unified Trace'}
          </span>
        </div>

        <div className={`grid gap-3 ${brokenPropagation && activeStep >= 3 ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1'}`}>
          {/* Trace Group 1 */}
          <div className="rounded-xl border border-violet-200/80 dark:border-violet-800/60 bg-violet-50/40 dark:bg-violet-950/20 p-3">
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="font-mono text-[10.5px] font-bold text-violet-700 dark:text-violet-300">
                Trace A · {TRACE_ID_MAIN.slice(0, 14)}…
              </span>
              <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
                {NODES.filter((_, i) => i <= activeStep && !(brokenPropagation && i >= 3)).length}{' '}
                spans
              </span>
            </div>
            <div className="space-y-1.5">
              {NODES.map((node, i) => {
                if (i > activeStep) return null;
                if (brokenPropagation && i >= 3) return null;
                const ctx = getNodeContext(i);
                return (
                  <div
                    key={node.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white dark:bg-slate-900/90 border border-zinc-200/80 dark:border-slate-800 px-2.5 py-1.5 text-[11px]"
                    style={{ marginLeft: `${i * 10}px` }}
                  >
                    <div className="flex items-center gap-1.5">
                      <ArrowRight className="h-3 w-3 text-violet-500" />
                      <span className="font-bold text-slate-900 dark:text-white">{node.name}</span>
                      <span className="font-mono text-[10px] text-slate-400">{node.operation}</span>
                    </div>
                    <div className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
                      span=<span className="text-sky-600 dark:text-sky-400">{node.spanId.slice(0, 6)}</span>{' '}
                      parent=<span className="text-slate-700 dark:text-slate-300">{ctx.parentSpanId ? ctx.parentSpanId.slice(0, 6) : 'root'}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Trace Group 2 (Only when broken AND reached Payment Service) */}
          {brokenPropagation && activeStep >= 3 && (
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              className="rounded-xl border border-rose-300 dark:border-rose-500/40 bg-rose-50/50 dark:bg-rose-950/25 p-3"
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="font-mono text-[10.5px] font-bold text-rose-700 dark:text-rose-300">
                  Trace B (ORPHAN) · {TRACE_ID_ORPHAN.slice(0, 14)}…
                </span>
                <span className="font-mono text-[10px] text-rose-600 dark:text-rose-400 font-bold">
                  New root!
                </span>
              </div>
              <div className="space-y-1.5">
                {NODES.map((node, i) => {
                  if (i > activeStep || i < 3) return null;
                  const ctx = getNodeContext(i);
                  return (
                    <div
                      key={node.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white dark:bg-slate-900/90 border border-rose-200 dark:border-rose-900/60 px-2.5 py-1.5 text-[11px]"
                      style={{ marginLeft: `${(i - 3) * 10}px` }}
                    >
                      <div className="flex items-center gap-1.5">
                        <ArrowRight className="h-3 w-3 text-rose-500" />
                        <span className="font-bold text-slate-900 dark:text-white">{node.name}</span>
                        <span className="font-mono text-[10px] text-slate-400">{node.operation}</span>
                      </div>
                      <div className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
                        span=<span className="text-sky-600 dark:text-sky-400">{node.spanId.slice(0, 6)}</span>{' '}
                        parent=<span className="text-rose-600 dark:text-rose-400 font-bold">{ctx.parentSpanId ? ctx.parentSpanId.slice(0, 6) : 'null (ORPHAN)'}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </motion.div>
          )}
        </div>
      </div>
    </InteractiveLab>
  );
}
