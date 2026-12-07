import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Clock,
  Database,
  FastForward,
  Flame,
  Search,
  Server,
  Snowflake,
  Trash2,
} from 'lucide-react';
import { InteractiveLab } from '../../components/LearningBlocks';

interface DomainPreset {
  domain: string;
  tld: string;
  recordType: 'A' | 'AAAA' | 'MX' | 'CNAME';
  answer: string;
  authNs: string;
  ttlSeconds: number;
}

interface CacheEntry {
  domain: string;
  recordType: string;
  answer: string;
  initialTtl: number;
  remainingTtl: number;
}

interface HopLog {
  id: number;
  stepLabel: string;
  from: string;
  to: string;
  message: string;
  ms: number;
  tone: 'sky' | 'amber' | 'violet' | 'emerald';
}

const DOMAIN_PRESETS: DomainPreset[] = [
  {
    domain: 'api.oneuptime.com',
    tld: '.com',
    recordType: 'A',
    answer: '104.21.48.12',
    authNs: 'ns1.cloudflare.com',
    ttlSeconds: 30,
  },
  {
    domain: 'unpackdocker.com',
    tld: '.com',
    recordType: 'A',
    answer: '76.76.21.21',
    authNs: 'ns1.vercel-dns.com',
    ttlSeconds: 25,
  },
  {
    domain: 'docs.kubernetes.io',
    tld: '.io',
    recordType: 'CNAME',
    answer: 'k8s-docs.netlify.app → 35.190.247.0',
    authNs: 'ns-cloud-c1.googledomains.com',
    ttlSeconds: 40,
  },
  {
    domain: 'oneuptime.com',
    tld: '.com',
    recordType: 'MX',
    answer: '10 aspmx.l.google.com',
    authNs: 'ns1.cloudflare.com',
    ttlSeconds: 35,
  },
];

