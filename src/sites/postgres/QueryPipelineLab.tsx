import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Cpu,
  Database,
  FileCode2,
  HardDrive,
  Layers,
  Pause,
  Play,
  Sparkles,
} from 'lucide-react';
import { InteractiveLab } from '../../components/LearningBlocks';

type QueryId = 'select' | 'join' | 'insert';

interface PlanCandidate {
  name: string;
  cost: number;
  maxCost: number;
  winner: boolean;
  reason: string;
}

interface QueryScenario {
  id: QueryId;
  label: string;
  badge: string;
  sql: string;
  parseNodes: { type: string; value: string; indent: number }[];
  rewriteNote: string;
  rewriteSql: string;
  candidates: PlanCandidate[];
  pageAction: string;
  pageId: string;
  warmMs: number;
  coldMs: number;
  isWrite: boolean;
  resultColumns: string[];
  resultRows: string[][];
}

const SCENARIOS: Record<QueryId, QueryScenario> = {
  select: {
    id: 'select',
    label: 'SELECT by ID',
    badge: 'Point Lookup',
    sql: 'SELECT id, email, plan FROM users WHERE id = 4821;',
    parseNodes: [
      { type: 'SelectStmt', value: 'TargetList: [id, email, plan]', indent: 0 },
      { type: 'RangeVar', value: 'relation: public.users (OID 16402)', indent: 1 },
      { type: 'A_Expr (=)', value: 'ColumnRef(id) = Const(4821::int4)', indent: 1 },
    ],
    rewriteNote:
      'No views or rewrite rules apply on public.users. Catalog metadata confirms users.id has a unique B-Tree index (users_pkey).',
    rewriteSql: 'SELECT id, email, plan FROM public.users WHERE id = 4821::integer;',
    candidates: [
      {
        name: 'Index Scan using users_pkey',
        cost: 8.44,
        maxCost: 18420,
        winner: true,
        reason: '3 B-Tree hops + 1 heap page fetch (estimated 1 row)',
      },
      {
        name: 'Seq Scan on users',
        cost: 18420,
        maxCost: 18420,
        winner: false,
        reason: 'Must read all 14,285 8 KB pages (1,000,000 rows)',
      },
    ],
    pageAction: 'Fetch 8 KB Heap Page #412 via ctid=(412, 7)',
    pageId: 'Page #412',
    warmMs: 0.35,
    coldMs: 4.8,
    isWrite: false,
    resultColumns: ['id', 'email', 'plan'],
    resultRows: [['4821', 'maya@acme.dev', 'enterprise']],
  },
  join: {
    id: 'join',
    label: 'JOIN orders + users',
    badge: 'Hash Join',
    sql: "SELECT u.email, o.total_cents FROM orders o JOIN users u ON u.id = o.user_id WHERE o.status = 'paid' LIMIT 3;",
    parseNodes: [
      { type: 'SelectStmt', value: 'TargetList: [u.email, o.total_cents] · LIMIT 3', indent: 0 },
      { type: 'JoinExpr (INNER)', value: 'orders o ⋈ users u ON (u.id = o.user_id)', indent: 1 },
      { type: 'A_Expr (=)', value: "Filter: o.status = 'paid'::text", indent: 2 },
    ],
    rewriteNote:
      'Rewriter resolves table aliases (o, u), checks column types, and pushes the WHERE filter down to the orders scan before joining.',
    rewriteSql:
      "SELECT u.email, o.total_cents FROM public.orders o INNER JOIN public.users u ON (u.id = o.user_id) WHERE o.status = 'paid' LIMIT 3;",
    candidates: [
      {
        name: 'Hash Join (Index Scan orders + Hash users)',
        cost: 142.6,
        maxCost: 9840,
        winner: true,
        reason: 'Builds small in-memory hash table in work_mem, probes in O(1)',
      },
      {
        name: 'Nested Loop Join',
        cost: 2940,
        maxCost: 9840,
        winner: false,
        reason: 'Repeated inner lookups are pricier when thousands of paid orders match',
      },
      {
        name: 'Merge Join (Requires Sort)',
        cost: 9840,
        maxCost: 9840,
        winner: false,
        reason: 'Sorting both relations adds heavy CPU & temp-file cost',
      },
    ],
    pageAction: 'Probe Hash Table in work_mem + read matched 8 KB heap pages',
    pageId: 'Pages #88, #412',
    warmMs: 2.1,
    coldMs: 18.4,
    isWrite: false,
    resultColumns: ['email', 'total_cents'],
    resultRows: [
      ['maya@acme.dev', '9900'],
      ['liam@orbital.io', '24500'],
      ['sara@finops.co', '4900'],
    ],
  },
  insert: {
    id: 'insert',
    label: 'INSERT new order',
    badge: 'Write + WAL',
    sql: "INSERT INTO orders (user_id, total_cents, status) VALUES (4821, 9900, 'paid') RETURNING id;",
    parseNodes: [
      { type: 'InsertStmt', value: 'relation: public.orders (OID 16419)', indent: 0 },
      { type: 'ValuesList', value: '(4821, 9900, \'paid\') + DEFAULT nextval(orders_id_seq)', indent: 1 },
      { type: 'ReturningList', value: 'RETURNING id', indent: 1 },
    ],
    rewriteNote:
      'Rewriter fills default expressions (id = nextval(), created_at = now()) and verifies NOT NULL + foreign-key trigger checks.',
    rewriteSql:
      "INSERT INTO public.orders (id, user_id, total_cents, status) VALUES (90412, 4821, 9900, 'paid') RETURNING id;",
    candidates: [
      {
        name: 'ModifyTable (Insert) + Free Space Map lookup',
        cost: 0.01,
        maxCost: 1,
        winner: true,
        reason: 'Finds an 8 KB page with free bytes via FSM, appends tuple, logs WAL',
      },
    ],
    pageAction: 'Write new tuple into 8 KB Page #904 (marked DIRTY) + append WAL LSN',
    pageId: 'Page #904 (DIRTY)',
    warmMs: 1.1,
    coldMs: 3.4,
    isWrite: true,
    resultColumns: ['id (RETURNING)'],
    resultRows: [['90412']],
  },
};

