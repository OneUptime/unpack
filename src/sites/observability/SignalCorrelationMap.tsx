import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  ArrowRight,
  Bell,
  Cpu,
  FileJson,
  GitBranch,
  Link2,
  MonitorSmartphone,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { InteractiveLab } from '../../components/LearningBlocks';

type EntryPointId = 'slo_alert' | 'rum_user' | 'exception' | 'cpu_spike';

interface CorrelationJourney {
  id: EntryPointId;
  label: string;
  startSignal: string;
  swivelMinutes: number;
  unifiedSeconds: number;
  steps: {
    signal: string;
    icon: typeof Activity;
    joinKey: string;
    finding: string;
  }[];
  summary: string;
}

const JOURNEYS: Record<EntryPointId, CorrelationJourney> = {
  slo_alert: {
    id: 'slo_alert',
    label: 'SLO Burn Alert Fires',
    startSignal: 'Metrics + SLO',
    swivelMinutes: 28,
    unifiedSeconds: 22,
    steps: [
      {
        signal: 'SLO Alert',
        icon: Bell,
        joinKey: 'service=checkout, slo=99.9%',
        finding: 'Burn rate 18× on POST /checkout',
      },
      {
        signal: 'Metric Exemplar',
        icon: Activity,
        joinKey: 'exemplar.trace_id=9a4e…f3e1',
        finding: '1-click jump from p99 histogram spike straight to failing trace',
      },
      {
        signal: 'Distributed Trace',
        icon: GitBranch,
        joinKey: 'span_id=sp_04, db.system=pg',
        finding: 'Isolates 2.1s wait on report-worker / Postgres lock',
      },
      {
        signal: 'Logs + Incident',
        icon: ShieldAlert,
        joinKey: 'deployment.version=v4.14.2',
        finding: 'Auto-attaches offending deploy + updates public Status Page',
      },
    ],
    summary:
      'Instead of copying timestamps between Datadog, Splunk, Jaeger, and PagerDuty, an Exemplar bridges Metrics directly to the exact Trace, Logs, and Incident timeline.',
  },
  rum_user: {
    id: 'rum_user',
    label: 'Customer Reports Frozen Checkout',
    startSignal: 'RUM Session',
    swivelMinutes: 35,
    unifiedSeconds: 18,
    steps: [
      {
        signal: 'RUM Session',
        icon: MonitorSmartphone,
        joinKey: 'traceparent header (W3C)',
        finding: 'iOS Safari INP 640ms + rage clicks on "Pay Now"',
      },
      {
        signal: 'Backend Trace',
        icon: GitBranch,
        joinKey: 'trace_id=7f9c…a42b',
        finding: 'Browser XHR connects straight into API gateway & promo service',
      },
      {
        signal: 'Wide-Event Log',
        icon: FileJson,
        joinKey: 'locale=de-DE, promo=SPRING25',
        finding: 'DecimalParseError on European comma decimal format',
      },
      {
        signal: 'Incident + Fix',
        icon: ShieldAlert,
        joinKey: 'git.commit=a83c19f',
        finding: 'Exact offending commit linked; rollback triggered in 1 click',
      },
    ],
    summary:
      'Because the browser injects a standard W3C traceparent HTTP header, frontend RUM clicks stitch seamlessly into backend microservices and database logs.',
  },
  exception: {
    id: 'exception',
    label: 'New Exception Spike',
    startSignal: 'Exception Tracker',
    swivelMinutes: 22,
    unifiedSeconds: 15,
    steps: [
      {
        signal: 'Exception Group',
        icon: ShieldAlert,
        joinKey: 'exception.fingerprint + release',
        finding: 'ExportTimeoutError jumped from 0 → 142 events after v4.14.2',
      },
      {
        signal: 'CPU Flamegraph',
        icon: Cpu,
        joinKey: 'span_id=sp_04 → prof_4481',
        finding: 'eBPF profile highlights regexFormat() burning 61% CPU',
      },
      {
        signal: 'Structured Logs',
        icon: FileJson,
        joinKey: 'trace_id=9a4e…f3e1',
        finding: 'Reveals exact input payload shape triggering backtracking',
      },
      {
        signal: 'On-Call + PR',
        icon: Bell,
        joinKey: 'owner=team-reporting',
        finding: 'Routes to owning team with reproduction payload attached',
      },
    ],
    summary:
      'Exception tracking inside a unified observability platform connects stack frames to live CPU flamegraphs and the exact input context in logs.',
  },
  cpu_spike: {
    id: 'cpu_spike',
    label: 'Cluster CPU Saturation',
    startSignal: 'Infra Metrics (USE)',
    swivelMinutes: 31,
    unifiedSeconds: 20,
    steps: [
      {
        signal: 'Host / Pod USE',
        icon: Activity,
        joinKey: 'k8s.pod.name=worker-7f9b',
        finding: 'CPU Util 94%, Run-Queue Saturation climbing on 3 worker pods',
      },
      {
        signal: 'eBPF Profiler',
        icon: Cpu,
        joinKey: 'host.id + process.pid',
        finding: 'Pinpoints v8::RegExpBacktrack() eating 53% of fleet CPU',
      },
      {
        signal: 'Top Traces',
        icon: GitBranch,
        joinKey: 'service=report-worker',
        finding: 'Matches traffic surge from tenant=acme-enterprise exports',
      },
      {
        signal: 'Mitigation',
        icon: ShieldAlert,
        joinKey: 'incident_id=INC-409',
        finding: 'Rate-limits runaway tenant & ships linear regex fix',
      },
    ],
    summary:
      'Shared OpenTelemetry Resource Attributes (k8s.pod.name, host.id, service.version) bind low-level kernel CPU profiles to high-level business tenants.',
  },
};

