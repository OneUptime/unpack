import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Binary, Network, SplitSquareHorizontal } from 'lucide-react';
import { InteractiveLab } from '../../components/LearningBlocks';

function parseIpv4ToUint32(ip: string): number | null {
  const parts = ip.trim().split('.');
  if (parts.length !== 4) return null;
  let value = 0;
  for (const part of parts) {
    if (!/^\d{1,3}$/.test(part)) return null;
    const n = Number(part);
    if (n < 0 || n > 255) return null;
    value = ((value << 8) | n) >>> 0;
  }
  return value >>> 0;
}

function uint32ToIpv4(num: number): string {
  const u = num >>> 0;
  return [(u >>> 24) & 255, (u >>> 16) & 255, (u >>> 8) & 255, u & 255].join('.');
}

function prefixToMaskUint32(prefix: number): number {
  if (prefix <= 0) return 0;
  if (prefix >= 32) return 0xffffffff >>> 0;
  return (0xffffffff << (32 - prefix)) >>> 0;
}

function classifyIpScope(ipUint: number): { label: string; badgeClass: string } {
  const o1 = (ipUint >>> 24) & 255;
  const o2 = (ipUint >>> 16) & 255;
  if (o1 === 10) {
    return {
      label: 'RFC 1918 Private (10.0.0.0/8)',
      badgeClass: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
    };
  }
  if (o1 === 172 && o2 >= 16 && o2 <= 31) {
    return {
      label: 'RFC 1918 Private (172.16.0.0/12)',
      badgeClass: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
    };
  }
  if (o1 === 192 && o2 === 168) {
    return {
      label: 'RFC 1918 Private (192.168.0.0/16)',
      badgeClass: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
    };
  }
  if (o1 === 127) {
    return {
      label: 'Loopback (127.0.0.0/8)',
      badgeClass: 'bg-violet-500/15 text-violet-700 dark:text-violet-300 border-violet-500/30',
    };
  }
  if (o1 === 100 && o2 >= 64 && o2 <= 127) {
    return {
      label: 'Carrier-Grade NAT (100.64.0.0/10)',
      badgeClass: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30',
    };
  }
  return {
    label: 'Public / Routable Space',
    badgeClass: 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30',
  };
}

interface CidrPreset {
  label: string;
  ip: string;
  prefix: number;
  hint: string;
}

const PRESETS: CidrPreset[] = [
  { label: '/16 VPC', ip: '10.0.0.0', prefix: 16, hint: 'Cloud VPC (65,534 hosts)' },
  { label: '/24 Subnet', ip: '192.168.1.42', prefix: 24, hint: 'Classic LAN / Subnet (254 hosts)' },
  { label: '/28 Tiny', ip: '10.0.1.35', prefix: 28, hint: 'Small service subnet (14 hosts)' },
  { label: '/32 Single Host', ip: '203.0.113.7', prefix: 32, hint: 'Exact firewall / route match (1 IP)' },
];

const SUBNET_ROLES = [
  'Public Ingress',
  'App Nodes',
  'Private DB',
  'Cache / Queue',
  'Monitoring',
  'CI Runners',
  'VPN Gateway',
  'Reserved',
];

const SUBNET_COLORS = [
  'border-emerald-500/45 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200',
  'border-sky-500/45 bg-sky-500/10 text-sky-800 dark:text-sky-200',
  'border-violet-500/45 bg-violet-500/10 text-violet-800 dark:text-violet-200',
  'border-amber-500/45 bg-amber-500/10 text-amber-800 dark:text-amber-200',
  'border-teal-500/45 bg-teal-500/10 text-teal-800 dark:text-teal-200',
  'border-rose-500/45 bg-rose-500/10 text-rose-800 dark:text-rose-200',
  'border-indigo-500/45 bg-indigo-500/10 text-indigo-800 dark:text-indigo-200',
  'border-slate-400/50 bg-slate-500/10 text-slate-700 dark:text-slate-300',
];

