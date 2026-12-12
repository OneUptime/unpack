import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Database, Gauge, ShoppingCart } from 'lucide-react';
import {
  Analogy,
  Arrow,
  Chip,
  CodeTabs,
  Controls,
  Deeper,
  Figure,
  InProduction,
  Lead,
  Meter,
  Quiz,
  SceneLabel,
  StatusDot,
  Table,
  Takeaways,
  Term,
  Toggle,
  Warning,
} from '../../../learn';
import { Panel, commas } from '../figures/parts';

/* ------------------------------------------------------------------ */
/* Shared data: one hour of checkouts                                  */
/* ------------------------------------------------------------------ */

// 48,211 checkouts in the last hour. Version 5.2 is rolling out to 10% of users, and in
// eu-west it sends card payments through a new, slow path: 80% of those checkouts take
// longer than 3 s. Everywhere else, a small share is slow for ordinary reasons.
const TOTAL = 48211;

type Dim = 'region' | 'version' | 'device';

interface Cell {
  region: string;
  version: string;
  device: string;
  share: number;
  slow: number;
}

const REGIONS = [
  { v: 'us-east', share: 0.5, slow: 0.005 },
  { v: 'eu-west', share: 0.3, slow: 0.008 },
  { v: 'ap-south', share: 0.2, slow: 0.03 },
];
const VERSIONS = [
  { v: '5.1', share: 0.9 },
  { v: '5.2', share: 0.1 },
];
const DEVICES = [
  { v: 'ios', share: 0.5 },
  { v: 'android', share: 0.5 },
];

const CELLS: Cell[] = REGIONS.flatMap((r) =>
  VERSIONS.flatMap((ver) =>
    DEVICES.map((d) => ({
      region: r.v,
      version: ver.v,
      device: d.v,
      share: r.share * ver.share * d.share,
      slow: r.v === 'eu-west' && ver.v === '5.2' ? 0.8 : r.slow,
    })),
  ),
);

interface GroupRow {
  key: string;
  parts: string[];
  share: number;
  rate: number;
}

function groupBy(dims: Dim[]): GroupRow[] {
  const map = new Map<string, { parts: string[]; share: number; slow: number }>();
  for (const c of CELLS) {
    const parts = dims.map((d) => (d === 'version' ? `v${c[d]}` : c[d]));
    const key = parts.join('|') || 'all';
    const g = map.get(key) ?? { parts, share: 0, slow: 0 };
    g.share += c.share;
    g.slow += c.share * c.slow;
    map.set(key, g);
  }
  return [...map.entries()]
    .map(([key, g]) => ({ key, parts: g.parts, share: g.share, rate: g.slow / g.share }))
    .sort((a, b) => b.rate - a.rate || b.share - a.share);
}

const pct = (x: number) => {
  const v = x * 100;
  return v >= 10 ? `${Math.round(v)}%` : `${+v.toFixed(1)}%`;
};

/* ------------------------------------------------------------------ */
/* Figure 1: what you keep decides what you can ask                    */
/* ------------------------------------------------------------------ */

const keepSteps = [
  <>
    One checkout just finished. Your code knows a lot about it: how long it took, the customer’s region, their app
    version and their device.
  </>,
  <>
    <b>Monitoring</b> turns it into a few numbers chosen in advance: one more checkout, one more slow one. Everything
    else about the request is thrown away.
  </>,
  <>
    Those numbers answer the questions you <b>predicted</b>. 3.5% of checkouts are slow, under the 5% alert line, so
    the dashboard stays green.
  </>,
  <>
    Then customers complain that checkout hangs. <b>Which</b> customers? The counters can’t say. They never stored
    region or version.
  </>,
  <>
    <b>Observability</b> keeps each checkout as an <b>event</b>, with all its details. Nothing is decided up front, so
    new questions stay answerable.
  </>,
  <>
    Group the events by region and app version, and the answer falls out: <b>v5.2 in eu-west</b> is slow 80% of the
    time.
  </>,
];

const ATTRS = [
  { k: 'route', v: 'POST /checkout', kept: true },
  { k: 'duration', v: '8.4 s', kept: true },
  { k: 'region', v: 'eu-west' },
  { k: 'app_version', v: '5.2.0' },
  { k: 'device', v: 'android' },
  { k: 'user_id', v: 'u_81723' },
];

