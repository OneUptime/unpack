import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  CreditCard,
  Database,
  FileText,
  Play,
  ShieldCheck,
  ShoppingCart,
  Waypoints,
  XCircle,
} from 'lucide-react';
import { InteractiveLab } from '../../components/LearningBlocks';

type ScenarioId = 'healthy' | 'slow-db' | 'stripe-503';

interface SpanData {
  id: string;
  spanId: string;
  parentSpanId: string | null;
  service: string;
  operation: string;
  kind: 'SERVER' | 'CLIENT' | 'INTERNAL';
  startMs: number;
  durationMs: number;
  status: 'OK' | 'WARN' | 'ERROR';
  nodeIndex: number; // 0: gateway, 1: auth, 2: checkout, 3: downstream
  attributes: Record<string, string | number | boolean>;
  event?: { name: string; detail: string; atMs: number };
}

interface LogEntry {
  id: string;
  spanId: string;
  service: string;
  severity: 'INFO' | 'WARN' | 'ERROR';
  offsetMs: number;
  message: string;
  fields: Record<string, string | number>;
}

interface ScenarioConfig {
  id: ScenarioId;
  label: string;
  shortDesc: string;
  httpStatus: number;
  totalMs: number;
  downstreamLabel: string;
  downstreamKind: 'postgres' | 'stripe';
  bucketIndex: number; // 0: <200ms, 1: 200-500ms, 2: 500-1500ms, 3: >1500ms
  isError: boolean;
  spans: SpanData[];
  logs: LogEntry[];
}

