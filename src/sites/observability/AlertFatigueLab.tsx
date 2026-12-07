import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BellOff,
  BellRing,
  CheckCircle2,
  Clock,
  Flame,
  HeartPulse,
  Moon,
  Pause,
  Play,
  ShieldCheck,
  Siren,
} from 'lucide-react';
import { InteractiveLab } from '../../components/LearningBlocks';

type AlertStrategy = 'noisy' | 'calm';

interface DayEvent {
  id: string;
  hour: number;
  timeLabel: string;
  title: string;
  userImpact: string;
  isRealIncident: boolean;
  isNight: boolean;
  noisyPages: number;
  noisyAlerts: string[];
  calmPages: number;
  calmMessage: string;
}

const DAY_EVENTS: DayEvent[] = [
  {
    id: 'e1',
    hour: 1.25,
    timeLabel: '01:15',
    title: 'Nightly DB Backup Cron',
    userImpact: 'None (0% checkout errors)',
    isRealIncident: false,
    isNight: true,
    noisyPages: 4,
    noisyAlerts: [
      '[PAGE] db-01 CPU > 70% (84%)',
      '[PAGE] db-01 Disk IOPS > 80%',
      '[PAGE] Replication lag > 1s',
      '[PAGE] OK: db-01 CPU recovered',
    ],
    calmPages: 0,
    calmMessage: 'Ignored silently — user SLO 100% healthy.',
  },
  {
    id: 'e2',
    hour: 3.67,
    timeLabel: '03:40',
    title: 'Transient Network Blip + 1 Pod Auto-Restart',
    userImpact: 'None (client retries succeeded in 40ms)',
    isRealIncident: false,
    isNight: true,
    noisyPages: 6,
    noisyAlerts: [
      '[PAGE] Pod worker-4 restarted (> 0)',
      '[PAGE] Health probe failed once',
      '[PAGE] TCP retransmits elevated',
      '[PAGE] API latency > 200ms (single sample)',
      '[PAGE] Node network jitter',
      '[PAGE] OK: Pod worker-4 healthy',
    ],
    calmPages: 0,
    calmMessage: 'Absorbed by Kubernetes self-healing — engineer stays asleep.',
  },
  {
    id: 'e3',
    hour: 6.0,
    timeLabel: '06:00',
    title: 'Morning Analytics Cache Warmup',
    userImpact: 'None (expected daily batch)',
    isRealIncident: false,
    isNight: true,
    noisyPages: 5,
    noisyAlerts: [
      '[PAGE] Memory > 80% on cache-02',
      '[PAGE] Heap usage > 75%',
      '[PAGE] GC pause > 150ms',
      '[PAGE] CPU > 70% on analytics-01',
      '[PAGE] OK: Memory below 80%',
    ],
    calmPages: 0,
    calmMessage: 'Recorded on dashboard — zero SLO burn, zero pages.',
  },
  {
    id: 'e4',
    hour: 9.5,
    timeLabel: '09:30',
    title: 'Marketing Email Burst (Autoscaler Adds 3 Pods)',
    userImpact: 'None (p95 stayed 110ms < 300ms SLO)',
    isRealIncident: false,
    isNight: false,
    noisyPages: 7,
    noisyAlerts: [
      '[PAGE] api-01 CPU > 70%',
      '[PAGE] api-02 CPU > 70%',
      '[PAGE] api-03 CPU > 70%',
      '[PAGE] Queue depth > 50',
      '[PAGE] DB connections > 70%',
      '[PAGE] HPA scaling event triggered',
      '[PAGE] OK: Cluster stabilized',
    ],
    calmPages: 0,
    calmMessage: 'Autoscaler absorbed traffic cleanly — SLO completely green.',
  },
  {
    id: 'e5',
    hour: 14.33,
    timeLabel: '14:20',
    title: 'REAL INCIDENT: Migration Locks `payments` Table',
    userImpact: 'SEVERE — 22% of checkouts failing with 504!',
    isRealIncident: true,
    isNight: false,
    noisyPages: 10,
    noisyAlerts: [
      '[PAGE] Gateway 5xx spike!',
      '[PAGE] API p95 > 500ms!',
      '[PAGE] Postgres lock wait high!',
      '[PAGE] Worker pool exhausted!',
      '[PAGE] Redis timeout!',
      '[PAGE] Queue depth critical!',
      '[PAGE] api-01 OOMKilled!',
      '[PAGE] api-02 OOMKilled!',
      '[PAGE] Synthetic monitor down!',
      '[PAGE] Mobile checkout timeout!',
    ],
    calmPages: 1,
    calmMessage:
      'P1 INCIDENT: Checkout SLO Burning 18× Fast — Auto-Correlated Root Cause: `payments` table lock from deploy v4.14.2 · Attached Trace 8d2f… + Rollback Runbook.',
  },
  {
    id: 'e6',
    hour: 19.75,
    timeLabel: '19:45',
    title: 'Evening Log Rotation Disk Write Burst',
    userImpact: 'None (12s disk flush)',
    isRealIncident: false,
    isNight: false,
    noisyPages: 2,
    noisyAlerts: [
      '[PAGE] Disk util > 85% on log-node-01',
      '[PAGE] OK: Disk util recovered',
    ],
    calmPages: 0,
    calmMessage: 'Ignored silently — no customer felt it.',
  },
];

