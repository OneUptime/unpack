import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  CheckCircle2,
  Clock,
  FileCode,
  Flame,
  Layers,
  PackagePlus,
  RefreshCw,
  Zap,
} from 'lucide-react';
import { InteractiveLab } from '../../components/LearningBlocks';

type OrderMode = 'naive' | 'optimized';
type TriggerEvent = 'initial' | 'edit-app' | 'add-dep';
type LayerState = 'idle' | 'building' | 'cached' | 'rebuilt';

interface LayerDef {
  id: string;
  instruction: string;
  sizeLabel: string;
  rebuildSec: number;
  baseSha: string;
  rebuiltSha: string;
  invalidatedBy: TriggerEvent[];
  note: string;
}

const NAIVE_LAYERS: LayerDef[] = [
  {
    id: 'n-from',
    instruction: 'FROM node:20-alpine',
    sizeLabel: '126 MB',
    rebuildSec: 2.1,
    baseSha: 'a1b9c2',
    rebuiltSha: 'a1b9c2',
    invalidatedBy: ['initial'],
    note: 'Read-only Linux + Node.js base image.',
  },
  {
    id: 'n-workdir',
    instruction: 'WORKDIR /app',
    sizeLabel: '0 KB',
    rebuildSec: 0.1,
    baseSha: '4d8f10',
    rebuiltSha: '4d8f10',
    invalidatedBy: ['initial'],
    note: 'Sets working directory metadata.',
  },
  {
    id: 'n-copy-all',
    instruction: 'COPY . .',
    sizeLabel: '2.4 MB',
    rebuildSec: 0.5,
    baseSha: '7c3e91',
    rebuiltSha: 'f91a04',
    invalidatedBy: ['initial', 'edit-app', 'add-dep'],
    note: 'Copies EVERYTHING (app.js + package.json). Any tiny code tweak busts this cache!',
  },
  {
    id: 'n-install',
    instruction: 'RUN npm ci --omit=dev',
    sizeLabel: '94 MB',
    rebuildSec: 18.4,
    baseSha: '8e2a44',
    rebuiltSha: 'c40d77',
    invalidatedBy: ['initial', 'edit-app', 'add-dep'],
    note: 'Downloads 400+ npm packages from scratch because the layer beneath changed!',
  },
  {
    id: 'n-cmd',
    instruction: 'CMD ["node", "app.js"]',
    sizeLabel: '0 KB',
    rebuildSec: 0.1,
    baseSha: '9b11e3',
    rebuiltSha: 'e52b19',
    invalidatedBy: ['initial', 'edit-app', 'add-dep'],
    note: 'Startup command metadata.',
  },
];

const OPTIMIZED_LAYERS: LayerDef[] = [
  {
    id: 'o-from',
    instruction: 'FROM node:20-alpine',
    sizeLabel: '126 MB',
    rebuildSec: 2.1,
    baseSha: 'a1b9c2',
    rebuiltSha: 'a1b9c2',
    invalidatedBy: ['initial'],
    note: 'Read-only Linux + Node.js base image.',
  },
  {
    id: 'o-workdir',
    instruction: 'WORKDIR /app',
    sizeLabel: '0 KB',
    rebuildSec: 0.1,
    baseSha: '4d8f10',
    rebuiltSha: '4d8f10',
    invalidatedBy: ['initial'],
    note: 'Sets working directory metadata.',
  },
  {
    id: 'o-copy-pkg',
    instruction: 'COPY package*.json ./',
    sizeLabel: '48 KB',
    rebuildSec: 0.2,
    baseSha: '3f7c22',
    rebuiltSha: 'b72a90',
    invalidatedBy: ['initial', 'add-dep'],
    note: 'Only copies dependency manifests — untouched when editing app.js!',
  },
  {
    id: 'o-install',
    instruction: 'RUN npm ci --omit=dev',
    sizeLabel: '94 MB',
    rebuildSec: 18.4,
    baseSha: '8e2a44',
    rebuiltSha: 'd81e53',
    invalidatedBy: ['initial', 'add-dep'],
    note: 'INSTANT CACHE HIT (0.0s) on code edits! Only rebuilds when package.json changes.',
  },
  {
    id: 'o-copy-src',
    instruction: 'COPY . .',
    sizeLabel: '2.4 MB',
    rebuildSec: 0.5,
    baseSha: '5a9d18',
    rebuiltSha: 'e04c61',
    invalidatedBy: ['initial', 'edit-app', 'add-dep'],
    note: 'Fast 0.5s copy of your frequently changing source code sits near the top.',
  },
  {
    id: 'o-cmd',
    instruction: 'CMD ["node", "app.js"]',
    sizeLabel: '0 KB',
    rebuildSec: 0.1,
    baseSha: '9b11e3',
    rebuiltSha: 'f19a82',
    invalidatedBy: ['initial', 'edit-app', 'add-dep'],
    note: 'Startup command metadata.',
  },
];

