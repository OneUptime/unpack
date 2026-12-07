import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  AlertTriangle,
  ChevronRight,
  Cpu,
  FileJson,
  Flame,
  GitBranch,
  Link2,
  MonitorSmartphone,
  ZoomOut,
} from 'lucide-react';
import { InteractiveLab } from '../../components/LearningBlocks';

type PillarTab = 'trace' | 'logs' | 'flamegraph' | 'exception_rum';

interface SpanItem {
  id: string;
  service: string;
  operation: string;
  startMs: number;
  durationMs: number;
  status: 'OK' | 'ERROR' | 'ABORTED';
  isHot?: boolean;
  tags: Record<string, string>;
}

const TOTAL_TRACE_MS = 2480;
const TRACE_ID = '9a4e1b7c2d08f3e1';

const SPANS: SpanItem[] = [
  {
    id: 'sp_01',
    service: 'api-gateway',
    operation: 'GET /api/reports/export',
    startMs: 0,
    durationMs: 2480,
    status: 'ERROR',
    tags: {
      'http.status_code': '500',
      'http.route': '/api/reports/export',
      'client.tenant': 'acme-enterprise',
    },
  },
  {
    id: 'sp_02',
    service: 'auth-service',
    operation: 'verifyJWT',
    startMs: 14,
    durationMs: 34,
    status: 'OK',
    tags: {
      'auth.method': 'bearer_rs256',
      'user.role': 'finance_admin',
    },
  },
  {
    id: 'sp_03',
    service: 'postgres',
    operation: 'SELECT * FROM orders',
    startMs: 54,
    durationMs: 256,
    status: 'OK',
    tags: {
      'db.system': 'postgresql',
      'db.rows_returned': '148200',
      'db.index_used': 'idx_orders_org_created',
    },
  },
  {
    id: 'sp_04',
    service: 'report-worker',
    operation: 'exportCSV',
    startMs: 315,
    durationMs: 2147,
    status: 'ERROR',
    isHot: true,
    tags: {
      'worker.rows': '148200',
      'cpu.profile_id': 'prof_ebpf_4481',
      'error.type': 'ExportTimeoutError',
    },
  },
  {
    id: 'sp_05',
    service: 's3-client',
    operation: 'putObject (aborted)',
    startMs: 2462,
    durationMs: 18,
    status: 'ABORTED',
    tags: {
      'aws.bucket': 'exports-prod-eu',
      'cancel.reason': 'upstream_timeout',
    },
  },
];

interface LogEntry {
  id: string;
  ts: string;
  level: 'INFO' | 'WARN' | 'ERROR';
  spanId: string;
  service: string;
  message: string;
  fields: Record<string, string | number | boolean>;
}

const LOGS: LogEntry[] = [
  {
    id: 'l1',
    ts: '14:22:08.014',
    level: 'INFO',
    spanId: 'sp_02',
    service: 'auth-service',
    message: 'JWT verified',
    fields: { tenant: 'acme-enterprise', scope: 'reports:read' },
  },
  {
    id: 'l2',
    ts: '14:22:08.310',
    level: 'INFO',
    spanId: 'sp_03',
    service: 'postgres',
    message: 'Query completed',
    fields: { rows: 148200, duration_ms: 256, cache_hit: true },
  },
  {
    id: 'l3',
    ts: '14:22:09.612',
    level: 'WARN',
    spanId: 'sp_04',
    service: 'report-worker',
    message: 'Slow regex cell formatting detected',
    fields: {
      row_index: 94112,
      regex_backtrack_ms: 1138,
      heap_used_mb: 892,
      profile_id: 'prof_ebpf_4481',
    },
  },
  {
    id: 'l4',
    ts: '14:22:10.462',
    level: 'ERROR',
    spanId: 'sp_04',
    service: 'report-worker',
    message: 'ExportTimeoutError: CSV worker exceeded 2000ms CPU deadline',
    fields: {
      rows_processed: 102440,
      rows_total: 148200,
      hotspot_fn: 'regexFormat (formatter.ts:84)',
    },
  },
  {
    id: 'l5',
    ts: '14:22:10.480',
    level: 'ERROR',
    spanId: 'sp_01',
    service: 'api-gateway',
    message: 'Request failed with HTTP 500',
    fields: { status: 500, duration_ms: 2480, upstream: 'report-worker' },
  },
];

