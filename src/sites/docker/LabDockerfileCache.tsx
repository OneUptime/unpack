import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, CheckCircle2, FileCode, Flame } from 'lucide-react';
import { InteractiveLab } from '../../components/LearningBlocks';

type OrderMode = 'naive' | 'smart';
type LayerStatus = 'pending' | 'building' | 'cached' | 'rebuilt';

interface LayerDef {
  id: string;
  instruction: string;
  description: string;
  rebuildSec: number;
  rebuildsOnCodeEdit: boolean;
}

const NAIVE_LAYERS: LayerDef[] = [
  {
    id: 'n-from',
    instruction: 'FROM node:20-alpine',
    description: 'Base Linux and Node.js runtime image',
    rebuildSec: 2.1,
    rebuildsOnCodeEdit: false,
  },
  {
    id: 'n-workdir',
    instruction: 'WORKDIR /app',
    description: 'Sets the working directory inside the image',
    rebuildSec: 0.1,
    rebuildsOnCodeEdit: false,
  },
  {
    id: 'n-copy-all',
    instruction: 'COPY . .',
    description: 'Copies everything — including your edited app.js — breaking the cache here',
    rebuildSec: 0.5,
    rebuildsOnCodeEdit: true,
  },
  {
    id: 'n-install',
    instruction: 'RUN npm ci',
    description: 'Re-downloads 400+ packages from scratch because the layer above changed',
    rebuildSec: 18.4,
    rebuildsOnCodeEdit: true,
  },
  {
    id: 'n-cmd',
    instruction: 'CMD ["node", "app.js"]',
    description: 'Container startup command metadata',
    rebuildSec: 0.1,
    rebuildsOnCodeEdit: true,
  },
];

const SMART_LAYERS: LayerDef[] = [
  {
    id: 's-from',
    instruction: 'FROM node:20-alpine',
    description: 'Base Linux and Node.js runtime image',
    rebuildSec: 2.1,
    rebuildsOnCodeEdit: false,
  },
  {
    id: 's-workdir',
    instruction: 'WORKDIR /app',
    description: 'Sets the working directory inside the image',
    rebuildSec: 0.1,
    rebuildsOnCodeEdit: false,
  },
  {
    id: 's-copy-pkg',
    instruction: 'COPY package*.json ./',
    description: 'Copies dependency manifests only — untouched by app.js edits',
    rebuildSec: 0.2,
    rebuildsOnCodeEdit: false,
  },
  {
    id: 's-install',
    instruction: 'RUN npm ci',
    description: 'All 400+ npm packages stay cached on disk — instant 0s reuse',
    rebuildSec: 18.4,
    rebuildsOnCodeEdit: false,
  },
  {
    id: 's-copy-src',
    instruction: 'COPY . .',
    description: 'Copies your edited app.js near the very bottom of the Dockerfile',
    rebuildSec: 0.5,
    rebuildsOnCodeEdit: true,
  },
  {
    id: 's-cmd',
    instruction: 'CMD ["node", "app.js"]',
    description: 'Container startup command metadata',
    rebuildSec: 0.1,
    rebuildsOnCodeEdit: true,
  },
];

