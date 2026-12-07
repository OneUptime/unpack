import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  Info,
  Layers,
  Pause,
  Play,
} from 'lucide-react';
import { InteractiveLab } from '../../components/LearningBlocks';

type DirectionMode = 'wrap' | 'unwrap';
type LayerKey = 'l7' | 'l4' | 'l3' | 'l2';

interface HeaderField {
  id: string;
  name: string;
  value: string;
  bytes: string;
  tooltip: string;
}

interface PacketLayer {
  key: LayerKey;
  osiLabel: string;
  name: string;
  pduName: string;
  headerBytes: number;
  trailerBytes?: number;
  analogy: string;
  accentBorder: string;
  accentBg: string;
  accentBadge: string;
  accentText: string;
  fields: HeaderField[];
}

const LAYERS: Record<LayerKey, PacketLayer> = {
  l7: {
    key: 'l7',
    osiLabel: 'L7 · Application',
    name: 'HTTP Request',
    pduName: 'Data / Payload',
    headerBytes: 86,
    analogy: 'The handwritten letter itself — what your app actually wants to say.',
    accentBorder: 'border-emerald-500/50',
    accentBg: 'bg-emerald-500/8 dark:bg-emerald-500/12',
    accentBadge: 'bg-emerald-600 text-white',
    accentText: 'text-emerald-700 dark:text-emerald-300',
    fields: [
      {
        id: 'method',
        name: 'Method & Path',
        value: 'GET /v1/status HTTP/1.1',
        bytes: '25 B',
        tooltip:
          'Tells the web server which action to perform (GET) and which resource (/v1/status) your browser wants.',
      },
      {
        id: 'host',
        name: 'Host Header',
        value: 'api.oneuptime.com',
        bytes: '24 B',
        tooltip:
          'Because one IP address can host hundreds of websites, the Host header names the exact domain you want.',
      },
      {
        id: 'accept',
        name: 'Headers & Body',
        value: 'Accept: application/json',
        bytes: '37 B',
        tooltip:
          'Metadata like auth tokens, cookies, content-type, and compression hints (gzip/br). With HTTPS, all of L7 is encrypted!',
      },
    ],
  },
  l4: {
    key: 'l4',
    osiLabel: 'L4 · Transport',
    name: 'TCP Segment',
    pduName: 'Segment',
    headerBytes: 20,
    analogy: 'Apartment number + delivery tracking receipt — picks the exact program and guarantees order.',
    accentBorder: 'border-violet-500/50',
    accentBg: 'bg-violet-500/8 dark:bg-violet-500/12',
    accentBadge: 'bg-violet-600 text-white',
    accentText: 'text-violet-700 dark:text-violet-300',
    fields: [
      {
        id: 'srcPort',
        name: 'Source Port',
        value: '54321',
        bytes: '2 B',
        tooltip:
          'A random ephemeral port (49152–65535) picked by your OS so replies return to this exact browser tab.',
      },
      {
        id: 'dstPort',
        name: 'Dest Port',
        value: '443 (HTTPS)',
        bytes: '2 B',
        tooltip:
          'Well-known service port on the server. Port 443 tells the server OS: hand these bytes to the HTTPS web server!',
      },
      {
        id: 'seq',
        name: 'SEQ Number',
        value: '1001',
        bytes: '4 B',
        tooltip:
          'Tracks the exact byte position in the stream so the receiver can reassemble out-of-order packets perfectly.',
      },
      {
        id: 'ack',
        name: 'ACK Number',
        value: '5001',
        bytes: '4 B',
        tooltip:
          'Tells the other side the next byte sequence number you expect — proving every earlier byte arrived safely.',
      },
      {
        id: 'flags',
        name: 'Flags & Window',
        value: 'PSH, ACK · Win 65535',
        bytes: '8 B',
        tooltip:
          'Control bits (SYN, ACK, FIN, RST) manage connection state; Receive Window tells the sender how many bytes fit in your buffer.',
      },
    ],
  },
  l3: {
    key: 'l3',
    osiLabel: 'L3 · Network',
    name: 'IPv4 Packet',
    pduName: 'Packet',
    headerBytes: 20,
    analogy: 'Global postal envelope with street addresses — routers read this to steer across continents.',
    accentBorder: 'border-sky-500/50',
    accentBg: 'bg-sky-500/8 dark:bg-sky-500/12',
    accentBadge: 'bg-sky-600 text-white',
    accentText: 'text-sky-700 dark:text-sky-300',
    fields: [
      {
        id: 'srcIp',
        name: 'Source IP',
        value: '192.168.1.42',
        bytes: '4 B',
        tooltip:
          'Your device’s private IP address (which your home router’s NAT will translate to your public IP on the way out).',
      },
      {
        id: 'dstIp',
        name: 'Dest IP',
        value: '104.21.48.12',
        bytes: '4 B',
        tooltip:
          'The global IPv4 destination resolved via DNS. Every router on the internet inspects this IP to choose the next hop.',
      },
      {
        id: 'ttl',
        name: 'TTL (Hop Limit)',
        value: '64',
        bytes: '1 B',
        tooltip:
          'Decrements by 1 at every router hop! If TTL hits 0, the router drops the packet so routing loops can’t live forever.',
      },
      {
        id: 'proto',
        name: 'Protocol',
        value: '6 (TCP)',
        bytes: '1 B',
        tooltip:
          'Tells the destination IP stack which L4 protocol is inside: 6 = TCP, 17 = UDP, 1 = ICMP (ping).',
      },
      {
        id: 'hdrMeta',
        name: 'Ver / Len / Checksum',
        value: 'IPv4 · 126 B · 0x7a3f',
        bytes: '10 B',
        tooltip:
          'Header checksum detects corrupted IP headers; Total Length specifies the entire IP packet size (max MTU usually 1500 B).',
      },
    ],
  },
  l2: {
    key: 'l2',
    osiLabel: 'L2 · Data Link',
    name: 'Ethernet Frame',
    pduName: 'Frame',
    headerBytes: 14,
    trailerBytes: 4,
    analogy: 'The delivery truck’s local hop label — rewritten at EVERY router hop until it reaches the server.',
    accentBorder: 'border-amber-500/50',
    accentBg: 'bg-amber-500/8 dark:bg-amber-500/12',
    accentBadge: 'bg-amber-600 text-white',
    accentText: 'text-amber-700 dark:text-amber-300',
    fields: [
      {
        id: 'dstMac',
        name: 'Dest MAC',
        value: 'aa:bb:cc:11:22:33',
        bytes: '6 B',
        tooltip:
          'Hardware address of your LOCAL next-hop gateway router (NOT the final server!). Discovered via ARP on your LAN.',
      },
      {
        id: 'srcMac',
        name: 'Source MAC',
        value: '8c:85:90:4a:1f:09',
        bytes: '6 B',
        tooltip:
          'Burned-in hardware address of your laptop’s Wi-Fi or Ethernet network interface card (NIC).',
      },
      {
        id: 'etherType',
        name: 'EtherType',
        value: '0x0800 (IPv4)',
        bytes: '2 B',
        tooltip:
          'Tells the receiving NIC what L3 payload sits inside this frame: 0x0800 = IPv4, 0x86DD = IPv6, 0x0806 = ARP.',
      },
      {
        id: 'fcs',
        name: 'FCS Trailer (CRC-32)',
        value: '0x9f2c44a1',
        bytes: '4 B',
        tooltip:
          'Frame Check Sequence appended to the tail. If electromagnetic noise flips even 1 bit on the cable, the NIC drops the corrupt frame immediately.',
      },
    ],
  },
};

