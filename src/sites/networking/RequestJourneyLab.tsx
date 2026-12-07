import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ChevronLeft,
  ChevronRight,
  Flame,
  Pause,
  Play,
  Snowflake,
  Zap,
} from 'lucide-react';
import { InteractiveLab } from '../../components/LearningBlocks';

type ConnectionMode = 'cold' | 'warm';

interface JourneyStep {
  id: string;
  label: string;
  shortLabel: string;
  actorFrom: 'browser' | 'dns' | 'server';
  actorTo: 'browser' | 'dns' | 'server';
  roundTrip: boolean;
  coldMs: number;
  warmMs: number;
  skippedWhenWarm: boolean;
  color: string;
  barClass: string;
  wirePreviewCold: string;
  wirePreviewWarm: string;
  plainEnglishCold: string;
  plainEnglishWarm: string;
}

const STEPS: JourneyStep[] = [
  {
    id: 'parse',
    label: '1. Browser Parses URL & Checks Cache',
    shortLabel: 'URL Parse',
    actorFrom: 'browser',
    actorTo: 'browser',
    roundTrip: false,
    coldMs: 2,
    warmMs: 1,
    skippedWhenWarm: false,
    color: '#64748b',
    barClass: 'bg-slate-500',
    wirePreviewCold: 'URL("https://api.oneuptime.com/v1/status") → scheme=https, port=443',
    wirePreviewWarm: 'URL parsed · DNS cache HIT (104.21.48.12) · Keep-Alive socket #42 READY',
    plainEnglishCold:
      'Your browser splits the URL into protocol (https), domain (api.oneuptime.com), and path (/v1/status). No cached IP or open socket exists yet.',
    plainEnglishWarm:
      'Your browser finds both the cached IP address AND an already-open, encrypted TCP+TLS Keep-Alive socket to the server!',
  },
  {
    id: 'dns',
    label: '2. DNS Lookup (Domain → IP)',
    shortLabel: 'DNS Lookup',
    actorFrom: 'browser',
    actorTo: 'dns',
    roundTrip: true,
    coldMs: 28,
    warmMs: 0,
    skippedWhenWarm: true,
    color: '#0ea5e9',
    barClass: 'bg-sky-500',
    wirePreviewCold: 'UDP :53  QUERY A api.oneuptime.com  →  ANSWER 104.21.48.12 (TTL 300s)',
    wirePreviewWarm: 'SKIPPED — Resolved from local OS / browser DNS cache in 0ms',
    plainEnglishCold:
      'Computers route packets by IP numbers, not English names. Your OS asks a DNS resolver to translate api.oneuptime.com into 104.21.48.12.',
    plainEnglishWarm:
      'Skipped completely! Because the DNS answer is still within its TTL (Time To Live), your device remembers 104.21.48.12 instantly.',
  },
  {
    id: 'tcp',
    label: '3. TCP 3-Way Handshake',
    shortLabel: 'TCP 3-Way',
    actorFrom: 'browser',
    actorTo: 'server',
    roundTrip: true,
    coldMs: 36,
    warmMs: 0,
    skippedWhenWarm: true,
    color: '#f59e0b',
    barClass: 'bg-amber-500',
    wirePreviewCold: 'SYN (seq=100)  →  SYN-ACK (seq=500, ack=101)  →  ACK (ack=501)',
    wirePreviewWarm: 'SKIPPED — Reusing existing ESTABLISHED TCP connection (Keep-Alive)',
    plainEnglishCold:
      'Before sending real data, browser and server verify both directions work by exchanging SYN, SYN-ACK, and ACK — costing one full network round-trip (1 RTT).',
    plainEnglishWarm:
      'Skipped! HTTP Keep-Alive kept the previous TCP socket open, saving a full round-trip across the internet.',
  },
  {
    id: 'tls',
    label: '4. TLS 1.3 Security Handshake',
    shortLabel: 'TLS 1.3',
    actorFrom: 'browser',
    actorTo: 'server',
    roundTrip: true,
    coldMs: 38,
    warmMs: 0,
    skippedWhenWarm: true,
    color: '#8b5cf6',
    barClass: 'bg-violet-500',
    wirePreviewCold: 'ClientHello + X25519 KeyShare  ⇄  ServerHello + X.509 Cert + Finished',
    wirePreviewWarm: 'SKIPPED — Active AES-256-GCM session keys already negotiated on socket',
    plainEnglishCold:
      'Browser and server agree on secret encryption keys using Diffie-Hellman math and verify the server’s SSL certificate so nobody on Wi-Fi or your ISP can snoop.',
    plainEnglishWarm:
      'Skipped! The reused connection already has active TLS 1.3 encryption keys ready to encrypt bytes immediately.',
  },
  {
    id: 'http',
    label: '5. HTTP Request & Server Response',
    shortLabel: 'HTTP GET/200',
    actorFrom: 'browser',
    actorTo: 'server',
    roundTrip: true,
    coldMs: 40,
    warmMs: 24,
    skippedWhenWarm: false,
    color: '#10b981',
    barClass: 'bg-emerald-500',
    wirePreviewCold: 'GET /v1/status HTTP/2  →  200 OK (content-type: application/json, 1.4 KB)',
    wirePreviewWarm: 'GET /v1/status HTTP/2 (warm cwnd)  →  200 OK (1.4 KB, no slow-start delay)',
    plainEnglishCold:
      'Finally! Your encrypted HTTP GET crosses the wire, the origin computes the answer, and streams back status 200 OK with the response payload.',
    plainEnglishWarm:
      'The browser immediately fires the encrypted HTTP GET on the warm socket — and because TCP already ramped up its congestion window, it arrives even faster!',
  },
  {
    id: 'render',
    label: '6. Parse Response & Render UI',
    shortLabel: 'Render',
    actorFrom: 'browser',
    actorTo: 'browser',
    roundTrip: false,
    coldMs: 12,
    warmMs: 9,
    skippedWhenWarm: false,
    color: '#14b8a6',
    barClass: 'bg-teal-500',
    wirePreviewCold: 'Decode gzip → Parse DOM/JSON → Layout & Composite → First Paint!',
    wirePreviewWarm: 'Decode gzip → Parse JSON → Hydrate state → Pixels painted in 34ms total!',
    plainEnglishCold:
      'Your browser decompresses the payload, parses HTML/CSS/JSON, and paints pixels onto your screen. Total cold journey: 156ms.',
    plainEnglishWarm:
      'Your browser paints the result in just 34ms total — 4.5× faster purely because DNS caching and Keep-Alive skipped the setup round-trips!',
  },
];

