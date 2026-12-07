import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Cpu,
  Database,
  GitMerge,
  HardDrive,
  Layers,
  Server,
  Sparkles,
  Users,
  Zap,
} from 'lucide-react';
import { InteractiveLab } from '../../components/LearningBlocks';

type LabTab = 'explain' | 'pooler';

interface ExplainNode {
  id: string;
  stepOrder: number;
  depth: number;
  name: string;
  target: string;
  startupMs: number;
  totalMs: number;
  estRows: number;
  actRows: number;
  sharedHit: number;
  sharedRead: number;
  warning?: string;
  rawLine: string;
  explanation: string;
}

const PLAN_BEFORE: ExplainNode[] = [
  {
    id: 'limit-b',
    stepOrder: 5,
    depth: 0,
    name: 'Limit',
    target: 'LIMIT 20',
    startupMs: 38.42,
    totalMs: 38.45,
    estRows: 20,
    actRows: 20,
    sharedHit: 0,
    sharedRead: 0,
    rawLine: 'Limit  (cost=1421.8..1422.1 rows=20) (actual time=38.42..38.45 rows=20 loops=1)',
    explanation:
      'Returns the first 20 rows, but could NOT stop early because the child Sort node had to sort all 48,920 rows first!',
  },
  {
    id: 'sort-b',
    stepOrder: 4,
    depth: 1,
    name: 'Sort',
    target: 'Sort Key: o.created_at DESC (quicksort, Memory: 84kB)',
    startupMs: 38.2,
    totalMs: 38.41,
    estRows: 120,
    actRows: 48920,
    sharedHit: 0,
    sharedRead: 0,
    warning: 'Planner estimated 120 rows but actually sorted 48,920 rows!',
    rawLine:
      '-> Sort  (cost=1421.8..1422.1 rows=120) (actual time=38.20..38.41 rows=48920 loops=1)',
    explanation:
      'Had to wait until every matching row arrived from the Hash Join before sorting them in memory. A composite index on (status, created_at DESC) eliminates this sort completely!',
  },
  {
    id: 'hashjoin-b',
    stepOrder: 3,
    depth: 2,
    name: 'Hash Join',
    target: 'Hash Cond: (o.user_id = u.id)',
    startupMs: 0.24,
    totalMs: 36.9,
    estRows: 120,
    actRows: 48920,
    sharedHit: 0,
    sharedRead: 0,
    rawLine:
      '-> Hash Join  (cost=18.2..1416.4 rows=120) (actual time=0.24..36.90 rows=48920 loops=1)',
    explanation:
      'Joins orders against the in-memory hash table of users. Most of its 36.90ms total time is actually spent inside its child Seq Scan!',
  },
  {
    id: 'seqscan-b',
    stepOrder: 1,
    depth: 3,
    name: 'Seq Scan',
    target: "on orders o  (Filter: status = 'paid')",
    startupMs: 0.03,
    totalMs: 34.1,
    estRows: 120,
    actRows: 48920,
    sharedHit: 312,
    sharedRead: 1488,
    warning: '408× Row Misestimate (Stale ANALYZE stats) + 1,488 slow disk reads!',
    rawLine:
      "-> Seq Scan on orders o  (rows=120) (actual time=0.03..34.10 rows=48920) Buffers: shared hit=312 read=1488",
    explanation:
      'Primary bottleneck! Missing index on (status, created_at) forced Postgres to scan 1,800 heap pages (1,488 read from cold disk!). Plus stale pg_statistic made the planner think only 120 rows existed.',
  },
  {
    id: 'idxusers-b',
    stepOrder: 2,
    depth: 3,
    name: 'Hash → Index Scan',
    target: 'on users u using users_pkey',
    startupMs: 0.02,
    totalMs: 0.18,
    estRows: 180,
    actRows: 176,
    sharedHit: 18,
    sharedRead: 0,
    rawLine:
      '-> Index Scan on users u  (rows=180) (actual time=0.02..0.18 rows=176) Buffers: shared hit=18',
    explanation:
      'Fast and healthy! Accurate row estimate (180 vs 176) and 100% Shared Buffers RAM cache hit (0 disk reads).',
  },
];