const WRAP_ORDER: LayerKey[] = ['l7', 'l4', 'l3', 'l2'];
const UNWRAP_ORDER: LayerKey[] = ['l2', 'l3', 'l4', 'l7'];

export function PacketEncapsulationLab() {
  const [mode, setMode] = useState<DirectionMode>('wrap');
  const [depth, setDepth] = useState<number>(4); // 1..4 layers visible when wrapping, or steps peeled when unwrapping
  const [selectedLayer, setSelectedLayer] = useState<LayerKey>('l4');
  const [selectedFieldId, setSelectedFieldId] = useState<string>('dstPort');
  const [autoPlaying, setAutoPlaying] = useState<boolean>(false);

  // Determine which layers are currently wrapped around the packet
  const visibleLayers: LayerKey[] =
    mode === 'wrap'
      ? WRAP_ORDER.slice(0, depth)
      : WRAP_ORDER.slice(0, 5 - depth); // depth=1 => all 4 present; depth=4 => only l7 left!

  const activeSequenceLayer: LayerKey =
    mode === 'wrap' ? WRAP_ORDER[depth - 1] : UNWRAP_ORDER[depth - 1];

  useEffect(() => {
    if (!autoPlaying) return;
    const timer = window.setInterval(() => {
      setDepth((prev) => {
        if (prev >= 4) {
          setAutoPlaying(false);
          return prev;
        }
        const next = prev + 1;
        const nextLayer = mode === 'wrap' ? WRAP_ORDER[next - 1] : UNWRAP_ORDER[next - 1];
        setSelectedLayer(nextLayer);
        setSelectedFieldId(LAYERS[nextLayer].fields[0].id);
        return next;
      });
    }, 1350);
    return () => window.clearInterval(timer);
  }, [autoPlaying, mode]);

  const switchMode = (nextMode: DirectionMode) => {
    setAutoPlaying(false);
    setMode(nextMode);
    setDepth(1);
    const firstLayer = nextMode === 'wrap' ? 'l7' : 'l2';
    setSelectedLayer(firstLayer);
    setSelectedFieldId(LAYERS[firstLayer].fields[0].id);
  };

  const handleSelectLayer = (layerKey: LayerKey) => {
    setAutoPlaying(false);
    setSelectedLayer(layerKey);
    setSelectedFieldId(LAYERS[layerKey].fields[0].id);
  };

  const handleReset = () => {
    setAutoPlaying(false);
    setMode('wrap');
    setDepth(4);
    setSelectedLayer('l4');
    setSelectedFieldId('dstPort');
  };

  const currentLayerData = LAYERS[selectedLayer];
  const currentField =
    currentLayerData.fields.find((f) => f.id === selectedFieldId) ?? currentLayerData.fields[0];

  const totalBytes = visibleLayers.reduce(
    (sum, k) => sum + LAYERS[k].headerBytes + (LAYERS[k].trailerBytes ?? 0),
    0,
  );

  const hasL2 = visibleLayers.includes('l2');
  const hasL3 = visibleLayers.includes('l3');
  const hasL4 = visibleLayers.includes('l4');

  return (
    <InteractiveLab
      title="Interactive Packet Layer Peeler"
      subtitle="Switch between Sending (Encapsulate) and Receiving (Decapsulate), or click any envelope to inspect its live byte headers."
      badge="Lab 02 · Encapsulation"
      onReset={handleReset}
      controls={
        <div className="flex flex-wrap items-center gap-1.5">
          <div className="inline-flex rounded-lg border border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-0.5">
            <button
              type="button"
              onClick={() => switchMode('wrap')}
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold transition cursor-pointer ${
                mode === 'wrap'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <ArrowDownToLine className="h-3 w-3" />
              Sending (Wrap)
            </button>
            <button
              type="button"
              onClick={() => switchMode('unwrap')}
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold transition cursor-pointer ${
                mode === 'unwrap'
                  ? 'bg-amber-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <ArrowUpFromLine className="h-3 w-3" />
              Receiving (Unwrap)
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              if (!autoPlaying) {
                setDepth(1);
                const startLayer = mode === 'wrap' ? 'l7' : 'l2';
                setSelectedLayer(startLayer);
                setSelectedFieldId(LAYERS[startLayer].fields[0].id);
              }
              setAutoPlaying((p) => !p);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 dark:bg-emerald-600 hover:opacity-90 px-3 py-1.5 text-xs font-bold text-white transition cursor-pointer"
          >
            {autoPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {autoPlaying ? 'Pause' : mode === 'wrap' ? 'Animate Wrap' : 'Animate Peel'}
          </button>
        </div>
      }
    >
      {/* Layer Step Stepper Bar */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-950/80 px-3.5 py-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {(mode === 'wrap' ? WRAP_ORDER : UNWRAP_ORDER).map((lk, idx) => {
            const stepNum = idx + 1;
            const isCurrent = stepNum === depth;
            const isDone = stepNum < depth;
            const layer = LAYERS[lk];
            return (
              <button
                key={lk}
                type="button"
                onClick={() => {
                  setAutoPlaying(false);
                  setDepth(stepNum);
                  setSelectedLayer(lk);
                  setSelectedFieldId(layer.fields[0].id);
                }}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition cursor-pointer ${
                  isCurrent
                    ? 'border-emerald-500 bg-emerald-500/12 text-emerald-800 dark:text-emerald-200'
                    : isDone
                      ? 'border-zinc-200 dark:border-slate-700 bg-zinc-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300'
                      : 'border-zinc-200/70 dark:border-slate-800 bg-transparent text-slate-400 dark:text-slate-500'
                }`}
              >
                <span className="font-mono text-[10px]">0{stepNum}</span>
                <span>{layer.osiLabel.split(' · ')[0]}</span>
                <span className="hidden sm:inline">{layer.name.split(' ')[0]}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 font-mono text-[11px] text-slate-600 dark:text-slate-300">
          <Layers className="h-3.5 w-3.5 text-emerald-500" />
          <span>
            Frame Size: <strong className="text-slate-900 dark:text-white">{totalBytes} B</strong> / 1500 B MTU
          </span>
        </div>
      </div>

      {/* Russian-Doll Concentric Envelope Visualizer */}
      <div className="rounded-2xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-950/90 p-4 sm:p-5">
        <div className="flex items-center justify-between mb-3">
          <span className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {mode === 'wrap'
              ? `Step ${depth}/4: Wrapping ${LAYERS[activeSequenceLayer].osiLabel}`
              : `Step ${depth}/4: Peeling ${LAYERS[activeSequenceLayer].osiLabel}`}
          </span>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Click any colored envelope to inspect bytes
          </span>
        </div>

        {/* Nested Boxes: L2 -> L3 -> L4 -> L7 */}
        <div className="overflow-x-auto pb-1">
          <motion.div
            layout
            onClick={(e) => {
              e.stopPropagation();
              if (hasL2) handleSelectLayer('l2');
            }}
            className={`rounded-2xl border-2 p-3 transition-all ${
              hasL2
                ? `${LAYERS.l2.accentBg} ${
                    selectedLayer === 'l2'
                      ? 'border-amber-500 ring-2 ring-amber-500/30 shadow-md'
                      : 'border-amber-500/35 hover:border-amber-500/70'
                  } cursor-pointer`
                : 'border-dashed border-zinc-200 dark:border-slate-800 bg-transparent'
            }`}
          >
            <div className="flex items-center justify-between gap-2 mb-2">
              <div className="flex items-center gap-2">
                <span
                  className={`rounded-md px-2 py-0.5 font-mono text-[10px] font-bold ${
                    hasL2
                      ? LAYERS.l2.accentBadge
                      : 'bg-zinc-200 dark:bg-slate-800 text-slate-500 dark:text-slate-500'
                  }`}
                >
                  L2 · ETHERNET HEADER (14 B)
                </span>
                {hasL2 ? (
                  <span className="font-mono text-[10.5px] text-amber-800 dark:text-amber-300 hidden sm:inline">
                    MAC aa:bb:cc:11:22:33 ← 8c:85:90:4a:1f:09
                  </span>
                ) : (
                  <span className="font-mono text-[10px] text-slate-400">
                    {mode === 'wrap' ? 'Not wrapped yet' : 'Peeled off by NIC'}
                  </span>
                )}
              </div>
              {hasL2 && (
                <span className="rounded bg-amber-500/20 px-1.5 py-0.5 font-mono text-[9.5px] font-bold text-amber-800 dark:text-amber-300">
                  + 4 B FCS Trailer
                </span>
              )}
            </div>

            {/* L3 IPv4 Wrapper */}
            <motion.div
              layout
              onClick={(e) => {
                e.stopPropagation();
                if (hasL3) handleSelectLayer('l3');
              }}
              className={`rounded-xl border-2 p-3 transition-all ${
                hasL3
                  ? `${LAYERS.l3.accentBg} ${
                      selectedLayer === 'l3'
                        ? 'border-sky-500 ring-2 ring-sky-500/30 shadow-md'
                        : 'border-sky-500/35 hover:border-sky-500/70'
                    } cursor-pointer`
                  : 'border-dashed border-zinc-200 dark:border-slate-800 bg-transparent'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <div className="flex items-center gap-2">
                  <span
                    className={`rounded-md px-2 py-0.5 font-mono text-[10px] font-bold ${
                      hasL3
                        ? LAYERS.l3.accentBadge
                        : 'bg-zinc-200 dark:bg-slate-800 text-slate-500 dark:text-slate-500'
                    }`}
                  >
                    L3 · IPv4 HEADER (20 B)
                  </span>
                  {hasL3 ? (
                    <span className="font-mono text-[10.5px] text-sky-800 dark:text-sky-300 hidden sm:inline">
                      192.168.1.42 → 104.21.48.12 · TTL 64
                    </span>
                  ) : (
                    <span className="font-mono text-[10px] text-slate-400">
                      {mode === 'wrap' ? 'Not wrapped yet' : 'Peeled off by IP stack'}
                    </span>
                  )}
                </div>
              </div>

              {/* L4 TCP Wrapper */}
              <motion.div
                layout
                onClick={(e) => {
                  e.stopPropagation();
                  if (hasL4) handleSelectLayer('l4');
                }}
                className={`rounded-xl border-2 p-3 transition-all ${
                  hasL4
                    ? `${LAYERS.l4.accentBg} ${
                        selectedLayer === 'l4'
                          ? 'border-violet-500 ring-2 ring-violet-500/30 shadow-md'
                          : 'border-violet-500/35 hover:border-violet-500/70'
                      } cursor-pointer`
                    : 'border-dashed border-zinc-200 dark:border-slate-800 bg-transparent'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded-md px-2 py-0.5 font-mono text-[10px] font-bold ${
                        hasL4
                          ? LAYERS.l4.accentBadge
                          : 'bg-zinc-200 dark:bg-slate-800 text-slate-500 dark:text-slate-500'
                      }`}
                    >
                      L4 · TCP HEADER (20 B)
                    </span>
                    {hasL4 ? (
                      <span className="font-mono text-[10.5px] text-violet-800 dark:text-violet-300 hidden sm:inline">
                        :54321 → :443 · SEQ 1001 · ACK 5001
                      </span>
                    ) : (
                      <span className="font-mono text-[10px] text-slate-400">
                        {mode === 'wrap' ? 'Not wrapped yet' : 'Peeled off by TCP socket'}
                      </span>
                    )}
                  </div>
                </div>

                {/* L7 HTTP Payload (Always present!) */}
                <motion.div
                  layout
                  onClick={(e) => {
                    e.stopPropagation();
                    handleSelectLayer('l7');
                  }}
                  className={`rounded-lg border-2 p-3 transition-all cursor-pointer ${
                    LAYERS.l7.accentBg
                  } ${
                    selectedLayer === 'l7'
                      ? 'border-emerald-500 ring-2 ring-emerald-500/30 shadow-md'
                      : 'border-emerald-500/40 hover:border-emerald-500/80'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className={`rounded-md px-2 py-0.5 font-mono text-[10px] font-bold ${LAYERS.l7.accentBadge}`}>
                      L7 · HTTP PAYLOAD (86 B)
                    </span>
                    <span className="font-mono text-xs font-semibold text-emerald-800 dark:text-emerald-200">
                      GET /v1/status HTTP/1.1 · Host: api.oneuptime.com
                    </span>
                  </div>
                </motion.div>
              </motion.div>
            </motion.div>
          </motion.div>
        </div>
      </div>

      {/* Live Byte Header Inspector for Selected Layer */}
      <div className="mt-4 rounded-2xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-950/90 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <span className={`rounded-md px-2 py-0.5 font-mono text-[10.5px] font-bold ${currentLayerData.accentBadge}`}>
              {currentLayerData.osiLabel}
            </span>
            <h4 className="text-sm font-bold text-slate-900 dark:text-white">
              {currentLayerData.name} ({currentLayerData.pduName})
            </h4>
          </div>
          <span className="text-xs italic text-slate-500 dark:text-slate-400">
            “{currentLayerData.analogy}”
          </span>
        </div>

        {/* Clickable Byte Field Tiles */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
          {currentLayerData.fields.map((field) => {
            const isSelected = field.id === currentField.id;
            return (
              <button
                key={field.id}
                type="button"
                onClick={() => setSelectedFieldId(field.id)}
                className={`rounded-xl border p-2.5 text-left transition cursor-pointer ${
                  isSelected
                    ? 'border-emerald-500 bg-emerald-500/10 ring-1 ring-emerald-500/30'
                    : 'border-zinc-200 dark:border-slate-800 bg-zinc-50/70 dark:bg-slate-900/70 hover:border-zinc-300 dark:hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between gap-1 mb-0.5">
                  <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200">
                    {field.name}
                  </span>
                  <span className="font-mono text-[10px] text-slate-400">{field.bytes}</span>
                </div>
                <div className="font-mono text-xs font-semibold text-slate-900 dark:text-white truncate">
                  {field.value}
                </div>
              </button>
            );
          })}
        </div>

        {/* Plain-English Tooltip Panel */}
        <AnimatePresence mode="wait">
          <motion.div
            key={`${selectedLayer}-${currentField.id}`}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.15 }}
            className="mt-3 flex items-start gap-2.5 rounded-xl border border-emerald-500/25 bg-emerald-500/8 dark:bg-emerald-500/10 px-3.5 py-3"
          >
            <Info className="h-4 w-4 text-emerald-600 dark:text-emerald-400 mt-0.5 shrink-0" />
            <div className="text-xs sm:text-[13px] leading-relaxed text-slate-700 dark:text-slate-200">
              <strong className="text-slate-900 dark:text-white mr-1.5">
                {currentField.name} ({currentField.value}):
              </strong>
              {currentField.tooltip}
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </InteractiveLab>
  );
}
