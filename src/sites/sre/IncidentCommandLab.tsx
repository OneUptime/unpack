import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertOctagon,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileText,
  Globe,
  HeartHandshake,
  MessageSquare,
  Pause,
  Play,
  Radio,
  RotateCcw,
  ShieldAlert,
  Terminal,
  Users,
} from 'lucide-react';
import { InteractiveLab } from '../../components/LearningBlocks';

type CommsChoice = 'post-early' | 'wait';
type MitigationChoice = 'rollback' | 'debug-live';

interface StageDef {
  id: string;
  baseTime: string;
  lateTime?: string;
  title: string;
  shortLabel: string;
  phase: string;
  activeRoles: ('IC' | 'Ops' | 'Comms' | 'Scribe')[];
  decisionKey?: 'comms' | 'mitigation';
}

const STAGES: StageDef[] = [
  {
    id: 'detect',
    baseTime: '00:00',
    title: 'Detect: Multi-Window Burn-Rate Alert Fires',
    shortLabel: 'Detect',
    phase: 'Detection',
    activeRoles: [],
  },
  {
    id: 'page',
    baseTime: '00:02',
    title: 'Page On-Call: Primary SRE Acknowledges in 45s',
    shortLabel: 'Page',
    phase: 'Response',
    activeRoles: ['IC'],
  },
  {
    id: 'declare',
    baseTime: '00:04',
    title: 'Declare SEV-1 & Status Page Communication Call',
    shortLabel: 'SEV-1 & Comms',
    phase: 'Command',
    activeRoles: ['IC', 'Comms', 'Scribe'],
    decisionKey: 'comms',
  },
  {
    id: 'triage',
    baseTime: '00:08',
    title: 'Triage & Correlate: Traces Point to Deploy v2.14.3',
    shortLabel: 'Triage',
    phase: 'Diagnosis',
    activeRoles: ['IC', 'Ops', 'Comms', 'Scribe'],
  },
  {
    id: 'mitigate',
    baseTime: '00:13',
    title: 'Mitigation Call: Restore Service First vs Debug Live',
    shortLabel: 'Mitigate',
    phase: 'Mitigation',
    activeRoles: ['IC', 'Ops', 'Comms', 'Scribe'],
    decisionKey: 'mitigation',
  },
  {
    id: 'verify',
    baseTime: '00:18',
    lateTime: '00:42',
    title: 'Verify Recovery & Resolve Public Status Page',
    shortLabel: 'Verify',
    phase: 'Recovery',
    activeRoles: ['IC', 'Ops', 'Comms', 'Scribe'],
  },
  {
    id: 'postmortem',
    baseTime: 'Next Day',
    title: 'Blameless Postmortem & Guardrail Action Items',
    shortLabel: 'Postmortem',
    phase: 'Learning',
    activeRoles: ['IC', 'Ops', 'Comms', 'Scribe'],
  },
];

const ROLE_META: Record<
  'IC' | 'Ops' | 'Comms' | 'Scribe',
  { name: string; desc: string; color: string }
> = {
  IC: {
    name: 'Incident Commander',
    desc: 'Coordinates roles & calls decisions; never gets buried in SSH.',
    color: 'border-rose-400/60 bg-rose-500/12 text-rose-700 dark:text-rose-300',
  },
  Ops: {
    name: 'Ops Lead',
    desc: 'Inspects dashboards/traces and executes rollbacks safely.',
    color: 'border-sky-400/60 bg-sky-500/12 text-sky-700 dark:text-sky-300',
  },
  Comms: {
    name: 'Comms Lead',
    desc: 'Posts clear Status Page & stakeholder updates every 15m.',
    color: 'border-amber-400/60 bg-amber-500/12 text-amber-700 dark:text-amber-300',
  },
  Scribe: {
    name: 'Scribe',
    desc: 'Logs timestamps, graphs, and decisions for tomorrow’s postmortem.',
    color: 'border-violet-400/60 bg-violet-500/12 text-violet-700 dark:text-violet-300',
  },
};

