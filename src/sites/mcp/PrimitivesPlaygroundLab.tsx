import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  FileText,
  Layers,
  MessageSquare,
  Play,
  ShieldCheck,
  User,
  Wrench,
  XCircle,
} from 'lucide-react';
import { InteractiveLab } from '../../components/LearningBlocks';

type PrimitiveTab = 'tools' | 'resources' | 'prompts';
type RunStage = 'idle' | 'request' | 'validating' | 'complete';

export function PrimitivesPlaygroundLab() {
  const [tab, setTab] = useState<PrimitiveTab>('tools');

  // Tool state
  const [toolName, setToolName] = useState<'query_logs' | 'create_issue'>('query_logs');
  const [serviceArg, setServiceArg] = useState<'checkout-svc' | 'auth-api'>('checkout-svc');
  const [severityArg, setSeverityArg] = useState<'ERROR' | 'WARN'>('ERROR');
  const [issuePriority, setIssuePriority] = useState<'high' | 'normal'>('high');
  const [simulateInvalidArg, setSimulateInvalidArg] = useState(false);

  // Resource state
  const [resourceUri, setResourceUri] = useState<
    'oneuptime://incidents/INC-8492' | 'file://logs/app.log'
  >('oneuptime://incidents/INC-8492');

  // Prompt state
  const [promptName, setPromptName] = useState<'investigate-outage' | 'draft-postmortem'>(
    'investigate-outage',
  );
  const [incidentArg, setIncidentArg] = useState<'INC-8492' | 'INC-8410'>('INC-8492');

  // Execution animation stage
  const [stage, setStage] = useState<RunStage>('complete');
  const [runKey, setRunKey] = useState(1);
  const timersRef = useRef<number[]>([]);

  const clearTimers = () => {
    for (const t of timersRef.current) window.clearTimeout(t);
    timersRef.current = [];
  };

  useEffect(() => {
    return () => clearTimers();
  }, []);

  const triggerRun = () => {
    clearTimers();
    setRunKey((k) => k + 1);
    setStage('request');
    const t1 = window.setTimeout(() => setStage('validating'), 360);
    const t2 = window.setTimeout(() => setStage('complete'), 860);
    timersRef.current = [t1, t2];
  };

  const handleTabChange = (next: PrimitiveTab) => {
    clearTimers();
    setTab(next);
    setSimulateInvalidArg(false);
    setStage('complete');
    setRunKey((k) => k + 1);
  };

  const handleReset = () => {
    clearTimers();
    setTab('tools');
    setToolName('query_logs');
    setServiceArg('checkout-svc');
    setSeverityArg('ERROR');
    setIssuePriority('high');
    setSimulateInvalidArg(false);
    setResourceUri('oneuptime://incidents/INC-8492');
    setPromptName('investigate-outage');
    setIncidentArg('INC-8492');
    setStage('complete');
    setRunKey((k) => k + 1);
  };

  // Compute dynamic JSON-RPC request, schema checks, and response
  const isValidationError = tab === 'tools' && simulateInvalidArg;

  const getRequestJson = (): string => {
    if (tab === 'tools') {
      if (toolName === 'query_logs') {
        return JSON.stringify(
          {
            jsonrpc: '2.0',
            id: 14,
            method: 'tools/call',
            params: {
              name: 'query_logs',
              arguments: {
                service: serviceArg,
                level: simulateInvalidArg ? 500 : severityArg,
                limit: 5,
              },
            },
          },
          null,
          2,
        );
      }
      return JSON.stringify(
        {
          jsonrpc: '2.0',
          id: 15,
          method: 'tools/call',
          params: {
            name: 'create_issue',
            arguments: {
              repo: 'acme/checkout-svc',
              title: 'Pool exhaustion after v2.14.3 deploy',
              priority: simulateInvalidArg ? 'urgent-p0' : issuePriority,
            },
          },
        },
        null,
        2,
      );
    }

    if (tab === 'resources') {
      return JSON.stringify(
        {
          jsonrpc: '2.0',
          id: 21,
          method: 'resources/read',
          params: {
            uri: resourceUri,
          },
        },
        null,
        2,
      );
    }

    return JSON.stringify(
      {
        jsonrpc: '2.0',
        id: 31,
        method: 'prompts/get',
        params: {
          name: promptName,
          arguments: {
            incident_id: incidentArg,
            window: '15m',
          },
        },
      },
      null,
      2,
    );
  };

  const getValidationChecks = (): { label: string; ok: boolean; detail: string }[] => {
    if (tab === 'tools') {
      if (toolName === 'query_logs') {
        return [
          { label: 'tool registered', ok: true, detail: 'query_logs found in tools/list' },
          { label: 'service: string', ok: true, detail: `"${serviceArg}" matches schema` },
          {
            label: 'level: enum["ERROR","WARN","INFO"]',
            ok: !simulateInvalidArg,
            detail: simulateInvalidArg
              ? 'Expected string enum, got number (500)'
              : `"${severityArg}" valid`,
          },
        ];
      }
      return [
        { label: 'tool registered', ok: true, detail: 'create_issue found in tools/list' },
        { label: 'repo & title required', ok: true, detail: 'Non-empty strings verified' },
        {
          label: 'priority: enum["high","normal"]',
          ok: !simulateInvalidArg,
          detail: simulateInvalidArg
            ? '"urgent-p0" is not in allowed enum'
            : `"${issuePriority}" valid`,
        },
      ];
    }

    if (tab === 'resources') {
      const isOneUptime = resourceUri.startsWith('oneuptime://');
      return [
        {
          label: 'URI scheme registered',
          ok: true,
          detail: isOneUptime ? 'oneuptime:// template matched' : 'file:// allowed root matched',
        },
        { label: 'Read-only guarantee', ok: true, detail: 'No side effects (GET semantics)' },
        {
          label: 'MIME type negotiated',
          ok: true,
          detail: isOneUptime ? 'application/json' : 'text/plain',
        },
      ];
    }

    return [
      { label: 'Prompt registered', ok: true, detail: `/${promptName} exported by server` },
      { label: 'Arguments validated', ok: true, detail: `incident_id="${incidentArg}" bound` },
      { label: 'Messages hydrated', ok: true, detail: 'Ready to inject into conversation' },
    ];
  };

  const getResponseJson = (): string => {
    if (isValidationError) {
      return JSON.stringify(
        {
          jsonrpc: '2.0',
          id: toolName === 'query_logs' ? 14 : 15,
          error: {
            code: -32602,
            message:
              toolName === 'query_logs'
                ? 'Invalid params: "level" must be one of ["ERROR", "WARN", "INFO"]'
                : 'Invalid params: "priority" must be one of ["high", "normal"]',
          },
        },
        null,
        2,
      );
    }

    if (tab === 'tools') {
      if (toolName === 'query_logs') {
        const line =
          serviceArg === 'checkout-svc'
            ? `[14:22:08Z] ${severityArg} checkout-svc: PGPoolExhausted waiting=14 active=20/20 trace_id=9f3a81c`
            : `[14:21:44Z] ${severityArg} auth-api: JWKS cache refresh timeout (upstream 504) trace_id=4b1e09d`;
        return JSON.stringify(
          {
            jsonrpc: '2.0',
            id: 14,
            result: {
              isError: false,
              content: [{ type: 'text', text: `${line}\n(matched 48 events in last 10m)` }],
            },
          },
          null,
          2,
        );
      }
      return JSON.stringify(
        {
          jsonrpc: '2.0',
          id: 15,
          result: {
            isError: false,
            content: [
              {
                type: 'text',
                text: `Created issue #4182 in acme/checkout-svc [priority:${issuePriority}] — https://github.com/acme/checkout-svc/issues/4182`,
              },
            ],
          },
        },
        null,
        2,
      );
    }

    if (tab === 'resources') {
      if (resourceUri === 'oneuptime://incidents/INC-8492') {
        return JSON.stringify(
          {
            jsonrpc: '2.0',
            id: 21,
            result: {
              contents: [
                {
                  uri: 'oneuptime://incidents/INC-8492',
                  mimeType: 'application/json',
                  text: '{"id":"INC-8492","severity":"SEV-1","service":"checkout-svc","errorRate":"18.4%","startedAt":"2026-12-07T14:18:00Z"}',
                },
              ],
            },
          },
          null,
          2,
        );
      }
      return JSON.stringify(
        {
          jsonrpc: '2.0',
          id: 21,
          result: {
            contents: [
              {
                uri: 'file://logs/app.log',
                mimeType: 'text/plain',
                text: '14:22:04 INFO  POST /api/checkout 200 42ms\n14:22:07 ERROR POST /api/checkout 500 5003ms PGPoolExhausted',
              },
            ],
          },
        },
        null,
        2,
      );
    }

    const hydratedPrompt =
      promptName === 'investigate-outage'
        ? `Investigate incident ${incidentArg} over the last 15m. 1) Read oneuptime://incidents/${incidentArg}. 2) Correlate OTel error traces with recent deploys. 3) Propose the safest rollback command.`
        : `Write a blameless postmortem for ${incidentArg}. Include timeline, root cause, customer impact, and 3 concrete action items with owners.`;

    return JSON.stringify(
      {
        jsonrpc: '2.0',
        id: 31,
        result: {
          description:
            promptName === 'investigate-outage'
              ? 'Structured SRE root-cause investigation workflow'
              : 'Blameless incident postmortem generator',
          messages: [
            {
              role: 'user',
              content: { type: 'text', text: hydratedPrompt },
            },
          ],
        },
      },
      null,
      2,
    );
  };

  const tabMeta: Record<
    PrimitiveTab,
    {
      label: string;
      controller: string;
      method: string;
      actionLabel: string;
      icon: typeof Wrench;
      controllerIcon: typeof Bot;
      analogy: string;
    }
  > = {
    tools: {
      label: 'Tools',
      controller: 'Model-Controlled',
      method: 'tools/call',
      actionLabel: 'Invoke Tool',
      icon: Wrench,
      controllerIcon: Bot,
      analogy: 'Like POST endpoints — actions & live queries the LLM chooses to invoke.',
    },
    resources: {
      label: 'Resources',
      controller: 'Application-Controlled',
      method: 'resources/read',
      actionLabel: 'Read Resource',
      icon: FileText,
      controllerIcon: Layers,
      analogy: 'Like GET endpoints — read-only URIs the Host attaches as context.',
    },
    prompts: {
      label: 'Prompts',
      controller: 'User-Controlled',
      method: 'prompts/get',
      actionLabel: 'Run Prompt',
      icon: MessageSquare,
      controllerIcon: User,
      analogy: 'Like /slash-commands — reusable workflows the human explicitly triggers.',
    },
  };

  const activeMeta = tabMeta[tab];
  const checks = getValidationChecks();

  return (
    <InteractiveLab
      title="Interactive MCP Primitives Playground"
      subtitle="Switch between Tools, Resources, and Prompts, customize inputs, and trace live JSON-RPC + Schema validation."
      badge="Lab 03 · 3 Primitives"
      onReset={handleReset}
      controls={
        <button
          type="button"
          onClick={triggerRun}
          className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 hover:bg-teal-500 px-3 py-1.5 text-xs font-bold text-white shadow-xs transition cursor-pointer"
        >
          <Play className="h-3.5 w-3.5 fill-current" />
          {activeMeta.actionLabel}
        </button>
      }
    >
      {/* Primitive Selector Tabs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 mb-5">
        {(['tools', 'resources', 'prompts'] as PrimitiveTab[]).map((key) => {
          const item = tabMeta[key];
          const Icon = item.icon;
          const ControllerIcon = item.controllerIcon;
          const active = tab === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => handleTabChange(key)}
              className={`rounded-xl border p-3.5 text-left transition cursor-pointer ${
                active
                  ? 'border-teal-500 bg-teal-500/10 dark:bg-teal-950/40 ring-2 ring-teal-500/20'
                  : 'border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-zinc-300 dark:hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-1">
                <div className="flex items-center gap-2">
                  <Icon
                    className={`h-4 w-4 ${
                      active ? 'text-teal-600 dark:text-teal-400' : 'text-slate-400'
                    }`}
                  />
                  <span className="font-display text-sm font-extrabold text-slate-900 dark:text-white">
                    {item.label}
                  </span>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-zinc-100 dark:bg-slate-800 px-2 py-0.5 font-mono text-[10px] font-semibold text-slate-600 dark:text-slate-300">
                  <ControllerIcon className="h-3 w-3 text-teal-500" />
                  {item.controller}
                </span>
              </div>
              <p className="text-[11.5px] leading-snug text-slate-600 dark:text-slate-400">
                {item.analogy}
              </p>
            </button>
          );
        })}
      </div>

      {/* Interactive Configuration Bar for Selected Primitive */}
      <div className="rounded-xl border border-zinc-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 mb-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {tab === 'tools' && (
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="font-mono text-[11px] font-bold uppercase text-slate-400">
                Tool:
              </span>
              {(['query_logs', 'create_issue'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => {
                    setToolName(t);
                    triggerRun();
                  }}
                  className={`rounded-lg border px-2.5 py-1 font-mono text-xs font-semibold transition cursor-pointer ${
                    toolName === t
                      ? 'border-teal-500 bg-teal-500/12 text-teal-700 dark:text-teal-300'
                      : 'border-zinc-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {t}
                </button>
              ))}

              {toolName === 'query_logs' ? (
                <>
                  <select
                    value={serviceArg}
                    onChange={(e) => {
                      setServiceArg(e.target.value as 'checkout-svc' | 'auth-api');
                      triggerRun();
                    }}
                    aria-label="Service name"
                    className="rounded-lg border border-zinc-200 dark:border-slate-700 bg-zinc-50 dark:bg-slate-800 px-2.5 py-1 font-mono text-xs text-slate-800 dark:text-slate-200"
                  >
                    <option value="checkout-svc">service: checkout-svc</option>
                    <option value="auth-api">service: auth-api</option>
                  </select>
                  <select
                    value={severityArg}
                    onChange={(e) => {
                      setSeverityArg(e.target.value as 'ERROR' | 'WARN');
                      triggerRun();
                    }}
                    aria-label="Log severity"
                    className="rounded-lg border border-zinc-200 dark:border-slate-700 bg-zinc-50 dark:bg-slate-800 px-2.5 py-1 font-mono text-xs text-slate-800 dark:text-slate-200"
                  >
                    <option value="ERROR">level: ERROR</option>
                    <option value="WARN">level: WARN</option>
                  </select>
                </>
              ) : (
                <select
                  value={issuePriority}
                  onChange={(e) => {
                    setIssuePriority(e.target.value as 'high' | 'normal');
                    triggerRun();
                  }}
                  aria-label="Issue priority"
                  className="rounded-lg border border-zinc-200 dark:border-slate-700 bg-zinc-50 dark:bg-slate-800 px-2.5 py-1 font-mono text-xs text-slate-800 dark:text-slate-200"
                >
                  <option value="high">priority: high</option>
                  <option value="normal">priority: normal</option>
                </select>
              )}

              <label className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-xs font-medium text-amber-800 dark:text-amber-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={simulateInvalidArg}
                  onChange={(e) => {
                    setSimulateInvalidArg(e.target.checked);
                    triggerRun();
                  }}
                  className="accent-amber-600"
                />
                Test bad argument type
              </label>
            </div>
          )}

          {tab === 'resources' && (
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="font-mono text-[11px] font-bold uppercase text-slate-400">
                Resource URI:
              </span>
              {(['oneuptime://incidents/INC-8492', 'file://logs/app.log'] as const).map((uri) => (
                <button
                  key={uri}
                  type="button"
                  onClick={() => {
                    setResourceUri(uri);
                    triggerRun();
                  }}
                  className={`rounded-lg border px-2.5 py-1 font-mono text-xs font-semibold transition cursor-pointer ${
                    resourceUri === uri
                      ? 'border-teal-500 bg-teal-500/12 text-teal-700 dark:text-teal-300'
                      : 'border-zinc-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {uri}
                </button>
              ))}
            </div>
          )}

          {tab === 'prompts' && (
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="font-mono text-[11px] font-bold uppercase text-slate-400">
                Slash Prompt:
              </span>
              {(['investigate-outage', 'draft-postmortem'] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => {
                    setPromptName(p);
                    triggerRun();
                  }}
                  className={`rounded-lg border px-2.5 py-1 font-mono text-xs font-semibold transition cursor-pointer ${
                    promptName === p
                      ? 'border-teal-500 bg-teal-500/12 text-teal-700 dark:text-teal-300'
                      : 'border-zinc-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  /{p}
                </button>
              ))}
              <select
                value={incidentArg}
                onChange={(e) => {
                  setIncidentArg(e.target.value as 'INC-8492' | 'INC-8410');
                  triggerRun();
                }}
                aria-label="Incident ID"
                className="rounded-lg border border-zinc-200 dark:border-slate-700 bg-zinc-50 dark:bg-slate-800 px-2.5 py-1 font-mono text-xs text-slate-800 dark:text-slate-200"
              >
                <option value="INC-8492">incident_id: INC-8492</option>
                <option value="INC-8410">incident_id: INC-8410</option>
              </select>
            </div>
          )}

          <button
            type="button"
            onClick={triggerRun}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 dark:bg-teal-500 px-3 py-1.5 text-xs font-bold text-white dark:text-slate-950 hover:opacity-90 transition cursor-pointer"
          >
            <Play className="h-3 w-3 fill-current" />
            {activeMeta.actionLabel}
          </button>
        </div>
      </div>

      {/* 3-Stage Animated Pipeline: Request -> Schema Validation -> Formatted Response */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-stretch">
        {/* Stage 1: JSON-RPC Request */}
        <motion.div
          key={`req-${runKey}`}
          initial={{ opacity: 0.7, scale: 0.99 }}
          animate={{ opacity: 1, scale: 1 }}
          className={`lg:col-span-4 flex flex-col rounded-xl border overflow-hidden bg-[#0d1117] transition ${
            stage === 'request'
              ? 'border-teal-400 ring-2 ring-teal-500/30'
              : 'border-slate-800'
          }`}
        >
          <div className="flex items-center justify-between border-b border-slate-800 bg-slate-900/90 px-3 py-2">
            <span className="font-mono text-[10.5px] font-bold text-teal-400">
              1. {activeMeta.method}
            </span>
            <span className="font-mono text-[10px] text-slate-400">Request</span>
          </div>
          <pre className="flex-1 overflow-x-auto p-3 font-mono text-[11px] leading-relaxed text-slate-200">
            <code>{getRequestJson()}</code>
          </pre>
        </motion.div>

        {/* Stage 2: Schema & Contract Validation */}
        <div
          className={`lg:col-span-3 flex flex-col justify-between rounded-xl border p-3.5 bg-white dark:bg-slate-900 transition ${
            stage === 'validating'
              ? 'border-teal-500 ring-2 ring-teal-500/25'
              : isValidationError && stage === 'complete'
                ? 'border-rose-500/60 bg-rose-50/40 dark:bg-rose-950/20'
                : 'border-zinc-200 dark:border-slate-800'
          }`}
        >
          <div>
            <div className="flex items-center gap-1.5 mb-3">
              {isValidationError && stage === 'complete' ? (
                <AlertTriangle className="h-4 w-4 text-rose-500" />
              ) : (
                <ShieldCheck className="h-4 w-4 text-teal-500" />
              )}
              <span className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                2. Schema Check
              </span>
            </div>

            <div className="space-y-2.5">
              {checks.map((chk, idx) => {
                const revealed = stage === 'validating' || stage === 'complete';
                return (
                  <motion.div
                    key={`${tab}-${chk.label}-${runKey}`}
                    initial={{ opacity: 0, x: -6 }}
                    animate={{ opacity: revealed ? 1 : 0.35, x: 0 }}
                    transition={{ delay: idx * 0.08 }}
                    className={`rounded-lg border p-2 ${
                      !revealed
                        ? 'border-zinc-200 dark:border-slate-800 bg-zinc-50 dark:bg-slate-950/50'
                        : chk.ok
                          ? 'border-emerald-500/25 bg-emerald-500/8'
                          : 'border-rose-500/35 bg-rose-500/10'
                    }`}
                  >
                    <div className="flex items-center gap-1.5">
                      {chk.ok ? (
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
                      ) : (
                        <XCircle className="h-3.5 w-3.5 shrink-0 text-rose-500" />
                      )}
                      <span className="font-mono text-[10.5px] font-bold text-slate-800 dark:text-slate-100 truncate">
                        {chk.label}
                      </span>
                    </div>
                    <p className="mt-0.5 pl-5 text-[10.5px] leading-snug text-slate-500 dark:text-slate-400">
                      {chk.detail}
                    </p>
                  </motion.div>
                );
              })}
            </div>
          </div>

          <div className="mt-3 pt-2.5 border-t border-zinc-200/80 dark:border-slate-800 font-mono text-[10.5px] text-slate-500 dark:text-slate-400">
            {stage === 'request'
              ? 'Sending frame...'
              : stage === 'validating'
                ? 'Validating JSON Schema...'
                : isValidationError
                  ? 'Rejected: -32602 Invalid params'
                  : 'Passed → Dispatching handler'}
          </div>
        </div>

        {/* Stage 3: Formatted Response */}
        <AnimatePresence mode="wait">
          <motion.div
            key={`res-${tab}-${runKey}-${stage === 'complete' ? 'done' : 'wait'}`}
            initial={{ opacity: 0.45 }}
            animate={{ opacity: stage === 'complete' ? 1 : 0.45 }}
            transition={{ duration: 0.22 }}
            className={`lg:col-span-5 flex flex-col rounded-xl border overflow-hidden ${
              isValidationError && stage === 'complete'
                ? 'border-rose-600/60 bg-[#170c10]'
                : 'border-emerald-900/60 bg-[#0b1314]'
            }`}
          >
            <div
              className={`flex items-center justify-between border-b px-3 py-2 ${
                isValidationError && stage === 'complete'
                  ? 'border-rose-900/60 bg-rose-950/50'
                  : 'border-emerald-900/50 bg-emerald-950/40'
              }`}
            >
              <span
                className={`font-mono text-[10.5px] font-bold ${
                  isValidationError && stage === 'complete'
                    ? 'text-rose-400'
                    : 'text-emerald-400'
                }`}
              >
                3. {isValidationError ? 'JSON-RPC Error' : 'Structured Response'}
              </span>
              <span className="font-mono text-[10px] text-slate-400">
                {stage === 'complete' ? (isValidationError ? 'Blocked' : '200 OK') : 'Waiting...'}
              </span>
            </div>
            <pre className="flex-1 overflow-x-auto p-3 font-mono text-[11px] leading-relaxed text-slate-200">
              <code>{getResponseJson()}</code>
            </pre>
          </motion.div>
        </AnimatePresence>
      </div>
    </InteractiveLab>
  );
}
