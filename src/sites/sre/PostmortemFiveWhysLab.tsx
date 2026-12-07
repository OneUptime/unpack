import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeftRight,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Flame,
  HelpCircle,
  ShieldCheck,
  Sparkles,
  User,
  XCircle,
} from 'lucide-react';
import { InteractiveLab } from '../../components/LearningBlocks';

interface RewriteCase {
  id: string;
  title: string;
  blameful: string;
  toxicReason: string;
  blameless: string;
  systemicFix: string;
}

const REWRITE_CASES: RewriteCase[] = [
  {
    id: 'db-migration',
    title: 'Database Migration Outage',
    blameful:
      'Alex carelessly forgot to add CONCURRENTLY to the SQL index migration and failed to test it properly, causing an 18-minute checkout outage.',
    toxicReason:
      'Punishes an engineer for a repeatable human slip → people hide mistakes next time, and the exact same bug will happen to someone else.',
    blameless:
      'Release v2.14.3 ran an index migration that locked the orders table. Our CI pipeline lacked a migration linter, and staging only contained 100 rows so the lock finished in 4ms during testing.',
    systemicFix: 'Add automated SQL migration linter in CI to block non-concurrent DDL locks.',
  },
  {
    id: 'firewall-cli',
    title: 'Production Firewall Lockout',
    blameful:
      'Human error: the on-call engineer typed the wrong subnet flag in the CLI and took down EU ingress traffic for 9 minutes.',
    toxicReason:
      'Calling something "human error" stops the investigation right where it should begin — why was a single typo able to drop an entire continent?',
    blameless:
      'An emergency CLI command updated EU firewall rules without a dry-run diff or peer approval. Production and staging CLI profiles also shared identical prompt colors.',
    systemicFix:
      'Move firewall rules to GitOps Terraform PRs with automated canary connectivity checks.',
  },
  {
    id: 'missed-page',
    title: 'Delayed P1 Response',
    blameful:
      'The primary on-call engineer irresponsibly slept through their phone alert, delaying incident mitigation by 15 minutes.',
    toxicReason:
      'Ignores alert fatigue and bad escalation policy design — expecting tired humans to never miss a silent buzz is not an engineering strategy.',
    blameless:
      'The primary responder had received 19 noisy non-actionable alerts that week and their phone was on DND. Escalation Layer 2 was configured with a 15m wait instead of 5m.',
    systemicFix:
      'Delete noisy threshold alerts, enforce critical-alert bypass on mobile, and tighten L2 escalation to 5m.',
  },
  {
    id: 'tls-cert',
    title: 'Expired TLS Certificate',
    blameful:
      'Ops dropped the ball and forgot to manually renew the api.acme.dev SSL certificate before it expired on Sunday.',
    toxicReason:
      'Relying on humans to remember annual calendar reminders guarantees eventual outages — that is textbook toil.',
    blameless:
      'TLS renewal for api.acme.dev was a manual ticket process instead of ACME/cert-manager automation, and no synthetic monitor alerted at 14 days remaining.',
    systemicFix:
      'Automate zero-touch TLS renewals via cert-manager and add a 14-day certificate expiry probe.',
  },
];

interface WhyNode {
  level: number;
  question: string;
  answer: string;
  insight: string;
  trapLabel?: string;
}

const FIVE_WHYS: WhyNode[] = [
  {
    level: 1,
    question: 'Why #1: Why did 12.4% of customer checkouts return HTTP 500?',
    answer: 'Checkout API requests timed out after 30 seconds waiting for a PostgreSQL connection.',
    insight: 'Surface symptom — tells us what broke, not how to prevent it.',
  },
  {
    level: 2,
    question: 'Why #2: Why was the PostgreSQL connection pool exhausted?',
    answer:
      'Deploy v2.14.3 introduced a query on orders(customer_email) with no index, causing full-table sequential scans.',
    insight: 'Technical proximate cause — stopping here tempts people to blame the PR author!',
    trapLabel: '⚠ Blame Trap: Stopping here produces "Be more careful next time"',
  },
  {
    level: 3,
    question: 'Why #3: Why wasn’t the slow query caught in staging or automated tests?',
    answer:
      'Our staging database only holds 100 synthetic rows, where a sequential scan takes 0.8ms instead of 9 seconds.',
    insight: 'Systemic testing gap uncovered: staging did not resemble production data volume.',
  },
  {
    level: 4,
    question: 'Why #4: Why did the bad deploy reach 100% of production users at once?',
    answer:
      'Checkout-api uses a Big Bang rollout without an automated Canary error-rate gate.',
    insight: 'Blast-radius architecture gap: a 5% canary would have auto-reverted in 2 minutes.',
  },
  {
    level: 5,
    question: 'Why #5: Why are database queries and rollouts not guarded automatically in CI/CD?',
    answer:
      'No team owns a shared CI SQL-EXPLAIN check or standard Canary deployment template across services.',
    insight:
      '🎯 True Systemic Root Cause! Fixing this permanently hardens EVERY service, not just checkout.',
  },
];

