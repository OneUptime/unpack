import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertOctagon,
  Bell,
  BellOff,
  CheckCircle2,
  Filter,
  Flame,
  Layers,
  ShieldAlert,
  ShieldCheck,
  Skull,
  VolumeX,
  Zap,
} from 'lucide-react';
import { InteractiveLab } from '../../components/LearningBlocks';

type LabTab = 'alertmanager' | 'cardinality';

interface AlertItem {
  id: string;
  alertname: 'NodeDown' | 'PodDown' | 'HighErrorRate';
  severity: 'critical' | 'warning';
  instance: string;
  isRootCause?: boolean;
}

const RACK_OUTAGE_ALERTS: AlertItem[] = [
  { id: 'a1', alertname: 'NodeDown', severity: 'critical', instance: 'worker-rack4-01', isRootCause: true },
  { id: 'a2', alertname: 'PodDown', severity: 'critical', instance: 'api-pod-1' },
  { id: 'a3', alertname: 'PodDown', severity: 'critical', instance: 'api-pod-2' },
  { id: 'a4', alertname: 'PodDown', severity: 'critical', instance: 'api-pod-3' },
  { id: 'a5', alertname: 'PodDown', severity: 'critical', instance: 'api-pod-4' },
  { id: 'a6', alertname: 'PodDown', severity: 'critical', instance: 'api-pod-5' },
  { id: 'a7', alertname: 'PodDown', severity: 'warning', instance: 'checkout-pod-1' },
  { id: 'a8', alertname: 'PodDown', severity: 'warning', instance: 'checkout-pod-2' },
  { id: 'a9', alertname: 'PodDown', severity: 'warning', instance: 'worker-pod-1' },
  { id: 'a10', alertname: 'PodDown', severity: 'warning', instance: 'worker-pod-2' },
  { id: 'a11', alertname: 'HighErrorRate', severity: 'critical', instance: 'frontend-api' },
  { id: 'a12', alertname: 'HighErrorRate', severity: 'critical', instance: 'checkout-svc' },
  { id: 'a13', alertname: 'HighErrorRate', severity: 'warning', instance: 'payments-svc' },
  { id: 'a14', alertname: 'HighErrorRate', severity: 'warning', instance: 'search-svc' },
];

interface CardinalityLabel {
  key: string;
  values: number;
  example: string;
  category: 'safe' | 'danger';
  fixHint: string;
}

const CARDINALITY_LABELS: CardinalityLabel[] = [
  {
    key: 'method',
    values: 4,
    example: 'GET, POST, PUT, DELETE',
    category: 'safe',
    fixHint: 'Bounded HTTP verb set.',
  },
  {
    key: 'status_class',
    values: 4,
    example: '2xx, 3xx, 4xx, 5xx',
    category: 'safe',
    fixHint: 'Coarse status buckets keep series low.',
  },
  {
    key: 'region',
    values: 3,
    example: 'us-east, eu-west, ap-south',
    category: 'safe',
    fixHint: 'Tiny static set of cloud regions.',
  },
  {
    key: 'k8s_pod',
    values: 20,
    example: 'api-7f8d9b-x4k2p',
    category: 'safe',
    fixHint: 'Fine at modest scale, watch churn during frequent deploys.',
  },
  {
    key: 'url_path',
    values: 500,
    example: '/users/84921/orders/55',
    category: 'danger',
    fixHint: 'Normalize raw paths into route templates like /users/:id before exporting metrics.',
  },
  {
    key: 'client_ip',
    values: 5000,
    example: '203.0.113.42',
    category: 'danger',
    fixHint: 'Never put client IPs in metric labels — log them in structured logs or edge WAF analytics.',
  },
  {
    key: 'user_id',
    values: 50000,
    example: 'usr_9f8a21c0',
    category: 'danger',
    fixHint: 'Unbounded user IDs belong in OpenTelemetry traces/logs, never Prometheus labels.',
  },
  {
    key: 'trace_id',
    values: 1000000,
    example: '4bf92f3577b34da6a3ce929d',
    category: 'danger',
    fixHint: 'Attach trace_id as a Prometheus Exemplar on Histogram buckets instead of a label!',
  },
];

function formatCompact(n: number): string {
  if (n >= 1e12) return `${(n / 1e12).toFixed(1)}T`;
  if (n >= 1e9) return `${(n / 1e9).toFixed(1)}B`;
  if (n >= 1e6) return `${(n / 1e6).toFixed(2)}M`;
  if (n >= 1e3) return `${(n / 1e3).toFixed(1)}K`;
  return n.toLocaleString();
}

