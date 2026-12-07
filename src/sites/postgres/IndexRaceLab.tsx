import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CheckCircle2,
  Clock,
  GitBranch,
  HardDrive,
  Play,
  Search,
  Sparkles,
  XCircle,
  Zap,
} from 'lucide-react';
import { InteractiveLab } from '../../components/LearningBlocks';

type IndexTab = 'btree' | 'gin' | 'brin' | 'gist';

interface IndexTypeSpec {
  id: IndexTab;
  name: string;
  tagline: string;
  sizeLabel: string;
  sizePct: number;
  writeCostLabel: string;
  writePct: number;
  bestFor: string[];
  avoidWhen: string;
  createSql: string;
  querySql: string;
  visualType: IndexTab;
}

const INDEX_SPECS: Record<IndexTab, IndexTypeSpec> = {
  btree: {
    id: 'btree',
    name: 'B-Tree',
    tagline: 'Balanced sorted tree — the default workhorse for 90% of queries',
    sizeLabel: 'Medium (~21 MB / 1M rows)',
    sizePct: 48,
    writeCostLabel: 'Moderate (1 tree update / write)',
    writePct: 45,
    bestFor: ['Equality (=)', 'Ranges (<, >, BETWEEN)', 'ORDER BY & Sorting', 'Prefix LIKE \'abc%\''],
    avoidWhen: 'Searching inside JSONB arrays, full-text documents, or geometric polygons.',
    createSql: 'CREATE INDEX idx_orders_tenant_created\n  ON orders (tenant_id, created_at DESC);',
    querySql:
      "SELECT * FROM orders\n WHERE tenant_id = 42 AND created_at > now() - interval '7 days';",
    visualType: 'btree',
  },
  gin: {
    id: 'gin',
    name: 'GIN',
    tagline: 'Generalized Inverted Index — maps every key/word inside a value to matching rows',
    sizeLabel: 'Large (~65–140 MB)',
    sizePct: 82,
    writeCostLabel: 'High (many keys updated per row)',
    writePct: 85,
    bestFor: ['JSONB containment (@>)', 'Text arrays (tags && ...)', 'Full-text search (tsvector @@)'],
    avoidWhen: 'Write-heavy tables with frequent UPDATEs on indexed JSONB blobs without pending lists.',
    createSql: 'CREATE INDEX idx_events_payload_gin\n  ON events USING GIN (payload jsonb_path_ops);',
    querySql: "SELECT id FROM events\n WHERE payload @> '{\"plan\": \"enterprise\", \"region\": \"eu\"}';",
    visualType: 'gin',
  },
  brin: {
    id: 'brin',
    name: 'BRIN',
    tagline: 'Block Range Index — stores only min/max summary per 128 pages (tiny!)',
    sizeLabel: 'Tiny (~48 KB for 100 GB!)',
    sizePct: 6,
    writeCostLabel: 'Near-zero write overhead',
    writePct: 10,
    bestFor: ['Append-only logs & IoT events', 'Monotonic created_at timestamps', 'Multi-terabyte tables'],
    avoidWhen: 'Rows are updated/inserted in random physical order (min/max ranges overlap everywhere).',
    createSql: 'CREATE INDEX idx_logs_ts_brin\n  ON audit_logs USING BRIN (created_at) WITH (pages_per_range = 64);',
    querySql:
      "SELECT count(*) FROM audit_logs\n WHERE created_at BETWEEN '2026-12-01' AND '2026-12-02';",
    visualType: 'brin',
  },
  gist: {
    id: 'gist',
    name: 'GiST',
    tagline: 'Generalized Search Tree — bounding boxes for spatial, ranges & nearest-neighbor',
    sizeLabel: 'Medium–Large (~45 MB)',
    sizePct: 62,
    writeCostLabel: 'Moderate–High',
    writePct: 65,
    bestFor: ['PostGIS geo proximity (<->)', 'Date/Time range overlap (&&)', 'Exclusion constraints (no double-booking)'],
    avoidWhen: 'Simple scalar equality or sorting — B-Tree is faster and smaller.',
    createSql:
      'CREATE INDEX idx_bookings_during_gist\n  ON room_bookings USING GiST (room_id, during);',
    querySql:
      "SELECT * FROM room_bookings\n WHERE during && tstzrange('2026-12-10 14:00', '2026-12-10 15:00');",
    visualType: 'gist',
  },
};

