import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  CheckCircle2,
  Globe,
  Network,
  Send,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import { InteractiveLab } from '../../components/LearningBlocks';

type NetMode = 'custom' | 'default' | 'host' | 'none';
type RequestScenario = 'web-to-api' | 'host-to-web' | 'api-to-db';

interface HopStep {
  x: number;
  y: number;
  log: string;
  tone: 'info' | 'success' | 'error' | 'warn';
}

const MODE_CONFIG: Record<
  NetMode,
  {
    label: string;
    short: string;
    subnet: string;
    dnsEnabled: boolean;
    badge: string;
    summary: string;
  }
> = {
  custom: {
    label: 'Custom Bridge (app-net)',
    short: 'Custom Bridge',
    subnet: '172.18.0.0/16',
    dnsEnabled: true,
    badge: 'Recommended · Auto DNS',
    summary:
      'Docker Compose creates one automatically! Embedded DNS at 127.0.0.11 resolves container names like `api` and `db` without hardcoding IPs.',
  },
  default: {
    label: 'Default Bridge (docker0)',
    short: 'Default Bridge',
    subnet: '172.17.0.0/16',
    dnsEnabled: false,
    badge: 'Legacy · No Name DNS',
    summary:
      'Containers created with plain `docker run` land here. They can only talk via fragile raw IPs (172.17.0.3), NOT container names!',
  },
  host: {
    label: 'Host Network (--network host)',
    short: 'Host Mode',
    subnet: 'Host NIC (127.0.0.1)',
    dnsEnabled: false,
    badge: 'No NAT · Port Collisions',
    summary:
      'Removes network isolation completely. Containers share the host’s loopback & ports directly — fast, but two apps cannot both listen on :3000.',
  },
  none: {
    label: 'None (--network none)',
    short: 'None (Air-Gap)',
    subnet: 'lo only (127.0.0.1)',
    dnsEnabled: false,
    badge: 'Zero Network · Air-Gapped',
    summary:
      'Attaches only a loopback device. Zero inbound or outbound connectivity — ideal for security-sensitive offline batch jobs.',
  },
};

// Coordinates inside 700x320 SVG
const POS = {
  host: { x: 350, y: 42 },
  bridge: { x: 350, y: 146 },
  dns: { x: 585, y: 146 },
  web: { x: 130, y: 262 },
  api: { x: 350, y: 262 },
  db: { x: 570, y: 262 },
};