const ACTION_ITEMS = [
  {
    priority: 'P0',
    title: 'Adopt 5% → 25% → 100% Canary template with 1% 5xx auto-rollback for checkout-api',
    owner: 'Platform SRE',
    due: 'In 5 days',
  },
  {
    priority: 'P1',
    title: 'Add automated SQL EXPLAIN / migration linter to GitHub Actions CI blocking Seq Scans on >100k row tables',
    owner: 'Data Engineering',
    due: 'In 2 weeks',
  },
  {
    priority: 'P1',
    title: 'Seed anonymized production-scale volume (1M rows) into nightly staging load-test DB',
    owner: 'Checkout Team',
    due: 'In 3 weeks',
  },
];

export function PostmortemFiveWhysLab() {
  const [activeTab, setActiveTab] = useState<'rewriter' | 'five-whys'>('rewriter');
  const [blamelessMap, setBlamelessMap] = useState<Record<string, boolean>>({
    'db-migration': true,
    'firewall-cli': false,
    'missed-page': false,
    'tls-cert': false,
  });
  const [whyDepth, setWhyDepth] = useState<number>(2);

  const blamelessCount = Object.values(blamelessMap).filter(Boolean).length;

  const toggleCard = (id: string) => {
    setBlamelessMap((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const setAllMode = (toBlameless: boolean) => {
    const next: Record<string, boolean> = {};
    for (const c of REWRITE_CASES) {
      next[c.id] = toBlameless;
    }
    setBlamelessMap(next);
  };

  const handleReset = () => {
    setBlamelessMap({
      'db-migration': true,
      'firewall-cli': false,
      'missed-page': false,
      'tls-cert': false,
    });
    setWhyDepth(2);
  };

  return (
    <InteractiveLab
      title="Blameless Postmortem Rewriter & 5-Whys Explorer"
      subtitle="Rewrite toxic blameful statements into systemic engineering findings, then peel back 5 layers of 'Why?' to uncover owner-assigned action items."
      badge="Lab 6 · Blameless Culture"
      onReset={handleReset}
    >
      {/* Mode Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div className="inline-flex rounded-xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-1">
          <button
            type="button"
            onClick={() => setActiveTab('rewriter')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
              activeTab === 'rewriter'
                ? 'bg-rose-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:bg-zinc-100 dark:hover:bg-slate-800'
            }`}
          >
            <ArrowLeftRight className="h-3.5 w-3.5" />
            1. Blameful → Blameless Rewriter ({blamelessCount}/{REWRITE_CASES.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('five-whys')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
              activeTab === 'five-whys'
                ? 'bg-rose-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:bg-zinc-100 dark:hover:bg-slate-800'
            }`}
          >
            <HelpCircle className="h-3.5 w-3.5" />
            2. Interactive 5-Whys Chain ({whyDepth}/5)
          </button>
        </div>

        {activeTab === 'rewriter' && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setAllMode(false)}
              className="rounded-lg border border-rose-300/70 dark:border-rose-800/70 bg-rose-50/70 dark:bg-rose-950/30 px-2.5 py-1 text-[11px] font-bold text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-950/60 transition cursor-pointer"
            >
              Show All Toxic
            </button>
            <button
              type="button"
              onClick={() => setAllMode(true)}
              className="rounded-lg border border-emerald-300/70 dark:border-emerald-800/70 bg-emerald-50/70 dark:bg-emerald-950/30 px-2.5 py-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-950/60 transition cursor-pointer"
            >
              Rewrite All Blameless ✨
            </button>
          </div>
        )}
      </div>

      {/* TAB 1: Blameful vs Blameless Rewriter */}
      {activeTab === 'rewriter' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {REWRITE_CASES.map((item) => {
            const isBlameless = Boolean(blamelessMap[item.id]);
            return (
              <motion.div
                key={item.id}
                layout
                className={`rounded-xl border p-4 transition-colors flex flex-col justify-between ${
                  isBlameless
                    ? 'border-emerald-400/70 dark:border-emerald-800 bg-emerald-50/60 dark:bg-emerald-950/25'
                    : 'border-rose-400/70 dark:border-rose-800 bg-rose-50/60 dark:bg-rose-950/25'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2.5">
                    <span className="text-xs font-extrabold text-slate-900 dark:text-white">
                      {item.title}
                    </span>
                    <button
                      type="button"
                      onClick={() => toggleCard(item.id)}
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-mono text-[10px] font-extrabold transition cursor-pointer ${
                        isBlameless
                          ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                          : 'bg-rose-600 text-white hover:bg-rose-700'
                      }`}
                    >
                      {isBlameless ? (
                        <>
                          <ShieldCheck className="h-3 w-3" /> Blameless (Systemic)
                        </>
                      ) : (
                        <>
                          <XCircle className="h-3 w-3" /> Blameful (Toxic)
                        </>
                      )}
                    </button>
                  </div>

                  <AnimatePresence mode="wait">
                    <motion.div
                      key={isBlameless ? 'blameless' : 'blameful'}
                      initial={{ opacity: 0, y: 5 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -5 }}
                      transition={{ duration: 0.18 }}
                    >
                      <blockquote
                        className={`rounded-lg border p-3 text-xs sm:text-[13px] leading-relaxed italic ${
                          isBlameless
                            ? 'border-emerald-300/70 dark:border-emerald-800/70 bg-white/90 dark:bg-slate-950/70 text-slate-800 dark:text-slate-100'
                            : 'border-rose-300/70 dark:border-rose-800/70 bg-white/90 dark:bg-slate-950/70 text-slate-800 dark:text-slate-100'
                        }`}
                      >
                        &ldquo;{isBlameless ? item.blameless : item.blameful}&rdquo;
                      </blockquote>

                      <div className="mt-2.5 flex items-start gap-2 text-[11.5px] leading-snug">
                        {isBlameless ? (
                          <>
                            <Sparkles className="h-4 w-4 mt-0.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                            <span className="text-emerald-900 dark:text-emerald-200">
                              <strong>Systemic Fix Unlocked:</strong> {item.systemicFix}
                            </span>
                          </>
                        ) : (
                          <>
                            <Flame className="h-4 w-4 mt-0.5 shrink-0 text-rose-600 dark:text-rose-400" />
                            <span className="text-rose-900 dark:text-rose-200">
                              <strong>Why this hurts reliability:</strong> {item.toxicReason}
                            </span>
                          </>
                        )}
                      </div>
                    </motion.div>
                  </AnimatePresence>
                </div>

                <button
                  type="button"
                  onClick={() => toggleCard(item.id)}
                  className="mt-3 w-full rounded-lg border border-zinc-300/80 dark:border-slate-700 bg-white/90 dark:bg-slate-900/90 py-1.5 text-[11px] font-bold text-slate-700 dark:text-slate-200 hover:bg-zinc-100 dark:hover:bg-slate-800 transition cursor-pointer"
                >
                  {isBlameless ? 'Compare with Toxic Version' : 'Rewrite Blameless →'}
                </button>
              </motion.div>
            );
          })}
        </div>
      ) : (
        /* TAB 2: Interactive 5-Whys Explorer */
        <div className="space-y-3">
          {/* Incident Banner */}
          <div className="rounded-xl border border-zinc-200/90 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-3.5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400">
                Incident Under Investigation · #INC-4821
              </span>
              <div className="text-sm font-extrabold text-slate-900 dark:text-white">
                Checkout API returned HTTP 500s for 18 minutes after deploy v2.14.3
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setWhyDepth((d) => Math.max(1, d - 1))}
                disabled={whyDepth <= 1}
                className="rounded-lg border border-zinc-200 dark:border-slate-700 bg-zinc-50 dark:bg-slate-800 px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 disabled:opacity-40 cursor-pointer"
              >
                Step Back
              </button>
              <button
                type="button"
                onClick={() => setWhyDepth((d) => Math.min(5, d + 1))}
                disabled={whyDepth >= 5}
                className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-rose-700 disabled:opacity-45 cursor-pointer"
              >
                {whyDepth >= 5 ? 'Root Cause Reached ✓' : `Ask Why #${whyDepth + 1} →`}
              </button>
            </div>
          </div>

          {/* 5-Whys Vertical Chain */}
          <div className="space-y-2">
            {FIVE_WHYS.slice(0, whyDepth).map((node, idx) => (
              <React.Fragment key={node.level}>
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.22 }}
                  className={`rounded-xl border p-3.5 ${
                    node.level === 5
                      ? 'border-emerald-500/70 bg-emerald-50/75 dark:bg-emerald-950/30'
                      : 'border-zinc-200/90 dark:border-slate-800 bg-white dark:bg-slate-900/90'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-rose-600 dark:text-rose-400">
                      {node.question}
                    </span>
                    {node.trapLabel && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold text-amber-800 dark:text-amber-300">
                        <AlertTriangle className="h-3 w-3" />
                        {node.trapLabel}
                      </span>
                    )}
                  </div>
                  <p className="mt-1.5 text-xs sm:text-[13.5px] font-semibold text-slate-900 dark:text-white">
                    → {node.answer}
                  </p>
                  <p className="mt-1 text-[11.5px] text-slate-600 dark:text-slate-400">
                    {node.insight}
                  </p>
                </motion.div>

                {idx < whyDepth - 1 && (
                  <div className="flex justify-center">
                    <ArrowDown className="h-4 w-4 text-slate-400" />
                  </div>
                )}
              </React.Fragment>
            ))}
          </div>

          {/* Unlocked Action Items Panel */}
          <AnimatePresence>
            {whyDepth === 5 ? (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="rounded-xl border border-emerald-400/70 dark:border-emerald-800 bg-white dark:bg-slate-900/95 p-4 shadow-sm"
              >
                <div className="flex items-center gap-2 mb-3">
                  <ClipboardCheck className="h-4 w-4 text-emerald-500" />
                  <h4 className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white">
                    Concrete, Owner-Assigned Action Items Unlocked
                  </h4>
                </div>
                <div className="space-y-2">
                  {ACTION_ITEMS.map((item) => (
                    <div
                      key={item.title}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-lg border border-zinc-200/80 dark:border-slate-800 bg-zinc-50/80 dark:bg-slate-950/60 px-3 py-2.5"
                    >
                      <div className="flex items-start gap-2 min-w-0">
                        <span
                          className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-extrabold shrink-0 ${
                            item.priority === 'P0'
                              ? 'bg-rose-600 text-white'
                              : 'bg-amber-500 text-slate-950'
                          }`}
                        >
                          {item.priority}
                        </span>
                        <span className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                          {item.title}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 shrink-0 font-mono text-[10.5px] text-slate-500 dark:text-slate-400">
                        <span className="inline-flex items-center gap-1">
                          <User className="h-3 w-3" /> {item.owner}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="h-3 w-3" /> {item.due}
                        </span>
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                      </div>
                    </div>
                  ))}
                </div>
              </motion.div>
            ) : (
              <div className="rounded-xl border border-dashed border-zinc-300 dark:border-slate-700 bg-zinc-50/60 dark:bg-slate-900/40 p-3 text-center text-xs text-slate-500 dark:text-slate-400">
                Keep clicking <strong>&ldquo;Ask Why #{whyDepth + 1}&rdquo;</strong> ({5 - whyDepth}{' '}
                more {5 - whyDepth === 1 ? 'step' : 'steps'}) to uncover systemic Action Items!
              </div>
            )}
          </AnimatePresence>
        </div>
      )}
    </InteractiveLab>
  );
}
