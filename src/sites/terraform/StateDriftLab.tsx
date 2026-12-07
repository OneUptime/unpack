import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Cloud,
  FileCode2,
  FileJson,
  MousePointerClick,
  Play,
  RefreshCw,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import { InteractiveLab } from '../../components/LearningBlocks';

interface InfraSnapshot {
  port: number;
  replicas: number;
  availabilityZone: string;
}

interface DiffItem {
  resource: string;
  attribute: string;
  action: 'update' | 'replace';
  fromValue: string;
  toValue: string;
  reason: string;
}

const BASELINE: InfraSnapshot = {
  port: 443,
  replicas: 3,
  availabilityZone: 'us-east-1a',
};

export default function StateDriftLab() {
  const [hcl, setHcl] = useState<InfraSnapshot>({ ...BASELINE });
  const [stateSnap, setStateSnap] = useState<InfraSnapshot>({ ...BASELINE });
  const [cloud, setCloud] = useState<InfraSnapshot>({ ...BASELINE });

  const [serial, setSerial] = useState(12);
  const [dbCloudId, setDbCloudId] = useState('db-prod-8f12a');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isApplying, setIsApplying] = useState(false);
  const [planReady, setPlanReady] = useState(false);
  const [planDiffs, setPlanDiffs] = useState<DiffItem[]>([]);
  const [statusMessage, setStatusMessage] = useState(
    'All 3 layers match. Trigger a ClickOps console change or edit HCL below, then run terraform plan.',
  );

  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const hasCloudDrift =
    cloud.port !== stateSnap.port ||
    cloud.replicas !== stateSnap.replicas ||
    cloud.availabilityZone !== stateSnap.availabilityZone;

  const hasCodeDelta =
    hcl.port !== cloud.port ||
    hcl.replicas !== cloud.replicas ||
    hcl.availabilityZone !== cloud.availabilityZone;

  const isSynced = !hasCloudDrift && !hasCodeDelta;

  const handleReset = () => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    setHcl({ ...BASELINE });
    setStateSnap({ ...BASELINE });
    setCloud({ ...BASELINE });
    setSerial(12);
    setDbCloudId('db-prod-8f12a');
    setIsRefreshing(false);
    setIsApplying(false);
    setPlanReady(false);
    setPlanDiffs([]);
    setStatusMessage(
      'Reset to clean baseline. Trigger a ClickOps console edit or change HCL, then run terraform plan.',
    );
  };

  const triggerClickOpsPort = () => {
    if (isRefreshing || isApplying) return;
    const nextPort = cloud.port === 8080 ? 443 : 8080;
    setCloud((prev) => ({ ...prev, port: nextPort }));
    setPlanReady(false);
    setPlanDiffs([]);
    setStatusMessage(
      nextPort === 8080
        ? 'ClickOps! Someone manually changed port 443 → 8080 in the AWS Console. Notice terraform.tfstate still thinks it is 443!'
        : 'Reverted AWS Console port back to 443.',
    );
  };

  const triggerEditReplicas = () => {
    if (isRefreshing || isApplying) return;
    const nextReplicas = hcl.replicas === 5 ? 3 : 5;
    setHcl((prev) => ({ ...prev, replicas: nextReplicas }));
    setPlanReady(false);
    setPlanDiffs([]);
    setStatusMessage(
      nextReplicas === 5
        ? 'Edited main.tf: desired replicas updated 3 → 5. Run terraform plan to preview the in-place update.'
        : 'Reverted main.tf desired replicas back to 3.',
    );
  };

  const triggerChangeAz = () => {
    if (isRefreshing || isApplying) return;
    const nextAz = hcl.availabilityZone === 'us-east-1b' ? 'us-east-1a' : 'us-east-1b';
    setHcl((prev) => ({ ...prev, availabilityZone: nextAz }));
    setPlanReady(false);
    setPlanDiffs([]);
    setStatusMessage(
      nextAz === 'us-east-1b'
        ? 'Edited main.tf: changed immutable DB availability_zone to us-east-1b! AWS cannot move a running DB in-place — watch terraform plan flag -/+ replacement.'
        : 'Reverted main.tf availability_zone back to us-east-1a.',
    );
  };

  const runPlan = () => {
    if (isRefreshing || isApplying) return;
    setIsRefreshing(true);
    setPlanReady(false);
    setStatusMessage('Refreshing state: querying live AWS APIs to compare real cloud vs terraform.tfstate...');

    timerRef.current = window.setTimeout(() => {
      // Refresh brings Terraform's in-memory view up to date with real cloud
      const diffs: DiffItem[] = [];

      if (cloud.port !== hcl.port) {
        diffs.push({
          resource: 'aws_lb_listener.api',
          attribute: 'port',
          action: 'update',
          fromValue: `${cloud.port}`,
          toValue: `${hcl.port}`,
          reason:
            cloud.port !== stateSnap.port
              ? `Out-of-band Console drift detected (cloud is ${cloud.port}, state recorded ${stateSnap.port}). Terraform will restore HCL value ${hcl.port}.`
              : `HCL changed port to ${hcl.port}.`,
        });
      }

      if (cloud.replicas !== hcl.replicas) {
        diffs.push({
          resource: 'aws_ecs_service.web',
          attribute: 'desired_count',
          action: 'update',
          fromValue: `${cloud.replicas}`,
          toValue: `${hcl.replicas}`,
          reason: `HCL declares ${hcl.replicas} replicas while cloud currently runs ${cloud.replicas}. Safe in-place update.`,
        });
      }

      if (cloud.availabilityZone !== hcl.availabilityZone) {
        diffs.push({
          resource: 'aws_db_instance.primary',
          attribute: 'availability_zone',
          action: 'replace',
          fromValue: `"${cloud.availabilityZone}"`,
          toValue: `"${hcl.availabilityZone}"`,
          reason: `forces replacement: AWS cannot change an existing database's Availability Zone in-place!`,
        });
      }

      setPlanDiffs(diffs);
      setIsRefreshing(false);
      setPlanReady(true);
      setStatusMessage(
        diffs.length === 0
          ? 'No changes. Your infrastructure matches the configuration.'
          : `Plan calculated! Found ${diffs.length} change(s) needed to reconcile Live Cloud with HCL.`,
      );
    }, 850);
  };

  const runApply = () => {
    if (isRefreshing || isApplying || !planReady || planDiffs.length === 0) return;
    setIsApplying(true);
    setStatusMessage('Applying planned actions to AWS APIs and writing updated terraform.tfstate...');

    const willReplaceDb = planDiffs.some((d) => d.action === 'replace');

    timerRef.current = window.setTimeout(() => {
      setCloud({ ...hcl });
      setStateSnap({ ...hcl });
      setSerial((s) => s + 1);
      if (willReplaceDb) {
        setDbCloudId(`db-prod-${Math.random().toString(16).slice(2, 7)}`);
      }
      setPlanDiffs([]);
      setPlanReady(false);
      setIsApplying(false);
      setStatusMessage(
        'Apply complete! Live Cloud and terraform.tfstate are back in 100% sync with your HCL code.',
      );
    }, 950);
  };

  const replaceCount = planDiffs.filter((d) => d.action === 'replace').length;
  const updateCount = planDiffs.filter((d) => d.action === 'update').length;

  return (
    <InteractiveLab
      title="State & Configuration Drift Detection Simulator"
      subtitle="Mutate the live AWS console or edit HCL code, then run terraform plan & apply to watch Refresh → Diff → Reconciliation."
      badge="Lab 2 · State & Drift"
      onReset={handleReset}
    >
      {/* Scenario Trigger Buttons */}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <button
          type="button"
          disabled={isRefreshing || isApplying}
          onClick={triggerClickOpsPort}
          className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition cursor-pointer disabled:opacity-50 ${
            cloud.port === 8080
              ? 'border-rose-500 bg-rose-500/15 text-rose-700 dark:text-rose-300'
              : 'border-amber-300 dark:border-amber-700/80 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-900/50'
          }`}
        >
          <MousePointerClick className="h-3.5 w-3.5" />
          {cloud.port === 8080
            ? 'ClickOps Active: Port = 8080 (Undo)'
            : 'Someone Edits Port to 8080 in AWS Console (ClickOps!)'}
        </button>

        <button
          type="button"
          disabled={isRefreshing || isApplying}
          onClick={triggerEditReplicas}
          className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition cursor-pointer disabled:opacity-50 ${
            hcl.replicas === 5
              ? 'border-purple-500 bg-purple-500/15 text-purple-700 dark:text-purple-300'
              : 'border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-zinc-100 dark:hover:bg-slate-700'
          }`}
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
          {hcl.replicas === 5 ? 'HCL replicas = 5 (Reset to 3)' : 'Edit HCL replicas = 5'}
        </button>

        <button
          type="button"
          disabled={isRefreshing || isApplying}
          onClick={triggerChangeAz}
          className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition cursor-pointer disabled:opacity-50 ${
            hcl.availabilityZone === 'us-east-1b'
              ? 'border-rose-500 bg-rose-500/15 text-rose-700 dark:text-rose-300'
              : 'border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-zinc-100 dark:hover:bg-slate-700'
          }`}
        >
          <AlertTriangle className="h-3.5 w-3.5" />
          {hcl.availabilityZone === 'us-east-1b'
            ? 'HCL DB AZ = 1b (Reset to 1a)'
            : 'Change DB AZ (Immutable → -/+ Replace)'}
        </button>
      </div>

      {/* 3-Column Live Architecture View */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3.5 relative">
        {/* Column 1: HCL Desired State */}
        <div className="rounded-xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden flex flex-col">
          <div className="flex items-center justify-between border-b border-zinc-200/80 dark:border-slate-800 bg-zinc-50 dark:bg-slate-900/90 px-3.5 py-2.5">
            <div className="flex items-center gap-2">
              <FileCode2 className="h-4 w-4 text-purple-600 dark:text-purple-400" />
              <div>
                <div className="text-xs font-bold text-slate-900 dark:text-white">
                  1. Your HCL Code
                </div>
                <div className="font-mono text-[10px] text-slate-500">main.tf (Desired)</div>
              </div>
            </div>
            <span className="rounded-full bg-purple-500/12 px-2 py-0.5 font-mono text-[10px] font-bold text-purple-700 dark:text-purple-300">
              Git Source
            </span>
          </div>

          <div className="p-3.5 font-mono text-[11.5px] leading-6 bg-[#0d1117] text-slate-300 flex-1 space-y-2.5">
            <div>
              <div className="text-slate-500"># aws_lb_listener.api</div>
              <div
                className={`rounded px-1.5 py-0.5 ${
                  hcl.port !== cloud.port ? 'bg-amber-500/20 text-amber-200 font-bold' : ''
                }`}
              >
                port = <span className="text-emerald-400">{hcl.port}</span>
              </div>
            </div>

            <div>
              <div className="text-slate-500"># aws_ecs_service.web</div>
              <div
                className={`rounded px-1.5 py-0.5 ${
                  hcl.replicas !== cloud.replicas ? 'bg-purple-500/25 text-purple-200 font-bold' : ''
                }`}
              >
                desired_count = <span className="text-emerald-400">{hcl.replicas}</span>
              </div>
            </div>

            <div>
              <div className="text-slate-500"># aws_db_instance.primary</div>
              <div
                className={`rounded px-1.5 py-0.5 ${
                  hcl.availabilityZone !== cloud.availabilityZone
                    ? 'bg-rose-500/25 text-rose-200 font-bold'
                    : ''
                }`}
              >
                availability_zone ={' '}
                <span className="text-sky-300">"{hcl.availabilityZone}"</span>
              </div>
            </div>
          </div>
        </div>

        {/* Column 2: terraform.tfstate */}
        <div
          className={`rounded-xl border overflow-hidden flex flex-col transition-all ${
            isRefreshing
              ? 'border-purple-500 ring-2 ring-purple-500/30 bg-white dark:bg-slate-900'
              : hasCloudDrift
                ? 'border-amber-400 dark:border-amber-500/70 bg-white dark:bg-slate-900'
                : 'border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900'
          }`}
        >
          <div className="flex items-center justify-between border-b border-zinc-200/80 dark:border-slate-800 bg-zinc-50 dark:bg-slate-900/90 px-3.5 py-2.5">
            <div className="flex items-center gap-2">
              <FileJson className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
              <div>
                <div className="text-xs font-bold text-slate-900 dark:text-white">
                  2. terraform.tfstate
                </div>
                <div className="font-mono text-[10px] text-slate-500">
                  serial: {serial} (Last Known)
                </div>
              </div>
            </div>
            {isRefreshing ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-purple-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-purple-700 dark:text-purple-300">
                <RefreshCw className="h-3 w-3 animate-spin" />
                Refreshing
              </span>
            ) : hasCloudDrift ? (
              <span className="rounded-full bg-amber-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-700 dark:text-amber-300">
                Stale vs Cloud!
              </span>
            ) : (
              <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                Mapped
              </span>
            )}
          </div>

          <div className="p-3.5 font-mono text-[11.5px] leading-6 bg-[#0d1117] text-slate-300 flex-1 space-y-2.5">
            <div>
              <div className="text-slate-500">{"\"id\": \"lbl-08f2a9c\""}</div>
              <div
                className={`rounded px-1.5 py-0.5 ${
                  stateSnap.port !== cloud.port ? 'bg-amber-500/20 text-amber-200' : ''
                }`}
              >
                "port": <span className="text-indigo-300">{stateSnap.port}</span>
              </div>
            </div>

            <div>
              <div className="text-slate-500">{"\"id\": \"ecs-svc-web\""}</div>
              <div className="px-1.5 py-0.5">
                "desired_count": <span className="text-indigo-300">{stateSnap.replicas}</span>
              </div>
            </div>

            <div>
              <div className="text-slate-500">{`"id": "${dbCloudId}"`}</div>
              <div className="px-1.5 py-0.5">
                "az": <span className="text-indigo-300">"{stateSnap.availabilityZone}"</span>
              </div>
            </div>
          </div>
        </div>

        {/* Column 3: Live Cloud Infrastructure */}
        <div
          className={`rounded-xl border overflow-hidden flex flex-col transition-all ${
            isApplying
              ? 'border-emerald-500 ring-2 ring-emerald-500/30 bg-white dark:bg-slate-900'
              : hasCloudDrift
                ? 'border-rose-500/80 ring-2 ring-rose-500/20 bg-white dark:bg-slate-900'
                : 'border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900'
          }`}
        >
          <div className="flex items-center justify-between border-b border-zinc-200/80 dark:border-slate-800 bg-zinc-50 dark:bg-slate-900/90 px-3.5 py-2.5">
            <div className="flex items-center gap-2">
              <Cloud className="h-4 w-4 text-sky-600 dark:text-sky-400" />
              <div>
                <div className="text-xs font-bold text-slate-900 dark:text-white">
                  3. Live Cloud (AWS)
                </div>
                <div className="font-mono text-[10px] text-slate-500">Actual Running Infra</div>
              </div>
            </div>
            {hasCloudDrift ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-rose-700 dark:text-rose-300 animate-pulse">
                <AlertTriangle className="h-3 w-3" />
                DRIFTED
              </span>
            ) : isSynced ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="h-3 w-3" />
                In Sync
              </span>
            ) : (
              <span className="rounded-full bg-indigo-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-indigo-700 dark:text-indigo-300">
                Behind HCL
              </span>
            )}
          </div>

          <div className="p-3.5 space-y-2.5 flex-1 bg-zinc-50/50 dark:bg-slate-950/60">
            <div
              className={`rounded-lg border p-2.5 transition ${
                cloud.port !== stateSnap.port
                  ? 'border-rose-400 dark:border-rose-500/70 bg-rose-50/80 dark:bg-rose-950/40'
                  : 'border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900'
              }`}
            >
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  ALB Listener
                </span>
                <span className="font-mono text-[10px] text-slate-500">lbl-08f2a9c</span>
              </div>
              <div className="mt-1 flex items-center justify-between font-mono text-xs">
                <span className="text-slate-600 dark:text-slate-400">Listening Port:</span>
                <span
                  className={`font-bold ${
                    cloud.port !== hcl.port
                      ? 'text-rose-600 dark:text-rose-400'
                      : 'text-emerald-600 dark:text-emerald-400'
                  }`}
                >
                  :{cloud.port} {cloud.port === 8080 ? '(ClickOps!)' : ''}
                </span>
              </div>
            </div>

            <div className="rounded-lg border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-2.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  ECS Web Service
                </span>
                <span className="font-mono text-[10px] text-slate-500">ecs-svc-web</span>
              </div>
              <div className="mt-1.5 flex items-center justify-between">
                <div className="flex items-center gap-1">
                  {Array.from({ length: cloud.replicas }).map((_, i) => (
                    <span
                      key={i}
                      className="h-2.5 w-2.5 rounded-sm bg-emerald-500 inline-block"
                    />
                  ))}
                </div>
                <span className="font-mono text-xs font-bold text-slate-800 dark:text-slate-200">
                  {cloud.replicas} tasks running
                </span>
              </div>
            </div>

            <div className="rounded-lg border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-2.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  RDS Postgres Primary
                </span>
                <span className="font-mono text-[10px] text-slate-500">{dbCloudId}</span>
              </div>
              <div className="mt-1 flex items-center justify-between font-mono text-xs">
                <span className="text-slate-600 dark:text-slate-400">Zone:</span>
                <span className="font-bold text-sky-600 dark:text-sky-400">
                  {cloud.availabilityZone}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Terraform Plan / Apply Action Row */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={isRefreshing || isApplying}
            onClick={runPlan}
            className="inline-flex items-center gap-1.5 rounded-xl bg-purple-600 px-4 py-2 font-mono text-xs font-bold text-white shadow-sm hover:bg-purple-700 transition disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
            Run terraform plan
          </button>

          <ArrowRight className="h-4 w-4 text-slate-400 hidden sm:inline" />

          <button
            type="button"
            disabled={!planReady || planDiffs.length === 0 || isApplying || isRefreshing}
            onClick={runApply}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 font-mono text-xs font-bold text-white shadow-sm hover:bg-emerald-700 transition disabled:opacity-35 cursor-pointer"
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            Run terraform apply
          </button>
        </div>

        <div className="text-xs text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
          <Sparkles className="h-3.5 w-3.5 text-purple-500 shrink-0" />
          <span>{statusMessage}</span>
        </div>
      </div>

      {/* Color-Coded Plan Output Diff */}
      <AnimatePresence>
        {planReady && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className="mt-4 overflow-hidden rounded-xl border border-slate-800 bg-[#0b101d] p-4 font-mono text-xs"
          >
            {planDiffs.length === 0 ? (
              <div className="flex items-center gap-2 text-emerald-400 font-semibold">
                <CheckCircle2 className="h-4 w-4" />
                No changes. Your infrastructure matches the configuration.
              </div>
            ) : (
              <div className="space-y-3">
                <div className="text-slate-400 text-[11px]">
                  Terraform used the selected providers to generate the following execution plan:
                </div>

                {planDiffs.map((diff) => (
                  <div
                    key={`${diff.resource}-${diff.attribute}`}
                    className={`rounded-lg border p-3 ${
                      diff.action === 'replace'
                        ? 'border-rose-500/40 bg-rose-950/30'
                        : 'border-amber-500/40 bg-amber-950/25'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                      <span
                        className={`font-bold ${
                          diff.action === 'replace' ? 'text-rose-300' : 'text-amber-300'
                        }`}
                      >
                        {diff.action === 'replace'
                          ? `-/+ ${diff.resource} must be replaced`
                          : `  ~ ${diff.resource} will be updated in-place`}
                      </span>
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                          diff.action === 'replace'
                            ? 'bg-rose-500/20 text-rose-300'
                            : 'bg-amber-500/20 text-amber-300'
                        }`}
                      >
                        {diff.action === 'replace' ? '-/+ destroy & replace' : '~ update in-place'}
                      </span>
                    </div>
                    <div className="text-slate-200 pl-3">
                      <span className={diff.action === 'replace' ? 'text-rose-400' : 'text-amber-400'}>
                        ~
                      </span>{' '}
                      {diff.attribute} = <span className="text-rose-400">{diff.fromValue}</span>{' '}
                      <span className="text-slate-400">-&gt;</span>{' '}
                      <span className="text-emerald-400">{diff.toValue}</span>
                      {diff.action === 'replace' && (
                        <span className="text-rose-400 ml-2"># forces replacement</span>
                      )}
                    </div>
                    <div className="mt-1.5 pl-3 font-sans text-[11.5px] text-slate-300">
                      {diff.reason}
                    </div>
                  </div>
                ))}

                <div className="pt-1 border-t border-slate-800 text-slate-200 font-bold">
                  Plan: {replaceCount} to add, {updateCount} to change, {replaceCount} to destroy.
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </InteractiveLab>
  );
}