const PIPELINE_STEPS = [
  { id: 'parse', label: '1. Parser', short: 'AST Tree', icon: FileCode2 },
  { id: 'rewrite', label: '2. Rewriter', short: 'Views & Rules', icon: Layers },
  { id: 'plan', label: '3. Cost Planner', short: 'Best Plan', icon: Cpu },
  { id: 'execute', label: '4. Executor', short: '8 KB Pages', icon: HardDrive },
  { id: 'result', label: '5. Result', short: 'Rows Sent', icon: CheckCircle2 },
] as const;

export function QueryPipelineLab() {
  const [queryId, setQueryId] = useState<QueryId>('select');
  const [step, setStep] = useState<number>(0);
  const [playing, setPlaying] = useState<boolean>(false);
  const [warmCache, setWarmCache] = useState<boolean>(true);

  const scenario = SCENARIOS[queryId];

  useEffect(() => {
    if (!playing) return;
    if (step >= PIPELINE_STEPS.length - 1) {
      setPlaying(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setStep((s) => Math.min(PIPELINE_STEPS.length - 1, s + 1));
    }, 1500);
    return () => window.clearTimeout(timer);
  }, [playing, step]);

  const handleSelectQuery = (nextId: QueryId) => {
    setQueryId(nextId);
    setStep(0);
    setPlaying(false);
  };

  const handleReset = () => {
    setStep(0);
    setPlaying(false);
  };

  const handleTogglePlay = () => {
    if (playing) {
      setPlaying(false);
    } else {
      if (step >= PIPELINE_STEPS.length - 1) {
        setStep(0);
      }
      setPlaying(true);
    }
  };

  const latencyMs = warmCache ? scenario.warmMs : scenario.coldMs;

  return (
    <InteractiveLab
      title="Query Execution Pipeline Animator"
      subtitle="Step through how PostgreSQL turns raw SQL text into 8 KB page reads and result rows"
      badge="Lab 1 · Engine Internals"
      onReset={handleReset}
      controls={
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleTogglePlay}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white px-3 py-1.5 text-xs font-bold shadow-xs transition cursor-pointer"
          >
            {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {playing ? 'Pause' : step >= 4 ? 'Replay' : 'Auto-Play'}
          </button>
          <button
            type="button"
            onClick={() => {
              setPlaying(false);
              setStep((s) => Math.max(0, s - 1));
            }}
            disabled={step === 0}
            aria-label="Previous stage"
            className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 disabled:opacity-40 hover:bg-zinc-100 dark:hover:bg-slate-700 transition cursor-pointer disabled:cursor-not-allowed"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              setPlaying(false);
              setStep((s) => Math.min(PIPELINE_STEPS.length - 1, s + 1));
            }}
            disabled={step === PIPELINE_STEPS.length - 1}
            aria-label="Next stage"
            className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 disabled:opacity-40 hover:bg-zinc-100 dark:hover:bg-slate-700 transition cursor-pointer disabled:cursor-not-allowed"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      }
    >
      <div className="space-y-5">
        {/* Query Selector & Cache Toggle */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {(Object.keys(SCENARIOS) as QueryId[]).map((id) => {
              const item = SCENARIOS[id];
              const active = id === queryId;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleSelectQuery(id)}
                  className={`rounded-xl border px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                    active
                      ? 'border-blue-500 bg-blue-600 text-white shadow-xs'
                      : 'border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:border-blue-400/60'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          <div className="inline-flex items-center rounded-xl border border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-1 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setWarmCache(true)}
              className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition cursor-pointer ${
                warmCache
                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              Warm Shared Buffers
            </button>
            <button
              type="button"
              onClick={() => setWarmCache(false)}
              className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition cursor-pointer ${
                !warmCache
                  ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              Cold Disk Read
            </button>
          </div>
        </div>

        {/* Active SQL Input */}
        <div className="rounded-xl border border-slate-800 bg-[#0d1117] px-4 py-3 font-mono text-xs text-slate-200 flex flex-wrap items-center justify-between gap-2">
          <div className="overflow-x-auto">
            <span className="text-slate-500 select-none mr-2">psql&gt;</span>
            <span>{scenario.sql}</span>
          </div>
          <span className="rounded-full bg-blue-500/20 text-blue-300 px-2.5 py-0.5 text-[10px] font-bold">
            {scenario.badge}
          </span>
        </div>

        {/* Horizontal 5-Stage Pipeline Track */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
          {PIPELINE_STEPS.map((st, idx) => {
            const Icon = st.icon;
            const isActive = idx === step;
            const isPast = idx < step;
            return (
              <button
                key={st.id}
                type="button"
                onClick={() => {
                  setPlaying(false);
                  setStep(idx);
                }}
                className={`relative rounded-xl border p-3 text-left transition cursor-pointer ${
                  isActive
                    ? 'border-blue-500 bg-blue-500/12 dark:bg-blue-500/18 shadow-[0_0_0_3px_rgba(37,99,235,0.16)]'
                    : isPast
                      ? 'border-emerald-500/40 bg-emerald-500/8 dark:bg-emerald-500/10'
                      : 'border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <div
                    className={`flex h-7 w-7 items-center justify-center rounded-lg ${
                      isActive
                        ? 'bg-blue-600 text-white'
                        : isPast
                          ? 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-400'
                          : 'bg-zinc-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                  </div>
                  {isActive && (
                    <motion.span
                      layoutId="pg-pipeline-pulse"
                      className="h-2 w-2 rounded-full bg-blue-500 animate-ping"
                    />
                  )}
                </div>
                <div className="text-xs font-bold text-slate-900 dark:text-white">{st.label}</div>
                <div className="font-mono text-[10.5px] text-slate-500 dark:text-slate-400 mt-0.5">
                  {st.short}
                </div>
              </button>
            );
          })}
        </div>

        {/* Stage Deep Visual Inspector */}
        <div className="rounded-2xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-950/90 p-4 sm:p-5 min-h-[245px]">
          <AnimatePresence mode="wait">
            {step === 0 && (
              <motion.div
                key="stage-parse"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                className="space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                    Stage 1 · Parser & Semantic Analyzer
                  </span>
                  <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                    Catalog check: pg_class · pg_attribute
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                  Postgres checks your SQL grammar and converts raw text into an internal{' '}
                  <strong className="text-slate-900 dark:text-white">Parse Tree (AST)</strong>,
                  verifying that every table and column exists and types match.
                </p>
                <div className="space-y-2 rounded-xl border border-zinc-200/80 dark:border-slate-800 bg-zinc-50 dark:bg-slate-900/80 p-3.5 font-mono text-xs">
                  {scenario.parseNodes.map((node, i) => (
                    <motion.div
                      key={node.type + i}
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.1 }}
                      style={{ marginLeft: `${node.indent * 20}px` }}
                      className="flex flex-wrap items-center gap-2 rounded-lg border border-blue-500/25 bg-white dark:bg-slate-950 px-3 py-1.5"
                    >
                      <span className="font-bold text-blue-600 dark:text-blue-400">
                        {node.type}
                      </span>
                      <ArrowRight className="h-3 w-3 text-slate-400" />
                      <span className="text-slate-700 dark:text-slate-200">{node.value}</span>
                    </motion.div>
                  ))}
                </div>
              </motion.div>
            )}

            {step === 1 && (
              <motion.div
                key="stage-rewrite"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                className="space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                    Stage 2 · Query Rewriter
                  </span>
                  <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                    pg_rewrite rules & views
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                  {scenario.rewriteNote}
                </p>
                <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/8 dark:bg-emerald-950/30 p-3.5">
                  <div className="font-mono text-[10.5px] font-bold uppercase text-emerald-700 dark:text-emerald-300 mb-1.5">
                    Canonical Rewritten Query Tree
                  </div>
                  <div className="font-mono text-xs text-slate-800 dark:text-slate-200 break-words">
                    {scenario.rewriteSql}
                  </div>
                </div>
              </motion.div>
            )}

            {step === 2 && (
              <motion.div
                key="stage-plan"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                className="space-y-3.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                    Stage 3 · Cost-Based Query Planner (Optimizer)
                  </span>
                  <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                    Uses table stats from pg_statistic
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                  Postgres enumerates possible execution strategies, estimates I/O + CPU cost units
                  using table histograms, and picks the cheapest plan.
                </p>
                <div className="space-y-2.5">
                  {scenario.candidates.map((cand) => {
                    const widthPct = Math.max(
                      6,
                      Math.min(100, Math.round((cand.cost / cand.maxCost) * 100)),
                    );
                    return (
                      <div
                        key={cand.name}
                        className={`rounded-xl border p-3 ${
                          cand.winner
                            ? 'border-emerald-500/50 bg-emerald-500/8 dark:bg-emerald-950/25'
                            : 'border-zinc-200 dark:border-slate-800 bg-zinc-50 dark:bg-slate-900/60'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-slate-900 dark:text-white">
                              {cand.name}
                            </span>
                            {cand.winner && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                                <Sparkles className="h-2.5 w-2.5" />
                                Chosen Plan
                              </span>
                            )}
                          </div>
                          <span className="font-mono text-xs font-bold text-slate-700 dark:text-slate-200">
                            cost={cand.cost.toLocaleString()}
                          </span>
                        </div>
                        <div className="h-2 w-full rounded-full bg-zinc-200 dark:bg-slate-800 overflow-hidden mb-1.5">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${widthPct}%` }}
                            transition={{ duration: 0.5 }}
                            className={`h-full rounded-full ${
                              cand.winner ? 'bg-emerald-500' : 'bg-amber-500/80'
                            }`}
                          />
                        </div>
                        <div className="text-[11.5px] text-slate-500 dark:text-slate-400">
                          {cand.reason}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </motion.div>
            )}

            {step === 3 && (
              <motion.div
                key="stage-exec"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                className="space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                    Stage 4 · Executor, Shared Buffers & 8 KB Pages
                  </span>
                  <span
                    className={`font-mono text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                      warmCache
                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                        : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                    }`}
                  >
                    {warmCache ? 'Shared Buffer HIT (RAM)' : 'Buffer MISS → Disk Fetch'}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {/* Shared Buffers RAM */}
                  <div
                    className={`rounded-xl border p-3.5 ${
                      warmCache
                        ? 'border-emerald-500/45 bg-emerald-500/6 dark:bg-emerald-950/20'
                        : 'border-blue-500/40 bg-blue-500/6 dark:bg-blue-950/20'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                        <Database className="h-3.5 w-3.5 text-blue-500" />
                        Shared Buffers (RAM Pool)
                      </span>
                      <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
                        8 KB slots
                      </span>
                    </div>
                    <div className="grid grid-cols-4 gap-1.5 mb-2.5">
                      {['#12', '#88', '#412', '#904'].map((pg) => {
                        const highlighted =
                          (queryId === 'select' && pg === '#412') ||
                          (queryId === 'join' && (pg === '#88' || pg === '#412')) ||
                          (queryId === 'insert' && pg === '#904');
                        return (
                          <motion.div
                            key={pg}
                            animate={highlighted ? { scale: [1, 1.08, 1] } : {}}
                            transition={{ duration: 0.6 }}
                            className={`rounded-lg border px-2 py-2 text-center font-mono text-[10.5px] font-bold ${
                              highlighted
                                ? scenario.isWrite
                                  ? 'border-amber-500 bg-amber-500/20 text-amber-800 dark:text-amber-200'
                                  : 'border-emerald-500 bg-emerald-500/20 text-emerald-800 dark:text-emerald-200'
                                : 'border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-500 dark:text-slate-400'
                            }`}
                          >
                            {pg}
                            <div className="text-[9px] font-normal opacity-80">
                              {highlighted ? (scenario.isWrite ? 'DIRTY' : 'HIT') : '8 KB'}
                            </div>
                          </motion.div>
                        );
                      })}
                    </div>
                    <div className="text-[11.5px] text-slate-600 dark:text-slate-300">
                      {scenario.pageAction}
                    </div>
                  </div>

                  {/* Anatomy of one 8 KB Heap Page */}
                  <div className="rounded-xl border border-zinc-200 dark:border-slate-800 bg-zinc-50 dark:bg-slate-900/70 p-3.5">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-bold text-slate-900 dark:text-white">
                        Inside {scenario.pageId} (8,192 bytes)
                      </span>
                      <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
                        {warmCache ? 'RAM (~0.01ms)' : 'NVMe/SSD (~1.5ms)'}
                      </span>
                    </div>
                    <div className="space-y-1.5 font-mono text-[10.5px]">
                      <div className="flex items-center justify-between rounded bg-slate-200/80 dark:bg-slate-800 px-2.5 py-1 text-slate-700 dark:text-slate-300">
                        <span>PageHeaderData (LSN, checksum)</span>
                        <span>24 B</span>
                      </div>
                      <div className="flex items-center justify-between rounded bg-blue-500/15 px-2.5 py-1 text-blue-700 dark:text-blue-300">
                        <span>ItemId Line Pointers →</span>
                        <span>4 B × N</span>
                      </div>
                      <div className="flex items-center justify-center rounded border border-dashed border-zinc-300 dark:border-slate-700 px-2.5 py-1.5 text-slate-400 dark:text-slate-500">
                        ← Free Space (grows inward) →
                      </div>
                      <div className="flex items-center justify-between rounded bg-emerald-500/15 px-2.5 py-1 text-emerald-700 dark:text-emerald-300">
                        <span>Heap Tuples (Rows + xmin/xmax)</span>
                        <span>Bottom-up</span>
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {step === 4 && (
              <motion.div
                key="stage-result"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                className="space-y-3.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                    Stage 5 · Result Streamed to Client
                  </span>
                  <div className="flex items-center gap-2 font-mono text-xs">
                    <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 font-bold text-emerald-700 dark:text-emerald-300">
                      {latencyMs.toFixed(2)} ms
                    </span>
                    <span className="text-slate-500 dark:text-slate-400">
                      {warmCache ? 'Buffers: shared hit' : 'Buffers: shared read (disk)'}
                    </span>
                  </div>
                </div>

                <div className="overflow-x-auto rounded-xl border border-zinc-200 dark:border-slate-800">
                  <table className="w-full text-left font-mono text-xs">
                    <thead className="bg-zinc-100 dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-b border-zinc-200 dark:border-slate-800">
                      <tr>
                        {scenario.resultColumns.map((col) => (
                          <th key={col} className="px-3.5 py-2 font-bold">
                            {col}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-200/70 dark:divide-slate-800 bg-white dark:bg-slate-950">
                      {scenario.resultRows.map((row, rIdx) => (
                        <tr key={rIdx}>
                          {row.map((cell, cIdx) => (
                            <td
                              key={cIdx}
                              className="px-3.5 py-2 text-slate-800 dark:text-slate-200"
                            >
                              {cell}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {warmCache
                    ? 'Because the 8 KB pages were already hot in Shared Buffers (RAM), Postgres avoided disk I/O completely and returned in milliseconds.'
                    : 'Because the cache was cold, Postgres had to read 8 KB pages from disk into Shared Buffers first — next time this query runs, it will be a RAM hit!'}
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </InteractiveLab>
  );
}
