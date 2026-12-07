import { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Globe, Lock, Send, Server, ShieldCheck, Zap } from 'lucide-react';

interface HopMetric {
  id: 'browser' | 'dns' | 'edge' | 'origin';
  label: string;
  sublabel: string;
  latencyMs: number;
}

interface TraceLine {
  id: number;
  tag: string;
  text: string;
  ms: number;
  tone: 'emerald' | 'sky' | 'violet' | 'teal';
}

const NODE_POSITIONS = [
  { id: 'browser' as const, x: 46, y: 66, label: 'Browser', sublabel: 'Client' },
  { id: 'dns' as const, x: 162, y: 66, label: 'DNS', sublabel: '1.1.1.1' },
  { id: 'edge' as const, x: 278, y: 66, label: 'Edge TLS', sublabel: 'TLS 1.3' },
  { id: 'origin' as const, x: 394, y: 66, label: 'Origin', sublabel: 'API 200' },
];

export function HeroPacketTracer() {
  const [phase, setPhase] = useState<number>(0); // 0 idle/done, 1 browser->dns, 2 dns->edge, 3 edge->origin, 4 origin->browser
  const [packetCount, setPacketCount] = useState<number>(1);
  const [isSending, setIsSending] = useState<boolean>(false);
  const [metrics, setMetrics] = useState<HopMetric[]>([
    { id: 'browser', label: 'Browser', sublabel: 'Client', latencyMs: 1 },
    { id: 'dns', label: 'DNS', sublabel: '1.1.1.1', latencyMs: 14 },
    { id: 'edge', label: 'Edge TLS', sublabel: 'TLS 1.3', latencyMs: 21 },
    { id: 'origin', label: 'Origin', sublabel: 'API 200', latencyMs: 18 },
  ]);
  const [traces, setTraces] = useState<TraceLine[]>([
    { id: 1, tag: 'DNS', text: 'A api.oneuptime.com → 104.21.48.12', ms: 14, tone: 'sky' },
    { id: 2, tag: 'TLS', text: 'TLS 1.3 X25519 + AES-256-GCM (1-RTT)', ms: 21, tone: 'violet' },
    { id: 3, tag: 'HTTP', text: 'GET /v1/health → 200 OK (412 B)', ms: 18, tone: 'emerald' },
  ]);

  const timersRef = useRef<number[]>([]);

  const clearTimers = useCallback(() => {
    for (const t of timersRef.current) {
      window.clearTimeout(t);
    }
    timersRef.current = [];
  }, []);

  const triggerPacket = useCallback(() => {
    clearTimers();
    setIsSending(true);
    setPhase(1);

    const dnsMs = 9 + Math.floor(Math.random() * 11);
    const edgeMs = 16 + Math.floor(Math.random() * 12);
    const originMs = 13 + Math.floor(Math.random() * 14);
    const seqId = Date.now();

    setMetrics([
      { id: 'browser', label: 'Browser', sublabel: 'Client', latencyMs: 1 },
      { id: 'dns', label: 'DNS', sublabel: '1.1.1.1', latencyMs: dnsMs },
      { id: 'edge', label: 'Edge TLS', sublabel: 'TLS 1.3', latencyMs: edgeMs },
      { id: 'origin', label: 'Origin', sublabel: 'API 200', latencyMs: originMs },
    ]);

    setTraces([
      {
        id: seqId + 1,
        tag: 'DNS',
        text: 'Query A api.oneuptime.com → 104.21.48.12',
        ms: dnsMs,
        tone: 'sky',
      },
    ]);

    const t1 = window.setTimeout(() => {
      setPhase(2);
      setTraces((prev) => [
        ...prev,
        {
          id: seqId + 2,
          tag: 'TLS',
          text: 'TCP SYN/ACK + TLS 1.3 ECDHE locked',
          ms: edgeMs,
          tone: 'violet',
        },
      ]);
    }, 520);

    const t2 = window.setTimeout(() => {
      setPhase(3);
      setTraces((prev) => [
        ...prev,
        {
          id: seqId + 3,
          tag: 'HTTP',
          text: 'GET /v1/health → 200 OK (encrypted)',
          ms: originMs,
          tone: 'emerald',
        },
      ]);
    }, 1060);

    const t3 = window.setTimeout(() => {
      setPhase(4);
    }, 1580);

    const t4 = window.setTimeout(() => {
      setPhase(0);
      setIsSending(false);
      setPacketCount((c) => c + 1);
    }, 2220);

    timersRef.current = [t1, t2, t3, t4];
  }, [clearTimers]);

  useEffect(() => {
    // Auto-run a clean first pulse right after mount
    const startTimer = window.setTimeout(() => {
      triggerPacket();
    }, 650);
    return () => {
      window.clearTimeout(startTimer);
      clearTimers();
    };
  }, [triggerPacket, clearTimers]);

  const totalMs = metrics.reduce((acc, m) => acc + m.latencyMs, 0);

  // Determine packet dot X/Y coordinates along the SVG track
  const getPacketCoords = (): { cx: number; cy: number; visible: boolean; color: string; label: string } => {
    switch (phase) {
      case 1:
        return { cx: 162, cy: 66, visible: true, color: '#0ea5e9', label: 'DNS' };
      case 2:
        return { cx: 278, cy: 66, visible: true, color: '#8b5cf6', label: 'TLS' };
      case 3:
        return { cx: 394, cy: 66, visible: true, color: '#10b981', label: 'GET' };
      case 4:
        return { cx: 46, cy: 108, visible: true, color: '#14b8a6', label: '200' };
      default:
        return { cx: 46, cy: 66, visible: false, color: '#10b981', label: '' };
    }
  };

  const packet = getPacketCoords();

  const renderNodeIcon = (id: HopMetric['id']) => {
    switch (id) {
      case 'browser':
        return <Globe className="h-3.5 w-3.5" />;
      case 'dns':
        return <Zap className="h-3.5 w-3.5" />;
      case 'edge':
        return <Lock className="h-3.5 w-3.5" />;
      case 'origin':
        return <Server className="h-3.5 w-3.5" />;
    }
  };

  return (
    <div className="relative overflow-hidden rounded-2xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900/95 shadow-[0_14px_40px_rgba(15,23,42,0.08)] dark:shadow-[0_18px_48px_rgba(0,0,0,0.45)]">
      {/* Top chrome bar */}
      <div className="flex items-center justify-between gap-2 border-b border-zinc-200/80 dark:border-slate-800 bg-zinc-50/90 dark:bg-slate-950/80 px-4 py-2.5">
        <div className="flex items-center gap-2 min-w-0">
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 animate-pulse shrink-0" />
          <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 truncate">
            Live HTTPS Packet Tracer
          </span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10.5px] font-bold text-emerald-700 dark:text-emerald-300">
            RTT {totalMs}ms
          </span>
          <button
            type="button"
            onClick={triggerPacket}
            disabled={isSending}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 px-2.5 py-1 text-[11px] font-bold text-white shadow-xs transition cursor-pointer"
          >
            <Send className="h-3 w-3" />
            {isSending ? 'In Flight...' : 'Send Packet'}
          </button>
        </div>
      </div>

      {/* Animated SVG Packet Topology */}
      <div className="bg-dot-grid px-3 pt-4 pb-3">
        <div className="relative">
          <svg
            viewBox="0 0 440 132"
            className="w-full h-auto overflow-visible"
            role="img"
            aria-label="Animated HTTPS packet trace across Browser, DNS, Edge TLS, and Origin"
          >
            {/* Forward dashed backbone track */}
            <line
              x1={46}
              y1={66}
              x2={394}
              y2={66}
              stroke="currentColor"
              className="text-zinc-300 dark:text-slate-700"
              strokeWidth={2.5}
              strokeDasharray="6 6"
            />

            {/* Active lit segments */}
            {phase >= 1 && (
              <motion.line
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.4 }}
                x1={46}
                y1={66}
                x2={162}
                y2={66}
                stroke="#0ea5e9"
                strokeWidth={3}
              />
            )}
            {phase >= 2 && (
              <motion.line
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.4 }}
                x1={162}
                y1={66}
                x2={278}
                y2={66}
                stroke="#8b5cf6"
                strokeWidth={3}
              />
            )}
            {phase >= 3 && (
              <motion.line
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.4 }}
                x1={278}
                y1={66}
                x2={394}
                y2={66}
                stroke="#10b981"
                strokeWidth={3}
              />
            )}

            {/* Return response curve (Origin -> Browser) */}
            <path
              d="M 394 82 C 394 116, 46 116, 46 82"
              fill="none"
              stroke="currentColor"
              className={
                phase === 4
                  ? 'text-teal-500 animate-dash-flow'
                  : 'text-zinc-200 dark:text-slate-800'
              }
              strokeWidth={phase === 4 ? 2.5 : 1.5}
              strokeDasharray="5 5"
            />

            {/* Return label */}
            <text
              x={220}
              y={123}
              textAnchor="middle"
              className={`font-mono text-[9.5px] font-semibold fill-current transition-colors ${
                phase === 4
                  ? 'text-teal-600 dark:text-teal-400'
                  : 'text-slate-400 dark:text-slate-600'
              }`}
            >
              {phase === 4 ? '← HTTPS 200 OK (Encrypted Payload)' : 'HTTPS Response Return Path'}
            </text>

            {/* Hop Latency Pills above lines */}
            {[
              { x: 104, text: `${metrics[1].latencyMs}ms`, active: phase === 1 },
              { x: 220, text: `${metrics[2].latencyMs}ms`, active: phase === 2 },
              { x: 336, text: `${metrics[3].latencyMs}ms`, active: phase === 3 },
            ].map((hop) => (
              <g key={hop.x}>
                <rect
                  x={hop.x - 22}
                  y={36}
                  width={44}
                  height={18}
                  rx={9}
                  className={
                    hop.active
                      ? 'fill-emerald-500/20 stroke-emerald-500'
                      : 'fill-white dark:fill-slate-900 stroke-zinc-200 dark:stroke-slate-700'
                  }
                  strokeWidth={1}
                />
                <text
                  x={hop.x}
                  y={48}
                  textAnchor="middle"
                  className={`font-mono text-[9.5px] font-bold fill-current ${
                    hop.active
                      ? 'text-emerald-700 dark:text-emerald-300'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {hop.text}
                </text>
              </g>
            ))}

            {/* Animated traveling packet orb */}
            {packet.visible && (
              <motion.g
                key={`orb-${packetCount}-${phase}`}
                initial={{
                  x: phase === 1 ? 46 : phase === 2 ? 162 : phase === 3 ? 278 : 394,
                  y: phase === 4 ? 102 : 66,
                  scale: 0.7,
                  opacity: 0.6,
                }}
                animate={{
                  x: packet.cx,
                  y: packet.cy,
                  scale: 1,
                  opacity: 1,
                }}
                transition={{ duration: 0.48, ease: 'easeInOut' }}
              >
                <circle r={11} fill={packet.color} opacity={0.22} />
                <circle r={6} fill={packet.color} stroke="#ffffff" strokeWidth={1.8} />
                <text
                  y={-12}
                  textAnchor="middle"
                  fill={packet.color}
                  className="font-mono text-[9px] font-extrabold"
                >
                  {packet.label}
                </text>
              </motion.g>
            )}

            {/* Nodes */}
            {NODE_POSITIONS.map((node, idx) => {
              const isReached =
                (phase === 0 && !isSending) ||
                phase === 4 ||
                (phase >= idx && phase !== 0);
              const isCurrent = phase === idx || (phase === 4 && idx === 0);
              return (
                <g key={node.id} transform={`translate(${node.x}, ${node.y})`}>
                  {isCurrent && (
                    <motion.circle
                      r={23}
                      fill="none"
                      stroke="#10b981"
                      strokeWidth={1.5}
                      initial={{ scale: 0.85, opacity: 0.8 }}
                      animate={{ scale: 1.25, opacity: 0 }}
                      transition={{ duration: 0.9, repeat: Infinity }}
                    />
                  )}
                  <circle
                    r={19}
                    className={
                      isCurrent
                        ? 'fill-emerald-50 dark:fill-emerald-950/90 stroke-emerald-500'
                        : isReached
                          ? 'fill-white dark:fill-slate-800 stroke-emerald-500/60'
                          : 'fill-white dark:fill-slate-900 stroke-zinc-300 dark:stroke-slate-700'
                    }
                    strokeWidth={isCurrent ? 2.2 : 1.5}
                  />
                  <foreignObject x={-10} y={-10} width={20} height={20}>
                    <div
                      className={`flex h-full w-full items-center justify-center ${
                        isCurrent || isReached
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-slate-400 dark:text-slate-500'
                      }`}
                    >
                      {renderNodeIcon(node.id)}
                    </div>
                  </foreignObject>
                  <text
                    y={-26}
                    textAnchor="middle"
                    className="font-sans text-[10.5px] font-bold fill-slate-800 dark:fill-slate-100"
                  >
                    {node.label}
                  </text>
                  <text
                    y={31}
                    textAnchor="middle"
                    className="font-mono text-[9px] fill-slate-500 dark:fill-slate-400"
                  >
                    {node.sublabel}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Live Trace Output Console */}
        <div className="mt-2 rounded-xl border border-zinc-200 dark:border-slate-800 bg-zinc-950 p-3 text-slate-200">
          <div className="flex items-center justify-between text-[10px] font-mono text-slate-400 pb-1.5 mb-1.5 border-b border-slate-800/90">
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="h-3 w-3 text-emerald-400" />
              https://api.oneuptime.com/v1/health
            </span>
            <span>pkt #{packetCount}</span>
          </div>
          <div className="space-y-1 min-h-[58px]">
            {traces.map((line) => {
              const badgeStyle =
                line.tone === 'sky'
                  ? 'bg-sky-500/20 text-sky-300'
                  : line.tone === 'violet'
                    ? 'bg-violet-500/20 text-violet-300'
                    : 'bg-emerald-500/20 text-emerald-300';
              return (
                <motion.div
                  key={line.id}
                  initial={{ opacity: 0, x: -6 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.2 }}
                  className="flex items-center justify-between gap-2 font-mono text-[11px]"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className={`rounded px-1.5 py-0.2 text-[9.5px] font-bold shrink-0 ${badgeStyle}`}>
                      {line.tag}
                    </span>
                    <span className="truncate text-slate-300">{line.text}</span>
                  </div>
                  <span className="text-slate-400 shrink-0">+{line.ms}ms</span>
                </motion.div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