function EventCard({ step }: { step: number }) {
  const monitoring = step >= 1 && step <= 3;
  return (
    <Panel icon={ShoppingCart} title="one checkout" meta="just now" active={step === 0} bodyClassName="p-2">
      <div className="grid gap-0.5 font-mono text-[12px]">
        {ATTRS.map((a) => {
          const dropped = monitoring && !a.kept;
          const kept = monitoring && a.kept;
          return (
            <motion.div
              key={a.k}
              initial={false}
              animate={{ opacity: dropped ? 0.35 : 1 }}
              className={`flex items-baseline justify-between gap-3 rounded-md px-2 py-1 transition-colors duration-300 ${kept ? 'bg-accent-soft' : ''}`}
            >
              <span className={kept ? 'text-accent-ink' : 'text-ink-3'}>{a.k}</span>
              <span className={`truncate ${dropped ? 'text-ink-3 line-through' : 'text-ink'}`}>{a.v}</span>
            </motion.div>
          );
        })}
      </div>
    </Panel>
  );
}

function Reveal({ show, children, className = '' }: { show: boolean; children: React.ReactNode; className?: string }) {
  return (
    <motion.div
      initial={false}
      animate={{ opacity: show ? 1 : 0, y: show ? 0 : 4 }}
      transition={{ duration: 0.3 }}
      className={`${show ? '' : 'pointer-events-none'} ${className}`}
      aria-hidden={!show}
    >
      {children}
    </motion.div>
  );
}

function MonitoringBox({ step }: { step: number }) {
  const on = step >= 1 && step <= 3;
  const bumped = step >= 1;
  const counters = [
    { name: 'checkouts_total', value: bumped ? TOTAL : TOTAL - 1 },
    { name: 'slow_checkouts_total', value: bumped ? 1671 : 1670 },
  ];
  return (
    <Panel icon={Gauge} title="monitoring keeps" active={on} dim={!on} bodyClassName="p-2.5">
      <div className="grid gap-1 font-mono text-[12px]">
        {counters.map((c) => (
          <div key={c.name} className="flex items-center justify-between gap-2 px-1">
            <span className="truncate text-ink-2">{c.name}</span>
            <span className="flex items-center gap-1.5">
              {step === 1 && <Chip tone="accent">+1</Chip>}
              <span className="tabular text-ink">{commas(c.value)}</span>
            </span>
          </div>
        ))}
      </div>
      <Reveal show={step >= 2} className="mt-2.5 flex items-center justify-between gap-3 rounded-xl bg-surface-2 px-3 py-2">
        <span className="text-[12px] text-ink-3">slow checkouts</span>
        <span className="flex items-center gap-2">
          <span className="tabular text-[17px] font-semibold text-ink">3.5%</span>
          <span className="flex items-center gap-1 font-mono text-[10.5px] text-ok">
            <StatusDot status="ok" /> alert at 5%
          </span>
        </span>
      </Reveal>
      <Reveal
        show={step === 3}
        className="mt-2 rounded-xl border border-bad-line bg-bad-soft px-3 py-2 text-[12.5px] leading-snug text-ink-2"
      >
        <b className="text-bad">Which customers are slow?</b> No idea: region and version were never kept.
      </Reveal>
    </Panel>
  );
}

const EVENT_ROWS = [
  { key: 'r1', region: 'eu-west', version: '5.2', device: 'android', dur: '8.4 s', slow: true },
  { key: 'r2', region: 'us-east', version: '5.1', device: 'ios', dur: '0.3 s' },
  { key: 'r3', region: 'eu-west', version: '5.1', device: 'ios', dur: '0.2 s' },
  { key: 'r4', region: 'eu-west', version: '5.2', device: 'ios', dur: '7.9 s', slow: true },
  { key: 'r5', region: 'ap-south', version: '5.1', device: 'android', dur: '0.6 s' },
];

const GROUPED = groupBy(['region', 'version']).slice(0, 4);