export function SignalCorrelationMap() {
  const [selected, setSelected] = useState<EntryPointId>('slo_alert');
  const [viewMode, setViewMode] = useState<'unified' | 'fragmented'>('unified');

  const journey = JOURNEYS[selected];

  return (
    <InteractiveLab
      title="Unified Signal Correlation Blueprint (1 Platform vs 6 Fragmented Tools)"
      subtitle="Pick any starting symptom to watch shared OpenTelemetry keys stitch every signal into a 1-click root-cause chain."
      badge="Interactive Blueprint"
      controls={
        <div className="inline-flex rounded-lg border border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-0.5">
          <button
            type="button"
            onClick={() => setViewMode('unified')}
            className={`rounded-md px-2.5 py-1 text-xs font-semibold transition cursor-pointer ${
              viewMode === 'unified'
                ? 'bg-violet-600 text-white'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Unified Platform
          </button>
          <button
            type="button"
            onClick={() => setViewMode('fragmented')}
            className={`rounded-md px-2.5 py-1 text-xs font-semibold transition cursor-pointer ${
              viewMode === 'fragmented'
                ? 'bg-rose-600 text-white'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            6 Fragmented Tools
          </button>
        </div>
      }
    >
      {/* Entry Symptom Pills */}
      <div className="flex flex-wrap gap-2 mb-5">
        {(Object.keys(JOURNEYS) as EntryPointId[]).map((id) => {
          const item = JOURNEYS[id];
          const active = selected === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setSelected(id)}
              className={`rounded-xl border px-3 py-2 text-xs font-bold transition cursor-pointer ${
                active
                  ? 'border-violet-600 bg-violet-600 text-white shadow-xs'
                  : 'border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-300 hover:border-violet-400'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Animated Correlation Flow Chain */}
      <AnimatePresence mode="wait">
        <motion.div
          key={`${selected}-${viewMode}`}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.2 }}
          className="space-y-4"
        >
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            {journey.steps.map((step, idx) => {
              const Icon = step.icon;
              return (
                <div key={step.signal} className="relative flex flex-col">
                  <motion.div
                    initial={{ opacity: 0, scale: 0.96 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: idx * 0.07 }}
                    className={`flex-1 rounded-xl border p-3.5 ${
                      viewMode === 'unified'
                        ? 'border-violet-300/80 dark:border-violet-800/70 bg-white dark:bg-slate-950'
                        : 'border-rose-300/70 dark:border-rose-900/60 bg-rose-50/40 dark:bg-rose-950/20 border-dashed'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span
                        className={`inline-flex h-7 w-7 items-center justify-center rounded-lg ${
                          viewMode === 'unified'
                            ? 'bg-violet-500/15 text-violet-700 dark:text-violet-300'
                            : 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                      </span>
                      <span className="font-mono text-[10px] font-bold text-slate-400">
                        STEP 0{idx + 1}
                      </span>
                    </div>

                    <div className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white mb-1">
                      {step.signal}
                    </div>

                    <div
                      className={`mb-2 inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold break-all ${
                        viewMode === 'unified'
                          ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300'
                          : 'bg-rose-500/12 text-rose-700 dark:text-rose-300'
                      }`}
                    >
                      <Link2 className="h-2.5 w-2.5 shrink-0" />
                      {viewMode === 'unified'
                        ? step.joinKey
                        : `Manual copy-paste (${idx + 1}st SaaS tab)`}
                    </div>

                    <p className="text-[11.5px] leading-relaxed text-slate-600 dark:text-slate-400">
                      {step.finding}
                    </p>
                  </motion.div>

                  {idx < journey.steps.length - 1 && (
                    <div className="hidden md:flex absolute -right-2.5 top-1/2 -translate-y-1/2 z-10 h-5 w-5 items-center justify-center rounded-full bg-white dark:bg-slate-900 border border-zinc-200 dark:border-slate-700 text-violet-600 dark:text-violet-400 shadow-xs">
                      <ArrowRight className="h-3 w-3" />
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Time-to-Root-Cause Comparison Strip */}
          <div
            className={`rounded-xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
              viewMode === 'unified'
                ? 'border-emerald-300/80 dark:border-emerald-800/70 bg-emerald-50/70 dark:bg-emerald-950/30'
                : 'border-rose-300/80 dark:border-rose-800/70 bg-rose-50/75 dark:bg-rose-950/30'
            }`}
          >
            <div className="flex items-start gap-2.5 text-xs sm:text-sm">
              <Sparkles
                className={`h-4 w-4 shrink-0 mt-0.5 ${
                  viewMode === 'unified'
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-rose-600 dark:text-rose-400'
                }`}
              />
              <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                {viewMode === 'unified' ? (
                  <>
                    <strong className="text-slate-900 dark:text-white">Unified Correlation: </strong>
                    {journey.summary}
                  </>
                ) : (
                  <>
                    <strong className="text-slate-900 dark:text-white">
                      Swivel-Chair Tax:{' '}
                    </strong>
                    Engineers lose precious incident minutes logging into 6 separate vendors,
                    matching mismatched timezones, re-typing trace IDs, and paying 6 overlapping
                    SaaS bills.
                  </>
                )}
              </p>
            </div>
            <div className="shrink-0 rounded-xl bg-white dark:bg-slate-950 border border-zinc-200 dark:border-slate-800 px-3.5 py-2 text-center">
              <div className="text-[10px] font-mono uppercase text-slate-400">
                Time to Root Cause
              </div>
              <div
                className={`font-mono text-lg font-extrabold ${
                  viewMode === 'unified'
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-rose-600 dark:text-rose-400'
                }`}
              >
                {viewMode === 'unified'
                  ? `~${journey.unifiedSeconds} sec`
                  : `~${journey.swivelMinutes} min`}
              </div>
            </div>
          </div>
        </motion.div>
      </AnimatePresence>
    </InteractiveLab>
  );
}