function buildTrace(mode: NetMode, scenario: RequestScenario): {
  hops: HopStep[];
  succeeded: boolean;
  verdict: string;
} {
  if (mode === 'none') {
    if (scenario === 'host-to-web') {
      return {
        succeeded: false,
        verdict: 'Connection Refused — container has no eth0 interface (--network none).',
        hops: [
          { x: POS.host.x, y: POS.host.y, log: 'Host sends HTTP GET http://localhost:8080', tone: 'info' },
          { x: POS.bridge.x, y: POS.bridge.y, log: 'ERROR: Port -p 8080:3000 ignored — container has no network interface!', tone: 'error' },
        ],
      };
    }
    const start = scenario === 'web-to-api' ? POS.web : POS.api;
    const label = scenario === 'web-to-api' ? 'web → http://api:3000' : 'api → db:5432';
    return {
      succeeded: false,
      verdict: 'ENETUNREACH — Container is completely air-gapped (--network none).',
      hops: [
        { x: start.x, y: start.y, log: `Socket open: ${label}`, tone: 'info' },
        { x: start.x, y: start.y - 36, log: 'BLOCKED: Only loopback (lo) exists. Network is unreachable (ENETUNREACH).', tone: 'error' },
      ],
    };
  }

  if (mode === 'host') {
    if (scenario === 'host-to-web') {
      return {
        succeeded: true,
        verdict: '200 OK directly via Host Stack — no docker0 bridge or iptables NAT hop!',
        hops: [
          { x: POS.host.x, y: POS.host.y, log: 'Host connects directly to localhost:3000 (no -p NAT needed)', tone: 'info' },
          { x: POS.web.x, y: POS.web.y, log: 'web receives packet directly on host network namespace', tone: 'success' },
          { x: POS.host.x, y: POS.host.y, log: 'HTTP 200 OK (lowest latency, zero bridge overhead)', tone: 'success' },
        ],
      };
    }
    if (scenario === 'web-to-api') {
      return {
        succeeded: false,
        verdict: 'DNS failed (`api` unknown) + Port :3000 conflict on shared Host stack!',
        hops: [
          { x: POS.web.x, y: POS.web.y, log: 'web requests http://api:3000', tone: 'info' },
          { x: POS.host.x, y: POS.host.y, log: 'FAIL: Host /etc/resolv.conf has no Docker DNS for "api" (and both web & api fight over host port :3000!)', tone: 'error' },
        ],
      };
    }
    return {
      succeeded: false,
      verdict: 'Hostname `db` cannot resolve in host mode — must use localhost:5432 directly.',
      hops: [
        { x: POS.api.x, y: POS.api.y, log: 'api queries postgres://db:5432', tone: 'info' },
        { x: POS.host.x, y: POS.host.y, log: 'NXDOMAIN: No Docker embedded DNS in --network host mode (use 127.0.0.1:5432)', tone: 'warn' },
      ],
    };
  }

  if (mode === 'default') {
    if (scenario === 'host-to-web') {
      return {
        succeeded: true,
        verdict: '200 OK — Host port :8080 forwarded via iptables DNAT through docker0 → web:3000.',
        hops: [
          { x: POS.host.x, y: POS.host.y, log: 'Host sends GET http://localhost:8080', tone: 'info' },
          { x: POS.bridge.x, y: POS.bridge.y, log: 'iptables DNAT rewrites :8080 → 172.17.0.2:3000 on docker0 bridge', tone: 'info' },
          { x: POS.web.x, y: POS.web.y, log: 'Packet arrives via veth0a → web (172.17.0.2:3000)', tone: 'success' },
          { x: POS.host.x, y: POS.host.y, log: 'HTTP 200 OK returned to Host browser', tone: 'success' },
        ],
      };
    }
    const start = scenario === 'web-to-api' ? POS.web : POS.api;
    const targetName = scenario === 'web-to-api' ? 'api' : 'db';
    const rawIp = scenario === 'web-to-api' ? '172.17.0.3' : '172.17.0.4';
    return {
      succeeded: false,
      verdict: `NXDOMAIN! Default bridge (docker0) disables automatic container DNS for "${targetName}".`,
      hops: [
        { x: start.x, y: start.y, log: `Container tries to resolve hostname "${targetName}"`, tone: 'info' },
        { x: POS.bridge.x, y: POS.bridge.y, log: `Crosses veth pair to default docker0 bridge (172.17.0.1)`, tone: 'info' },
        { x: POS.dns.x, y: POS.dns.y, log: `FAIL: Default bridge has NO embedded container DNS! Only raw IP ${rawIp} works. Use a Custom Bridge instead!`, tone: 'error' },
      ],
    };
  }

  // mode === 'custom' (app-net)
  if (scenario === 'host-to-web') {
    return {
      succeeded: true,
      verdict: '200 OK — Published port -p 8080:3000 traverses NAT → app-net → veth → web.',
      hops: [
        { x: POS.host.x, y: POS.host.y, log: 'Host browser requests http://localhost:8080', tone: 'info' },
        { x: POS.bridge.x, y: POS.bridge.y, log: 'docker-proxy / iptables DNAT maps :8080 → 172.18.0.2:3000 on app-net', tone: 'info' },
        { x: POS.web.x, y: POS.web.y, log: 'Delivered through veth0a → web eth0 (172.18.0.2:3000)', tone: 'success' },
        { x: POS.host.x, y: POS.host.y, log: 'HTTP 200 OK — db (:5432) stays safely unexposed to Host!', tone: 'success' },
      ],
    };
  }

  if (scenario === 'web-to-api') {
    return {
      succeeded: true,
      verdict: '200 OK — Embedded DNS (127.0.0.11) resolved `api` → 172.18.0.3 across app-net!',
      hops: [
        { x: POS.web.x, y: POS.web.y, log: 'web (172.18.0.2) initiates GET http://api:3000', tone: 'info' },
        { x: POS.dns.x, y: POS.dns.y, log: 'Docker Embedded DNS (127.0.0.11) resolves "api" → 172.18.0.3', tone: 'success' },
        { x: POS.bridge.x, y: POS.bridge.y, log: 'L2 virtual switch (app-net) routes veth0a → veth0b', tone: 'info' },
        { x: POS.api.x, y: POS.api.y, log: 'api (172.18.0.3:3000) processes request & replies 200 OK', tone: 'success' },
        { x: POS.web.x, y: POS.web.y, log: 'web receives JSON response in 0.4 ms!', tone: 'success' },
      ],
    };
  }

  return {
    succeeded: true,
    verdict: 'SQL OK — `api` resolved `db` → 172.18.0.4 privately inside app-net (never exposed on Host!).',
    hops: [
      { x: POS.api.x, y: POS.api.y, log: 'api (172.18.0.3) connects to postgres://db:5432', tone: 'info' },
      { x: POS.dns.x, y: POS.dns.y, log: 'Docker Embedded DNS (127.0.0.11) resolves "db" → 172.18.0.4', tone: 'success' },
      { x: POS.bridge.x, y: POS.bridge.y, log: 'app-net bridge forwards packet via veth0b → veth0c', tone: 'info' },
      { x: POS.db.x, y: POS.db.y, log: 'db (172.18.0.4:5432) executes query & returns rows', tone: 'success' },
      { x: POS.api.x, y: POS.api.y, log: 'Query result delivered privately inside app-net', tone: 'success' },
    ],
  };
}