export function LabDockerfileCache() {
  const [mode, setMode] = useState<OrderMode>('naive');
  const [layerStatuses, setLayerStatuses] = useState<Record<string, LayerStatus>>({});
  const [elapsedSec, setElapsedSec] = useState(0);
  const [isBuilding, setIsBuilding] = useState(false);
  const [runId, setRunId] = useState(0);
  const timersRef = useRef<number[]>([]);

  const layers = mode === 'naive' ? NAIVE_LAYERS : SMART_LAYERS;

  const clearTimers = () => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  };

  useEffect(() => {
    return () => clearTimers();
  }, []);

  const runRebuild = (targetMode: OrderMode) => {
    clearTimers();
    const targetLayers = targetMode === 'naive' ? NAIVE_LAYERS : SMART_LAYERS;

    setMode(targetMode);
    setIsBuilding(true);
    setElapsedSec(0);
    setRunId((n) => n + 1);

    const initialStatuses: Record<string, LayerStatus> = {};
    for (const layer of targetLayers) {
      initialStatuses[layer.id] = 'pending';
    }
    setLayerStatuses(initialStatuses);

    let cumulativeDelay = 70;
    let simTotalSec = 0;

    targetLayers.forEach((layer, idx) => {
      const mustRebuild = layer.rebuildsOnCodeEdit;
      const stepMs = mustRebuild ? (layer.rebuildSec >= 10 ? 780 : 240) : 135;

      const startTimer = window.setTimeout(() => {
        setLayerStatuses((prev) => ({ ...prev, [layer.id]: 'building' }));
      }, cumulativeDelay);
      timersRef.current.push(startTimer);

      cumulativeDelay += stepMs;
      if (mustRebuild) {
        simTotalSec = Number((simTotalSec + layer.rebuildSec).toFixed(1));
      }
      const snapshotSec = simTotalSec;

      const finishTimer = window.setTimeout(() => {
        setLayerStatuses((prev) => ({
          ...prev,
          [layer.id]: mustRebuild ? 'rebuilt' : 'cached',
        }));
        setElapsedSec(snapshotSec);

        if (idx === targetLayers.length - 1) {
          setIsBuilding(false);
        }
      }, cumulativeDelay);
      timersRef.current.push(finishTimer);
    });
  };

  useEffect(() => {
    runRebuild('naive');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const cachedCount = layers.filter((l) => layerStatuses[l.id] === 'cached').length;
  const rebuiltCount = layers.filter((l) => layerStatuses[l.id] === 'rebuilt').length;
  const isSmartComplete = mode === 'smart' && !isBuilding && elapsedSec > 0;

  return (
    <InteractiveLab
      title="Dockerfile Layer Cache"
      subtitle="Toggle between Naive Order and Smart Order, then edit one line of app.js to watch Docker reuse cached layers or rebuild from scratch."
      onReset={() => runRebuild('naive')}
      controls={
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex rounded-full border border-zinc-900/8 dark:border-white/10 bg-[var(--bg-paper)] dark:bg-[#151821] p-1">
            <button
              type="button"
              onClick={() => runRebuild('naive')}
              className={`rounded-full px-4 py-1.5 text-sm font-semibold transition cursor-pointer ${
                mode === 'naive'
                  ? 'bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 shadow-xs'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white'
              }`}
            >
              Naive Order
            </button>
            <button
              type="button"
              onClick={() => runRebuild('smart')}
              className={`rounded-full px-4 py-1.5 text-sm font-semibold transition cursor-pointer ${
                mode === 'smart'
                  ? 'bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 shadow-xs'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white'
              }`}
            >
              Smart Order
            </button>
          </div>

          <button
            type="button"
            onClick={() => runRebuild(mode)}
            className="inline-flex items-center gap-2 rounded-full bg-sky-600 hover:bg-sky-500 px-5 py-2 text-sm font-semibold text-white shadow-sm transition cursor-pointer"
          >
            <FileCode className="h-4 w-4" />
            Edit 1 Line &amp; Rebuild
          </button>
        </div>
      }
    >
      {/* Headline Rebuild Time Summary Card */}
      <div className="rounded-3xl bg-white dark:bg-[#151821] border border-zinc-900/8 dark:border-white/10 px-6 py-5 sm:px-8 sm:py-6 shadow-[0_1px_2px_rgba(15,23,42,0.03),0_16px_38px_-24px_rgba(15,23,42,0.12)] flex flex-wrap items-center justify-between gap-5">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full bg-sky-500/10 px-3 py-1 text-sm font-medium text-sky-700 dark:text-sky-300 mb-2">
            <span>Change: edited 1 line in</span>
            <code className="font-mono font-semibold">app.js</code>
          </div>
          <h4 className="text-lg font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
            {mode === 'naive'
              ? 'Naive Order — copies source code before installing packages'
              : 'Smart Order — installs packages before copying source code'}
          </h4>
        </div>

        <div className="flex flex-col sm:items-end gap-1">
          <div className="flex items-center gap-3">
            <span
              className={`font-mono text-2xl sm:text-3xl font-bold tracking-tight tabular-nums ${
                mode === 'smart'
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-amber-600 dark:text-amber-400'
              }`}
            >
              {elapsedSec.toFixed(1)}s
            </span>
            {isSmartComplete && (
              <motion.span
                initial={{ opacity: 0, scale: 0.92 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] as const }}
                className="rounded-full bg-emerald-500/14 px-3 py-1 font-mono text-sm font-semibold text-emerald-700 dark:text-emerald-300"
              >
                31× faster
              </motion.span>
            )}
          </div>
          <div className="font-mono text-sm text-zinc-500 dark:text-zinc-400">
            {mode === 'naive' ? 'vs 0.6s with Smart Order' : 'vs 19.0s with Naive Order'}
          </div>
        </div>
      </div>

      {/* Big Sculptural Dockerfile Layer Stack */}
      <div className="mt-6">
        <div className="flex flex-wrap items-center justify-between gap-3 px-1 mb-3 text-sm text-zinc-500 dark:text-zinc-400">
          <span className="font-medium text-zinc-700 dark:text-zinc-300">
            Dockerfile layers (evaluated top to bottom)
          </span>
          <div className="flex items-center gap-4 font-mono text-sm">
            <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
              {cachedCount} cached
            </span>
            <span className="inline-flex items-center gap-1.5 text-amber-700 dark:text-amber-400">
              <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
              {rebuiltCount} rebuilt
            </span>
          </div>
        </div>

        <div className="space-y-3">
          {layers.map((layer, index) => {
            const status = layerStatuses[layer.id] ?? 'pending';
            const isCached = status === 'cached';
            const isRebuilt = status === 'rebuilt';
            const isActiveBuild = status === 'building';
            const isHeavyStep = layer.rebuildSec >= 10;

            const surfaceClass = isCached
              ? 'border-emerald-500/30 dark:border-emerald-400/30 bg-emerald-50/75 dark:bg-emerald-500/[0.09] shadow-[0_8px_24px_-16px_rgba(16,185,129,0.4)]'
              : isRebuilt
                ? 'border-amber-500/35 dark:border-amber-400/35 bg-amber-50/80 dark:bg-amber-500/[0.10] shadow-[0_8px_24px_-16px_rgba(245,158,11,0.35)]'
                : isActiveBuild
                  ? 'border-sky-500/45 dark:border-sky-400/45 bg-sky-50/80 dark:bg-sky-500/[0.10]'
                  : 'border-zinc-900/8 dark:border-white/10 bg-white dark:bg-[#151821]';

            return (
              <motion.div
                key={`${layer.id}-${runId}`}
                initial={{ opacity: 0.85, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] as const }}
                className={`relative overflow-hidden rounded-2xl border px-5 py-4 sm:px-6 transition-colors duration-300 ${surfaceClass}`}
              >
                {/* Calm sweeping progress ribbon when rebuilding heavy npm ci layer */}
                {isActiveBuild && layer.rebuildsOnCodeEdit && (
                  <motion.div
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: 1 }}
                    transition={{
                      duration: isHeavyStep ? 0.76 : 0.22,
                      ease: 'easeOut',
                    }}
                    style={{ originX: 0 }}
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-1 bg-gradient-to-r from-amber-500 to-orange-500"
                  />
                )}

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start sm:items-center gap-3.5 min-w-0">
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-mono text-sm font-semibold transition-colors ${
                        isCached
                          ? 'bg-emerald-500/18 text-emerald-700 dark:text-emerald-300'
                          : isRebuilt
                            ? 'bg-amber-500/18 text-amber-800 dark:text-amber-300'
                            : isActiveBuild
                              ? 'bg-sky-500/18 text-sky-700 dark:text-sky-300'
                              : 'bg-zinc-100 dark:bg-white/8 text-zinc-500 dark:text-zinc-400'
                      }`}
                    >
                      {index + 1}
                    </span>

                    <div className="min-w-0">
                      <code className="block font-mono text-base font-semibold text-zinc-950 dark:text-zinc-50 truncate">
                        {layer.instruction}
                      </code>
                      <p className="mt-0.5 text-sm text-zinc-600 dark:text-zinc-400 leading-snug">
                        {layer.description}
                      </p>
                    </div>
                  </div>

                  <div className="shrink-0 sm:pl-4">
                    {isCached && (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3.5 py-1.5 font-mono text-sm font-semibold text-emerald-700 dark:text-emerald-300">
                        <CheckCircle2 className="h-4 w-4" />
                        Cached · 0s
                      </span>
                    )}
                    {isRebuilt && (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/16 px-3.5 py-1.5 font-mono text-sm font-semibold text-amber-800 dark:text-amber-300">
                        <Flame className="h-4 w-4" />
                        Rebuilt · +{layer.rebuildSec.toFixed(1)}s
                      </span>
                    )}
                    {isActiveBuild && (
                      <span className="inline-flex items-center rounded-full bg-sky-500/15 px-3.5 py-1.5 font-mono text-sm font-semibold text-sky-700 dark:text-sky-300">
                        {layer.rebuildsOnCodeEdit ? 'Rebuilding…' : 'Checking cache…'}
                      </span>
                    )}
                    {status === 'pending' && (
                      <span className="inline-flex items-center rounded-full bg-zinc-100 dark:bg-white/6 px-3.5 py-1.5 font-mono text-sm font-medium text-zinc-500 dark:text-zinc-400">
                        Queued
                      </span>
                    )}
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* Single Crisp Plain-English Takeaway Bar */}
      <div className="mt-6 rounded-2xl bg-white dark:bg-[#151821] border border-zinc-900/8 dark:border-white/10 px-6 py-4 shadow-[0_6px_20px_-14px_rgba(15,23,42,0.14)] flex flex-wrap items-center justify-between gap-4">
        <p className="text-sm sm:text-base text-zinc-700 dark:text-zinc-300 leading-relaxed max-w-2xl">
          {mode === 'naive' ? (
            <>
              Because <code className="font-mono font-semibold text-zinc-950 dark:text-zinc-100">COPY . .</code> runs before{' '}
              <code className="font-mono font-semibold text-zinc-950 dark:text-zinc-100">RUN npm ci</code>, editing one line in{' '}
              <code className="font-mono font-semibold text-zinc-950 dark:text-zinc-100">app.js</code> invalidates every layer below and wastes 18.4s reinstalling packages.
            </>
          ) : (
            <>
              Installing dependencies before copying source code keeps{' '}
              <code className="font-mono font-semibold text-zinc-950 dark:text-zinc-100">RUN npm ci</code> cached at 0s — dropping rebuilds from 19.0s to 0.6s (31× faster).
            </>
          )}
        </p>

        {mode === 'naive' ? (
          <button
            type="button"
            onClick={() => runRebuild('smart')}
            className="shrink-0 inline-flex items-center gap-1.5 rounded-full bg-emerald-600 hover:bg-emerald-500 px-4 py-2 text-sm font-semibold text-white shadow-xs transition cursor-pointer"
          >
            Try Smart Order
            <ArrowRight className="h-4 w-4" />
          </button>
        ) : (
          <span className="shrink-0 rounded-full bg-emerald-500/12 px-3.5 py-1.5 font-mono text-sm font-semibold text-emerald-700 dark:text-emerald-300">
            4 of 6 layers cached
          </span>
        )}
      </div>
    </InteractiveLab>
  );
}
