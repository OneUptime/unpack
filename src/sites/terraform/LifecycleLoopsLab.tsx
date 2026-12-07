import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  CheckCircle2,
  EyeOff,
  GitBranch,
  Play,
  RotateCcw,
  Shield,
  ShieldAlert,
  Sparkles,
  Trash2,
  XCircle,
} from 'lucide-react';
import { InteractiveLab } from '../../components/LearningBlocks';

type LabTab = 'lifecycle' | 'loops';
type LifecycleMode = 'default' | 'create_before_destroy' | 'prevent_destroy' | 'ignore_changes';

interface EnvItem {
  name: string;
  ip: string;
  uptime: string;
  critical?: boolean;
}

const ALL_ENVS: EnvItem[] = [
  { name: 'dev', ip: '10.0.1.12', uptime: '18d uptime' },
  { name: 'staging', ip: '10.0.2.44', uptime: '31d uptime' },
  { name: 'prod', ip: '10.0.3.99', uptime: '142d uptime', critical: true },
];

const LIFECYCLE_CONFIG: Record<
  LifecycleMode,
  {
    label: string;
    resource: string;
    triggerLabel: string;
    hcl: string;
  }
> = {
  default: {
    label: 'Default (destroy → create)',
    resource: 'aws_acm_certificate.prod_tls',
    triggerLabel: 'Rotate SSL Cert (Default)',
    hcl: `resource "aws_acm_certificate" "prod_tls" {\n  domain_name = "api.acme.dev"\n  # No lifecycle block: destroys old cert BEFORE creating new one!\n}`,
  },
  create_before_destroy: {
    label: 'create_before_destroy = true',
    resource: 'aws_acm_certificate.prod_tls',
    triggerLabel: 'Rotate SSL Cert (Blue-Green)',
    hcl: `resource "aws_acm_certificate" "prod_tls" {\n  domain_name = "api.acme.dev"\n\n  lifecycle {\n    create_before_destroy = true # Provisions new cert FIRST, then swaps!\n  }\n}`,
  },
  prevent_destroy: {
    label: 'prevent_destroy = true',
    resource: 'aws_rds_cluster.orders_db',
    triggerLabel: 'Attempt Accidental DB Destroy',
    hcl: `resource "aws_rds_cluster" "orders_db" {\n  cluster_identifier = "orders-prod"\n\n  lifecycle {\n    prevent_destroy = true # Terraform refuses to plan/apply deletion!\n  }\n}`,
  },
  ignore_changes: {
    label: 'ignore_changes = [desired_count]',
    resource: 'aws_ecs_service.api',
    triggerLabel: 'Autoscaler Scales 3 → 12 + Apply',
    hcl: `resource "aws_ecs_service" "api" {\n  desired_count = 3\n\n  lifecycle {\n    ignore_changes = [desired_count] # Don't fight the autoscaler!\n  }\n}`,
  },
};

