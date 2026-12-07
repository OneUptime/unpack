import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  Pause,
  Play,
  ShieldAlert,
  ShieldCheck,
  Terminal,
} from 'lucide-react';
import { InteractiveLab } from '../../components/LearningBlocks';

type IsolationLevel = 'READ COMMITTED' | 'REPEATABLE READ' | 'SERIALIZABLE';
type ScenarioMode = 'non_repeatable' | 'write_skew';

interface TerminalLine {
  step: number;
  tx: 'A' | 'B';
  sql: string;
  output: Record<IsolationLevel, { text: string; tone: 'normal' | 'good' | 'warn' | 'error' }>;
}

const NON_REPEATABLE_STEPS: TerminalLine[] = [
  {
    step: 1,
    tx: 'A',
    sql: 'BEGIN; -- snapshot opens',
    output: {
      'READ COMMITTED': { text: 'BEGIN (fresh snapshot per statement)', tone: 'normal' },
      'REPEATABLE READ': { text: 'BEGIN (tx snapshot pinned on first query)', tone: 'normal' },
      SERIALIZABLE: { text: 'BEGIN (SSI snapshot + predicate locks)', tone: 'normal' },
    },
  },
  {
    step: 2,
    tx: 'A',
    sql: 'SELECT balance FROM account WHERE id = 1;',
    output: {
      'READ COMMITTED': { text: 'balance = $500', tone: 'good' },
      'REPEATABLE READ': { text: 'balance = $500  (snapshot pinned!)', tone: 'good' },
      SERIALIZABLE: { text: 'balance = $500  (SIReadLock acquired)', tone: 'good' },
    },
  },
  {
    step: 3,
    tx: 'B',
    sql: 'BEGIN; UPDATE account SET balance = 300 WHERE id = 1; COMMIT;',
    output: {
      'READ COMMITTED': { text: 'UPDATE 1 · COMMIT (DB balance is now $300)', tone: 'normal' },
      'REPEATABLE READ': { text: 'UPDATE 1 · COMMIT (DB balance is now $300)', tone: 'normal' },
      SERIALIZABLE: { text: 'UPDATE 1 · COMMIT (DB balance is now $300)', tone: 'normal' },
    },
  },
  {
    step: 4,
    tx: 'A',
    sql: 'SELECT balance FROM account WHERE id = 1; -- 2nd read',
    output: {
      'READ COMMITTED': {
        text: 'balance = $300  ⚠ CHANGED mid-transaction!',
        tone: 'warn',
      },
      'REPEATABLE READ': {
        text: 'balance = $500  ✓ Consistent with step 2!',
        tone: 'good',
      },
      SERIALIZABLE: {
        text: 'balance = $500  ✓ Consistent with step 2!',
        tone: 'good',
      },
    },
  },
];

const WRITE_SKEW_STEPS: TerminalLine[] = [
  {
    step: 1,
    tx: 'A',
    sql: "BEGIN; SELECT sum(balance) FROM account; -- rule: total >= $0",
    output: {
      'READ COMMITTED': { text: 'sum = $500 (checking $300 + savings $200) → OK to withdraw $400', tone: 'good' },
      'REPEATABLE READ': { text: 'sum = $500 (snapshot pinned) → OK to withdraw $400', tone: 'good' },
      SERIALIZABLE: { text: 'sum = $500 (SIReadLock on checking & savings)', tone: 'good' },
    },
  },
  {
    step: 2,
    tx: 'B',
    sql: "BEGIN; SELECT sum(balance) FROM account; -- rule: total >= $0",
    output: {
      'READ COMMITTED': { text: 'sum = $500 → Also thinks withdrawing $400 is safe!', tone: 'good' },
      'REPEATABLE READ': { text: 'sum = $500 (same snapshot) → Also thinks $400 is safe!', tone: 'good' },
      SERIALIZABLE: { text: 'sum = $500 (SIReadLock on checking & savings)', tone: 'good' },
    },
  },
  {
    step: 3,
    tx: 'A',
    sql: "UPDATE account SET balance = balance - 400 WHERE bucket = 'checking'; COMMIT;",
    output: {
      'READ COMMITTED': { text: 'COMMIT OK (checking = -$100, savings = $200 · total = $100)', tone: 'normal' },
      'REPEATABLE READ': { text: 'COMMIT OK (checking = -$100, savings = $200 · total = $100)', tone: 'normal' },
      SERIALIZABLE: { text: 'COMMIT OK (checking = -$100, savings = $200 · total = $100)', tone: 'normal' },
    },
  },
  {
    step: 4,
    tx: 'B',
    sql: "UPDATE account SET balance = balance - 400 WHERE bucket = 'savings'; COMMIT;",
    output: {
      'READ COMMITTED': {
        text: 'COMMIT OK ⚠ OVERDRAFT! Combined balance = -$300',
        tone: 'warn',
      },
      'REPEATABLE READ': {
        text: 'COMMIT OK ⚠ WRITE SKEW! Different rows touched → total = -$300',
        tone: 'warn',
      },
      SERIALIZABLE: {
        text: 'ERROR 40001: could not serialize access — ROLLBACK & retry!',
        tone: 'error',
      },
    },
  },
];

