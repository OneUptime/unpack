import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Activity,
  BellRing,
  Cpu,
  Database,
  ListFilter,
  Rocket,
  ScrollText,
  Search,
  Target,
  Timer,
  TriangleAlert,
  Undo2,
  Waypoints,
  X,
  type LucideIcon,
} from 'lucide-react';
import {
  Analogy,
  Button,
  Chip,
  CodeTabs,
  Controls,
  Deeper,
  Figure,
  InProduction,
  Insight,
  Lead,
  Meter,
  Quiz,
  SceneLabel,
  Steps,
  Takeaways,
  Term,
  Warning,
  Waterfall,
  type WaterfallSpan,
} from '../../../learn';
import { commas, EmptyState, Panel } from '../figures/parts';

/** 0.917 → "92%", 0.0447 → "4.5%", 0 → "0%". */
function pct(v: number): string {
  if (!Number.isFinite(v) || v <= 0.0005) return '0%';
  if (v >= 0.9995) return '100%';
  return v < 0.1 ? `${(v * 100).toFixed(1)}%` : `${Math.round(v * 100)}%`;
}

/* ------------------------------------------------------------------ */
/* Figure 1: the dashboard tour                                         */
/* ------------------------------------------------------------------ */

// One point every 2 minutes, 13:24 to 14:22. Index 14 is 13:52.
const CHANGE = 14;
const WIGGLE = [
  0, 0.6, -0.4, 0.9, -0.7, 0.2, -0.2, 0.5, -0.9, 0.3, 0.8, -0.5, 0.1, -0.3, 0.7, -0.8, 0.4, -0.1, 0.6, -0.6, 0.2, 0.9,
  -0.4, 0.3, -0.7, 0.5, -0.2, 0.1, 0.8, -0.3,
];

function trend(before: number, after: number, wiggleBefore: number, wiggleAfter = wiggleBefore): number[] {
  return WIGGLE.map((w, i) => {
    if (i < CHANGE) return before + w * wiggleBefore;
    if (i === CHANGE) return before + (after - before) * 0.6;
    return after + w * wiggleAfter;
  });
}

type Health = 'bad' | 'warn' | 'neutral';

interface DashPanel {
  key: string;
  title: string;
  icon: LucideIcon;
  value: string;
  sub: string;
  points?: number[];
  max: number;
  tone: Health;
  moved: boolean;
}

const DASH: DashPanel[] = [
  { key: 'p99', title: 'p99 latency', icon: Timer, value: '2.4 s', sub: 'was 0.6 s', points: trend(0.6, 2.4, 0.04, 0.08), max: 3, tone: 'bad', moved: true },
  { key: 'errors', title: 'Errors', icon: TriangleAlert, value: '0.2%', sub: 'no change', points: trend(0.2, 0.2, 0.03), max: 1, tone: 'neutral', moved: false },
  { key: 'traffic', title: 'Checkouts', icon: Activity, value: '34/s', sub: 'no change', points: trend(34, 34, 1.5), max: 50, tone: 'neutral', moved: false },
  { key: 'queries', title: 'DB queries', icon: Database, value: '10.5k/s', sub: 'was 2.1k/s', points: trend(2.1, 10.5, 0.12, 0.3), max: 12, tone: 'warn', moved: true },
  { key: 'cpu', title: 'DB CPU', icon: Cpu, value: '61%', sub: 'was 22%', points: trend(22, 61, 1.5, 2.5), max: 100, tone: 'warn', moved: true },
  { key: 'deploys', title: 'Deploys', icon: Rocket, value: '3.18.1', sub: '11:40, half the pods', max: 1, tone: 'neutral', moved: false },
];

// Which panels each step looks at.
const DASH_FOCUS: string[][] = [['p99'], ['queries', 'cpu'], ['deploys'], ['errors', 'traffic'], []];

const STROKE: Record<Health, string> = { bad: 'stroke-bad', warn: 'stroke-warn', neutral: 'stroke-ink-3' };
const VALUE_CLS: Record<Health, string> = { bad: 'text-bad', warn: 'text-warn', neutral: 'text-ink' };