export function LabDockerfileCache() {
  const [mode, setMode] = useState<OrderMode>('naive');
  const [lastEvent, setLastEvent] = useState<TriggerEvent>('edit-app');
  const [layerStates, setLayerStates] = useState<Record<string, LayerState>>({});
  const [isBuilding, setIsBuilding] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [buildCount, setBuildCount] = useState(1);
  const timersRef = useRef<number[]>([]);

  const layers = mode === 'naive' ? NAIVE_LAYERS : OPTIMIZED_LAYERS;

  const clearTimers = () => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  };

  useEffect(() => {
    return () => clearTimers();
  }, []);

  const runBuild = (targetMode: OrderMode, trigger: TriggerEvent) => {
    clearTimers();
    const targetLayers = targetMode === 'naive' ? NAIVE_LAYERS : OPTIMIZED_LAYERS;
    setMode(targetMode);
    setLastEvent(trigger);
    setIsBuilding(true);
    setElapsedSec(0);
    setBuildCount((c) => c + 1);

    const initialMap: Record<string, LayerState> = {};
    for (const l of targetLayers) {
      initialMap[l.id] = 'idle';
    }
    setLayerStates(initialMap);

    let cascadeInvalidated = false;
    let cumulativeDelayMs = 80;
    let runningSimSec = 0;

    targetLayers.forEach((layer, index) => {
      const mustRebuild = cascadeInvalidated || layer.invalidatedBy.includes(trigger);
      if (mustRebuild) cascadeInvalidated = true;

      const stepVisualDurationMs = mustRebuild
        ? layer.rebuildSec >= 10
          ? 750
          : 260
        : 150;

      const startTimer = window.setTimeout(() => {
        setLayerStates((prev) => ({ ...prev, [layer.id]: 'building' }));
      }, cumulativeDelayMs);
      timersRef.current.push(startTimer);

      cumulativeDelayMs += stepVisualDurationMs;
      if (mustRebuild) {
        runningSimSec = Number((runningSimSec + layer.rebuildSec).toFixed(1));
      }
      const snapshotSec = runningSimSec;

      const endTimer = window.setTimeout(() => {
        setLayerStates((prev) => ({
          ...prev,
          [layer.id]: mustRebuild ? 'rebuilt' : 'cached',
        }));
        setElapsedSec(snapshotSec);

        if (index === targetLayers.length - 1) {
          setIsBuilding(false);
        }
      }, cumulativeDelayMs);
      timersRef.current.push(endTimer);
    });
  };

  // Run an initial demonstration automatically on mount or reset
  useEffect(() => {
    runBuild('naive', 'edit-app');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleModeSwitch = (nextMode: OrderMode) => {
    runBuild(nextMode, lastEvent);
  };

  const cachedCount = layers.filter((l) => layerStates[l.id] === 'cached').length;
  const rebuiltCount = layers.filter((l) => layerStates[l.id] === 'rebuilt').length;

  const eventLabel: Record<TriggerEvent, string> = {
    initial: 'Initial Cold Build (no cache yet)',
    'edit-app': 'Edited 1 line in app.js & rebuilt',
    'add-dep': 'Added axios to package.json & rebuilt',
  };

  // Display UnionFS stack visually top-to-bottom (newest layer on top, base image at bottom)
  const stackedTopDown = [...layers].reverse();

  return (
    <InteractiveLab
      title="Interactive Dockerfile Layer Cache Builder"
      subtitle="Compare Naive vs Optimized Dockerfile ordering, then click 'Edit app.js & Rebuild' to watch cache hits vs cache invalidation cascades live."
      badge="Lab 02 · UnionFS & Build Cache"
      onReset={() => runBuild('naive', 'edit-app')}
      controls={
        <div className="inline-flex rounded-lg border border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-0.5 text-xs">
          <button
            type="button"
            onClick={() => handleModeSwitch('naive')}
            className={`rounded-md px-2.5 py-1 font-semibold transition cursor-pointer ${
              mode === 'naive'
                ? 'bg-amber-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Naive Order
          </button>
          <button
            type="button"
            onClick={() => handleModeSwitch('optimized')}
            className={`rounded-md px-2.5 py-1 font-semibold transition cursor-pointer ${
              mode === 'optimized'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Optimized Order
          </button>
        </div>
      }
    >
      {/* Action Trigger Buttons */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5 rounded-xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => runBuild(mode, 'edit-app')}
            className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 px-3 py-1.5 text-xs font-bold text-white shadow-xs transition cursor-pointer"
          >
            <FileCode className="h-3.5 w-3.5" />
            Edit app.js &amp; Rebuild
          </button>
          <button
            type="button"
            onClick={() => runBuild(mode, 'add-dep')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 dark:border-slate-700 bg-zinc-50 dark:bg-slate-800 hover:bg-zinc-100 dark:hover:bg-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200 transition cursor-pointer"
          >
            <PackagePlus className="h-3.5 w-3.5 text-amber-500" />
            Add Dependency &amp; Rebuild
          </button>
          <button
            type="button"
            onClick={() => runBuild(mode, 'initial')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 dark:border-slate-700 bg-zinc-50 dark:bg-slate-800 hover:bg-zinc-100 dark:hover:bg-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 transition cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Cold Build
          </button>
        </div>

        {/* Live Build Time Meter */}
        <div className="flex items-center gap-3">
          <div className="text-right">
            <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
              Total Build Time
            </div>
            <div className="flex items-center gap-1.5 justify-end">
              <Clock className="h-3.5 w-3.5 text-slate-400" />
              <span
                className={`font-mono text-base font-extrabold ${
                  elapsedSec <= 2
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-amber-600 dark:text-amber-400'
                }`}
              >
                {elapsedSec.toFixed(1)}s
              </span>
            </div>
          </div>
          <div className="h-8 w-px bg-zinc-200 dark:bg-slate-800" />
          <div className="font-mono text-[11px] space-y-0.5">
            <div className="text-emerald-600 dark:text-emerald-400 font-bold">
              {cachedCount} CACHED
            </div>
            <div className="text-amber-600 dark:text-amber-400 font-bold">
              {rebuiltCount} REBUILT
            </div>
          </div>
        </div>
      </div>

      {/* Main Two-Column Grid: Dockerfile (left) vs UnionFS Stacked Layers (right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Dockerfile Steps */}
        <div className="lg:col-span-5 rounded-xl border border-slate-800 bg-[#0d1117] text-slate-100 overflow-hidden shadow-md">
          <div className="flex items-center justify-between border-b border-slate-800 bg-slate-900/90 px-3.5 py-2">
            <span className="font-mono text-xs font-semibold text-slate-300">
              Dockerfile ({mode === 'naive' ? 'Naive' : 'Optimized'})
            </span>
            <span
              className={`font-mono text-[10px] font-bold px-2 py-0.5 rounded-full ${
                mode === 'naive'
                  ? 'bg-amber-500/20 text-amber-300'
                  : 'bg-emerald-500/20 text-emerald-300'
              }`}
            >
              {mode === 'naive' ? 'Anti-pattern' : 'Best Practice'}
            </span>
          </div>

          <div className="p-3 space-y-1.5 font-mono text-xs">
            {layers.map((layer, idx) => {
              const st = layerStates[layer.id] ?? 'idle';
              return (
                <motion.div
                  key={`${layer.id}-${buildCount}`}
                  animate={
                    st === 'building'
                      ? { backgroundColor: 'rgba(14, 165, 233, 0.2)' }
                      : st === 'cached'
                        ? { backgroundColor: 'rgba(16, 185, 129, 0.12)' }
                        : st === 'rebuilt'
                          ? { backgroundColor: 'rgba(245, 158, 11, 0.14)' }
                          : { backgroundColor: 'rgba(15, 23, 42, 0)' }
                  }
                  className="flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 border border-transparent"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-[10px] text-slate-500 w-4 shrink-0">
                      {idx + 1}
                    </span>
                    <span className="truncate text-slate-100">{layer.instruction}</span>
                  </div>
                  <span className="shrink-0 text-[10px] font-bold">
                    {st === 'building' && (
                      <span className="text-sky-400 animate-pulse">RUN...</span>
                    )}
                    {st === 'cached' && (
                      <span className="text-emerald-400">CACHED 0.0s</span>
                    )}
                    {st === 'rebuilt' && (
                      <span className="text-amber-400">+{layer.rebuildSec.toFixed(1)}s</span>
                    )}
                  </span>
                </motion.div>
              );
            })}
          </div>

          <div className="border-t border-slate-800 bg-slate-900/60 px-3.5 py-2.5 text-[11px] text-slate-400 flex items-center justify-between">
            <span>Event: {eventLabel[lastEvent]}</span>
            {isBuilding && (
              <span className="font-mono text-sky-400 animate-pulse">building...</span>
            )}
          </div>
        </div>

        {/* UnionFS Stacked Layers Visual */}
        <div className="lg:col-span-7 space-y-2">
          <div className="flex items-center justify-between text-xs px-1 mb-1">
            <span className="font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
              <Layers className="h-3.5 w-3.5 text-sky-500" />
              UnionFS / OverlayFS Layer Stack (Top → Base)
            </span>
            <span className="font-mono text-[10.5px] text-slate-500 dark:text-slate-400">
              Read-only image + thin writable top
            </span>
          </div>

          {/* Thin Container Writable Layer on very top */}
          <div className="rounded-xl border-2 border-dashed border-sky-400/70 dark:border-sky-500/50 bg-sky-50/60 dark:bg-sky-950/30 px-3.5 py-2 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="rounded bg-sky-500/20 px-1.5 py-0.5 font-mono text-[9.5px] font-bold text-sky-700 dark:text-sky-300">
                R/W CONTAINER LAYER
              </span>
              <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                Thin writable overlay (created when container runs)
              </span>
            </div>
            <span className="font-mono text-[10.5px] text-sky-700 dark:text-sky-300">
              ~0 MB
            </span>
          </div>

          {/* Read-only stacked image layers */}
          {stackedTopDown.map((layer) => {
            const st = layerStates[layer.id] ?? 'idle';
            const sha = st === 'rebuilt' ? layer.rebuiltSha : layer.baseSha;

            const cardStyles =
              st === 'cached'
                ? 'border-emerald-300 dark:border-emerald-700/70 bg-emerald-50/70 dark:bg-emerald-950/25'
                : st === 'rebuilt'
                  ? 'border-amber-300 dark:border-amber-700/70 bg-amber-50/75 dark:bg-amber-950/25'
                  : st === 'building'
                    ? 'border-sky-400 dark:border-sky-500 bg-sky-50/75 dark:bg-sky-950/35 ring-2 ring-sky-400/30'
                    : 'border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900 opacity-75';

            return (
              <motion.div
                key={`${layer.id}-${buildCount}`}
                layout
                initial={{ opacity: 0.7, x: -4 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.2 }}
                className={`rounded-xl border px-3.5 py-2.5 transition-colors ${cardStyles}`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    {st === 'cached' ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                    ) : st === 'rebuilt' ? (
                      <Flame className="h-4 w-4 text-amber-500 shrink-0" />
                    ) : (
                      <span className="h-3.5 w-3.5 rounded-full border-2 border-sky-400 border-t-transparent animate-spin shrink-0" />
                    )}
                    <code className="text-xs font-bold text-slate-900 dark:text-white truncate">
                      {layer.instruction}
                    </code>
                    <span className="hidden sm:inline font-mono text-[10px] text-slate-500 dark:text-slate-400">
                      sha256:{sha}…
                    </span>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-mono text-[10.5px] text-slate-500 dark:text-slate-400">
                      RO · {layer.sizeLabel}
                    </span>
                    {st === 'cached' && (
                      <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                        CACHED (0.0s)
                      </span>
                    )}
                    {st === 'rebuilt' && (
                      <span className="rounded-full bg-amber-500/20 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-800 dark:text-amber-300">
                        REBUILT (+{layer.rebuildSec.toFixed(1)}s)
                      </span>
                    )}
                    {st === 'building' && (
                      <span className="rounded-full bg-sky-500/20 px-2 py-0.5 font-mono text-[10px] font-bold text-sky-700 dark:text-sky-300">
                        EXECUTING…
                      </span>
                    )}
                  </div>
                </div>
                <p className="mt-1 text-[11.5px] text-slate-600 dark:text-slate-400 pl-6">
                  {layer.note}
                </p>
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* Insight Footer Comparison */}
      <div className="mt-5 rounded-xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <Zap
            className={`h-4 w-4 mt-0.5 shrink-0 ${
              mode === 'optimized' && lastEvent === 'edit-app'
                ? 'text-emerald-500'
                : 'text-amber-500'
            }`}
          />
          <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            {mode === 'naive' && lastEvent === 'edit-app' ? (
              <>
                <strong className="text-amber-700 dark:text-amber-300">Cache bust cascade!</strong>{' '}
                Because <code className="font-mono">COPY . .</code> sits <em>before</em>{' '}
                <code className="font-mono">RUN npm ci</code>, editing one character in{' '}
                <code className="font-mono">app.js</code> forces Docker to re-download all npm packages (+18.4s). Switch to{' '}
                <strong>Optimized Order</strong> to watch that vanish!
              </>
            ) : mode === 'optimized' && lastEvent === 'edit-app' ? (
              <>
                <strong className="text-emerald-700 dark:text-emerald-300">31× faster rebuild!</strong>{' '}
                Copying <code className="font-mono">package*.json</code> first keeps{' '}
                <code className="font-mono">RUN npm ci</code> cached at <strong>0.0s</strong> whenever you edit source code. Put least-changing steps at the bottom, fastest-changing steps near the top!
              </>
            ) : lastEvent === 'add-dep' ? (
              <>
                <strong className="text-slate-900 dark:text-white">Dependency changed:</strong>{' '}
                Since <code className="font-mono">package.json</code> changed, Docker rightfully invalidates{' '}
                <code className="font-mono">RUN npm ci</code> and reinstalls dependencies — while still caching{' '}
                <code className="font-mono">FROM</code> and <code className="font-mono">WORKDIR</code>.
              </>
            ) : (
              <>
                <strong className="text-slate-900 dark:text-white">Cold build complete!</strong>{' '}
                Every layer has now been hashed and saved in your local BuildKit cache. Now click{' '}
                <strong>Edit app.js &amp; Rebuild</strong> to see the difference.
              </>
            )}
          </p>
        </div>
        {mode === 'naive' && (
          <button
            type="button"
            onClick={() => handleModeSwitch('optimized')}
            className="shrink-0 rounded-lg bg-emerald-600 hover:bg-emerald-500 px-3 py-1.5 text-xs font-bold text-white transition cursor-pointer"
          >
            Try Optimized Order →
          </button>
        )}
      </div>
    </InteractiveLab>
  );
}
