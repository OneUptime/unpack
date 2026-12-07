import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Plus, Power, RotateCcw } from 'lucide-react';
import { useTheme } from '../../utils/theme';

interface AppUnit {
  id: string;
  name: string;
  runtime: string;
  ramMb: number;
  running: boolean;
  tone: string;
}

const INITIAL_APPS: AppUnit[] = [
  { id: 'api', name: 'API Server', runtime: 'node:20', ramMb: 24, running: true, tone: '#0284c7' },
  { id: 'worker', name: 'Job Worker', runtime: 'go:1.22', ramMb: 14, running: true, tone: '#0891b2' },
  { id: 'cache', name: 'Redis Cache', runtime: 'redis:7', ramMb: 10, running: true, tone: '#059669' },
];

const EXTRA_APPS: Omit<AppUnit, 'id' | 'running'>[] = [
  { name: 'Web Proxy', runtime: 'nginx', ramMb: 8, tone: '#4f46e5' },
  { name: 'Telemetry', runtime: 'otel', ramMb: 18, tone: '#d97706' },
];

export function DockerHeroVisual() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const [mode, setMode] = useState<'containers' | 'vms'>('containers');
  const [apps, setApps] = useState<AppUnit[]>(INITIAL_APPS);
  const [extraIdx, setExtraIdx] = useState(0);

  const runningApps = apps.filter((a) => a.running);
  const containerRam = runningApps.reduce((sum, a) => sum + a.ramMb, 0);
  const vmRam = runningApps.length * 1024 + containerRam;
  const totalRam = mode === 'containers' ? containerRam : vmRam;
  const bootTime = mode === 'containers' ? '35 ms' : '22 sec';

  const handleAdd = () => {
    const stopped = apps.find((a) => !a.running);
    if (stopped) {
      setApps((prev) => prev.map((a) => (a.id === stopped.id ? { ...a, running: true } : a)));
      return;
    }
    if (apps.length >= 5) return;
    const tpl = EXTRA_APPS[extraIdx % EXTRA_APPS.length];
    setApps((prev) => [...prev, { ...tpl, id: `app-${Date.now()}`, running: true }]);
    setExtraIdx((i) => i + 1);
  };

  const handleToggle = (id: string) => {
    setApps((prev) => prev.map((a) => (a.id === id ? { ...a, running: !a.running } : a)));
  };

  const handleReset = () => {
    setApps(INITIAL_APPS);
    setMode('containers');
    setExtraIdx(0);
  };

  return (
    <div className="bg-white dark:bg-[#151821]">
      {/* Clean Instrument Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-200/75 dark:border-zinc-800/80 px-6 sm:px-9 py-5">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="h-2 w-2 rounded-full bg-sky-500" />
            <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-zinc-400">
              Visual Mental Model
            </span>
          </div>
          <h2 className="font-display text-lg sm:text-xl font-semibold text-zinc-950 dark:text-white">
            Containers vs. Virtual Machines
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-full border border-zinc-200/90 dark:border-zinc-800 bg-[#fafaf8] dark:bg-[#0f1117] p-1">
            <button
              type="button"
              onClick={() => setMode('containers')}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition cursor-pointer ${
                mode === 'containers'
                  ? 'bg-zinc-950 dark:bg-white text-white dark:text-zinc-950'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white'
              }`}
            >
              Docker Containers
            </button>
            <button
              type="button"
              onClick={() => setMode('vms')}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition cursor-pointer ${
                mode === 'vms'
                  ? 'bg-zinc-950 dark:bg-white text-white dark:text-zinc-950'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white'
              }`}
            >
              Virtual Machines
            </button>
          </div>

          <button
            type="button"
            onClick={handleAdd}
            disabled={apps.length >= 5 && apps.every((a) => a.running)}
            className="inline-flex items-center gap-1.5 rounded-full bg-sky-600 hover:bg-sky-500 disabled:opacity-40 px-4 py-2 text-xs font-medium text-white transition cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            Add App
          </button>

          <button
            type="button"
            onClick={handleReset}
            aria-label="Reset"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-zinc-200/90 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-500 hover:text-zinc-950 dark:hover:text-white transition cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Spacious Visual Stage */}
      <div className="bg-dot-grid px-5 py-8 sm:px-10 sm:py-10">
        {/* Large App Blocks */}
        <div
          className={`grid gap-4 ${
            apps.length <= 3
              ? 'grid-cols-1 sm:grid-cols-3'
              : apps.length === 4
                ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
                : 'grid-cols-1 sm:grid-cols-3 lg:grid-cols-5'
          }`}
        >
          <AnimatePresence mode="popLayout">
            {apps.map((app) => (
              <motion.button
                key={app.id}
                type="button"
                layout
                initial={{ opacity: 0, scale: 0.92, y: -10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{ type: 'spring', stiffness: 320, damping: 26 }}
                onClick={() => handleToggle(app.id)}
                className={`group flex flex-col justify-between rounded-2xl border p-5 text-left transition cursor-pointer ${
                  app.running
                    ? 'bg-white dark:bg-[#151821] border-zinc-200/90 dark:border-zinc-700/80 shadow-xs hover:border-sky-400 dark:hover:border-sky-500'
                    : 'bg-zinc-100/70 dark:bg-zinc-900/40 border-dashed border-zinc-300 dark:border-zinc-700 opacity-55'
                }`}
              >
                <div className="w-full">
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: app.running ? app.tone : '#a1a1aa' }}
                    />
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-zinc-400 group-hover:text-zinc-800 dark:group-hover:text-zinc-200 transition">
                      <Power className="h-3 w-3" />
                      {app.running ? 'Running' : 'Stopped'}
                    </span>
                  </div>

                  <div className="text-base font-semibold text-zinc-950 dark:text-white">
                    {app.name}
                  </div>
                  <div className="font-mono text-xs text-zinc-400 mt-0.5">{app.runtime}</div>
                </div>

                {/* VM Mode: Heavy Guest OS inside EVERY app box! */}
                <AnimatePresence initial={false}>
                  {mode === 'vms' && (
                    <motion.div
                      initial={{ opacity: 0, height: 0, marginTop: 0 }}
                      animate={{ opacity: 1, height: 'auto', marginTop: 16 }}
                      exit={{ opacity: 0, height: 0, marginTop: 0 }}
                      className="overflow-hidden w-full"
                    >
                      <div className="rounded-xl border border-amber-300/80 dark:border-amber-500/35 bg-amber-50 dark:bg-amber-500/10 px-3 py-3 text-center">
                        <div className="text-xs font-semibold text-amber-900 dark:text-amber-300">
                          Full Guest OS
                        </div>
                        <div className="font-mono text-[11px] text-amber-700/80 dark:text-amber-400/80 mt-0.5">
                          +1,024 MB RAM
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                <div className="mt-4 pt-3 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between font-mono text-xs text-zinc-500 dark:text-zinc-400 w-full">
                  <span>Memory</span>
                  <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                    {app.running ? `${mode === 'containers' ? app.ramMb : app.ramMb + 1024} MB` : '0 MB'}
                  </span>
                </div>
              </motion.button>
            ))}
          </AnimatePresence>
        </div>

        {/* Clean Animated SVG Flow Connectors */}
        <div className="my-2 flex items-center justify-center">
          <svg viewBox="0 0 900 44" className="w-full h-11 overflow-visible" aria-hidden="true">
            {[150, 450, 750].map((x, idx) => (
              <g key={x}>
                <line
                  x1={x}
                  y1={2}
                  x2={x}
                  y2={42}
                  stroke={mode === 'containers' ? '#0284c7' : '#d97706'}
                  strokeOpacity={isDark ? 0.45 : 0.35}
                  strokeWidth="2.5"
                  strokeDasharray="5 6"
                />
                {runningApps.length > 0 && (
                  <motion.circle
                    cx={x}
                    r="4"
                    fill={mode === 'containers' ? '#0284c7' : '#d97706'}
                    animate={{ cy: [5, 39, 5] }}
                    transition={{
                      duration: mode === 'containers' ? 1.5 : 3.2,
                      delay: idx * 0.3,
                      repeat: Infinity,
                      ease: 'easeInOut',
                    }}
                  />
                )}
              </g>
            ))}
          </svg>
        </div>

        {/* Shared Foundation Bar */}
        <motion.div
          layout
          className={`rounded-2xl border px-6 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors ${
            mode === 'containers'
              ? 'border-sky-200/90 dark:border-sky-500/30 bg-sky-50/70 dark:bg-sky-500/10'
              : 'border-amber-200/90 dark:border-amber-500/30 bg-amber-50/70 dark:bg-amber-500/10'
          }`}
        >
          <div>
            <div className="text-base font-semibold text-zinc-950 dark:text-white">
              {mode === 'containers'
                ? 'One Shared Linux Kernel (Docker Engine)'
                : 'Hypervisor + Separate Guest OS per App'}
            </div>
            <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-0.5">
              {mode === 'containers'
                ? 'Every container shares the host kernel directly — zero duplicate operating systems.'
                : 'Every virtual machine boots a complete copy of Linux, burning gigabytes of RAM.'}
            </p>
          </div>

          <div className="flex items-center gap-6 shrink-0">
            <div>
              <div className="text-[11px] font-mono uppercase tracking-wider text-zinc-400">
                Total RAM
              </div>
              <div
                className={`font-mono text-2xl font-bold ${
                  mode === 'containers'
                    ? 'text-sky-700 dark:text-sky-300'
                    : 'text-amber-700 dark:text-amber-300'
                }`}
              >
                {`${totalRam.toLocaleString()} MB`}
              </div>
            </div>
            <div className="h-9 w-px bg-zinc-200 dark:bg-zinc-700" />
            <div>
              <div className="text-[11px] font-mono uppercase tracking-wider text-zinc-400">
                Startup
              </div>
              <div className="font-mono text-2xl font-bold text-zinc-950 dark:text-white">
                {bootTime}
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