interface FlameFrame {
  id: string;
  name: string;
  file: string;
  totalMs: number;
  selfMs: number;
  heat: 'cool' | 'warm' | 'hot' | 'critical';
  note: string;
  codeHint?: string;
  children?: FlameFrame[];
}

const FLAME_ROOT: FlameFrame = {
  id: 'f_root',
  name: 'handleExport()',
  file: 'src/workers/export.ts:29',
  totalMs: 2147,
  selfMs: 43,
  heat: 'warm',
  note: 'Top-level worker handler orchestrating DB cursor streaming and CSV formatting.',
  children: [
    {
      id: 'f_cursor',
      name: 'fetchCursorBatch()',
      file: 'src/db/cursor.ts:61',
      totalMs: 258,
      selfMs: 22,
      heat: 'cool',
      note: 'Streaming Postgres result batches — healthy and fast (only 12% of CPU).',
      children: [
        {
          id: 'f_pg',
          name: 'pgWireDecode()',
          file: 'pg-protocol/parser.ts:112',
          totalMs: 193,
          selfMs: 193,
          heat: 'cool',
          note: 'Standard binary Postgres wire decoding.',
        },
        {
          id: 'f_buf',
          name: 'bufferAlloc()',
          file: 'node:buffer:214',
          totalMs: 43,
          selfMs: 43,
          heat: 'cool',
          note: 'Small transient chunk allocation.',
        },
      ],
    },
    {
      id: 'f_serialize',
      name: 'serializeRows()',
      file: 'src/reports/csv.ts:44',
      totalMs: 1846,
      selfMs: 64,
      heat: 'hot',
      note: 'Consumes 86% of total span CPU! Click child frames below to see which exact helper is burning CPU.',
      children: [
        {
          id: 'f_escape',
          name: 'escapeCsvCell()',
          file: 'src/reports/csv.ts:109',
          totalMs: 172,
          selfMs: 172,
          heat: 'cool',
          note: 'Linear-time quote escaping — fast and well-behaved (8% CPU).',
        },
        {
          id: 'f_regex',
          name: 'regexFormat()',
          file: 'src/reports/formatter.ts:84',
          totalMs: 1310,
          selfMs: 64,
          heat: 'critical',
          note: 'CULPRIT FUNCTION (61% total CPU)! Nested quantifier regex triggers catastrophic backtracking on malformed shipping addresses.',
          codeHint: 'cell.replace(/^([a-zA-Z0-9]+)*$/, sanitize) // O(2^n) backtrack!',
          children: [
            {
              id: 'f_backtrack',
              name: 'v8::RegExpBacktrack()',
              file: 'v8/src/regexp/regexp-interpreter.cc',
              totalMs: 1138,
              selfMs: 1138,
              heat: 'critical',
              note: 'ROOT CAUSE LINE (53% self CPU): V8 regex engine stuck exploring exponential backtracking paths on a 42-char string with trailing punctuation!',
              codeHint: 'Fix: replace nested quantifier with linear /^[a-zA-Z0-9]+$/',
            },
            {
              id: 'f_utf8',
              name: 'utf8Slice()',
              file: 'node:buffer:402',
              totalMs: 108,
              selfMs: 108,
              heat: 'warm',
              note: 'String slicing while preparing regex matches.',
            },
          ],
        },
        {
          id: 'f_gc',
          name: 'gcPause()',
          file: 'v8/heap/mark-sweep-compact.cc',
          totalMs: 300,
          selfMs: 300,
          heat: 'hot',
          note: 'Stop-the-world V8 Mark-Sweep-Compact garbage collection triggered by millions of short-lived strings created during formatting.',
        },
      ],
    },
  ],
};

function findFramePath(
  node: FlameFrame,
  targetId: string,
  trail: FlameFrame[] = [],
): FlameFrame[] | null {
  const nextTrail = [...trail, node];
  if (node.id === targetId) return nextTrail;
  if (!node.children) return null;
  for (const child of node.children) {
    const found = findFramePath(child, targetId, nextTrail);
    if (found) return found;
  }
  return null;
}

