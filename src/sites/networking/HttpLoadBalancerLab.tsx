import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertOctagon,
  CheckCircle2,
  Flame,
  Gauge,
  Network,
  Play,
  Server,
  ShieldAlert,
  Zap,
} from 'lucide-react';
import { InteractiveLab } from '../../components/LearningBlocks';

type LabMode = 'race' | 'lb';
type LbAlgo = 'round-robin' | 'least-conn' | 'consistent-hash';

const ASSETS = [
  { id: 'html', name: 'index.html', sizeKb: 18 },
  { id: 'css', name: 'styles.css', sizeKb: 24 },
  { id: 'js', name: 'app.js', sizeKb: 42 },
  { id: 'img', name: 'hero.webp', sizeKb: 55 },
  { id: 'api', name: 'api.json', sizeKb: 16 },
  { id: 'font', name: 'fonts.woff2', sizeKb: 28 },
];

interface ProtocolState {
  progress: number[]; // 0..100 for each of 6 assets
  stalledStreams: number[]; // indices currently stalled
  globalStallTicks: number;
  doneMs: number | null;
  droppedPackets: number;
}

interface BackendNode {
  id: string;
  name: string;
  zone: string;
  healthy: boolean;
  activeConns: number;
  totalReqs: number;
  hashRange: string;
  lastKey?: string;
}

interface RoutingEvent {
  id: number;
  clientKey: string;
  targetName: string;
  reason: string;
}

const CLIENT_KEYS = ['user-alice', 'user-bob', 'user-carol', 'user-dave', 'user-erin', 'user-frank'];

function stableHash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function createInitialProtocolState(): ProtocolState {
  return {
    progress: [0, 0, 0, 0, 0, 0],
    stalledStreams: [],
    globalStallTicks: 0,
    doneMs: null,
    droppedPackets: 0,
  };
}

const INITIAL_BACKENDS: BackendNode[] = [
  { id: 'n1', name: 'api-us-1', zone: 'az-1a', healthy: true, activeConns: 2, totalReqs: 0, hashRange: '0x00–0x3F' },
  { id: 'n2', name: 'api-us-2', zone: 'az-1b', healthy: true, activeConns: 5, totalReqs: 0, hashRange: '0x40–0x7F' },
  { id: 'n3', name: 'api-us-3', zone: 'az-1c', healthy: true, activeConns: 1, totalReqs: 0, hashRange: '0x80–0xBF' },
  { id: 'n4', name: 'api-us-4', zone: 'az-1d', healthy: true, activeConns: 4, totalReqs: 0, hashRange: '0xC0–0xFF' },
];

