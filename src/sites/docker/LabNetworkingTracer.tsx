import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { CheckCircle2, Lock, Send, ShieldAlert, ShieldCheck } from 'lucide-react';
import { InteractiveLab } from '../../components/LearningBlocks';
import { useTheme } from '../../utils/theme';

type Scenario = 'idle' | 'user-request' | 'direct-db';

interface Waypoint {
  x: number;
  y: number;
  stageLabel: string;
}

const USER_REQUEST_WAYPOINTS: Waypoint[] = [
  { x: 106, y: 160, stageLabel: 'Browser sends request to :8080' },
  { x: 276, y: 160, stageLabel: 'Entering published host port :8080' },
  { x: 460, y: 160, stageLabel: 'API Container receives request' },
  { x: 624, y: 160, stageLabel: 'Docker DNS resolves postgres → 172.18.0.3' },
  { x: 784, y: 160, stageLabel: 'Database executes query privately' },
  { x: 460, y: 160, stageLabel: 'API builds JSON response' },
  { x: 106, y: 160, stageLabel: '200 OK returned to Browser' },
];

const DIRECT_DB_WAYPOINTS: Waypoint[] = [
  { x: 106, y: 160, stageLabel: 'External client attempts direct DB access' },
  { x: 106, y: 278, stageLabel: 'Targeting host port :5432 directly' },
  { x: 236, y: 278, stageLabel: 'Blocked at firewall — port 5432 is private' },
];