const PLAN_AFTER: ExplainNode[] = [
  {
    id: 'limit-a',
    stepOrder: 3,
    depth: 0,
    name: 'Limit',
    target: 'LIMIT 20 (Early Termination!)',
    startupMs: 0.06,
    totalMs: 0.68,
    estRows: 20,
    actRows: 20,
    sharedHit: 0,
    sharedRead: 0,
    rawLine: 'Limit  (cost=0.71..11.42 rows=20) (actual time=0.06..0.68 rows=20 loops=1)',
    explanation:
      'Because rows arrive ALREADY sorted by created_at DESC from the composite index, Limit stops after fetching just 20 rows — skipping 48,900 unnecessary rows!',
  },
  {
    id: 'nestloop-a',
    stepOrder: 2,
    depth: 1,
    name: 'Nested Loop',
    target: 'Join 20 orders → users_pkey',
    startupMs: 0.05,
    totalMs: 0.66,
    estRows: 20,
    actRows: 20,
    sharedHit: 0,
    sharedRead: 0,
    rawLine: '-> Nested Loop  (cost=0.71..25180 rows=48500) (actual time=0.05..0.66 rows=20 loops=1)',
    explanation:
      'With fresh ANALYZE stats and a sorted index, Nested Loop is the optimal choice for LIMIT 20 — it only runs 20 ultra-fast primary-key lookups.',
  },
  {
    id: 'idxorders-a',
    stepOrder: 1,
    depth: 2,
    name: 'Index Scan Backward',
    target: 'using idx_orders_status_created (status, created_at)',
    startupMs: 0.03,
    totalMs: 0.21,
    estRows: 48500,
    actRows: 20,
    sharedHit: 22,
    sharedRead: 0,
    rawLine:
      '-> Index Scan using idx_orders_status_created on orders o  (actual time=0.03..0.21 rows=20) Buffers: shared hit=22',
    explanation:
      'Reads 20 newest paid orders directly in sorted order without touching the rest of the table! Zero Sort step, zero disk reads, 56× faster.',
  },
  {
    id: 'idxusers-a',
    stepOrder: 1,
    depth: 2,
    name: 'Index Scan',
    target: 'using users_pkey (loops=20)',
    startupMs: 0.01,
    totalMs: 0.4,
    estRows: 1,
    actRows: 1,
    sharedHit: 60,
    sharedRead: 0,
    rawLine:
      '-> Index Scan using users_pkey on users u  (actual time=0.01..0.02 rows=1 loops=20) Buffers: shared hit=60',
    explanation:
      'Executed 20 times (once per order). Remember: in EXPLAIN ANALYZE, per-loop time is multiplied by loops (0.02ms × 20 = 0.40ms total).',
  },
];

const POOL_SIZE = 40;