function Trend({ points, max, tone }: { points: number[]; max: number; tone: Health }) {
  const W = 100;
  const H = 32;
  const d = points
    .map((v, i) => `${i ? 'L' : 'M'} ${(i / (points.length - 1)) * W} ${H - 2 - (Math.min(v, max) / max) * (H - 4)}`)
    .join(' ');
  const x = (CHANGE / (points.length - 1)) * W;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="mt-2 block h-8 w-full overflow-visible" aria-hidden>
      <line x1={x} x2={x} y1={0} y2={H} className="stroke-line-3" strokeDasharray="3 3" vectorEffect="non-scaling-stroke" />
      <path
        d={d}
        fill="none"
        className={STROKE[tone]}
        strokeWidth={1.75}
        strokeLinejoin="round"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

const tourSteps = [
  <>
    At 14:22 the <b>latency SLO</b> alert fires. The p99 panel agrees: checkouts went from 0.6 s to 2.4 s at 13:52, the
    dashed line on every chart.
  </>,
  <>
    The <b>database</b> runs five times as many queries as before, and its CPU has nearly tripled. Is it the cause, or
    just busy doing what it’s asked?
  </>,
  <>
    The usual suspect is a <b>deploy</b>. But 3.18.1 went to half the pods at 11:40, two hours before anything changed.
  </>,
  <>
    <b>Errors</b> and <b>traffic</b> are flat. Nothing is failing and nobody is sending more requests, so something
    about the requests themselves changed.
  </>,
  <>
    Every panel that moved is an <b>effect</b>, and they all moved together. The question that matters, which checkouts
    are slow, needs a breakdown no panel has.
  </>,
];

function DashboardTour() {
  return (
    <Figure title="The dashboard tour" steps={tourSteps}>
      {(step) => {
        const focus = DASH_FOCUS[step];
        return (
          <div className="mx-auto max-w-[760px]">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3">
              {DASH.map((p) => (
                <Panel
                  key={p.key}
                  icon={p.icon}
                  title={p.title}
                  active={focus.includes(p.key)}
                  dim={step >= 1 && step <= 3 && !focus.includes(p.key)}
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1">
                    <span className={`tabular text-[17px] font-semibold tracking-[-0.01em] ${VALUE_CLS[p.tone]}`}>
                      {p.value}
                    </span>
                    {step === 4 && p.moved && <Chip tone="warn">effect</Chip>}
                  </div>
                  <div className="mt-0.5 font-mono text-[10.5px] text-ink-3">{p.sub}</div>
                  {p.points ? (
                    <Trend points={p.points} max={p.max} tone={p.tone} />
                  ) : (
                    <div className="mt-2 flex h-8 items-center font-mono text-[10.5px] text-ink-4">none since</div>
                  )}
                </Panel>
              ))}
            </div>
            <div className="mt-2 font-mono text-[10.5px] text-ink-4">13:24 to 14:22 · dashed line: 13:52</div>
            <div className="mt-3 min-h-[64px]">
              {step === 4 && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="rounded-xl border border-accent-line bg-accent-soft px-3.5 py-2.5"
                >
                  <div className="text-[13.5px] font-semibold text-ink">Which checkouts are slow, and what do they share?</div>
                  <div className="mt-0.5 text-[12.5px] text-ink-2">
                    No panel breaks latency down by customer, contract or anything else that might answer it.
                  </div>
                </motion.div>
              )}
            </div>
          </div>
        );
      }}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 2: compare the slow checkouts with the rest                   */
/* ------------------------------------------------------------------ */

type AttrKey = 'customer' | 'tier' | 'version' | 'region' | 'pod';

/** A slice of the 61,240 checkouts in the alert window that behaves the same way. */
interface Segment {
  count: number;
  slowRate: number;
  customer: 'c_40712' | 'other';
  tier: 'free' | 'pro' | 'enterprise';
  /** Share of the segment on service.version 3.18.1, in cloud.region us-east, and on pod x2k4p. */
  version: number;
  region: number;
  pod: number;
}

const SEGMENTS: Segment[] = [
  { count: 30620, slowRate: 0.005, customer: 'other', tier: 'free', version: 0.5, region: 0.5, pod: 0.0415 },
  { count: 18372, slowRate: 0.006, customer: 'other', tier: 'pro', version: 0.49, region: 0.49, pod: 0.0415 },
  { count: 8574, slowRate: 0.008, customer: 'other', tier: 'enterprise', version: 0.5, region: 0.52, pod: 0.0415 },
  { count: 3674, slowRate: 1, customer: 'c_40712', tier: 'enterprise', version: 0.51, region: 0.51, pod: 0.045 },
];

interface Attr {
  key: AttrKey;
  name: string;
  /** The most common value among the slow checkouts. */
  value: string;
  share: (s: Segment) => number;
}

const ATTRS: Attr[] = [
  { key: 'customer', name: 'app.customer.id', value: 'c_40712', share: (s) => (s.customer === 'c_40712' ? 1 : 0) },
  { key: 'tier', name: 'app.customer.tier', value: 'enterprise', share: (s) => (s.tier === 'enterprise' ? 1 : 0) },
  { key: 'version', name: 'service.version', value: '3.18.1', share: (s) => s.version },
  { key: 'region', name: 'cloud.region', value: 'us-east', share: (s) => s.region },
  { key: 'pod', name: 'k8s.pod.name', value: 'checkout-7d9f-x2k4p', share: (s) => s.pod },
];

const attrOf = (key: AttrKey) => ATTRS.find((a) => a.key === key)!;

const TOTAL_SLOW = SEGMENTS.reduce((n, s) => n + s.count * s.slowRate, 0);

interface Row extends Attr {
  slowShare: number;
  restShare: number;
  diff: number;
}

function analyse(filters: AttrKey[]) {
  let slow = 0;
  let rest = 0;
  const sums = ATTRS.map(() => ({ slow: 0, rest: 0 }));
  for (const s of SEGMENTS) {
    const w = filters.reduce((acc, f) => acc * attrOf(f).share(s), 1);
    const sSlow = s.count * s.slowRate * w;
    const sRest = s.count * (1 - s.slowRate) * w;
    slow += sSlow;
    rest += sRest;
    ATTRS.forEach((a, i) => {
      sums[i].slow += sSlow * a.share(s);
      sums[i].rest += sRest * a.share(s);
    });
  }
  const rows: Row[] = ATTRS.map((a, i) => {
    const slowShare = slow > 0 ? sums[i].slow / slow : 0;
    const restShare = rest >= 1 ? sums[i].rest / rest : 0;
    return { ...a, slowShare, restShare, diff: slowShare - restShare };
  })
    .filter((r) => !filters.includes(r.key))
    .sort((a, b) => Math.abs(b.diff) - Math.abs(a.diff));
  return { slow, rest, rows };
}

const DECOYS: AttrKey[] = ['version', 'region', 'pod'];

/** Slow checkouts from c_40712 alone, with no other filter: the customer's share of the symptom. */
const CUSTOMER_SLOW = analyse(['customer']).slow;

function compareHint(filters: AttrKey[], slow: number, rest: number): React.ReactNode {
  const decoy = filters.find((f) => DECOYS.includes(f));
  if (filters.includes('customer')) {
    return (
      <>
        Isolated. <b>Every</b> checkout left is slow, so there is nothing to compare them with. Stop slicing and look at a
        few of them.
      </>
    );
  }
  if (decoy) {
    // What the decoy filter did on its own: compare with the same filters minus the decoy.
    const before = analyse(filters.filter((f) => f !== decoy));
    return (
      <>
        Filtering on <code>{attrOf(decoy).name}</code> kept {pct(before.slow > 0 ? slow / before.slow : 0)} of the slow
        checkouts and {pct(before.rest >= 1 ? rest / before.rest : 0)} of the rest, so it separated nothing. Remove it
        and try a row nearer the top.
      </>
    );
  }
  if (filters.includes('tier')) {
    return (
      <>
        Closer: enterprise is 93% of the slow checkouts but only 15% of the rest. Inside enterprise, one customer still
        stands out. Keep going.
      </>
    );
  }
  return (
    <>
      Rows are sorted by how differently each attribute is spread among <b>slow</b> checkouts and <b>the rest</b>. Filter
      on a value to keep only those checkouts, then compare again.
    </>
  );
}

function CompareRow({ row, rank, onFilter }: { row: Row; rank: number; onFilter: () => void }) {
  return (
    <motion.div layout="position" className="rounded-xl border border-line-2 bg-surface p-3">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
        <span className="tabular w-3 font-mono text-[11px] text-ink-4">{rank}</span>
        <span className="font-mono text-[12px] text-ink">{row.name}</span>
        <Chip tone={rank === 1 ? 'accent' : 'neutral'}>{row.value}</Chip>
        <Button size="sm" variant="secondary" icon={ListFilter} className="ml-auto" onClick={onFilter}>
          Filter
        </Button>
      </div>
      <div className="mt-2.5 grid grid-cols-2 gap-3">
        <Meter label="slow" value={row.slowShare * 100} format={() => pct(row.slowShare)} tone="bad" height={6} />
        <Meter label="the rest" value={row.restShare * 100} format={() => pct(row.restShare)} tone="neutral" height={6} />
      </div>
    </motion.div>
  );
}

function CompareFigure() {
  const [filters, setFilters] = useState<AttrKey[]>([]);
  const { slow, rest, rows } = analyse(filters);
  const isolated = filters.includes('customer');

  return (
    <Figure
      title="Find what the slow checkouts share"
      kind="play"
      onReset={() => setFilters([])}
      controls={
        <Controls className="!items-center">
          <Button
            size="sm"
            variant="secondary"
            icon={Undo2}
            disabled={filters.length === 0}
            onClick={() => setFilters((f) => f.slice(0, -1))}
          >
            Undo last filter
          </Button>
          <span className="text-[13px] text-ink-3">Filter on a row, then read the new ranking.</span>
        </Controls>
      }
    >
      <div className="mx-auto max-w-[720px]">
        <div className="flex items-start gap-2.5 rounded-xl border border-bad-line bg-bad-soft px-3.5 py-2.5">
          <BellRing className="mt-0.5 size-4 shrink-0 text-bad" />
          <div className="min-w-0 text-[13px] leading-snug">
            <div className="font-semibold text-ink">Checkout latency SLO · 14:22</div>
            <div className="text-ink-2">
              6.5% of checkouts took over 1 s in the last 30 minutes. Objective: 99% under 1 s.
            </div>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-1.5">
          <span className="eyebrow mr-1 !text-[10px] text-ink-3">where</span>
          <Chip tone="bad">duration &gt; 1 s</Chip>
          {filters.map((f) => {
            const a = attrOf(f);
            return (
              <button
                key={f}
                type="button"
                aria-label={`Remove filter ${a.name} = ${a.value}`}
                onClick={() => setFilters((fs) => fs.filter((x) => x !== f))}
                className="inline-flex items-center gap-1 rounded-full bg-info-soft px-2 py-[3px] font-mono text-[10.5px] font-medium leading-none text-info transition hover:brightness-95"
              >
                {a.name} = {a.value}
                <X className="size-3" />
              </button>
            );
          })}
        </div>

        <div className="mt-2 font-mono text-[11.5px] text-ink-3">
          <b className="font-semibold text-bad">{commas(slow)}</b> slow · <b className="font-semibold text-ink">{commas(rest)}</b>{' '}
          the rest · {pct(slow / TOTAL_SLOW)} of all slow checkouts
        </div>

        <div className="mt-4 grid min-h-[300px] content-start gap-2">
          {isolated ? (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-xl border border-accent-line bg-accent-soft p-4"
            >
              <div className="flex items-center gap-2 text-[14px] font-semibold text-ink">
                <Target className="size-4 shrink-0 text-accent-ink" /> {commas(slow)} checkouts left, all of them slow
              </div>
              <p className="mt-1.5 text-[13px] leading-snug text-ink-2">
                One customer, c_40712, accounts for {pct(CUSTOMER_SLOW / TOTAL_SLOW)} of the slow checkouts in the window
                and none of the fast ones. The breakdown has done its job; the next step is to open a few of these traces.
              </p>
            </motion.div>
          ) : (
            rows.map((r, i) => (
              <CompareRow key={r.key} row={r} rank={i + 1} onFilter={() => setFilters((f) => [...f, r.key])} />
            ))
          )}
        </div>

        <SceneLabel className="min-h-[3em] !text-[13.5px]">{compareHint(filters, slow, rest)}</SceneLabel>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 3: follow one slow checkout                                   */
/* ------------------------------------------------------------------ */

const fmtDur = (v: number) => (v <= 0 ? '0' : v < 1 ? `${Math.round(v * 1000)} ms` : `${+v.toFixed(2)} s`);

function slowTrace(step: number): WaterfallSpan[] {
  const later = step >= 1 ? 'dim' : 'normal';
  return [
    {
      key: 'root',
      service: 'checkout',
      label: 'POST /checkout',
      start: 0,
      end: 2.31,
      tone: step === 0 ? 'accent' : 'neutral',
      state: step === 0 ? 'active' : 'normal',
    },
    { key: 'cart', service: 'cart', label: 'GET /cart', start: 0.01, end: 0.05, depth: 1, tone: 'neutral', state: later },
    {
      key: 'quote',
      service: 'pricing',
      label: 'POST /quote',
      start: 0.06,
      end: 2.12,
      depth: 1,
      tone: step === 1 ? 'accent' : 'warn',
      state: step === 1 ? 'active' : 'normal',
    },
    {
      key: 'rules',
      service: 'pricing',
      label: 'SELECT price_rules',
      start: 0.08,
      end: 2.1,
      depth: 2,
      tone: step === 2 ? 'accent' : 'warn',
      state: step === 2 ? 'active' : 'normal',
      note: '×4,112',
    },
    { key: 'bill', service: 'billing', label: 'POST /invoices', start: 2.13, end: 2.27, depth: 1, tone: 'neutral', state: later },
    { key: 'insert', service: 'checkout', label: 'INSERT orders', start: 2.28, end: 2.3, depth: 1, tone: 'neutral', state: later },
  ];
}

type Level = 'INFO' | 'WARN' | 'ERROR';
interface LogRow {
  key: string;
  time: string;
  level: Level;
  service: string;
  msg: string;
  mark?: boolean;
}

const LEVEL_CLS: Record<Level, string> = { INFO: 'text-info', WARN: 'text-warn', ERROR: 'text-bad' };

const TRACE_LOGS: LogRow[] = [
  { key: 'a', time: '14:21:07.102', level: 'INFO', service: 'checkout', msg: 'checkout started: order ord_51g2, customer c_40712' },
  { key: 'b', time: '14:21:07.164', level: 'INFO', service: 'pricing', msg: 'quote: contract ct_8812 applies' },
  { key: 'c', time: '14:21:09.201', level: 'WARN', service: 'pricing', msg: 'slow rule load: contract ct_8812, 4,112 rules, 2,020 ms', mark: true },
  { key: 'd', time: '14:21:09.409', level: 'INFO', service: 'checkout', msg: 'order ord_51g2 placed in 2.31 s' },
];

const SEARCH_LOGS: LogRow[] = [
  { key: 'h1', time: '13:51:52.418', level: 'INFO', service: 'admin-api', msg: 'contract ct_8812 imported from CSV: 4,112 rules (was 38), customer c_40712', mark: true },
  { key: 'h2', time: '13:51:56.871', level: 'WARN', service: 'pricing', msg: 'slow rule load: contract ct_8812, 4,112 rules, 1,984 ms' },
  { key: 'h3', time: '13:51:58.306', level: 'WARN', service: 'pricing', msg: 'slow rule load: contract ct_8812, 4,112 rules, 2,051 ms' },
];

function LogRows({ lines, footer }: { lines: LogRow[]; footer?: React.ReactNode }) {
  return (
    <div className="grid gap-0.5 font-mono text-[11px] leading-[1.4]">
      {lines.map((l) => (
        <motion.div
          key={l.key}
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          className={`min-w-0 rounded-md px-1.5 py-[3px] ${l.mark ? 'bg-accent-soft' : ''}`}
        >
          <div className="flex flex-wrap gap-x-2 text-[10.5px]">
            <span className="tabular text-ink-4">{l.time}</span>
            <span className={`font-semibold ${LEVEL_CLS[l.level]}`}>{l.level}</span>
            <span className="text-ink-3">{l.service}</span>
          </div>
          <div className={`break-words ${l.mark ? 'font-medium text-ink' : 'text-ink-2'}`}>{l.msg}</div>
        </motion.div>
      ))}
      {footer && <div className="px-1.5 pt-1 text-[10.5px] text-ink-4">{footer}</div>}
    </div>
  );
}

const FINDINGS: [string, React.ReactNode][] = [
  ['What', 'pricing loads a contract’s rules with one query per rule'],
  ['Who', 'customer c_40712, contract ct_8812'],
  ['Since', '13:51:52, when the contract grew from 38 to 4,112 rules'],
  ['How much', '3,674 of 4,006 slow checkouts (92%)'],
  ['Next', 'restore the old contract now, then load the rules in one query'],
];

function Findings() {
  return (
    <motion.dl
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      className="grid gap-2 rounded-xl border border-accent-line bg-accent-soft p-3.5"
    >
      {FINDINGS.map(([k, v]) => (
        <div key={k} className="grid gap-0.5 sm:grid-cols-[80px_minmax(0,1fr)] sm:gap-3">
          <dt className="eyebrow !text-[10px] text-accent-ink">{k}</dt>
          <dd className="text-[13px] leading-snug text-ink">{v}</dd>
        </div>
      ))}
    </motion.dl>
  );
}

const followSteps = [
  <>
    Open one slow checkout from <b>c_40712</b>, the kind of trace the latency chart’s exemplars link to. It took 2.31 s,
    and most of that is one span.
  </>,
  <>
    <b>POST /quote</b> in the pricing service took 2.06 s. For other enterprise customers it takes about 20 ms.
  </>,
  <>
    Inside it, <b>SELECT price_rules</b> ran 4,112 times, once per pricing rule. That’s the database load from the
    dashboard: pricing is asking for it.
  </>,
  <>
    The trace’s <b>logs</b> say why: contract <code>ct_8812</code> now has 4,112 rules, and loading them one query at a
    time took 2,020 ms.
  </>,
  <>
    Search every log for <code>ct_8812</code>. At <b>13:51:52</b>, just as the slowdown began, someone imported a new
    version of the contract: 4,112 rules, up from 38.
  </>,
  <>
    Check the story: it explains <b>92%</b> of slow checkouts, starts when the symptom did, and accounts for the database
    load. Mitigate first, then fix.
  </>,
];

function FollowOneCheckout() {
  return (
    <Figure title="Follow one slow checkout" steps={followSteps}>
      {(step) => (
        <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
          <Panel icon={Waypoints} title="Trace" meta="7d1e0b… · c_40712" active={step <= 2}>
            <Waterfall spans={slowTrace(step)} total={2.4} format={fmtDur} />
          </Panel>

          {step <= 3 && (
            <Panel icon={ScrollText} title="Logs · this trace" meta="7d1e0b…" active={step === 3} dim={step < 3}>
              {step < 3 ? (
                <EmptyState className="min-h-[220px]">4 log lines from this trace</EmptyState>
              ) : (
                <div className="min-h-[220px]">
                  <LogRows lines={TRACE_LOGS} />
                </div>
              )}
            </Panel>
          )}

          {step === 4 && (
            <Panel icon={Search} title="Logs · search" meta={<Chip tone="accent">“ct_8812” · last 2 h</Chip>} active>
              <div className="min-h-[220px]">
                <LogRows lines={SEARCH_LOGS} footer="+ about 3,700 more slow rule loads, the latest at 14:22:04" />
              </div>
            </Panel>
          )}

          {step === 5 && (
            <Panel icon={Target} title="Findings" bodyClassName="p-3">
              <div className="min-h-[220px]">
                <Findings />
              </div>
            </Panel>
          )}
        </div>
      )}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Code                                                                */
/* ------------------------------------------------------------------ */

const COMPARE_SQL = `SELECT app_customer_tier,
       COUNT(*) FILTER (WHERE duration_ms > 1000)  AS slow,
       COUNT(*) FILTER (WHERE duration_ms <= 1000) AS the_rest
FROM checkout_spans
WHERE start_time > now() - interval '30 minutes'
GROUP BY app_customer_tier
ORDER BY slow DESC;`;

const COMPARE_OUT = ` app_customer_tier | slow | the_rest
-------------------+------+----------
 enterprise        | 3743 |     8505
 free              |  153 |    30467
 pro               |  110 |    18262
(3 rows)`;

/* ------------------------------------------------------------------ */
/* The lesson                                                          */
/* ------------------------------------------------------------------ */

export default function InvestigatingTheUnknown() {
  return (
    <>
      <Lead>
        Alerts and dashboards catch the failures you predicted. The next incident probably won’t be one of them. This
        lesson is a method for the rest: start from the symptom, let the data tell you what the bad requests have in
        common, then follow one of them to the cause.
      </Lead>

      <h2>Why dashboards run out of answers</h2>
      <p>
        Every investigation starts with a symptom. Here it’s an SLO alert, the kind “How do you alert without burning out
        your team?” recommends: more than 1% of checkouts are slower than one second. The natural first move is to open
        the service dashboard and look for the panel that explains it.
      </p>

      <DashboardTour />

      <p>
        The tour wasn’t wasted: you now know how big the symptom is and when it started. But dashboards are built before
        an incident, from questions someone predicted. During one, everything downstream of the problem moves at once,
        and a panel can’t tell a cause from a side effect. Above all, none of them can say <i>which</i> requests are
        slow.
      </p>
      <p>
        Guessing from here is how teams lose an hour: roll back 3.18.1, nothing changes; add database capacity, nothing
        changes.
      </p>

      <h2>Ask what’s different about the bad requests</h2>
      <p>
        Instead of asking each panel whether it is the cause, ask the data one question: what do the slow requests have
        in common that the fast ones don’t? Answering it follows a loop, sometimes called the{' '}
        <Term def="A repeatable way to debug from data: select the requests that look wrong, compare them with the rest on every attribute, narrow down to what differs, and repeat until you reach a cause.">
          core analysis loop
        </Term>
        :
      </p>

      <Steps
        items={[
          { title: 'Define “bad”', body: 'Turn the symptom into a filter: checkouts slower than 1 s in the last 30 minutes.' },
          {
            title: 'Compare',
            body: 'For every attribute, compare how its values are spread among the bad requests with how they are spread among the rest.',
          },
          { title: 'Narrow down and repeat', body: 'Filter on the value that differs most, then compare again, until nothing stands out.' },
          { title: 'Look at examples', body: 'Open a few traces from the group you’ve isolated, and read their spans and logs.' },
          {
            title: 'Check the explanation',
            body: 'It should account for most of the bad requests and start when the symptom did.',
          },
        ]}
      />

      <p>
        In “What is the difference between monitoring and observability?” you found slow customers by grouping on three
        attributes, one at a time. Real spans carry dozens: customer, plan, region, version, pod, feature flags.
        Comparing all of them against a{' '}
        <Term def="The requests you compare the bad ones with. Here: every checkout in the same 30 minutes that was not slow.">
          baseline
        </Term>{' '}
        at once is what makes the search fast, and it works for questions nobody thought to ask.
      </p>

      <Insight title="A share means nothing without the baseline">
        If 51% of slow checkouts come from us-east, that looks like a lead until you notice that 50% of all checkouts come
        from us-east too. A value is a clue only when its share among the bad requests and its share among the rest
        disagree.
      </Insight>

      <Analogy title="The Broad Street pump">
        In 1854 the London doctor John Snow plotted a cholera outbreak in Soho and found the deaths clustered around one
        water pump. The comparison clinched it: workers at a nearby brewery, who drank beer rather than pump water, were
        spared. Look at who isn’t sick, not only at who is.
      </Analogy>

      <h2>Run the investigation</h2>
      <p>
        Here is the 14:22 alert again, with every checkout span from the last 30 minutes behind it: 61,240 in all, 4,006
        of them slow. Each row compares one attribute, and the biggest difference is at the top. Filter, compare, repeat.
      </p>

      <CompareFigure />

      <p>
        Two rows looked like leads and weren’t: the version and the region split the same way among slow and fast
        checkouts. The customer ID won, and it’s an attribute no dashboard could group by. With thousands of distinct
        values it is{' '}
        <Term def="Having many distinct values, such as customer, order or contract IDs. Too many for metric labels, but fine as span attributes and log fields.">
          high-cardinality
        </Term>
        , the kind “Why can’t I just add user_id to my metrics?” keeps on spans rather than metrics.
      </p>
      <p>Each row is an ordinary query over those spans: count slow and fast checkouts per value.</p>

      <CodeTabs
        tabs={[
          { label: 'compare.sql', lang: 'sql', code: COMPARE_SQL, highlight: [2, 3] },
          { label: 'result', lang: 'text', code: COMPARE_OUT, highlight: [3] },
        ]}
      />

      <p>
        Divide each column by its total and you get the bars from the playground: enterprise is 3,743 of 4,006 slow
        checkouts, 93%, but only 8,505 of 57,234 of the rest, 15%.
      </p>
      <p>
        Now that the slow checkouts have a name, open one. The exemplars on the latency chart, from “Logs, metrics,
        traces — which one tells you what?”, link straight to traces like this.
      </p>

      <FollowOneCheckout />

      <h2>Close the loop</h2>
      <p>
        The explanation passes both checks from the loop. It covers 92% of slow checkouts; the other 8% is the
        background you’d see on any day, about half a percent of all checkouts. It starts at 13:52, seconds after the
        import. It even explains the dashboard: the database was busy because pricing asked it to be.
      </p>
      <p>
        Mitigate before you fix. Restoring the old contract ends the incident in minutes; rewriting the rule loader can
        wait for daylight. The SRE course’s “What happens in the first hour of an incident?” covers that order of work.
      </p>
      <p>
        Then turn this unknown into a known. Add the contract ID and its rule count to the pricing spans, so next time
        it’s one filter, and decide whether a contract with thousands of rules deserves a test or an alert.
      </p>

      <Warning title="Related attributes light up together">
        Enterprise looked like a strong lead only because c_40712 is an enterprise customer. Attributes travel in groups,
        such as a customer and its plan, a pod and its node, or a version and the region it reached first, so one cause
        can light up several rows. Filter on the most specific one, then check whether the others still differ.
      </Warning>

      <InProduction title="Let the tool do the comparing">
        Some tracing tools run this comparison for you: select the slow part of a latency heatmap and they rank every
        attribute by how much it differs from the baseline. Whatever you use, post each query and finding in the incident
        channel as you go. It keeps everyone on the same lead, and it becomes the timeline for the review.
      </InProduction>

      <Deeper title="How do tools decide what’s different?">
        <p>
          The score used above is the simplest: a value’s share of the bad requests minus its share of the rest, in
          percentage points. Some tools use a ratio instead, which favours rare values, and some run a statistical test
          such as chi-squared, which also asks whether the gap could be chance.
        </p>
        <p>
          All of them need minimum counts. A customer with three checkouts, two of them slow, is 67% slow and proves
          nothing. That’s also why you compare over a window long enough to hold a few thousand requests.
        </p>
      </Deeper>

      <Quiz
        question="During an incident, 60% of the failing requests come from Android phones. What can you conclude?"
        options={[
          'Android is the cause, so roll back the latest Android release',
          'Nothing yet: first check what share of all requests comes from Android',
          'The Android team should be paged',
          'Android needs its own error-rate alert',
        ]}
        answer={1}
        explain="A share means nothing without the baseline. If 60% of all requests come from Android, failures are spread evenly and Android is a red herring; if only 20% do, it’s a strong lead."
      />

      <Takeaways
        items={[
          <>
            Dashboards answer the questions you predicted. In an incident every panel downstream moves together,
            showing <b>effects</b> rather than the cause.
          </>,
          <>
            Define bad, then <b>compare</b> it with the rest on every attribute, filter on the biggest difference and
            repeat. The answer is often a high-cardinality value no dashboard groups by.
          </>,
          <>
            Follow one <b>example trace</b> to its logs, search the IDs you find for what changed, and check that the
            explanation matches the symptom’s size and start time.
          </>,
        ]}
      />
    </>
  );
}