export function LabNetworkingTracer() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const [scenario, setScenario] = useState<Scenario>('idle');
  const [step, setStep] = useState(-1);
  const [pulseKey, setPulseKey] = useState(0);
  const [isDone, setIsDone] = useState(false);

  const timersRef = useRef<number[]>([]);

  const clearTimers = () => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  };

  useEffect(() => {
    return () => clearTimers();
  }, []);

  const handleReset = () => {
    clearTimers();
    setScenario('idle');
    setStep(-1);
    setIsDone(false);
  };

  const runUserRequest = () => {
    clearTimers();
    setScenario('user-request');
    setPulseKey((k) => k + 1);
    setStep(0);
    setIsDone(false);

    const schedule = [
      { idx: 1, ms: 90 },
      { idx: 2, ms: 620 },
      { idx: 3, ms: 1200 },
      { idx: 4, ms: 1780 },
      { idx: 5, ms: 2340 },
      { idx: 6, ms: 2860 },
    ];

    schedule.forEach(({ idx, ms }, i) => {
      const id = window.setTimeout(() => {
        setStep(idx);
        if (i === schedule.length - 1) {
          setIsDone(true);
        }
      }, ms);
      timersRef.current.push(id);
    });
  };

  const runDirectDbAccess = () => {
    clearTimers();
    setScenario('direct-db');
    setPulseKey((k) => k + 1);
    setStep(0);
    setIsDone(false);

    const t1 = window.setTimeout(() => setStep(1), 90);
    const t2 = window.setTimeout(() => {
      setStep(2);
      setIsDone(true);
    }, 580);

    timersRef.current.push(t1, t2);
  };

  const waypoints =
    scenario === 'user-request'
      ? USER_REQUEST_WAYPOINTS
      : scenario === 'direct-db'
        ? DIRECT_DB_WAYPOINTS
        : [];
  const activePoint = step >= 0 && step < waypoints.length ? waypoints[step] : null;

  // Derived visual highlights
  const isUserFlow = scenario === 'user-request';
  const isBlockedFlow = scenario === 'direct-db';
  const gateActive = isUserFlow && step >= 1;
  const apiActive = isUserFlow && step >= 2;
  const dnsResolved = isUserFlow && step >= 3;
  const dbActive = isUserFlow && step >= 4;
  const firewallTriggered = isBlockedFlow && step >= 2;

  // Museum-grade Light & Dark SVG palette
  const ink = isDark ? '#f5f5f7' : '#0f1115';
  const muted = isDark ? '#a1a1aa' : '#64748b';
  const sky = isDark ? '#38bdf8' : '#0284c7';
  const emerald = isDark ? '#34d399' : '#059669';
  const rose = isDark ? '#fb7185' : '#e11d48';
  const hairline = isDark ? 'rgba(255,255,255,0.12)' : 'rgba(15,23,42,0.1)';
  const wireBase = isDark ? 'rgba(255,255,255,0.16)' : 'rgba(15,23,42,0.14)';
  const cardBgTop = isDark ? '#1a1f2c' : '#ffffff';
  const cardBgBottom = isDark ? '#141822' : '#fafafa';
  const bridgeBg = isDark ? 'rgba(56,189,248,0.045)' : 'rgba(2,132,199,0.028)';
  const bridgeBorder = isDark ? 'rgba(56,189,248,0.22)' : 'rgba(2,132,199,0.2)';
  const pillSurface = isDark ? '#151821' : '#ffffff';

  const pulseColor = isBlockedFlow
    ? rose
    : isUserFlow && step >= 4
      ? emerald
      : sky;

  const takeawayText =
    scenario === 'idle'
      ? 'Only port :8080 is published to the outside world. Inside the private bridge, API reaches Postgres by name while the database stays hidden from the internet.'
      : isUserFlow
        ? isDone
          ? 'Request succeeded! Traffic entered through :8080, and Docker’s built-in DNS resolved postgres:5432 to 172.18.0.3 automatically — no hardcoded IP needed.'
          : activePoint?.stageLabel ?? 'Routing request through private bridge…'
        : firewallTriggered
          ? 'Safely blocked! Because Postgres has no published host port, external traffic stops dead at the bridge firewall — only containers inside app-net can reach it.'
          : 'External client trying to connect directly to Postgres on port :5432…';

  const resultStat =
    scenario === 'idle'
      ? { value: 'Ready', detail: 'Click a button above', tone: 'text-zinc-950 dark:text-zinc-50' }
      : isUserFlow
        ? isDone
          ? { value: '200 OK', detail: 'Resolved by name', tone: 'text-emerald-600 dark:text-emerald-400' }
          : { value: 'Routing…', detail: 'Via :8080 → bridge', tone: 'text-sky-600 dark:text-sky-400' }
        : firewallTriggered
          ? { value: 'Blocked', detail: 'Firewall protected DB', tone: 'text-rose-600 dark:text-rose-400' }
          : { value: 'Testing…', detail: 'Direct to :5432', tone: 'text-rose-600 dark:text-rose-400' };

  return (
    <InteractiveLab
      title="Private Bridge Network & Automatic DNS"
      subtitle="Trace how a browser reaches your API on :8080 and discovers Postgres by name — while direct external database access is blocked."
      onReset={handleReset}
      controls={
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={runUserRequest}
            className="inline-flex items-center gap-2 rounded-full bg-zinc-950 dark:bg-white px-4 py-2 text-sm font-semibold text-white dark:text-zinc-950 hover:opacity-90 shadow-xs transition cursor-pointer"
          >
            <Send className="h-4 w-4" />
            Send User Request
          </button>
          <button
            type="button"
            onClick={runDirectDbAccess}
            className="inline-flex items-center gap-2 rounded-full border border-rose-500/35 bg-rose-500/8 hover:bg-rose-500/15 px-4 py-2 text-sm font-semibold text-rose-700 dark:text-rose-300 transition cursor-pointer"
          >
            <ShieldAlert className="h-4 w-4" />
            Try Direct DB Access
          </button>
        </div>
      }
    >
      {/* Sculptural Private Bridge Topology Stage */}
      <div className="rounded-3xl border border-zinc-900/8 dark:border-white/10 bg-white dark:bg-[#151821] p-4 sm:p-7 shadow-[0_14px_40px_-24px_rgba(15,23,42,0.16)] overflow-x-auto">
        <svg
          viewBox="0 0 920 356"
          className="w-full min-w-[640px] h-auto select-none"
          role="img"
          aria-label="Private Docker Bridge Network showing Browser to port 8080 to API Container to postgres:5432 to Database Container, plus firewall blocking direct DB access"
        >
          <defs>
            <filter id="net-card-shadow" x="-18%" y="-20%" width="136%" height="150%">
              <feDropShadow
                dx="0"
                dy="8"
                stdDeviation="10"
                floodColor="#0f172a"
                floodOpacity={isDark ? '0.42' : '0.075'}
              />
            </filter>
            <linearGradient id="net-card-surface" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={cardBgTop} />
              <stop offset="100%" stopColor={cardBgBottom} />
            </linearGradient>
            <radialGradient id="net-pulse-glow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor={pulseColor} stopOpacity="0.45" />
              <stop offset="100%" stopColor={pulseColor} stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Subtle Public Zone Header */}
          <text
            x="106"
            y="54"
            textAnchor="middle"
            fontSize="11.5"
            fontFamily="JetBrains Mono, monospace"
            fontWeight="700"
            letterSpacing="0.1em"
            fill={muted}
          >
            PUBLIC INTERNET
          </text>

          {/* Private Docker Bridge Enclosure */}
          <rect
            x="276"
            y="26"
            width="620"
            height="304"
            rx="28"
            fill={bridgeBg}
            stroke={bridgeBorder}
            strokeWidth="1.6"
          />

          {/* Bridge Enclosure Top Labels */}
          <text
            x="306"
            y="54"
            fontSize="12"
            fontFamily="JetBrains Mono, monospace"
            fontWeight="700"
            letterSpacing="0.08em"
            fill={sky}
          >
            PRIVATE DOCKER BRIDGE · app-net
          </text>

          {/* Embedded DNS Status Pill inside Bridge */}
          <rect
            x="690"
            y="36"
            width="184"
            height="28"
            rx="14"
            fill={dnsResolved ? (isDark ? 'rgba(52,211,153,0.14)' : '#ecfdf5') : pillSurface}
            stroke={dnsResolved ? emerald : hairline}
            strokeWidth="1.3"
          />
          <circle cx="708" cy="50" r="4" fill={emerald} />
          <text
            x="720"
            y="54"
            fontSize="11.5"
            fontFamily="JetBrains Mono, monospace"
            fontWeight="600"
            fill={dnsResolved ? emerald : muted}
          >
            Embedded DNS · Active
          </text>

          {/* Main Wire: Browser -> :8080 Gate -> API Container */}
          <line
            x1="188"
            y1="160"
            x2="368"
            y2="160"
            stroke={gateActive ? sky : wireBase}
            strokeWidth={gateActive ? 3 : 2.2}
            strokeDasharray={gateActive ? '8 6' : undefined}
            className={gateActive ? 'animate-dash-flow' : undefined}
          />

          {/* Internal Wire: API Container -> postgres:5432 -> Database Container */}
          <line
            x1="552"
            y1="160"
            x2="696"
            y2="160"
            stroke={dnsResolved ? emerald : wireBase}
            strokeWidth={dnsResolved ? 3 : 2.2}
            strokeDasharray={dnsResolved ? '8 6' : undefined}
            className={dnsResolved ? 'animate-dash-flow' : undefined}
          />

          {/* Automatic DNS Lookup Callout above internal wire */}
          <line
            x1="624"
            y1="112"
            x2="624"
            y2="144"
            stroke={dnsResolved ? emerald : wireBase}
            strokeWidth="1.5"
            strokeDasharray="3 3"
          />
          <g opacity={dnsResolved ? 1 : 0.72}>
            <rect
              x="530"
              y="74"
              width="188"
              height="38"
              rx="19"
              fill={dnsResolved ? (isDark ? '#122922' : '#ecfdf5') : pillSurface}
              stroke={dnsResolved ? emerald : hairline}
              strokeWidth={dnsResolved ? 1.8 : 1.3}
              filter={dnsResolved ? 'url(#net-card-shadow)' : undefined}
            />
            <text
              x="624"
              y="97"
              textAnchor="middle"
              fontSize="12"
              fontFamily="JetBrains Mono, monospace"
              fontWeight="700"
              fill={dnsResolved ? emerald : muted}
            >
              postgres → 172.18.0.3
            </text>
          </g>

          {/* Wire Pill: postgres:5432 */}
          <rect
            x="564"
            y="144"
            width="120"
            height="32"
            rx="16"
            fill={pillSurface}
            stroke={dnsResolved ? emerald : hairline}
            strokeWidth={dnsResolved ? 1.7 : 1.3}
          />
          <text
            x="624"
            y="164"
            textAnchor="middle"
            fontSize="12.5"
            fontFamily="JetBrains Mono, monospace"
            fontWeight="700"
            fill={dnsResolved ? emerald : ink}
          >
            postgres:5432
          </text>

          {/* Direct DB Attack Path: Browser -> Firewall Wall */}
          <path
            d="M 106 214 L 106 262 Q 106 278 122 278 L 222 278"
            fill="none"
            stroke={isBlockedFlow ? rose : wireBase}
            strokeOpacity={isBlockedFlow ? 0.9 : 0.55}
            strokeWidth={isBlockedFlow ? 2.8 : 1.8}
            strokeDasharray="6 5"
          />

          {/* Ghost unreachable continuation inside bridge (stopped by firewall) */}
          <path
            d="M 332 278 L 768 278 Q 784 278 784 262 L 784 214"
            fill="none"
            stroke={isBlockedFlow ? rose : wireBase}
            strokeOpacity={isBlockedFlow ? 0.24 : 0.16}
            strokeWidth="1.6"
            strokeDasharray="4 6"
          />

          {/* Published Port Gate (:8080) sitting on the Bridge Wall */}
          <text
            x="276"
            y="128"
            textAnchor="middle"
            fontSize="10.5"
            fontFamily="JetBrains Mono, monospace"
            fontWeight="700"
            letterSpacing="0.06em"
            fill={gateActive ? sky : muted}
          >
            OPEN PORT
          </text>
          <g filter="url(#net-card-shadow)">
            <rect
              x="232"
              y="140"
              width="88"
              height="40"
              rx="20"
              fill={gateActive ? (isDark ? '#0e283b' : '#e0f2fe') : pillSurface}
              stroke={gateActive ? sky : hairline}
              strokeWidth={gateActive ? 2 : 1.5}
            />
            <text
              x="276"
              y="165"
              textAnchor="middle"
              fontSize="15"
              fontFamily="JetBrains Mono, monospace"
              fontWeight="700"
              fill={gateActive ? sky : ink}
            >
              :8080
            </text>
          </g>

          {/* Firewall Shield Barrier sitting on the Bridge Wall for Direct DB */}
          <g filter={firewallTriggered ? 'url(#net-card-shadow)' : undefined}>
            <rect
              x="220"
              y="258"
              width="112"
              height="40"
              rx="20"
              fill={
                firewallTriggered
                  ? isDark
                    ? '#35141e'
                    : '#fff1f2'
                  : pillSurface
              }
              stroke={firewallTriggered ? rose : hairline}
              strokeWidth={firewallTriggered ? 2.2 : 1.4}
            />
            <text
              x="276"
              y="283"
              textAnchor="middle"
              fontSize="13"
              fontFamily="JetBrains Mono, monospace"
              fontWeight="700"
              fill={firewallTriggered ? rose : muted}
            >
              {firewallTriggered ? '✕ BLOCKED' : 'No :5432'}
            </text>
          </g>
          <text
            x="276"
            y="316"
            textAnchor="middle"
            fontSize="11.5"
            fontFamily="Inter, sans-serif"
            fontWeight="500"
            fill={firewallTriggered ? rose : muted}
          >
            {firewallTriggered ? 'Firewall blocked direct DB access' : 'Host firewall boundary'}
          </text>

          {/* CARD 1: Browser */}
          <g filter="url(#net-card-shadow)">
            <rect
              x="24"
              y="106"
              width="164"
              height="108"
              rx="20"
              fill="url(#net-card-surface)"
              stroke={scenario !== 'idle' ? (isBlockedFlow ? rose : sky) : hairline}
              strokeWidth={scenario !== 'idle' ? 1.8 : 1.4}
            />
            <rect x="78" y="118" width="56" height="4" rx="2" fill={sky} fillOpacity="0.8" />
            <text
              x="106"
              y="152"
              textAnchor="middle"
              fontSize="18"
              fontFamily="Inter, sans-serif"
              fontWeight="700"
              fill={ink}
            >
              Browser
            </text>
            <text
              x="106"
              y="174"
              textAnchor="middle"
              fontSize="13"
              fontFamily="Inter, sans-serif"
              fill={muted}
            >
              External Client
            </text>
            <text
              x="106"
              y="198"
              textAnchor="middle"
              fontSize="12.5"
              fontFamily="JetBrains Mono, monospace"
              fontWeight="600"
              fill={sky}
            >
              localhost:8080
            </text>
          </g>

          {/* CARD 2: API Container */}
          <g filter="url(#net-card-shadow)">
            <rect
              x="368"
              y="106"
              width="184"
              height="108"
              rx="20"
              fill="url(#net-card-surface)"
              stroke={apiActive ? sky : hairline}
              strokeWidth={apiActive ? 2 : 1.4}
            />
            <rect x="432" y="118" width="56" height="4" rx="2" fill={sky} fillOpacity="0.85" />
            <text
              x="460"
              y="152"
              textAnchor="middle"
              fontSize="18"
              fontFamily="Inter, sans-serif"
              fontWeight="700"
              fill={ink}
            >
              API Container
            </text>
            <text
              x="460"
              y="174"
              textAnchor="middle"
              fontSize="13"
              fontFamily="Inter, sans-serif"
              fill={muted}
            >
              Listens on :3000
            </text>
            <text
              x="460"
              y="198"
              textAnchor="middle"
              fontSize="12.5"
              fontFamily="JetBrains Mono, monospace"
              fontWeight="600"
              fill={sky}
            >
              172.18.0.2
            </text>
          </g>

          {/* CARD 3: Database Container */}
          <g filter="url(#net-card-shadow)">
            <rect
              x="696"
              y="106"
              width="176"
              height="108"
              rx="20"
              fill="url(#net-card-surface)"
              stroke={dbActive ? emerald : hairline}
              strokeWidth={dbActive ? 2 : 1.4}
            />
            <rect x="756" y="118" width="56" height="4" rx="2" fill={emerald} fillOpacity="0.85" />
            <text
              x="784"
              y="152"
              textAnchor="middle"
              fontSize="18"
              fontFamily="Inter, sans-serif"
              fontWeight="700"
              fill={ink}
            >
              Database
            </text>
            <text
              x="784"
              y="174"
              textAnchor="middle"
              fontSize="13"
              fontFamily="JetBrains Mono, monospace"
              fill={muted}
            >
              postgres · :5432
            </text>
            <text
              x="784"
              y="198"
              textAnchor="middle"
              fontSize="12"
              fontFamily="Inter, sans-serif"
              fontWeight="600"
              fill={emerald}
            >
              Private · No Host Port
            </text>
          </g>

          {/* Smooth Glowing Travelling Pulse */}
          {activePoint && (
            <motion.g
              key={pulseKey}
              initial={{ x: waypoints[0].x, y: waypoints[0].y, opacity: 0.9 }}
              animate={{ x: activePoint.x, y: activePoint.y, opacity: 1 }}
              transition={{ duration: 0.5, ease: 'easeInOut' }}
            >
              <circle r="22" fill="url(#net-pulse-glow)" />
              <circle
                r="8"
                fill={pulseColor}
                stroke="#ffffff"
                strokeWidth="2.5"
              />
            </motion.g>
          )}
        </svg>
      </div>

      {/* Clean Spacious Telemetry Strip */}
      <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-zinc-900/8 dark:border-white/10 bg-white dark:bg-[#151821] px-5 py-4">
          <div className="text-sm font-medium text-zinc-500 dark:text-zinc-400">
            Published Host Port
          </div>
          <div className="mt-1.5 font-mono text-2xl font-bold text-zinc-950 dark:text-zinc-50">
            :8080
          </div>
          <div className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            Only API Container exposed
          </div>
        </div>

        <div className="rounded-2xl border border-zinc-900/8 dark:border-white/10 bg-white dark:bg-[#151821] px-5 py-4">
          <div className="text-sm font-medium text-zinc-500 dark:text-zinc-400">
            Automatic Name DNS
          </div>
          <div
            className={`mt-1.5 font-mono text-2xl font-bold transition-colors ${
              dnsResolved
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-zinc-950 dark:text-zinc-50'
            }`}
          >
            postgres
          </div>
          <div className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            {dnsResolved ? 'Resolved → 172.18.0.3' : 'Resolves inside app-net'}
          </div>
        </div>

        <div className="rounded-2xl border border-zinc-900/8 dark:border-white/10 bg-white dark:bg-[#151821] px-5 py-4">
          <div className="text-sm font-medium text-zinc-500 dark:text-zinc-400">
            Traffic Status
          </div>
          <div className={`mt-1.5 font-mono text-2xl font-bold ${resultStat.tone}`}>
            {resultStat.value}
          </div>
          <div className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            {resultStat.detail}
          </div>
        </div>
      </div>

      {/* Single Crisp Plain-English Takeaway Bar */}
      <div className="mt-4 rounded-2xl border border-zinc-900/8 dark:border-white/10 bg-white dark:bg-[#151821] px-6 py-4 flex flex-wrap items-center justify-between gap-4 shadow-[0_8px_24px_-16px_rgba(15,23,42,0.12)]">
        <div className="flex items-start sm:items-center gap-3 flex-1 min-w-[240px]">
          {firewallTriggered ? (
            <ShieldCheck className="h-5 w-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5 sm:mt-0" />
          ) : isUserFlow && isDone ? (
            <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5 sm:mt-0" />
          ) : (
            <Lock className="h-5 w-5 text-sky-600 dark:text-sky-400 shrink-0 mt-0.5 sm:mt-0" />
          )}
          <p className="text-sm sm:text-base text-zinc-700 dark:text-zinc-300 leading-relaxed">
            {takeawayText}
          </p>
        </div>

        <span
          className={`inline-flex items-center rounded-full px-3.5 py-1.5 font-mono text-xs font-bold shrink-0 ${
            firewallTriggered
              ? 'bg-rose-500/12 text-rose-700 dark:text-rose-300'
              : isUserFlow && isDone
                ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300'
                : 'bg-sky-500/10 text-sky-700 dark:text-sky-300'
          }`}
        >
          {firewallTriggered
            ? 'DB Unreachable Outside'
            : isUserFlow && isDone
              ? 'Zero Hardcoded IPs'
              : 'Private Bridge'}
        </span>
      </div>
    </InteractiveLab>
  );
}