export function LabNetworkingTracer() {
  const [mode, setMode] = useState<NetMode>('custom');
  const [activeHopIdx, setActiveHopIdx] = useState<number>(-1);
  const [traceLogs, setTraceLogs] = useState<HopStep[]>([]);
  const [currentTrace, setCurrentTrace] = useState<{
    hops: HopStep[];
    succeeded: boolean;
    verdict: string;
  } | null>(null);
  const [isTracing, setIsTracing] = useState(false);
  const timersRef = useRef<number[]>([]);

  const clearTimers = () => {
    for (const id of timersRef.current) window.clearTimeout(id);
    timersRef.current = [];
  };

  useEffect(() => {
    return () => clearTimers();
  }, []);

  const resetTrace = () => {
    clearTimers();
    setIsTracing(false);
    setActiveHopIdx(-1);
    setTraceLogs([]);
    setCurrentTrace(null);
  };

  const triggerRequest = (scenario: RequestScenario, targetMode: NetMode = mode) => {
    clearTimers();
    const trace = buildTrace(targetMode, scenario);
    setCurrentTrace(trace);
    setTraceLogs([]);
    setActiveHopIdx(0);
    setIsTracing(true);

    trace.hops.forEach((hop, idx) => {
      const t = window.setTimeout(() => {
        setActiveHopIdx(idx);
        setTraceLogs((prev) => [...prev, hop]);
        if (idx === trace.hops.length - 1) {
          setIsTracing(false);
        }
      }, idx * 650);
      timersRef.current.push(t);
    });
  };

  const handleModeChange = (nextMode: NetMode) => {
    setMode(nextMode);
    resetTrace();
  };

  const cfg = MODE_CONFIG[mode];
  const ipPrefix = mode === 'custom' ? '172.18.0' : mode === 'default' ? '172.17.0' : null;
  const activePacket =
    currentTrace && activeHopIdx >= 0 ? currentTrace.hops[activeHopIdx] : null;
  const packetFailed =
    activePacket?.tone === 'error' || activePacket?.tone === 'warn';

  return (
    <InteractiveLab
      title="Docker Networking Packet Tracer"
      subtitle="Switch between Custom Bridge, Default Bridge, Host, and None — then fire a request to watch DNS resolution, veth pairs, and NAT routing live."
      badge="Lab 05 · Virtual Networking"
      onReset={resetTrace}
    >
      {/* Mode Selector */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 mb-4">
        {(['custom', 'default', 'host', 'none'] as NetMode[]).map((m) => {
          const active = mode === m;
          return (
            <button
              key={m}
              type="button"
              onClick={() => handleModeChange(m)}
              className={`rounded-xl border px-3 py-2 text-left transition cursor-pointer ${
                active
                  ? m === 'custom'
                    ? 'border-emerald-500 bg-emerald-500/12 ring-2 ring-emerald-500/20'
                    : m === 'default'
                      ? 'border-amber-500 bg-amber-500/12 ring-2 ring-amber-500/20'
                      : m === 'host'
                        ? 'border-sky-500 bg-sky-500/12 ring-2 ring-sky-500/20'
                        : 'border-rose-500 bg-rose-500/12 ring-2 ring-rose-500/20'
                  : 'border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-zinc-300 dark:hover:border-slate-700'
              }`}
            >
              <div className="text-xs font-bold text-slate-900 dark:text-white">
                {MODE_CONFIG[m].short}
              </div>
              <div className="font-mono text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                {MODE_CONFIG[m].badge}
              </div>
            </button>
          );
        })}
      </div>

      {/* Packet Trigger Action Bar */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => triggerRequest('web-to-api')}
            className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 px-3 py-1.5 text-xs font-bold text-white shadow-xs transition cursor-pointer"
          >
            <Send className="h-3.5 w-3.5" />
            Send: web → http://api:3000
          </button>
          <button
            type="button"
            onClick={() => triggerRequest('host-to-web')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 dark:border-slate-700 bg-zinc-50 dark:bg-slate-800 hover:bg-zinc-100 dark:hover:bg-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200 transition cursor-pointer"
          >
            <Globe className="h-3.5 w-3.5 text-emerald-500" />
            External: Host :8080 → web
          </button>
          <button
            type="button"
            onClick={() => triggerRequest('api-to-db')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 dark:border-slate-700 bg-zinc-50 dark:bg-slate-800 hover:bg-zinc-100 dark:hover:bg-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200 transition cursor-pointer"
          >
            <Network className="h-3.5 w-3.5 text-violet-500" />
            Query: api → db:5432
          </button>
        </div>
        <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
          Subnet: <strong className="text-slate-800 dark:text-slate-200">{cfg.subnet}</strong>
        </span>
      </div>

      {/* Live Topology SVG */}
      <div className="rounded-2xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-950/75 p-3 sm:p-4 overflow-x-auto">
        <svg
          viewBox="0 0 700 320"
          className="w-full min-w-[560px] h-auto select-none"
          role="img"
          aria-label="Docker virtual networking topology"
        >
          {/* Connection lines */}
          {/* Host <-> Bridge */}
          <line
            x1={POS.host.x}
            y1={POS.host.y + 24}
            x2={POS.bridge.x}
            y2={POS.bridge.y - 26}
            className={
              mode === 'none'
                ? 'stroke-rose-300 dark:stroke-rose-900'
                : 'stroke-sky-400/70 dark:stroke-sky-500/60 animate-dash-flow-slow'
            }
            strokeWidth={2}
            strokeDasharray={mode === 'host' ? 'none' : '5 5'}
          />
          <rect
            x={POS.host.x - 54}
            y={82}
            width={108}
            height={18}
            rx={6}
            className="fill-zinc-100 dark:fill-slate-900 stroke-zinc-200 dark:stroke-slate-800"
          />
          <text
            x={POS.host.x}
            y={94}
            textAnchor="middle"
            className="font-mono text-[9.5px] font-semibold fill-slate-600 dark:fill-slate-300"
          >
            {mode === 'host'
              ? 'direct host NIC'
              : mode === 'none'
                ? 'no port publish'
                : '-p 8080:3000 (NAT)'}
          </text>

          {/* Bridge <-> Embedded DNS */}
          <line
            x1={POS.bridge.x + 88}
            y1={POS.bridge.y}
            x2={POS.dns.x - 74}
            y2={POS.dns.y}
            className={
              cfg.dnsEnabled
                ? 'stroke-emerald-500 animate-dash-flow'
                : 'stroke-slate-300 dark:stroke-slate-700'
            }
            strokeWidth={2}
            strokeDasharray="4 4"
          />

          {/* Bridge <-> Containers (veth pairs) */}
          {[
            { pos: POS.web, veth: 'veth0a' },
            { pos: POS.api, veth: 'veth0b' },
            { pos: POS.db, veth: 'veth0c' },
          ].map(({ pos, veth }) => (
            <g key={veth}>
              <line
                x1={mode === 'host' ? POS.host.x : POS.bridge.x}
                y1={mode === 'host' ? POS.host.y + 24 : POS.bridge.y + 26}
                x2={pos.x}
                y2={pos.y - 30}
                className={
                  mode === 'none'
                    ? 'stroke-rose-300/60 dark:stroke-rose-900/60'
                    : mode === 'custom'
                      ? 'stroke-sky-400/75 dark:stroke-sky-500/65'
                      : 'stroke-slate-300 dark:stroke-slate-700'
                }
                strokeWidth={2}
                strokeDasharray={mode === 'none' ? '3 6' : 'none'}
              />
              {mode !== 'host' && (
                <text
                  x={(POS.bridge.x + pos.x) / 2 + (pos.x < 350 ? -16 : pos.x > 350 ? 16 : 22)}
                  y={204}
                  textAnchor="middle"
                  className="font-mono text-[9px] fill-slate-500 dark:fill-slate-400"
                >
                  {mode === 'none' ? 'air-gapped' : veth}
                </text>
              )}
            </g>
          ))}

          {/* NODE: Host Machine */}
          <g transform={`translate(${POS.host.x - 105}, ${POS.host.y - 24})`}>
            <rect
              width={210}
              height={48}
              rx={12}
              className="fill-slate-900 dark:fill-slate-800 stroke-slate-700"
              strokeWidth={1.5}
            />
            <text
              x={105}
              y={21}
              textAnchor="middle"
              className="font-sans text-[12px] font-bold fill-white"
            >
              Host Machine (localhost:8080)
            </text>
            <text
              x={105}
              y={37}
              textAnchor="middle"
              className="font-mono text-[9.5px] fill-sky-300"
            >
              eth0 · External Traffic Entry
            </text>
          </g>

          {/* NODE: Virtual Switch / Bridge */}
          <g
            transform={`translate(${POS.bridge.x - 88}, ${POS.bridge.y - 26})`}
            opacity={mode === 'host' || mode === 'none' ? 0.35 : 1}
          >
            <rect
              width={176}
              height={52}
              rx={12}
              className={
                mode === 'custom'
                  ? 'fill-emerald-50 dark:fill-emerald-950/60 stroke-emerald-500'
                  : 'fill-amber-50 dark:fill-amber-950/50 stroke-amber-500'
              }
              strokeWidth={2}
            />
            <text
              x={88}
              y={22}
              textAnchor="middle"
              className="font-mono text-[11.5px] font-bold fill-slate-900 dark:fill-white"
            >
              {mode === 'custom'
                ? 'Bridge: app-net'
                : mode === 'default'
                  ? 'Bridge: docker0'
                  : mode === 'host'
                    ? 'Bridge Bypassed'
                    : 'No Bridge'}
            </text>
            <text
              x={88}
              y={39}
              textAnchor="middle"
              className="font-mono text-[9.5px] fill-slate-600 dark:fill-slate-300"
            >
              {mode === 'custom'
                ? 'gw 172.18.0.1 · L2 Switch'
                : mode === 'default'
                  ? 'gw 172.17.0.1 · Legacy'
                  : 'Inactive in this mode'}
            </text>
          </g>

          {/* NODE: Embedded Docker DNS */}
          <g transform={`translate(${POS.dns.x - 74}, ${POS.dns.y - 24})`}>
            <rect
              width={148}
              height={48}
              rx={12}
              className={
                cfg.dnsEnabled
                  ? 'fill-emerald-50 dark:fill-emerald-950/60 stroke-emerald-500'
                  : 'fill-zinc-100 dark:fill-slate-900 stroke-rose-400/70'
              }
              strokeWidth={1.8}
              strokeDasharray={cfg.dnsEnabled ? undefined : '4 4'}
            />
            <text
              x={74}
              y={20}
              textAnchor="middle"
              className={`font-mono text-[11px] font-bold ${
                cfg.dnsEnabled
                  ? 'fill-emerald-800 dark:fill-emerald-300'
                  : 'fill-rose-600 dark:fill-rose-400'
              }`}
            >
              Docker DNS
            </text>
            <text
              x={74}
              y={36}
              textAnchor="middle"
              className="font-mono text-[9.5px] fill-slate-600 dark:fill-slate-400"
            >
              {cfg.dnsEnabled ? '127.0.0.11 · ACTIVE' : 'DISABLED'}
            </text>
          </g>

          {/* Container Nodes: web, api, db */}
          {[
            {
              id: 'web',
              pos: POS.web,
              port: ':3000',
              ip: ipPrefix ? `${ipPrefix}.2` : mode === 'host' ? 'host:3000' : 'lo only',
              tag: 'Frontend',
            },
            {
              id: 'api',
              pos: POS.api,
              port: ':3000',
              ip: ipPrefix ? `${ipPrefix}.3` : mode === 'host' ? 'PORT CONFLICT!' : 'lo only',
              tag: 'Backend',
            },
            {
              id: 'db',
              pos: POS.db,
              port: ':5432',
              ip: ipPrefix ? `${ipPrefix}.4` : mode === 'host' ? 'host:5432' : 'lo only',
              tag: 'Private DB',
            },
          ].map((c) => (
            <g key={c.id} transform={`translate(${c.pos.x - 68}, ${c.pos.y - 30})`}>
              <rect
                width={136}
                height={60}
                rx={13}
                className="fill-white dark:fill-slate-900 stroke-sky-400 dark:stroke-sky-600"
                strokeWidth={1.8}
              />
              <circle cx={15} cy={19} r={4} className="fill-emerald-500" />
              <text
                x={25}
                y={23}
                className="font-mono text-[12px] font-bold fill-slate-900 dark:fill-white"
              >
                {c.id}
              </text>
              <text
                x={124}
                y={22}
                textAnchor="end"
                className="font-mono text-[9.5px] fill-sky-600 dark:fill-sky-400 font-semibold"
              >
                {c.port}
              </text>
              <text
                x={14}
                y={40}
                className={`font-mono text-[9.5px] ${
                  c.ip.includes('CONFLICT')
                    ? 'fill-rose-500 font-bold'
                    : 'fill-slate-500 dark:fill-slate-400'
                }`}
              >
                {c.ip}
              </text>
              <text
                x={14}
                y={52}
                className="font-sans text-[9px] fill-slate-400 dark:fill-slate-500"
              >
                {c.tag}
              </text>
            </g>
          ))}

          {/* Animated Travelling Packet */}
          {activePacket && (
            <motion.g
              animate={{ x: activePacket.x, y: activePacket.y }}
              initial={{ x: currentTrace?.hops[0]?.x ?? 0, y: currentTrace?.hops[0]?.y ?? 0 }}
              transition={{ type: 'spring', stiffness: 170, damping: 20 }}
            >
              <circle
                r={14}
                fill={packetFailed ? 'rgba(244,63,94,0.22)' : 'rgba(14,165,233,0.25)'}
              />
              <circle
                r={7}
                fill={packetFailed ? '#e11d48' : '#0284c7'}
                stroke="#ffffff"
                strokeWidth={2}
              />
            </motion.g>
          )}
        </svg>
      </div>

      {/* Mode Explanation + Live Hop Trace */}
      <div className="mt-4 grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5 rounded-xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5">
          <div className="text-xs font-bold text-slate-900 dark:text-white mb-1">
            {cfg.label}
          </div>
          <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            {cfg.summary}
          </p>
        </div>

        <div className="lg:col-span-7 rounded-xl border border-slate-800 bg-[#0d1117] text-slate-100 p-3.5 font-mono text-xs">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2 mb-2">
            <span className="text-slate-300 font-bold">Live Packet Trace</span>
            {isTracing ? (
              <span className="text-sky-400 animate-pulse text-[11px]">routing packet...</span>
            ) : currentTrace ? (
              <span
                className={`inline-flex items-center gap-1 text-[11px] font-bold ${
                  currentTrace.succeeded ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {currentTrace.succeeded ? (
                  <CheckCircle2 className="h-3.5 w-3.5" />
                ) : (
                  <XCircle className="h-3.5 w-3.5" />
                )}
                {currentTrace.succeeded ? 'DELIVERED' : 'FAILED'}
              </span>
            ) : (
              <span className="text-slate-500 text-[11px]">idle</span>
            )}
          </div>

          {traceLogs.length === 0 ? (
            <div className="py-4 text-center text-slate-400 font-sans text-xs">
              Click <strong>Send: web → http://api:3000</strong> above to trace a live packet!
            </div>
          ) : (
            <div className="space-y-1.5">
              {traceLogs.map((step, i) => (
                <motion.div
                  key={`${i}-${step.log}`}
                  initial={{ opacity: 0, x: -6 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="flex items-start gap-2 text-[11.5px]"
                >
                  <span className="text-slate-500 shrink-0">[{i + 1}]</span>
                  <span
                    className={
                      step.tone === 'success'
                        ? 'text-emerald-300'
                        : step.tone === 'error'
                          ? 'text-rose-300'
                          : step.tone === 'warn'
                            ? 'text-amber-300'
                            : 'text-sky-300'
                    }
                  >
                    {step.log}
                  </span>
                </motion.div>
              ))}
              {!isTracing && currentTrace && (
                <div
                  className={`mt-2.5 pt-2 border-t border-slate-800 flex items-center gap-2 font-sans text-xs font-semibold ${
                    currentTrace.succeeded ? 'text-emerald-300' : 'text-rose-300'
                  }`}
                >
                  {currentTrace.succeeded ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                  ) : mode === 'default' ? (
                    <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400" />
                  ) : (
                    <ShieldAlert className="h-4 w-4 shrink-0" />
                  )}
                  <span>{currentTrace.verdict}</span>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </InteractiveLab>
  );
}