export function HttpLoadBalancerLab() {
  const [labMode, setLabMode] = useState<LabMode>('race');

  // --- Protocol Race State ---
  const [lossPct, setLossPct] = useState<number>(8);
  const [racing, setRacing] = useState<boolean>(false);
  const [elapsedMs, setElapsedMs] = useState<number>(0);
  const [h1, setH1] = useState<ProtocolState>(createInitialProtocolState);
  const [h2, setH2] = useState<ProtocolState>(createInitialProtocolState);
  const [h3, setH3] = useState<ProtocolState>(createInitialProtocolState);

  const raceIntervalRef = useRef<number | null>(null);
  const tickRef = useRef<number>(0);

  // Refs for atomic tick stepping
  const h1Ref = useRef<ProtocolState>(createInitialProtocolState());
  const h2Ref = useRef<ProtocolState>(createInitialProtocolState());
  const h3Ref = useRef<ProtocolState>(createInitialProtocolState());
  const h3StreamStallRef = useRef<number[]>([0, 0, 0, 0, 0, 0]);
  const h1LaneStallRef = useRef<number[]>([0, 0]);

  // --- Load Balancer State ---
  const [algo, setAlgo] = useState<LbAlgo>('round-robin');
  const [selectedClientKey, setSelectedClientKey] = useState<string>('user-alice');
  const [backends, setBackends] = useState<BackendNode[]>(INITIAL_BACKENDS);
  const [lastRoutedId, setLastRoutedId] = useState<string | null>(null);
  const [pulseSeq, setPulseSeq] = useState<number>(0);
  const [lbLogs, setLbLogs] = useState<RoutingEvent[]>([]);
  const rrCursorRef = useRef<number>(0);
  const burstTimersRef = useRef<number[]>([]);

  const stopRace = useCallback(() => {
    if (raceIntervalRef.current !== null) {
      window.clearInterval(raceIntervalRef.current);
      raceIntervalRef.current = null;
    }
    setRacing(false);
  }, []);

  const clearBurstTimers = useCallback(() => {
    for (const t of burstTimersRef.current) {
      window.clearTimeout(t);
    }
    burstTimersRef.current = [];
  }, []);

  useEffect(() => {
    return () => {
      stopRace();
      clearBurstTimers();
    };
  }, [stopRace, clearBurstTimers]);

  // Gently decay active connections over time in LB simulator so Least Connections feels alive
  useEffect(() => {
    if (labMode !== 'lb') return;
    const decay = window.setInterval(() => {
      setBackends((prev) =>
        prev.map((node) => ({
          ...node,
          activeConns: node.activeConns > 0 ? Math.max(0, node.activeConns - 1) : 0,
        })),
      );
    }, 2400);
    return () => window.clearInterval(decay);
  }, [labMode]);

  const startRace = () => {
    stopRace();
    tickRef.current = 0;
    h1Ref.current = createInitialProtocolState();
    h2Ref.current = createInitialProtocolState();
    h3Ref.current = createInitialProtocolState();
    h3StreamStallRef.current = [0, 0, 0, 0, 0, 0];
    h1LaneStallRef.current = [0, 0];
    setH1(createInitialProtocolState());
    setH2(createInitialProtocolState());
    setH3(createInitialProtocolState());
    setElapsedMs(0);
    setRacing(true);

    const dropProb = lossPct / 100;

    raceIntervalRef.current = window.setInterval(() => {
      tickRef.current += 1;
      const nowMs = tickRef.current * 24;
      setElapsedMs(nowMs);

      // --- 1) HTTP/1.1: 2 TCP lanes (even indices lane 0, odd indices lane 1), sequential per lane ---
      const nextH1 = {
        ...h1Ref.current,
        progress: [...h1Ref.current.progress],
        stalledStreams: [] as number[],
      };
      if (nextH1.doneMs === null && tickRef.current >= 4) {
        // TCP+TLS setup penalty: 4 ticks (~96ms)
        for (const lane of [0, 1]) {
          const laneIndices = lane === 0 ? [0, 2, 4] : [1, 3, 5];
          const activeAsset = laneIndices.find((idx) => nextH1.progress[idx] < 100);
          if (activeAsset !== undefined) {
            if (h1LaneStallRef.current[lane] > 0) {
              h1LaneStallRef.current[lane] -= 1;
              nextH1.stalledStreams.push(activeAsset);
            } else if (dropProb > 0 && Math.random() < dropProb * 0.55) {
              h1LaneStallRef.current[lane] = 4;
              nextH1.droppedPackets += 1;
              nextH1.stalledStreams.push(activeAsset);
            } else {
              nextH1.progress[activeAsset] = Math.min(100, nextH1.progress[activeAsset] + 18);
            }
          }
        }
        if (nextH1.progress.every((p) => p >= 100)) {
          nextH1.doneMs = nowMs;
        }
      }
      h1Ref.current = nextH1;
      setH1(nextH1);

      // --- 2) HTTP/2: All 6 streams multiplexed over ONE TCP socket! Packet loss freezes ALL streams! ---
      const nextH2 = {
        ...h2Ref.current,
        progress: [...h2Ref.current.progress],
        stalledStreams: [] as number[],
      };
      if (nextH2.doneMs === null && tickRef.current >= 3) {
        // 1 TCP + TLS 1.3 setup: 3 ticks (~72ms)
        if (nextH2.globalStallTicks > 0) {
          nextH2.globalStallTicks -= 1;
          nextH2.stalledStreams = nextH2.progress
            .map((p, i) => (p < 100 ? i : -1))
            .filter((i) => i >= 0);
        } else if (dropProb > 0 && Math.random() < dropProb * 0.85) {
          // Single TCP packet drop halts ENTIRE multiplexed connection (TCP Head-of-Line Blocking!)
          nextH2.globalStallTicks = 5;
          nextH2.droppedPackets += 1;
          nextH2.stalledStreams = nextH2.progress
            .map((p, i) => (p < 100 ? i : -1))
            .filter((i) => i >= 0);
        } else {
          for (let i = 0; i < 6; i++) {
            if (nextH2.progress[i] < 100) {
              const speed = i === 3 ? 9.5 : i === 2 ? 11.5 : 14;
              nextH2.progress[i] = Math.min(100, nextH2.progress[i] + speed);
            }
          }
        }
        if (nextH2.progress.every((p) => p >= 100)) {
          nextH2.doneMs = nowMs;
        }
      }
      h2Ref.current = nextH2;
      setH2(nextH2);

      // --- 3) HTTP/3 (QUIC over UDP): Faster 1-RTT integrated TLS + independent stream loss recovery! ---
      const nextH3 = {
        ...h3Ref.current,
        progress: [...h3Ref.current.progress],
        stalledStreams: [] as number[],
      };
      if (nextH3.doneMs === null && tickRef.current >= 2) {
        // Integrated QUIC + TLS 1.3 handshake: 2 ticks (~48ms)
        for (let i = 0; i < 6; i++) {
          if (nextH3.progress[i] >= 100) continue;
          if (h3StreamStallRef.current[i] > 0) {
            h3StreamStallRef.current[i] -= 1;
            nextH3.stalledStreams.push(i);
          } else if (dropProb > 0 && Math.random() < dropProb * 0.25) {
            // Only THIS stream pauses briefly; the other 5 streams keep flowing!
            h3StreamStallRef.current[i] = 3;
            nextH3.droppedPackets += 1;
            nextH3.stalledStreams.push(i);
          } else {
            const speed = i === 3 ? 10 : i === 2 ? 12 : 14.5;
            nextH3.progress[i] = Math.min(100, nextH3.progress[i] + speed);
          }
        }
        if (nextH3.progress.every((p) => p >= 100)) {
          nextH3.doneMs = nowMs;
        }
      }
      h3Ref.current = nextH3;
      setH3(nextH3);

      // Stop when all 3 finish or safety cap
      if (
        (nextH1.doneMs !== null && nextH2.doneMs !== null && nextH3.doneMs !== null) ||
        tickRef.current > 90
      ) {
        stopRace();
      }
    }, 115);
  };

  // --- Load Balancer Dispatch ---
  const dispatchRequest = useCallback(
    (explicitKey?: string) => {
      const clientKey =
        explicitKey ??
        (algo === 'consistent-hash'
          ? selectedClientKey
          : CLIENT_KEYS[Math.floor(Math.random() * CLIENT_KEYS.length)]);

      setBackends((prev) => {
        const healthyNodes = prev.filter((n) => n.healthy);
        if (healthyNodes.length === 0) {
          setLastRoutedId(null);
          setLbLogs((logs) => [
            {
              id: Date.now() + Math.random(),
              clientKey,
              targetName: '503 Service Unavailable',
              reason: 'Zero healthy backends in pool!',
            },
            ...logs.slice(0, 5),
          ]);
          return prev;
        }

        let chosen = healthyNodes[0];
        let reason = '';

        if (algo === 'round-robin') {
          chosen = healthyNodes[rrCursorRef.current % healthyNodes.length];
          rrCursorRef.current += 1;
          reason = `Round Robin turn #${rrCursorRef.current}`;
        } else if (algo === 'least-conn') {
          chosen = healthyNodes.reduce((best, curr) =>
            curr.activeConns < best.activeConns ? curr : best,
          );
          reason = `Lowest active connections (${chosen.activeConns})`;
        } else {
          const hashVal = stableHash(clientKey);
          const idx = hashVal % healthyNodes.length;
          chosen = healthyNodes[idx];
          reason = `hash("${clientKey}") → slot ${(hashVal % 256).toString(16).padStart(2, '0')} → ${chosen.name}`;
        }

        setLastRoutedId(chosen.id);
        setPulseSeq((s) => s + 1);
        setLbLogs((logs) => [
          {
            id: Date.now() + Math.random(),
            clientKey,
            targetName: chosen.name,
            reason,
          },
          ...logs.slice(0, 5),
        ]);

        return prev.map((n) =>
          n.id === chosen.id
            ? {
                ...n,
                activeConns: Math.min(18, n.activeConns + 2),
                totalReqs: n.totalReqs + 1,
                lastKey: clientKey,
              }
            : n,
        );
      });
    },
    [algo, selectedClientKey],
  );

  const fireBurst = () => {
    clearBurstTimers();
    const timers: number[] = [];
    for (let i = 0; i < 12; i++) {
      const t = window.setTimeout(() => {
        const key =
          algo === 'consistent-hash'
            ? CLIENT_KEYS[i % 4]
            : CLIENT_KEYS[i % CLIENT_KEYS.length];
        dispatchRequest(key);
      }, i * 130);
      timers.push(t);
    }
    burstTimersRef.current = timers;
  };

  const toggleBackendHealth = (nodeId: string) => {
    setBackends((prev) =>
      prev.map((n) =>
        n.id === nodeId
          ? { ...n, healthy: !n.healthy, activeConns: n.healthy ? 0 : n.activeConns }
          : n,
      ),
    );
  };

  const handleReset = () => {
    stopRace();
    clearBurstTimers();
    setElapsedMs(0);
    setH1(createInitialProtocolState());
    setH2(createInitialProtocolState());
    setH3(createInitialProtocolState());
    setBackends(INITIAL_BACKENDS);
    setLastRoutedId(null);
    setLbLogs([]);
    rrCursorRef.current = 0;
  };

  const raceFinished =
    !racing && h1.doneMs !== null && h2.doneMs !== null && h3.doneMs !== null;

  return (
    <InteractiveLab
      title="Protocol Race (HTTP/1.1 vs HTTP/2 vs HTTP/3) & Load Balancer Simulator"
      subtitle="Watch Head-of-Line blocking hit HTTP/2 under packet loss while QUIC flies — then switch tabs to simulate L7 Load Balancing & Failover."
      badge="Lab 06 · HTTP/3 & LB"
      onReset={handleReset}
      controls={
        <div className="inline-flex rounded-lg border border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-0.5">
          <button
            type="button"
            onClick={() => setLabMode('race')}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition cursor-pointer ${
              labMode === 'race'
                ? 'bg-emerald-600 text-white'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Gauge className="h-3.5 w-3.5" />
            Protocol Race
          </button>
          <button
            type="button"
            onClick={() => setLabMode('lb')}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition cursor-pointer ${
              labMode === 'lb'
                ? 'bg-emerald-600 text-white'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Network className="h-3.5 w-3.5" />
            Load Balancer
          </button>
        </div>
      }
    >
      {labMode === 'race' ? (
        <div className="space-y-4">
          {/* Race Controls */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-2xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-950/90 p-4">
            <div className="flex-1 max-w-md">
              <div className="flex items-center justify-between text-xs mb-1.5">
                <label htmlFor="http-loss-slider" className="font-semibold text-slate-700 dark:text-slate-200">
                  Simulated Wi-Fi / Mobile Packet Loss
                </label>
                <span
                  className={`font-mono font-bold ${
                    lossPct === 0
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : lossPct <= 6
                        ? 'text-amber-600 dark:text-amber-400'
                        : 'text-rose-600 dark:text-rose-400'
                  }`}
                >
                  {lossPct}% {lossPct === 0 ? '(Clean Fiber)' : lossPct >= 10 ? '(Lossy 4G)' : '(Busy Wi-Fi)'}
                </span>
              </div>
              <input
                id="http-loss-slider"
                type="range"
                min={0}
                max={20}
                value={lossPct}
                onChange={(e) => setLossPct(Number(e.target.value))}
                className="unpack-slider w-full"
              />
            </div>

            <div className="flex items-center gap-3">
              <div className="font-mono text-xs text-slate-500 dark:text-slate-400">
                Clock: <strong className="text-slate-900 dark:text-white">{elapsedMs}ms</strong>
              </div>
              <button
                type="button"
                disabled={racing}
                onClick={startRace}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 px-4 py-2 text-xs sm:text-sm font-bold text-white shadow-sm transition cursor-pointer"
              >
                <Play className="h-4 w-4" />
                {racing ? 'Loading 6 Assets...' : 'Load 6 Page Assets'}
              </button>
            </div>
          </div>

          {/* 3 Racing Protocol Lanes */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-3.5">
            {[
              {
                key: 'h1',
                title: 'HTTP/1.1',
                transport: '2 Parallel TCP Lanes · Sequential',
                state: h1,
                accent: 'amber',
                barColor: 'bg-amber-500',
                stallText: 'Lane stalled waiting on earlier asset (HTTP HoL)',
              },
              {
                key: 'h2',
                title: 'HTTP/2',
                transport: '1 Multiplexed TCP Socket',
                state: h2,
                accent: 'sky',
                barColor: 'bg-sky-500',
                stallText: 'TCP HoL STALL! 1 lost packet froze ALL 6 streams!',
              },
              {
                key: 'h3',
                title: 'HTTP/3 (QUIC)',
                transport: 'UDP + Independent Encrypted Streams',
                state: h3,
                accent: 'emerald',
                barColor: 'bg-emerald-500',
                stallText: 'Isolated stream retx — other streams unaffected!',
              },
            ].map((proto) => {
              const hasStall = proto.state.stalledStreams.length > 0;
              const isTcpGlobalStall = proto.key === 'h2' && proto.state.globalStallTicks > 0;

              return (
                <div
                  key={proto.key}
                  className={`rounded-2xl border p-4 transition-all ${
                    isTcpGlobalStall
                      ? 'border-rose-500 bg-rose-500/8 dark:bg-rose-950/30'
                      : proto.state.doneMs !== null
                        ? 'border-emerald-500/50 bg-white dark:bg-slate-950/95'
                        : 'border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-950/90'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <div>
                      <div className="text-sm font-extrabold text-slate-900 dark:text-white">
                        {proto.title}
                      </div>
                      <div className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
                        {proto.transport}
                      </div>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 font-mono text-[11px] font-bold shrink-0 ${
                        proto.state.doneMs !== null
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          : 'bg-zinc-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {proto.state.doneMs !== null ? `${proto.state.doneMs}ms` : racing ? 'Running' : 'Ready'}
                    </span>
                  </div>

                  {/* 6 Asset Progress Bars */}
                  <div className="space-y-2">
                    {ASSETS.map((asset, idx) => {
                      const pct = proto.state.progress[idx];
                      const stalled = proto.state.stalledStreams.includes(idx);
                      return (
                        <div key={asset.id}>
                          <div className="flex items-center justify-between font-mono text-[10.5px] mb-0.5">
                            <span className="text-slate-700 dark:text-slate-300">{asset.name}</span>
                            <span
                              className={
                                stalled
                                  ? 'font-bold text-rose-600 dark:text-rose-400'
                                  : pct >= 100
                                    ? 'font-bold text-emerald-600 dark:text-emerald-400'
                                    : 'text-slate-400'
                              }
                            >
                              {stalled ? 'STALLED' : `${Math.round(pct)}%`}
                            </span>
                          </div>
                          <div className="h-2 w-full rounded-full bg-zinc-100 dark:bg-slate-800 overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-[width] duration-100 ${
                                stalled ? 'bg-rose-500' : pct >= 100 ? 'bg-emerald-500' : proto.barColor
                              }`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Live Status Footer */}
                  <div className="mt-3 pt-2.5 border-t border-zinc-100 dark:border-slate-800 min-h-[34px] flex items-center justify-between gap-2 text-[11px]">
                    {hasStall ? (
                      <span className="font-semibold text-rose-600 dark:text-rose-400">
                        {proto.stallText}
                      </span>
                    ) : (
                      <span className="text-slate-500 dark:text-slate-400">
                        Dropped pkts: <strong className="font-mono">{proto.state.droppedPackets}</strong>
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Winner Explanation Banner */}
          <AnimatePresence>
            {raceFinished && (
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-3.5 text-xs sm:text-sm text-slate-800 dark:text-slate-200 flex items-start gap-2.5"
              >
                <Zap className="h-4 w-4 text-emerald-600 dark:text-emerald-400 mt-0.5 shrink-0" />
                <div>
                  <strong>Race Result at {lossPct}% packet loss:</strong> HTTP/3 finished in{' '}
                  <strong className="font-mono text-emerald-700 dark:text-emerald-300">{h3.doneMs}ms</strong> vs
                  HTTP/2 in <strong className="font-mono">{h2.doneMs}ms</strong> and HTTP/1.1 in{' '}
                  <strong className="font-mono">{h1.doneMs}ms</strong>.{' '}
                  {lossPct === 0
                    ? 'On a 0% loss link, HTTP/2 and HTTP/3 both multiplex cleanly — try cranking packet loss to 10%+ to watch TCP Head-of-Line blocking crush HTTP/2!'
                    : 'Whenever a single packet dropped on HTTP/2’s shared TCP socket, TCP froze all 6 streams until recovery — while QUIC isolated loss to a single UDP stream!'}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      ) : (
        /* TAB B: Load Balancer & Health Check Failover Visualizer */
        <div className="space-y-4">
          {/* Algorithm Switcher & Burst Triggers */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 rounded-2xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-950/90 p-4">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'round-robin', label: 'Round Robin' },
                  { id: 'least-conn', label: 'Least Connections' },
                  { id: 'consistent-hash', label: 'Consistent Hashing' },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setAlgo(item.id)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                    algo === item.id
                      ? 'border-emerald-500 bg-emerald-600 text-white'
                      : 'border-zinc-200 dark:border-slate-700 bg-zinc-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:border-emerald-500/40'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {algo === 'consistent-hash' && (
                <select
                  aria-label="Select client key for consistent hashing"
                  value={selectedClientKey}
                  onChange={(e) => setSelectedClientKey(e.target.value)}
                  className="rounded-lg border border-zinc-200 dark:border-slate-700 bg-zinc-50 dark:bg-slate-900 px-2.5 py-1.5 font-mono text-xs font-semibold text-slate-800 dark:text-slate-200"
                >
                  {CLIENT_KEYS.map((k) => (
                    <option key={k} value={k}>
                      Key: {k}
                    </option>
                  ))}
                </select>
              )}
              <button
                type="button"
                onClick={() => dispatchRequest()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/12 hover:bg-emerald-500/20 px-3 py-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300 transition cursor-pointer"
              >
                <Zap className="h-3.5 w-3.5" />
                Send 1 Req
              </button>
              <button
                type="button"
                onClick={fireBurst}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 px-3.5 py-1.5 text-xs font-bold text-white shadow-xs transition cursor-pointer"
              >
                <Flame className="h-3.5 w-3.5" />
                Fire Burst (12)
              </button>
            </div>
          </div>

          {/* Interactive Topology: LB Node + Animated Lines + 4 Clickable Backend Servers */}
          <div className="rounded-2xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-950/90 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <span className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                L7 Load Balancer → Click Any Backend Server to Toggle Healthy / Unhealthy (503)
              </span>
              <span className="font-mono text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                Healthy Pool: {backends.filter((b) => b.healthy).length}/{backends.length}
              </span>
            </div>

            {/* Central L7 Load Balancer Hub */}
            <div className="flex flex-col items-center mb-3">
              <div className="inline-flex items-center gap-2.5 rounded-2xl border-2 border-emerald-500/60 bg-emerald-500/10 px-5 py-2.5 shadow-sm">
                <Server className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                <div className="text-left">
                  <div className="text-xs font-extrabold text-slate-900 dark:text-white">
                    L7 Load Balancer (NGINX / Envoy)
                  </div>
                  <div className="font-mono text-[10px] text-emerald-700 dark:text-emerald-300">
                    Policy: {algo} · Health probe: GET /healthz every 2s
                  </div>
                </div>
              </div>

              {/* Animated SVG Fan-out Connectors */}
              <svg viewBox="0 0 600 44" className="w-full max-w-2xl h-10 overflow-visible">
                {backends.map((node, idx) => {
                  const targetX = 75 + idx * 150;
                  const isActive = lastRoutedId === node.id && node.healthy;
                  return (
                    <g key={node.id}>
                      <path
                        d={`M 300 0 C 300 22, ${targetX} 18, ${targetX} 44`}
                        fill="none"
                        stroke={!node.healthy ? '#f43f5e' : isActive ? '#10b981' : 'currentColor'}
                        className={!node.healthy || isActive ? '' : 'text-zinc-300 dark:text-slate-700'}
                        strokeWidth={isActive ? 2.8 : 1.5}
                        strokeDasharray={!node.healthy ? '3 4' : isActive ? '6 4' : '4 4'}
                        opacity={!node.healthy ? 0.45 : 1}
                      />
                      {isActive && (
                        <motion.circle
                          key={`lb-dot-${pulseSeq}`}
                          r={4.5}
                          fill="#10b981"
                          initial={{ cx: 300, cy: 2 }}
                          animate={{ cx: targetX, cy: 42 }}
                          transition={{ duration: 0.3, ease: 'easeOut' }}
                        />
                      )}
                    </g>
                  );
                })}
              </svg>
            </div>

            {/* 4 Clickable Backend Server Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {backends.map((node) => {
                const isLast = lastRoutedId === node.id && node.healthy;
                return (
                  <motion.button
                    key={node.id}
                    type="button"
                    whileTap={{ scale: 0.98 }}
                    onClick={() => toggleBackendHealth(node.id)}
                    className={`rounded-xl border-2 p-3 text-left transition cursor-pointer ${
                      !node.healthy
                        ? 'border-rose-500/60 bg-rose-500/10 dark:bg-rose-950/30'
                        : isLast
                          ? 'border-emerald-500 bg-emerald-500/10 ring-2 ring-emerald-500/25'
                          : 'border-zinc-200 dark:border-slate-800 bg-zinc-50/70 dark:bg-slate-900/70 hover:border-emerald-500/50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 mb-1.5">
                      <span className="font-mono text-xs font-extrabold text-slate-900 dark:text-white">
                        {node.name}
                      </span>
                      {node.healthy ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 font-mono text-[9.5px] font-bold text-emerald-700 dark:text-emerald-300">
                          <CheckCircle2 className="h-3 w-3" />
                          200 OK
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/20 px-2 py-0.5 font-mono text-[9.5px] font-bold text-rose-700 dark:text-rose-300">
                          <AlertOctagon className="h-3 w-3" />
                          503 DOWN
                        </span>
                      )}
                    </div>

                    <div className="font-mono text-[10px] text-slate-500 dark:text-slate-400 mb-2">
                      {node.zone} · Ring {node.hashRange}
                    </div>

                    {/* Active Connections Meter */}
                    <div className="mb-2">
                      <div className="flex items-center justify-between text-[10.5px] mb-1">
                        <span className="text-slate-600 dark:text-slate-400">Active Conns</span>
                        <span className="font-mono font-bold text-slate-900 dark:text-white">
                          {node.activeConns}
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-zinc-200 dark:bg-slate-800 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-[width] duration-300 ${
                            !node.healthy
                              ? 'bg-rose-500'
                              : node.activeConns > 10
                                ? 'bg-amber-500'
                                : 'bg-emerald-500'
                          }`}
                          style={{ width: `${Math.min(100, (node.activeConns / 18) * 100)}%` }}
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between font-mono text-[10.5px] pt-1.5 border-t border-zinc-200/70 dark:border-slate-800">
                      <span className="text-slate-500 dark:text-slate-400">Served:</span>
                      <span className="font-bold text-slate-800 dark:text-slate-200">
                        {node.totalReqs} reqs
                      </span>
                    </div>

                    <div className="mt-1.5 text-[10px] font-semibold text-slate-400">
                      {node.healthy ? 'Click to inject failure' : 'Ejected · Click to recover'}
                    </div>
                  </motion.button>
                );
              })}
            </div>
          </div>

          {/* Live LB Routing Decision Log */}
          <div className="rounded-2xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-950/90 p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Live Load Balancer Routing Decisions
              </span>
              {backends.some((b) => !b.healthy) && (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-600 dark:text-amber-400">
                  <ShieldAlert className="h-3.5 w-3.5" />
                  Health-check failover active!
                </span>
              )}
            </div>
            {lbLogs.length === 0 ? (
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Click <strong>Send 1 Req</strong> or <strong>Fire Burst (12)</strong> — then click a server to simulate an outage and watch failover!
              </div>
            ) : (
              <div className="space-y-1.5 font-mono text-[11px]">
                {lbLogs.map((ev) => (
                  <div
                    key={ev.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-zinc-200/80 dark:border-slate-800 bg-zinc-50 dark:bg-slate-900 px-3 py-1.5"
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-slate-400">{ev.clientKey}</span>
                      <span className="text-slate-500">→</span>
                      <span
                        className={`font-bold ${
                          ev.targetName.includes('503')
                            ? 'text-rose-600 dark:text-rose-400'
                            : 'text-emerald-600 dark:text-emerald-400'
                        }`}
                      >
                        {ev.targetName}
                      </span>
                    </div>
                    <span className="text-slate-500 dark:text-slate-400">{ev.reason}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </InteractiveLab>
  );
}
