import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  HardDrive,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { InteractiveLab } from '../../components/LearningBlocks';
import { useTheme } from '../../utils/theme';

type StorageMode = 'ephemeral' | 'volume';
type ContainerPhase = 'running' | 'removing' | 'recreating';
type Outcome = 'idle' | 'lost' | 'survived';

interface OrderRecord {
  id: number;
  customer: string;
  total: string;
}

const INITIAL_ORDERS: OrderRecord[] = [
  { id: 101, customer: 'Ada Lovelace', total: '$49' },
  { id: 102, customer: 'Grace Hopper', total: '$129' },
  { id: 103, customer: 'Linus Torvalds', total: '$89' },
];

const EXTRA_ORDERS: OrderRecord[] = [
  { id: 104, customer: 'Margaret Hamilton', total: '$175' },
  { id: 105, customer: 'Ken Thompson', total: '$240' },
];

const CONTAINER_IDS = ['pg-4f9a', 'pg-8c2e', 'pg-1d7b', 'pg-6e3a', 'pg-9b5c'];

export function LabVolumesPersistence() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const [mode, setMode] = useState<StorageMode>('ephemeral');
  const [phase, setPhase] = useState<ContainerPhase>('running');
  const [outcome, setOutcome] = useState<Outcome>('idle');
  const [containerIdx, setContainerIdx] = useState(0);
  const [orders, setOrders] = useState<OrderRecord[]>(INITIAL_ORDERS);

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

  const resetForMode = (nextMode: StorageMode) => {
    clearTimers();
    setMode(nextMode);
    setPhase('running');
    setOutcome('idle');
    setOrders(INITIAL_ORDERS);
  };

  const handleReset = () => {
    clearTimers();
    setPhase('running');
    setOutcome('idle');
    setContainerIdx(0);
    setOrders(INITIAL_ORDERS);
  };

  const handleAddOrder = () => {
    if (phase !== 'running') return;
    const nextExtra = EXTRA_ORDERS.find((o) => !orders.some((cur) => cur.id === o.id));
    if (!nextExtra) return;
    setOutcome('idle');
    setOrders((prev) => [...prev, nextExtra]);
  };

  const handleDeleteAndRecreate = () => {
    if (phase !== 'running') return;
    clearTimers();
    setOutcome('idle');
    setPhase('removing');

    const t1 = window.setTimeout(() => {
      if (mode === 'ephemeral') {
        setOrders([]);
      }
      setContainerIdx((idx) => (idx + 1) % CONTAINER_IDS.length);
      setPhase('recreating');
    }, 720);

    const t2 = window.setTimeout(() => {
      setPhase('running');
      setOutcome(mode === 'ephemeral' ? 'lost' : 'survived');
    }, 1380);

    timersRef.current.push(t1, t2);
  };

  const containerId = CONTAINER_IDS[containerIdx];
  const isBusy = phase !== 'running';
  const isVolume = mode === 'volume';
  const canAddOrder =
    phase === 'running' &&
    orders.length > 0 &&
    orders.length < INITIAL_ORDERS.length + EXTRA_ORDERS.length;

  // Theme-aware SVG tokens
  const emerald = isDark ? '#34d399' : '#059669';
  const amber = isDark ? '#fbbf24' : '#d97706';
  const mutedStroke = isDark ? 'rgba(255,255,255,0.16)' : 'rgba(15,23,42,0.14)';
  const pillFill = isDark ? '#151821' : '#ffffff';
  const isBridgeAttached = isVolume && phase === 'running';

  const takeawayMessage =
    phase === 'removing'
      ? isVolume
        ? 'Removing the old database container — your Named Volume stays untouched on the host disk.'
        : 'Deleting the database container along with its temporary internal filesystem…'
      : phase === 'recreating'
        ? isVolume
          ? `Starting fresh container ${containerId} and reconnecting it to the pgdata vault…`
          : `Starting fresh container ${containerId} with a blank filesystem…`
        : outcome === 'lost'
          ? 'Orders vanished permanently! Without a volume, data inside a container is erased the moment it is deleted.'
          : outcome === 'survived'
            ? `Every order survived! Fresh container ${containerId} mounted the external pgdata vault and picked up seamlessly.`
            : isVolume
              ? 'Orders are saved in the external pgdata vault — press Delete & Recreate Container to test survival.'
              : 'Orders currently live inside the container’s temporary layer — press Delete & Recreate Container to see what happens.';

  const statusTone =
    outcome === 'lost'
      ? 'text-rose-600 dark:text-rose-400'
      : isVolume
        ? 'text-emerald-600 dark:text-emerald-400'
        : 'text-amber-600 dark:text-amber-400';

  const statusSummaryLabel =
    outcome === 'lost' ? 'Data Lost' : isVolume ? 'Vault Safe' : 'At Risk';

  return (
    <InteractiveLab
      title="Containers Are Temporary. Volumes Are Permanent."
      subtitle="Switch between saving inside the container or in an external Named Volume, then delete and recreate the database container."
      onReset={handleReset}
      controls={
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex flex-wrap rounded-full border border-zinc-900/8 dark:border-white/10 bg-[var(--bg-paper)] dark:bg-white/5 p-1">
            <button
              type="button"
              onClick={() => resetForMode('ephemeral')}
              className={`rounded-full px-3.5 py-1.5 text-sm font-medium transition cursor-pointer ${
                !isVolume
                  ? 'bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 shadow-xs'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white'
              }`}
            >
              No Volume (Inside Container)
            </button>
            <button
              type="button"
              onClick={() => resetForMode('volume')}
              className={`rounded-full px-3.5 py-1.5 text-sm font-medium transition cursor-pointer ${
                isVolume
                  ? 'bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 shadow-xs'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white'
              }`}
            >
              Named Volume (Safe Vault)
            </button>
          </div>

          <button
            type="button"
            onClick={handleDeleteAndRecreate}
            disabled={isBusy}
            className="inline-flex items-center gap-2 rounded-full bg-rose-600 hover:bg-rose-500 disabled:opacity-55 px-4 py-2 text-sm font-semibold text-white shadow-xs transition cursor-pointer"
          >
            {isBusy ? (
              <RefreshCw className="h-4 w-4 animate-spin" />
            ) : (
              <Trash2 className="h-4 w-4" />
            )}
            {isBusy ? 'Recreating…' : 'Delete & Recreate Container'}
          </button>
        </div>
      }
    >
      {/* Main Architectural Stage: Database Container <-> Mount Conduit <-> Safe Vault */}
      <div className="grid grid-cols-1 md:grid-cols-[1fr_116px_1fr] items-stretch gap-5 md:gap-0">
        {/* LEFT: Database Container (Disposable) */}
        <motion.div
          animate={
            phase === 'removing'
              ? { scale: 0.96, opacity: 0.3 }
              : phase === 'recreating'
                ? { scale: 0.99, opacity: 0.85 }
                : { scale: 1, opacity: 1 }
          }
          transition={{ duration: 0.35, ease: 'easeOut' }}
          className={`rounded-3xl border p-6 sm:p-7 flex flex-col justify-between transition-colors shadow-[0_14px_40px_-24px_rgba(15,23,42,0.16)] ${
            phase === 'removing'
              ? 'border-rose-400/60 dark:border-rose-500/40 bg-rose-50/40 dark:bg-rose-500/5'
              : 'border-zinc-900/8 dark:border-white/10 bg-white dark:bg-[#151821]'
          }`}
        >
          <div>
            {/* Container Header */}
            <div className="flex items-start justify-between gap-3 mb-6">
              <div className="flex items-center gap-3.5">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-sky-500/10 text-sky-600 dark:text-sky-400">
                  <Database className="h-5 w-5" />
                </div>
                <div>
                  <h4 className="text-base sm:text-lg font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
                    Database Container
                  </h4>
                  <div className="mt-0.5 flex items-center gap-2 text-sm text-zinc-500 dark:text-zinc-400">
                    <span>Postgres 16</span>
                    <span aria-hidden="true">·</span>
                    <motion.span
                      key={containerId}
                      initial={{ opacity: 0, y: -3 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.25 }}
                      className="font-mono text-sm font-semibold text-sky-600 dark:text-sky-400"
                    >
                      {containerId}
                    </motion.span>
                  </div>
                </div>
              </div>

              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold shrink-0 ${
                  phase === 'removing'
                    ? 'bg-rose-500/12 text-rose-700 dark:text-rose-300'
                    : phase === 'recreating'
                      ? 'bg-sky-500/12 text-sky-700 dark:text-sky-300'
                      : 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300'
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    phase === 'removing'
                      ? 'bg-rose-500'
                      : phase === 'recreating'
                        ? 'bg-sky-500'
                        : 'bg-emerald-500'
                  }`}
                />
                {phase === 'removing'
                  ? 'Deleting'
                  : phase === 'recreating'
                    ? 'Starting'
                    : 'Running'}
              </span>
            </div>

            {/* Container Storage Content */}
            {!isVolume ? (
              <div>
                <div className="flex items-center justify-between gap-2 mb-3.5">
                  <span className="text-sm font-medium text-zinc-500 dark:text-zinc-400">
                    Writable layer (inside container)
                  </span>
                  {canAddOrder && (
                    <button
                      type="button"
                      onClick={handleAddOrder}
                      className="inline-flex items-center gap-1 rounded-full border border-zinc-900/10 dark:border-white/12 px-2.5 py-1 text-xs font-medium text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-white/8 transition cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Save Order
                    </button>
                  )}
                </div>

                <div className="min-h-[212px] flex flex-col justify-center">
                  <AnimatePresence mode="wait">
                    {orders.length === 0 ? (
                      <motion.div
                        key="empty-ephemeral"
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.25 }}
                        className="rounded-2xl border border-rose-500/20 bg-rose-500/5 px-5 py-8 text-center"
                      >
                        <AlertTriangle className="h-6 w-6 text-rose-500 mx-auto mb-2.5" />
                        <div className="font-mono text-2xl sm:text-3xl font-bold text-rose-600 dark:text-rose-400">
                          0 Orders
                        </div>
                        <p className="mt-1.5 text-sm text-zinc-600 dark:text-zinc-400">
                          Empty database — previous container layer was destroyed.
                        </p>
                      </motion.div>
                    ) : (
                      <motion.div
                        key="ephemeral-list"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0, scale: 0.96 }}
                        transition={{ duration: 0.22 }}
                        className="space-y-2.5"
                      >
                        {orders.map((order) => (
                          <motion.div
                            key={order.id}
                            layout
                            initial={{ opacity: 0, y: -6 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.94 }}
                            transition={{ duration: 0.22 }}
                            className="flex items-center justify-between gap-3 rounded-2xl border border-amber-500/25 bg-amber-50/70 dark:bg-amber-500/8 px-4 py-3"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <span className="h-2.5 w-2.5 rounded-full bg-amber-500 shrink-0" />
                              <div className="min-w-0">
                                <span className="font-mono text-sm font-semibold text-zinc-950 dark:text-zinc-50">
                                  Order #{order.id}
                                </span>
                                <span className="ml-2.5 text-sm text-zinc-500 dark:text-zinc-400 truncate">
                                  {order.customer}
                                </span>
                              </div>
                            </div>
                            <span className="font-mono text-sm font-bold text-amber-700 dark:text-amber-300 shrink-0">
                              {order.total}
                            </span>
                          </motion.div>
                        ))}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            ) : (
              <div className="min-h-[246px] flex flex-col items-center justify-center rounded-2xl border border-zinc-900/6 dark:border-white/8 bg-[var(--bg-paper)]/55 dark:bg-white/[0.02] px-6 py-8 text-center">
                <div className="font-mono text-3xl font-bold text-zinc-950 dark:text-zinc-50">
                  {phase === 'removing' ? 'Detaching…' : `${orders.length} Orders`}
                </div>
                <p className="mt-2 text-sm sm:text-base text-zinc-600 dark:text-zinc-400 max-w-xs leading-relaxed">
                  {phase === 'removing'
                    ? 'Disconnecting cleanly before this container is discarded.'
                    : 'Reads and writes stream directly into the external Named Volume.'}
                </p>
                <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-emerald-500/25 bg-emerald-500/8 px-3.5 py-1.5 font-mono text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                  /var/lib/postgresql/data → pgdata
                </div>
              </div>
            )}
          </div>

          <div className="mt-6 pt-4 border-t border-zinc-900/6 dark:border-white/8 flex items-center justify-between text-sm text-zinc-500 dark:text-zinc-400">
            <span>Lifecycle</span>
            <span className="font-medium text-zinc-800 dark:text-zinc-200">
              Disposable — replaced on deploy
            </span>
          </div>
        </motion.div>

        {/* CENTER: Sculptural Mount Conduit (SVG) */}
        <div className="flex items-center justify-center">
          {/* Desktop horizontal conduit */}
          <svg
            viewBox="0 0 116 140"
            className="hidden md:block w-[116px] h-[140px] select-none overflow-visible"
            role="img"
            aria-label={isVolume ? 'Named Volume mount bridge' : 'No volume mounted'}
          >
            <defs>
              <filter id="vol-pill-shadow" x="-25%" y="-35%" width="150%" height="170%">
                <feDropShadow
                  dx="0"
                  dy="4"
                  stdDeviation="6"
                  floodColor="#0f172a"
                  floodOpacity={isDark ? '0.4' : '0.08'}
                />
              </filter>
            </defs>

            {/* Connecting conduit line */}
            <line
              x1="4"
              y1="70"
              x2="112"
              y2="70"
              stroke={isBridgeAttached ? emerald : isVolume ? mutedStroke : amber}
              strokeOpacity={isBridgeAttached ? 0.85 : isVolume ? 0.6 : 0.45}
              strokeWidth={isBridgeAttached ? 3 : 2}
              strokeDasharray={isBridgeAttached ? '7 6' : '4 6'}
              className={isBridgeAttached ? 'animate-dash-flow' : undefined}
            />

            {/* Terminal connection dots */}
            <circle
              cx="6"
              cy="70"
              r="4.5"
              fill={isBridgeAttached ? emerald : mutedStroke}
            />
            <circle
              cx="110"
              cy="70"
              r="4.5"
              fill={isVolume ? emerald : mutedStroke}
            />

            {/* Crisp status pill */}
            <g filter="url(#vol-pill-shadow)">
              <rect
                x="14"
                y="54"
                width="88"
                height="32"
                rx="16"
                fill={pillFill}
                stroke={isBridgeAttached ? emerald : isVolume ? mutedStroke : amber}
                strokeOpacity={isBridgeAttached ? 0.55 : 0.45}
                strokeWidth="1.5"
              />
              <text
                x="58"
                y="74"
                textAnchor="middle"
                fontSize="12"
                fontFamily="JetBrains Mono, monospace"
                fontWeight="700"
                fill={isBridgeAttached ? emerald : isVolume ? '#71717a' : amber}
              >
                {!isVolume ? 'No Mount' : isBridgeAttached ? 'Mounted' : 'Detached'}
              </text>
            </g>
          </svg>

          {/* Mobile compact vertical badge */}
          <div
            className={`md:hidden inline-flex items-center gap-2 rounded-full border px-4 py-1.5 font-mono text-xs font-bold ${
              isBridgeAttached
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                : isVolume
                  ? 'border-zinc-900/10 dark:border-white/12 bg-white dark:bg-[#151821] text-zinc-500'
                  : 'border-amber-500/35 bg-amber-500/10 text-amber-700 dark:text-amber-300'
            }`}
          >
            {!isVolume ? 'No Volume Mounted' : isBridgeAttached ? 'Mounted → pgdata' : 'Detached'}
          </div>
        </div>

        {/* RIGHT: Named Volume Safe Vault (Permanent) */}
        <div
          className={`rounded-3xl border p-6 sm:p-7 flex flex-col justify-between transition-all duration-300 shadow-[0_14px_40px_-24px_rgba(15,23,42,0.16)] ${
            isVolume
              ? 'border-emerald-500/35 dark:border-emerald-400/30 bg-white dark:bg-[#151821]'
              : 'border-zinc-900/8 dark:border-white/10 bg-white/75 dark:bg-[#151821]/70'
          }`}
        >
          <div>
            {/* Vault Header */}
            <div className="flex items-start justify-between gap-3 mb-6">
              <div className="flex items-center gap-3.5">
                <div
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl transition-colors ${
                    isVolume
                      ? 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400'
                      : 'bg-zinc-900/5 dark:bg-white/6 text-zinc-400 dark:text-zinc-500'
                  }`}
                >
                  {isVolume ? (
                    <ShieldCheck className="h-5 w-5" />
                  ) : (
                    <HardDrive className="h-5 w-5" />
                  )}
                </div>
                <div>
                  <h4 className="text-base sm:text-lg font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
                    Named Volume Vault
                  </h4>
                  <div className="mt-0.5 flex items-center gap-2 text-sm text-zinc-500 dark:text-zinc-400">
                    <span>Host storage</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono text-sm font-semibold text-zinc-700 dark:text-zinc-300">
                      pgdata
                    </span>
                  </div>
                </div>
              </div>

              <span
                className={`rounded-full px-3 py-1 text-xs font-semibold shrink-0 ${
                  isVolume
                    ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300'
                    : 'bg-zinc-900/6 dark:bg-white/8 text-zinc-500 dark:text-zinc-400'
                }`}
              >
                {isVolume ? 'Protected' : 'Unused'}
              </span>
            </div>

            {/* Vault Contents */}
            {!isVolume ? (
              <div className="min-h-[246px] flex flex-col items-center justify-center rounded-2xl border border-dashed border-zinc-900/12 dark:border-white/12 bg-[var(--bg-paper)]/50 dark:bg-white/[0.02] px-6 py-8 text-center">
                <div className="font-mono text-2xl font-bold text-zinc-400 dark:text-zinc-500">
                  Not Attached
                </div>
                <p className="mt-2 text-sm sm:text-base text-zinc-500 dark:text-zinc-400 max-w-xs leading-relaxed">
                  Switch to <strong className="text-zinc-800 dark:text-zinc-200">Named Volume</strong> above to keep orders safely outside the container.
                </p>
              </div>
            ) : (
              <div>
                <div className="flex items-center justify-between gap-2 mb-3.5">
                  <span className="text-sm font-medium text-emerald-700 dark:text-emerald-300">
                    Stored permanently outside container
                  </span>
                  {canAddOrder && (
                    <button
                      type="button"
                      onClick={handleAddOrder}
                      className="inline-flex items-center gap-1 rounded-full border border-emerald-500/25 bg-emerald-500/8 px-2.5 py-1 text-xs font-medium text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/15 transition cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Save Order
                    </button>
                  )}
                </div>

                <div className="space-y-2.5 min-h-[212px]">
                  {orders.map((order) => (
                    <motion.div
                      key={order.id}
                      layout
                      initial={{ opacity: 0, y: -5 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.22 }}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-emerald-500/22 bg-emerald-50/70 dark:bg-emerald-500/8 px-4 py-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                        <div className="min-w-0">
                          <span className="font-mono text-sm font-semibold text-zinc-950 dark:text-zinc-50">
                            Order #{order.id}
                          </span>
                          <span className="ml-2.5 text-sm text-zinc-500 dark:text-zinc-400 truncate">
                            {order.customer}
                          </span>
                        </div>
                      </div>
                      <span className="font-mono text-sm font-bold text-emerald-700 dark:text-emerald-300 shrink-0">
                        {order.total}
                      </span>
                    </motion.div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="mt-6 pt-4 border-t border-zinc-900/6 dark:border-white/8 flex items-center justify-between text-sm text-zinc-500 dark:text-zinc-400">
            <span>Lifecycle</span>
            <span className="font-medium text-zinc-800 dark:text-zinc-200">
              Independent — outlives containers
            </span>
          </div>
        </div>
      </div>

      {/* Single Crisp Plain-English Takeaway Bar */}
      <div className="mt-6 rounded-2xl border border-zinc-900/8 dark:border-white/10 bg-white dark:bg-[#151821] px-6 py-4 flex flex-wrap items-center justify-between gap-4 shadow-[0_8px_24px_-16px_rgba(15,23,42,0.12)]">
        <p className="text-sm sm:text-base text-zinc-700 dark:text-zinc-300 leading-relaxed flex-1 min-w-[240px]">
          {takeawayMessage}
        </p>

        <div className="flex items-center gap-4 shrink-0">
          <div className="text-right">
            <div className={`font-mono text-2xl font-bold leading-none ${statusTone}`}>
              {orders.length} {orders.length === 1 ? 'order' : 'orders'}
            </div>
            <div className="mt-1 text-xs font-medium uppercase tracking-[0.1em] text-zinc-500 dark:text-zinc-400">
              {statusSummaryLabel}
            </div>
          </div>
        </div>
      </div>
    </InteractiveLab>
  );
}
