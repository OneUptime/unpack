import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  Lock,
  Pause,
  Play,
  Send,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import { InteractiveLab } from '../../components/LearningBlocks';

type LabTab = 'tcp' | 'tls';

interface SegmentItem {
  seq: number;
  dropped: boolean;
  retransmitted: boolean;
  status: 'flying' | 'acked' | 'dropped' | 'dupack' | 'retransmitted';
}

interface CwndPoint {
  round: number;
  cwnd: number;
  ssthresh: number;
  event: 'slow-start' | 'avoidance' | 'loss';
}

interface TlsStep {
  id: number;
  flight: string;
  direction: 'c2s' | 's2c' | 'both';
  title: string;
  cryptoBadge: string;
  summary: string;
  wireDetail: string;
}

const TLS_STEPS: TlsStep[] = [
  {
    id: 0,
    flight: 'Flight 1 (0.5 RTT)',
    direction: 'c2s',
    title: 'ClientHello + X25519 Key Share',
    cryptoBadge: 'Cleartext Init',
    summary:
      'Instead of waiting an extra round-trip to agree on a cipher like TLS 1.2 did, the browser optimistically guesses X25519 Diffie-Hellman and sends its ephemeral public key right away.',
    wireDetail: 'ClientHello · SNI=api.oneuptime.com · Cipher=TLS_AES_256_GCM_SHA384 · KeyShare(X25519 pubA)',
  },
  {
    id: 1,
    flight: 'Flight 2 (1.0 RTT)',
    direction: 's2c',
    title: 'ServerHello + Key Share + Encrypted Certificate',
    cryptoBadge: 'Handshake Encrypted',
    summary:
      'The server computes the shared Diffie-Hellman secret immediately! In the very same flight, it encrypts its X.509 certificate chain and digitally signs the handshake transcript so attackers cannot impersonate the server.',
    wireDetail: 'ServerHello(X25519 pubB) + {EncryptedExtensions, X.509 Cert Chain, CertificateVerify, Finished}',
  },
  {
    id: 2,
    flight: 'App Data (1-RTT Total!)',
    direction: 'both',
    title: 'Verify X.509 Chain → Send Encrypted HTTP Immediately',
    cryptoBadge: 'AES-256-GCM Locked',
    summary:
      'Your browser verifies the server certificate back to a trusted Root CA built into your OS, sends its Finished tag, and immediately streams encrypted HTTP/2 requests in the same packet!',
    wireDetail: '{Client Finished} + {HTTP/2 GET /v1/status}  ⇄  {HTTP/2 200 OK} (Forward Secrecy guaranteed)',
  },
];

const CERT_CHAIN = [
  {
    role: 'Root CA (OS Trust Store)',
    cn: 'ISRG Root X1',
    detail: 'Pre-installed in macOS, Windows, Linux & browsers. Self-signed offline anchor of trust.',
  },
  {
    role: 'Intermediate CA',
    cn: "Let's Encrypt E6 (ECDSA)",
    detail: 'Signed by ISRG Root X1. Issues short-lived 90-day leaf certificates.',
  },
  {
    role: 'Leaf Certificate (Server)',
    cn: '*.oneuptime.com',
    detail: 'Signed by Intermediate CA. Proves server owns the private key matching api.oneuptime.com.',
  },
];