function formatMemory(bytes: number): string {
  const gb = bytes / (1024 * 1024 * 1024);
  if (gb >= 1024) return `${(gb / 1024).toFixed(1)} TB`;
  if (gb >= 1) return `${gb.toFixed(1)} GB`;
  const mb = bytes / (1024 * 1024);
  return `${mb.toFixed(1)} MB`;
}

export function Lab5AlertmanagerCardinality() {
  const [activeTab, setActiveTab] = useState<LabTab>('alertmanager');

  // Tab A state: Alertmanager
  const [outageActive, setOutageActive] = useState(true);
  const [burstKey, setBurstKey] = useState(1);
  const [groupingOn, setGroupingOn] = useState(false);
  const [inhibitionOn, setInhibitionOn] = useState(false);
  const [silenceOn, setSilenceOn] = useState(false);

  // Tab B state: Cardinality
  const [selectedLabels, setSelectedLabels] = useState<string[]>([
    'method',
    'status_class',
    'region',
  ]);

  const triggerOutage = () => {
    setOutageActive(true);
    setBurstKey((k) => k + 1);
  };

  const toggleLabel = (key: string) => {
    setSelectedLabels((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key],
    );
  };

  const handleReset = () => {
    setOutageActive(true);
    setBurstKey((k) => k + 1);
    setGroupingOn(false);
    setInhibitionOn(false);
    setSilenceOn(false);
    setSelectedLabels(['method', 'status_class', 'region']);
  };

  // Alertmanager pipeline calculation
  const firingCount = outageActive ? RACK_OUTAGE_ALERTS.length : 0;
  const afterInhibition = !outageActive
    ? []
    : inhibitionOn
      ? RACK_OUTAGE_ALERTS.filter((a) => a.isRootCause)
      : RACK_OUTAGE_ALERTS;
  const inhibitedCount = firingCount - afterInhibition.length;
  const afterGroupingNotifications = !outageActive
    ? 0
    : groupingOn
      ? 1
      : afterInhibition.length;
  const finalDelivered = silenceOn ? 0 : afterGroupingNotifications;

  // Cardinality calculation (base: 10 services × 3 envs = 30 series)
  const baseSeries = 30;
  const activeLabelObjects = CARDINALITY_LABELS.filter((l) => selectedLabels.includes(l.key));
  const totalSeries = activeLabelObjects.reduce((acc, l) => acc * l.values, baseSeries);
  // Rule of thumb: ~3.2 KB RAM per active series (Head chunk + inverted postings index)
  const estimatedRamBytes = totalSeries * 3200;

  const riskLevel: {
    label: string;
    tone: 'healthy' | 'elevated' | 'danger' | 'oom';
    barPct: number;
  } =
    totalSeries < 100_000
      ? { label: 'Healthy (Smooth TSDB)', tone: 'healthy', barPct: Math.max(8, (Math.log10(totalSeries) / 8) * 100) }
      : totalSeries < 1_000_000
        ? { label: 'Elevated (Watch Heap RAM)', tone: 'elevated', barPct: 58 }
        : totalSeries < 10_000_000
          ? { label: 'Danger: OOM Risk & Slow Queries', tone: 'danger', barPct: 84 }
          : { label: 'Instant OOMKilled (Cardinality Explosion!)', tone: 'oom', barPct: 100 };

  const activeDangerousLabels = activeLabelObjects.filter((l) => l.category === 'danger');

  return (
    <InteractiveLab
      title="Alertmanager Routing & Label Cardinality Lab"
      subtitle="Switch between calming an alert storm via Alertmanager and stress-testing Prometheus TSDB memory against label cardinality explosions."
      badge="Lab 05"
      onReset={handleReset}
    >
      {/* Dual Interactive Tab Switcher */}
      <div className="flex flex-wrap gap-2 mb-5">
        <button
          type="button"
          onClick={() => setActiveTab('alertmanager')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold transition cursor-pointer border ${
            activeTab === 'alertmanager'
              ? 'bg-orange-600 text-white border-orange-600 shadow-sm'
              : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-zinc-200 dark:border-slate-800 hover:border-orange-400/50'
          }`}
        >
          <Bell className="h-3.5 w-3.5" />
          Tab A: Alertmanager Flow (14 Alerts → 1 Page)
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('cardinality')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold transition cursor-pointer border ${
            activeTab === 'cardinality'
              ? 'bg-orange-600 text-white border-orange-600 shadow-sm'
              : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-zinc-200 dark:border-slate-800 hover:border-orange-400/50'
          }`}
        >
          <Flame className="h-3.5 w-3.5" />
          Tab B: Label Cardinality Checker (RAM Estimator)
        </button>
      </div>

      {activeTab === 'alertmanager' ? (
        <div className="space-y-4">
          {/* Trigger & Controls */}
          <div className="rounded-xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={triggerOutage}
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 px-3.5 py-2 text-xs font-extrabold text-white shadow-xs transition cursor-pointer active:scale-95"
              >
                <Zap className="h-3.5 w-3.5" />
                Trigger Rack Outage (14 Firing Alerts)
              </button>
              <button
                type="button"
                onClick={() => setOutageActive(false)}
                disabled={!outageActive}
                className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 dark:border-slate-700 bg-zinc-50 dark:bg-slate-800 hover:bg-zinc-100 dark:hover:bg-slate-700 disabled:opacity-45 px-3 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 transition cursor-pointer"
              >
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                Resolve Outage
              </button>
            </div>

            <div className="font-mono text-xs font-bold">
              {finalDelivered === 0 ? (
                <span className="text-emerald-600 dark:text-emerald-400">
                  0 pages sent ({silenceOn && outageActive ? 'Silenced' : 'All Clear'})
                </span>
              ) : finalDelivered === 1 ? (
                <span className="text-emerald-600 dark:text-emerald-400">
                  ✓ 14 alerts → 1 clean notification!
                </span>
              ) : (
                <span className="text-rose-600 dark:text-rose-400">
                  ⚠ {finalDelivered} noisy pages waking on-call!
                </span>
              )}
            </div>
          </div>

          {/* 3 Interactive Alertmanager Policy Toggles */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {/* Grouping Toggle */}
            <button
              type="button"
              onClick={() => setGroupingOn((v) => !v)}
              className={`rounded-xl border-2 p-3.5 text-left transition cursor-pointer ${
                groupingOn
                  ? 'border-sky-500 bg-sky-50/80 dark:bg-sky-950/35'
                  : 'border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-zinc-300 dark:hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between mb-1.5">
                <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-slate-900 dark:text-white">
                  <Layers className="h-4 w-4 text-sky-500" />
                  1. Grouping
                </span>
                <span
                  className={`font-mono text-[10px] font-bold px-2 py-0.5 rounded-full ${
                    groupingOn
                      ? 'bg-sky-600 text-white'
                      : 'bg-zinc-200 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {groupingOn ? 'ON' : 'OFF'}
                </span>
              </div>
              <p className="text-[11.5px] text-slate-600 dark:text-slate-400 leading-snug">
                Bundles alerts matching <code className="font-mono text-sky-700 dark:text-sky-300">group_by: [cluster, rack]</code> into a single notification.
              </p>
            </button>

            {/* Inhibition Toggle */}
            <button
              type="button"
              onClick={() => setInhibitionOn((v) => !v)}
              className={`rounded-xl border-2 p-3.5 text-left transition cursor-pointer ${
                inhibitionOn
                  ? 'border-violet-500 bg-violet-50/80 dark:bg-violet-950/35'
                  : 'border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-zinc-300 dark:hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between mb-1.5">
                <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-slate-900 dark:text-white">
                  <Filter className="h-4 w-4 text-violet-500" />
                  2. Inhibition
                </span>
                <span
                  className={`font-mono text-[10px] font-bold px-2 py-0.5 rounded-full ${
                    inhibitionOn
                      ? 'bg-violet-600 text-white'
                      : 'bg-zinc-200 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {inhibitionOn ? 'ON' : 'OFF'}
                </span>
              </div>
              <p className="text-[11.5px] text-slate-600 dark:text-slate-400 leading-snug">
                <code className="font-mono text-violet-700 dark:text-violet-300">NodeDown</code> suppresses all 13 child <code className="font-mono">PodDown</code> &amp; <code className="font-mono">HighErrorRate</code> alerts.
              </p>
            </button>

            {/* Silence Toggle */}
            <button
              type="button"
              onClick={() => setSilenceOn((v) => !v)}
              className={`rounded-xl border-2 p-3.5 text-left transition cursor-pointer ${
                silenceOn
                  ? 'border-amber-500 bg-amber-50/80 dark:bg-amber-950/35'
                  : 'border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-zinc-300 dark:hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between mb-1.5">
                <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-slate-900 dark:text-white">
                  <VolumeX className="h-4 w-4 text-amber-500" />
                  3. Maintenance Silence
                </span>
                <span
                  className={`font-mono text-[10px] font-bold px-2 py-0.5 rounded-full ${
                    silenceOn
                      ? 'bg-amber-600 text-white'
                      : 'bg-zinc-200 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {silenceOn ? 'ACTIVE' : 'OFF'}
                </span>
              </div>
              <p className="text-[11.5px] text-slate-600 dark:text-slate-400 leading-snug">
                Mutes notifications matching <code className="font-mono text-amber-700 dark:text-amber-300">rack=&quot;us-east-rack-4&quot;</code> during scheduled maintenance.
              </p>
            </button>
          </div>

          {/* Animated Pipeline Flow Visualization */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
            {/* Left: 14 Raw Alerts from Prometheus */}
            <div className="lg:col-span-5 rounded-xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900/95 p-4">
              <div className="flex items-center justify-between mb-2.5">
                <span className="font-display text-xs font-extrabold text-slate-900 dark:text-white">
                  Prometheus Firing Alerts
                </span>
                <span
                  className={`font-mono text-[10.5px] font-bold px-2 py-0.5 rounded-full ${
                    outageActive
                      ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                      : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                  }`}
                >
                  {firingCount} firing
                </span>
              </div>

              {!outageActive ? (
                <div className="rounded-xl border border-dashed border-emerald-300 dark:border-emerald-800 bg-emerald-50/60 dark:bg-emerald-950/20 p-6 text-center text-xs text-emerald-800 dark:text-emerald-300">
                  No firing alerts. Click &quot;Trigger Rack Outage&quot; above to simulate a cascading rack failure.
                </div>
              ) : (
                <div key={burstKey} className="grid grid-cols-2 gap-1.5">
                  {RACK_OUTAGE_ALERTS.map((alert, idx) => {
                    const suppressed = inhibitionOn && !alert.isRootCause;
                    return (
                      <motion.div
                        key={alert.id}
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{
                          opacity: suppressed ? 0.35 : 1,
                          scale: 1,
                        }}
                        transition={{ delay: idx * 0.025 }}
                        className={`rounded-lg border px-2 py-1.5 font-mono text-[10px] transition ${
                          alert.isRootCause
                            ? 'col-span-2 border-rose-500 bg-rose-500/15 text-rose-900 dark:text-rose-200 font-bold'
                            : suppressed
                              ? 'border-zinc-200 dark:border-slate-800 bg-zinc-100 dark:bg-slate-950 line-through text-slate-400'
                              : 'border-rose-200 dark:border-rose-900/60 bg-rose-50/70 dark:bg-rose-950/25 text-rose-800 dark:text-rose-300'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="truncate">
                            {alert.alertname} ({alert.instance})
                          </span>
                          {alert.isRootCause && (
                            <span className="rounded bg-rose-600 px-1 py-0.2 text-[8.5px] text-white shrink-0">
                              ROOT
                            </span>
                          )}
                          {suppressed && (
                            <span className="text-[8.5px] text-violet-600 dark:text-violet-400 shrink-0 no-underline">
                              inhibited
                            </span>
                          )}
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Middle: Alertmanager Funnel Counters */}
            <div className="lg:col-span-3 flex flex-col justify-center gap-2.5">
              <div className="rounded-xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900/95 p-3">
                <div className="font-mono text-[10px] uppercase text-slate-500 dark:text-slate-400">
                  Step 1 · Inhibition
                </div>
                <div className="flex items-baseline justify-between mt-1">
                  <span className="font-mono text-lg font-extrabold text-slate-900 dark:text-white">
                    {afterInhibition.length}
                  </span>
                  <span className="font-mono text-[10.5px] text-violet-600 dark:text-violet-400">
                    {inhibitedCount > 0 ? `-${inhibitedCount} suppressed` : '0 suppressed'}
                  </span>
                </div>
              </div>

              <div className="rounded-xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900/95 p-3">
                <div className="font-mono text-[10px] uppercase text-slate-500 dark:text-slate-400">
                  Step 2 · Grouping
                </div>
                <div className="flex items-baseline justify-between mt-1">
                  <span className="font-mono text-lg font-extrabold text-slate-900 dark:text-white">
                    {afterGroupingNotifications}
                  </span>
                  <span className="font-mono text-[10.5px] text-sky-600 dark:text-sky-400">
                    {groupingOn && outageActive ? '1 grouped msg' : 'unbundled'}
                  </span>
                </div>
              </div>

              <div className="rounded-xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900/95 p-3">
                <div className="font-mono text-[10px] uppercase text-slate-500 dark:text-slate-400">
                  Step 3 · Silence
                </div>
                <div className="flex items-baseline justify-between mt-1">
                  <span
                    className={`font-mono text-lg font-extrabold ${
                      finalDelivered <= 1
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {finalDelivered}
                  </span>
                  <span className="font-mono text-[10.5px] text-amber-600 dark:text-amber-400">
                    {silenceOn && outageActive ? 'muted (maint)' : 'routed out'}
                  </span>
                </div>
              </div>
            </div>

            {/* Right: On-Call Receiver Output */}
            <div className="lg:col-span-4 rounded-xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900/95 p-4 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="font-display text-xs font-extrabold text-slate-900 dark:text-white">
                    On-Call Receiver Output
                  </span>
                  <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
                    OneUptime / Slack
                  </span>
                </div>

                <AnimatePresence mode="wait">
                  {!outageActive ? (
                    <motion.div
                      key="idle"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/25 p-4 text-center"
                    >
                      <ShieldCheck className="h-7 w-7 text-emerald-500 mx-auto mb-1.5" />
                      <div className="text-xs font-bold text-emerald-900 dark:text-emerald-200">
                        Quiet On-Call Shift
                      </div>
                      <div className="text-[11px] text-emerald-700 dark:text-emerald-400 mt-0.5">
                        Zero pages pending.
                      </div>
                    </motion.div>
                  ) : silenceOn ? (
                    <motion.div
                      key="silenced"
                      initial={{ opacity: 0, scale: 0.96 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50/80 dark:bg-amber-950/30 p-4 text-center"
                    >
                      <BellOff className="h-7 w-7 text-amber-500 mx-auto mb-1.5" />
                      <div className="text-xs font-extrabold text-amber-950 dark:text-amber-200">
                        0 Notifications Sent (Silenced)
                      </div>
                      <div className="font-mono text-[10.5px] text-amber-800 dark:text-amber-300 mt-1">
                        Matcher: rack=&quot;us-east-rack-4&quot;
                        <br />
                        Reason: Planned firmware upgrade
                      </div>
                    </motion.div>
                  ) : finalDelivered === 1 ? (
                    <motion.div
                      key="clean-one"
                      initial={{ opacity: 0, scale: 0.96 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="rounded-xl border-2 border-emerald-500/60 bg-emerald-50/60 dark:bg-emerald-950/25 p-3.5"
                    >
                      <div className="flex items-center gap-1.5 font-mono text-[10.5px] font-bold text-emerald-700 dark:text-emerald-300 mb-1.5">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        1 CLEAN ROUTED NOTIFICATION
                      </div>
                      <div className="rounded-lg bg-white dark:bg-slate-900 border border-zinc-200 dark:border-slate-800 p-2.5 font-mono text-[10.5px] space-y-1 text-slate-700 dark:text-slate-300">
                        <div className="font-bold text-rose-600 dark:text-rose-400">
                          [FIRING:{afterInhibition.length}] us-east-rack-4
                        </div>
                        <div>• NodeDown: worker-rack4-01</div>
                        {!inhibitionOn && (
                          <div className="text-slate-500">
                            + 9 PodDown &amp; 4 HighErrorRate bundled
                          </div>
                        )}
                        {inhibitionOn && (
                          <div className="text-violet-600 dark:text-violet-400">
                            (13 downstream symptom alerts inhibited)
                          </div>
                        )}
                      </div>
                    </motion.div>
                  ) : (
                    <motion.div
                      key="storm"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="rounded-xl border-2 border-rose-500/70 bg-rose-50/80 dark:bg-rose-950/35 p-3.5"
                    >
                      <div className="flex items-center gap-1.5 font-mono text-[10.5px] font-extrabold text-rose-700 dark:text-rose-300 mb-2">
                        <AlertOctagon className="h-4 w-4 animate-pulse" />
                        ALERT STORM: {finalDelivered} SEPARATE PAGES!
                      </div>
                      <div className="space-y-1 max-h-28 overflow-y-auto pr-1">
                        {afterInhibition.slice(0, 6).map((a) => (
                          <div
                            key={a.id}
                            className="rounded bg-white dark:bg-slate-900 px-2 py-1 font-mono text-[10px] text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-900"
                          >
                            📱 Page: {a.alertname} on {a.instance}
                          </div>
                        ))}
                        {afterInhibition.length > 6 && (
                          <div className="font-mono text-[10px] text-center text-rose-600 dark:text-rose-400 font-bold">
                            ...and {afterInhibition.length - 6} more SMS/Slack pings!
                          </div>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <div className="mt-3 pt-2.5 border-t border-zinc-100 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400">
                Tip: Enable both <strong>Grouping</strong> and <strong>Inhibition</strong> to turn 14 noisy pages into 1 surgical root-cause alert.
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* TAB B: LABEL CARDINALITY CHECKER */
        <div className="space-y-4">
          {/* Live Series & Memory Dashboard */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900/95 p-4">
              <div className="font-mono text-[10.5px] uppercase text-slate-500 dark:text-slate-400">
                Active Time Series
              </div>
              <motion.div
                key={totalSeries}
                initial={{ scale: 1.08 }}
                animate={{ scale: 1 }}
                className={`font-mono text-2xl font-extrabold mt-1 ${
                  riskLevel.tone === 'healthy'
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : riskLevel.tone === 'elevated'
                      ? 'text-amber-600 dark:text-amber-400'
                      : 'text-rose-600 dark:text-rose-400'
                }`}
              >
                {formatCompact(totalSeries)}
              </motion.div>
              <div className="font-mono text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                Base: 10 services × 3 envs (30)
              </div>
            </div>

            <div className="rounded-xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900/95 p-4">
              <div className="font-mono text-[10.5px] uppercase text-slate-500 dark:text-slate-400">
                Est. Prometheus RAM
              </div>
              <motion.div
                key={estimatedRamBytes}
                initial={{ scale: 1.08 }}
                animate={{ scale: 1 }}
                className="font-mono text-2xl font-extrabold text-slate-900 dark:text-white mt-1"
              >
                {formatMemory(estimatedRamBytes)}
              </motion.div>
              <div className="font-mono text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                ~3.2 KB/series (Head + index)
              </div>
            </div>

            <div className="rounded-xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900/95 p-4 flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10.5px] uppercase text-slate-500 dark:text-slate-400">
                  TSDB Health
                </span>
                {riskLevel.tone === 'oom' ? (
                  <Skull className="h-4 w-4 text-rose-500 animate-bounce" />
                ) : riskLevel.tone === 'healthy' ? (
                  <ShieldCheck className="h-4 w-4 text-emerald-500" />
                ) : (
                  <ShieldAlert className="h-4 w-4 text-amber-500" />
                )}
              </div>
              <div
                className={`text-xs font-extrabold mt-1 ${
                  riskLevel.tone === 'healthy'
                    ? 'text-emerald-700 dark:text-emerald-300'
                    : riskLevel.tone === 'elevated'
                      ? 'text-amber-700 dark:text-amber-300'
                      : 'text-rose-700 dark:text-rose-300'
                }`}
              >
                {riskLevel.label}
              </div>
              <div className="mt-2 h-2 rounded-full bg-zinc-200 dark:bg-slate-800 overflow-hidden">
                <motion.div
                  animate={{ width: `${riskLevel.barPct}%` }}
                  className={`h-full rounded-full ${
                    riskLevel.tone === 'healthy'
                      ? 'bg-emerald-500'
                      : riskLevel.tone === 'elevated'
                        ? 'bg-amber-500'
                        : 'bg-rose-500'
                  }`}
                />
              </div>
            </div>
          </div>

          {/* Multiplication Formula Ribbon */}
          <div className="rounded-xl border border-zinc-200 dark:border-slate-800 bg-zinc-50 dark:bg-slate-950/70 px-3.5 py-2.5 font-mono text-xs text-slate-700 dark:text-slate-300 overflow-x-auto">
            <span className="text-slate-500">Series = </span>
            <span className="font-bold text-slate-900 dark:text-white">30</span>
            {activeLabelObjects.map((l) => (
              <span key={l.key}>
                <span className="text-slate-400"> × </span>
                <span
                  className={`font-bold ${
                    l.category === 'danger'
                      ? 'text-rose-600 dark:text-rose-400'
                      : 'text-emerald-700 dark:text-emerald-400'
                  }`}
                >
                  {l.values.toLocaleString()} ({l.key})
                </span>
              </span>
            ))}
            <span className="text-slate-400"> = </span>
            <span className="font-extrabold text-orange-600 dark:text-orange-400">
              {totalSeries.toLocaleString()} series
            </span>
          </div>

          {/* Safe vs Dangerous Label Toggles */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Safe Labels */}
            <div className="rounded-xl border border-emerald-200/80 dark:border-emerald-900/50 bg-white dark:bg-slate-900/90 p-4">
              <div className="flex items-center justify-between mb-3">
                <span className="font-display text-xs font-extrabold text-emerald-800 dark:text-emerald-300">
                  Safe Bounded Labels
                </span>
                <span className="font-mono text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-bold">
                  LOW CARDINALITY
                </span>
              </div>
              <div className="space-y-2">
                {CARDINALITY_LABELS.filter((l) => l.category === 'safe').map((label) => {
                  const checked = selectedLabels.includes(label.key);
                  return (
                    <button
                      key={label.key}
                      type="button"
                      onClick={() => toggleLabel(label.key)}
                      className={`w-full flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left transition cursor-pointer ${
                        checked
                          ? 'border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/30'
                          : 'border-zinc-200 dark:border-slate-800 bg-zinc-50/60 dark:bg-slate-950/50 hover:border-zinc-300'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="font-mono text-xs font-bold text-slate-900 dark:text-white">
                          {label.key}
                        </div>
                        <div className="font-mono text-[10px] text-slate-500 dark:text-slate-400 truncate">
                          {label.example}
                        </div>
                      </div>
                      <span
                        className={`font-mono text-[10.5px] font-bold px-2 py-0.5 rounded-md shrink-0 ${
                          checked
                            ? 'bg-emerald-600 text-white'
                            : 'bg-zinc-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        ×{label.values}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Dangerous Labels */}
            <div className="rounded-xl border border-rose-200/80 dark:border-rose-900/50 bg-white dark:bg-slate-900/90 p-4">
              <div className="flex items-center justify-between mb-3">
                <span className="font-display text-xs font-extrabold text-rose-800 dark:text-rose-300">
                  Dangerous Unbounded Labels (Try Clicking!)
                </span>
                <span className="font-mono text-[10px] px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-700 dark:text-rose-300 font-bold">
                  OOM TRAP
                </span>
              </div>
              <div className="space-y-2">
                {CARDINALITY_LABELS.filter((l) => l.category === 'danger').map((label) => {
                  const checked = selectedLabels.includes(label.key);
                  return (
                    <button
                      key={label.key}
                      type="button"
                      onClick={() => toggleLabel(label.key)}
                      className={`w-full flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left transition cursor-pointer ${
                        checked
                          ? 'border-rose-500 bg-rose-50/80 dark:bg-rose-950/40'
                          : 'border-zinc-200 dark:border-slate-800 bg-zinc-50/60 dark:bg-slate-950/50 hover:border-rose-300 dark:hover:border-rose-800'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="font-mono text-xs font-bold text-slate-900 dark:text-white">
                          {label.key}
                        </div>
                        <div className="font-mono text-[10px] text-slate-500 dark:text-slate-400 truncate">
                          {label.example}
                        </div>
                      </div>
                      <span
                        className={`font-mono text-[10.5px] font-bold px-2 py-0.5 rounded-md shrink-0 ${
                          checked
                            ? 'bg-rose-600 text-white'
                            : 'bg-zinc-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        ×{formatCompact(label.values)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Actionable Fix Guidance */}
          {activeDangerousLabels.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50/90 dark:bg-rose-950/35 p-3.5 space-y-1.5"
            >
              <div className="text-xs font-extrabold text-rose-900 dark:text-rose-200 flex items-center gap-1.5">
                <ShieldAlert className="h-4 w-4 text-rose-500" />
                How to Fix This Cardinality Explosion in Production:
              </div>
              <ul className="list-disc pl-5 text-xs text-rose-900/90 dark:text-rose-200/90 space-y-1">
                {activeDangerousLabels.map((l) => (
                  <li key={l.key}>
                    <strong className="font-mono">{l.key}:</strong> {l.fixHint}
                  </li>
                ))}
              </ul>
            </motion.div>
          )}
        </div>
      )}
    </InteractiveLab>
  );
}