export function ExplainAndPoolerLab() {
  const [tab, setTab] = useState<LabTab>('explain');
  const [tuned, setTuned] = useState<boolean>(false);
  const [selectedNodeId, setSelectedNodeId] = useState<string>('seqscan-b');

  // Pooler state
  const [appConns, setAppConns] = useState<number>(600);
  const [usePgBouncer, setUsePgBouncer] = useState<boolean>(false);

  const activePlan = tuned ? PLAN_AFTER : PLAN_BEFORE;
  const selectedNode =
    activePlan.find((n) => n.id === selectedNodeId) ?? activePlan[tuned ? 2 : 3];

  const handleToggleTuned = (nextTuned: boolean) => {
    setTuned(nextTuned);
    setSelectedNodeId(nextTuned ? 'idxorders-a' : 'seqscan-b');
  };

  const handleReset = () => {
    setTuned(false);
    setSelectedNodeId('seqscan-b');
    setAppConns(600);
    setUsePgBouncer(false);
  };

  // Pooler calculations (realistic ~9.5 MB RSS per Postgres forked backend process)
  const activeQueries = Math.max(2, Math.round(appConns * 0.05));
  const pgBackends = usePgBouncer ? Math.min(POOL_SIZE, appConns) : appConns;
  const pgRamMb = Math.round(pgBackends * 9.5);
  const pgRamGb = (pgRamMb / 1024).toFixed(2);
  const maxConnsLimit = 300;
  const isOverLimit = !usePgBouncer && pgBackends > maxConnsLimit;
  const isStrained = !usePgBouncer && pgBackends > 150 && pgBackends <= maxConnsLimit;
  const p99Ms = usePgBouncer
    ? (3.2 + Math.max(0, (activeQueries - POOL_SIZE) * 0.35)).toFixed(1)
    : isOverLimit
      ? 'ERR / 503'
      : (4.5 + Math.pow(pgBackends / 55, 2.1)).toFixed(1);

  return (
    <InteractiveLab
      title="EXPLAIN ANALYZE Tree Inspector & PgBouncer Pooler Simulator"
      subtitle="Inspect a live query execution tree bottom-up, then simulate 2,000 app connections hitting Postgres with and without PgBouncer"
      badge="Lab 6 · Production Tuning"
      onReset={handleReset}
      controls={
        <div className="inline-flex items-center rounded-xl border border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-1">
          <button
            type="button"
            onClick={() => setTab('explain')}
            className={`rounded-lg px-2.5 py-1 text-xs font-bold transition cursor-pointer ${
              tab === 'explain'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            A. EXPLAIN ANALYZE
          </button>
          <button
            type="button"
            onClick={() => setTab('pooler')}
            className={`rounded-lg px-2.5 py-1 text-xs font-bold transition cursor-pointer ${
              tab === 'pooler'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            B. PgBouncer Pooler
          </button>
        </div>
      }
    >
      <AnimatePresence mode="wait">
        {tab === 'explain' ? (
          <motion.div
            key="tab-explain"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className="space-y-4"
          >
            {/* Query & Tuning Switch */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 rounded-xl border border-slate-800 bg-[#0d1117] px-4 py-3">
              <div className="font-mono text-xs text-slate-200 overflow-x-auto">
                <span className="text-sky-400">EXPLAIN (ANALYZE, BUFFERS)</span> SELECT o.id,
                u.email FROM orders o JOIN users u ON u.id = o.user_id WHERE o.status = &apos;paid&apos;
                ORDER BY o.created_at DESC LIMIT 20;
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => handleToggleTuned(false)}
                  className={`rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition cursor-pointer ${
                    !tuned
                      ? 'bg-rose-600 text-white'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  Before (38.5 ms)
                </button>
                <button
                  type="button"
                  onClick={() => handleToggleTuned(true)}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition cursor-pointer ${
                    tuned
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  <Sparkles className="h-3 w-3" />
                  Add Index + ANALYZE (0.68 ms)
                </button>
              </div>
            </div>

            {/* Split Tree & Inspector */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              {/* Left: Clickable Tree */}
              <div className="lg:col-span-7 rounded-2xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-950/90 p-4 space-y-2">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <GitMerge className="h-4 w-4 text-blue-500" />
                    Execution Plan Tree (Read Bottom-Up!)
                  </span>
                  <span
                    className={`font-mono text-[11px] font-bold px-2 py-0.5 rounded-full ${
                      tuned
                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                        : 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                    }`}
                  >
                    Total: {tuned ? '0.68 ms (56× faster)' : '38.45 ms'}
                  </span>
                </div>

                <div className="space-y-2">
                  {activePlan.map((node) => {
                    const isSelected = node.id === selectedNode.id;
                    const misestimateRatio =
                      node.estRows > 0
                        ? Math.max(node.actRows / node.estRows, node.estRows / Math.max(1, node.actRows))
                        : 1;
                    const hasWarn = Boolean(node.warning);

                    return (
                      <button
                        key={node.id}
                        type="button"
                        onClick={() => setSelectedNodeId(node.id)}
                        style={{
                          marginLeft: `${node.depth * 16}px`,
                          width: `calc(100% - ${node.depth * 16}px)`,
                        }}
                        className={`block text-left rounded-xl border p-2.5 transition cursor-pointer ${
                          isSelected
                            ? 'border-blue-500 bg-blue-500/12 dark:bg-blue-500/18 ring-2 ring-blue-500/20'
                            : hasWarn
                              ? 'border-rose-400/60 bg-rose-500/6 dark:bg-rose-950/20 hover:border-rose-500'
                              : 'border-zinc-200 dark:border-slate-800 bg-zinc-50 dark:bg-slate-900/70 hover:border-slate-400 dark:hover:border-slate-600'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="rounded bg-blue-500/15 px-1.5 py-0.5 font-mono text-[9.5px] font-bold text-blue-700 dark:text-blue-300 shrink-0">
                              Exec #{node.stepOrder}
                            </span>
                            <span className="font-mono text-xs font-extrabold text-slate-900 dark:text-white truncate">
                              {node.name}
                            </span>
                            {hasWarn && (
                              <AlertTriangle className="h-3.5 w-3.5 text-rose-500 shrink-0" />
                            )}
                          </div>
                          <div className="flex items-center gap-2 font-mono text-[10.5px]">
                            <span className="font-bold text-slate-700 dark:text-slate-200">
                              {node.totalMs.toFixed(2)} ms
                            </span>
                            {!tuned && misestimateRatio > 10 && (
                              <span className="rounded bg-rose-500/20 px-1.5 py-0.5 text-[9.5px] font-bold text-rose-700 dark:text-rose-300">
                                {Math.round(misestimateRatio)}× off
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="font-mono text-[10.5px] text-slate-500 dark:text-slate-400 mt-1 truncate">
                          {node.target}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Right: Node Inspector */}
              <div className="lg:col-span-5 rounded-2xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-950/90 p-4 flex flex-col justify-between space-y-4">
                <div className="space-y-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                      Node Inspector · {selectedNode.name}
                    </span>
                    <span className="font-mono text-[10.5px] text-slate-400">
                      Exec step #{selectedNode.stepOrder}
                    </span>
                  </div>

                  <div className="rounded-lg bg-[#0d1117] border border-slate-800 p-2.5 font-mono text-[10.5px] text-slate-300 break-words">
                    {selectedNode.rawLine}
                  </div>

                  {/* Timing */}
                  <div className="grid grid-cols-2 gap-2 font-mono text-xs">
                    <div className="rounded-xl border border-zinc-200 dark:border-slate-800 bg-zinc-50 dark:bg-slate-900 p-2.5">
                      <div className="text-[10px] text-slate-400">Startup Time</div>
                      <div className="font-extrabold text-slate-900 dark:text-white mt-0.5">
                        {selectedNode.startupMs.toFixed(2)} ms
                      </div>
                    </div>
                    <div className="rounded-xl border border-zinc-200 dark:border-slate-800 bg-zinc-50 dark:bg-slate-900 p-2.5">
                      <div className="text-[10px] text-slate-400">Total Time</div>
                      <div className="font-extrabold text-blue-600 dark:text-blue-400 mt-0.5">
                        {selectedNode.totalMs.toFixed(2)} ms
                      </div>
                    </div>
                  </div>

                  {/* Estimated vs Actual Rows */}
                  <div className="rounded-xl border border-zinc-200 dark:border-slate-800 bg-zinc-50 dark:bg-slate-900 p-3 space-y-2">
                    <div className="flex items-center justify-between text-[11px] font-bold text-slate-700 dark:text-slate-200">
                      <span>Rows: Estimated vs Actual</span>
                      {selectedNode.warning && (
                        <span className="text-[10px] text-rose-600 dark:text-rose-400">
                          Stale Stats!
                        </span>
                      )}
                    </div>
                    <div className="space-y-1.5 font-mono text-[11px]">
                      <div className="flex justify-between">
                        <span className="text-slate-500">Planner Estimated:</span>
                        <span className="font-bold text-slate-800 dark:text-slate-200">
                          {selectedNode.estRows.toLocaleString()}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Actual Rows:</span>
                        <span
                          className={`font-bold ${
                            selectedNode.warning
                              ? 'text-rose-600 dark:text-rose-400'
                              : 'text-emerald-600 dark:text-emerald-400'
                          }`}
                        >
                          {selectedNode.actRows.toLocaleString()}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Buffers Hit vs Read */}
                  <div className="rounded-xl border border-zinc-200 dark:border-slate-800 bg-zinc-50 dark:bg-slate-900 p-3 space-y-2">
                    <div className="flex items-center justify-between text-[11px] font-bold text-slate-700 dark:text-slate-200">
                      <span>Buffers (8 KB Pages)</span>
                      <span className="font-mono text-[10px] text-slate-500">
                        hit={selectedNode.sharedHit} · read={selectedNode.sharedRead}
                      </span>
                    </div>
                    {selectedNode.sharedHit + selectedNode.sharedRead > 0 ? (
                      <div className="h-2.5 w-full rounded-full bg-zinc-200 dark:bg-slate-800 overflow-hidden flex">
                        <div
                          className="h-full bg-emerald-500"
                          style={{
                            width: `${
                              (selectedNode.sharedHit /
                                (selectedNode.sharedHit + selectedNode.sharedRead)) *
                              100
                            }%`,
                          }}
                          title="Shared Buffer RAM Hits"
                        />
                        <div
                          className="h-full bg-rose-500"
                          style={{
                            width: `${
                              (selectedNode.sharedRead /
                                (selectedNode.sharedHit + selectedNode.sharedRead)) *
                              100
                            }%`,
                          }}
                          title="Disk Reads"
                        />
                      </div>
                    ) : (
                      <div className="text-[11px] text-slate-500">
                        In-memory operator (processes rows streamed from child nodes).
                      </div>
                    )}
                    <div className="flex justify-between text-[10px] text-slate-500">
                      <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                        ■ Shared Hit (RAM)
                      </span>
                      <span className="text-rose-600 dark:text-rose-400 font-semibold">
                        ■ Shared Read (Disk I/O)
                      </span>
                    </div>
                  </div>
                </div>

                <div
                  className={`rounded-xl border p-3 text-xs leading-relaxed ${
                    selectedNode.warning
                      ? 'border-rose-500/40 bg-rose-500/8 text-rose-900 dark:text-rose-200'
                      : 'border-emerald-500/35 bg-emerald-500/8 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  {selectedNode.explanation}
                </div>
              </div>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="tab-pooler"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className="space-y-5"
          >
            {/* Slider & Direct vs PgBouncer Toggle */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center rounded-2xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-950/90 p-4">
              <div className="lg:col-span-7 space-y-2">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="pg-app-conns"
                    className="text-xs font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5"
                  >
                    <Users className="h-4 w-4 text-blue-500" />
                    App Connections (Microservices / Serverless Lambdas)
                  </label>
                  <span className="font-mono text-base font-extrabold text-blue-600 dark:text-blue-400">
                    {appConns.toLocaleString()} conns
                  </span>
                </div>
                <input
                  id="pg-app-conns"
                  type="range"
                  min={10}
                  max={2000}
                  step={10}
                  value={appConns}
                  onChange={(e) => setAppConns(Number(e.target.value))}
                  className="w-full unpack-slider"
                />
                <div className="flex justify-between font-mono text-[10px] text-slate-400">
                  <span>10</span>
                  <span>300 (typical max_connections)</span>
                  <span>1,000</span>
                  <span>2,000</span>
                </div>
              </div>

              <div className="lg:col-span-5 flex flex-col sm:flex-row lg:flex-col gap-2">
                <button
                  type="button"
                  onClick={() => setUsePgBouncer(false)}
                  className={`flex-1 rounded-xl border px-3 py-2 text-xs font-bold transition cursor-pointer ${
                    !usePgBouncer
                      ? 'border-rose-500 bg-rose-500/12 text-rose-700 dark:text-rose-300'
                      : 'border-zinc-200 dark:border-slate-700 bg-zinc-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  Direct to Postgres (1 Process / Conn)
                </button>
                <button
                  type="button"
                  onClick={() => setUsePgBouncer(true)}
                  className={`flex-1 rounded-xl border px-3 py-2 text-xs font-bold transition cursor-pointer ${
                    usePgBouncer
                      ? 'border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                      : 'border-zinc-200 dark:border-slate-700 bg-zinc-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  PgBouncer (Transaction Pooling → 40 Max)
                </button>
              </div>
            </div>

            {/* Animated Visual Pipeline: App Fleet -> (PgBouncer) -> Postgres Backends */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 items-stretch">
              {/* App Sockets */}
              <div className="rounded-2xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-950/90 p-4 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
                      <Server className="h-4 w-4 text-sky-500" />
                      Application Pods
                    </span>
                    <span className="font-mono text-[10.5px] font-bold text-sky-600 dark:text-sky-400">
                      {appConns} sockets
                    </span>
                  </div>
                  <div className="grid grid-cols-10 gap-1 my-3">
                    {Array.from({ length: 40 }).map((_, idx) => {
                      const filled = idx < Math.ceil((appConns / 2000) * 40);
                      const busy = filled && idx % 14 === 0;
                      return (
                        <div
                          key={idx}
                          className={`h-2.5 rounded-xs transition-colors ${
                            busy
                              ? 'bg-emerald-500 animate-pulse'
                              : filled
                                ? 'bg-sky-500/45'
                                : 'bg-zinc-200 dark:bg-slate-800'
                          }`}
                        />
                      );
                    })}
                  </div>
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  ~<strong>{activeQueries}</strong> running SQL right now ·{' '}
                  <strong>{appConns - activeQueries}</strong> idle waiting on HTTP/app logic!
                </div>
              </div>

              {/* Middle: PgBouncer Multiplexer OR Direct Pipe */}
              <div
                className={`rounded-2xl border p-4 flex flex-col justify-between transition-colors ${
                  usePgBouncer
                    ? 'border-emerald-500/50 bg-emerald-500/8 dark:bg-emerald-950/25'
                    : 'border-dashed border-zinc-300 dark:border-slate-700 bg-zinc-50/80 dark:bg-slate-900/50'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
                      <Layers className="h-4 w-4 text-emerald-500" />
                      {usePgBouncer ? 'PgBouncer Proxy' : 'Direct TCP (No Pooler)'}
                    </span>
                    <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                      {usePgBouncer ? 'Tx Mode' : '1 : 1'}
                    </span>
                  </div>

                  <div className="my-4 flex items-center justify-center gap-2 font-mono text-xs">
                    <span className="rounded-lg bg-white dark:bg-slate-900 border border-zinc-200 dark:border-slate-700 px-2.5 py-1.5 font-bold text-slate-700 dark:text-slate-200">
                      {appConns} in
                    </span>
                    <ArrowRight className="h-4 w-4 text-blue-500 animate-pulse" />
                    <span
                      className={`rounded-lg px-2.5 py-1.5 font-bold ${
                        usePgBouncer
                          ? 'bg-emerald-600 text-white'
                          : isOverLimit
                            ? 'bg-rose-600 text-white'
                            : 'bg-amber-500/20 text-amber-800 dark:text-amber-200'
                      }`}
                    >
                      {pgBackends} PG
                    </span>
                  </div>
                </div>
                <div className="text-[11px] text-slate-600 dark:text-slate-400">
                  {usePgBouncer
                    ? 'Assigns a real Postgres backend only while a transaction is active (~2 KB per client socket in PgBouncer!).'
                    : 'Every idle app socket forces Postgres to fork and hold a full OS process in RAM.'}
                </div>
              </div>

              {/* Right: PostgreSQL Server */}
              <div
                className={`rounded-2xl border p-4 flex flex-col justify-between transition-colors ${
                  isOverLimit
                    ? 'border-rose-500 bg-rose-500/10 dark:bg-rose-950/30'
                    : isStrained
                      ? 'border-amber-500/60 bg-amber-500/8 dark:bg-amber-950/20'
                      : 'border-blue-500/40 bg-blue-500/6 dark:bg-blue-950/20'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
                      <Database className="h-4 w-4 text-blue-500" />
                      PostgreSQL Server
                    </span>
                    <span
                      className={`font-mono text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        isOverLimit
                          ? 'bg-rose-600 text-white'
                          : isStrained
                            ? 'bg-amber-500/20 text-amber-800 dark:text-amber-200'
                            : 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                      }`}
                    >
                      {isOverLimit ? 'CRASH / REJECTING' : isStrained ? 'THRASHING' : 'HEALTHY'}
                    </span>
                  </div>

                  {/* RAM Gauge */}
                  <div className="my-3 space-y-1.5">
                    <div className="flex justify-between text-[11px] font-mono">
                      <span className="text-slate-500 dark:text-slate-400">Backend RAM (~9.5MB/ea)</span>
                      <span
                        className={`font-extrabold ${
                          isOverLimit
                            ? 'text-rose-600 dark:text-rose-400'
                            : 'text-slate-900 dark:text-white'
                        }`}
                      >
                        {pgRamMb >= 1024 ? `${pgRamGb} GB` : `${pgRamMb} MB`}
                      </span>
                    </div>
                    <div className="h-2.5 w-full rounded-full bg-zinc-200 dark:bg-slate-800 overflow-hidden">
                      <motion.div
                        animate={{ width: `${Math.min(100, (pgRamMb / 8192) * 100)}%` }}
                        transition={{ duration: 0.3 }}
                        className={`h-full rounded-full ${
                          isOverLimit
                            ? 'bg-rose-500'
                            : isStrained
                              ? 'bg-amber-500'
                              : 'bg-emerald-500'
                        }`}
                      />
                    </div>
                  </div>
                </div>

                <div className="font-mono text-[10.5px]">
                  {isOverLimit ? (
                    <span className="text-rose-600 dark:text-rose-400 font-bold">
                      FATAL: sorry, too many clients already (max_connections=300)
                    </span>
                  ) : (
                    <span className="text-slate-600 dark:text-slate-300">
                      OS Processes: <strong>{pgBackends}</strong> · p99 latency:{' '}
                      <strong className="text-emerald-600 dark:text-emerald-400">{p99Ms} ms</strong>
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Bottom Summary Telemetry Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 font-mono text-xs">
              <div className="rounded-xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-3">
                <div className="text-[10px] text-slate-400 flex items-center gap-1">
                  <Cpu className="h-3 w-3" /> PG Backend PIDs
                </div>
                <div className="text-base font-extrabold text-slate-900 dark:text-white mt-0.5">
                  {pgBackends}
                </div>
              </div>
              <div className="rounded-xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-3">
                <div className="text-[10px] text-slate-400 flex items-center gap-1">
                  <HardDrive className="h-3 w-3" /> Connection RAM
                </div>
                <div
                  className={`text-base font-extrabold mt-0.5 ${
                    isOverLimit
                      ? 'text-rose-600 dark:text-rose-400'
                      : 'text-blue-600 dark:text-blue-400'
                  }`}
                >
                  {pgRamMb >= 1024 ? `${pgRamGb} GB` : `${pgRamMb} MB`}
                </div>
              </div>
              <div className="rounded-xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-3">
                <div className="text-[10px] text-slate-400 flex items-center gap-1">
                  <Zap className="h-3 w-3" /> Est. Query p99
                </div>
                <div
                  className={`text-base font-extrabold mt-0.5 ${
                    isOverLimit
                      ? 'text-rose-600 dark:text-rose-400'
                      : 'text-emerald-600 dark:text-emerald-400'
                  }`}
                >
                  {p99Ms === 'ERR / 503' ? p99Ms : `${p99Ms} ms`}
                </div>
              </div>
              <div className="rounded-xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-3">
                <div className="text-[10px] text-slate-400 flex items-center gap-1">
                  <CheckCircle2 className="h-3 w-3" /> Savings
                </div>
                <div className="text-base font-extrabold text-emerald-600 dark:text-emerald-400 mt-0.5">
                  {usePgBouncer && appConns > POOL_SIZE
                    ? `${Math.round(((appConns - POOL_SIZE) / appConns) * 100)}% less RAM`
                    : 'Enable Pooler'}
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </InteractiveLab>
  );
}