const COMPOSITE_TESTS = [
  {
    id: 'both',
    sql: "WHERE tenant_id = 42 AND created_at > '2026-11-01'",
    usesIndex: true,
    verdict: 'Full Index Scan',
    note: 'Matches leftmost column tenant_id first, then narrows cleanly by sorted created_at.',
  },
  {
    id: 'left',
    sql: 'WHERE tenant_id = 42',
    usesIndex: true,
    verdict: 'Index Scan (Left Prefix)',
    note: 'Uses the leading column of (tenant_id, created_at) cleanly — no extra index needed!',
  },
  {
    id: 'right',
    sql: "WHERE created_at > '2026-11-01'",
    usesIndex: false,
    verdict: 'Seq Scan (Cannot Jump Directly)',
    note: 'Like searching a phonebook by first name without knowing the last name — timestamps are scattered across every tenant_id!',
  },
] as const;

const TOTAL_SEQ_BLOCKS = 48;
const TARGET_BLOCK = 35; // Corresponds to ~742,190 out of 1,000,000 rows

export function IndexRaceLab() {
  const [raceState, setRaceState] = useState<'idle' | 'running' | 'done'>('idle');
  const [seqBlock, setSeqBlock] = useState(0);
  const [btreeHop, setBtreeHop] = useState(0); // 0..4
  const [activeTab, setActiveTab] = useState<IndexTab>('btree');
  const [selectedComposite, setSelectedComposite] = useState<string>('both');

  const intervalRef = useRef<number | null>(null);
  const timersRef = useRef<number[]>([]);

  const clearAllTimers = () => {
    if (intervalRef.current !== null) {
      window.clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    for (const t of timersRef.current) {
      window.clearTimeout(t);
    }
    timersRef.current = [];
  };

  useEffect(() => {
    return () => clearAllTimers();
  }, []);

  const handleReset = () => {
    clearAllTimers();
    setRaceState('idle');
    setSeqBlock(0);
    setBtreeHop(0);
  };

  const handleStartRace = () => {
    clearAllTimers();
    setRaceState('running');
    setSeqBlock(0);
    setBtreeHop(1);

    // B-Tree finishes in 3 quick visual hops + heap fetch (~550ms visual time representing 0.4ms)
    timersRef.current.push(window.setTimeout(() => setBtreeHop(2), 160));
    timersRef.current.push(window.setTimeout(() => setBtreeHop(3), 320));
    timersRef.current.push(window.setTimeout(() => setBtreeHop(4), 480));

    // Seq scan sweeps block-by-block through all 48 blocks (~3.1s visual time representing 182.4ms)
    let current = 0;
    intervalRef.current = window.setInterval(() => {
      current += 1;
      setSeqBlock(current);
      if (current >= TOTAL_SEQ_BLOCKS) {
        if (intervalRef.current !== null) {
          window.clearInterval(intervalRef.current);
          intervalRef.current = null;
        }
        setRaceState('done');
      }
    }, 65);
  };

  const seqProgress = seqBlock / TOTAL_SEQ_BLOCKS;
  const seqPagesRead = Math.round(seqProgress * 14285);
  const seqRowsChecked = Math.round(seqProgress * 1000000);
  const seqMs = (seqProgress * 182.4).toFixed(1);
  const btreeDone = btreeHop >= 4;
  const seqDone = seqBlock >= TOTAL_SEQ_BLOCKS;

  const activeSpec = INDEX_SPECS[activeTab];

  return (
    <InteractiveLab
      title="Seq Scan vs B-Tree Index Race + Index Chooser"
      subtitle="Race a full table scan against a 3-hop B-Tree index across 1,000,000 rows, then explore specialized Postgres indexes"
      badge="Lab 2 · Indexing"
      onReset={handleReset}
    >
      <div className="space-y-6">
        {/* Race Trigger Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-blue-500/30 bg-blue-500/8 dark:bg-blue-950/30 p-3.5">
          <div>
            <div className="font-mono text-xs text-slate-800 dark:text-slate-100 font-bold">
              SELECT * FROM users WHERE user_id = <span className="text-blue-600 dark:text-blue-400">742190</span>;
            </div>
            <div className="text-[11.5px] text-slate-600 dark:text-slate-400 mt-0.5">
              Table size: 1,000,000 rows · 14,285 × 8 KB heap pages (114.3 MB)
            </div>
          </div>
          <button
            type="button"
            onClick={handleStartRace}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 text-xs font-extrabold shadow-md transition hover:scale-[1.01] cursor-pointer shrink-0"
          >
            {raceState === 'running' ? (
              <>
                <Search className="h-3.5 w-3.5 animate-spin" />
                Racing...
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5" />
                Find user_id = 742,190 in 1,000,000 Rows
              </>
            )}
          </button>
        </div>

        {/* Side-by-Side Race Lanes */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Lane 1: Sequential Scan */}
          <div className="rounded-2xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-950/90 p-4 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2">
                  <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-500/15 text-amber-600 dark:text-amber-400">
                    <HardDrive className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="text-xs font-extrabold text-slate-900 dark:text-white">
                      Sequential Scan (No Index)
                    </div>
                    <div className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
                      O(N) · Reads every 8 KB page on disk
                    </div>
                  </div>
                </div>
                <span
                  className={`font-mono text-xs font-extrabold px-2.5 py-1 rounded-full ${
                    seqDone
                      ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                      : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                  }`}
                >
                  {seqMs} ms
                </span>
              </div>

              {/* 48 Heap Page Grid */}
              <div className="grid grid-cols-12 gap-1.5 mb-3">
                {Array.from({ length: TOTAL_SEQ_BLOCKS }).map((_, i) => {
                  const visited = i < seqBlock;
                  const isCurrent = i === seqBlock - 1 && raceState === 'running';
                  const isTarget = i === TARGET_BLOCK;
                  return (
                    <div
                      key={i}
                      className={`h-5 rounded-[4px] border transition-colors duration-100 flex items-center justify-center font-mono text-[8px] font-bold ${
                        visited && isTarget
                          ? 'border-emerald-500 bg-emerald-500 text-white'
                          : isCurrent
                            ? 'border-amber-500 bg-amber-400 text-slate-950 scale-110'
                            : visited
                              ? 'border-amber-400/50 bg-amber-500/25 text-amber-800 dark:text-amber-200'
                              : 'border-zinc-200 dark:border-slate-800 bg-zinc-100 dark:bg-slate-900 text-slate-400'
                      }`}
                    >
                      {visited && isTarget ? '✓' : ''}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 pt-3 border-t border-zinc-100 dark:border-slate-800 font-mono text-[11px]">
              <div>
                <div className="text-[10px] text-slate-400">Pages Read</div>
                <div className="font-bold text-slate-900 dark:text-white">
                  {seqPagesRead.toLocaleString()}
                </div>
              </div>
              <div>
                <div className="text-[10px] text-slate-400">Rows Checked</div>
                <div className="font-bold text-slate-900 dark:text-white">
                  {seqRowsChecked.toLocaleString()}
                </div>
              </div>
              <div>
                <div className="text-[10px] text-slate-400">Disk I/O</div>
                <div className="font-bold text-amber-600 dark:text-amber-400">
                  {(seqProgress * 114.3).toFixed(1)} MB
                </div>
              </div>
            </div>
          </div>

          {/* Lane 2: B-Tree Index */}
          <div className="rounded-2xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-950/90 p-4 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2">
                  <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-500/15 text-blue-600 dark:text-blue-400">
                    <GitBranch className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="text-xs font-extrabold text-slate-900 dark:text-white">
                      B-Tree Index (idx_users_id)
                    </div>
                    <div className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
                      O(log N) · 3 Tree Hops + 1 Heap Fetch
                    </div>
                  </div>
                </div>
                <span className="font-mono text-xs font-extrabold px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                  {btreeDone ? '0.4 ms' : btreeHop > 0 ? `${(btreeHop * 0.1).toFixed(1)} ms` : '0.0 ms'}
                </span>
              </div>

              {/* Animated 4-Level B-Tree Path */}
              <div className="space-y-2 mb-3">
                {[
                  {
                    hop: 1,
                    level: 'Root Page',
                    content: '[ 1 .. 500,000 ]  |  [ 500,001 .. 1,000,000 ] → Go Right',
                  },
                  {
                    hop: 2,
                    level: 'Branch Page',
                    content: '[ 500k..700k ]  |  [ 700,001..850,000 ] → Go Middle',
                  },
                  {
                    hop: 3,
                    level: 'Leaf Page',
                    content: 'Key 742,190 → Pointer ctid = (10602, 14)',
                  },
                  {
                    hop: 4,
                    level: 'Heap Page #10,602',
                    content: 'Row fetched: { id: 742190, email: "alex@acme.dev" }',
                  },
                ].map((node) => {
                  const active = btreeHop >= node.hop;
                  const isHeap = node.hop === 4;
                  return (
                    <motion.div
                      key={node.hop}
                      animate={{
                        scale: btreeHop === node.hop ? 1.02 : 1,
                        opacity: raceState === 'idle' ? 0.65 : active ? 1 : 0.35,
                      }}
                      className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-1.5 font-mono text-[10.5px] transition-colors ${
                        active && isHeap
                          ? 'border-emerald-500 bg-emerald-500/15 text-emerald-800 dark:text-emerald-200'
                          : active
                            ? 'border-blue-500/60 bg-blue-500/12 text-blue-800 dark:text-blue-200'
                            : 'border-zinc-200 dark:border-slate-800 bg-zinc-50 dark:bg-slate-900 text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      <span className="font-bold shrink-0">
                        {isHeap ? 'Fetch' : `Hop ${node.hop}`} · {node.level}
                      </span>
                      <span className="truncate text-right">{node.content}</span>
                    </motion.div>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 pt-3 border-t border-zinc-100 dark:border-slate-800">
              <div className="flex items-center gap-4 font-mono text-[11px]">
                <div>
                  <div className="text-[10px] text-slate-400">Pages Read</div>
                  <div className="font-bold text-slate-900 dark:text-white">
                    {btreeHop > 0 ? btreeHop : 0}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-400">Disk I/O</div>
                  <div className="font-bold text-emerald-600 dark:text-emerald-400">
                    {btreeHop > 0 ? `${btreeHop * 8} KB` : '0 KB'}
                  </div>
                </div>
              </div>
              {btreeDone && (
                <motion.span
                  initial={{ scale: 0.85, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 border border-emerald-500/35 px-2.5 py-1 text-[11px] font-extrabold text-emerald-700 dark:text-emerald-300"
                >
                  <Zap className="h-3 w-3" />
                  456× faster!
                </motion.span>
              )}
            </div>
          </div>
        </div>

        {/* Part B: Choosing the Right Index Tabs */}
        <div className="rounded-2xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-950/90 p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h4 className="text-sm font-extrabold text-slate-900 dark:text-white">
                Choosing the Right PostgreSQL Index
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                B-Tree isn’t your only weapon — Postgres ships specialized index engines for JSONB,
                logs, and geospatial data.
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(['btree', 'gin', 'brin', 'gist'] as IndexTab[]).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setActiveTab(tab)}
                  className={`rounded-lg px-3 py-1.5 font-mono text-xs font-bold transition cursor-pointer ${
                    activeTab === tab
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'border border-zinc-200 dark:border-slate-700 bg-zinc-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-zinc-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {INDEX_SPECS[tab].name}
                </button>
              ))}
            </div>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-4"
            >
              {/* Visual intuition & tradeoffs */}
              <div className="lg:col-span-6 space-y-3">
                <div className="text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-200">
                  {activeSpec.tagline}
                </div>

                {/* Mini Architecture Visual per Index Type */}
                <div className="rounded-xl border border-zinc-200/80 dark:border-slate-800 bg-zinc-50 dark:bg-slate-900/70 p-3 font-mono text-[10.5px]">
                  {activeTab === 'btree' && (
                    <div className="space-y-1.5 text-center">
                      <div className="inline-block rounded bg-blue-500/15 text-blue-700 dark:text-blue-300 px-3 py-1 font-bold">
                        Root: [ 500 ]
                      </div>
                      <div className="flex justify-center gap-4 text-slate-400">
                        <span>↙</span>
                        <span>↘</span>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div className="rounded border border-blue-500/30 bg-white dark:bg-slate-950 p-1.5 text-slate-700 dark:text-slate-300">
                          Leaf: 12, 42, 198 ⇄
                        </div>
                        <div className="rounded border border-blue-500/30 bg-white dark:bg-slate-950 p-1.5 text-slate-700 dark:text-slate-300">
                          ⇄ Leaf: 501, 742, 990
                        </div>
                      </div>
                    </div>
                  )}
                  {activeTab === 'gin' && (
                    <div className="space-y-1.5">
                      <div className="text-[10px] text-slate-500 dark:text-slate-400 mb-1">
                        Inverted Key → Matching Row Posting Lists:
                      </div>
                      <div className="flex items-center justify-between rounded bg-white dark:bg-slate-950 px-2.5 py-1 border border-violet-500/30">
                        <span className="text-violet-600 dark:text-violet-400 font-bold">
                          &quot;plan&quot;:&quot;enterprise&quot;
                        </span>
                        <span className="text-slate-600 dark:text-slate-300">
                          → rows [14, 88, 409, 912]
                        </span>
                      </div>
                      <div className="flex items-center justify-between rounded bg-white dark:bg-slate-950 px-2.5 py-1 border border-violet-500/30">
                        <span className="text-violet-600 dark:text-violet-400 font-bold">
                          &quot;region&quot;:&quot;eu&quot;
                        </span>
                        <span className="text-slate-600 dark:text-slate-300">
                          → rows [88, 203, 912]
                        </span>
                      </div>
                    </div>
                  )}
                  {activeTab === 'brin' && (
                    <div className="space-y-1.5">
                      <div className="text-[10px] text-slate-500 dark:text-slate-400 mb-1">
                        1 Tiny Summary Entry per 128 Heap Pages:
                      </div>
                      <div className="grid grid-cols-3 gap-1.5 text-center">
                        <div className="rounded border border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-950 p-1.5 text-slate-400 line-through">
                          Pg 0..127
                          <div className="text-[9px]">Nov 1–10 (Skip)</div>
                        </div>
                        <div className="rounded border border-emerald-500 bg-emerald-500/15 p-1.5 text-emerald-700 dark:text-emerald-300 font-bold">
                          Pg 128..255
                          <div className="text-[9px]">Dec 1–10 (Scan!)</div>
                        </div>
                        <div className="rounded border border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-950 p-1.5 text-slate-400 line-through">
                          Pg 256..383
                          <div className="text-[9px]">Dec 11–20 (Skip)</div>
                        </div>
                      </div>
                    </div>
                  )}
                  {activeTab === 'gist' && (
                    <div className="space-y-1.5">
                      <div className="text-[10px] text-slate-500 dark:text-slate-400 mb-1">
                        Overlapping Bounding Boxes / Time Intervals:
                      </div>
                      <div className="relative h-12 rounded-lg bg-white dark:bg-slate-950 border border-zinc-200 dark:border-slate-800 p-1.5">
                        <div className="absolute left-3 top-2 h-3.5 w-24 rounded bg-blue-500/25 border border-blue-500/60 text-[9px] px-1 text-blue-700 dark:text-blue-300">
                          13:00–14:30
                        </div>
                        <div className="absolute left-20 bottom-1.5 h-3.5 w-28 rounded bg-emerald-500/25 border border-emerald-500/60 text-[9px] px-1 text-emerald-700 dark:text-emerald-300">
                          14:00–15:00 (Match)
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Best For & Meters */}
                <div className="flex flex-wrap gap-1.5">
                  {activeSpec.bestFor.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full bg-emerald-500/12 border border-emerald-500/25 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300"
                    >
                      ✓ {tag}
                    </span>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-3 text-[11px]">
                  <div>
                    <div className="flex justify-between text-slate-500 dark:text-slate-400 mb-1">
                      <span>Index Footprint</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-zinc-200 dark:bg-slate-800 overflow-hidden mb-1">
                      <div
                        className="h-full rounded-full bg-blue-500"
                        style={{ width: `${activeSpec.sizePct}%` }}
                      />
                    </div>
                    <div className="font-mono text-[10px] text-slate-600 dark:text-slate-300">
                      {activeSpec.sizeLabel}
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-slate-500 dark:text-slate-400 mb-1">
                      <span>Write Amplification</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-zinc-200 dark:bg-slate-800 overflow-hidden mb-1">
                      <div
                        className={`h-full rounded-full ${
                          activeSpec.writePct > 70 ? 'bg-amber-500' : 'bg-emerald-500'
                        }`}
                        style={{ width: `${activeSpec.writePct}%` }}
                      />
                    </div>
                    <div className="font-mono text-[10px] text-slate-600 dark:text-slate-300">
                      {activeSpec.writeCostLabel}
                    </div>
                  </div>
                </div>
              </div>

              {/* Live SQL Example */}
              <div className="lg:col-span-6 space-y-2.5 flex flex-col justify-between">
                <div className="rounded-xl border border-slate-800 bg-[#0d1117] p-3.5 font-mono text-xs text-slate-200 space-y-3">
                  <div>
                    <div className="text-[10px] uppercase tracking-wider text-sky-400 mb-1">
                      -- Create Index
                    </div>
                    <pre className="whitespace-pre-wrap text-[11.5px] leading-relaxed">
                      {activeSpec.createSql}
                    </pre>
                  </div>
                  <div className="border-t border-slate-800 pt-2.5">
                    <div className="text-[10px] uppercase tracking-wider text-emerald-400 mb-1">
                      -- Query Accelerated by {activeSpec.name}
                    </div>
                    <pre className="whitespace-pre-wrap text-[11.5px] leading-relaxed">
                      {activeSpec.querySql}
                    </pre>
                  </div>
                </div>
                <div className="rounded-xl border border-amber-500/30 bg-amber-500/8 dark:bg-amber-950/25 px-3 py-2 text-xs text-amber-900 dark:text-amber-200">
                  <strong>Avoid when:</strong> {activeSpec.avoidWhen}
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Interactive Leftmost Prefix Tester */}
        <div className="rounded-2xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-950/90 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-blue-500" />
              <span className="text-xs font-extrabold text-slate-900 dark:text-white">
                Leftmost Prefix Tester:
              </span>
              <code className="rounded bg-blue-500/12 px-2 py-0.5 font-mono text-[11px] font-bold text-blue-700 dark:text-blue-300">
                INDEX (tenant_id, created_at)
              </code>
            </div>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              Click a WHERE clause to test
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
            {COMPOSITE_TESTS.map((item) => {
              const active = selectedComposite === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedComposite(item.id)}
                  className={`rounded-xl border p-2.5 text-left transition cursor-pointer ${
                    active
                      ? item.usesIndex
                        ? 'border-emerald-500 bg-emerald-500/10'
                        : 'border-rose-500 bg-rose-500/10'
                      : 'border-zinc-200 dark:border-slate-800 bg-zinc-50 dark:bg-slate-900 hover:border-slate-400 dark:hover:border-slate-600'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 mb-1">
                    <span
                      className={`inline-flex items-center gap-1 text-[10.5px] font-bold ${
                        item.usesIndex
                          ? 'text-emerald-700 dark:text-emerald-300'
                          : 'text-rose-700 dark:text-rose-300'
                      }`}
                    >
                      {item.usesIndex ? (
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      ) : (
                        <XCircle className="h-3.5 w-3.5" />
                      )}
                      {item.verdict}
                    </span>
                  </div>
                  <div className="font-mono text-[10.5px] text-slate-800 dark:text-slate-200">
                    {item.sql}
                  </div>
                </button>
              );
            })}
          </div>

          {(() => {
            const activeItem =
              COMPOSITE_TESTS.find((t) => t.id === selectedComposite) ?? COMPOSITE_TESTS[0];
            return (
              <div className="flex items-center gap-2 rounded-xl bg-zinc-50 dark:bg-slate-900 px-3.5 py-2 text-xs text-slate-700 dark:text-slate-300">
                <Clock className="h-3.5 w-3.5 shrink-0 text-blue-500" />
                <span>{activeItem.note}</span>
              </div>
            );
          })()}
        </div>
      </div>
    </InteractiveLab>
  );
}