const SCENARIOS: Record<ScenarioId, ScenarioConfig> = {
  healthy: {
    id: 'healthy',
    label: 'Healthy Checkout',
    shortDesc: 'Normal 200 OK checkout flow (~142ms)',
    httpStatus: 200,
    totalMs: 142,
    downstreamLabel: 'Postgres DB',
    downstreamKind: 'postgres',
    bucketIndex: 0,
    isError: false,
    spans: [
      {
        id: 'h-1',
        spanId: 'a1b2c3d400000001',
        parentSpanId: null,
        service: 'api-gateway',
        operation: 'POST /v1/checkout',
        kind: 'SERVER',
        startMs: 0,
        durationMs: 142,
        status: 'OK',
        nodeIndex: 0,
        attributes: {
          'http.request.method': 'POST',
          'http.route': '/v1/checkout',
          'http.response.status_code': 200,
          'url.scheme': 'https',
        },
      },
      {
        id: 'h-2',
        spanId: 'a1b2c3d400000002',
        parentSpanId: 'a1b2c3d400000001',
        service: 'auth-service',
        operation: 'POST /verify-token',
        kind: 'SERVER',
        startMs: 10,
        durationMs: 24,
        status: 'OK',
        nodeIndex: 1,
        attributes: {
          'enduser.role': 'customer',
          'auth.scheme': 'jwt-rs256',
          'cache.hit': true,
        },
      },
      {
        id: 'h-3',
        spanId: 'a1b2c3d400000003',
        parentSpanId: 'a1b2c3d400000001',
        service: 'checkout-service',
        operation: 'checkout.process_order',
        kind: 'INTERNAL',
        startMs: 36,
        durationMs: 96,
        status: 'OK',
        nodeIndex: 2,
        attributes: {
          'order.id': 'ord_94812',
          'order.currency': 'USD',
          'order.value_usd': 89.5,
        },
      },
      {
        id: 'h-4',
        spanId: 'a1b2c3d400000004',
        parentSpanId: 'a1b2c3d400000003',
        service: 'postgres-orders',
        operation: 'INSERT INTO orders',
        kind: 'CLIENT',
        startMs: 56,
        durationMs: 54,
        status: 'OK',
        nodeIndex: 3,
        attributes: {
          'db.system': 'postgresql',
          'db.name': 'commerce_prod',
          'db.operation.name': 'INSERT',
          'db.query.text': 'INSERT INTO orders (id, total_cents) VALUES ($1, $2)',
        },
      },
    ],
    logs: [
      {
        id: 'hl-1',
        spanId: 'a1b2c3d400000001',
        service: 'api-gateway',
        severity: 'INFO',
        offsetMs: 4,
        message: 'Accepted POST /v1/checkout from edge-us-east',
        fields: { method: 'POST', client_ip: '198.51.100.14' },
      },
      {
        id: 'hl-2',
        spanId: 'a1b2c3d400000002',
        service: 'auth-service',
        severity: 'INFO',
        offsetMs: 28,
        message: 'JWT signature validated via JWKS cache',
        fields: { cache_hit: 'true', latency_ms: 24 },
      },
      {
        id: 'hl-3',
        spanId: 'a1b2c3d400000004',
        service: 'checkout-service',
        severity: 'INFO',
        offsetMs: 110,
        message: 'Committed order row using primary key index',
        fields: { rows_affected: 1, db_ms: 54 },
      },
      {
        id: 'hl-4',
        spanId: 'a1b2c3d400000001',
        service: 'api-gateway',
        severity: 'INFO',
        offsetMs: 142,
        message: 'Request completed with 200 OK',
        fields: { status: 200, duration_ms: 142 },
      },
    ],
  },

  'slow-db': {
    id: 'slow-db',
    label: 'Slow Postgres Query',
    shortDesc: 'Missing index triggers full table scan (1,240ms)',
    httpStatus: 200,
    totalMs: 1240,
    downstreamLabel: 'Postgres DB',
    downstreamKind: 'postgres',
    bucketIndex: 2,
    isError: false,
    spans: [
      {
        id: 's-1',
        spanId: 'b7e4109f00000001',
        parentSpanId: null,
        service: 'api-gateway',
        operation: 'POST /v1/checkout',
        kind: 'SERVER',
        startMs: 0,
        durationMs: 1240,
        status: 'WARN',
        nodeIndex: 0,
        attributes: {
          'http.request.method': 'POST',
          'http.route': '/v1/checkout',
          'http.response.status_code': 200,
          'slo.latency_breach': true,
        },
      },
      {
        id: 's-2',
        spanId: 'b7e4109f00000002',
        parentSpanId: 'b7e4109f00000001',
        service: 'auth-service',
        operation: 'POST /verify-token',
        kind: 'SERVER',
        startMs: 12,
        durationMs: 28,
        status: 'OK',
        nodeIndex: 1,
        attributes: {
          'enduser.role': 'enterprise',
          'cache.hit': true,
        },
      },
      {
        id: 's-3',
        spanId: 'b7e4109f00000003',
        parentSpanId: 'b7e4109f00000001',
        service: 'checkout-service',
        operation: 'checkout.check_fraud_history',
        kind: 'INTERNAL',
        startMs: 45,
        durationMs: 1175,
        status: 'WARN',
        nodeIndex: 2,
        attributes: {
          'order.id': 'ord_94855',
          'fraud.lookback_days': 90,
        },
      },
      {
        id: 's-4',
        spanId: 'b7e4109f00000004',
        parentSpanId: 'b7e4109f00000003',
        service: 'postgres-orders',
        operation: 'SELECT orders BY promo_code',
        kind: 'CLIENT',
        startMs: 70,
        durationMs: 1120,
        status: 'WARN',
        nodeIndex: 3,
        attributes: {
          'db.system': 'postgresql',
          'db.operation.name': 'SELECT',
          'db.query.plan': 'Seq Scan (4.2M rows)',
          'db.query.text': 'SELECT * FROM orders WHERE promo_code = $1',
        },
        event: {
          name: 'db.slow_query_warning',
          detail: 'Sequential scan exceeded 500ms threshold — missing index on promo_code',
          atMs: 570,
        },
      },
    ],
    logs: [
      {
        id: 'sl-1',
        spanId: 'b7e4109f00000001',
        service: 'api-gateway',
        severity: 'INFO',
        offsetMs: 6,
        message: 'Routing POST /v1/checkout to checkout-service',
        fields: { upstream: 'checkout-v2' },
      },
      {
        id: 'sl-2',
        spanId: 'b7e4109f00000004',
        service: 'checkout-service',
        severity: 'WARN',
        offsetMs: 1190,
        message: 'Slow SQL detected: Seq Scan on orders took 1120ms',
        fields: { scanned_rows: 4200000, index_used: 'none' },
      },
      {
        id: 'sl-3',
        spanId: 'b7e4109f00000003',
        service: 'checkout-service',
        severity: 'WARN',
        offsetMs: 1218,
        message: 'Fraud check exceeded 500ms latency SLO budget',
        fields: { duration_ms: 1175 },
      },
      {
        id: 'sl-4',
        spanId: 'b7e4109f00000001',
        service: 'api-gateway',
        severity: 'WARN',
        offsetMs: 1240,
        message: 'Completed 200 OK but breached p95 latency target',
        fields: { status: 200, duration_ms: 1240 },
      },
    ],
  },

  'stripe-503': {
    id: 'stripe-503',
    label: 'Stripe API 503 Timeout',
    shortDesc: 'Upstream payment gateway returns 503 after retry (2,180ms)',
    httpStatus: 503,
    totalMs: 2180,
    downstreamLabel: 'Stripe API',
    downstreamKind: 'stripe',
    bucketIndex: 3,
    isError: true,
    spans: [
      {
        id: 'e-1',
        spanId: 'f903ca1100000001',
        parentSpanId: null,
        service: 'api-gateway',
        operation: 'POST /v1/checkout',
        kind: 'SERVER',
        startMs: 0,
        durationMs: 2180,
        status: 'ERROR',
        nodeIndex: 0,
        attributes: {
          'http.request.method': 'POST',
          'http.route': '/v1/checkout',
          'http.response.status_code': 503,
          'error.type': 'UpstreamServiceUnavailable',
        },
      },
      {
        id: 'e-2',
        spanId: 'f903ca1100000002',
        parentSpanId: 'f903ca1100000001',
        service: 'auth-service',
        operation: 'POST /verify-token',
        kind: 'SERVER',
        startMs: 14,
        durationMs: 26,
        status: 'OK',
        nodeIndex: 1,
        attributes: {
          'enduser.role': 'customer',
          'cache.hit': true,
        },
      },
      {
        id: 'e-3',
        spanId: 'f903ca1100000003',
        parentSpanId: 'f903ca1100000001',
        service: 'checkout-service',
        operation: 'payment.charge_card',
        kind: 'INTERNAL',
        startMs: 44,
        durationMs: 2110,
        status: 'ERROR',
        nodeIndex: 2,
        attributes: {
          'order.id': 'ord_94901',
          'order.value_usd': 249.0,
          'retry.attempts': 2,
        },
        event: {
          name: 'exception',
          detail: 'PaymentGatewayTimeoutError: Stripe returned HTTP 503 after 2 attempts',
          atMs: 2145,
        },
      },
      {
        id: 'e-4',
        spanId: 'f903ca1100000004',
        parentSpanId: 'f903ca1100000003',
        service: 'stripe-api',
        operation: 'POST api.stripe.com/v1/charges',
        kind: 'CLIENT',
        startMs: 80,
        durationMs: 2040,
        status: 'ERROR',
        nodeIndex: 3,
        attributes: {
          'http.request.method': 'POST',
          'server.address': 'api.stripe.com',
          'http.response.status_code': 503,
          'error.type': 'HTTP_503_TIMEOUT',
        },
        event: {
          name: 'http.retry',
          detail: 'Attempt #1 timed out at 1000ms; Attempt #2 failed with 503 Service Unavailable',
          atMs: 1080,
        },
      },
    ],
    logs: [
      {
        id: 'el-1',
        spanId: 'f903ca1100000001',
        service: 'api-gateway',
        severity: 'INFO',
        offsetMs: 5,
        message: 'Incoming checkout request for order ord_94901',
        fields: { route: '/v1/checkout' },
      },
      {
        id: 'el-2',
        spanId: 'f903ca1100000004',
        service: 'checkout-service',
        severity: 'WARN',
        offsetMs: 1082,
        message: 'Stripe API attempt #1 timed out after 1000ms; retrying',
        fields: { attempt: 1, timeout_ms: 1000 },
      },
      {
        id: 'el-3',
        spanId: 'f903ca1100000004',
        service: 'checkout-service',
        severity: 'ERROR',
        offsetMs: 2120,
        message: 'Stripe API returned 503 Service Unavailable — aborting charge',
        fields: { status_code: 503, provider: 'stripe' },
      },
      {
        id: 'el-4',
        spanId: 'f903ca1100000001',
        service: 'api-gateway',
        severity: 'ERROR',
        offsetMs: 2180,
        message: 'Returning HTTP 503 to client after upstream payment failure',
        fields: { status: 503, duration_ms: 2180 },
      },
    ],
  },
};

