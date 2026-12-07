import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BellRing,
  CheckCircle2,
  Clock,
  Globe2,
  Hash,
  MessageSquare,
  PhoneCall,
  PhoneMissed,
  ShieldAlert,
  Smartphone,
  Sun,
  UserCheck,
  VolumeX,
} from 'lucide-react';
import { InteractiveLab } from '../../components/LearningBlocks';

type EscalationMode = 'primary-ack' | 'primary-silent' | 'full-escalation';

interface HubShift {
  id: 'apac' | 'eu' | 'us';
  name: string;
  city: string;
  utcStart: number;
  utcEnd: number;
  offsetHours: number;
  tzLabel: string;
  primary: string;
  secondary: string;
  color: string;
  arcStartDeg: number;
  arcEndDeg: number;
}

const HUBS: HubShift[] = [
  {
    id: 'apac',
    name: 'APAC-Tokyo',
    city: 'Tokyo',
    utcStart: 0,
    utcEnd: 8,
    offsetHours: 9,
    tzLabel: 'JST',
    primary: 'Kenji Sato',
    secondary: 'Mei Lin',
    color: '#0ea5e9',
    arcStartDeg: 0,
    arcEndDeg: 120,
  },
  {
    id: 'eu',
    name: 'EU-London',
    city: 'London',
    utcStart: 8,
    utcEnd: 16,
    offsetHours: 0,
    tzLabel: 'GMT',
    primary: 'Priya Patel',
    secondary: 'Lukas Weber',
    color: '#10b981',
    arcStartDeg: 120,
    arcEndDeg: 240,
  },
  {
    id: 'us',
    name: 'US-West',
    city: 'San Francisco',
    utcStart: 16,
    utcEnd: 24,
    offsetHours: -7,
    tzLabel: 'PDT',
    primary: 'Elena Rostova',
    secondary: 'Marcus Brooks',
    color: '#f97316',
    arcStartDeg: 240,
    arcEndDeg: 360,
  },
];