const LEVELS: IsolationLevel[] = ['READ COMMITTED', 'REPEATABLE READ', 'SERIALIZABLE'];

export function IsolationLab() {
  const [level, setLevel] = useState<IsolationLevel>('READ COMMITTED');
  const [mode, setMode] = useState<ScenarioMode>('non_repeatable');
  const [currentStep, setCurrentStep] = useState<number>(4);
  const [playing, setPlaying] = useState<boolean>(false);

  const steps = mode === 'non_repeatable' ? NON_REPEATABLE_STEPS : WRITE_SKEW_STEPS;

  useEffect(() => {
    if (!playing) return;
    if (currentStep >= steps.length) {
      setPlaying(false);
      return;
    }
    const t = window.setTimeout(() => {
      setCurrentStep((s) => Math.min(steps.length, s + 1));
    }, 1150);
    return () => window.clearTimeout(t);
  }, [playing, currentStep, steps.length]);

  const handleModeChange = (nextMode: ScenarioMode) => {
    setMode(nextMode);
    setPlaying(false);
    setCurrentStep(4);
  };

  const handleTogglePlay = () => {
    if (playing) {
      setPlaying(false);
    } else {
      if (currentStep >= steps.length) {
        setCurrentStep(0);
      }
      setPlaying(true);
    }
  };

  const handleReset = () => {
    setPlaying(false);
    setCurrentStep(0);
  };

  // Compute live database state based on mode, level, and currentStep
  const getDbDisplay = () => {
    if (mode === 'non_repeatable') {
      const bal = currentStep >= 3 ? 300 : 500;
      return {
        label: 'account.balance',
        value: `$${bal}`,
        sub: currentStep >= 3 ? 'Committed by Tx B at step 3' : 'Initial committed balance',
        danger: false,
      };
    }
    // Write skew mode
    if (currentStep < 3) {
      return {
        label: 'account.balance (Total)',
        value: '$500',
        sub: 'Checking: $300 · Savings: $200',
        danger: false,
      };
    }
    if (currentStep === 3 || level === 'SERIALIZABLE') {
      return {
        label: 'account.balance (Total)',
        value: '$100',
        sub:
          currentStep === 4 && level === 'SERIALIZABLE'
            ? 'Checking: -$100 · Savings: $200 (Tx B aborted!)'
            : 'Checking: -$100 · Savings: $200',
        danger: false,
      };
    }
    return {
      label: 'account.balance (Total)',
      value: '-$300',
      sub: 'Checking: -$100 · Savings: -$200 (Invariant violated!)',
      danger: true,
    };
  };

  const dbState = getDbDisplay();

  const verdict = (() => {
    if (currentStep < 4) {
      return {
        tone: 'info' as const,
        title: `Step ${currentStep} of 4 — Click "Next Step" or switch Isolation Levels to compare outcomes`,
        body: 'Notice how MVCC lets Tx A and Tx B run concurrently without blocking each other’s reads.',
      };
    }
    if (mode === 'non_repeatable') {
      if (level === 'READ COMMITTED') {
        return {
          tone: 'warn' as const,
          title: 'Non-Repeatable Read Occurred (Read Committed)',
          body: 'Tx A read $500 in step 2 and $300 in step 4 because READ COMMITTED takes a fresh snapshot for every single SQL statement. Switch to REPEATABLE READ above to watch this anomaly disappear!',
        };
      }
      return {
        tone: 'good' as const,
        title: `Non-Repeatable Read Eliminated (${level})`,
        body: 'Tx A pinned a transaction-wide MVCC snapshot on its very first query. Even though Tx B committed $300, Tx A still reads a consistent $500!',
      };
    }
    // write_skew
    if (level === 'SERIALIZABLE') {
      return {
        tone: 'good' as const,
        title: 'Serialization Failure Caught Cleanly (SQLSTATE 40001)',
        body: 'Postgres Serializable Snapshot Isolation (SSI) noticed that Tx A and Tx B each read what the other modified. It aborted Tx B so your application can safely retry and reject the overdraft!',
      };
    }
    return {
      tone: 'warn' as const,
      title: `Write Skew Anomaly Allowed Under ${level}!`,
      body:
        level === 'REPEATABLE READ'
          ? 'Even REPEATABLE READ allowed both withdrawals because Tx A updated checking and Tx B updated savings (two separate rows). Switch to SERIALIZABLE to catch this automatically!'
          : 'Both transactions read $500 before either committed, causing a -$300 overdraft. Switch to SERIALIZABLE to prevent Write Skew!',
    };
  })();

  const txALines = steps.filter((s) => s.tx === 'A' && s.step <= currentStep);
  const txBLines = steps.filter((s) => s.tx === 'B' && s.step <= currentStep);

  return (
    <InteractiveLab
      title="Concurrent Transactions & Isolation Anomaly Playground"
      subtitle="Run two live SQL sessions side-by-side and toggle isolation levels to watch anomalies disappear"
      badge="Lab 5 · Concurrency & ACID"
      onReset={handleReset}
      controls={
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleTogglePlay}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white px-3 py-1.5 text-xs font-bold shadow-xs transition cursor-pointer"
          >
            {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {playing ? 'Pause' : currentStep >= 4 ? 'Replay' : 'Play'}
          </button>
          <button
            type="button"
            onClick={() => {
              setPlaying(false);
              setCurrentStep((s) => Math.min(steps.length, s + 1));
            }}
            disabled={currentStep >= steps.length}
            className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-xs font-bold text-slate-700 dark:text-slate-200 disabled:opacity-40 hover:bg-zinc-100 dark:hover:bg-slate-700 transition cursor-pointer disabled:cursor-not-allowed"
          >
            Next Step
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      }
    >
      <div className="space-y-4">
        {/* Scenario & Isolation Controls */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => handleModeChange('non_repeatable')}
              className={`rounded-xl border px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                mode === 'non_repeatable'
                  ? 'border-blue-500 bg-blue-600 text-white'
                  : 'border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300'
              }`}
            >
              1. Non-Repeatable Read
            </button>
            <button
              type="button"
              onClick={() => handleModeChange('write_skew')}
              className={`rounded-xl border px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                mode === 'write_skew'
                  ? 'border-blue-500 bg-blue-600 text-white'
                  : 'border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300'
              }`}
            >
              2. Write Skew / Serializable Failure
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1 rounded-xl border border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-1">
            {LEVELS.map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setLevel(lvl)}
                className={`rounded-lg px-2.5 py-1 font-mono text-[10.5px] font-bold transition cursor-pointer ${
                  level === lvl
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-zinc-100 dark:hover:bg-slate-800'
                }`}
              >
                {lvl}
              </button>
            ))}
          </div>
        </div>

        {/* Live Shared Row State Pill */}
        <div
          className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-2.5 ${
            dbState.danger
              ? 'border-rose-500/50 bg-rose-500/10 dark:bg-rose-950/30'
              : 'border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-950'
          }`}
        >
          <div>
            <div className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
              Committed Table State · {dbState.label}
            </div>
            <div className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">{dbState.sub}</div>
          </div>
          <div className="flex items-center gap-3">
            <span
              className={`font-mono text-2xl font-extrabold ${
                dbState.danger
                  ? 'text-rose-600 dark:text-rose-400'
                  : 'text-emerald-600 dark:text-emerald-400'
              }`}
            >
              {dbState.value}
            </span>
            <div className="flex gap-1">
              {[1, 2, 3, 4].map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => {
                    setPlaying(false);
                    setCurrentStep(s);
                  }}
                  className={`h-6 w-6 rounded-md font-mono text-[11px] font-bold transition cursor-pointer ${
                    currentStep === s
                      ? 'bg-blue-600 text-white'
                      : s < currentStep
                        ? 'bg-blue-500/15 text-blue-700 dark:text-blue-300'
                        : 'bg-zinc-100 dark:bg-slate-800 text-slate-400'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Side-by-Side Terminals: Tx A vs Tx B */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
          {[
            { label: 'Session Tx A', accent: 'text-sky-400', lines: txALines },
            { label: 'Session Tx B', accent: 'text-violet-400', lines: txBLines },
          ].map((pane) => (
            <div
              key={pane.label}
              className="rounded-2xl border border-slate-800 bg-[#0d1117] text-slate-100 overflow-hidden shadow-lg"
            >
              <div className="flex items-center justify-between border-b border-slate-800 bg-slate-900/90 px-3.5 py-2">
                <span className={`font-mono text-xs font-bold flex items-center gap-1.5 ${pane.accent}`}>
                  <Terminal className="h-3.5 w-3.5" />
                  {pane.label}
                </span>
                <span className="font-mono text-[10px] text-slate-400">
                  ISOLATION LEVEL {level}
                </span>
              </div>
              <div className="p-3.5 space-y-2.5 min-h-[190px] font-mono text-[11.5px]">
                {pane.lines.length === 0 ? (
                  <div className="text-slate-500 italic py-6 text-center">
                    Idle — press Play or Next Step to execute SQL
                  </div>
                ) : (
                  <AnimatePresence initial={false}>
                    {pane.lines.map((line) => {
                      const res = line.output[level];
                      const resColor =
                        res.tone === 'good'
                          ? 'text-emerald-400'
                          : res.tone === 'warn'
                            ? 'text-amber-300 font-bold'
                            : res.tone === 'error'
                              ? 'text-rose-400 font-bold'
                              : 'text-slate-400';
                      return (
                        <motion.div
                          key={`${line.step}-${level}`}
                          initial={{ opacity: 0, y: 4 }}
                          animate={{ opacity: 1, y: 0 }}
                          className="rounded-lg bg-slate-900/80 border border-slate-800/90 p-2.5 space-y-1"
                        >
                          <div className="flex items-start gap-2">
                            <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[9.5px] font-bold text-slate-400 shrink-0">
                              T{line.step}
                            </span>
                            <span className="text-slate-200 break-words">{line.sql}</span>
                          </div>
                          <div className={`pl-7 text-[11px] ${resColor}`}>↳ {res.text}</div>
                        </motion.div>
                      );
                    })}
                  </AnimatePresence>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Verdict Banner */}
        <motion.div
          key={`${mode}-${level}-${currentStep}`}
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          className={`rounded-xl border p-3.5 flex items-start gap-3 ${
            verdict.tone === 'good'
              ? 'border-emerald-500/40 bg-emerald-500/10 dark:bg-emerald-950/25'
              : verdict.tone === 'warn'
                ? 'border-amber-500/45 bg-amber-500/10 dark:bg-amber-950/25'
                : 'border-blue-500/35 bg-blue-500/8 dark:bg-blue-950/25'
          }`}
        >
          {verdict.tone === 'good' ? (
            <ShieldCheck className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400 mt-0.5" />
          ) : verdict.tone === 'warn' ? (
            <ShieldAlert className="h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400 mt-0.5" />
          ) : (
            <AlertTriangle className="h-5 w-5 shrink-0 text-blue-600 dark:text-blue-400 mt-0.5" />
          )}
          <div className="text-xs sm:text-[13px]">
            <div className="font-extrabold text-slate-900 dark:text-white mb-0.5">
              {verdict.title}
            </div>
            <div className="text-slate-700 dark:text-slate-300 leading-relaxed">{verdict.body}</div>
          </div>
        </motion.div>

        {/* Compact Isolation Guarantee Matrix */}
        <div className="overflow-x-auto rounded-xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-950">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-zinc-200 dark:border-slate-800 bg-zinc-50 dark:bg-slate-900 font-mono text-[10.5px] uppercase text-slate-500 dark:text-slate-400">
              <tr>
                <th className="px-3 py-2">Isolation Level</th>
                <th className="px-3 py-2">Dirty Read</th>
                <th className="px-3 py-2">Non-Repeatable Read</th>
                <th className="px-3 py-2">Phantom Read</th>
                <th className="px-3 py-2">Write Skew</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-slate-800/80">
              {[
                {
                  name: 'READ COMMITTED (Default)',
                  key: 'READ COMMITTED',
                  dirty: false,
                  nonRep: true,
                  phantom: true,
                  skew: true,
                },
                {
                  name: 'REPEATABLE READ',
                  key: 'REPEATABLE READ',
                  dirty: false,
                  nonRep: false,
                  phantom: false,
                  skew: true,
                },
                {
                  name: 'SERIALIZABLE',
                  key: 'SERIALIZABLE',
                  dirty: false,
                  nonRep: false,
                  phantom: false,
                  skew: false,
                },
              ].map((row) => {
                const active = row.key === level;
                const cell = (possible: boolean) =>
                  possible ? (
                    <span className="text-amber-600 dark:text-amber-400 font-semibold">Possible</span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-semibold">
                      <CheckCircle2 className="h-3 w-3" />
                      Prevented
                    </span>
                  );
                return (
                  <tr
                    key={row.key}
                    onClick={() => setLevel(row.key as IsolationLevel)}
                    className={`cursor-pointer transition ${
                      active
                        ? 'bg-blue-500/8 dark:bg-blue-500/14'
                        : 'hover:bg-zinc-50 dark:hover:bg-slate-900/60'
                    }`}
                  >
                    <td className="px-3 py-2 font-mono font-bold text-slate-900 dark:text-white">
                      {row.name}
                    </td>
                    <td className="px-3 py-2">{cell(row.dirty)}</td>
                    <td className="px-3 py-2">{cell(row.nonRep)}</td>
                    <td className="px-3 py-2">{cell(row.phantom)}</td>
                    <td className="px-3 py-2">{cell(row.skew)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </InteractiveLab>
  );
}