function EventsBox({ step }: { step: number }) {
  const grouped = step === 5;
  return (
    <Panel
      icon={Database}
      title="observability keeps"
      active={step >= 4}
      dim={step <= 3}
      meta={grouped ? 'group by region, version' : `${commas(TOTAL)} events`}
      bodyClassName="p-2.5"
    >
      <div className="grid">
        <Reveal show={!grouped} className="[grid-area:1/1]">
          <div className="grid grid-cols-[1.15fr_0.7fr_1fr_0.75fr] gap-x-2 px-1 pb-1 font-mono text-[10px] uppercase tracking-[0.06em] text-ink-4">
            <span>region</span>
            <span>ver</span>
            <span>device</span>
            <span className="text-right">time</span>
          </div>
          {EVENT_ROWS.map((r, i) => (
            <div
              key={r.key}
              className={`grid grid-cols-[1.15fr_0.7fr_1fr_0.75fr] gap-x-2 rounded-md px-1 py-[3px] font-mono text-[11.5px] ${i === 0 && step === 4 ? 'bg-accent-soft' : ''}`}
            >
              <span className="truncate text-ink-2">{r.region}</span>
              <span className="text-ink-2">{r.version}</span>
              <span className="truncate text-ink-2">{r.device}</span>
              <span className={`tabular text-right ${r.slow ? 'font-semibold text-warn' : 'text-ink-2'}`}>{r.dur}</span>
            </div>
          ))}
          <div className="px-1 pt-1 font-mono text-[10.5px] text-ink-4">+ {commas(TOTAL - EVENT_ROWS.length)} more</div>
        </Reveal>
        <Reveal show={grouped} className="grid gap-2.5 self-center px-1 [grid-area:1/1]">
          {GROUPED.map((g) => (
            <Meter
              key={g.key}
              label={<span className="font-mono text-ink-2">{g.parts.join(' · ')}</span>}
              value={g.rate * 100}
              max={100}
              thresholds={{ warn: 5, bad: 20 }}
              format={(v) => `${pct(v / 100)} slow`}
            />
          ))}
        </Reveal>
      </div>
    </Panel>
  );
}

