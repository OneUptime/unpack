import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  CheckCircle2,
  Compass,
  Cpu,
  Database,
  Flame,
  Pause,
  Play,
  Plus,
  Power,
  RefreshCw,
  Server,
  Terminal,
  Zap,
} from 'lucide-react';
import { InteractiveLab } from '../../components/LearningBlocks';

interface ScrapeTarget {
  id: string;
  name: string;
  job: string;
  endpoint: string;
  kind: 'web' | 'worker' | 'db';
  healthy: boolean;
  dynamic?: boolean;
  requestsTotal: number;
  cpuUsage: number;
  lastScrapeMs: number;
  samplesScraped: number;
  lastStatus: 'pending' | 'up' | 'down';
}

const INITIAL_TARGETS: ScrapeTarget[] = [
  {
    id: 'web-1',
    name: 'web-1',
    job: 'frontend-api',
    endpoint: '10.244.1.12:8080/metrics',
    kind: 'web',
    healthy: true,
    requestsTotal: 1420,
    cpuUsage: 0.34,
    lastScrapeMs: 12,
    samplesScraped: 86,
    lastStatus: 'up',
  },
  {
    id: 'web-2',
    name: 'web-2',
    job: 'frontend-api',
    endpoint: '10.244.1.18:8080/metrics',
    kind: 'web',
    healthy: true,
    requestsTotal: 1388,
    cpuUsage: 0.41,
    lastScrapeMs: 14,
    samplesScraped: 86,
    lastStatus: 'up',
  },
  {
    id: 'worker-1',
    name: 'worker-1',
    job: 'queue-worker',
    endpoint: '10.244.2.09:9091/metrics',
    kind: 'worker',
    healthy: true,
    requestsTotal: 615,
    cpuUsage: 0.62,
    lastScrapeMs: 9,
    samplesScraped: 54,
    lastStatus: 'up',
  },
  {
    id: 'postgres',
    name: 'postgres',
    job: 'postgres-exporter',
    endpoint: '10.244.3.04:9187/metrics',
    kind: 'db',
    healthy: true,
    requestsTotal: 9820,
    cpuUsage: 0.28,
    lastScrapeMs: 21,
    samplesScraped: 142,
    lastStatus: 'up',
  },
];

const DYNAMIC_POD_TEMPLATES: Omit<ScrapeTarget, 'requestsTotal' | 'cpuUsage' | 'lastScrapeMs' | 'lastStatus'>[] = [
  {
    id: 'web-3',
    name: 'web-3',
    job: 'frontend-api',
    endpoint: '10.244.1.24:8080/metrics',
    kind: 'web',
    healthy: true,
    dynamic: true,
    samplesScraped: 86,
  },
  {
    id: 'worker-2',
    name: 'worker-2',
    job: 'queue-worker',
    endpoint: '10.244.2.15:9091/metrics',
    kind: 'worker',
    healthy: true,
    dynamic: true,
    samplesScraped: 54,
  },
];

type ScrapeIntervalSec = 5 | 15 | 30;

interface ScrapeLogEntry {
  id: number;
  simTime: number;
  message: string;
  tone: 'ok' | 'err' | 'sd';
}