function generateTraceId(seed: number): string {
  const prefixes = [
    '4bf92f3577b34da6a3ce929d0e0e47',
    '9a21e0c482d1447fb822610c5591ab',
    '7c80d12a55f042e9a19c337d82fe10',
    'e41b66c0398140d29c417b0291aa83',
  ];
  const base = prefixes[seed % prefixes.length];
  const suffix = ((seed * 37 + 19) % 90 + 10).toString(16).padStart(2, '0');
  return `${base}${suffix}`;
}

export function UnifiedSignalsLab() {
  const [scenarioId, setScenarioId] = useState<ScenarioId>('healthy');
  const [runCounter, setRunCounter] = useState(1);
  const [traceId, setTraceId] = useState(() => generateTraceId(1));
  const [activeHop, setActiveHop] = useState<number>(3); // -1 idle, 0..3 traveling, 4 done
  const [isFiring, setIsFiring] = useState(false);
  const [selectedSpanId, setSelectedSpanId] = useState<string>(SCENARIOS.healthy.spans[0].spanId);
  const [filterBySpan, setFilterBySpan] = useState(false);

  // Live accumulated metrics across fires
  const [totalRequests, setTotalRequests] = useState(1);
  const [errorRequests, setErrorRequests] = useState(0);
  const [buckets, setBuckets] = useState<[number, number, number, number]>([1, 0, 0, 0]);
  const [lastLatencyMs, setLastLatencyMs] = useState(142);

  const timersRef = useRef<number[]>([]);

  const scenario = SCENARIOS[scenarioId];
  const selectedSpan =
    scenario.spans.find((s) => s.spanId === selectedSpanId) ?? scenario.spans[0];

  const clearTimers = () => {
    for (const t of timersRef.current) {
      window.clearTimeout(t);
    }
    timersRef.current = [];
  };

  useEffect(() => {
    return () => clearTimers();
  }, []);

  const fireRequest = (targetScenarioId: ScenarioId = scenarioId) => {
    clearTimers();
    const target = SCENARIOS[targetScenarioId];
    const nextRun = runCounter + 1;
    setRunCounter(nextRun);
    setTraceId(generateTraceId(nextRun));
    setIsFiring(true);
    setActiveHop(0);

    // Highlight the most interesting span automatically when finished
    const defaultSpan =
      targetScenarioId === 'healthy' ? target.spans[0].spanId : target.spans[3].spanId;

    const hopDelays = [0, 240, 480, 760, 1080];
    hopDelays.forEach((delay, idx) => {
      const id = window.setTimeout(() => {
        if (idx < 4) {
          setActiveHop(idx);
        } else {
          setActiveHop(4);
          setIsFiring(false);
          setSelectedSpanId(defaultSpan);
          setTotalRequests((n) => n + 1);
          if (target.isError) {
            setErrorRequests((n) => n + 1);
          }
          setLastLatencyMs(target.totalMs);
          setBuckets((prev) => {
            const copy: [number, number, number, number] = [...prev] as [
              number,
              number,
              number,
              number,
            ];
            copy[target.bucketIndex] += 1;
            return copy;
          });
        }
      }, delay);
      timersRef.current.push(id);
    });
  };

  const handleSelectScenario = (nextId: ScenarioId) => {
    setScenarioId(nextId);
    setFilterBySpan(false);
    fireRequest(nextId);
  };

  const handleReset = () => {
    clearTimers();
    setScenarioId('healthy');
    setRunCounter(1);
    setTraceId(generateTraceId(1));
    setActiveHop(4);
    setIsFiring(false);
    setSelectedSpanId(SCENARIOS.healthy.spans[0].spanId);
    setFilterBySpan(false);
    setTotalRequests(1);
    setErrorRequests(0);
    setBuckets([1, 0, 0, 0]);
    setLastLatencyMs(142);
  };

  const visibleLogs = filterBySpan
    ? scenario.logs.filter((l) => l.spanId === selectedSpan.spanId)
    : scenario.logs;

  const maxBucket = Math.max(1, ...buckets);
  const bucketLabels = ['<200ms', '200–500ms', '0.5–1.5s', '>1.5s'];

  const nodes = [
    { label: 'API Gateway', sub: 'edge-proxy', icon: Waypoints },
    { label: 'Auth Service', sub: 'jwt-verify', icon: ShieldCheck },
    { label: 'Checkout', sub: 'order-svc', icon: ShoppingCart },
    {
      label: scenario.downstreamLabel,
      sub: scenario.downstreamKind === 'stripe' ? 'external-api' : 'pg-primary',
      icon: scenario.downstreamKind === 'stripe' ? CreditCard : Database,
    },
  ];

  return (
    <InteractiveLab
      title="Unified 3-Signal Live Incident Tracer"
      subtitle="Pick a real-world scenario and fire a request — watch Traces, correlated Logs, and live Metrics update together."
      badge="Lab 01"
      onReset={handleReset}
      controls={
        <button
          type="button"
          onClick={() => fireRequest(scenarioId)}
          disabled={isFiring}
          className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold text-white shadow-sm transition cursor-pointer disabled:opacity-60"
          style={{ background: 'linear-gradient(135deg, #7c3aed, #ec4899)' }}
        >
          <Play className="h-3.5 w-3.5 fill-current" />
          {isFiring ? 'Tracing…' : 'Fire Request'}
        </button>
      }
    >
      {/* Scenario Picker */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 mb-5">
        {(Object.keys(SCENARIOS) as ScenarioId[]).map((id) => {
          const item = SCENARIOS[id];
          const active = id === scenarioId;
          const statusDot =
            id === 'healthy'
              ? 'bg-emerald-500'
              : id === 'slow-db'
                ? 'bg-amber-500'
                : 'bg-rose-500';

          return (
            <button
              key={id}
              type="button"
              onClick={() => handleSelectScenario(id)}
              className={`flex flex-col items-start rounded-xl border p-3 text-left transition cursor-pointer ${
                active
                  ? 'border-violet-500 bg-violet-50/80 dark:bg-violet-950/35 ring-2 ring-violet-500/20'
                  : 'border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 hover:border-zinc-300 dark:hover:border-slate-700'
              }`}
            >
              <div className="flex w-full items-center justify-between gap-2 mb-1">
                <div className="flex items-center gap-2">
                  <span className={`h-2 w-2 rounded-full ${statusDot}`} />
                  <span className="text-xs font-bold text-slate-900 dark:text-white">
                    {item.label}
                  </span>
                </div>
                <span className="font-mono text-[10.5px] font-semibold text-slate-500 dark:text-slate-400">
                  {item.totalMs}ms
                </span>
              </div>
              <span className="text-[11.5px] leading-snug text-slate-500 dark:text-slate-400">
                {item.shortDesc}
              </span>
            </button>
          );
        })}
      </div>

      {/* Animated 4-Service Distributed Call Topology */}
      <div className="mb-5 rounded-xl border border-zinc-200 dark:border-slate-800 bg-white/95 dark:bg-slate-950/80 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <span className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
              Live Request Path
            </span>
            <code className="rounded bg-violet-500/12 px-2 py-0.5 font-mono text-[11px] font-semibold text-violet-700 dark:text-violet-300">
              trace_id: {traceId}
            </code>
          </div>
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-mono text-[10.5px] font-bold ${
              scenario.id === 'stripe-503'
                ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                : scenario.id === 'slow-db'
                  ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                  : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
            }`}
          >
            {scenario.id === 'stripe-503' ? (
              <XCircle className="h-3 w-3" />
            ) : scenario.id === 'slow-db' ? (
              <AlertTriangle className="h-3 w-3" />
            ) : (
              <CheckCircle2 className="h-3 w-3" />
            )}
            HTTP {scenario.httpStatus} · {scenario.totalMs}ms
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 items-center">
          {nodes.map((node, idx) => {
            const Icon = node.icon;
            const spanForNode = scenario.spans[idx];
            const isActive = activeHop === idx;
            const reached = activeHop >= idx;
            const isSelected = selectedSpan.nodeIndex === idx;
            const statusStyle =
              !reached
                ? 'border-zinc-200 dark:border-slate-800 opacity-50'
                : spanForNode.status === 'ERROR'
                  ? 'border-rose-500/70 bg-rose-50/70 dark:bg-rose-950/30'
                  : spanForNode.status === 'WARN'
                    ? 'border-amber-500/70 bg-amber-50/70 dark:bg-amber-950/30'
                    : 'border-emerald-500/50 bg-emerald-50/50 dark:bg-emerald-950/20';

            return (
              <motion.button
                key={node.label}
                type="button"
                onClick={() => setSelectedSpanId(spanForNode.spanId)}
                animate={
                  isActive
                    ? { scale: [1, 1.04, 1], y: [0, -2, 0] }
                    : { scale: 1, y: 0 }
                }
                transition={{ duration: 0.35 }}
                className={`relative flex flex-col items-start rounded-xl border p-3 text-left transition cursor-pointer ${statusStyle} ${
                  isSelected ? 'ring-2 ring-violet-500/50' : ''
                }`}
              >
                <div className="flex w-full items-center justify-between gap-2 mb-1.5">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-white dark:bg-slate-900 border border-zinc-200 dark:border-slate-700 text-slate-700 dark:text-slate-200">
                    <Icon className="h-3.5 w-3.5" />
                  </span>
                  <span className="font-mono text-[10.5px] font-bold text-slate-600 dark:text-slate-300">
                    {reached ? `${spanForNode.durationMs}ms` : '—'}
                  </span>
                </div>
                <div className="text-xs font-bold text-slate-900 dark:text-white">
                  {node.label}
                </div>
                <div className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
                  {node.sub}
                </div>
                {isActive && (
                  <motion.span
                    layoutId="active-hop-dot"
                    className="absolute -top-1.5 -right-1.5 h-3 w-3 rounded-full bg-violet-500 ring-4 ring-violet-500/25"
                  />
                )}
              </motion.button>
            );
          })}
        </div>
      </div>

      {/* Signal 1: Interactive Trace Waterfall + Span Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mb-4">
        <div className="lg:col-span-7 rounded-xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-950/80 p-4">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-violet-500" />
              <span className="text-xs font-bold text-slate-900 dark:text-white">
                1. Distributed Trace Waterfall
              </span>
            </div>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              Click any span to inspect
            </span>
          </div>

          <div className="space-y-2">
            {scenario.spans.map((span, idx) => {
              const leftPct = (span.startMs / scenario.totalMs) * 100;
              const widthPct = Math.max(4, (span.durationMs / scenario.totalMs) * 100);
              const isSelected = span.spanId === selectedSpan.spanId;
              const visible = activeHop >= span.nodeIndex;
              const barColor =
                span.status === 'ERROR'
                  ? 'bg-rose-500'
                  : span.status === 'WARN'
                    ? 'bg-amber-500'
                    : idx === 0
                      ? 'bg-violet-500'
                      : idx === 1
                        ? 'bg-sky-500'
                        : idx === 2
                          ? 'bg-fuchsia-500'
                          : 'bg-emerald-500';

              return (
                <button
                  key={`${span.id}-${runCounter}`}
                  type="button"
                  onClick={() => setSelectedSpanId(span.spanId)}
                  className={`w-full rounded-lg border p-2.5 text-left transition cursor-pointer ${
                    isSelected
                      ? 'border-violet-500 bg-violet-50/70 dark:bg-violet-950/30'
                      : 'border-zinc-200/80 dark:border-slate-800 bg-zinc-50/60 dark:bg-slate-900/60 hover:border-zinc-300 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span
                        className="font-mono text-[10px] text-slate-400"
                        style={{ paddingLeft: `${idx === 0 ? 0 : idx === 3 ? 16 : 8}px` }}
                      >
                        {idx === 0 ? '●' : '└'}
                      </span>
                      <span className="text-xs font-bold text-slate-900 dark:text-white shrink-0">
                        {span.service}
                      </span>
                      <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {span.operation}
                      </span>
                    </div>
                    <span
                      className={`font-mono text-[11px] font-semibold shrink-0 ${
                        span.status === 'ERROR'
                          ? 'text-rose-600 dark:text-rose-400'
                          : span.status === 'WARN'
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {span.durationMs}ms
                    </span>
                  </div>

                  <div className="relative h-2.5 w-full rounded-full bg-zinc-200/80 dark:bg-slate-800 overflow-hidden">
                    {visible && (
                      <motion.div
                        initial={{ scaleX: 0 }}
                        animate={{ scaleX: 1 }}
                        transition={{ duration: 0.4, ease: 'easeOut' }}
                        style={{
                          left: `${leftPct}%`,
                          width: `${widthPct}%`,
                          transformOrigin: 'left',
                        }}
                        className={`absolute top-0 bottom-0 rounded-full ${barColor}`}
                      />
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Span Attributes Inspector */}
        <div className="lg:col-span-5 rounded-xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-950/80 p-4 flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-3">
            <span className="text-xs font-bold text-slate-900 dark:text-white">
              Span Inspector
            </span>
            <span className="rounded bg-zinc-100 dark:bg-slate-800 px-2 py-0.5 font-mono text-[10px] font-semibold text-slate-600 dark:text-slate-300">
              kind: {selectedSpan.kind}
            </span>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={selectedSpan.spanId}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16 }}
              className="space-y-2.5 flex-1"
            >
              <div className="rounded-lg bg-zinc-50 dark:bg-slate-900 border border-zinc-200/80 dark:border-slate-800 p-2.5 font-mono text-[11px] space-y-1">
                <div className="flex justify-between gap-2">
                  <span className="text-slate-400">span_id</span>
                  <span className="text-sky-600 dark:text-sky-400 font-semibold">
                    {selectedSpan.spanId}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-400">parent_span_id</span>
                  <span className="text-slate-600 dark:text-slate-300">
                    {selectedSpan.parentSpanId ?? 'null (Root Span)'}
                  </span>
                </div>
              </div>

              <div>
                <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                  Attributes (Semantic Conventions)
                </div>
                <div className="space-y-1 rounded-lg border border-zinc-200/80 dark:border-slate-800 bg-zinc-50/70 dark:bg-slate-900/70 p-2.5">
                  {Object.entries(selectedSpan.attributes).map(([k, v]) => (
                    <div
                      key={k}
                      className="flex flex-wrap items-baseline justify-between gap-x-2 font-mono text-[11px]"
                    >
                      <span className="text-violet-600 dark:text-violet-400">{k}</span>
                      <span className="text-slate-700 dark:text-slate-200 break-all text-right">
                        {String(v)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {selectedSpan.event && (
                <div className="rounded-lg border border-amber-300/80 dark:border-amber-500/35 bg-amber-50/80 dark:bg-amber-950/30 p-2.5">
                  <div className="font-mono text-[10px] font-bold uppercase text-amber-700 dark:text-amber-300">
                    Span Event @ +{selectedSpan.event.atMs}ms · {selectedSpan.event.name}
                  </div>
                  <p className="mt-1 text-[11.5px] leading-snug text-amber-900 dark:text-amber-200">
                    {selectedSpan.event.detail}
                  </p>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* Signal 2 (Correlated Logs) + Signal 3 (Live Metrics) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Correlated Logs */}
        <div className="lg:col-span-7 rounded-xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-950/80 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-sky-500" />
              <span className="text-xs font-bold text-slate-900 dark:text-white">
                2. Correlated Structured Logs
              </span>
            </div>
            <button
              type="button"
              onClick={() => setFilterBySpan((v) => !v)}
              className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold transition cursor-pointer ${
                filterBySpan
                  ? 'border-sky-500 bg-sky-500/15 text-sky-700 dark:text-sky-300'
                  : 'border-zinc-200 dark:border-slate-700 bg-zinc-50 dark:bg-slate-900 text-slate-600 dark:text-slate-400'
              }`}
            >
              {filterBySpan ? `Filtered: span ${selectedSpan.spanId.slice(-4)}` : 'Showing all trace logs'}
            </button>
          </div>

          <div className="space-y-1.5 font-mono text-[11px]">
            {visibleLogs.length === 0 ? (
              <div className="rounded-lg border border-dashed border-zinc-200 dark:border-slate-800 p-4 text-center text-slate-400">
                No logs emitted directly inside this span. Click &quot;Showing all trace logs&quot; or select another span.
              </div>
            ) : (
              visibleLogs.map((log) => {
                const matchesSelectedSpan = log.spanId === selectedSpan.spanId;
                const badgeClass =
                  log.severity === 'ERROR'
                    ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                    : log.severity === 'WARN'
                      ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                      : 'bg-sky-500/15 text-sky-700 dark:text-sky-300';

                return (
                  <div
                    key={`${log.id}-${runCounter}`}
                    className={`rounded-lg border px-2.5 py-2 transition ${
                      matchesSelectedSpan
                        ? 'border-sky-400/70 bg-sky-50/70 dark:bg-sky-950/25'
                        : 'border-zinc-200/80 dark:border-slate-800 bg-zinc-50/70 dark:bg-slate-900/60'
                    }`}
                  >
                    <div className="flex flex-wrap items-center gap-1.5 mb-1">
                      <span className={`rounded px-1.5 py-0.5 text-[9.5px] font-bold ${badgeClass}`}>
                        {log.severity}
                      </span>
                      <span className="text-slate-500 dark:text-slate-400">+{log.offsetMs}ms</span>
                      <span className="font-bold text-slate-700 dark:text-slate-200">
                        {log.service}
                      </span>
                      <span className="text-[10px] text-violet-600 dark:text-violet-400">
                        trace={traceId.slice(0, 8)}…
                      </span>
                      <span className="text-[10px] text-sky-600 dark:text-sky-400">
                        span=…{log.spanId.slice(-4)}
                      </span>
                    </div>
                    <div className="text-slate-700 dark:text-slate-200">{log.message}</div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Live Metrics */}
        <div className="lg:col-span-5 rounded-xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-950/80 p-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-3">
              <BarChart3 className="h-4 w-4 text-emerald-500" />
              <span className="text-xs font-bold text-slate-900 dark:text-white">
                3. Live Metrics (Counters &amp; Histogram)
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 mb-4">
              <div className="rounded-lg border border-zinc-200/80 dark:border-slate-800 bg-zinc-50 dark:bg-slate-900 p-2">
                <div className="text-[10px] text-slate-500 dark:text-slate-400">Requests</div>
                <div className="font-mono text-base font-extrabold text-slate-900 dark:text-white">
                  {totalRequests}
                </div>
              </div>
              <div className="rounded-lg border border-zinc-200/80 dark:border-slate-800 bg-zinc-50 dark:bg-slate-900 p-2">
                <div className="text-[10px] text-slate-500 dark:text-slate-400">5xx Errors</div>
                <div
                  className={`font-mono text-base font-extrabold ${
                    errorRequests > 0
                      ? 'text-rose-600 dark:text-rose-400'
                      : 'text-emerald-600 dark:text-emerald-400'
                  }`}
                >
                  {errorRequests}
                </div>
              </div>
              <div className="rounded-lg border border-zinc-200/80 dark:border-slate-800 bg-zinc-50 dark:bg-slate-900 p-2">
                <div className="text-[10px] text-slate-500 dark:text-slate-400">Last Dur.</div>
                <div className="font-mono text-base font-extrabold text-violet-600 dark:text-violet-400">
                  {lastLatencyMs}ms
                </div>
              </div>
            </div>

            {/* Mini Histogram: http.server.request.duration */}
            <div className="font-mono text-[10px] text-slate-500 dark:text-slate-400 mb-2">
              http.server.request.duration (buckets)
            </div>
            <div className="grid grid-cols-4 gap-2 items-end h-24 pt-2 px-1 rounded-lg bg-zinc-50 dark:bg-slate-900/80 border border-zinc-200/70 dark:border-slate-800">
              {buckets.map((count, idx) => {
                const heightPct = Math.max(8, (count / maxBucket) * 100);
                const barTone =
                  idx === 0
                    ? 'bg-emerald-500'
                    : idx === 1
                      ? 'bg-sky-500'
                      : idx === 2
                        ? 'bg-amber-500'
                        : 'bg-rose-500';
                return (
                  <div key={bucketLabels[idx]} className="flex flex-col items-center h-full justify-end pb-1.5">
                    <span className="font-mono text-[10px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                      {count}
                    </span>
                    <div className="w-full max-w-[34px] flex-1 flex items-end">
                      <motion.div
                        animate={{ height: `${heightPct}%` }}
                        transition={{ type: 'spring', stiffness: 260, damping: 24 }}
                        className={`w-full rounded-t-md ${barTone}`}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="grid grid-cols-4 gap-2 text-center mt-1.5 font-mono text-[9.5px] text-slate-500 dark:text-slate-400">
              {bucketLabels.map((lbl) => (
                <span key={lbl}>{lbl}</span>
              ))}
            </div>
          </div>

          <p className="mt-3 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
            Notice how one <code className="font-mono text-violet-600 dark:text-violet-400">trace_id</code> ties every log line directly to its exact span while metrics track aggregate counts &amp; latency histograms.
          </p>
        </div>
      </div>
    </InteractiveLab>
  );
}