const HEAT_STYLES: Record<FlameFrame['heat'], string> = {
  cool: 'bg-sky-500/85 hover:bg-sky-500 text-white border-sky-400/50',
  warm: 'bg-amber-500/90 hover:bg-amber-500 text-slate-950 border-amber-300/60',
  hot: 'bg-orange-500/90 hover:bg-orange-500 text-white border-orange-300/60',
  critical:
    'bg-gradient-to-r from-rose-600 to-red-500 hover:from-rose-500 hover:to-red-500 text-white border-rose-300/80 shadow-sm',
};

export function FivePillarWarRoomLab() {
  const [activeTab, setActiveTab] = useState<PillarTab>('trace');
  const [selectedSpanId, setSelectedSpanId] = useState<string>('sp_04');
  const [filterLogsToSpan, setFilterLogsToSpan] = useState<boolean>(false);
  const [zoomedFrameId, setZoomedFrameId] = useState<string>('f_root');
  const [selectedFrameId, setSelectedFrameId] = useState<string>('f_regex');
  const [flameDirection, setFlameDirection] = useState<'icicle' | 'flame'>('flame');

  const selectedSpan = SPANS.find((s) => s.id === selectedSpanId) ?? SPANS[3];

  const visibleLogs = useMemo(() => {
    if (!filterLogsToSpan) return LOGS;
    return LOGS.filter((l) => l.spanId === selectedSpanId);
  }, [filterLogsToSpan, selectedSpanId]);

  const zoomPath = useMemo(
    () => findFramePath(FLAME_ROOT, zoomedFrameId) ?? [FLAME_ROOT],
    [zoomedFrameId],
  );
  const zoomedNode = zoomPath[zoomPath.length - 1];

  const selectedFramePath = useMemo(
    () => findFramePath(FLAME_ROOT, selectedFrameId) ?? [FLAME_ROOT],
    [selectedFrameId],
  );
  const inspectedFrame = selectedFramePath[selectedFramePath.length - 1];

  // Flatten levels under zoomedNode for crisp stacked rendering
  const flameLevels = useMemo(() => {
    interface PositionedFrame {
      frame: FlameFrame;
      leftPct: number;
      widthPct: number;
    }
    const levels: PositionedFrame[][] = [];
    const baseMs = zoomedNode.totalMs;

    function traverse(node: FlameFrame, depth: number, leftPct: number) {
      if (!levels[depth]) levels[depth] = [];
      const widthPct = Math.max(4, (node.totalMs / baseMs) * 100);
      levels[depth].push({ frame: node, leftPct, widthPct });
      if (node.children) {
        let cursor = leftPct;
        for (const child of node.children) {
          const childWidth = (child.totalMs / baseMs) * 100;
          traverse(child, depth + 1, cursor);
          cursor += childWidth;
        }
      }
    }

    traverse(zoomedNode, 0, 0);
    return flameDirection === 'flame' ? [...levels].reverse() : levels;
  }, [zoomedNode, flameDirection]);

  const handleReset = () => {
    setActiveTab('trace');
    setSelectedSpanId('sp_04');
    setFilterLogsToSpan(false);
    setZoomedFrameId('f_root');
    setSelectedFrameId('f_regex');
  };

  const tabs: { id: PillarTab; label: string; badge: string; icon: typeof GitBranch }[] = [
    { id: 'trace', label: '1. Trace Waterfall', badge: '5 spans', icon: GitBranch },
    { id: 'logs', label: '2. Correlated Logs', badge: `${LOGS.length} JSON`, icon: FileJson },
    { id: 'flamegraph', label: '3. CPU Flamegraph', badge: 'Clickable', icon: Flame },
    { id: 'exception_rum', label: '4. Exception & RUM', badge: 'Browser', icon: MonitorSmartphone },
  ];

  return (
    <InteractiveLab
      title="5-Pillar War Room & Clickable CPU Flamegraph"
      subtitle="Investigate a live slow endpoint (GET /api/reports/export → 500 in 2,480ms) by pivoting seamlessly across Metrics, Traces, Logs, Continuous Profiling & RUM."
      badge="Lab 02 · 5-Pillar Cockpit"
      onReset={handleReset}
    >
      {/* Shared Metrics Trigger & Correlation Context Bar (Pillar #1 always visible!) */}
      <div className="mb-4 rounded-xl border border-rose-300/80 dark:border-rose-900/70 bg-rose-50/75 dark:bg-rose-950/30 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1 rounded-full bg-rose-600 text-white font-mono text-[10px] font-bold px-2 py-0.5">
            <Activity className="h-3 w-3" />
            METRIC TRIGGER
          </span>
          <span className="font-semibold text-rose-950 dark:text-rose-200">
            p99 Latency Alert: <span className="font-mono font-bold">2,480ms</span> on{' '}
            <code className="font-mono">GET /api/reports/export</code>
          </span>
        </div>
        <div className="flex items-center gap-2 font-mono text-[11px] text-slate-600 dark:text-slate-300">
          <span className="inline-flex items-center gap-1 rounded-md bg-white/90 dark:bg-slate-900 border border-zinc-200 dark:border-slate-700 px-2 py-0.5">
            <Link2 className="h-3 w-3 text-violet-600 dark:text-violet-400" />
            trace_id: <strong>{TRACE_ID}</strong>
          </span>
          <span className="hidden sm:inline rounded-md bg-white/90 dark:bg-slate-900 border border-zinc-200 dark:border-slate-700 px-2 py-0.5">
            span: <strong className="text-violet-600 dark:text-violet-400">{selectedSpan.id}</strong>
          </span>
        </div>
      </div>

      {/* Interactive Pillar Tabs */}
      <div className="mb-4 grid grid-cols-2 lg:grid-cols-4 gap-2">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left transition cursor-pointer ${
                active
                  ? 'border-violet-600 bg-violet-600 text-white shadow-sm'
                  : 'border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-300 hover:border-violet-400 dark:hover:border-violet-600'
              }`}
            >
              <span className="inline-flex items-center gap-1.5 text-xs font-bold truncate">
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{tab.label}</span>
              </span>
              <span
                className={`font-mono text-[9.5px] px-1.5 py-0.5 rounded shrink-0 ${
                  active
                    ? 'bg-white/20 text-white'
                    : 'bg-zinc-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                }`}
              >
                {tab.badge}
              </span>
            </button>
          );
        })}
      </div>

      <AnimatePresence mode="wait">
        {/* TAB 1: TRACE WATERFALL */}
        {activeTab === 'trace' && (
          <motion.div
            key="trace"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
            className="grid grid-cols-1 lg:grid-cols-12 gap-4"
          >
            {/* Left: Waterfall */}
            <div className="lg:col-span-8 rounded-xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-4">
              <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 mb-3 pb-2 border-b border-zinc-100 dark:border-slate-800">
                <span>Service / Span (click any span to inspect)</span>
                <div className="flex items-center gap-6">
                  <span>0ms</span>
                  <span>1,240ms</span>
                  <span>2,480ms</span>
                </div>
              </div>

              <div className="space-y-2">
                {SPANS.map((span, idx) => {
                  const leftPct = (span.startMs / TOTAL_TRACE_MS) * 100;
                  const widthPct = Math.max(2.5, (span.durationMs / TOTAL_TRACE_MS) * 100);
                  const isSelected = span.id === selectedSpanId;

                  const barColor =
                    span.isHot
                      ? 'bg-gradient-to-r from-rose-600 to-amber-500'
                      : span.status === 'ERROR'
                        ? 'bg-rose-500/80'
                        : span.status === 'ABORTED'
                          ? 'bg-slate-400 dark:bg-slate-600'
                          : 'bg-blue-500 dark:bg-blue-400';

                  return (
                    <button
                      key={span.id}
                      type="button"
                      onClick={() => setSelectedSpanId(span.id)}
                      className={`w-full text-left rounded-xl border p-2.5 transition cursor-pointer ${
                        isSelected
                          ? 'border-violet-500 bg-violet-50/75 dark:bg-violet-950/35 ring-1 ring-violet-500/30'
                          : 'border-zinc-100 dark:border-slate-800/80 hover:border-zinc-300 dark:hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span
                            className="font-mono text-[10px] text-slate-400"
                            style={{ paddingLeft: `${idx === 0 ? 0 : 10}px` }}
                          >
                            {idx === 0 ? '●' : '└─'}
                          </span>
                          <span className="font-mono text-xs font-bold text-slate-900 dark:text-white truncate">
                            {span.service}
                          </span>
                          <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400 truncate">
                            {span.operation}
                          </span>
                          {span.isHot && (
                            <span className="rounded-full bg-rose-500/15 border border-rose-500/30 px-1.5 py-0.5 font-mono text-[9.5px] font-bold text-rose-600 dark:text-rose-400 shrink-0">
                              86% OF TOTAL TIME
                            </span>
                          )}
                        </div>
                        <span
                          className={`font-mono text-xs font-bold shrink-0 ${
                            span.isHot
                              ? 'text-rose-600 dark:text-rose-400'
                              : 'text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          {span.durationMs}ms
                        </span>
                      </div>

                      <div className="relative h-3 w-full rounded-full bg-zinc-100 dark:bg-slate-800/90 overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                          transition={{ type: 'spring', stiffness: 180, damping: 24 }}
                          className={`absolute top-0 bottom-0 rounded-full ${barColor}`}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right: Selected Span Inspector + Direct Pivot Buttons */}
            <div className="lg:col-span-4 rounded-xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-4 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-violet-600 dark:text-violet-400">
                    Span Inspector
                  </span>
                  <span
                    className={`font-mono text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      selectedSpan.status === 'OK'
                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                        : 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {selectedSpan.status}
                  </span>
                </div>
                <div className="font-mono text-sm font-bold text-slate-900 dark:text-white">
                  {selectedSpan.service} · {selectedSpan.operation}
                </div>
                <div className="mt-1 font-mono text-xs text-slate-500 dark:text-slate-400">
                  span_id: {selectedSpan.id} · {selectedSpan.durationMs}ms
                </div>

                <div className="mt-3 space-y-1.5 border-t border-zinc-100 dark:border-slate-800 pt-3">
                  {Object.entries(selectedSpan.tags).map(([k, v]) => (
                    <div
                      key={k}
                      className="flex items-center justify-between gap-2 font-mono text-[11px]"
                    >
                      <span className="text-slate-500 dark:text-slate-400">{k}</span>
                      <span className="font-semibold text-slate-900 dark:text-slate-200 truncate">
                        {v}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-2 border-t border-zinc-100 dark:border-slate-800 pt-3">
                <button
                  type="button"
                  onClick={() => {
                    setFilterLogsToSpan(true);
                    setActiveTab('logs');
                  }}
                  className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-zinc-200 dark:border-slate-700 bg-zinc-50 dark:bg-slate-900 px-3 py-2 text-xs font-bold text-slate-800 dark:text-slate-100 hover:border-violet-400 transition cursor-pointer"
                >
                  <FileJson className="h-3.5 w-3.5 text-emerald-500" />
                  View Correlated Logs ({selectedSpan.id})
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedSpanId('sp_04');
                    setActiveTab('flamegraph');
                  }}
                  className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-3 py-2 text-xs font-bold text-white shadow-sm hover:opacity-95 transition cursor-pointer"
                >
                  <Flame className="h-3.5 w-3.5" />
                  Open CPU Flamegraph (report-worker) →
                </button>
              </div>
            </div>
          </motion.div>
        )}

        {/* TAB 2: CORRELATED STRUCTURED JSON LOGS */}
        {activeTab === 'logs' && (
          <motion.div
            key="logs"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
            className="space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs text-slate-600 dark:text-slate-300">
                Every log automatically carries{' '}
                <code className="font-mono font-bold text-violet-600 dark:text-violet-400">
                  trace_id={TRACE_ID}
                </code>{' '}
                and its parent <code className="font-mono font-bold">span_id</code>.
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setFilterLogsToSpan((v) => !v)}
                  className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition cursor-pointer ${
                    filterLogsToSpan
                      ? 'border-violet-500 bg-violet-600 text-white'
                      : 'border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {filterLogsToSpan
                    ? `Filtered: ${selectedSpan.id} (Show All)`
                    : `Filter to ${selectedSpan.id}`}
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('flamegraph')}
                  className="rounded-lg bg-orange-500 hover:bg-orange-600 px-2.5 py-1 text-xs font-bold text-white transition cursor-pointer"
                >
                  Inspect CPU Profile →
                </button>
              </div>
            </div>

            <div className="rounded-xl border border-slate-800 bg-[#0d1117] p-3 sm:p-4 space-y-2.5 font-mono text-xs">
              {visibleLogs.length === 0 ? (
                <div className="text-slate-400 py-4 text-center">
                  No logs emitted specifically on <span className="text-white">{selectedSpan.id}</span>.
                  Click &ldquo;Show All&rdquo; to see the full trace log stream.
                </div>
              ) : (
                visibleLogs.map((log) => {
                  const isSpanMatch = log.spanId === selectedSpanId;
                  return (
                    <button
                      key={log.id}
                      type="button"
                      onClick={() => setSelectedSpanId(log.spanId)}
                      className={`w-full text-left rounded-lg border p-3 transition cursor-pointer ${
                        isSpanMatch
                          ? 'border-violet-500/70 bg-slate-900/95'
                          : 'border-slate-800 bg-slate-900/45 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex flex-wrap items-center gap-2 mb-1.5">
                        <span className="text-slate-500">{log.ts}</span>
                        <span
                          className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                            log.level === 'ERROR'
                              ? 'bg-rose-500/20 text-rose-400'
                              : log.level === 'WARN'
                                ? 'bg-amber-500/20 text-amber-300'
                                : 'bg-emerald-500/20 text-emerald-400'
                          }`}
                        >
                          {log.level}
                        </span>
                        <span className="text-sky-400 font-semibold">{log.service}</span>
                        <span className="text-violet-400 text-[11px]">
                          span_id={log.spanId}
                        </span>
                      </div>
                      <div className="text-slate-100 font-semibold mb-1.5">{log.message}</div>
                      <div className="text-[11px] text-slate-400 break-all">
                        {'{ '}
                        <span className="text-slate-500">&quot;trace_id&quot;</span>:{' '}
                        <span className="text-violet-300">&quot;{TRACE_ID}&quot;</span>,{' '}
                        {Object.entries(log.fields).map(([k, v], i, arr) => (
                          <span key={k}>
                            <span className="text-sky-300">&quot;{k}&quot;</span>:{' '}
                            <span className="text-amber-300">
                              {typeof v === 'string' ? `"${v}"` : String(v)}
                            </span>
                            {i < arr.length - 1 ? ', ' : ''}
                          </span>
                        ))}
                        {' }'}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </motion.div>
        )}

        {/* TAB 3: CLICKABLE CPU FLAMEGRAPH */}
        {activeTab === 'flamegraph' && (
          <motion.div
            key="flamegraph"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
            className="space-y-4"
          >
            {/* Flamegraph Toolbar + Breadcrumb */}
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-1 text-xs font-mono">
                <span className="text-slate-500 dark:text-slate-400 mr-1">Zoom Path:</span>
                {zoomPath.map((node, i) => (
                  <span key={node.id} className="inline-flex items-center gap-1">
                    {i > 0 && <ChevronRight className="h-3 w-3 text-slate-400" />}
                    <button
                      type="button"
                      onClick={() => {
                        setZoomedFrameId(node.id);
                        setSelectedFrameId(node.id);
                      }}
                      className={`rounded px-1.5 py-0.5 transition cursor-pointer ${
                        i === zoomPath.length - 1
                          ? 'bg-violet-600/15 text-violet-700 dark:text-violet-300 font-bold'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      {node.name}
                    </button>
                  </span>
                ))}
              </div>

              <div className="flex items-center gap-2">
                {zoomedFrameId !== 'f_root' && (
                  <button
                    type="button"
                    onClick={() => setZoomedFrameId('f_root')}
                    className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-zinc-50 dark:hover:bg-slate-800 transition cursor-pointer"
                  >
                    <ZoomOut className="h-3.5 w-3.5" />
                    Reset Zoom
                  </button>
                )}
                <div className="inline-flex rounded-lg border border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-0.5 text-[11px] font-semibold">
                  <button
                    type="button"
                    onClick={() => setFlameDirection('flame')}
                    className={`rounded px-2 py-0.5 transition cursor-pointer ${
                      flameDirection === 'flame'
                        ? 'bg-orange-500 text-white'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    Flame (Bottom-Up)
                  </button>
                  <button
                    type="button"
                    onClick={() => setFlameDirection('icicle')}
                    className={`rounded px-2 py-0.5 transition cursor-pointer ${
                      flameDirection === 'icicle'
                        ? 'bg-orange-500 text-white'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    Icicle (Top-Down)
                  </button>
                </div>
              </div>
            </div>

            {/* Interactive Stacked Flamegraph Canvas */}
            <div className="rounded-xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-3 sm:p-4">
              <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 mb-3">
                <span>
                  Width = <strong>% CPU time inside span</strong> · Click any frame to inspect &amp;
                  zoom in!
                </span>
                <span className="font-mono">prof_ebpf_4481 · 99Hz CPU</span>
              </div>

              <div className="space-y-1.5">
                {flameLevels.map((row, rowIdx) => (
                  <div key={rowIdx} className="relative h-9 w-full">
                    {row.map(({ frame, leftPct, widthPct }) => {
                      const pctOfTotal = ((frame.totalMs / FLAME_ROOT.totalMs) * 100).toFixed(0);
                      const isInspected = frame.id === selectedFrameId;
                      return (
                        <motion.button
                          key={frame.id}
                          layout
                          type="button"
                          onClick={() => {
                            setSelectedFrameId(frame.id);
                            if (frame.children && frame.children.length > 0) {
                              setZoomedFrameId(frame.id);
                            }
                          }}
                          style={{
                            left: `${leftPct}%`,
                            width: `calc(${widthPct}% - 2px)`,
                          }}
                          transition={{ type: 'spring', stiffness: 260, damping: 28 }}
                          className={`absolute top-0 bottom-0 rounded-md border px-2 flex items-center justify-between gap-1 font-mono text-[11px] font-bold overflow-hidden cursor-pointer transition ${
                            HEAT_STYLES[frame.heat]
                          } ${isInspected ? 'ring-2 ring-violet-500 dark:ring-white z-10' : ''}`}
                          title={`${frame.name} — ${frame.totalMs}ms (${pctOfTotal}% CPU)`}
                        >
                          <span className="truncate">{frame.name}</span>
                          {widthPct > 14 && (
                            <span className="text-[10px] opacity-90 shrink-0">
                              {pctOfTotal}%
                            </span>
                          )}
                        </motion.button>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>

            {/* Selected Frame Deep Inspector */}
            <div className="rounded-xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <Cpu className="h-4 w-4 text-orange-500" />
                    <span className="font-mono text-sm font-extrabold text-slate-900 dark:text-white">
                      {inspectedFrame.name}
                    </span>
                    <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                      {inspectedFrame.file}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                    {inspectedFrame.note}
                  </p>
                  {inspectedFrame.codeHint && (
                    <div className="mt-2 rounded-lg bg-[#0d1117] px-3 py-2 font-mono text-xs text-rose-300 border border-slate-800 overflow-x-auto">
                      {inspectedFrame.codeHint}
                    </div>
                  )}
                </div>

                <div className="flex sm:flex-col gap-2 shrink-0">
                  <div className="rounded-lg bg-zinc-50 dark:bg-slate-900 border border-zinc-200 dark:border-slate-800 px-3 py-1.5 text-right">
                    <div className="text-[10px] text-slate-500 dark:text-slate-400">Total CPU</div>
                    <div className="font-mono text-sm font-extrabold text-slate-900 dark:text-white">
                      {inspectedFrame.totalMs}ms (
                      {((inspectedFrame.totalMs / FLAME_ROOT.totalMs) * 100).toFixed(1)}%)
                    </div>
                  </div>
                  <div className="rounded-lg bg-zinc-50 dark:bg-slate-900 border border-zinc-200 dark:border-slate-800 px-3 py-1.5 text-right">
                    <div className="text-[10px] text-slate-500 dark:text-slate-400">Self CPU</div>
                    <div className="font-mono text-sm font-extrabold text-orange-600 dark:text-orange-400">
                      {inspectedFrame.selfMs}ms (
                      {((inspectedFrame.selfMs / FLAME_ROOT.totalMs) * 100).toFixed(1)}%)
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {/* TAB 4: EXCEPTION STACK TRACE & RUM CORE WEB VITALS */}
        {activeTab === 'exception_rum' && (
          <motion.div
            key="exception_rum"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
            className="grid grid-cols-1 lg:grid-cols-2 gap-4"
          >
            {/* Exception Stack Trace */}
            <div className="rounded-xl border border-rose-300/80 dark:border-rose-900/70 bg-white dark:bg-slate-950 p-4">
              <div className="flex items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-rose-600 dark:text-rose-400" />
                  <h4 className="text-xs font-extrabold uppercase tracking-wider text-rose-700 dark:text-rose-400">
                    Captured Exception
                  </h4>
                </div>
                <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-rose-500/15 text-rose-600 dark:text-rose-400 font-bold">
                  142 occurrences / 15m
                </span>
              </div>

              <div className="font-mono text-xs font-bold text-slate-900 dark:text-white mb-2">
                ExportTimeoutError: Worker exceeded 2000ms CPU deadline
              </div>

              <div className="rounded-lg bg-[#0d1117] p-3 font-mono text-[11px] leading-6 text-slate-300 space-y-1 overflow-x-auto">
                <div className="rounded bg-rose-500/20 border border-rose-500/40 px-2 py-0.5 text-rose-200 font-bold">
                  → at regexFormat (src/reports/formatter.ts:84:18)
                </div>
                <div className="px-2 text-slate-400">
                  at serializeRows (src/reports/csv.ts:44:12)
                </div>
                <div className="px-2 text-slate-400">
                  at handleExport (src/workers/export.ts:29:9)
                </div>
                <div className="mt-2 pt-2 border-t border-slate-800 text-[10.5px] text-amber-300">
                  84 │ const clean = cell.replace(/^([a-zA-Z0-9]+)*$/, &apos;&apos;);
                </div>
              </div>
              <p className="mt-2.5 text-xs text-slate-600 dark:text-slate-400">
                Linked directly to <code className="font-mono">trace_id={TRACE_ID}</code> and
                commit <code className="font-mono">git:a83c19f</code> so on-call knows the exact
                culprit line in seconds.
              </p>
            </div>

            {/* Real User Monitoring (RUM) */}
            <div className="rounded-xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-4">
              <div className="flex items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2">
                  <MonitorSmartphone className="h-4 w-4 text-sky-600 dark:text-sky-400" />
                  <h4 className="text-xs font-extrabold uppercase tracking-wider text-sky-700 dark:text-sky-400">
                    RUM · What the Customer Felt
                  </h4>
                </div>
                <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
                  Chrome 124 · macOS · Berlin
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5 mb-3">
                {[
                  { label: 'TTFB (Server Wait)', val: '2,510ms', status: 'Poor', bad: true },
                  { label: 'INP (Click Delay)', val: '610ms', status: 'Poor', bad: true },
                  { label: 'LCP (Main Paint)', val: '3.4s', status: 'Slow', bad: true },
                  { label: 'CLS (Layout Shift)', val: '0.02', status: 'Good', bad: false },
                ].map((v) => (
                  <div
                    key={v.label}
                    className={`rounded-lg border p-2.5 ${
                      v.bad
                        ? 'border-rose-200 dark:border-rose-900/60 bg-rose-50/50 dark:bg-rose-950/25'
                        : 'border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/50 dark:bg-emerald-950/25'
                    }`}
                  >
                    <div className="text-[10.5px] text-slate-500 dark:text-slate-400">{v.label}</div>
                    <div className="flex items-baseline justify-between mt-0.5">
                      <span className="font-mono text-base font-extrabold text-slate-900 dark:text-white">
                        {v.val}
                      </span>
                      <span
                        className={`font-mono text-[10px] font-bold ${
                          v.bad
                            ? 'text-rose-600 dark:text-rose-400'
                            : 'text-emerald-600 dark:text-emerald-400'
                        }`}
                      >
                        {v.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="rounded-lg bg-zinc-50 dark:bg-slate-900 border border-zinc-200/80 dark:border-slate-800 p-2.5 text-xs space-y-1">
                <div className="font-bold text-slate-800 dark:text-slate-200">
                  Browser Session Breadcrumbs:
                </div>
                <div className="font-mono text-[11px] text-slate-600 dark:text-slate-400">
                  14:22:08.001 · Click &ldquo;Download Q3 CSV&rdquo; → fetch /api/reports/export
                  <br />
                  14:22:09.800 · <span className="text-amber-600 dark:text-amber-400 font-semibold">Rage click ×3 on spinner</span>
                  <br />
                  14:22:10.511 · <span className="text-rose-600 dark:text-rose-400 font-semibold">Toast rendered: &ldquo;Export failed (500)&rdquo;</span>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </InteractiveLab>
  );
}