export function TcpTlsLab() {
  const [tab, setTab] = useState<LabTab>('tcp');

  // --- TCP Congestion Control State ---
  const [lossPct, setLossPct] = useState<number>(12);
  const [rttMs, setRttMs] = useState<number>(60);
  const [cwnd, setCwnd] = useState<number>(4);
  const [ssthresh, setSsthresh] = useState<number>(8);
  const [roundNum, setRoundNum] = useState<number>(1);
  const [sending, setSending] = useState<boolean>(false);
  const [segments, setSegments] = useState<SegmentItem[]>([]);
  const [dupAckCount, setDupAckCount] = useState<number>(0);
  const [tcpPhaseLabel, setTcpPhaseLabel] = useState<string>('Ready — Slow Start (cwnd = 4 MSS)');
  const [cwndHistory, setCwndHistory] = useState<CwndPoint[]>([
    { round: 0, cwnd: 2, ssthresh: 8, event: 'slow-start' },
    { round: 1, cwnd: 4, ssthresh: 8, event: 'slow-start' },
  ]);
  const [eventLog, setEventLog] = useState<string[]>([
    'TCP ESTABLISHED · Initial cwnd=4 MSS, ssthresh=8 MSS',
  ]);

  // --- TLS 1.3 Stepper State ---
  const [tlsStep, setTlsStep] = useState<number>(0);
  const [tlsPlaying, setTlsPlaying] = useState<boolean>(false);
  const [selectedCertIdx, setSelectedCertIdx] = useState<number>(2);

  const timersRef = useRef<number[]>([]);

  const clearTimers = useCallback(() => {
    for (const t of timersRef.current) {
      window.clearTimeout(t);
    }
    timersRef.current = [];
  }, []);

  useEffect(() => {
    return () => clearTimers();
  }, [clearTimers]);

  useEffect(() => {
    if (!tlsPlaying) return;
    const timer = window.setInterval(() => {
      setTlsStep((prev) => {
        if (prev >= TLS_STEPS.length - 1) {
          setTlsPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 1800);
    return () => window.clearInterval(timer);
  }, [tlsPlaying]);

  const sendWindow = (forceDropSeq3 = false) => {
    if (sending) return;
    clearTimers();
    setSending(true);
    setDupAckCount(0);

    const windowSize = 8; // Always visualize SEQ 1..8 cleanly while tracking real cwnd!
    const segs: SegmentItem[] = Array.from({ length: windowSize }, (_, i) => {
      const seq = i + 1;
      let dropped = false;
      if (forceDropSeq3) {
        dropped = seq === 3;
      } else if (lossPct > 0) {
        // Keep SEQ 1..2 intact when possible so dup ACKs show clearly if a drop occurs
        dropped = Math.random() * 100 < lossPct;
      }
      return { seq, dropped, retransmitted: false, status: 'flying' };
    });

    // If user requested lossPct > 0 and forceDropSeq3 is false, guarantee realistic feel
    const firstDropped = segs.find((s) => s.dropped);
    setSegments(segs);
    setTcpPhaseLabel(`Sending SEQ 1..${windowSize} across wire (RTT ${rttMs}ms)...`);

    const stepDelay = Math.max(420, Math.min(950, rttMs * 6));

    // Phase 1: Wire arrival / drop reveal
    const t1 = window.setTimeout(() => {
      setSegments((prev) =>
        prev.map((s) => ({
          ...s,
          status: s.dropped ? 'dropped' : firstDropped && s.seq > firstDropped.seq ? 'dupack' : 'acked',
        })),
      );

      if (firstDropped) {
        const outOfOrderCount = segs.filter((s) => !s.dropped && s.seq > firstDropped.seq).length;
        const dups = Math.min(3, Math.max(1, outOfOrderCount));
        setDupAckCount(dups);
        setTcpPhaseLabel(
          `SEQ #${firstDropped.seq} DROPPED! Receiver sends ${dups}× DUP ACK ${firstDropped.seq} → Fast Retransmit!`,
        );
        setEventLog((prev) => [
          `R${roundNum + 1}: SEQ #${firstDropped.seq} LOST → ${dups}× DUP ACK → Fast Retransmit`,
          ...prev.slice(0, 4),
        ]);
      } else {
        setTcpPhaseLabel(`All ${windowSize} segments ACKed cleanly! Growing cwnd.`);
      }
    }, stepDelay);

    // Phase 2: Fast Retransmit & CWND update
    const t2 = window.setTimeout(() => {
      const nextRound = roundNum + 1;
      setRoundNum(nextRound);

      if (firstDropped) {
        setSegments((prev) =>
          prev.map((s) => (s.dropped ? { ...s, status: 'retransmitted', retransmitted: true } : { ...s, status: 'acked' })),
        );
        const nextSsthresh = Math.max(2, Math.floor(cwnd / 2));
        const nextCwnd = nextSsthresh;
        setSsthresh(nextSsthresh);
        setCwnd(nextCwnd);
        setCwndHistory((prev) => [
          ...prev.slice(-11),
          { round: nextRound, cwnd: nextCwnd, ssthresh: nextSsthresh, event: 'loss' },
        ]);
        setTcpPhaseLabel(
          `Fast Retransmit rescued SEQ #${firstDropped.seq}! AIMD cut cwnd → ${nextCwnd} MSS (ssthresh=${nextSsthresh}).`,
        );
        setEventLog((prev) => [
          `R${nextRound}: Fast Recovery halved cwnd (${cwnd} → ${nextCwnd} MSS)`,
          ...prev.slice(0, 4),
        ]);
      } else {
        const inSlowStart = cwnd < ssthresh;
        const nextCwnd = inSlowStart ? Math.min(16, cwnd * 2) : Math.min(16, cwnd + 1);
        const phase = inSlowStart ? 'slow-start' : 'avoidance';
        setCwnd(nextCwnd);
        setCwndHistory((prev) => [
          ...prev.slice(-11),
          { round: nextRound, cwnd: nextCwnd, ssthresh, event: phase },
        ]);
        setTcpPhaseLabel(
          inSlowStart
            ? `Slow Start (exponential): cwnd doubled ${cwnd} → ${nextCwnd} MSS`
            : `Congestion Avoidance (linear +1): cwnd grew ${cwnd} → ${nextCwnd} MSS`,
        );
        setEventLog((prev) => [
          `R${nextRound}: Clean ACK window → ${inSlowStart ? 'Slow Start' : 'AIMD +1'} (cwnd=${nextCwnd})`,
          ...prev.slice(0, 4),
        ]);
      }
      setSending(false);
    }, stepDelay * 2.1);

    timersRef.current = [t1, t2];
  };

  const handleReset = () => {
    clearTimers();
    setSending(false);
    setLossPct(12);
    setRttMs(60);
    setCwnd(4);
    setSsthresh(8);
    setRoundNum(1);
    setSegments([]);
    setDupAckCount(0);
    setTcpPhaseLabel('Ready — Slow Start (cwnd = 4 MSS)');
    setCwndHistory([
      { round: 0, cwnd: 2, ssthresh: 8, event: 'slow-start' },
      { round: 1, cwnd: 4, ssthresh: 8, event: 'slow-start' },
    ]);
    setEventLog(['TCP ESTABLISHED · Initial cwnd=4 MSS, ssthresh=8 MSS']);
    setTlsStep(0);
    setTlsPlaying(false);
  };

  // Build SVG path for CWND sawtooth chart
  const chartW = 460;
  const chartH = 128;
  const padX = 32;
  const padY = 16;
  const maxCwndScale = 16;

  const getChartPoint = (idx: number, total: number, value: number) => {
    const x =
      total <= 1
        ? padX
        : padX + (idx / Math.max(1, total - 1)) * (chartW - padX * 1.6);
    const y = chartH - padY - (Math.min(maxCwndScale, value) / maxCwndScale) * (chartH - padY * 2);
    return { x, y };
  };

  const linePoints = cwndHistory
    .map((pt, idx) => {
      const { x, y } = getChartPoint(idx, cwndHistory.length, pt.cwnd);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  const ssthreshY =
    chartH - padY - (Math.min(maxCwndScale, ssthresh) / maxCwndScale) * (chartH - padY * 2);

  return (
    <InteractiveLab
      title="TCP Congestion Control & TLS 1.3 Handshake Simulator"
      subtitle="Inject packet loss to watch Fast Retransmit & the cwnd sawtooth react, or step through the TLS 1.3 1-RTT handshake."
      badge="Lab 05 · TCP & TLS 1.3"
      onReset={handleReset}
      controls={
        <div className="inline-flex rounded-lg border border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-0.5">
          <button
            type="button"
            onClick={() => setTab('tcp')}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition cursor-pointer ${
              tab === 'tcp'
                ? 'bg-emerald-600 text-white'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Activity className="h-3.5 w-3.5" />
            TCP Loss & cwnd
          </button>
          <button
            type="button"
            onClick={() => setTab('tls')}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition cursor-pointer ${
              tab === 'tls'
                ? 'bg-violet-600 text-white'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Lock className="h-3.5 w-3.5" />
            TLS 1.3 (1-RTT)
          </button>
        </div>
      }
    >
      {tab === 'tcp' ? (
        <div className="space-y-4">
          {/* Sliders + Action Buttons */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 rounded-2xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-950/90 p-4">
            <div className="lg:col-span-4">
              <div className="flex items-center justify-between text-xs mb-1.5">
                <label htmlFor="tcp-loss-slider" className="font-semibold text-slate-700 dark:text-slate-200">
                  Packet Loss %
                </label>
                <span
                  className={`font-mono font-bold ${
                    lossPct > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'
                  }`}
                >
                  {lossPct}%
                </span>
              </div>
              <input
                id="tcp-loss-slider"
                type="range"
                min={0}
                max={25}
                value={lossPct}
                onChange={(e) => setLossPct(Number(e.target.value))}
                className="unpack-slider w-full"
              />
            </div>

            <div className="lg:col-span-4">
              <div className="flex items-center justify-between text-xs mb-1.5">
                <label htmlFor="tcp-rtt-slider" className="font-semibold text-slate-700 dark:text-slate-200">
                  Network Latency (RTT)
                </label>
                <span className="font-mono font-bold text-sky-600 dark:text-sky-400">{rttMs}ms</span>
              </div>
              <input
                id="tcp-rtt-slider"
                type="range"
                min={20}
                max={200}
                step={10}
                value={rttMs}
                onChange={(e) => setRttMs(Number(e.target.value))}
                className="unpack-slider w-full"
              />
            </div>

            <div className="lg:col-span-4 flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                disabled={sending}
                onClick={() => sendWindow(false)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition cursor-pointer"
              >
                <Send className="h-3.5 w-3.5" />
                {sending ? 'Transmitting...' : 'Send Window (SEQ 1..8)'}
              </button>
              <button
                type="button"
                disabled={sending}
                onClick={() => sendWindow(true)}
                className="inline-flex items-center gap-1 rounded-xl border border-rose-500/40 bg-rose-500/10 hover:bg-rose-500/20 disabled:opacity-60 px-3 py-2 text-xs font-bold text-rose-700 dark:text-rose-300 transition cursor-pointer"
              >
                <AlertTriangle className="h-3.5 w-3.5" />
                Drop #3
              </button>
            </div>
          </div>

          {/* Live Wire Visualizer: Sender -> Segments SEQ 1..8 -> Receiver */}
          <div className="rounded-2xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-950/90 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                {tcpPhaseLabel}
              </span>
              <div className="flex items-center gap-2 font-mono text-[11px]">
                <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 font-bold text-emerald-700 dark:text-emerald-300">
                  cwnd = {cwnd} MSS
                </span>
                <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 font-bold text-amber-700 dark:text-amber-300">
                  ssthresh = {ssthresh}
                </span>
                {dupAckCount > 0 && (
                  <span className="rounded-full bg-rose-500/15 px-2.5 py-0.5 font-bold text-rose-700 dark:text-rose-300">
                    {dupAckCount}× DUP ACK
                  </span>
                )}
              </div>
            </div>

            <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
              {(segments.length > 0
                ? segments
                : Array.from({ length: 8 }, (_, i) => ({
                    seq: i + 1,
                    dropped: false,
                    retransmitted: false,
                    status: 'acked' as const,
                  }))
              ).map((seg) => {
                const isIdle = segments.length === 0;
                const styles = isIdle
                  ? 'border-zinc-200 dark:border-slate-800 bg-zinc-50 dark:bg-slate-900 text-slate-400'
                  : seg.status === 'dropped'
                    ? 'border-rose-500 bg-rose-500/15 text-rose-700 dark:text-rose-300'
                    : seg.status === 'dupack'
                      ? 'border-amber-500 bg-amber-500/15 text-amber-800 dark:text-amber-300'
                      : seg.status === 'retransmitted'
                        ? 'border-teal-500 bg-teal-500/15 text-teal-800 dark:text-teal-200 ring-2 ring-teal-500/30'
                        : seg.status === 'flying'
                          ? 'border-sky-500 bg-sky-500/12 text-sky-700 dark:text-sky-300'
                          : 'border-emerald-500/60 bg-emerald-500/12 text-emerald-800 dark:text-emerald-300';

                const badge = isIdle
                  ? 'IDLE'
                  : seg.status === 'flying'
                    ? 'IN FLIGHT'
                    : seg.status === 'dropped'
                      ? '✕ DROPPED'
                      : seg.status === 'dupack'
                        ? 'DUP ACK'
                        : seg.status === 'retransmitted'
                          ? '↻ RETX OK'
                          : '✓ ACK';

                return (
                  <motion.div
                    key={seg.seq}
                    animate={
                      seg.status === 'flying'
                        ? { y: [-3, 3, -3] }
                        : seg.status === 'dropped'
                          ? { scale: [1, 1.07, 0.96, 1] }
                          : { y: 0, scale: 1 }
                    }
                    transition={{ duration: 0.45 }}
                    className={`rounded-xl border p-2 text-center ${styles}`}
                  >
                    <div className="font-mono text-xs font-extrabold">SEQ {seg.seq}</div>
                    <div className="mt-1 font-mono text-[9.5px] font-bold">{badge}</div>
                  </motion.div>
                );
              })}
            </div>
          </div>

          {/* Animated CWND Sawtooth Chart + Event Log */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-7 rounded-2xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-950/90 p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Congestion Window (cwnd) Sawtooth Chart
                </span>
                <span className="font-mono text-[10px] text-amber-600 dark:text-amber-400">
                  --- ssthresh ({ssthresh})
                </span>
              </div>
              <svg viewBox={`0 0 ${chartW} ${chartH}`} className="w-full h-auto">
                {/* Horizontal grid lines */}
                {[4, 8, 12, 16].map((val) => {
                  const y =
                    chartH - padY - (val / maxCwndScale) * (chartH - padY * 2);
                  return (
                    <g key={val}>
                      <line
                        x1={padX}
                        y1={y}
                        x2={chartW - 10}
                        y2={y}
                        stroke="currentColor"
                        className="text-zinc-200 dark:text-slate-800"
                        strokeWidth={1}
                      />
                      <text
                        x={padX - 6}
                        y={y + 3}
                        textAnchor="end"
                        className="font-mono text-[9px] fill-slate-400"
                      >
                        {val}
                      </text>
                    </g>
                  );
                })}

                {/* ssthresh dashed line */}
                <line
                  x1={padX}
                  y1={ssthreshY}
                  x2={chartW - 10}
                  y2={ssthreshY}
                  stroke="#f59e0b"
                  strokeWidth={1.5}
                  strokeDasharray="5 4"
                />

                {/* Sawtooth polyline */}
                <polyline
                  fill="none"
                  stroke="#10b981"
                  strokeWidth={2.5}
                  strokeLinejoin="round"
                  points={linePoints}
                />

                {/* Data points */}
                {cwndHistory.map((pt, idx) => {
                  const { x, y } = getChartPoint(idx, cwndHistory.length, pt.cwnd);
                  const fill =
                    pt.event === 'loss'
                      ? '#f43f5e'
                      : pt.event === 'slow-start'
                        ? '#0ea5e9'
                        : '#10b981';
                  return (
                    <g key={pt.round}>
                      <circle cx={x} cy={y} r={4.5} fill={fill} stroke="#ffffff" strokeWidth={1.5} />
                      <text
                        x={x}
                        y={chartH - 3}
                        textAnchor="middle"
                        className="font-mono text-[8.5px] fill-slate-400"
                      >
                        R{pt.round}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>

            <div className="lg:col-span-5 rounded-2xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-950/90 p-4">
              <div className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                TCP Signal Log
              </div>
              <div className="space-y-1.5 font-mono text-[11px]">
                {eventLog.map((line, i) => (
                  <div
                    key={`${line}-${i}`}
                    className={`rounded-lg px-2.5 py-1.5 ${
                      line.includes('LOST') || line.includes('halved')
                        ? 'bg-rose-500/10 text-rose-700 dark:text-rose-300 border border-rose-500/20'
                        : 'bg-zinc-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-zinc-200/70 dark:border-slate-800'
                    }`}
                  >
                    {line}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* TAB B: TLS 1.3 1-RTT Handshake Viewer */
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-950/90 px-4 py-2.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-200">
              <ShieldCheck className="h-4 w-4 text-violet-500" />
              <span>TLS 1.3 cuts handshake latency in half: 1-RTT instead of TLS 1.2’s 2-RTT!</span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  if (!tlsPlaying && tlsStep === TLS_STEPS.length - 1) setTlsStep(0);
                  setTlsPlaying((p) => !p);
                }}
                className="inline-flex items-center gap-1 rounded-lg bg-violet-600 hover:bg-violet-500 px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
              >
                {tlsPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                {tlsPlaying ? 'Pause' : 'Play 1-RTT'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setTlsPlaying(false);
                  setTlsStep((s) => (s + 1) % TLS_STEPS.length);
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 dark:border-slate-700 bg-zinc-50 dark:bg-slate-900 px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Step Sequence Cards */}
            <div className="lg:col-span-7 space-y-2.5">
              {TLS_STEPS.map((s, idx) => {
                const active = idx === tlsStep;
                const passed = idx < tlsStep;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      setTlsPlaying(false);
                      setTlsStep(idx);
                    }}
                    className={`w-full rounded-xl border p-3.5 text-left transition cursor-pointer ${
                      active
                        ? 'border-violet-500 bg-violet-500/10 ring-1 ring-violet-500/30'
                        : passed
                          ? 'border-emerald-500/35 bg-emerald-500/6 dark:bg-emerald-500/10'
                          : 'border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-950/80 hover:border-zinc-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                      <span className="font-mono text-[10.5px] font-bold uppercase text-violet-600 dark:text-violet-400">
                        {s.flight} · {s.direction === 'c2s' ? 'Client → Server' : s.direction === 's2c' ? 'Server → Client' : 'Client ⇄ Server'}
                      </span>
                      <span className="rounded-full bg-slate-900 dark:bg-slate-800 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-400">
                        {s.cryptoBadge}
                      </span>
                    </div>
                    <div className="text-sm font-bold text-slate-900 dark:text-white">{s.title}</div>
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {s.summary}
                    </p>
                    <AnimatePresence>
                      {active && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          className="mt-2.5 rounded-lg bg-slate-900 px-2.5 py-2 font-mono text-[11px] text-emerald-400 overflow-x-auto"
                        >
                          {s.wireDetail}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </button>
                );
              })}
            </div>

            {/* Interactive X.509 Certificate Chain Inspector */}
            <div className="lg:col-span-5 rounded-2xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-950/90 p-4 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <Zap className="h-4 w-4 text-emerald-500" />
                  <span className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                    X.509 Certificate Chain of Trust
                  </span>
                </div>
                <div className="space-y-2">
                  {CERT_CHAIN.map((cert, idx) => {
                    const selected = idx === selectedCertIdx;
                    return (
                      <button
                        key={cert.cn}
                        type="button"
                        onClick={() => setSelectedCertIdx(idx)}
                        className={`w-full rounded-xl border p-3 text-left transition cursor-pointer ${
                          selected
                            ? 'border-emerald-500 bg-emerald-500/10'
                            : 'border-zinc-200 dark:border-slate-800 bg-zinc-50/70 dark:bg-slate-900/60 hover:border-emerald-500/40'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-[10px] font-bold uppercase text-slate-400">
                            {cert.role}
                          </span>
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                        </div>
                        <div className="font-mono text-xs font-extrabold text-slate-900 dark:text-white mt-0.5">
                          {cert.cn}
                        </div>
                        {selected && (
                          <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                            {cert.detail}
                          </p>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="mt-4 rounded-xl border border-violet-500/25 bg-violet-500/8 p-3 text-xs text-slate-700 dark:text-slate-300">
                <strong>Perfect Forward Secrecy:</strong> Because X25519 keys are ephemeral (thrown
                away after the session), even if a server’s private key leaks years later, recorded
                traffic can never be decrypted.
              </div>
            </div>
          </div>
        </div>
      )}
    </InteractiveLab>
  );
}