export function IncidentCommandLab() {
  const [step, setStep] = useState<number>(0);
  const [playing, setPlaying] = useState<boolean>(false);
  const [commsChoice, setCommsChoice] = useState<CommsChoice>('post-early');
  const [mitigationChoice, setMitigationChoice] = useState<MitigationChoice>('rollback');

  useEffect(() => {
    if (!playing) return;
    if (step >= STAGES.length - 1) {
      setPlaying(false);
      return;
    }
    const id = window.setTimeout(() => {
      setStep((s) => Math.min(STAGES.length - 1, s + 1));
    }, 2800);
    return () => window.clearTimeout(id);
  }, [playing, step]);

  const currentStage = STAGES[step];

  // Calculate live metrics based on current step + tactical choices
  const elapsedMinutes = (() => {
    if (step === 0) return 0;
    if (step === 1) return 2;
    if (step === 2) return 4;
    if (step === 3) return 8;
    if (step === 4) return mitigationChoice === 'rollback' ? 13 : 29;
    return mitigationChoice === 'rollback' ? 18 : 42;
  })();

  const trustScore = (() => {
    let score = 92;
    if (step >= 1) score -= 4; // outage starts
    if (step >= 2) {
      score += commsChoice === 'post-early' ? 5 : -24;
    }
    if (step >= 4) {
      score += mitigationChoice === 'rollback' ? 1 : -16;
    }
    if (step >= 5) {
      score += commsChoice === 'post-early' ? 4 : -4;
    }
    if (step >= 6) {
      score += 2; // transparent postmortem rebuilds trust
    }
    return Math.max(20, Math.min(99, score));
  })();

  const errorBudgetBurnedMin = step === 0 ? 0.5 : Math.min(elapsedMinutes, 42);
  const statusPageState = (() => {
    if (step < 2) {
      return {
        tone: 'emerald' as const,
        label: 'All Systems Operational (Outage Not Yet Posted)',
        detail: 'Status page has not been updated yet.',
      };
    }
    if (step >= 2 && step < 5) {
      if (commsChoice === 'wait') {
        return {
          tone: 'amber' as const,
          label: 'SILENT — Showing "All Systems Operational" During Outage!',
          detail: 'Customers see errors while Status Page says green → 420 angry support tickets!',
        };
      }
      return {
        tone: 'rose' as const,
        label: 'Investigating — Checkout API Elevated Errors (SEV-1)',
        detail:
          step >= 4
            ? 'Update 00:13: Root deploy identified; executing rollback to v2.14.2 now.'
            : 'Update 00:04: We are investigating elevated 5xx errors on checkout. Next update in 15m.',
      };
    }
    return {
      tone: 'emerald' as const,
      label: 'Resolved — Checkout Fully Operational',
      detail:
        mitigationChoice === 'rollback'
          ? 'Mitigated at 00:18 via rollback to v2.14.2. Full blameless postmortem scheduled.'
          : 'Mitigated at 00:42 after extended live patch. Error budget exceeded for the month.',
    };
  })();

  const stageDetail = (() => {
    switch (currentStage.id) {
      case 'detect':
        return {
          summary:
            'Burn-rate alert fires: Checkout API HTTP 500 rate jumped to 12.4% (124× burn rate on 99.9% SLO). Synthetic probe from US-East confirms checkout failures.',
          warRoom: [
            '[00:00] ALERT-BOT: 🔥 [P1] Checkout SLO Fast Burn (14.4× · 1h/5m) — 12.4% 5xx',
            '[00:01] ALERT-BOT: Auto-created incident #INC-4821 and channel #inc-4821-checkout',
          ],
        };
      case 'page':
        return {
          summary:
            'Primary on-call SRE receives push + SMS + phone call via escalation policy, acknowledges within 45 seconds, and joins the incident bridge as initial Incident Commander.',
          warRoom: [
            '[00:02] @maya (IC): ACKed page. Confirming checkout 500 spike in Grafana/OneUptime.',
            '[00:02] @maya (IC): Impact is real — ~1 in 8 customer checkouts failing.',
          ],
        };
      case 'declare':
        return {
          summary:
            commsChoice === 'post-early'
              ? 'Great call! IC declares SEV-1, delegates Comms Lead & Scribe, and posts an immediate "Investigating" banner. Support queues drop by 70% because customers feel informed.'
              : 'Risky call! Waiting to post a Status Page update while checkout fails leaves customers in the dark — Twitter mentions and support tickets flood your team and distract engineers.',
          warRoom:
            commsChoice === 'post-early'
              ? [
                  '[00:04] @maya (IC): Declaring SEV-1. @liam = Comms Lead, @zoe = Scribe.',
                  '[00:04] @liam (Comms): Posted "Investigating Checkout Errors" to status.acme.dev ✓',
                  '[00:05] @support: Thanks! Inbound ticket spike flattened immediately.',
                ]
              : [
                  '[00:04] @maya (IC): Declaring SEV-1. Holding Status Page update until root cause is confirmed.',
                  '[00:06] @support: 🚨 400+ tickets asking "Is checkout down? Your status page says green!"',
                  '[00:07] @vp-sales: Getting pinged by enterprise customers — what do I tell them?!',
                ],
        };
      case 'triage':
        return {
          summary:
            'Ops Lead correlates deployment markers against OpenTelemetry traces: deploy v2.14.3 landed 11 minutes ago and introduced a missing DB index causing Postgres connection pool exhaustion.',
          warRoom: [
            '[00:08] @devon (Ops): Trace waterfall shows POST /checkout stalling 30s waiting on pg_pool.',
            '[00:10] @devon (Ops): Correlated with release v2.14.3 deployed at -00:11 (PR #1904).',
            '[00:11] @zoe (Scribe): Logged trace ID & deploy diff into incident timeline.',
          ],
        };
      case 'mitigate':
        return {
          summary:
            mitigationChoice === 'rollback'
              ? 'Textbook SRE move! Mitigate first, debug later. Ops triggers an immediate rollback to v2.14.2. Connection pool drains within 90 seconds and checkout 500s plunge to 0.01%.'
              : 'Costly mistake! Trying to write a live SQL index / hotfix under SEV-1 pressure triggers table locks and extends customer pain by +24 minutes — blowing your monthly error budget!',
          warRoom:
            mitigationChoice === 'rollback'
              ? [
                  '[00:13] @maya (IC): Decision: Roll back checkout-api to v2.14.2 immediately. Do NOT hot-patch prod.',
                  '[00:14] @devon (Ops): Running `kubectl rollout undo deploy/checkout-api`...',
                  '[00:16] @devon (Ops): v2.14.2 pods Ready. Postgres active connections dropped 100% → 18%.',
                ]
              : [
                  '[00:13] @maya (IC): Trying to run CREATE INDEX live in production to avoid rollback...',
                  '[00:21] @devon (Ops): Uh oh — non-concurrent index locked the orders table! 500s jumped to 85%!',
                  '[00:34] @maya (IC): Aborting live fix — rolling back to v2.14.2 now (+24m added to MTTR).',
                ],
        };
      case 'verify':
        return {
          summary:
            mitigationChoice === 'rollback'
              ? '5 minutes of clean telemetry: 5m burn rate is 0×, p99 latency back to 110ms. Comms Lead marks Status Page "Resolved". Final MTTR: 18 minutes!'
              : 'Service finally stabilized at 00:42 after aborting the live fix and rolling back. Monthly 99.95% error budget (21.9m) is completely exhausted → Deploy Freeze triggered!',
          warRoom:
            mitigationChoice === 'rollback'
              ? [
                  '[00:18] @devon (Ops): Error rate < 0.01% for 5 consecutive minutes. SLO burn stopped.',
                  '[00:18] @liam (Comms): Status Page updated to "Resolved". Incident #INC-4821 closed.',
                ]
              : [
                  '[00:42] @devon (Ops): Checkout recovered after delayed rollback. MTTR = 42 min.',
                  '[00:42] SLO-BOT: ⛔ 99.95% Error Budget EXHAUSTED (42m > 21.9m). Feature freeze enabled.',
                ],
        };
      default:
        return {
          summary:
            'The team holds a 45-minute Blameless Postmortem using the Scribe’s timeline. Nobody blames PR #1904’s author — instead they add a CI migration linter and automated 5% canary rollback.',
          warRoom: [
            '[Day+1 10:00] @zoe (Scribe): Exported #inc-4821 timeline directly into Postmortem doc.',
            '[Day+1 10:40] Action Item P0: Add automated canary gate (auto-rollback if 5xx > 1%) — Owner: Platform.',
            '[Day+1 10:42] Action Item P1: Add SQL EXPLAIN check in CI against prod-like table stats — Owner: Checkout.',
          ],
        };
    }
  })();

  const handleReset = () => {
    setStep(0);
    setPlaying(false);
    setCommsChoice('post-early');
    setMitigationChoice('rollback');
  };

  return (
    <InteractiveLab
      title="P1 Incident Response & Command Simulator"
      subtitle="Walk through a live checkout outage, assign IC roles, and make real tactical calls under pressure to see their impact on MTTR and customer trust."
      badge="Lab 3 · Incident Command"
      onReset={handleReset}
      controls={
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setPlaying(false);
              setStep((s) => Math.max(0, s - 1));
            }}
            disabled={step === 0}
            aria-label="Previous step"
            className="rounded-lg border border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-1.5 text-slate-600 dark:text-slate-300 hover:bg-zinc-100 dark:hover:bg-slate-700 disabled:opacity-40 cursor-pointer"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              if (step >= STAGES.length - 1) setStep(0);
              setPlaying((p) => !p);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-rose-700 transition cursor-pointer"
          >
            {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {playing ? 'Pause' : step >= STAGES.length - 1 ? 'Replay' : 'Auto-Play'}
          </button>
          <button
            type="button"
            onClick={() => {
              setPlaying(false);
              setStep((s) => Math.min(STAGES.length - 1, s + 1));
            }}
            disabled={step >= STAGES.length - 1}
            aria-label="Next step"
            className="rounded-lg border border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-1.5 text-slate-600 dark:text-slate-300 hover:bg-zinc-100 dark:hover:bg-slate-700 disabled:opacity-40 cursor-pointer"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      }
    >
      {/* Top Timeline Stepper */}
      <div className="overflow-x-auto pb-2">
        <div className="flex items-center justify-between gap-1.5 min-w-[600px]">
          {STAGES.map((st, idx) => {
            const reached = idx <= step;
            const isCurrent = idx === step;
            const displayTime =
              st.lateTime && mitigationChoice === 'debug-live' ? st.lateTime : st.baseTime;
            return (
              <button
                key={st.id}
                type="button"
                onClick={() => {
                  setPlaying(false);
                  setStep(idx);
                }}
                className={`flex-1 rounded-xl border px-2 py-2 text-left transition cursor-pointer ${
                  isCurrent
                    ? 'border-rose-500 bg-rose-500/12 ring-2 ring-rose-500/20'
                    : reached
                      ? 'border-emerald-500/40 bg-emerald-500/6 dark:bg-emerald-950/20'
                      : 'border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 opacity-70 hover:opacity-100'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span
                    className={`font-mono text-[10px] font-bold ${
                      isCurrent
                        ? 'text-rose-600 dark:text-rose-400'
                        : reached
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-slate-400'
                    }`}
                  >
                    {displayTime}
                  </span>
                  {st.decisionKey && (
                    <span className="h-2 w-2 rounded-full bg-amber-500" title="Tactical Decision" />
                  )}
                </div>
                <div className="mt-0.5 text-[11px] font-bold text-slate-900 dark:text-white truncate">
                  {st.shortLabel}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Live KPI Scoreboard */}
      <div className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-xl border border-zinc-200/90 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-3 flex items-center justify-between">
          <div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1">
              <Clock className="h-3.5 w-3.5 text-rose-500" />
              Elapsed / Projected MTTR
            </div>
            <div className="mt-0.5 font-mono text-xl font-extrabold text-slate-900 dark:text-white">
              {elapsedMinutes} min
              {step >= 5 && (
                <span
                  className={`ml-2 text-xs font-bold ${
                    mitigationChoice === 'rollback'
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-rose-600 dark:text-rose-400'
                  }`}
                >
                  {mitigationChoice === 'rollback' ? 'Fast Recovery' : '+24m Penalty'}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-zinc-200/90 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-3">
          <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
            <span className="flex items-center gap-1">
              <HeartHandshake className="h-3.5 w-3.5 text-emerald-500" />
              Customer Trust
            </span>
            <span className="font-mono font-extrabold text-slate-900 dark:text-white">
              {trustScore}%
            </span>
          </div>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-slate-800">
            <motion.div
              className="h-full rounded-full"
              animate={{
                width: `${trustScore}%`,
                backgroundColor: trustScore >= 75 ? '#10b981' : trustScore >= 55 ? '#f59e0b' : '#e11d48',
              }}
              transition={{ duration: 0.35 }}
            />
          </div>
        </div>

        <div className="rounded-xl border border-zinc-200/90 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-3">
          <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
            <span className="flex items-center gap-1">
              <ShieldAlert className="h-3.5 w-3.5 text-amber-500" />
              99.95% Error Budget Hit
            </span>
            <span className="font-mono font-bold text-slate-900 dark:text-white">
              {errorBudgetBurnedMin}m / 21.9m
            </span>
          </div>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-slate-800">
            <motion.div
              className="h-full rounded-full"
              animate={{
                width: `${Math.min(100, (errorBudgetBurnedMin / 21.9) * 100)}%`,
                backgroundColor: errorBudgetBurnedMin >= 21.9 ? '#e11d48' : '#f97316',
              }}
            />
          </div>
        </div>
      </div>

      {/* Tactical Decision Cards (Always Interactive so users can experiment!) */}
      <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3">
        <div
          className={`rounded-xl border p-3.5 transition ${
            currentStage.decisionKey === 'comms'
              ? 'border-amber-500 bg-amber-50/80 dark:bg-amber-950/30 ring-2 ring-amber-500/20'
              : 'border-zinc-200/90 dark:border-slate-800 bg-white dark:bg-slate-900/80'
          }`}
        >
          <div className="flex items-center justify-between gap-2 mb-2">
            <span className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300">
              Tactical Decision 1 · 00:04 Comms
            </span>
            <Globe className="h-3.5 w-3.5 text-amber-500" />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setCommsChoice('post-early')}
              className={`rounded-lg border p-2 text-left text-xs transition cursor-pointer ${
                commsChoice === 'post-early'
                  ? 'border-emerald-500 bg-emerald-500/12 font-bold text-emerald-900 dark:text-emerald-200'
                  : 'border-zinc-200 dark:border-slate-700 bg-zinc-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              <div>Post Status Page Now</div>
              <div className="mt-0.5 text-[10.5px] font-normal opacity-80">
                Transparent &ldquo;Investigating&rdquo;
              </div>
            </button>
            <button
              type="button"
              onClick={() => setCommsChoice('wait')}
              className={`rounded-lg border p-2 text-left text-xs transition cursor-pointer ${
                commsChoice === 'wait'
                  ? 'border-rose-500 bg-rose-500/12 font-bold text-rose-900 dark:text-rose-200'
                  : 'border-zinc-200 dark:border-slate-700 bg-zinc-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              <div>Wait Until Fixed</div>
              <div className="mt-0.5 text-[10.5px] font-normal opacity-80">
                Avoid alarming users?
              </div>
            </button>
          </div>
        </div>

        <div
          className={`rounded-xl border p-3.5 transition ${
            currentStage.decisionKey === 'mitigation'
              ? 'border-rose-500 bg-rose-50/80 dark:bg-rose-950/30 ring-2 ring-rose-500/20'
              : 'border-zinc-200/90 dark:border-slate-800 bg-white dark:bg-slate-900/80'
          }`}
        >
          <div className="flex items-center justify-between gap-2 mb-2">
            <span className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-rose-700 dark:text-rose-300">
              Tactical Decision 2 · 00:13 Mitigation
            </span>
            <RotateCcw className="h-3.5 w-3.5 text-rose-500" />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setMitigationChoice('rollback')}
              className={`rounded-lg border p-2 text-left text-xs transition cursor-pointer ${
                mitigationChoice === 'rollback'
                  ? 'border-emerald-500 bg-emerald-500/12 font-bold text-emerald-900 dark:text-emerald-200'
                  : 'border-zinc-200 dark:border-slate-700 bg-zinc-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              <div>Rollback First (v2.14.2)</div>
              <div className="mt-0.5 text-[10.5px] font-normal opacity-80">
                Restore users fast
              </div>
            </button>
            <button
              type="button"
              onClick={() => setMitigationChoice('debug-live')}
              className={`rounded-lg border p-2 text-left text-xs transition cursor-pointer ${
                mitigationChoice === 'debug-live'
                  ? 'border-rose-500 bg-rose-500/12 font-bold text-rose-900 dark:text-rose-200'
                  : 'border-zinc-200 dark:border-slate-700 bg-zinc-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              <div>Debug Live in Prod</div>
              <div className="mt-0.5 text-[10.5px] font-normal opacity-80">
                Hot-patch index in place
              </div>
            </button>
          </div>
        </div>
      </div>

      {/* Main Active Stage Panel */}
      <div className="mt-4 grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left: Narrative + War Room Log */}
        <div className="lg:col-span-7 space-y-3">
          <AnimatePresence mode="wait">
            <motion.div
              key={`${currentStage.id}-${commsChoice}-${mitigationChoice}`}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2 }}
              className="rounded-xl border border-zinc-200/90 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-4"
            >
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <span className="rounded-md bg-rose-500/12 px-2 py-0.5 font-mono text-[11px] font-bold text-rose-600 dark:text-rose-400">
                  {currentStage.lateTime && mitigationChoice === 'debug-live'
                    ? currentStage.lateTime
                    : currentStage.baseTime}
                </span>
                <span className="rounded-md bg-zinc-100 dark:bg-slate-800 px-2 py-0.5 font-mono text-[10.5px] font-semibold text-slate-600 dark:text-slate-300">
                  Phase: {currentStage.phase}
                </span>
              </div>
              <h4 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
                {currentStage.title}
              </h4>
              <p className="mt-2 text-xs sm:text-[13.5px] leading-relaxed text-slate-600 dark:text-slate-300">
                {stageDetail.summary}
              </p>

              {/* Simulated Slack / War Room Transcript */}
              <div className="mt-3.5 rounded-xl border border-slate-800 bg-[#0d1117] p-3 text-slate-200">
                <div className="flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                  <Terminal className="h-3.5 w-3.5 text-emerald-400" />
                  #inc-4821-checkout · Live War Room
                </div>
                <div className="space-y-1.5 font-mono text-[11.5px] leading-relaxed">
                  {stageDetail.warRoom.map((line) => (
                    <div key={line} className="text-slate-200">
                      {line}
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Right: Active Command Roles + Live Status Page Preview */}
        <div className="lg:col-span-5 space-y-3">
          {/* Active Incident Command Roles */}
          <div className="rounded-xl border border-zinc-200/90 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-3.5">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-white mb-2.5">
              <Users className="h-4 w-4 text-rose-500" />
              Active Incident Command Roles
            </div>
            <div className="grid grid-cols-2 gap-2">
              {(['IC', 'Ops', 'Comms', 'Scribe'] as const).map((roleKey) => {
                const active = currentStage.activeRoles.includes(roleKey);
                const meta = ROLE_META[roleKey];
                return (
                  <div
                    key={roleKey}
                    className={`rounded-lg border p-2 transition ${
                      active
                        ? meta.color
                        : 'border-zinc-200/80 dark:border-slate-800 bg-zinc-50/70 dark:bg-slate-950/50 text-slate-400 opacity-55'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-extrabold">{meta.name}</span>
                      {active && <Radio className="h-3 w-3 animate-pulse shrink-0" />}
                    </div>
                    <p className="mt-1 text-[10.5px] leading-snug opacity-90">{meta.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Public Status Page Preview */}
          <div className="rounded-xl border border-zinc-200/90 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-3.5">
            <div className="flex items-center justify-between mb-2">
              <span className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-white">
                <MessageSquare className="h-3.5 w-3.5 text-rose-500" />
                Public Status Page Preview
              </span>
              <span className="font-mono text-[10px] text-slate-400">status.acme.dev</span>
            </div>

            <div
              className={`rounded-lg border p-3 ${
                statusPageState.tone === 'rose'
                  ? 'border-rose-500/40 bg-rose-500/10 text-rose-800 dark:text-rose-200'
                  : statusPageState.tone === 'amber'
                    ? 'border-amber-500/45 bg-amber-500/10 text-amber-900 dark:text-amber-200'
                    : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200'
              }`}
            >
              <div className="flex items-center gap-1.5 text-xs font-extrabold">
                {statusPageState.tone === 'emerald' ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                ) : (
                  <AlertOctagon className="h-4 w-4 shrink-0" />
                )}
                <span>{statusPageState.label}</span>
              </div>
              <p className="mt-1 text-[11.5px] leading-snug opacity-90">{statusPageState.detail}</p>
            </div>

            {step === 6 && (
              <div className="mt-2.5 flex items-center gap-1.5 text-[11px] font-semibold text-violet-700 dark:text-violet-300">
                <FileText className="h-3.5 w-3.5 shrink-0" />
                Blameless postmortem published & action items tracked!
              </div>
            )}
          </div>
        </div>
      </div>
    </InteractiveLab>
  );
}