export function CidrSubnetLab() {
  const [ipText, setIpText] = useState<string>('192.168.1.42');
  const [ipUint, setIpUint] = useState<number>(() => parseIpv4ToUint32('192.168.1.42') ?? 0xc0a8012a);
  const [prefix, setPrefix] = useState<number>(24);
  const [splitCount, setSplitCount] = useState<1 | 2 | 4 | 8>(4);

  const isInputValid = parseIpv4ToUint32(ipText) !== null;

  const handleIpChange = (val: string) => {
    setIpText(val);
    const parsed = parseIpv4ToUint32(val);
    if (parsed !== null) {
      setIpUint(parsed);
    }
  };

  const handlePreset = (preset: CidrPreset) => {
    const parsed = parseIpv4ToUint32(preset.ip);
    if (parsed !== null) {
      setIpText(preset.ip);
      setIpUint(parsed);
      setPrefix(preset.prefix);
      if (preset.prefix >= 30) {
        setSplitCount(1);
      } else if (preset.prefix === 24) {
        setSplitCount(4);
      }
    }
  };

  const toggleBit = (bitIndex: number) => {
    // bitIndex 0 is MSB (bit 31), 31 is LSB (bit 0)
    const shift = 31 - bitIndex;
    const toggled = (ipUint ^ (1 << shift)) >>> 0;
    setIpUint(toggled);
    setIpText(uint32ToIpv4(toggled));
  };

  const handleReset = () => {
    handlePreset(PRESETS[1]);
    setSplitCount(4);
  };

  const calc = useMemo(() => {
    const mask = prefixToMaskUint32(prefix);
    const wildcard = (~mask) >>> 0;
    const network = (ipUint & mask) >>> 0;
    const broadcast = (network | wildcard) >>> 0;
    const hostBits = 32 - prefix;
    const totalAddresses = Math.pow(2, hostBits);

    let usableHosts = 0;
    let firstUsable = network;
    let lastUsable = broadcast;

    if (prefix === 32) {
      usableHosts = 1;
      firstUsable = network;
      lastUsable = network;
    } else if (prefix === 31) {
      // RFC 3021 point-to-point link
      usableHosts = 2;
      firstUsable = network;
      lastUsable = broadcast;
    } else {
      usableHosts = Math.max(0, totalAddresses - 2);
      firstUsable = (network + 1) >>> 0;
      lastUsable = (broadcast - 1) >>> 0;
    }

    const bits: number[] = [];
    for (let i = 31; i >= 0; i--) {
      bits.push((ipUint >>> i) & 1);
    }

    const maskOctets = [
      (mask >>> 24) & 255,
      (mask >>> 16) & 255,
      (mask >>> 8) & 255,
      mask & 255,
    ];
    const ipOctets = [
      (ipUint >>> 24) & 255,
      (ipUint >>> 16) & 255,
      (ipUint >>> 8) & 255,
      ipUint & 255,
    ];

    return {
      mask,
      wildcard,
      network,
      broadcast,
      hostBits,
      totalAddresses,
      usableHosts,
      firstUsable,
      lastUsable,
      bits,
      maskOctets,
      ipOctets,
      scope: classifyIpScope(network),
    };
  }, [ipUint, prefix]);

  // Subnet Splitter computation (splits current network or /24 when possible)
  const splitExtraBits = splitCount === 1 ? 0 : splitCount === 2 ? 1 : splitCount === 4 ? 2 : 3;
  const effectiveExtraBits = Math.min(splitExtraBits, Math.max(0, 32 - prefix));
  const actualSplitCount = Math.pow(2, effectiveExtraBits);
  const childPrefix = prefix + effectiveExtraBits;
  const childBlockSize = Math.pow(2, 32 - childPrefix);

  const childSubnets = useMemo(() => {
    const list: {
      index: number;
      cidr: string;
      range: string;
      usable: number;
      role: string;
    }[] = [];
    for (let i = 0; i < actualSplitCount; i++) {
      const childNet = (calc.network + i * childBlockSize) >>> 0;
      const childBcast = (childNet + childBlockSize - 1) >>> 0;
      const childUsable =
        childPrefix === 32 ? 1 : childPrefix === 31 ? 2 : Math.max(0, childBlockSize - 2);
      list.push({
        index: i,
        cidr: `${uint32ToIpv4(childNet)}/${childPrefix}`,
        range: `${uint32ToIpv4(childNet)} – ${uint32ToIpv4(childBcast)}`,
        usable: childUsable,
        role: SUBNET_ROLES[i % SUBNET_ROLES.length],
      });
    }
    return list;
  }, [actualSplitCount, calc.network, childBlockSize, childPrefix]);

  return (
    <InteractiveLab
      title="Interactive CIDR & 32-Bit Binary Bitmask Visualizer"
      subtitle="Slide the prefix mask, click any individual bit to flip it, and split networks into smaller subnets live."
      badge="Lab 03 · IPv4 & CIDR"
      onReset={handleReset}
      controls={
        <div className="flex flex-wrap items-center gap-1.5">
          {PRESETS.map((p) => {
            const active = prefix === p.prefix && uint32ToIpv4(ipUint) === p.ip;
            return (
              <button
                key={p.label}
                type="button"
                onClick={() => handlePreset(p)}
                title={p.hint}
                className={`rounded-lg border px-2.5 py-1 font-mono text-[11px] font-bold transition cursor-pointer ${
                  active
                    ? 'border-emerald-500 bg-emerald-600 text-white'
                    : 'border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-emerald-500/50'
                }`}
              >
                {p.label}
              </button>
            );
          })}
        </div>
      }
    >
      {/* Top Controls Row: IP Input + Prefix Slider */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 mb-5 rounded-2xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-950/90 p-4">
        <div className="md:col-span-5">
          <label
            htmlFor="cidr-ip-input"
            className="block font-mono text-[10.5px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5"
          >
            IPv4 Address
          </label>
          <div className="flex items-center gap-2">
            <input
              id="cidr-ip-input"
              type="text"
              value={ipText}
              onChange={(e) => handleIpChange(e.target.value)}
              className={`w-full rounded-xl border px-3 py-2 font-mono text-sm font-bold bg-zinc-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 ${
                isInputValid
                  ? 'border-zinc-200 dark:border-slate-700 focus:ring-emerald-500/40'
                  : 'border-rose-500 focus:ring-rose-500/40'
              }`}
            />
            <span className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 font-mono text-sm font-extrabold text-emerald-700 dark:text-emerald-300 shrink-0">
              /{prefix}
            </span>
          </div>
          <div className="mt-2 flex items-center gap-2">
            <span
              className={`inline-flex items-center rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-bold ${calc.scope.badgeClass}`}
            >
              {calc.scope.label}
            </span>
          </div>
        </div>

        <div className="md:col-span-7 flex flex-col justify-center">
          <div className="flex items-center justify-between mb-2">
            <label
              htmlFor="cidr-prefix-slider"
              className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400"
            >
              CIDR Prefix Length: <span className="text-emerald-600 dark:text-emerald-400">/{prefix}</span>
            </label>
            <span className="font-mono text-xs text-slate-600 dark:text-slate-300">
              <strong className="text-emerald-600 dark:text-emerald-400">{prefix}</strong> Network bits ·{' '}
              <strong className="text-sky-600 dark:text-sky-400">{calc.hostBits}</strong> Host bits
            </span>
          </div>
          <input
            id="cidr-prefix-slider"
            type="range"
            min={8}
            max={32}
            value={prefix}
            onChange={(e) => setPrefix(Number(e.target.value))}
            className="unpack-slider w-full"
          />
          <div className="mt-1.5 flex justify-between font-mono text-[10px] text-slate-400">
            <span>/8 (16.7M)</span>
            <span>/16 (65k)</span>
            <span>/24 (254)</span>
            <span>/28 (14)</span>
            <span>/32 (1)</span>
          </div>
        </div>
      </div>

      {/* 32-Bit Color-Coded Binary Bitmask Visualizer */}
      <div className="rounded-2xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-950/90 p-4 mb-4">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <Binary className="h-4 w-4 text-emerald-500" />
            <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
              All 32 IPv4 Bits (Click any bit to flip 0 ↔ 1)
            </span>
          </div>
          <div className="flex items-center gap-3 text-[11px] font-medium">
            <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-300">
              <span className="h-2.5 w-2.5 rounded-xs bg-emerald-500" />
              Network Prefix ({prefix} bits)
            </span>
            <span className="inline-flex items-center gap-1.5 text-sky-700 dark:text-sky-300">
              <span className="h-2.5 w-2.5 rounded-xs bg-sky-500" />
              Host Bits ({calc.hostBits} bits)
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
          {[0, 1, 2, 3].map((octetIdx) => {
            const startBit = octetIdx * 8;
            return (
              <div
                key={octetIdx}
                className="rounded-xl border border-zinc-200/90 dark:border-slate-800 bg-zinc-50/80 dark:bg-slate-900/70 p-2.5"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="font-mono text-[10px] font-semibold text-slate-400">
                    Octet {octetIdx + 1}
                  </span>
                  <div className="flex items-center gap-1.5 font-mono text-[11px]">
                    <span className="font-extrabold text-slate-900 dark:text-white">
                      {calc.ipOctets[octetIdx]}
                    </span>
                    <span className="text-slate-400">/</span>
                    <span className="text-slate-500 dark:text-slate-400" title="Subnet mask octet">
                      {calc.maskOctets[octetIdx]}
                    </span>
                  </div>
                </div>
                <div className="grid grid-cols-8 gap-1">
                  {Array.from({ length: 8 }).map((_, offset) => {
                    const globalBitIdx = startBit + offset;
                    const bitVal = calc.bits[globalBitIdx];
                    const isNetworkBit = globalBitIdx < prefix;
                    return (
                      <motion.button
                        key={globalBitIdx}
                        type="button"
                        whileTap={{ scale: 0.88 }}
                        onClick={() => toggleBit(globalBitIdx)}
                        title={`Bit ${globalBitIdx + 1} (${isNetworkBit ? 'Network' : 'Host'}) — click to flip`}
                        className={`flex h-8 items-center justify-center rounded-md border font-mono text-xs font-extrabold transition cursor-pointer ${
                          isNetworkBit
                            ? bitVal === 1
                              ? 'border-emerald-500 bg-emerald-500 text-white shadow-xs'
                              : 'border-emerald-500/40 bg-emerald-500/12 text-emerald-800 dark:text-emerald-300'
                            : bitVal === 1
                              ? 'border-sky-500 bg-sky-500 text-white shadow-xs'
                              : 'border-sky-500/40 bg-sky-500/12 text-sky-800 dark:text-sky-300'
                        }`}
                      >
                        {bitVal}
                      </motion.button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Exact Calculated Network Metrics Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-2.5 mb-5">
        {[
          {
            label: 'Network Address',
            value: `${uint32ToIpv4(calc.network)}/${prefix}`,
            note: 'All host bits = 0',
            highlight: 'text-emerald-700 dark:text-emerald-300',
          },
          {
            label: 'Broadcast Address',
            value: uint32ToIpv4(calc.broadcast),
            note: prefix >= 31 ? 'No broadcast (host/p2p)' : 'All host bits = 1',
            highlight: 'text-amber-700 dark:text-amber-300',
          },
          {
            label: 'Subnet Mask',
            value: uint32ToIpv4(calc.mask),
            note: `Wildcard: ${uint32ToIpv4(calc.wildcard)}`,
            highlight: 'text-slate-900 dark:text-white',
          },
          {
            label: 'First Usable IP',
            value: uint32ToIpv4(calc.firstUsable),
            note: prefix === 32 ? 'Host itself' : 'Typically gateway (.1)',
            highlight: 'text-sky-700 dark:text-sky-300',
          },
          {
            label: 'Last Usable IP',
            value: uint32ToIpv4(calc.lastUsable),
            note: prefix >= 31 ? 'Single / P2P endpoint' : 'Broadcast − 1',
            highlight: 'text-sky-700 dark:text-sky-300',
          },
          {
            label: 'Total Usable Hosts',
            value: calc.usableHosts.toLocaleString(),
            note:
              prefix === 32
                ? '1 exact host IP'
                : prefix === 31
                  ? 'RFC 3021 P2P (2 IPs)'
                  : `2^${calc.hostBits} − 2 (${calc.totalAddresses.toLocaleString()} total)`,
            highlight: 'text-emerald-700 dark:text-emerald-300',
          },
        ].map((card) => (
          <div
            key={card.label}
            className="rounded-xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-950/90 p-3"
          >
            <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-slate-400">
              {card.label}
            </div>
            <div className={`mt-1 font-mono text-sm sm:text-base font-extrabold truncate ${card.highlight}`}>
              {card.value}
            </div>
            <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400 truncate">
              {card.note}
            </div>
          </div>
        ))}
      </div>

      {/* Visual Subnet Splitter */}
      <div className="rounded-2xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-950/90 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
          <div className="flex items-center gap-2">
            <SplitSquareHorizontal className="h-4 w-4 text-emerald-500" />
            <div>
              <div className="text-xs font-bold text-slate-900 dark:text-white">
                Subnet Slicer: Split {uint32ToIpv4(calc.network)}/{prefix} into Smaller Subnets
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                Borrowing {effectiveExtraBits} host bit{effectiveExtraBits === 1 ? '' : 's'} creates{' '}
                {actualSplitCount} equal /{childPrefix} blocks.
              </div>
            </div>
          </div>
          <div className="inline-flex rounded-lg border border-zinc-200 dark:border-slate-700 bg-zinc-50 dark:bg-slate-900 p-0.5">
            {([1, 2, 4, 8] as const).map((cnt) => {
              const disabled = cnt > 1 && prefix + Math.log2(cnt) > 32;
              return (
                <button
                  key={cnt}
                  type="button"
                  disabled={disabled}
                  onClick={() => setSplitCount(cnt)}
                  className={`rounded-md px-2.5 py-1 font-mono text-xs font-bold transition cursor-pointer disabled:opacity-35 ${
                    actualSplitCount === cnt
                      ? 'bg-emerald-600 text-white'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {cnt}×
                </button>
              );
            })}
          </div>
        </div>

        {/* Visual Proportional Address Space Bar */}
        <div className="flex h-3 w-full gap-1 overflow-hidden rounded-full bg-zinc-100 dark:bg-slate-900 p-0.5 mb-3">
          {childSubnets.map((sub, i) => (
            <motion.div
              key={sub.cidr}
              layout
              transition={{ duration: 0.25 }}
              className={`h-full flex-1 rounded-full ${
                i % 4 === 0
                  ? 'bg-emerald-500'
                  : i % 4 === 1
                    ? 'bg-sky-500'
                    : i % 4 === 2
                      ? 'bg-violet-500'
                      : 'bg-amber-500'
              }`}
            />
          ))}
        </div>

        {/* Child Subnet Blocks */}
        <div
          className={`grid gap-2 ${
            actualSplitCount === 1
              ? 'grid-cols-1'
              : actualSplitCount === 2
                ? 'grid-cols-1 sm:grid-cols-2'
                : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
          }`}
        >
          {childSubnets.map((sub, idx) => (
            <motion.div
              key={sub.cidr}
              layout
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.2 }}
              className={`rounded-xl border p-2.5 ${SUBNET_COLORS[idx % SUBNET_COLORS.length]}`}
            >
              <div className="flex items-center justify-between gap-1 mb-1">
                <span className="text-[10.5px] font-bold truncate">{sub.role}</span>
                <Network className="h-3 w-3 shrink-0 opacity-75" />
              </div>
              <div className="font-mono text-xs font-extrabold">{sub.cidr}</div>
              <div className="font-mono text-[10px] opacity-80 truncate mt-0.5">{sub.range}</div>
              <div className="mt-1.5 font-mono text-[10px] font-bold">
                {sub.usable.toLocaleString()} usable IPs
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </InteractiveLab>
  );
}