function formatHour(hour24: number): string {
  const normalized = ((hour24 % 24) + 24) % 24;
  return `${String(normalized).padStart(2, '0')}:00`;
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeArc(cx: number, cy: number, r: number, startDeg: number, endDeg: number): string {
  const start = polarToCartesian(cx, cy, r, endDeg);
  const end = polarToCartesian(cx, cy, r, startDeg);
  const largeArc = endDeg - startDeg <= 180 ? '0' : '1';
  return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${r} ${r} 0 ${largeArc} 0 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
}

interface AuditEntry {
  time: string;
  channel: 'Push' | 'SMS' | 'Phone' | 'Slack' | 'System';
  text: string;
  tone: 'info' | 'warn' | 'success' | 'danger';
}

export function OnCallEscalationLab() {
  const [utcHour, setUtcHour] = useState<number>(18); // 18:00 UTC -> US-West Daytime (11:00 PDT)
  const [mode, setMode] = useState<EscalationMode>('primary-silent');
  const [simStep, setSimStep] = useState<number>(0); // 0 = idle, 1..N = animated stages
  const [running, setRunning] = useState<boolean>(false);
  const timersRef = useRef<number[]>([]);

  const activeHub = useMemo(() => {
    return HUBS.find((h) => utcHour >= h.utcStart && utcHour < h.utcEnd) ?? HUBS[0];
  }, [utcHour]);

  const clearTimers = () => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  };

  useEffect(() => {
    return () => clearTimers();
  }, []);

  const maxStepForMode = mode === 'primary-ack' ? 2 : mode === 'primary-silent' ? 5 : 8;

  const handleFirePage = () => {
    clearTimers();
    setRunning(true);
    setSimStep(1);

    const delays =
      mode === 'primary-ack'
        ? [1100]
        : mode === 'primary-silent'
          ? [900, 1800, 2700, 3600]
          : [850, 1700, 2550, 3400, 4250, 5100, 5950];

    delays.forEach((ms, idx) => {
      const id = window.setTimeout(() => {
        const next = idx + 2;
        setSimStep(next);
        if (next >= maxStepForMode) {
          setRunning(false);
        }
      }, ms);
      timersRef.current.push(id);
    });
  };

  const handleReset = () => {
    clearTimers();
    setRunning(false);
    setSimStep(0);
  };

  const handleModeChange = (nextMode: EscalationMode) => {
    clearTimers();
    setRunning(false);
    setSimStep(0);
    setMode(nextMode);
  };

  // Derive visual states for each layer based on simStep + mode
  const layer1State = (() => {
    if (simStep === 0) return 'standby';
    if (mode === 'primary-ack') {
      return simStep >= 2 ? 'acked' : 'paging';
    }
    if (simStep === 1 || simStep === 2) return 'paging';
    return 'missed';
  })();

  const layer2State = (() => {
    if (mode === 'primary-ack' || simStep < 4) return 'standby';
    if (mode === 'primary-silent') {
      return simStep >= 5 ? 'acked' : 'paging';
    }
    if (simStep === 4 || simStep === 5) return 'paging';
    return 'missed';
  })();

  const layer3State = (() => {
    if (mode !== 'full-escalation' || simStep < 7) return 'standby';
    return simStep >= 8 ? 'acked' : 'paging';
  })();

  const timeout1Progress =
    mode === 'primary-ack' ? 0 : simStep >= 3 ? 100 : simStep === 2 ? 65 : simStep === 1 ? 25 : 0;

  const timeout2Progress =
    mode !== 'full-escalation' ? 0 : simStep >= 6 ? 100 : simStep === 5 ? 65 : simStep === 4 ? 25 : 0;

  // Build visible Audit Log entries for current simStep
  const auditEntries = useMemo<AuditEntry[]>(() => {
    if (simStep === 0) return [];
    const list: AuditEntry[] = [];

    if (simStep >= 1) {
      list.push({
        time: '00:00',
        channel: 'Slack',
        text: `Alert fired in #incidents → Routing to ${activeHub.name} daytime shift.`,
        tone: 'info',
      });
      list.push({
        time: '00:01',
        channel: 'Push',
        text: `Layer 1 Push + SMS sent to ${activeHub.primary} (${activeHub.city}).`,
        tone: 'warn',
      });
    }

    if (mode === 'primary-ack' && simStep >= 2) {
      list.push({
        time: '00:42',
        channel: 'System',
        text: `${activeHub.primary} ACKNOWLEDGED page! Escalation timer cancelled.`,
        tone: 'success',
      });
      return list;
    }

    if (mode !== 'primary-ack' && simStep >= 2) {
      list.push({
        time: '02:00',
        channel: 'Phone',
        text: `Automated Phone Call placed to ${activeHub.primary} — No answer (Phone silent).`,
        tone: 'danger',
      });
    }

    if (mode !== 'primary-ack' && simStep >= 3) {
      list.push({
        time: '05:00',
        channel: 'System',
        text: `5m timeout expired on Layer 1! Auto-escalating to Layer 2 (Secondary).`,
        tone: 'danger',
      });
    }

    if (mode !== 'primary-ack' && simStep >= 4) {
      list.push({
        time: '05:01',
        channel: 'Push',
        text: `Layer 2 Push + SMS + Phone sent to ${activeHub.secondary} (Secondary).`,
        tone: 'warn',
      });
    }

    if (mode === 'primary-silent' && simStep >= 5) {
      list.push({
        time: '05:38',
        channel: 'System',
        text: `${activeHub.secondary} ACKNOWLEDGED on Layer 2! Incident triage underway.`,
        tone: 'success',
      });
      return list;
    }

    if (mode === 'full-escalation' && simStep >= 5) {
      list.push({
        time: '10:00',
        channel: 'Phone',
        text: `Second Phone Call to ${activeHub.secondary} — Unanswered.`,
        tone: 'danger',
      });
    }

    if (mode === 'full-escalation' && simStep >= 6) {
      list.push({
        time: '15:00',
        channel: 'System',
        text: `10m timeout expired on Layer 2! Escalating to Layer 3 (Eng Manager).`,
        tone: 'danger',
      });
    }

    if (mode === 'full-escalation' && simStep >= 7) {
      list.push({
        time: '15:01',
        channel: 'Phone',
        text: `Layer 3 Priority Phone + SMS sent to Hannah Kim (Engineering Manager).`,
        tone: 'warn',
      });
    }

    if (mode === 'full-escalation' && simStep >= 8) {
      list.push({
        time: '15:24',
        channel: 'System',
        text: `Hannah Kim ACKNOWLEDGED & mobilizes backup responder. Zero dropped pages!`,
        tone: 'success',
      });
    }

    return list;
  }, [simStep, mode, activeHub]);

  const activeChannels = {
    push: simStep >= 1,
    sms: simStep >= 1,
    phone: (mode !== 'primary-ack' && simStep >= 2) || (mode === 'full-escalation' && simStep >= 7),
    slack: simStep >= 1,
  };

  // Pointer angle on 24h clock (0 UTC at top = 0 deg, 12 UTC = 180 deg)
  const pointerAngle = (utcHour / 24) * 360;
  const pointerPos = polarToCartesian(110, 110, 74, pointerAngle);

  return (
    <InteractiveLab
      title="On-Call Escalation & Follow-the-Sun Simulator"
      subtitle="Spin the 24-hour global timezone wheel to see who holds the daytime pager, then fire a P1 page and watch automated escalation kick in."
      badge="Lab 4 · On-Call & Escalation"
      onReset={handleReset}
    >
      {/* Top Scenario Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-200/90 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-3.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs font-bold text-slate-500 dark:text-slate-400 mr-1">
            Responder Behavior:
          </span>
          {(
            [
              { id: 'primary-ack', label: 'Primary Acknowledges', Icon: UserCheck },
              { id: 'primary-silent', label: 'Primary Misses (Phone Silent)', Icon: VolumeX },
              { id: 'full-escalation', label: 'L1 & L2 Miss → Manager', Icon: PhoneMissed },
            ] as const
          ).map((opt) => {
            const OptIcon = opt.Icon;
            const active = mode === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleModeChange(opt.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  active
                    ? 'border-rose-500 bg-rose-500/12 text-rose-700 dark:text-rose-300'
                    : 'border-zinc-200 dark:border-slate-700 bg-zinc-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:border-rose-400'
                }`}
              >
                <OptIcon className="h-3.5 w-3.5" />
                {opt.label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={handleFirePage}
          className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-rose-600 to-orange-500 px-4 py-2 text-xs font-extrabold text-white shadow-sm hover:opacity-95 active:scale-[0.98] transition cursor-pointer"
        >
          <BellRing className={`h-3.5 w-3.5 ${running ? 'animate-bounce' : ''}`} />
          {running ? 'Paging in Progress...' : 'Fire P1 Page'}
        </button>
      </div>

      {/* Main Split: Follow-the-Sun Wheel (Left) + Escalation Ladder (Right) */}
      <div className="mt-4 grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left: 24-Hour Global Follow-the-Sun Wheel */}
        <div className="lg:col-span-5 rounded-xl border border-zinc-200/90 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-white">
                <Globe2 className="h-4 w-4 text-rose-500" />
                Follow-the-Sun 24h Rotation
              </span>
              <span className="font-mono text-xs font-extrabold text-rose-600 dark:text-rose-400">
                {formatHour(utcHour)} UTC
              </span>
            </div>

            {/* SVG Clock Wheel */}
            <div className="flex justify-center my-2">
              <svg viewBox="0 0 220 220" className="w-52 h-52 select-none" role="img" aria-label="24-hour follow-the-sun on-call wheel">
                {/* Base Track */}
                <circle
                  cx="110"
                  cy="110"
                  r="74"
                  fill="none"
                  className="stroke-zinc-100 dark:stroke-slate-800"
                  strokeWidth="22"
                />

                {/* 3 Regional 8-Hour Arcs */}
                {HUBS.map((hub) => {
                  const isActive = hub.id === activeHub.id;
                  return (
                    <path
                      key={hub.id}
                      d={describeArc(110, 110, 74, hub.arcStartDeg + 3, hub.arcEndDeg - 3)}
                      fill="none"
                      stroke={hub.color}
                      strokeWidth={isActive ? 24 : 16}
                      strokeLinecap="round"
                      opacity={isActive ? 1 : 0.32}
                      className="transition-all duration-300 cursor-pointer"
                      onClick={() => setUtcHour(hub.utcStart + 3)}
                    />
                  );
                })}

                {/* UTC Hour Markers */}
                {[
                  { label: '00 UTC', angle: 0 },
                  { label: '08 UTC', angle: 120 },
                  { label: '16 UTC', angle: 240 },
                ].map((m) => {
                  const p = polarToCartesian(110, 110, 99, m.angle);
                  return (
                    <text
                      key={m.label}
                      x={p.x}
                      y={p.y}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      className="fill-slate-400 dark:fill-slate-500 font-mono text-[8.5px] font-bold"
                    >
                      {m.label}
                    </text>
                  );
                })}

                {/* Animated Sun Hand */}
                <motion.line
                  x1="110"
                  y1="110"
                  animate={{ x2: pointerPos.x, y2: pointerPos.y }}
                  transition={{ type: 'spring', stiffness: 160, damping: 20 }}
                  stroke={activeHub.color}
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
                <motion.circle
                  animate={{ cx: pointerPos.x, cy: pointerPos.y }}
                  transition={{ type: 'spring', stiffness: 160, damping: 20 }}
                  r="7"
                  fill={activeHub.color}
                  stroke="#ffffff"
                  strokeWidth="2"
                />

                {/* Center Hub Label */}
                <circle
                  cx="110"
                  cy="110"
                  r="42"
                  className="fill-white dark:fill-slate-950 stroke-zinc-200 dark:stroke-slate-800"
                  strokeWidth="1.5"
                />
                <text
                  x="110"
                  y="102"
                  textAnchor="middle"
                  className="fill-slate-400 font-mono text-[8.5px] font-bold uppercase"
                >
                  ACTIVE HUB
                </text>
                <text
                  x="110"
                  y="117"
                  textAnchor="middle"
                  className="fill-slate-900 dark:fill-white font-display text-[11px] font-extrabold"
                >
                  {activeHub.name}
                </text>
                <text
                  x="110"
                  y="130"
                  textAnchor="middle"
                  className="fill-emerald-600 dark:fill-emerald-400 font-mono text-[9px] font-bold"
                >
                  Daytime Shift ☀
                </text>
              </svg>
            </div>

            {/* UTC Time Scrubber */}
            <div>
              <input
                type="range"
                min={0}
                max={23}
                step={1}
                value={utcHour}
                onChange={(e) => setUtcHour(parseInt(e.target.value, 10))}
                aria-label="UTC hour slider for follow-the-sun rotation"
                className="unpack-slider w-full"
              />
              <div className="mt-2 grid grid-cols-3 gap-1.5">
                {HUBS.map((hub) => {
                  const localH = formatHour(utcHour + hub.offsetHours);
                  const active = hub.id === activeHub.id;
                  return (
                    <button
                      key={hub.id}
                      type="button"
                      onClick={() => setUtcHour(hub.utcStart + 3)}
                      className={`rounded-lg border p-2 text-left transition cursor-pointer ${
                        active
                          ? 'border-emerald-500/60 bg-emerald-500/10'
                          : 'border-zinc-200 dark:border-slate-800 bg-zinc-50 dark:bg-slate-950/60 opacity-75 hover:opacity-100'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[10.5px] font-bold text-slate-900 dark:text-white">
                          {hub.city}
                        </span>
                        {active && <Sun className="h-3 w-3 text-amber-500" />}
                      </div>
                      <div className="font-mono text-[11px] font-bold text-slate-700 dark:text-slate-300 mt-0.5">
                        {localH} {hub.tzLabel}
                      </div>
                      <div className="text-[9.5px] text-slate-500 dark:text-slate-400">
                        {active ? 'On-Call (Awake)' : 'Off-Duty'}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="mt-3 rounded-lg bg-zinc-50 dark:bg-slate-950/70 border border-zinc-200/70 dark:border-slate-800 px-3 py-2 text-[11px] text-slate-600 dark:text-slate-400">
            <strong>Burnout killer:</strong> Passing the pager across Tokyo → London → San Francisco means engineers respond during normal 9–5 daytime hours instead of 3 AM!
          </div>
        </div>

        {/* Right: Escalation Ladder + Channels + Live Audit Log */}
        <div className="lg:col-span-7 flex flex-col gap-3">
          {/* Notification Channels Strip */}
          <div className="rounded-xl border border-zinc-200/90 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
                Active Notification Channels
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { label: 'Push', active: activeChannels.push, Icon: Smartphone },
                  { label: 'SMS', active: activeChannels.sms, Icon: MessageSquare },
                  { label: 'Phone Call', active: activeChannels.phone, Icon: PhoneCall },
                  { label: 'Slack', active: activeChannels.slack, Icon: Hash },
                ].map((ch) => {
                  const ChIcon = ch.Icon;
                  return (
                    <span
                      key={ch.label}
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-mono text-[10.5px] font-bold transition ${
                        ch.active
                          ? 'border-rose-500/40 bg-rose-500/12 text-rose-700 dark:text-rose-300'
                          : 'border-zinc-200 dark:border-slate-800 bg-zinc-50 dark:bg-slate-950 text-slate-400'
                      }`}
                    >
                      <ChIcon className="h-3 w-3" />
                      {ch.label}
                    </span>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Escalation Ladder */}
          <div className="rounded-xl border border-zinc-200/90 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-4 space-y-2.5">
            {/* Layer 1 */}
            <EscalationTierCard
              layer="Layer 1"
              role={`Primary On-Call (${activeHub.name})`}
              person={activeHub.primary}
              channels="Push + SMS + Automated Phone Call"
              state={layer1State}
            />

            {/* Timeout Connector 1 */}
            <TimeoutConnector label="5m Escalation Timeout" progress={timeout1Progress} />

            {/* Layer 2 */}
            <EscalationTierCard
              layer="Layer 2"
              role={`Secondary On-Call (${activeHub.name})`}
              person={activeHub.secondary}
              channels="Push + SMS + Phone Call (Backup)"
              state={layer2State}
            />

            {/* Timeout Connector 2 */}
            <TimeoutConnector label="10m Escalation Timeout" progress={timeout2Progress} />

            {/* Layer 3 */}
            <EscalationTierCard
              layer="Layer 3"
              role="Engineering Manager (Global Backstop)"
              person="Hannah Kim"
              channels="High-Priority Phone Override + Executive Slack"
              state={layer3State}
            />
          </div>

          {/* Live Dispatch Audit Log */}
          <div className="rounded-xl border border-slate-800 bg-[#0d1117] p-3.5 text-slate-200 min-h-[120px]">
            <div className="flex items-center justify-between mb-2">
              <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <ShieldAlert className="h-3.5 w-3.5 text-rose-400" />
                Live Escalation Audit Trail
              </span>
              <span className="font-mono text-[10px] text-slate-500">
                {simStep === 0 ? 'Idle — Click "Fire P1 Page"' : `Events: ${auditEntries.length}`}
              </span>
            </div>

            {auditEntries.length === 0 ? (
              <div className="py-4 text-center font-mono text-xs text-slate-500">
                Press &ldquo;Fire P1 Page&rdquo; above to simulate alert dispatch &amp; timeouts.
              </div>
            ) : (
              <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                <AnimatePresence initial={false}>
                  {auditEntries.map((entry, idx) => (
                    <motion.div
                      key={`${entry.time}-${idx}`}
                      initial={{ opacity: 0, x: -6 }}
                      animate={{ opacity: 1, x: 0 }}
                      className="flex items-start gap-2 font-mono text-[11.5px] leading-snug"
                    >
                      <span className="text-slate-500 shrink-0">[{entry.time}]</span>
                      <span
                        className={`rounded px-1.5 py-0.2 text-[10px] font-bold shrink-0 ${
                          entry.tone === 'success'
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : entry.tone === 'danger'
                              ? 'bg-rose-500/20 text-rose-300'
                              : entry.tone === 'warn'
                                ? 'bg-amber-500/20 text-amber-300'
                                : 'bg-sky-500/20 text-sky-300'
                        }`}
                      >
                        {entry.channel}
                      </span>
                      <span className="text-slate-200">{entry.text}</span>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            )}
          </div>
        </div>
      </div>
    </InteractiveLab>
  );
}

function EscalationTierCard({
  layer,
  role,
  person,
  channels,
  state,
}: {
  layer: string;
  role: string;
  person: string;
  channels: string;
  state: 'standby' | 'paging' | 'acked' | 'missed';
}) {
  const styles = {
    standby: 'border-zinc-200 dark:border-slate-800 bg-zinc-50/70 dark:bg-slate-950/60',
    paging:
      'border-amber-500 bg-amber-50/85 dark:bg-amber-950/35 ring-2 ring-amber-500/25',
    acked:
      'border-emerald-500 bg-emerald-50/85 dark:bg-emerald-950/35 ring-2 ring-emerald-500/25',
    missed: 'border-rose-400/70 bg-rose-50/75 dark:bg-rose-950/30 opacity-85',
  }[state];

  return (
    <motion.div
      animate={state === 'paging' ? { scale: [1, 1.012, 1] } : { scale: 1 }}
      transition={state === 'paging' ? { repeat: Infinity, duration: 1.1 } : undefined}
      className={`rounded-xl border p-3 transition-colors ${styles}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="rounded-md bg-slate-900 dark:bg-slate-800 px-2 py-0.5 font-mono text-[10px] font-bold text-white">
            {layer}
          </span>
          <div>
            <div className="text-xs font-extrabold text-slate-900 dark:text-white">
              {person}{' '}
              <span className="font-medium text-slate-500 dark:text-slate-400">· {role}</span>
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">{channels}</div>
          </div>
        </div>

        <span
          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-mono text-[10px] font-extrabold ${
            state === 'acked'
              ? 'bg-emerald-600 text-white'
              : state === 'paging'
                ? 'bg-amber-500 text-slate-950 animate-pulse'
                : state === 'missed'
                  ? 'bg-rose-600 text-white'
                  : 'bg-zinc-200 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
          }`}
        >
          {state === 'acked' && <CheckCircle2 className="h-3 w-3" />}
          {state === 'paging' && <BellRing className="h-3 w-3" />}
          {state === 'missed' && <PhoneMissed className="h-3 w-3" />}
          {state === 'standby'
            ? 'STANDBY'
            : state === 'paging'
              ? 'RINGING...'
              : state === 'acked'
                ? 'ACKNOWLEDGED'
                : 'MISSED / TIMED OUT'}
        </span>
      </div>
    </motion.div>
  );
}

function TimeoutConnector({ label, progress }: { label: string; progress: number }) {
  return (
    <div className="flex items-center gap-3 px-4">
      <div className="flex items-center gap-1.5 font-mono text-[10px] font-bold text-slate-500 dark:text-slate-400 shrink-0">
        <Clock className="h-3 w-3" />
        {label}
      </div>
      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-zinc-200 dark:bg-slate-800">
        <motion.div
          className="h-full rounded-full"
          animate={{
            width: `${progress}%`,
            backgroundColor: progress >= 100 ? '#e11d48' : '#f59e0b',
          }}
          transition={{ duration: 0.45 }}
        />
      </div>
      <span className="font-mono text-[10px] font-bold text-slate-400 w-16 text-right">
        {progress >= 100 ? 'EXPIRED!' : progress > 0 ? 'Waiting...' : '—'}
      </span>
    </div>
  );
}