function resolveDomainMeta(input: string): DomainPreset {
  const clean = input.trim().toLowerCase().replace(/^https?:\/\//, '').split('/')[0] || 'api.oneuptime.com';
  const preset = DOMAIN_PRESETS.find((p) => p.domain === clean);
  if (preset) return preset;
  const parts = clean.split('.');
  const tld = parts.length > 1 ? `.${parts[parts.length - 1]}` : '.com';
  const rootZone = parts.length >= 2 ? parts.slice(-2).join('.') : clean;
  // Deterministic mock IP from domain hash
  let hash = 0;
  for (let i = 0; i < clean.length; i++) {
    hash = (hash * 31 + clean.charCodeAt(i)) % 240;
  }
  return {
    domain: clean,
    tld,
    recordType: 'A',
    answer: `198.51.100.${(hash % 220) + 12}`,
    authNs: `ns1.${rootZone}`,
    ttlSeconds: 30,
  };
}

export function DnsResolverLab() {
  const [queryInput, setQueryInput] = useState<string>('api.oneuptime.com');
  const [cacheMode, setCacheMode] = useState<'cold' | 'cached'>('cold');
  const [activeHop, setActiveHop] = useState<number>(0); // 0 idle, 1 stub->rec, 2 rec->root, 3 rec->tld, 4 rec->auth, 5 rec->stub (done)
  const [resolving, setResolving] = useState<boolean>(false);
  const [wasCacheHit, setWasCacheHit] = useState<boolean>(false);
  const [hopLogs, setHopLogs] = useState<HopLog[]>([]);
  const [totalMs, setTotalMs] = useState<number>(0);
  const [cacheTable, setCacheTable] = useState<Record<string, CacheEntry>>({
    'unpackdocker.com': {
      domain: 'unpackdocker.com',
      recordType: 'A',
      answer: '76.76.21.21',
      initialTtl: 25,
      remainingTtl: 18,
    },
  });

  const timersRef = useRef<number[]>([]);

  const clearTimers = useCallback(() => {
    for (const t of timersRef.current) {
      window.clearTimeout(t);
    }
    timersRef.current = [];
  }, []);

  // Live 1-second TTL ticker for cached DNS entries!
  useEffect(() => {
    const interval = window.setInterval(() => {
      setCacheTable((prev) => {
        const next: Record<string, CacheEntry> = {};
        let changed = false;
        for (const [k, entry] of Object.entries(prev)) {
          if (entry.remainingTtl > 1) {
            next[k] = { ...entry, remainingTtl: entry.remainingTtl - 1 };
            changed = true;
          } else {
            changed = true; // Expired and evicted from cache!
          }
        }
        return changed ? next : prev;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    return () => clearTimers();
  }, [clearTimers]);

  const meta = resolveDomainMeta(queryInput);
  const cachedEntry = cacheTable[meta.domain];

  const handleModeSwitch = (nextMode: 'cold' | 'cached') => {
    clearTimers();
    setResolving(false);
    setActiveHop(0);
    setCacheMode(nextMode);
    if (nextMode === 'cached') {
      setCacheTable((prev) => ({
        ...prev,
        [meta.domain]: {
          domain: meta.domain,
          recordType: meta.recordType,
          answer: meta.answer,
          initialTtl: meta.ttlSeconds,
          remainingTtl: prev[meta.domain]?.remainingTtl ?? meta.ttlSeconds,
        },
      }));
    } else {
      setCacheTable((prev) => {
        const copy = { ...prev };
        delete copy[meta.domain];
        return copy;
      });
    }
  };

  const handleResolve = (domainOverride?: string) => {
    clearTimers();
    const targetDomain = domainOverride ?? queryInput;
    const target = resolveDomainMeta(targetDomain);
    if (domainOverride) {
      setQueryInput(domainOverride);
    }

    const existingCache = cacheTable[target.domain];
    const isHit = existingCache !== undefined && existingCache.remainingTtl > 0;

    setResolving(true);
    setWasCacheHit(isHit);
    setHopLogs([]);
    setTotalMs(0);
    setActiveHop(1);

    const runId = Date.now();

    if (isHit) {
      setCacheMode('cached');
      setHopLogs([
        {
          id: runId + 1,
          stepLabel: '1. Query Recursive Resolver',
          from: 'Stub Resolver',
          to: 'Recursive (1.1.1.1)',
          message: `QUERY ${target.recordType} ${target.domain}?`,
          ms: 2,
          tone: 'sky',
        },
      ]);
      const t1 = window.setTimeout(() => {
        setActiveHop(5);
        setTotalMs(4);
        setHopLogs((prev) => [
          ...prev,
          {
            id: runId + 2,
            stepLabel: '2. CACHE HIT! Instant Reply',
            from: 'Recursive (1.1.1.1)',
            to: 'Stub Resolver',
            message: `ANSWER ${target.answer} (TTL ${existingCache.remainingTtl}s left — skipped Root, ${target.tld} TLD, and Auth NS!)`,
            ms: 2,
            tone: 'emerald',
          },
        ]);
        setResolving(false);
      }, 650);
      timersRef.current = [t1];
      return;
    }

    // Full Recursive Cold Lookup!
    setCacheMode('cold');
    setHopLogs([
      {
        id: runId + 1,
        stepLabel: '1. Stub → Recursive',
        from: 'Stub Resolver',
        to: 'Recursive (1.1.1.1)',
        message: `Cache MISS! Asking recursive resolver for ${target.recordType} ${target.domain}`,
        ms: 4,
        tone: 'sky',
      },
    ]);
    setTotalMs(4);

    const t1 = window.setTimeout(() => {
      setActiveHop(2);
      setTotalMs(22);
      setHopLogs((prev) => [
        ...prev,
        {
          id: runId + 2,
          stepLabel: '2. Recursive → Root (.)',
          from: 'Recursive (1.1.1.1)',
          to: 'Root Server (.)',
          message: `Root doesn’t know ${target.domain}, refers to "${target.tld}" TLD nameservers`,
          ms: 18,
          tone: 'amber',
        },
      ]);
    }, 700);

    const t2 = window.setTimeout(() => {
      setActiveHop(3);
      setTotalMs(44);
      setHopLogs((prev) => [
        ...prev,
        {
          id: runId + 3,
          stepLabel: `3. Recursive → TLD (${target.tld})`,
          from: 'Recursive (1.1.1.1)',
          to: `${target.tld} TLD Server`,
          message: `TLD refers resolver to authoritative server ${target.authNs}`,
          ms: 22,
          tone: 'violet',
        },
      ]);
    }, 1500);

    const t3 = window.setTimeout(() => {
      setActiveHop(4);
      setTotalMs(70);
      setHopLogs((prev) => [
        ...prev,
        {
          id: runId + 4,
          stepLabel: '4. Recursive → Authoritative NS',
          from: 'Recursive (1.1.1.1)',
          to: target.authNs,
          message: `Authoritative answer: ${target.recordType} ${target.answer} (TTL ${target.ttlSeconds}s)`,
          ms: 26,
          tone: 'emerald',
        },
      ]);
    }, 2300);

    const t4 = window.setTimeout(() => {
      setActiveHop(5);
      setTotalMs(72);
      setCacheMode('cached');
      setCacheTable((prev) => ({
        ...prev,
        [target.domain]: {
          domain: target.domain,
          recordType: target.recordType,
          answer: target.answer,
          initialTtl: target.ttlSeconds,
          remainingTtl: target.ttlSeconds,
        },
      }));
      setHopLogs((prev) => [
        ...prev,
        {
          id: runId + 5,
          stepLabel: '5. Cached & Returned to Browser',
          from: 'Recursive (1.1.1.1)',
          to: 'Stub Resolver',
          message: `Stored in cache for ${target.ttlSeconds}s! Next query will finish in 4ms.`,
          ms: 2,
          tone: 'emerald',
        },
      ]);
      setResolving(false);
    }, 3100);

    timersRef.current = [t1, t2, t3, t4];
  };

  const handleReset = () => {
    clearTimers();
    setResolving(false);
    setActiveHop(0);
    setHopLogs([]);
    setTotalMs(0);
    setCacheTable({});
    setCacheMode('cold');
    setQueryInput('api.oneuptime.com');
  };

  const fastForwardTtl = () => {
    setCacheTable((prev) => {
      const next: Record<string, CacheEntry> = {};
      for (const [k, v] of Object.entries(prev)) {
        if (v.remainingTtl > 5) {
          next[k] = { ...v, remainingTtl: v.remainingTtl - 5 };
        }
      }
      return next;
    });
  };

  return (
    <InteractiveLab
      title="Recursive DNS Resolver & Live TTL Cache Animator"
      subtitle="Trace a full recursive DNS lookup across Root, TLD, and Authoritative servers — then resolve again while TTL is ticking!"
      badge="Lab 04 · Live DNS"
      onReset={handleReset}
      controls={
        <div className="inline-flex rounded-lg border border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-0.5">
          <button
            type="button"
            onClick={() => handleModeSwitch('cold')}
            className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold transition cursor-pointer ${
              cacheMode === 'cold' && !cachedEntry
                ? 'bg-sky-600 text-white'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Snowflake className="h-3 w-3" />
            Cold Cache
          </button>
          <button
            type="button"
            onClick={() => handleModeSwitch('cached')}
            className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold transition cursor-pointer ${
              cachedEntry
                ? 'bg-emerald-600 text-white'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Flame className="h-3 w-3" />
            Cached {cachedEntry ? `(${cachedEntry.remainingTtl}s)` : ''}
          </button>
        </div>
      }
    >
      {/* Query Bar & Domain Presets */}
      <div className="mb-4 rounded-2xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-950/90 p-3.5">
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={queryInput}
              onChange={(e) => setQueryInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !resolving) handleResolve();
              }}
              placeholder="Enter domain (e.g. api.oneuptime.com)"
              className="w-full rounded-xl border border-zinc-200 dark:border-slate-700 bg-zinc-50 dark:bg-slate-900 pl-9 pr-3 py-2 font-mono text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
            />
          </div>
          <button
            type="button"
            disabled={resolving}
            onClick={() => handleResolve()}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 px-4 py-2 text-xs sm:text-sm font-bold text-white shadow-sm transition cursor-pointer shrink-0"
          >
            <Server className="h-4 w-4" />
            {resolving ? 'Resolving...' : 'Resolve Domain'}
          </button>
        </div>

        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] text-slate-500 dark:text-slate-400 mr-1">Try:</span>
          {DOMAIN_PRESETS.map((p) => {
            const isCached = Boolean(cacheTable[p.domain]);
            return (
              <button
                key={p.domain}
                type="button"
                onClick={() => {
                  setQueryInput(p.domain);
                  setCacheMode(isCached ? 'cached' : 'cold');
                }}
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-semibold transition cursor-pointer ${
                  queryInput === p.domain
                    ? 'border-emerald-500 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300'
                    : 'border-zinc-200 dark:border-slate-700 bg-zinc-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:border-emerald-500/40'
                }`}
              >
                <span>{p.domain}</span>
                <span className="text-[9.5px] opacity-65">{p.recordType}</span>
                {isCached && (
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" title="Currently cached" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Animated SVG DNS Topology */}
      <div className="rounded-2xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-950/90 p-3.5 sm:p-4 mb-4">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <span className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            DNS Resolution Path ({wasCacheHit ? 'Cache Hit — Fast Path' : 'Recursive Hierarchy'})
          </span>
          <span className="font-mono text-xs font-bold text-emerald-600 dark:text-emerald-400">
            {totalMs > 0 ? `Elapsed: ${totalMs}ms` : 'Click "Resolve Domain"'}
          </span>
        </div>

        <svg
          viewBox="0 0 640 245"
          className="w-full h-auto"
          role="img"
          aria-label="Animated recursive DNS resolution diagram"
        >
          {/* Connection Paths */}
          {/* 1. Stub (82, 122) <-> Recursive (266, 122) */}
          <line
            x1={126}
            y1={122}
            x2={214}
            y2={122}
            stroke={activeHop >= 1 ? (activeHop === 5 ? '#10b981' : '#0ea5e9') : 'currentColor'}
            className={activeHop >= 1 ? '' : 'text-zinc-300 dark:text-slate-700'}
            strokeWidth={activeHop === 1 || activeHop === 5 ? 3 : 2}
            strokeDasharray={activeHop === 1 || activeHop === 5 ? '6 4' : '4 4'}
          />

          {/* 2. Recursive (266, 122) <-> Root (520, 42) */}
          <path
            d="M 310 105 Q 410 46 476 42"
            fill="none"
            stroke={!wasCacheHit && activeHop >= 2 ? '#f59e0b' : 'currentColor'}
            className={!wasCacheHit && activeHop >= 2 ? '' : 'text-zinc-200 dark:text-slate-800'}
            strokeWidth={!wasCacheHit && activeHop === 2 ? 3 : 1.8}
            strokeDasharray={!wasCacheHit && activeHop === 2 ? '6 4' : '4 4'}
          />

          {/* 3. Recursive (266, 122) <-> TLD (520, 122) */}
          <line
            x1={318}
            y1={122}
            x2={474}
            y2={122}
            stroke={!wasCacheHit && activeHop >= 3 ? '#8b5cf6' : 'currentColor'}
            className={!wasCacheHit && activeHop >= 3 ? '' : 'text-zinc-200 dark:text-slate-800'}
            strokeWidth={!wasCacheHit && activeHop === 3 ? 3 : 1.8}
            strokeDasharray={!wasCacheHit && activeHop === 3 ? '6 4' : '4 4'}
          />

          {/* 4. Recursive (266, 122) <-> Authoritative (520, 202) */}
          <path
            d="M 310 139 Q 410 198 476 202"
            fill="none"
            stroke={!wasCacheHit && activeHop >= 4 ? '#10b981' : 'currentColor'}
            className={!wasCacheHit && activeHop >= 4 ? '' : 'text-zinc-200 dark:text-slate-800'}
            strokeWidth={!wasCacheHit && activeHop === 4 ? 3 : 1.8}
            strokeDasharray={!wasCacheHit && activeHop === 4 ? '6 4' : '4 4'}
          />

          {/* Animated Travelling Query Packet */}
          {activeHop === 1 && (
            <motion.circle
              key="hop-1"
              r={6}
              fill="#0ea5e9"
              initial={{ cx: 126, cy: 122 }}
              animate={{ cx: 214, cy: 122 }}
              transition={{ duration: 0.55, ease: 'easeInOut' }}
            />
          )}
          {activeHop === 2 && !wasCacheHit && (
            <motion.circle
              key="hop-2"
              r={6}
              fill="#f59e0b"
              initial={{ cx: 312, cy: 104 }}
              animate={{ cx: [312, 474, 312], cy: [104, 42, 104] }}
              transition={{ duration: 0.72, ease: 'easeInOut' }}
            />
          )}
          {activeHop === 3 && !wasCacheHit && (
            <motion.circle
              key="hop-3"
              r={6}
              fill="#8b5cf6"
              initial={{ cx: 318, cy: 122 }}
              animate={{ cx: [318, 474, 318], cy: [122, 122, 122] }}
              transition={{ duration: 0.72, ease: 'easeInOut' }}
            />
          )}
          {activeHop === 4 && !wasCacheHit && (
            <motion.circle
              key="hop-4"
              r={6}
              fill="#10b981"
              initial={{ cx: 312, cy: 140 }}
              animate={{ cx: [312, 474, 312], cy: [140, 202, 140] }}
              transition={{ duration: 0.72, ease: 'easeInOut' }}
            />
          )}
          {activeHop === 5 && (
            <motion.circle
              key="hop-5"
              r={6}
              fill="#10b981"
              initial={{ cx: 214, cy: 122 }}
              animate={{ cx: 126, cy: 122 }}
              transition={{ duration: 0.55, ease: 'easeInOut' }}
            />
          )}

          {/* Node 1: Stub Resolver */}
          <g transform="translate(18, 92)">
            <rect
              width={108}
              height={60}
              rx={14}
              className={
                activeHop === 1 || activeHop === 5
                  ? 'fill-sky-50 dark:fill-sky-950/70 stroke-sky-500'
                  : 'fill-zinc-50 dark:fill-slate-900 stroke-zinc-300 dark:stroke-slate-700'
              }
              strokeWidth={activeHop === 1 || activeHop === 5 ? 2 : 1.3}
            />
            <text x={54} y={25} textAnchor="middle" className="font-sans text-[11px] font-bold fill-slate-900 dark:fill-white">
              Stub Resolver
            </text>
            <text x={54} y={40} textAnchor="middle" className="font-mono text-[9.5px] fill-slate-500 dark:fill-slate-400">
              Browser / OS
            </text>
            <text x={54} y={53} textAnchor="middle" className="font-mono text-[8.5px] fill-emerald-600 dark:fill-emerald-400">
              {activeHop === 5 ? '✓ IP Ready!' : 'Asks Recursive'}
            </text>
          </g>

          {/* Node 2: Recursive Resolver (Center Hub) */}
          <g transform="translate(214, 82)">
            <rect
              width={108}
              height={80}
              rx={16}
              className={
                activeHop >= 1
                  ? 'fill-emerald-50 dark:fill-emerald-950/60 stroke-emerald-500'
                  : 'fill-zinc-50 dark:fill-slate-900 stroke-zinc-300 dark:stroke-slate-700'
              }
              strokeWidth={activeHop >= 1 ? 2.2 : 1.3}
            />
            <text x={54} y={25} textAnchor="middle" className="font-sans text-[11px] font-bold fill-slate-900 dark:fill-white">
              Recursive DNS
            </text>
            <text x={54} y={40} textAnchor="middle" className="font-mono text-[9.5px] fill-slate-500 dark:fill-slate-400">
              1.1.1.1 / ISP
            </text>
            <rect
              x={12}
              y={50}
              width={84}
              height={20}
              rx={6}
              className={
                cachedEntry
                  ? 'fill-emerald-500/20 stroke-emerald-500/40'
                  : 'fill-zinc-200/80 dark:fill-slate-800 stroke-zinc-300 dark:stroke-slate-700'
              }
            />
            <text
              x={54}
              y={63}
              textAnchor="middle"
              className={`font-mono text-[9px] font-bold ${
                cachedEntry
                  ? 'fill-emerald-700 dark:fill-emerald-300'
                  : 'fill-slate-500 dark:fill-slate-400'
              }`}
            >
              {cachedEntry ? `CACHE ${cachedEntry.remainingTtl}s` : 'CACHE MISS'}
            </text>
          </g>

          {/* Node 3: Root Server (.) */}
          <g transform="translate(476, 14)" opacity={wasCacheHit && activeHop > 0 ? 0.3 : 1}>
            <rect
              width={148}
              height={54}
              rx={12}
              className={
                !wasCacheHit && activeHop === 2
                  ? 'fill-amber-50 dark:fill-amber-950/70 stroke-amber-500'
                  : 'fill-zinc-50 dark:fill-slate-900 stroke-zinc-300 dark:stroke-slate-700'
              }
              strokeWidth={!wasCacheHit && activeHop === 2 ? 2 : 1.3}
            />
            <text x={74} y={22} textAnchor="middle" className="font-sans text-[11px] font-bold fill-slate-900 dark:fill-white">
              Root Server (.)
            </text>
            <text x={74} y={37} textAnchor="middle" className="font-mono text-[9px] fill-slate-500 dark:fill-slate-400">
              a.root-servers.net
            </text>
            <text x={74} y={49} textAnchor="middle" className="font-mono text-[8.5px] fill-amber-600 dark:fill-amber-400">
              → Refers to {meta.tld} TLD
            </text>
          </g>

          {/* Node 4: TLD Server */}
          <g transform="translate(476, 95)" opacity={wasCacheHit && activeHop > 0 ? 0.3 : 1}>
            <rect
              width={148}
              height={54}
              rx={12}
              className={
                !wasCacheHit && activeHop === 3
                  ? 'fill-violet-50 dark:fill-violet-950/70 stroke-violet-500'
                  : 'fill-zinc-50 dark:fill-slate-900 stroke-zinc-300 dark:stroke-slate-700'
              }
              strokeWidth={!wasCacheHit && activeHop === 3 ? 2 : 1.3}
            />
            <text x={74} y={22} textAnchor="middle" className="font-sans text-[11px] font-bold fill-slate-900 dark:fill-white">
              TLD Server ({meta.tld})
            </text>
            <text x={74} y={37} textAnchor="middle" className="font-mono text-[9px] fill-slate-500 dark:fill-slate-400">
              gtld-servers.net
            </text>
            <text x={74} y={49} textAnchor="middle" className="font-mono text-[8.5px] fill-violet-600 dark:fill-violet-400">
              → Refers to Auth NS
            </text>
          </g>

          {/* Node 5: Authoritative Nameserver */}
          <g transform="translate(476, 176)" opacity={wasCacheHit && activeHop > 0 ? 0.3 : 1}>
            <rect
              width={148}
              height={54}
              rx={12}
              className={
                !wasCacheHit && activeHop >= 4
                  ? 'fill-emerald-50 dark:fill-emerald-950/70 stroke-emerald-500'
                  : 'fill-zinc-50 dark:fill-slate-900 stroke-zinc-300 dark:stroke-slate-700'
              }
              strokeWidth={!wasCacheHit && activeHop === 4 ? 2 : 1.3}
            />
            <text x={74} y={22} textAnchor="middle" className="font-sans text-[11px] font-bold fill-slate-900 dark:fill-white">
              Authoritative NS
            </text>
            <text x={74} y={37} textAnchor="middle" className="font-mono text-[9px] fill-slate-500 dark:fill-slate-400">
              {meta.authNs.slice(0, 22)}
            </text>
            <text x={74} y={49} textAnchor="middle" className="font-mono text-[8.5px] fill-emerald-600 dark:fill-emerald-400">
              Source of truth ({meta.recordType})
            </text>
          </g>
        </svg>
      </div>

      {/* Bottom Split: Hop Trace Log + Live Ticking Recursive Cache Table */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Step-by-step trace */}
        <div className="lg:col-span-7 rounded-2xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-950/90 p-4">
          <div className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2.5">
            Live Resolution Trace
          </div>
          {hopLogs.length === 0 ? (
            <div className="rounded-xl border border-dashed border-zinc-200 dark:border-slate-800 p-6 text-center text-xs text-slate-500 dark:text-slate-400">
              Press <strong>Resolve Domain</strong> above to trace every hop across the global DNS hierarchy.
            </div>
          ) : (
            <div className="space-y-2">
              <AnimatePresence>
                {hopLogs.map((log) => (
                  <motion.div
                    key={log.id}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="rounded-xl border border-zinc-200/80 dark:border-slate-800 bg-zinc-50/70 dark:bg-slate-900/70 px-3 py-2"
                  >
                    <div className="flex items-center justify-between gap-2 mb-0.5">
                      <span className="text-xs font-bold text-slate-900 dark:text-white">
                        {log.stepLabel}
                      </span>
                      <span className="font-mono text-[10.5px] font-bold text-emerald-600 dark:text-emerald-400">
                        +{log.ms}ms
                      </span>
                    </div>
                    <div className="font-mono text-[11px] text-slate-600 dark:text-slate-300">
                      {log.message}
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          )}
        </div>

        {/* Live Ticking TTL Cache */}
        <div className="lg:col-span-5 rounded-2xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-950/90 p-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-1.5">
                <Database className="h-3.5 w-3.5 text-emerald-500" />
                <span className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                  Resolver Cache (Live TTL)
                </span>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={fastForwardTtl}
                  title="Skip 5 seconds of TTL"
                  className="inline-flex items-center gap-1 rounded-md border border-zinc-200 dark:border-slate-700 bg-zinc-50 dark:bg-slate-900 px-2 py-0.5 font-mono text-[10px] font-semibold text-slate-600 dark:text-slate-300 hover:bg-zinc-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <FastForward className="h-3 w-3" />
                  -5s
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCacheTable({});
                    setCacheMode('cold');
                  }}
                  title="Flush entire cache"
                  className="inline-flex items-center gap-1 rounded-md border border-zinc-200 dark:border-slate-700 bg-zinc-50 dark:bg-slate-900 px-2 py-0.5 font-mono text-[10px] font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                >
                  <Trash2 className="h-3 w-3" />
                  Flush
                </button>
              </div>
            </div>

            {Object.keys(cacheTable).length === 0 ? (
              <div className="rounded-xl border border-dashed border-zinc-200 dark:border-slate-800 p-5 text-center text-xs text-slate-500 dark:text-slate-400">
                Cache is empty. Resolve a domain to watch its TTL countdown!
              </div>
            ) : (
              <div className="space-y-2.5">
                {Object.values(cacheTable).map((entry) => {
                  const pct = Math.max(0, (entry.remainingTtl / entry.initialTtl) * 100);
                  return (
                    <div
                      key={entry.domain}
                      className="rounded-xl border border-emerald-500/30 bg-emerald-500/8 dark:bg-emerald-500/10 p-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-bold text-slate-900 dark:text-white truncate">
                          {entry.domain}
                        </span>
                        <span className="inline-flex items-center gap-1 font-mono text-[11px] font-extrabold text-emerald-700 dark:text-emerald-300 shrink-0">
                          <Clock className="h-3 w-3" />
                          {entry.remainingTtl}s
                        </span>
                      </div>
                      <div className="font-mono text-[10.5px] text-slate-600 dark:text-slate-300 truncate mt-0.5">
                        {entry.recordType} → {entry.answer}
                      </div>
                      <div className="mt-2 h-1.5 w-full rounded-full bg-zinc-200 dark:bg-slate-800 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-emerald-500 transition-[width] duration-700"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <p className="mt-3 text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
            <strong>Notice:</strong> Once cached, resolving the same domain again returns in{' '}
            <strong className="text-emerald-600 dark:text-emerald-400">4ms</strong> until TTL hits 0s.
            That’s why DNS changes wait for old TTLs to expire!
          </p>
        </div>
      </div>
    </InteractiveLab>
  );
}