function WhatYouKeep() {
  return (
    <Figure title="What you keep decides what you can ask" steps={keepSteps}>
      {(step) => (
        <div className="mx-auto grid max-w-[860px] items-center gap-4 lg:grid-cols-[minmax(0,0.9fr)_64px_minmax(0,1.2fr)] lg:gap-3">
          <EventCard step={step} />
          <div className="hidden h-full lg:flex">
            <Arrow dir="right" flow={step === 1 || step === 4} active={step >= 1} />
          </div>
          <Arrow dir="down" flow={step === 1 || step === 4} active={step >= 1} className="mx-auto lg:hidden" />
          <div className="grid gap-3">
            <MonitoringBox step={step} />
            <EventsBox step={step} />
          </div>
        </div>
      )}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 2: find the slow customers                                    */
/* ------------------------------------------------------------------ */

const DIM_LABEL: Record<Dim, string> = { region: 'region', version: 'app version', device: 'device' };

function hintFor(dims: Set<Dim>): React.ReactNode {
  const r = dims.has('region');
  const v = dims.has('version');
  const d = dims.has('device');
  if (r && v)
    return (
      <>
        Found it: <b>v5.2 in eu-west</b>{d ? ', on every device' : ''}. It is only 3% of traffic, so the total stayed
        under the alert line, but 80% of those checkouts are slow.
      </>
    );
  if (r && d) return <>eu-west is worse on both devices, so device isn’t it. What else do those customers share?</>;
  if (v && d) return <>v5.2 is worse on both devices, so device isn’t it. Where are those customers?</>;
  if (r)
    return (
      <>
        eu-west stands out at 8.7%, yet 91% of European checkouts are fine. Something narrower is going on. Add another
        attribute.
      </>
    );
  if (v) return <>Version 5.2 is slow a quarter of the time, but most of its checkouts are fine. Keep slicing.</>;
  if (d) return <>iOS and Android look exactly alike. Not every attribute matters: try another one.</>;
  return (
    <>
      All checkouts together: 3.5% slow, under the 5% alert line. Nothing looks wrong. Pick an attribute to group by.
    </>
  );
}

function FindTheSlowCustomers() {
  const [dims, setDims] = useState<Set<Dim>>(new Set());
  const order: Dim[] = ['region', 'version', 'device'];
  const active = order.filter((d) => dims.has(d));
  const rows = groupBy(active);
  const shown = rows.slice(0, 6);
  const rest = rows.length - shown.length;
  const toggle = (d: Dim) =>
    setDims((prev) => {
      const next = new Set(prev);
      if (next.has(d)) next.delete(d);
      else next.add(d);
      return next;
    });

  return (
    <Figure
      title="Find the slow customers"
      kind="play"
      onReset={() => setDims(new Set())}
      controls={
        <Controls>
          <span className="text-[13px] font-medium text-ink-2">Group by:</span>
          {order.map((d) => (
            <Toggle key={d} label={DIM_LABEL[d]} checked={dims.has(d)} onChange={() => toggle(d)} />
          ))}
        </Controls>
      }
    >
      <div className="mx-auto max-w-[640px]">
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <div className="text-[13px] font-medium text-ink-2">Checkouts slower than 3 s, last hour</div>
          <div className="font-mono text-[11.5px] text-ink-3">
            {commas(TOTAL)} checkouts · {rows.length} {rows.length === 1 ? 'group' : 'groups'}
          </div>
        </div>
        <div className="grid min-h-[300px] content-start gap-3.5">
          {shown.map((g) => (
            <motion.div key={g.key} layout="position" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}>
              <Meter
                label={
                  <span className="font-mono">
                    <span className="text-ink-2">{g.parts.length ? g.parts.join(' · ') : 'all checkouts'}</span>
                    <span className="text-ink-4"> · {pct(g.share)} of traffic</span>
                  </span>
                }
                value={g.rate * 100}
                max={100}
                thresholds={{ warn: 5, bad: 20 }}
                format={(v) => `${pct(v / 100)} slow`}
              />
            </motion.div>
          ))}
          {rest > 0 && (
            <div className="font-mono text-[11.5px] text-ink-4">
              + {rest} more {rest === 1 ? 'group' : 'groups'}, none above {pct(rows[shown.length].rate)} slow
            </div>
          )}
        </div>
        <SceneLabel className="min-h-[3em] !text-[13.5px]">{hintFor(dims)}</SceneLabel>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Code                                                                */
/* ------------------------------------------------------------------ */

const EVENT_JSON = `{
  "timestamp": "2026-03-14T09:21:07.412Z",
  "service": "checkout",
  "route": "POST /checkout",
  "duration_ms": 8412,
  "status": 200,
  "region": "eu-west",
  "app_version": "5.2.0",
  "device": "android",
  "user_id": "u_81723",
  "payment_method": "card",
  "trace_id": "4bf92f3577b34da6a3ce929d0e0e4736"
}`;

const QUERY_SQL = `-- Which groups of customers have the most slow checkouts?
SELECT region, app_version,
       COUNT(*) AS checkouts,
       AVG(CASE WHEN duration_ms > 3000 THEN 1.0 ELSE 0 END) AS slow_share
FROM checkout_events
WHERE timestamp > NOW() - INTERVAL '1 hour'
GROUP BY region, app_version
ORDER BY slow_share DESC
LIMIT 5;`;

/* ------------------------------------------------------------------ */
/* The lesson                                                          */
/* ------------------------------------------------------------------ */

export default function MonitoringVsObservability() {
  return (
    <>
      <Lead>
        Every chart on your dashboard is green, and customers are still complaining. That gap, between the questions you
        prepared for and the ones production actually throws at you, is what observability is about.
      </Lead>

      <h2>Monitoring answers the questions you predicted</h2>
      <p>
        <b>Monitoring</b> is the practice you probably already know. You pick a few numbers that describe your system’s
        health, collect them all the time, draw them on dashboards and set an alert when one crosses a line. Error rate
        above 1%? Disk more than 90% full? Page someone.
      </p>
      <p>
        That works well for failures you can see coming. You know the question in advance; you just don’t know when the
        answer will change. Engineers call these <i>known unknowns</i>.
      </p>
      <p>
        The catch is in how monitoring stores data. To stay cheap, it boils every request down to a few numbers chosen up
        front and throws the rest away. Watch what happens to one checkout.
      </p>

      <WhatYouKeep />

      <p>
        Nothing went wrong with the monitoring there. It did exactly what it was built to do. It simply had no way to
        answer a question nobody had thought to ask.
      </p>

      <h2>The problems nobody predicted</h2>
      <p>
        Real outages are rarely the ones you wrote alerts for. A new app version ships and checkout breaks for some
        customers but not others. Nobody built a chart for “version 5.2 users in one region”, because nobody knew that
        question would matter. These are <i>unknown unknowns</i>.
      </p>
      <p>
        <b>Observability</b> is the ability to answer questions like that from the data your system already sends out,
        without shipping new code to collect more. In practice it means recording what each request did, along with
        plenty of{' '}
        <Term def="Key–value details attached to an event or span, such as region=eu-west or app_version=5.2.0. Also called tags, fields or dimensions.">
          attributes
        </Term>
        , so you can slice the data any way you like after the fact.
      </p>
      <p>
        Try it. Customers say checkout hangs, but the total looks fine. Group the last hour of checkouts by different
        attributes until the problem shows itself.
      </p>

      <FindTheSlowCustomers />

      <p>
        Notice that no single attribute was enough. Europe looked a bit worse and version 5.2 looked a bit worse, but
        only the combination showed the real problem: a group too small to push the total over the alert line, in which
        four out of five checkouts were slow. A dashboard built in advance would almost never have that exact chart.
      </p>
      <p>
        Under the hood, the playground ran a query like this one over stored events: one event per checkout, with every
        detail attached.
      </p>

      <CodeTabs
        tabs={[
          { label: 'one checkout, as an event', lang: 'json', code: EVENT_JSON, highlight: [5, 7, 8, 9] },
          { label: 'the question, as a query', lang: 'sql', code: QUERY_SQL, highlight: [2, 7] },
        ]}
      />

      <Analogy title="A smoke alarm and a security camera">
        A smoke alarm is monitoring: it watches for one thing you predicted and screams when it happens. Camera footage is
        observability: when something odd happens that no alarm was built for, you can rewind and look at whatever you
        need to.
      </Analogy>

      <h2>So which one do you need?</h2>
      <p>
        Both. They are not rivals: monitoring is one of the things you do with observable data. A few well-chosen numbers
        on a dashboard tell you quickly <i>that</i> something is wrong. Rich, sliceable data tells you <i>who</i> is
        affected, <i>where</i> and <i>why</i>.
      </p>

      <Table
        head={['', 'Monitoring', 'Observability']}
        rows={[
          ['Answers', 'Questions you predicted: “Is the error rate above 1%?”', 'New questions: “Which customers are slow, and what do they share?”'],
          ['You choose the question', 'Before: when you build the dashboard', 'After: while you investigate'],
          ['Keeps', 'A few numbers, added up as data arrives', 'Detailed events with many attributes'],
          ['Best at', 'Spotting known failure modes fast', 'Explaining failures nobody saw coming'],
          ['Looks like', 'Dashboards and alerts', 'Queries, breakdowns, traces'],
        ]}
        highlightCol={2}
      />

      <Warning title="Buying tools doesn’t make a system observable">
        You can collect logs, metrics and traces and still be stuck. If they lack the attributes you need, or can’t be
        connected to each other, a new question still means a new deploy. The test is simple: when something unexpected
        breaks, can you find out who is affected, and why, without changing any code?
      </Warning>

      <InProduction title="How teams get there">
        Most teams start with monitoring and add context step by step: structured logs that carry request details, then
        traces that follow each request across services, then a habit of attaching business attributes like plan, tenant
        or app version. Each step makes one more class of question answerable without a deploy.
      </InProduction>

      <Deeper title="Where does the word “observability” come from?">
        <p>
          From control theory. In 1960 the engineer Rudolf Kálmán called a system <i>observable</i> if you can work out
          its internal state just by measuring its outputs. Software borrowed the idea: your service is observable if its
          outputs (its telemetry) let you work out what is going on inside it.
        </p>
        <p>
          That framing explains why the attributes matter so much. A counter that says “1,671 slow checkouts” is an
          output, but it can’t tell apart states that matter, such as “slow in one region” and “slow everywhere”. An
          event that records the region, the version and the device can.
        </p>
      </Deeper>

      <Quiz
        question="Your alerts are quiet and every dashboard is green, but a few customers say checkout fails on their phones. What do you need to find out why?"
        options={[
          'A lower alert threshold on the overall error rate',
          'Per-request data with attributes like app version, device and region, that you can group and filter now',
          'A new dashboard panel, then wait for it to happen again',
          'More servers, in case it is a capacity problem',
        ]}
        answer={1}
        explain="Nobody predicted this question, so no existing chart answers it. You need detailed data you can slice after the fact, to find what the failing customers have in common."
      />

      <Takeaways
        items={[
          <>
            <b>Monitoring</b> checks numbers you chose in advance: great for failures you predicted.
          </>,
          <>
            <b>Observability</b> lets you ask <b>new</b> questions about failures you didn’t predict, from data your
            system already sends, without new code.
          </>,
          <>
            It depends on <b>context</b>: keep attributes like region, version and user on every event, so you can
            slice by any of them later.
          </>,
        ]}
      />
    </>
  );
}