const ACTOR_X: Record<'browser' | 'dns' | 'server', number> = {
  browser: 78,
  dns: 260,
  server: 442,
};

export function RequestJourneyLab() {
  const [mode, setMode] = useState<ConnectionMode>('cold');
  const [stepIdx, setStepIdx] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);

  const coldTotal = STEPS.reduce((sum, s) => sum + s.coldMs, 0);
  const warmTotal = STEPS.reduce((sum, s) => sum + s.warmMs, 0);
  const savedMs = coldTotal - warmTotal;

  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setInterval(() => {
      setStepIdx((prev) => {
        if (prev >= STEPS.length - 1) {
          setIsPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 1500);
    return () => window.clearInterval(timer);
  }, [isPlaying]);

  const handleReset = () => {
    setIsPlaying(false);
    setStepIdx(0);
  };

  const handlePlayToggle = () => {
    if (!isPlaying && stepIdx === STEPS.length - 1) {
      setStepIdx(0);
    }
    setIsPlaying((p) => !p);
  };

  const currentStep = STEPS[stepIdx];

  // Compute waterfall offsets for current mode
  let runningOffset = 0;
  const waterfallRows = STEPS.map((step, idx) => {
    const duration = mode === 'cold' ? step.coldMs : step.warmMs;
    const start = runningOffset;
    runningOffset += duration;
    return {
      ...step,
      idx,
      start,
      duration,
      reached: idx <= stepIdx,
      active: idx === stepIdx,
      skipped: mode === 'warm' && step.skippedWhenWarm,
    };
  });

  const elapsedAtCurrentStep = waterfallRows
    .slice(0, stepIdx + 1)
    .reduce((sum, r) => sum + r.duration, 0);

  return (
    <InteractiveLab
      title="End-to-End Request Journey Animator"
      subtitle="Step through every network hop and compare a Cold Connection against Warm Keep-Alive + DNS Cache."
      badge="Lab 01 · Live Request"
      onReset={handleReset}
      controls={
        <div className="flex flex-wrap items-center gap-1.5">
          <div className="inline-flex rounded-lg border border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-0.5">
            <button
              type="button"
              onClick={() => {
                setMode('cold');
                setStepIdx(0);
                setIsPlaying(false);
              }}
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold transition cursor-pointer ${
                mode === 'cold'
                  ? 'bg-sky-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Snowflake className="h-3 w-3" />
              Cold ({coldTotal}ms)
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('warm');
                setStepIdx(0);
                setIsPlaying(false);
              }}
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold transition cursor-pointer ${
                mode === 'warm'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Flame className="h-3 w-3" />
              Warm ({warmTotal}ms)
            </button>
          </div>
          <button
            type="button"
            onClick={handlePlayToggle}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 px-3 py-1.5 text-xs font-bold text-white transition cursor-pointer"
          >
            {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {isPlaying ? 'Pause' : 'Auto-Play'}
          </button>
        </div>
      }
    >
      {/* Savings Banner */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-950/80 px-3.5 py-2.5">
        <div className="flex items-center gap-2 text-xs">
          <Zap
            className={`h-4 w-4 shrink-0 ${
              mode === 'warm' ? 'text-emerald-500' : 'text-sky-500'
            }`}
          />
          <span className="font-semibold text-slate-800 dark:text-slate-200">
            {mode === 'cold'
              ? 'Cold Connection: paying full DNS + TCP 3-Way + TLS 1.3 setup cost.'
              : `Warm Keep-Alive + DNS Cache: skipping 3 round-trips saves ${savedMs}ms (${Math.round((savedMs / coldTotal) * 100)}% faster)!`}
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setIsPlaying(false);
              setStepIdx((s) => Math.max(0, s - 1));
            }}
            disabled={stepIdx === 0}
            className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 dark:border-slate-700 bg-zinc-50 dark:bg-slate-900 px-2.5 py-1 text-xs font-semibold text-slate-700 dark:text-slate-200 disabled:opacity-40 hover:bg-zinc-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            Prev
          </button>
          <span className="font-mono text-xs font-bold text-slate-500 dark:text-slate-400 px-1.5">
            {stepIdx + 1}/{STEPS.length}
          </span>
          <button
            type="button"
            onClick={() => {
              setIsPlaying(false);
              setStepIdx((s) => Math.min(STEPS.length - 1, s + 1));
            }}
            disabled={stepIdx === STEPS.length - 1}
            className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 dark:border-slate-700 bg-zinc-50 dark:bg-slate-900 px-2.5 py-1 text-xs font-semibold text-slate-700 dark:text-slate-200 disabled:opacity-40 hover:bg-zinc-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            Next
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Main Split: Animated Sequence SVG + Waterfall Breakdown */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        {/* Left: Animated Sequence Diagram */}
        <div className="xl:col-span-7 rounded-xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-950/90 p-3.5">
          <div className="flex items-center justify-between mb-2">
            <span className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Packet Sequence Diagram
            </span>
            <span className="font-mono text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
              Elapsed: {elapsedAtCurrentStep}ms
            </span>
          </div>
          <svg
            viewBox="0 0 520 278"
            className="w-full h-auto"
            role="img"
            aria-label="Sequence diagram of browser, DNS resolver, and origin server"
          >
            {/* Column Headers & Vertical Lifelines */}
            {[
              { id: 'browser', x: 78, title: 'Browser', sub: '192.168.1.42' },
              { id: 'dns', x: 260, title: 'DNS Resolver', sub: '1.1.1.1:53' },
              { id: 'server', x: 442, title: 'Origin Server', sub: '104.21.48.12:443' },
            ].map((col) => (
              <g key={col.id}>
                <rect
                  x={col.x - 58}
                  y={6}
                  width={116}
                  height={36}
                  rx={10}
                  className="fill-zinc-50 dark:fill-slate-900 stroke-zinc-300 dark:stroke-slate-700"
                  strokeWidth={1.3}
                />
                <text
                  x={col.x}
                  y={21}
                  textAnchor="middle"
                  className="font-sans text-[11px] font-bold fill-slate-900 dark:fill-white"
                >
                  {col.title}
                </text>
                <text
                  x={col.x}
                  y={35}
                  textAnchor="middle"
                  className="font-mono text-[9px] fill-slate-500 dark:fill-slate-400"
                >
                  {col.sub}
                </text>
                <line
                  x1={col.x}
                  y1={42}
                  x2={col.x}
                  y2={270}
                  stroke="currentColor"
                  className="text-zinc-200 dark:text-slate-800"
                  strokeWidth={1.5}
                  strokeDasharray="4 4"
                />
              </g>
            ))}

            {/* Sequence Arrows for each Step */}
            {waterfallRows.map((row, idx) => {
              const y = 66 + idx * 36;
              const x1 = ACTOR_X[row.actorFrom];
              const x2 = ACTOR_X[row.actorTo];
              const isSelf = x1 === x2;
              const dimmed = !row.reached;

              return (
                <g
                  key={row.id}
                  onClick={() => {
                    setIsPlaying(false);
                    setStepIdx(idx);
                  }}
                  className="cursor-pointer"
                  opacity={dimmed ? 0.28 : 1}
                >
                  {/* Active highlight band */}
                  {row.active && (
                    <motion.rect
                      layoutId="journeyActiveBand"
                      x={10}
                      y={y - 14}
                      width={500}
                      height={30}
                      rx={8}
                      fill={row.skipped ? 'rgba(16,185,129,0.08)' : `${row.color}18`}
                      stroke={row.skipped ? '#10b981' : row.color}
                      strokeOpacity={0.45}
                      strokeWidth={1}
                    />
                  )}

                  {row.skipped ? (
                    /* Skipped cached indicator */
                    <g>
                      <rect
                        x={x1 + 26}
                        y={y - 9}
                        width={210}
                        height={19}
                        rx={9}
                        className="fill-emerald-500/15 stroke-emerald-500/50"
                        strokeDasharray="3 2"
                      />
                      <text
                        x={x1 + 131}
                        y={y + 4}
                        textAnchor="middle"
                        className="font-mono text-[9.5px] font-bold fill-emerald-700 dark:fill-emerald-300"
                      >
                        ⚡ {row.shortLabel} SKIPPED (0ms cache/reuse)
                      </text>
                    </g>
                  ) : isSelf ? (
                    /* Local Browser Loop */
                    <g>
                      <circle cx={x1} cy={y} r={5} fill={row.color} />
                      <rect
                        x={x1 + 14}
                        y={y - 10}
                        width={160}
                        height={20}
                        rx={6}
                        className="fill-white dark:fill-slate-900"
                        stroke={row.color}
                        strokeWidth={1.2}
                      />
                      <text
                        x={x1 + 22}
                        y={y + 3.5}
                        className="font-mono text-[9.5px] font-bold fill-slate-700 dark:fill-slate-200"
                      >
                        {row.shortLabel} ({row.duration}ms)
                      </text>
                    </g>
                  ) : (
                    /* Outbound + Return Network Arrow */
                    <g>
                      {/* Outbound arrow */}
                      <motion.line
                        initial={false}
                        animate={{
                          x2: row.reached ? x2 - 6 : x1 + 12,
                        }}
                        transition={{ duration: 0.45, ease: 'easeOut' }}
                        x1={x1}
                        y1={y - 4}
                        y2={y - 4}
                        stroke={row.color}
                        strokeWidth={row.active ? 2.5 : 1.8}
                      />
                      {row.reached && (
                        <polygon
                          points={`${x2},${y - 4} ${x2 - 7},${y - 8} ${x2 - 7},${y}`}
                          fill={row.color}
                        />
                      )}

                      {/* Return arrow */}
                      {row.roundTrip && (
                        <>
                          <motion.line
                            initial={false}
                            animate={{
                              x2: row.reached ? x1 + 6 : x2 - 12,
                            }}
                            transition={{ duration: 0.45, delay: 0.12, ease: 'easeOut' }}
                            x1={x2}
                            y1={y + 6}
                            y2={y + 6}
                            stroke={row.color}
                            strokeWidth={row.active ? 2 : 1.4}
                            strokeDasharray="4 3"
                          />
                          {row.reached && (
                            <polygon
                              points={`${x1},${y + 6} ${x1 + 7},${y + 2} ${x1 + 7},${y + 10}`}
                              fill={row.color}
                            />
                          )}
                        </>
                      )}

                      {/* Animated pulse dot on active row */}
                      {row.active && (
                        <motion.circle
                          key={`pulse-${mode}-${row.id}`}
                          r={4.5}
                          fill={row.color}
                          initial={{ cx: x1, cy: y - 4 }}
                          animate={{ cx: [x1, x2, x1], cy: [y - 4, y - 4, y + 6] }}
                          transition={{ duration: 1.35, repeat: Infinity, ease: 'easeInOut' }}
                        />
                      )}

                      {/* Center Pill Label */}
                      <rect
                        x={(x1 + x2) / 2 - 58}
                        y={y - 13}
                        width={116}
                        height={16}
                        rx={8}
                        className="fill-white dark:fill-slate-950"
                        stroke={row.color}
                        strokeWidth={1}
                      />
                      <text
                        x={(x1 + x2) / 2}
                        y={y - 2}
                        textAnchor="middle"
                        fill={row.color}
                        className="font-mono text-[9px] font-bold"
                      >
                        {row.shortLabel} · {row.duration}ms
                      </text>
                    </g>
                  )}
                </g>
              );
            })}
          </svg>
        </div>

        {/* Right: Chrome DevTools Style Millisecond Waterfall */}
        <div className="xl:col-span-5 rounded-xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-950/90 p-3.5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Latency Waterfall (0–{coldTotal}ms scale)
              </span>
              <span className="font-mono text-[10.5px] font-bold text-slate-700 dark:text-slate-300">
                Total: {mode === 'cold' ? coldTotal : warmTotal}ms
              </span>
            </div>

            <div className="space-y-2.5">
              {waterfallRows.map((row) => {
                const leftPct = (row.start / coldTotal) * 100;
                const widthPct = Math.max(row.duration > 0 ? (row.duration / coldTotal) * 100 : 0, row.duration > 0 ? 3 : 0);

                return (
                  <button
                    key={row.id}
                    type="button"
                    onClick={() => {
                      setIsPlaying(false);
                      setStepIdx(row.idx);
                    }}
                    className={`w-full text-left rounded-lg p-1.5 transition cursor-pointer ${
                      row.active
                        ? 'bg-zinc-100 dark:bg-slate-900 ring-1 ring-emerald-500/40'
                        : 'hover:bg-zinc-50 dark:hover:bg-slate-900/50'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[11px] mb-1">
                      <span
                        className={`font-semibold ${
                          row.active
                            ? 'text-slate-900 dark:text-white'
                            : 'text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        {row.shortLabel}
                      </span>
                      <span
                        className={`font-mono text-[10.5px] font-bold ${
                          row.skipped
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {row.skipped ? '0ms (cached)' : `${row.duration}ms`}
                      </span>
                    </div>
                    <div className="relative h-3 w-full rounded-full bg-zinc-100 dark:bg-slate-800/90 overflow-hidden">
                      {!row.skipped && row.reached && (
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${widthPct}%` }}
                          transition={{ duration: 0.45, ease: 'easeOut' }}
                          style={{ left: `${leftPct}%` }}
                          className={`absolute top-0 bottom-0 rounded-full ${row.barClass}`}
                        />
                      )}
                      {row.skipped && row.reached && (
                        <div className="absolute inset-0 flex items-center justify-center font-mono text-[8.5px] font-bold text-emerald-600 dark:text-emerald-400">
                          SKIPPED
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Scale comparison bar */}
          <div className="mt-4 pt-3 border-t border-zinc-200 dark:border-slate-800">
            <div className="flex items-center justify-between text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
              <span>Cold vs Warm Total</span>
              <span className="font-mono text-emerald-600 dark:text-emerald-400">
                -{savedMs}ms saved
              </span>
            </div>
            <div className="space-y-1.5 font-mono text-[10px]">
              <div className="flex items-center gap-2">
                <span className="w-10 text-slate-400">Cold</span>
                <div className="flex-1 h-2 rounded-full bg-zinc-100 dark:bg-slate-800 overflow-hidden">
                  <div className="h-full w-full rounded-full bg-sky-500/80" />
                </div>
                <span className="w-10 text-right text-slate-500 dark:text-slate-400">
                  {coldTotal}ms
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-10 text-slate-400">Warm</span>
                <div className="flex-1 h-2 rounded-full bg-zinc-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-emerald-500"
                    style={{ width: `${(warmTotal / coldTotal) * 100}%` }}
                  />
                </div>
                <span className="w-10 text-right text-emerald-600 dark:text-emerald-400 font-bold">
                  {warmTotal}ms
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Active Step Plain-English + Wire Readout */}
      <AnimatePresence mode="wait">
        <motion.div
          key={`${mode}-${currentStep.id}`}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.18 }}
          className="mt-4 rounded-xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-950/90 p-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
            <h4 className="text-sm font-bold text-slate-900 dark:text-white">
              {currentStep.label}
            </h4>
            <span
              className="rounded-full px-2.5 py-0.5 font-mono text-[10.5px] font-bold"
              style={{
                backgroundColor: `${currentStep.color}20`,
                color: currentStep.color,
              }}
            >
              {mode === 'cold'
                ? `+${currentStep.coldMs}ms`
                : currentStep.skippedWhenWarm
                  ? '0ms · Cache Hit'
                  : `+${currentStep.warmMs}ms`}
            </span>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            {mode === 'cold' ? currentStep.plainEnglishCold : currentStep.plainEnglishWarm}
          </p>
          <div className="mt-2.5 rounded-lg bg-slate-900 px-3 py-2 font-mono text-xs text-emerald-400 overflow-x-auto">
            {mode === 'cold' ? currentStep.wirePreviewCold : currentStep.wirePreviewWarm}
          </div>
        </motion.div>
      </AnimatePresence>
    </InteractiveLab>
  );
}
