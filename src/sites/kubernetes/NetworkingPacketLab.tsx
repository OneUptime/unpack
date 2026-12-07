import { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Cloud,
  Globe,
  Layers,
  Network,
  Route,
  Send,
  Server,
  ToggleLeft,
  ToggleRight,
  Zap,
} from 'lucide-react';
import { InteractiveLab } from '../../components/LearningBlocks';

type ServiceMode = 'ClusterIP' | 'NodePort' | 'LoadBalancer' | 'Ingress';
type IngressPath = '/api/orders' | '/web/home';

interface BackendPod {
  id: string;
  name: string;
  ip: string;
  group: 'api' | 'web';
  ready: boolean;
  hits: number;
}

interface FlyingPacket {
  id: number;
  targetPodId: string | null;
  group: 'api' | 'web';
  failed: boolean;
  label: string;
}

interface TraceEntry {
  id: number;
  status: '200 OK' | '503 No Endpoints';
  path: string;
  hops: string[];
}

const INITIAL_PODS: BackendPod[] = [
  { id: 'pod-api-1', name: 'api-pod-1', ip: '10.244.1.12', group: 'api', ready: true, hits: 0 },
  { id: 'pod-api-2', name: 'api-pod-2', ip: '10.244.2.19', group: 'api', ready: true, hits: 0 },
  { id: 'pod-api-3', name: 'api-pod-3', ip: '10.244.1.25', group: 'api', ready: true, hits: 0 },
  { id: 'pod-web-1', name: 'web-pod-1', ip: '10.244.2.31', group: 'web', ready: true, hits: 0 },
  { id: 'pod-web-2', name: 'web-pod-2', ip: '10.244.1.44', group: 'web', ready: true, hits: 0 },
];

const MODE_DESCRIPTIONS: Record<ServiceMode, string> = {
  ClusterIP:
    'Default internal-only Service. Reachable strictly inside the cluster via stable Virtual IP (10.96.42.10) or CoreDNS name.',
  NodePort:
    'Exposes the Service on a static port (30000–32767) on every worker node IP. Good for dev or bare-metal ingress.',
  LoadBalancer:
    'Provisions an external Cloud Load Balancer (AWS NLB / GCP LB) with a public IP that forwards to NodePorts → Service → Pods.',
  Ingress:
    'Layer-7 HTTP/HTTPS router. One external IP routes requests to multiple backend Services based on hostname and URL path (/api vs /web).',
};