export default function LifecycleLoopsLab() {
  const [activeTab, setActiveTab] = useState<LabTab>('lifecycle');

  // --- Tab A: Lifecycle state ---
  const [mode, setMode] = useState<LifecycleMode>('default');
  const [simStep, setSimStep] = useState<number>(0); // 0 idle, 1..4 progress
  const [simRunning, setSimRunning] = useState(false);
  const timersRef = useRef<number[]>([]);

  // --- Tab B: Loops state ---
  const [removedEnv, setRemovedEnv] = useState<string | null>(null);

  const clearTimers = () => {
    for (const id of timersRef.current) window.clearTimeout(id);
    timersRef.current = [];
  };

  useEffect(() => {
    return () => clearTimers();
  }, []);

  const selectMode = (next: LifecycleMode) => {
    clearTimers();
    setMode(next);
    setSimStep(0);
    setSimRunning(false);
  };

  const handleReset = () => {
    clearTimers();
    setSimStep(0);
    setSimRunning(false);
    setRemovedEnv(null);
  };

  const runLifecycleSim = () => {
    if (simRunning) return;
    clearTimers();
    setSimRunning(true);
    setSimStep(1);

    if (mode === 'prevent_destroy' || mode === 'ignore_changes') {
      const t1 = window.setTimeout(() => {
        setSimStep(2);
        setSimRunning(false);
      }, 750);
      timersRef.current = [t1];
      return;
    }

    const t1 = window.setTimeout(() => setSimStep(2), 750);
    const t2 = window.setTimeout(() => setSimStep(3), 1650);
    const t3 = window.setTimeout(() => {
      setSimStep(4);
      setSimRunning(false);
    }, 2450);

    timersRef.current = [t1, t2, t3];
  };

  // Compute count vs for_each outcomes
  const remainingEnvs = removedEnv
    ? ALL_ENVS.filter((e) => e.name !== removedEnv)
    : ALL_ENVS;

  const trafficBars = Array.from({ length: 12 }, (_, idx) => {
    if (mode === 'default') {
      if (simStep === 0) return 'ok';
      if (simStep === 1) return idx < 4 ? 'ok' : 'idle';
      if (simStep === 2) return idx < 4 ? 'ok' : idx < 8 ? 'down' : 'idle';
      if (simStep === 3) return idx < 4 ? 'ok' : idx < 9 ? 'down' : 'ok';
      return idx >= 4 && idx < 9 ? 'down' : 'ok';
    }
    if (mode === 'create_before_destroy') {
      if (simStep === 0) return 'ok';
      const limit = simStep * 3;
      return idx < limit ? 'ok' : 'idle';
    }
    return 'ok';
  });

  return (
    <InteractiveLab
      title="Lifecycle Meta-Arguments & count vs for_each Simulator"
      subtitle="Test zero-downtime blue-green swaps, database destroy guards, and why removing an item from count wipes out production."
      badge="Lab 4 · Safety & Loops"
      onReset={handleReset}
    >
      {/* Top Tab Switcher */}
      <div className="mb-5 flex flex-wrap items-center gap-2 border-b border-zinc-200 dark:border-slate-800 pb-3.5">
        <button
          type="button"
          onClick={() => setActiveTab('lifecycle')}
          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition cursor-pointer ${
            activeTab === 'lifecycle'
              ? 'bg-purple-600 text-white shadow-sm'
              : 'border border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-zinc-50 dark:hover:bg-slate-800'
          }`}
        >
          <Shield className="h-3.5 w-3.5" />
          Tab A: Lifecycle Meta-Arguments
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('loops')}
          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition cursor-pointer ${
            activeTab === 'loops'
              ? 'bg-purple-600 text-white shadow-sm'
              : 'border border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-zinc-50 dark:hover:bg-slate-800'
          }`}
        >
          <GitBranch className="h-3.5 w-3.5" />
          Tab B: count vs for_each Index Shift
        </button>
      </div>

      <AnimatePresence mode="wait">
        {activeTab === 'lifecycle' ? (
          <motion.div
            key="lifecycle"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
          >
            {/* Mode Selector Pills */}
            <div className="flex flex-wrap items-center gap-2 mb-4">
              {(Object.keys(LIFECYCLE_CONFIG) as LifecycleMode[]).map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => selectMode(key)}
                  className={`rounded-xl border px-3 py-1.5 font-mono text-[11.5px] font-bold transition cursor-pointer ${
                    mode === key
                      ? key === 'default'
                        ? 'border-rose-500 bg-rose-500/15 text-rose-700 dark:text-rose-300'
                        : 'border-purple-500 bg-purple-500/15 text-purple-700 dark:text-purple-300'
                      : 'border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-zinc-50 dark:hover:bg-slate-800'
                  }`}
                >
                  {LIFECYCLE_CONFIG[key].label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              {/* Visual Simulation Stage */}
              <div className="lg:col-span-7 rounded-xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col justify-between">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                    <div>
                      <div className="font-mono text-xs font-bold text-purple-700 dark:text-purple-300">
                        {LIFECYCLE_CONFIG[mode].resource}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        Live execution behavior preview
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={simRunning}
                      onClick={runLifecycleSim}
                      className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 font-mono text-xs font-bold text-white shadow-sm transition hover:opacity-95 disabled:opacity-50 cursor-pointer"
                      style={{ background: 'linear-gradient(135deg, #7e22ce, #6366f1)' }}
                    >
                      <Play className="h-3.5 w-3.5 fill-current" />
                      {LIFECYCLE_CONFIG[mode].triggerLabel}
                    </button>
                  </div>

                  {/* Mode-specific Visuals */}
                  {(mode === 'default' || mode === 'create_before_destroy') && (
                    <div className="space-y-4">
                      {/* Active Resources Track */}
                      <div className="grid grid-cols-2 gap-3">
                        <div
                          className={`rounded-xl border p-3 transition-all ${
                            (mode === 'default' && simStep >= 2) ||
                            (mode === 'create_before_destroy' && simStep >= 4)
                              ? 'border-dashed border-rose-400 bg-rose-50/50 dark:bg-rose-950/30 opacity-60'
                              : 'border-emerald-500/60 bg-emerald-50/60 dark:bg-emerald-950/30'
                          }`}
                        >
                          <div className="font-mono text-[10px] uppercase text-slate-500">
                            Old Certificate (v1)
                          </div>
                          <div className="mt-1 font-mono text-xs font-bold text-slate-900 dark:text-white">
                            cert-v1-a8f0
                          </div>
                          <div className="mt-1.5 text-[11px] font-semibold">
                            {(mode === 'default' && simStep >= 2) ||
                            (mode === 'create_before_destroy' && simStep >= 4) ? (
                              <span className="text-rose-600 dark:text-rose-400">
                                - Destroyed
                              </span>
                            ) : (
                              <span className="text-emerald-600 dark:text-emerald-400">
                                ● Serving TLS traffic
                              </span>
                            )}
                          </div>
                        </div>

                        <div
                          className={`rounded-xl border p-3 transition-all ${
                            (mode === 'default' && simStep >= 3) ||
                            (mode === 'create_before_destroy' && simStep >= 2)
                              ? 'border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/40'
                              : simStep === 1 && mode === 'create_before_destroy'
                                ? 'border-purple-500 bg-purple-50/70 dark:bg-purple-950/40'
                                : 'border-dashed border-zinc-300 dark:border-slate-700 bg-zinc-50 dark:bg-slate-950/60 opacity-60'
                          }`}
                        >
                          <div className="font-mono text-[10px] uppercase text-slate-500">
                            New Certificate (v2)
                          </div>
                          <div className="mt-1 font-mono text-xs font-bold text-slate-900 dark:text-white">
                            cert-v2-c91e
                          </div>
                          <div className="mt-1.5 text-[11px] font-semibold">
                            {(mode === 'default' && simStep >= 3) ||
                            (mode === 'create_before_destroy' && simStep >= 2) ? (
                              <span className="text-emerald-600 dark:text-emerald-400">
                                ● Active & Serving TLS
                              </span>
                            ) : simStep > 0 ? (
                              <span className="text-purple-600 dark:text-purple-400">
                                ◌ Provisioning...
                              </span>
                            ) : (
                              <span className="text-slate-400">Not created yet</span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Live HTTP Traffic Health Bar */}
                      <div className="rounded-xl border border-zinc-200 dark:border-slate-800 bg-zinc-50 dark:bg-slate-950 p-3">
                        <div className="flex items-center justify-between text-[11px] mb-2">
                          <span className="font-semibold text-slate-700 dark:text-slate-300">
                            Live Customer HTTPS Traffic
                          </span>
                          {simStep === 4 && mode === 'default' && (
                            <span className="font-mono text-[10.5px] font-bold text-rose-600 dark:text-rose-400">
                              DOWNTIME GAP! 42s of TLS 503 errors
                            </span>
                          )}
                          {simStep === 4 && mode === 'create_before_destroy' && (
                            <span className="font-mono text-[10.5px] font-bold text-emerald-600 dark:text-emerald-400">
                              ZERO DOWNTIME (0ms outage ✓)
                            </span>
                          )}
                        </div>
                        <div className="grid grid-cols-12 gap-1.5 h-8">
                          {trafficBars.map((state, idx) => (
                            <motion.div
                              key={idx}
                              animate={{
                                scaleY: state === 'down' ? 0.45 : 1,
                              }}
                              className={`rounded-sm transition-colors ${
                                state === 'down'
                                  ? 'bg-rose-500'
                                  : state === 'ok'
                                    ? 'bg-emerald-500'
                                    : 'bg-zinc-200 dark:bg-slate-800'
                              }`}
                              title={state === 'down' ? '503 TLS Outage!' : '200 OK'}
                            />
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {mode === 'prevent_destroy' && (
                    <div className="space-y-3">
                      <div
                        className={`rounded-xl border p-4 transition-all ${
                          simStep >= 2
                            ? 'border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/35'
                            : 'border-zinc-200 dark:border-slate-800 bg-zinc-50 dark:bg-slate-950'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                            <ShieldAlert className="h-5 w-5" />
                          </div>
                          <div>
                            <div className="text-sm font-bold text-slate-900 dark:text-white">
                              Production Orders Database (4.2 TB)
                            </div>
                            <div className="font-mono text-xs text-slate-500">
                              aws_rds_cluster.orders_db · lifecycle.prevent_destroy = true
                            </div>
                          </div>
                        </div>
                      </div>

                      {simStep >= 2 && (
                        <motion.div
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          className="rounded-xl border border-rose-500/40 bg-[#0d1117] p-3.5 font-mono text-[11.5px] leading-5"
                        >
                          <div className="text-rose-400 font-bold">
                            Error: Instance cannot be destroyed
                          </div>
                          <div className="text-slate-300 mt-1">
                            Resource aws_rds_cluster.orders_db has lifecycle.prevent_destroy set,
                            but the plan calls for this resource to be destroyed.
                          </div>
                          <div className="mt-2 text-emerald-400 font-semibold">
                            ✓ Plan aborted BEFORE any AWS API call! Customer data 100% safe.
                          </div>
                        </motion.div>
                      )}
                    </div>
                  )}

                  {mode === 'ignore_changes' && (
                    <div className="space-y-3">
                      <div className="rounded-xl border border-zinc-200 dark:border-slate-800 bg-zinc-50 dark:bg-slate-950 p-4">
                        <div className="flex items-center justify-between text-xs mb-2">
                          <span className="font-bold text-slate-800 dark:text-slate-200">
                            ECS Running Replicas
                          </span>
                          <span className="font-mono font-bold text-purple-600 dark:text-purple-400">
                            {simStep >= 1 ? '12 tasks (Autoscaler scaled up!)' : '3 tasks (HCL baseline)'}
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {Array.from({ length: simStep >= 1 ? 12 : 3 }).map((_, i) => (
                            <motion.span
                              key={i}
                              initial={{ scale: 0.5, opacity: 0 }}
                              animate={{ scale: 1, opacity: 1 }}
                              className={`h-5 w-5 rounded-md inline-flex items-center justify-center font-mono text-[9px] font-bold text-white ${
                                i < 3 ? 'bg-purple-600' : 'bg-sky-500'
                              }`}
                            >
                              {i + 1}
                            </motion.span>
                          ))}
                        </div>
                      </div>

                      {simStep >= 2 && (
                        <motion.div
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3 text-xs text-emerald-900 dark:text-emerald-200 flex items-start gap-2"
                        >
                          <EyeOff className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400 mt-0.5" />
                          <div>
                            <strong>No changes!</strong> Because{' '}
                            <code>ignore_changes = [desired_count]</code> is set, Terraform did NOT
                            kill 9 autoscaled containers during your traffic spike!
                          </div>
                        </motion.div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* HCL Config Card */}
              <div className="lg:col-span-5 overflow-hidden rounded-xl border border-slate-800 bg-[#0b101d] flex flex-col">
                <div className="border-b border-slate-800 bg-slate-900/90 px-3.5 py-2 font-mono text-xs text-slate-300">
                  lifecycle.tf
                </div>
                <pre className="p-4 font-mono text-[12px] leading-6 text-slate-200 overflow-x-auto flex-1">
                  <code>{LIFECYCLE_CONFIG[mode].hcl}</code>
                </pre>
              </div>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="loops"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
          >
            {/* Controls for count vs for_each */}
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs font-bold text-slate-700 dark:text-slate-300">
                  var.envs = [{remainingEnvs.map((e) => `"${e.name}"`).join(', ')}]
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setRemovedEnv(removedEnv === 'staging' ? null : 'staging')}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 font-mono text-xs font-bold transition cursor-pointer ${
                    removedEnv === 'staging'
                      ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                      : 'bg-rose-600 text-white hover:bg-rose-700 shadow-sm'
                  }`}
                >
                  {removedEnv === 'staging' ? (
                    <>
                      <RotateCcw className="h-3.5 w-3.5" />
                      Restore &quot;staging&quot;
                    </>
                  ) : (
                    <>
                      <Trash2 className="h-3.5 w-3.5" />
                      Remove index [1] (&quot;staging&quot;)
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setRemovedEnv(removedEnv === 'dev' ? null : 'dev')}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 dark:border-slate-700 bg-zinc-50 dark:bg-slate-800 px-3 py-2 font-mono text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-zinc-100 dark:hover:bg-slate-700 transition cursor-pointer"
                >
                  {removedEnv === 'dev' ? 'Restore "dev"' : 'Remove [0] ("dev")'}
                </button>
              </div>
            </div>

            {/* Side-by-Side Comparison */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* LEFT: count (Dangerous index shift!) */}
              <div
                className={`rounded-xl border p-4 bg-white dark:bg-slate-900 transition ${
                  removedEnv
                    ? 'border-rose-500/70 ring-2 ring-rose-500/15'
                    : 'border-zinc-200 dark:border-slate-800'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div>
                    <div className="font-mono text-xs font-bold text-rose-600 dark:text-rose-400">
                      count = length(var.envs)
                    </div>
                    <div className="text-[11px] text-slate-500">
                      Tracked by fragile integer index: [0], [1], [2]
                    </div>
                  </div>
                  {removedEnv && (
                    <span className="rounded-full bg-rose-500/15 px-2.5 py-0.5 font-mono text-[10px] font-bold text-rose-700 dark:text-rose-300">
                      PROD DESTROYED!
                    </span>
                  )}
                </div>

                <div className="space-y-2">
                  {ALL_ENVS.map((orig, idx) => {
                    const nextAtIdx = remainingEnvs[idx];
                    const isDestroyedTail = !nextAtIdx;
                    const isShiftedReplace = nextAtIdx && nextAtIdx.name !== orig.name;

                    return (
                      <motion.div
                        key={`count-${idx}`}
                        layout
                        className={`rounded-lg border p-3 font-mono text-xs transition ${
                          isDestroyedTail
                            ? 'border-rose-500 bg-rose-50/80 dark:bg-rose-950/45'
                            : isShiftedReplace
                              ? 'border-amber-500 bg-amber-50/80 dark:bg-amber-950/40'
                              : 'border-zinc-200 dark:border-slate-800 bg-zinc-50 dark:bg-slate-950'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-slate-900 dark:text-white">
                            aws_instance.env[{idx}]
                          </span>
                          {isDestroyedTail ? (
                            <span className="inline-flex items-center gap-1 text-[10.5px] font-bold text-rose-600 dark:text-rose-400">
                              <XCircle className="h-3.5 w-3.5" />
                              - DESTROY ({orig.name}!)
                            </span>
                          ) : isShiftedReplace ? (
                            <span className="inline-flex items-center gap-1 text-[10.5px] font-bold text-amber-700 dark:text-amber-300">
                              <AlertTriangle className="h-3.5 w-3.5" />
                              -/+ REPLACE ({orig.name} → {nextAtIdx.name})
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[10.5px] font-bold text-emerald-600 dark:text-emerald-400">
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              unchanged ({orig.name})
                            </span>
                          )}
                        </div>
                        <div className="mt-1 text-[10.5px] text-slate-500 dark:text-slate-400">
                          Was: &quot;{orig.name}&quot; ({orig.ip} · {orig.uptime})
                          {isDestroyedTail && orig.critical && (
                            <span className="ml-1.5 font-bold text-rose-600 dark:text-rose-400">
                              ← LIVE PROD WIPED!
                            </span>
                          )}
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              </div>

              {/* RIGHT: for_each (Safe map key!) */}
              <div
                className={`rounded-xl border p-4 bg-white dark:bg-slate-900 transition ${
                  removedEnv
                    ? 'border-emerald-500/70 ring-2 ring-emerald-500/15'
                    : 'border-zinc-200 dark:border-slate-800'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div>
                    <div className="font-mono text-xs font-bold text-emerald-600 dark:text-emerald-400">
                      for_each = toset(var.envs)
                    </div>
                    <div className="text-[11px] text-slate-500">
                      Tracked by stable string key: [&quot;dev&quot;], [&quot;staging&quot;], [&quot;prod&quot;]
                    </div>
                  </div>
                  {removedEnv && (
                    <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 font-mono text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                      PROD 100% SAFE ✓
                    </span>
                  )}
                </div>

                <div className="space-y-2">
                  {ALL_ENVS.map((env) => {
                    const isDeleted = removedEnv === env.name;
                    return (
                      <motion.div
                        key={`foreach-${env.name}`}
                        layout
                        className={`rounded-lg border p-3 font-mono text-xs transition ${
                          isDeleted
                            ? 'border-rose-400 border-dashed bg-rose-50/70 dark:bg-rose-950/35 opacity-80'
                            : 'border-emerald-500/35 bg-emerald-50/40 dark:bg-emerald-950/20'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-slate-900 dark:text-white">
                            aws_instance.env[&quot;{env.name}&quot;]
                          </span>
                          {isDeleted ? (
                            <span className="inline-flex items-center gap-1 text-[10.5px] font-bold text-rose-600 dark:text-rose-400">
                              <Trash2 className="h-3.5 w-3.5" />
                              - DESTROY cleanly
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[10.5px] font-bold text-emerald-600 dark:text-emerald-400">
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              untouched ✓
                            </span>
                          )}
                        </div>
                        <div className="mt-1 text-[10.5px] text-slate-500 dark:text-slate-400">
                          {env.ip} · {env.uptime}
                          {!isDeleted && env.critical && (
                            <span className="ml-1.5 font-bold text-emerald-600 dark:text-emerald-400">
                              ← Zero downtime!
                            </span>
                          )}
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              </div>
            </div>

            {removedEnv && (
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-4 rounded-xl border border-purple-500/30 bg-purple-500/10 px-4 py-3 text-xs text-purple-950 dark:text-purple-200 flex items-start gap-2"
              >
                <Sparkles className="h-4 w-4 shrink-0 text-purple-600 dark:text-purple-400 mt-0.5" />
                <div>
                  <strong>Rule of thumb:</strong> Use <code>count</code> only for simple on/off
                  feature flags (<code>count = var.enable_waf ? 1 : 0</code>). Whenever you create
                  multiple named instances, <strong>always use <code>for_each</code></strong> so
                  deleting one item never shifts the indexes of everything after it!
                </div>
              </motion.div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </InteractiveLab>
  );
}