export function Lab1ScrapeLoop() {
  const [targets, setTargets] = useState<ScrapeTarget[]>(INITIAL_TARGETS);
  const [intervalSec, setIntervalSec] = useState<ScrapeIntervalSec>(15);
  const [playing, setPlaying] = useState(true);
  const [simClock, setSimClock] = useState(15);
  const [scrapeCycle, setScrapeCycle] = useState(1);
  const [isPulsing, setIsPulsing] = useState(false);
  const [sdPulsing, setSdPulsing] = useState(false);
  const [selectedId, setSelectedId] = useState<string>('web-1');
  const [dynamicAddedCount, setDynamicAddedCount] = useState(0);
  const [logs, setLogs] = useState<ScrapeLogEntry[]>([
    {
      id: 1,
      simTime: 15,
      message: 'Scrape #1 complete: 4/4 targets UP (368 samples appended to TSDB)',
      tone: 'ok',
    },
  ]);

  const targetsRef = useRef<ScrapeTarget[]>(targets);
  const simClockRef = useRef<number>(simClock);
  useEffect(() => {
    targetsRef.current = targets;
  }, [targets]);
  useEffect(() => {
    simClockRef.current = simClock;
  }, [simClock]);

  const runScrape = useCallback(() => {
    setIsPulsing(true);
    setScrapeCycle((c) => c + 1);

    const nextClock = simClockRef.current + intervalSec;
    simClockRef.current = nextClock;
    setSimClock(nextClock);

    let upTargets = 0;
    let totalSamples = 0;
    const downNames: string[] = [];

    const updated = targetsRef.current.map((t, idx) => {
      if (!t.healthy) {
        downNames.push(t.name);
        return {
          ...t,
          lastScrapeMs: 0,
          lastStatus: 'down' as const,
        };
      }
      upTargets += 1;
      totalSamples += t.samplesScraped;
      const reqDelta = Math.round((intervalSec / 5) * (8 + ((nextClock + idx * 7) % 11)));
      const nextCpu = Number(
        Math.min(0.95, Math.max(0.12, t.cpuUsage + (((nextClock + idx) % 3) - 1) * 0.04)).toFixed(2),
      );
      return {
        ...t,
        requestsTotal: t.requestsTotal + reqDelta,
        cpuUsage: nextCpu,
        lastScrapeMs: 8 + ((nextClock + idx * 5) % 16),
        lastStatus: 'up' as const,
      };
    });

    targetsRef.current = updated;
    setTargets(updated);
    setLogs((prevLogs) => [
      {
        id: Date.now() + Math.random(),
        simTime: nextClock,
        message:
          downNames.length > 0
            ? `Scrape at t=${nextClock}s: ${upTargets}/${updated.length} UP · ${downNames.join(', ')} FAILED -> up=0`
            : `Scrape at t=${nextClock}s: ${upTargets}/${updated.length} UP (${totalSamples} samples ingested)`,
        tone: downNames.length > 0 ? 'err' : 'ok',
      },
      ...prevLogs.slice(0, 4),
    ]);

    setTimeout(() => setIsPulsing(false), 780);
  }, [intervalSec]);

  useEffect(() => {
    if (!playing) return;
    const msMap: Record<ScrapeIntervalSec, number> = {
      5: 1600,
      15: 2800,
      30: 4400,
    };
    const timer = setInterval(() => {
      runScrape();
    }, msMap[intervalSec]);
    return () => clearInterval(timer);
  }, [playing, intervalSec, runScrape]);

  const handleAddDynamicPod = () => {
    if (dynamicAddedCount >= DYNAMIC_POD_TEMPLATES.length) return;
    const template = DYNAMIC_POD_TEMPLATES[dynamicAddedCount];
    setSdPulsing(true);
    setTimeout(() => setSdPulsing(false), 900);

    const newPod: ScrapeTarget = {
      ...template,
      requestsTotal: 12,
      cpuUsage: 0.19,
      lastScrapeMs: 10,
      lastStatus: 'pending',
    };

    const nextTargets = [...targetsRef.current, newPod];
    targetsRef.current = nextTargets;
    setTargets(nextTargets);
    setDynamicAddedCount((c) => c + 1);
    setSelectedId(newPod.id);
    setLogs((prev) => [
      {
        id: Date.now(),
        simTime: simClock,
        message: `K8s Service Discovery detected new pod "${newPod.name}" (${newPod.endpoint}) — added to scrape pool`,
        tone: 'sd',
      },
      ...prev.slice(0, 4),
    ]);
  };

  const toggleTargetHealth = (id: string) => {
    const target = targetsRef.current.find((t) => t.id === id);
    if (!target) return;
    const nextHealthy = !target.healthy;
    const updated = targetsRef.current.map((t) =>
      t.id === id
        ? {
            ...t,
            healthy: nextHealthy,
            lastStatus: nextHealthy ? ('pending' as const) : ('down' as const),
          }
        : t,
    );
    targetsRef.current = updated;
    setTargets(updated);
    setLogs((prevLogs) => [
      {
        id: Date.now() + Math.random(),
        simTime: simClockRef.current,
        message: nextHealthy
          ? `Target "${target.name}" recovered — next scrape will restore up=1`
          : `Target "${target.name}" crashed! Next pull will fail -> Prometheus sets up{instance="${target.name}"} 0`,
        tone: nextHealthy ? 'ok' : 'err',
      },
      ...prevLogs.slice(0, 4),
    ]);
    setSelectedId(id);
  };

  const handleCrashNextTarget = () => {
    const firstHealthy = targets.find((t) => t.healthy);
    if (firstHealthy) {
      toggleTargetHealth(firstHealthy.id);
    }
  };

  const handleReset = () => {
    targetsRef.current = INITIAL_TARGETS;
    simClockRef.current = 15;
    setTargets(INITIAL_TARGETS);
    setIntervalSec(15);
    setPlaying(true);
    setSimClock(15);
    setScrapeCycle(1);
    setSelectedId('web-1');
    setDynamicAddedCount(0);
    setLogs([
      {
        id: Date.now(),
        simTime: 15,
        message: 'Lab reset: 4 targets discovered, scraping every 15s',
        tone: 'ok',
      },
    ]);
  };

  const selectedTarget = targets.find((t) => t.id === selectedId) ?? targets[0];
  const upCount = targets.filter((t) => t.healthy).length;
  const canAddPod = dynamicAddedCount < DYNAMIC_POD_TEMPLATES.length;

  return (
    <InteractiveLab
      title="Live Scrape Loop & Service Discovery Animator"
      subtitle="Watch Kubernetes Service Discovery register targets and Prometheus actively pull /metrics over HTTP."
      badge="Lab 01"
      onReset={handleReset}
      controls={
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-zinc-100 dark:hover:bg-slate-700 transition cursor-pointer"
          >
            {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {playing ? 'Pause' : 'Resume'}
          </button>
          <button
            type="button"
            onClick={runScrape}
            className="inline-flex items-center gap-1.5 rounded-lg bg-orange-600 hover:bg-orange-500 px-2.5 py-1.5 text-xs font-semibold text-white transition cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isPulsing ? 'animate-spin' : ''}`} />
            Scrape Now
          </button>
        </div>
      }
    >
      {/* Top Action Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5 rounded-xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-3">
        {/* Scrape Interval Selector */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            scrape_interval:
          </span>
          <div className="inline-flex rounded-lg border border-zinc-200 dark:border-slate-700 bg-zinc-100 dark:bg-slate-800/80 p-0.5">
            {([5, 15, 30] as ScrapeIntervalSec[]).map((sec) => (
              <button
                key={sec}
                type="button"
                onClick={() => setIntervalSec(sec)}
                className={`rounded-md px-2.5 py-1 font-mono text-xs font-bold transition cursor-pointer ${
                  intervalSec === sec
                    ? 'bg-orange-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {sec}s
              </button>
            ))}
          </div>
          <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400 ml-1">
            t = {simClock}s
          </span>
        </div>

        {/* Discovery & Failure Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={!canAddPod}
            onClick={handleAddDynamicPod}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
              canAddPod
                ? 'bg-sky-600 hover:bg-sky-500 text-white cursor-pointer shadow-xs'
                : 'bg-zinc-200 dark:bg-slate-800 text-slate-400 dark:text-slate-500 cursor-not-allowed'
            }`}
          >
            <Plus className="h-3.5 w-3.5" />
            Add Dynamic Pod {canAddPod ? `(${DYNAMIC_POD_TEMPLATES[dynamicAddedCount].name})` : '(Max)'}
          </button>
          <button
            type="button"
            disabled={upCount === 0}
            onClick={handleCrashNextTarget}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
              upCount > 0
                ? 'bg-rose-600 hover:bg-rose-500 text-white cursor-pointer shadow-xs'
                : 'bg-zinc-200 dark:bg-slate-800 text-slate-400 dark:text-slate-500 cursor-not-allowed'
            }`}
          >
            <Power className="h-3.5 w-3.5" />
            Crash Target
          </button>
        </div>
      </div>

      {/* Main Animated Architecture Diagram */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center mb-5">
        {/* Column 1: Service Discovery */}
        <div className="lg:col-span-3">
          <motion.div
            animate={sdPulsing ? { scale: [1, 1.04, 1] } : {}}
            transition={{ duration: 0.45 }}
            className={`rounded-2xl border-2 p-4 transition-colors ${
              sdPulsing
                ? 'border-sky-500 bg-sky-50/90 dark:bg-sky-950/40 shadow-md'
                : 'border-sky-200 dark:border-sky-900/70 bg-white dark:bg-slate-900'
            }`}
          >
            <div className="flex items-center gap-2.5 mb-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-500/15 text-sky-600 dark:text-sky-400">
                <Compass className="h-5 w-5" />
              </div>
              <div>
                <div className="font-display text-sm font-extrabold text-slate-900 dark:text-white">
                  Service Discovery
                </div>
                <div className="font-mono text-[10px] text-sky-600 dark:text-sky-400">
                  kubernetes_sd_configs
                </div>
              </div>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed mb-3">
              Watches cluster API for new or terminated pods and feeds target IPs to Prometheus automatically.
            </p>
            <div className="rounded-lg bg-zinc-50 dark:bg-slate-950/70 border border-zinc-200/80 dark:border-slate-800 p-2 font-mono text-[10.5px] space-y-1">
              <div className="flex justify-between text-slate-500 dark:text-slate-400">
                <span>Discovered Targets</span>
                <span className="font-bold text-slate-900 dark:text-white">{targets.length}</span>
              </div>
              <div className="flex justify-between text-slate-500 dark:text-slate-400">
                <span>Scrape Pool</span>
                <span className="font-bold text-sky-600 dark:text-sky-400">active</span>
              </div>
            </div>
          </motion.div>

          {/* Animated connector SD -> Prometheus (Desktop horizontal / mobile vertical) */}
          <div className="flex lg:hidden justify-center py-2">
            <div className="font-mono text-[10px] px-2.5 py-0.5 rounded-full bg-sky-500/12 text-sky-700 dark:text-sky-300">
              ↓ target list ({targets.length} endpoints)
            </div>
          </div>
        </div>

        {/* Column 2: Prometheus Server */}
        <div className="lg:col-span-3">
          <motion.div
            animate={isPulsing ? { scale: [1, 1.025, 1] } : {}}
            transition={{ duration: 0.4 }}
            className="relative rounded-2xl border-2 border-orange-500/50 dark:border-orange-400/50 bg-gradient-to-b from-orange-50/90 to-white dark:from-orange-950/35 dark:to-slate-900 p-4 shadow-md"
          >
            <div className="flex items-center gap-2.5 mb-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-orange-500 to-amber-500 text-white shadow-md">
                <Flame className="h-5 w-5" />
              </div>
              <div>
                <div className="font-display text-sm font-extrabold text-slate-900 dark:text-white">
                  Prometheus Server
                </div>
                <div className="font-mono text-[10px] text-orange-700 dark:text-orange-300">
                  Pull Engine + TSDB
                </div>
              </div>
            </div>

            <div className="space-y-1.5 font-mono text-[11px]">
              <div className="flex items-center justify-between rounded-lg bg-white/90 dark:bg-slate-950/70 px-2.5 py-1.5 border border-orange-200/60 dark:border-slate-800">
                <span className="text-slate-500 dark:text-slate-400">Cycle</span>
                <span className="font-bold text-slate-900 dark:text-white">#{scrapeCycle}</span>
              </div>
              <div className="flex items-center justify-between rounded-lg bg-white/90 dark:bg-slate-950/70 px-2.5 py-1.5 border border-orange-200/60 dark:border-slate-800">
                <span className="text-slate-500 dark:text-slate-400">Healthy</span>
                <span
                  className={`font-bold ${
                    upCount === targets.length
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-rose-600 dark:text-rose-400'
                  }`}
                >
                  {upCount} / {targets.length} UP
                </span>
              </div>
              <div className="flex items-center justify-between rounded-lg bg-white/90 dark:bg-slate-950/70 px-2.5 py-1.5 border border-orange-200/60 dark:border-slate-800">
                <span className="text-slate-500 dark:text-slate-400">Method</span>
                <span className="font-bold text-orange-600 dark:text-orange-400">GET /metrics</span>
              </div>
            </div>

            {/* Pull Pulse indicator */}
            <div className="mt-3 flex items-center justify-center gap-1.5 font-mono text-[10px] text-slate-500 dark:text-slate-400">
              <span
                className={`h-2 w-2 rounded-full transition-colors ${
                  isPulsing ? 'bg-orange-500 animate-ping' : 'bg-emerald-500'
                }`}
              />
              {isPulsing ? 'Pulling HTTP /metrics...' : `Waiting ${intervalSec}s interval`}
            </div>
          </motion.div>
        </div>

        {/* Column 3: Scrape Targets Grid with live Pull Arrow badge */}
        <div className="lg:col-span-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <AnimatePresence>
              {targets.map((target) => {
                const isSelected = target.id === selectedTarget.id;
                const isUp = target.healthy;
                return (
                  <motion.div
                    key={target.id}
                    layout
                    initial={{ opacity: 0, scale: 0.9, y: 10 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    onClick={() => setSelectedId(target.id)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedId(target.id);
                      }
                    }}
                    className={`relative rounded-xl border p-3 transition cursor-pointer ${
                      isSelected
                        ? isUp
                          ? 'border-orange-500 dark:border-orange-400 bg-white dark:bg-slate-900 ring-2 ring-orange-500/20 shadow-md'
                          : 'border-rose-500 bg-rose-50/90 dark:bg-rose-950/35 ring-2 ring-rose-500/25 shadow-md'
                        : isUp
                          ? 'border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 hover:border-zinc-300 dark:hover:border-slate-700'
                          : 'border-rose-300 dark:border-rose-800/80 bg-rose-50/60 dark:bg-rose-950/25'
                    }`}
                  >
                    {/* Pull Pulse Bar along top */}
                    <div className="absolute inset-x-3 top-0 h-0.5 overflow-hidden rounded-full">
                      {isPulsing && (
                        <motion.div
                          initial={{ x: '-100%' }}
                          animate={{ x: '100%' }}
                          transition={{ duration: 0.65, ease: 'easeInOut' }}
                          className={`h-full w-1/2 ${
                            isUp ? 'bg-orange-500' : 'bg-rose-500'
                          }`}
                        />
                      )}
                    </div>

                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <div
                          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
                            !isUp
                              ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                              : target.kind === 'db'
                                ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                                : target.kind === 'worker'
                                  ? 'bg-violet-500/15 text-violet-600 dark:text-violet-400'
                                  : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                          }`}
                        >
                          {target.kind === 'db' ? (
                            <Database className="h-3.5 w-3.5" />
                          ) : target.kind === 'worker' ? (
                            <Cpu className="h-3.5 w-3.5" />
                          ) : (
                            <Server className="h-3.5 w-3.5" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono text-xs font-bold text-slate-900 dark:text-white truncate">
                              {target.name}
                            </span>
                            {target.dynamic && (
                              <span className="rounded bg-sky-500/15 px-1 py-0.2 font-mono text-[9px] font-bold text-sky-700 dark:text-sky-300">
                                K8s SD
                              </span>
                            )}
                          </div>
                          <div className="font-mono text-[10px] text-slate-500 dark:text-slate-400 truncate">
                            {target.endpoint}
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleTargetHealth(target.id);
                        }}
                        title={isUp ? 'Crash this target' : 'Recover this target'}
                        className={`rounded-lg px-2 py-1 font-mono text-[10px] font-bold transition cursor-pointer shrink-0 ${
                          isUp
                            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 hover:bg-rose-500/20 hover:text-rose-700 dark:hover:text-rose-300'
                            : 'bg-rose-500 text-white hover:bg-emerald-600'
                        }`}
                      >
                        {isUp ? 'up=1' : 'up=0'}
                      </button>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-zinc-100 dark:border-slate-800/80 font-mono text-[10px]">
                      {isUp ? (
                        <>
                          <span className="text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                            <CheckCircle2 className="h-3 w-3" />
                            200 OK · {target.lastScrapeMs}ms
                          </span>
                          <span className="text-slate-500 dark:text-slate-400">
                            req={target.requestsTotal}
                          </span>
                        </>
                      ) : (
                        <>
                          <span className="text-rose-600 dark:text-rose-400 flex items-center gap-1 font-semibold">
                            <AlertCircle className="h-3 w-3" />
                            ECONNREFUSED
                          </span>
                          <span className="text-rose-600 dark:text-rose-400 font-bold">
                            Click up=0 to restore
                          </span>
                        </>
                      )}
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* Bottom Split: Live /metrics HTTP Payload Inspector + Scrape Event Feed */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Raw /metrics payload */}
        <div className="lg:col-span-7 overflow-hidden rounded-xl border border-slate-800 bg-[#0d1117] text-slate-100">
          <div className="flex items-center justify-between gap-2 border-b border-slate-800 bg-slate-900/90 px-3.5 py-2">
            <div className="flex items-center gap-2 font-mono text-xs">
              <Terminal className="h-3.5 w-3.5 text-orange-400" />
              <span className="text-slate-200 font-semibold">
                GET http://{selectedTarget.endpoint}
              </span>
            </div>
            <span
              className={`font-mono text-[10px] font-bold px-2 py-0.5 rounded-full ${
                selectedTarget.healthy
                  ? 'bg-emerald-500/20 text-emerald-300'
                  : 'bg-rose-500/20 text-rose-300'
              }`}
            >
              {selectedTarget.healthy ? 'HTTP 200 OK' : 'SCRAPE FAILED'}
            </span>
          </div>
          <pre className="p-3.5 font-mono text-[11.5px] leading-5 overflow-x-auto text-slate-200">
            {selectedTarget.healthy ? (
              <code>{`# HELP http_requests_total Total HTTP requests handled
# TYPE http_requests_total counter
http_requests_total{job="${selectedTarget.job}",instance="${selectedTarget.name}",status="200"} ${selectedTarget.requestsTotal}

# HELP process_cpu_utilization Current CPU ratio (0-1)
# TYPE process_cpu_utilization gauge
process_cpu_utilization{job="${selectedTarget.job}",instance="${selectedTarget.name}"} ${selectedTarget.cpuUsage}

# --- Automatically synthesized by Prometheus upon scrape ---
up{job="${selectedTarget.job}",instance="${selectedTarget.name}"} 1
scrape_duration_seconds{instance="${selectedTarget.name}"} ${(selectedTarget.lastScrapeMs / 1000).toFixed(3)}
scrape_samples_scraped{instance="${selectedTarget.name}"} ${selectedTarget.samplesScraped}`}</code>
            ) : (
              <code className="text-rose-300">{`Error scraping target "http://${selectedTarget.endpoint}":
  Get "http://${selectedTarget.endpoint}": dial tcp: connect: connection refused

# --- Prometheus STILL writes these synthetic time series! ---
up{job="${selectedTarget.job}",instance="${selectedTarget.name}"} 0
scrape_duration_seconds{instance="${selectedTarget.name}"} 0.002
scrape_samples_scraped{instance="${selectedTarget.name}"} 0`}</code>
            )}
          </pre>
        </div>

        {/* Scrape Log */}
        <div className="lg:col-span-5 rounded-xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-3.5 flex flex-col">
          <div className="flex items-center justify-between mb-2.5">
            <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Scrape & Discovery Log
            </span>
            <span className="inline-flex items-center gap-1 font-mono text-[10px] text-orange-600 dark:text-orange-400">
              <Zap className="h-3 w-3" />
              Click any card to inspect
            </span>
          </div>
          <div className="space-y-1.5 flex-1">
            {logs.map((entry) => (
              <div
                key={entry.id}
                className={`rounded-lg px-2.5 py-2 font-mono text-[11px] leading-snug border ${
                  entry.tone === 'err'
                    ? 'bg-rose-50/80 dark:bg-rose-950/30 border-rose-200/80 dark:border-rose-900/60 text-rose-800 dark:text-rose-300'
                    : entry.tone === 'sd'
                      ? 'bg-sky-50/80 dark:bg-sky-950/30 border-sky-200/80 dark:border-sky-900/60 text-sky-800 dark:text-sky-300'
                      : 'bg-zinc-50 dark:bg-slate-950/60 border-zinc-200/70 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                }`}
              >
                {entry.message}
              </div>
            ))}
          </div>
        </div>
      </div>
    </InteractiveLab>
  );
}