function formatHour(h: number): string {
  const clamped = Math.min(24, Math.max(0, h));
  const hrs = Math.floor(clamped);
  const mins = Math.round((clamped - hrs) * 60);
  if (hrs === 24) return '24:00';
  return `${String(hrs).padStart(2, '0')}:${String(mins === 60 ? 59 : mins).padStart(2, '0')}`;
}

export function AlertFatigueLab() {
  const [strategy, setStrategy] = useState<AlertStrategy>('noisy');
  const [hour, setHour] = useState<number>(24);
  const [playing, setPlaying] = useState<boolean>(false);

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      setHour((prev) => {
        if (prev >= 24) {
          setPlaying(false);
          return 24;
        }
        return Math.min(24, Number((prev + 0.35).toFixed(2)));
      });
    }, 110);
    return () => window.clearInterval(id);
  }, [playing]);

  const occurredEvents = useMemo(
    () => DAY_EVENTS.filter((e) => e.hour <= hour),
    [hour],
  );

  const stats = useMemo(() => {
    const pages = occurredEvents.reduce(
      (sum, e) => sum + (strategy === 'noisy' ? e.noisyPages : e.calmPages),
      0,
    );
    const falseAlarms = occurredEvents.reduce(
      (sum, e) =>
        sum + (!e.isRealIncident && strategy === 'noisy' ? e.noisyPages : 0),
      0,
    );
    const nightPages = occurredEvents.reduce(
      (sum, e) =>
        sum + (e.isNight && strategy === 'noisy' ? e.noisyPages : 0),
      0,
    );
    const realHit = occurredEvents.some((e) => e.isRealIncident);

    // Burnout score 0..100
    const burnout =
      strategy === 'noisy'
        ? Math.min(96, 12 + pages * 2.1 + nightPages * 1.1)
        : Math.min(20, 8 + pages * 6);

    const mttr = !realHit
      ? '—'
      : strategy === 'noisy'
        ? '47 min'
        : '8 min';

    return {
      pages,
      falseAlarms,
      nightPages,
      burnout: Math.round(burnout),
      mttr,
      realHit,
    };
  }, [occurredEvents, strategy]);

  const handleReplay = () => {
    setHour(0);
    setPlaying(true);
  };

  const handleReset = () => {
    setPlaying(false);
    setHour(24);
    setStrategy('noisy');
  };

  // Semi-circle gauge arc calculations (radius 54, circumference half = PI * 54 ≈ 169.6)
  const gaugeRadius = 54;
  const halfCirc = Math.PI * gaugeRadius;
  const gaugeOffset = halfCirc - (stats.burnout / 100) * halfCirc;
  const gaugeColor =
    stats.burnout >= 70
      ? '#f43f5e'
      : stats.burnout >= 40
        ? '#f59e0b'
        : '#10b981';

  return (
    <InteractiveLab
      title="Alert Fatigue vs Calm Alerting (24-Hour Day Simulator)"
      subtitle="Compare a full 24-hour production day under noisy cause-based alerts vs symptom & SLO-based alerting."
      badge="Lab 05 · 24h On-Call Sim"
      onReset={handleReset}
      controls={
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              if (hour >= 24) {
                handleReplay();
              } else {
                setPlaying((p) => !p);
              }
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 hover:bg-violet-700 px-3 py-1.5 text-xs font-bold text-white shadow-xs transition cursor-pointer"
          >
            {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {playing ? 'Pause' : hour >= 24 ? 'Replay 24h Live' : 'Play 24h'}
          </button>
        </div>
      }
    >
      {/* Prominent Mode Switcher */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-5">
        <button
          type="button"
          onClick={() => setStrategy('noisy')}
          className={`text-left rounded-xl border p-3.5 transition cursor-pointer ${
            strategy === 'noisy'
              ? 'border-rose-500 bg-rose-50/80 dark:bg-rose-950/35 ring-1 ring-rose-500/30'
              : 'border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-950 hover:border-rose-300 dark:hover:border-rose-800'
          }`}
        >
          <div className="flex items-center justify-between gap-2 mb-1">
            <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white">
              <Siren className="h-4 w-4 text-rose-600 dark:text-rose-400" />
              Noisy Cause-Based Rules
            </span>
            <span className="font-mono text-[10.5px] font-bold px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-600 dark:text-rose-400">
              34 pages / 24h
            </span>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Pages on raw infrastructure thresholds:{' '}
            <code className="font-mono">CPU &gt; 70%</code>,{' '}
            <code className="font-mono">RAM &gt; 80%</code>,{' '}
            <code className="font-mono">Pod Restart &gt; 0</code>.
          </p>
        </button>

        <button
          type="button"
          onClick={() => setStrategy('calm')}
          className={`text-left rounded-xl border p-3.5 transition cursor-pointer ${
            strategy === 'calm'
              ? 'border-emerald-500 bg-emerald-50/80 dark:bg-emerald-950/35 ring-1 ring-emerald-500/30'
              : 'border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-950 hover:border-emerald-300 dark:hover:border-emerald-800'
          }`}
        >
          <div className="flex items-center justify-between gap-2 mb-1">
            <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white">
              <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              Symptom &amp; SLO-Based Rules
            </span>
            <span className="font-mono text-[10.5px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-400">
              1 crisp incident / 24h
            </span>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Pages ONLY when customer SLO error budget burns fast — auto-correlates root cause &amp;
            silences noise.
          </p>
        </button>
      </div>

      {/* 24-Hour Interactive Timeline Scrubber */}
      <div className="mb-5 rounded-xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-4">
        <div className="flex items-center justify-between text-xs mb-2">
          <span className="inline-flex items-center gap-1.5 font-bold text-slate-800 dark:text-slate-200">
            <Clock className="h-3.5 w-3.5 text-violet-600 dark:text-violet-400" />
            Simulated On-Call Shift Clock
          </span>
          <span className="font-mono text-sm font-extrabold text-violet-700 dark:text-violet-400">
            {formatHour(hour)} / 24:00
          </span>
        </div>

        {/* Event Markers Track */}
        <div className="relative pt-6 pb-2">
          {/* Nighttime shading 00:00–07:00 */}
          <div
            className="absolute top-6 bottom-2 left-0 rounded-l-lg bg-indigo-500/10 dark:bg-indigo-500/15 pointer-events-none"
            style={{ width: `${(7 / 24) * 100}%` }}
            title="Overnight sleeping hours (00:00 – 07:00)"
          />
          <input
            type="range"
            min={0}
            max={24}
            step={0.1}
            value={hour}
            onChange={(e) => {
              setPlaying(false);
              setHour(parseFloat(e.target.value));
            }}
            aria-label="Simulated hour of day"
            className="unpack-slider w-full relative z-10"
          />
          {DAY_EVENTS.map((ev) => {
            const leftPct = (ev.hour / 24) * 100;
            const passed = ev.hour <= hour;
            return (
              <button
                key={ev.id}
                type="button"
                onClick={() => {
                  setPlaying(false);
                  setHour(ev.hour);
                }}
                style={{ left: `${leftPct}%` }}
                title={`${ev.timeLabel} — ${ev.title}`}
                className={`absolute top-0 -translate-x-1/2 rounded-full px-1.5 py-0.5 font-mono text-[9.5px] font-bold border transition cursor-pointer ${
                  ev.isRealIncident
                    ? passed
                      ? 'bg-rose-600 text-white border-rose-500 shadow-xs'
                      : 'bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300 border-rose-300 dark:border-rose-800'
                    : passed && strategy === 'noisy'
                      ? 'bg-amber-500 text-slate-950 border-amber-400'
                      : 'bg-zinc-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-zinc-200 dark:border-slate-700'
                }`}
              >
                {ev.timeLabel}
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between font-mono text-[10px] text-slate-400 mt-1">
          <span className="inline-flex items-center gap-1 text-indigo-500 dark:text-indigo-400">
            <Moon className="h-3 w-3" /> 00:00–07:00 Sleep Window
          </span>
          <span>14:20 Real Outage</span>
          <span>24:00</span>
        </div>
      </div>

      {/* Burnout Gauge + KPI Strip + Live Pager Feed */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left: Engineer Burnout Gauge & KPIs */}
        <div className="lg:col-span-5 rounded-xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-4 flex flex-col justify-between gap-4">
          <div className="flex flex-col items-center">
            <div className="text-xs font-bold text-slate-600 dark:text-slate-300 mb-1 flex items-center gap-1.5">
              <HeartPulse className="h-4 w-4 text-rose-500" />
              On-Call Engineer Burnout Gauge
            </div>

            <svg viewBox="0 0 140 84" className="w-44 h-26 overflow-visible">
              {/* Background arc */}
              <path
                d="M 16 74 A 54 54 0 0 1 124 74"
                fill="none"
                stroke="currentColor"
                className="text-zinc-200 dark:text-slate-800"
                strokeWidth="12"
                strokeLinecap="round"
              />
              {/* Animated foreground arc */}
              <motion.path
                d="M 16 74 A 54 54 0 0 1 124 74"
                fill="none"
                stroke={gaugeColor}
                strokeWidth="12"
                strokeLinecap="round"
                strokeDasharray={halfCirc}
                animate={{ strokeDashoffset: gaugeOffset }}
                transition={{ type: 'spring', stiffness: 120, damping: 20 }}
              />
              <text
                x="70"
                y="62"
                textAnchor="middle"
                className="fill-slate-900 dark:fill-white font-mono text-2xl font-extrabold"
              >
                {stats.burnout}%
              </text>
              <text
                x="70"
                y="77"
                textAnchor="middle"
                className="fill-slate-500 dark:fill-slate-400 font-mono text-[9px] font-bold uppercase"
              >
                {stats.burnout >= 70
                  ? 'BURNOUT IMMINENT'
                  : stats.burnout >= 40
                    ? 'FATIGUED'
                    : 'CALM & FOCUSED'}
              </text>
            </svg>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-lg border border-zinc-200/80 dark:border-slate-800 bg-zinc-50 dark:bg-slate-900 p-2.5">
              <div className="text-[10.5px] text-slate-500 dark:text-slate-400">Pages Fired</div>
              <div
                className={`font-mono text-xl font-extrabold ${
                  stats.pages > 5
                    ? 'text-rose-600 dark:text-rose-400'
                    : 'text-emerald-600 dark:text-emerald-400'
                }`}
              >
                {stats.pages}
              </div>
            </div>
            <div className="rounded-lg border border-zinc-200/80 dark:border-slate-800 bg-zinc-50 dark:bg-slate-900 p-2.5">
              <div className="text-[10.5px] text-slate-500 dark:text-slate-400">False Alarms</div>
              <div
                className={`font-mono text-xl font-extrabold ${
                  stats.falseAlarms > 0
                    ? 'text-amber-600 dark:text-amber-400'
                    : 'text-emerald-600 dark:text-emerald-400'
                }`}
              >
                {stats.falseAlarms}
              </div>
            </div>
            <div className="rounded-lg border border-zinc-200/80 dark:border-slate-800 bg-zinc-50 dark:bg-slate-900 p-2.5">
              <div className="text-[10.5px] text-slate-500 dark:text-slate-400">3 AM Wake-Ups</div>
              <div
                className={`font-mono text-xl font-extrabold ${
                  stats.nightPages > 0
                    ? 'text-rose-600 dark:text-rose-400'
                    : 'text-emerald-600 dark:text-emerald-400'
                }`}
              >
                {stats.nightPages}
              </div>
            </div>
            <div className="rounded-lg border border-zinc-200/80 dark:border-slate-800 bg-zinc-50 dark:bg-slate-900 p-2.5">
              <div className="text-[10.5px] text-slate-500 dark:text-slate-400">Real Outage MTTR</div>
              <div
                className={`font-mono text-xl font-extrabold ${
                  stats.mttr === '47 min'
                    ? 'text-rose-600 dark:text-rose-400'
                    : stats.mttr === '8 min'
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-slate-400'
                }`}
              >
                {stats.mttr}
              </div>
            </div>
          </div>
        </div>

        {/* Right: Live Pager / Incident Feed */}
        <div className="lg:col-span-7 rounded-xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-4 flex flex-col">
          <div className="flex items-center justify-between pb-2.5 mb-3 border-b border-zinc-100 dark:border-slate-800">
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-slate-900 dark:text-white">
              {strategy === 'noisy' ? (
                <BellRing className="h-4 w-4 text-rose-500" />
              ) : (
                <BellOff className="h-4 w-4 text-emerald-500" />
              )}
              Live On-Call Pager Feed ({occurredEvents.length}/{DAY_EVENTS.length} events)
            </span>
            <span className="font-mono text-[10.5px] text-slate-500 dark:text-slate-400">
              {strategy === 'noisy' ? 'Cause-Based Mode' : 'SLO-Driven Mode'}
            </span>
          </div>

          <div className="space-y-2.5 max-h-[300px] overflow-y-auto pr-1">
            {occurredEvents.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-400 font-mono">
                00:00 — Shift started. Click &ldquo;Play 24h&rdquo; or drag the clock slider.
              </div>
            ) : (
              <AnimatePresence initial={false}>
                {[...occurredEvents].reverse().map((ev) => {
                  const fired = strategy === 'noisy' ? ev.noisyPages : ev.calmPages;
                  return (
                    <motion.div
                      key={`${ev.id}-${strategy}`}
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      className={`rounded-xl border p-3 text-xs ${
                        ev.isRealIncident
                          ? strategy === 'calm'
                            ? 'border-emerald-400/90 dark:border-emerald-700 bg-emerald-50/75 dark:bg-emerald-950/35'
                            : 'border-rose-400 dark:border-rose-800 bg-rose-50/80 dark:bg-rose-950/35'
                          : fired > 0
                            ? 'border-amber-300/80 dark:border-amber-800/70 bg-amber-50/60 dark:bg-amber-950/25'
                            : 'border-zinc-200/80 dark:border-slate-800 bg-zinc-50/60 dark:bg-slate-900/50'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[11px] font-bold text-slate-500 dark:text-slate-400">
                            {ev.timeLabel}
                          </span>
                          <span className="font-bold text-slate-900 dark:text-white">
                            {ev.title}
                          </span>
                        </div>
                        {fired > 0 ? (
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[10px] font-extrabold ${
                              ev.isRealIncident && strategy === 'calm'
                                ? 'bg-emerald-600 text-white'
                                : 'bg-rose-600 text-white'
                            }`}
                          >
                            {ev.isRealIncident && strategy === 'calm' ? (
                              <CheckCircle2 className="h-3 w-3" />
                            ) : (
                              <Flame className="h-3 w-3" />
                            )}
                            {fired} {fired === 1 ? 'INCIDENT' : 'PAGES!'}
                          </span>
                        ) : (
                          <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-700 dark:text-emerald-400">
                            0 PAGES (SILENT)
                          </span>
                        )}
                      </div>

                      {strategy === 'noisy' ? (
                        <div className="mt-1.5 flex flex-wrap gap-1 font-mono text-[10px]">
                          {ev.noisyAlerts.map((msg) => (
                            <span
                              key={msg}
                              className="rounded bg-white/90 dark:bg-slate-900 border border-zinc-200 dark:border-slate-700 px-1.5 py-0.5 text-slate-700 dark:text-slate-300"
                            >
                              {msg}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <p
                          className={`mt-1 leading-relaxed ${
                            ev.isRealIncident
                              ? 'font-semibold text-emerald-950 dark:text-emerald-200'
                              : 'text-slate-600 dark:text-slate-400'
                          }`}
                        >
                          {ev.calmMessage}
                        </p>
                      )}
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            )}
          </div>
        </div>
      </div>
    </InteractiveLab>
  );
}