export function NetworkingPacketLab() {
  const [mode, setMode] = useState<ServiceMode>('Ingress');
  const [ingressPath, setIngressPath] = useState<IngressPath>('/api/orders');
  const [pods, setPods] = useState<BackendPod[]>(INITIAL_PODS);
  const [packets, setPackets] = useState<FlyingPacket[]>([]);
  const [traces, setTraces] = useState<TraceEntry[]>([]);
  const [dnsFlash, setDnsFlash] = useState(false);

  const rrIndexRef = useRef<{ api: number; web: number }>({ api: 0, web: 0 });
  const packetSeqRef = useRef(1);
  const podsRef = useRef<BackendPod[]>(pods);
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    podsRef.current = pods;
  }, [pods]);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((t) => window.clearTimeout(t));
    timersRef.current = [];
  }, []);

  useEffect(() => {
    return () => clearTimers();
  }, [clearTimers]);

  const visiblePods =
    mode === 'Ingress'
      ? pods.filter((p) => p.id !== 'pod-api-3') // 2 api + 2 web cleanly laid out
      : pods.filter((p) => p.group === 'api'); // 3 api pods

  const activeGroup: 'api' | 'web' =
    mode === 'Ingress' && ingressPath === '/web/home' ? 'web' : 'api';

  const sendSingleRequest = useCallback(
    (overrideGroup?: 'api' | 'web', overridePath?: IngressPath) => {
      const group: 'api' | 'web' =
        overrideGroup ?? (mode === 'Ingress' && ingressPath === '/web/home' ? 'web' : 'api');
      const reqPath = overridePath ?? ingressPath;

      const eligibleAll =
        mode === 'Ingress'
          ? podsRef.current.filter((p) => p.id !== 'pod-api-3' && p.group === group)
          : podsRef.current.filter((p) => p.group === 'api');

      const readyPods = eligibleAll.filter((p) => p.ready);
      const pktId = packetSeqRef.current++;

      setDnsFlash(true);
      const flashTimer = window.setTimeout(() => setDnsFlash(false), 420);
      timersRef.current.push(flashTimer);

      if (readyPods.length === 0) {
        const pkt: FlyingPacket = {
          id: pktId,
          targetPodId: null,
          group,
          failed: true,
          label: '503',
        };
        setPackets((prev) => [...prev, pkt]);
        const endTimer = window.setTimeout(() => {
          setPackets((prev) => prev.filter((x) => x.id !== pktId));
          setTraces((prev) =>
            [
              {
                id: pktId,
                status: '503 No Endpoints' as const,
                path: mode === 'Ingress' ? `GET shop.io${reqPath}` : 'GET /api/orders',
                hops: [
                  mode === 'ClusterIP' ? 'Internal Pod' : 'Internet Client',
                  `${group}-svc (${group === 'api' ? '10.96.42.10' : '10.96.88.20'})`,
                  'EndpointSlice: [] (0 Ready Pods → 503)',
                ],
              },
              ...prev,
            ].slice(0, 5),
          );
        }, 1050);
        timersRef.current.push(endTimer);
        return;
      }

      const idx = rrIndexRef.current[group] % readyPods.length;
      rrIndexRef.current[group] += 1;
      const chosen = readyPods[idx];

      const pkt: FlyingPacket = {
        id: pktId,
        targetPodId: chosen.id,
        group,
        failed: false,
        label: group === 'api' ? 'API' : 'WEB',
      };
      setPackets((prev) => [...prev, pkt]);

      const arriveTimer = window.setTimeout(() => {
        setPods((prev) =>
          prev.map((p) => (p.id === chosen.id ? { ...p, hits: p.hits + 1 } : p)),
        );
        setPackets((prev) => prev.filter((x) => x.id !== pktId));

        const svcIp = group === 'api' ? '10.96.42.10' : '10.96.88.20';
        const svcDns = `${group}-svc.default.svc.cluster.local`;
        const hops: string[] = [];
        if (mode === 'ClusterIP') {
          hops.push(`CoreDNS: ${svcDns} → ${svcIp}`);
          hops.push(`kube-proxy DNAT → ${chosen.ip}:8080 (${chosen.name})`);
        } else if (mode === 'NodePort') {
          hops.push(`NodeIP 192.168.1.10:30080 → Service ${svcIp}:80`);
          hops.push(`kube-proxy DNAT → ${chosen.ip}:8080 (${chosen.name})`);
        } else if (mode === 'LoadBalancer') {
          hops.push(`Cloud LB 34.120.88.5:443 → NodePort :30080`);
          hops.push(`Service ${svcIp}:80 → ${chosen.ip}:8080 (${chosen.name})`);
        } else {
          hops.push(`Ingress match path "${reqPath}" → ${group}-svc`);
          hops.push(`Service ${svcIp}:80 → ${chosen.ip}:8080 (${chosen.name})`);
        }

        setTraces((prev) =>
          [
            {
              id: pktId,
              status: '200 OK' as const,
              path: mode === 'Ingress' ? `GET shop.io${reqPath}` : 'GET /api/orders',
              hops,
            },
            ...prev,
          ].slice(0, 5),
        );
      }, 1050);
      timersRef.current.push(arriveTimer);
    },
    [ingressPath, mode],
  );

  const sendBurst = () => {
    for (let i = 0; i < 5; i++) {
      const t = window.setTimeout(() => {
        sendSingleRequest();
      }, i * 240);
      timersRef.current.push(t);
    }
  };

  const togglePodReady = (podId: string) => {
    setPods((prev) =>
      prev.map((p) => (p.id === podId ? { ...p, ready: !p.ready } : p)),
    );
  };

  const handleReset = () => {
    clearTimers();
    setPods(INITIAL_PODS);
    setPackets([]);
    setTraces([]);
    rrIndexRef.current = { api: 0, web: 0 };
  };

  // Compute SVG coordinates for clean animated trajectories (viewBox 0 0 760 270)
  const podSlots = visiblePods.map((pod, idx) => {
    const count = visiblePods.length;
    const spacing = count === 4 ? 62 : 78;
    const startY = count === 4 ? 42 : 56;
    return {
      pod,
      x: 645,
      y: startY + idx * spacing,
    };
  });

  const apiSvcY = mode === 'Ingress' ? 74 : 135;
  const webSvcY = 198;

  const getPacketKeyframes = (pkt: FlyingPacket) => {
    const targetSlot = podSlots.find((s) => s.pod.id === pkt.targetPodId);
    const svcY = mode === 'Ingress' && pkt.group === 'web' ? webSvcY : apiSvcY;
    const startX = 76;
    const startY = 135;
    const mid1X = 248;
    const mid1Y = 135;
    const svcX = 438;

    if (pkt.failed || !targetSlot) {
      return {
        cx: [startX, mid1X, svcX, svcX - 30],
        cy: [startY, mid1Y, svcY, svcY],
      };
    }

    if (mode === 'ClusterIP') {
      return {
        cx: [startX, svcX, targetSlot.x],
        cy: [startY, svcY, targetSlot.y],
      };
    }

    return {
      cx: [startX, mid1X, svcX, targetSlot.x],
      cy: [startY, mid1Y, svcY, targetSlot.y],
    };
  };

  const activeApiEndpoints = visiblePods.filter((p) => p.group === 'api' && p.ready);
  const activeWebEndpoints = visiblePods.filter((p) => p.group === 'web' && p.ready);

  return (
    <InteractiveLab
      title="Kubernetes Traffic & Service Packet Tracer"
      subtitle="Switch Service types, route Ingress paths, toggle Pod readiness, and watch packets load-balance live."
      badge="Lab 03 · Networking Tracer"
      onReset={handleReset}
    >
      <div className="space-y-4">
        {/* Mode Switcher + Send Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-950/75 p-3">
          <div className="flex flex-wrap items-center gap-1 rounded-lg bg-zinc-100 dark:bg-slate-900 p-1">
            {(['ClusterIP', 'NodePort', 'LoadBalancer', 'Ingress'] as ServiceMode[]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => {
                  setMode(m);
                  setTraces([]);
                }}
                className={`rounded-md px-3 py-1.5 font-mono text-xs font-bold transition cursor-pointer ${
                  mode === m
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {m}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {mode === 'Ingress' && (
              <div className="inline-flex rounded-lg border border-indigo-500/30 bg-indigo-500/10 p-0.5">
                {(['/api/orders', '/web/home'] as IngressPath[]).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setIngressPath(p)}
                    className={`rounded-md px-2.5 py-1 font-mono text-[11px] font-bold transition cursor-pointer ${
                      ingressPath === p
                        ? 'bg-indigo-600 text-white'
                        : 'text-indigo-700 dark:text-indigo-300'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={() => sendSingleRequest()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 px-3.5 py-1.5 text-xs font-bold text-white shadow-xs transition active:scale-95 cursor-pointer"
            >
              <Send className="h-3.5 w-3.5" />
              Send Request
            </button>
            <button
              type="button"
              onClick={sendBurst}
              className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-500/35 bg-indigo-500/10 hover:bg-indigo-500/20 px-3 py-1.5 text-xs font-bold text-indigo-700 dark:text-indigo-300 transition cursor-pointer"
            >
              <Zap className="h-3.5 w-3.5" />
              Burst 5×
            </button>
          </div>
        </div>

        {/* Mode explainer bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-indigo-200/80 dark:border-indigo-900/60 bg-indigo-50/70 dark:bg-indigo-950/30 px-3.5 py-2 text-xs text-indigo-950 dark:text-indigo-200">
          <span>
            <strong className="font-mono">{mode}:</strong> {MODE_DESCRIPTIONS[mode]}
          </span>
          <span
            className={`font-mono text-[10.5px] rounded-full px-2 py-0.5 transition ${
              dnsFlash
                ? 'bg-indigo-600 text-white'
                : 'bg-white/80 dark:bg-slate-900 text-indigo-700 dark:text-indigo-300'
            }`}
          >
            CoreDNS: {activeGroup}-svc.default.svc.cluster.local
          </span>
        </div>

        {/* Interactive SVG Packet Flow Diagram */}
        <div className="overflow-x-auto rounded-2xl border border-zinc-200 dark:border-slate-800 bg-white/95 dark:bg-slate-950/80 p-3">
          <svg
            viewBox="0 0 760 270"
            className="w-full min-w-[640px] h-auto select-none"
            role="img"
            aria-label="Kubernetes service packet flow diagram"
          >
            {/* Background subtle cluster boundary */}
            <rect
              x={mode === 'ClusterIP' ? 14 : 330}
              y="10"
              width={mode === 'ClusterIP' ? 734 : 418}
              height="250"
              rx="16"
              fill="none"
              stroke="currentColor"
              className="text-indigo-300/70 dark:text-indigo-800/70"
              strokeWidth="1.5"
              strokeDasharray="6 6"
            />
            <text
              x={mode === 'ClusterIP' ? 28 : 344}
              y="28"
              className="fill-indigo-500 dark:fill-indigo-400 font-mono text-[10px] font-bold uppercase"
            >
              Kubernetes Cluster Network (10.96.0.0/12 · 10.244.0.0/16)
            </text>

            {/* Connecting Paths */}
            {mode === 'ClusterIP' ? (
              <line
                x1="136"
                y1="135"
                x2="372"
                y2={apiSvcY}
                stroke="currentColor"
                className="text-indigo-400/70 dark:text-indigo-500/60"
                strokeWidth="2.5"
                strokeDasharray="6 5"
              />
            ) : (
              <>
                <line
                  x1="136"
                  y1="135"
                  x2="188"
                  y2="135"
                  stroke="currentColor"
                  className="text-indigo-400/70 dark:text-indigo-500/60"
                  strokeWidth="2.5"
                />
                {mode === 'Ingress' ? (
                  <>
                    <path
                      d={`M 308 135 C 340 135, 340 ${apiSvcY}, 372 ${apiSvcY}`}
                      fill="none"
                      stroke={activeGroup === 'api' ? '#6366f1' : '#94a3b8'}
                      strokeWidth={activeGroup === 'api' ? 2.8 : 1.6}
                      strokeDasharray={activeGroup === 'api' ? undefined : '4 4'}
                    />
                    <path
                      d={`M 308 135 C 340 135, 340 ${webSvcY}, 372 ${webSvcY}`}
                      fill="none"
                      stroke={activeGroup === 'web' ? '#8b5cf6' : '#94a3b8'}
                      strokeWidth={activeGroup === 'web' ? 2.8 : 1.6}
                      strokeDasharray={activeGroup === 'web' ? undefined : '4 4'}
                    />
                  </>
                ) : (
                  <line
                    x1="308"
                    y1="135"
                    x2="372"
                    y2={apiSvcY}
                    stroke="currentColor"
                    className="text-indigo-400/70 dark:text-indigo-500/60"
                    strokeWidth="2.5"
                  />
                )}
              </>
            )}

            {/* Service -> Pod paths */}
            {podSlots.map(({ pod, x, y }) => {
              const fromY = mode === 'Ingress' && pod.group === 'web' ? webSvcY : apiSvcY;
              return (
                <path
                  key={`edge-${pod.id}`}
                  d={`M 504 ${fromY} C 548 ${fromY}, 548 ${y}, ${x - 62} ${y}`}
                  fill="none"
                  stroke={pod.ready ? '#10b981' : '#f43f5e'}
                  strokeOpacity={pod.ready ? 0.65 : 0.35}
                  strokeWidth={pod.ready ? 2.2 : 1.4}
                  strokeDasharray={pod.ready ? undefined : '5 5'}
                />
              );
            })}

            {/* Node 1: Source Client */}
            <g transform="translate(18, 95)">
              <rect
                width="118"
                height="80"
                rx="12"
                className="fill-zinc-50 dark:fill-slate-900 stroke-zinc-300 dark:stroke-slate-700"
                strokeWidth="1.5"
              />
              <text
                x="59"
                y="28"
                textAnchor="middle"
                className="fill-slate-900 dark:fill-white font-mono text-[11px] font-bold"
              >
                {mode === 'ClusterIP' ? 'caller-pod' : 'Internet User'}
              </text>
              <text
                x="59"
                y="46"
                textAnchor="middle"
                className="fill-slate-500 dark:fill-slate-400 font-mono text-[9.5px]"
              >
                {mode === 'ClusterIP' ? '10.244.1.9' : 'Browser / curl'}
              </text>
              <rect
                x="12"
                y="54"
                width="94"
                height="18"
                rx="6"
                className="fill-indigo-500/15"
              />
              <text
                x="59"
                y="66"
                textAnchor="middle"
                className="fill-indigo-700 dark:fill-indigo-300 font-mono text-[9.5px] font-bold"
              >
                {mode === 'Ingress'
                  ? ingressPath
                  : mode === 'NodePort'
                    ? ':30080'
                    : mode === 'LoadBalancer'
                      ? '34.120.88.5'
                      : 'api-svc:80'}
              </text>
            </g>

            {/* Node 2: Entry Hop (NodePort / Cloud LB / Ingress) */}
            {mode !== 'ClusterIP' && (
              <g transform="translate(188, 92)">
                <rect
                  width="120"
                  height="86"
                  rx="12"
                  className="fill-indigo-50/90 dark:fill-indigo-950/50 stroke-indigo-400 dark:stroke-indigo-600"
                  strokeWidth="1.6"
                />
                <text
                  x="60"
                  y="24"
                  textAnchor="middle"
                  className="fill-indigo-950 dark:fill-indigo-200 font-mono text-[11px] font-bold"
                >
                  {mode === 'Ingress'
                    ? 'Ingress Controller'
                    : mode === 'LoadBalancer'
                      ? 'Cloud LoadBalancer'
                      : 'Worker NodePort'}
                </text>
                <text
                  x="60"
                  y="41"
                  textAnchor="middle"
                  className="fill-indigo-700/80 dark:fill-indigo-300/80 font-mono text-[9px]"
                >
                  {mode === 'Ingress'
                    ? 'L7 Host & Path Rules'
                    : mode === 'LoadBalancer'
                      ? 'External IP 34.120.88.5'
                      : 'All Nodes :30080'}
                </text>
                <text
                  x="60"
                  y="60"
                  textAnchor="middle"
                  className="fill-slate-700 dark:fill-slate-300 font-mono text-[9px]"
                >
                  {mode === 'Ingress'
                    ? '/api → api-svc'
                    : mode === 'LoadBalancer'
                      ? 'TCP/443 → :30080'
                      : 'iptables / eBPF'}
                </text>
                {mode === 'Ingress' && (
                  <text
                    x="60"
                    y="74"
                    textAnchor="middle"
                    className="fill-slate-700 dark:fill-slate-300 font-mono text-[9px]"
                  >
                    /web → web-svc
                  </text>
                )}
              </g>
            )}

            {/* Node 3: Service Box(es) */}
            <g transform={`translate(372, ${apiSvcY - 38})`}>
              <rect
                width="132"
                height="76"
                rx="12"
                className="fill-white dark:fill-slate-900 stroke-indigo-500"
                strokeWidth="1.8"
              />
              <text
                x="66"
                y="21"
                textAnchor="middle"
                className="fill-slate-900 dark:fill-white font-mono text-[11px] font-bold"
              >
                Service: api-svc
              </text>
              <text
                x="66"
                y="36"
                textAnchor="middle"
                className="fill-indigo-600 dark:fill-indigo-400 font-mono text-[9.5px] font-semibold"
              >
                VIP 10.96.42.10:80
              </text>
              <text
                x="66"
                y="52"
                textAnchor="middle"
                className="fill-slate-500 dark:fill-slate-400 font-mono text-[8.5px]"
              >
                kube-proxy / eBPF
              </text>
              <text
                x="66"
                y="66"
                textAnchor="middle"
                className={`font-mono text-[9px] font-bold ${
                  activeApiEndpoints.length > 0
                    ? 'fill-emerald-600 dark:fill-emerald-400'
                    : 'fill-rose-600 dark:fill-rose-400'
                }`}
              >
                Endpoints: {activeApiEndpoints.length} Ready
              </text>
            </g>

            {mode === 'Ingress' && (
              <g transform={`translate(372, ${webSvcY - 38})`}>
                <rect
                  width="132"
                  height="76"
                  rx="12"
                  className="fill-white dark:fill-slate-900 stroke-violet-500"
                  strokeWidth="1.8"
                />
                <text
                  x="66"
                  y="21"
                  textAnchor="middle"
                  className="fill-slate-900 dark:fill-white font-mono text-[11px] font-bold"
                >
                  Service: web-svc
                </text>
                <text
                  x="66"
                  y="36"
                  textAnchor="middle"
                  className="fill-violet-600 dark:fill-violet-400 font-mono text-[9.5px] font-semibold"
                >
                  VIP 10.96.88.20:80
                </text>
                <text
                  x="66"
                  y="52"
                  textAnchor="middle"
                  className="fill-slate-500 dark:fill-slate-400 font-mono text-[8.5px]"
                >
                  kube-proxy / eBPF
                </text>
                <text
                  x="66"
                  y="66"
                  textAnchor="middle"
                  className={`font-mono text-[9px] font-bold ${
                    activeWebEndpoints.length > 0
                      ? 'fill-emerald-600 dark:fill-emerald-400'
                      : 'fill-rose-600 dark:fill-rose-400'
                  }`}
                >
                  Endpoints: {activeWebEndpoints.length} Ready
                </text>
              </g>
            )}

            {/* Node 4: Backend Pods (SVG visual mirror) */}
            {podSlots.map(({ pod, x, y }) => (
              <g key={pod.id} transform={`translate(${x - 62}, ${y - 24})`}>
                <rect
                  width="156"
                  height="48"
                  rx="10"
                  className={
                    pod.ready
                      ? 'fill-emerald-50/90 dark:fill-emerald-950/35 stroke-emerald-500/70'
                      : 'fill-rose-50/80 dark:fill-rose-950/30 stroke-rose-400/70'
                  }
                  strokeWidth="1.5"
                  strokeDasharray={pod.ready ? undefined : '4 3'}
                />
                <circle
                  cx="14"
                  cy="17"
                  r="4"
                  className={pod.ready ? 'fill-emerald-500' : 'fill-rose-500'}
                />
                <text
                  x="24"
                  y="20"
                  className="fill-slate-900 dark:fill-white font-mono text-[10.5px] font-bold"
                >
                  {pod.name}
                </text>
                <text
                  x="24"
                  y="35"
                  className="fill-slate-500 dark:fill-slate-400 font-mono text-[9px]"
                >
                  {pod.ip}:8080
                </text>
                <rect
                  x="112"
                  y="12"
                  width="36"
                  height="22"
                  rx="6"
                  className={
                    pod.ready ? 'fill-emerald-600' : 'fill-rose-500/20'
                  }
                />
                <text
                  x="130"
                  y="26"
                  textAnchor="middle"
                  className={`font-mono text-[9.5px] font-bold ${
                    pod.ready ? 'fill-white' : 'fill-rose-700 dark:fill-rose-300'
                  }`}
                >
                  {pod.ready ? `${pod.hits}×` : 'OUT'}
                </text>
              </g>
            ))}

            {/* Animated Flying Packets */}
            {packets.map((pkt) => {
              const kf = getPacketKeyframes(pkt);
              return (
                <motion.g key={pkt.id}>
                  <motion.circle
                    r="8"
                    fill={pkt.failed ? '#f43f5e' : pkt.group === 'api' ? '#4f46e5' : '#8b5cf6'}
                    stroke="#ffffff"
                    strokeWidth="2"
                    initial={{ cx: kf.cx[0], cy: kf.cy[0], opacity: 0.9 }}
                    animate={{ cx: kf.cx, cy: kf.cy, opacity: 1 }}
                    transition={{ duration: 1.0, ease: 'easeInOut' }}
                  />
                </motion.g>
              );
            })}
          </svg>
        </div>

        {/* Interactive Pod Readiness Toggles + Live EndpointSlice */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
          <div className="lg:col-span-7 rounded-xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-950/70 p-3.5">
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <div className="flex items-center gap-1.5">
                <Server className="h-3.5 w-3.5 text-indigo-500" />
                <span className="font-mono text-xs font-bold text-slate-900 dark:text-white">
                  Toggle Pod Readiness (Test Automatic Bypass)
                </span>
              </div>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                Click any Pod switch
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {visiblePods.map((pod) => (
                <button
                  key={pod.id}
                  type="button"
                  onClick={() => togglePodReady(pod.id)}
                  className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left transition cursor-pointer ${
                    pod.ready
                      ? 'border-emerald-500/35 bg-emerald-50/50 dark:bg-emerald-950/20 hover:bg-emerald-50 dark:hover:bg-emerald-950/35'
                      : 'border-rose-500/40 bg-rose-50/50 dark:bg-rose-950/20 hover:bg-rose-50 dark:hover:bg-rose-950/35'
                  }`}
                >
                  <div>
                    <div className="font-mono text-xs font-bold text-slate-900 dark:text-white">
                      {pod.name}
                    </div>
                    <div className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
                      {pod.ip} · {pod.hits} reqs
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`font-mono text-[10px] font-bold ${
                        pod.ready
                          ? 'text-emerald-700 dark:text-emerald-300'
                          : 'text-rose-700 dark:text-rose-300'
                      }`}
                    >
                      {pod.ready ? 'Ready' : 'NotReady'}
                    </span>
                    {pod.ready ? (
                      <ToggleRight className="h-5 w-5 text-emerald-500" />
                    ) : (
                      <ToggleLeft className="h-5 w-5 text-rose-500" />
                    )}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Live Packet Trace Inspector */}
          <div className="lg:col-span-5 overflow-hidden rounded-xl border border-slate-800 bg-[#0d1117] text-slate-200 flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-800 bg-slate-900/90 px-3 py-2">
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold text-slate-300">
                <Route className="h-3.5 w-3.5 text-indigo-400" />
                Live Packet Trace
              </span>
              <span className="font-mono text-[10px] text-slate-400">
                {mode === 'ClusterIP' ? (
                  <span className="inline-flex items-center gap-1">
                    <Network className="h-3 w-3" /> Internal
                  </span>
                ) : mode === 'LoadBalancer' ? (
                  <span className="inline-flex items-center gap-1">
                    <Cloud className="h-3 w-3" /> L4 External
                  </span>
                ) : mode === 'Ingress' ? (
                  <span className="inline-flex items-center gap-1">
                    <Layers className="h-3 w-3" /> L7 HTTP
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1">
                    <Globe className="h-3 w-3" /> NodePort
                  </span>
                )}
              </span>
            </div>

            <div className="p-3 font-mono text-[11px] space-y-2 flex-1 min-h-[126px] max-h-44 overflow-y-auto">
              {traces.length === 0 ? (
                <div className="text-slate-500 italic py-4 text-center">
                  Click &ldquo;Send Request&rdquo; or &ldquo;Burst 5×&rdquo; to trace packets across the cluster.
                </div>
              ) : (
                traces.map((tr) => (
                  <div
                    key={tr.id}
                    className="rounded-lg border border-slate-800 bg-slate-900/70 p-2 space-y-0.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-indigo-300 font-bold">{tr.path}</span>
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                          tr.status === '200 OK'
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : 'bg-rose-500/20 text-rose-300'
                        }`}
                      >
                        {tr.status}
                      </span>
                    </div>
                    {tr.hops.map((h) => (
                      <div key={h} className="text-[10.5px] text-slate-400">
                        → {h}
                      </div>
                    ))}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </InteractiveLab>
  );
}
