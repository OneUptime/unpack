import React from 'react';
import { motion } from 'framer-motion';
import {
  BellRing,
  ChevronRight,
  Crown,
  Database,
  FlaskConical,
  Megaphone,
  RotateCcw,
  Rocket,
  Server,
  ShoppingCart,
  Smartphone,
  Users,
  Wrench,
} from 'lucide-react';
import {
  Arrow,
  Chip,
  CodeCard,
  Col,
  Figure,
  LineChart,
  Node,
  Row,
  SceneNote,
  Token,
  Waterfall,
} from '../../../learn';
import { BudgetBar, Ruler } from '../shared';

const steps = [
  <>
    Nothing is <b>100% reliable</b>: disks fail, networks drop, deploys ship bugs. Past a point users can’t even tell, because
    their own phone and Wi-Fi fail more often than you do.
  </>,
  <>
    So SRE starts from the user. Pick what they feel, like checkout requests that succeed in under 300 ms. The share of good
    ones is your <b>SLI</b>.
  </>,
  <>
    Set a target for it over a window: <b>99.9% over 30 days</b>. That’s your <b>SLO</b>: reliable enough to keep users happy,
    and no more.
  </>,
  <>
    The 0.1% you don’t promise is your <b>error budget</b>: about 43 minutes a month. Spend it on shipping features,
    experiments and migrations.
  </>,
  <>
    Watch how fast you spend it. A <b>burn-rate alert</b> pages someone when you’re on pace to use a month of budget in about
    two days.
  </>,
  <>
    When it fires, respond calmly: one <b>incident commander</b>, clear roles, and <b>mitigate first</b>. Roll back now, find
    the root cause later.
  </>,
  <>
    Afterwards, write a <b>blameless postmortem</b>: what made the failure possible, and which fixes stop it next time. Then
    the loop starts again.
  </>,
];

const LOOP = ['SLI', 'SLO', 'Error budget', 'Burn-rate alert', 'Incident', 'Postmortem'];

function LoopStrip({ step }: { step: number }) {
  // Step 0 is the "why"; steps 1–6 walk the loop.
  const current = step - 1;
  return (
    <div className="flex flex-wrap items-center justify-center gap-x-1 gap-y-2">
      {LOOP.map((name, i) => (
        <React.Fragment key={name}>
          <motion.span
            initial={false}
            animate={{ opacity: current < 0 ? 0.45 : i <= current ? 1 : 0.4 }}
            className={[
              'rounded-full px-2.5 py-1 font-mono text-[11px] font-medium leading-none transition-colors duration-300',
              i === current ? 'bg-accent text-on-accent shadow-sm' : 'border border-line-2 bg-surface text-ink-2',
            ].join(' ')}
          >
            {name}
          </motion.span>
          {i < LOOP.length - 1 ? (
            <ChevronRight className="size-3.5 text-ink-4" />
          ) : (
            <RotateCcw className={`ml-1 size-3.5 transition-colors ${current === LOOP.length - 1 ? 'text-accent' : 'text-ink-4'}`} />
          )}
        </React.Fragment>
      ))}
    </div>
  );
}

function NoHundred() {
  return (
    <Col gap={6}>
      <Row gap={4}>
        <Node icon={Smartphone} label="Your user" sub="phone + Wi-Fi: ~99%" />
        <Arrow label="the internet" flow />
        <Node icon={Server} label="Your service" sub="99.99% or 99.999%?" active />
      </Row>
      <SceneNote>
        Through a connection that drops 1 in 100 times, nobody can feel your last nine. You would still pay a lot to build it.
      </SceneNote>
    </Col>
  );
}

const REQUESTS: { label: string; tone: 'ok' | 'warn' | 'bad' }[] = [
  { label: '200 · 82 ms', tone: 'ok' },
  { label: '200 · 140 ms', tone: 'ok' },
  { label: '503', tone: 'bad' },
  { label: '200 · 95 ms', tone: 'ok' },
  { label: '200 · 2.1 s', tone: 'warn' },
  { label: '200 · 120 ms', tone: 'ok' },
];

function Sli() {
  return (
    <Col gap={5}>
      <Row gap={4}>
        <Node icon={Users} label="Users" sub="checking out" />
        <Arrow label="requests" flow active />
        <Node icon={ShoppingCart} label="Checkout" sub="your service" />
      </Row>
      <div className="flex max-w-[460px] flex-wrap justify-center gap-1.5">
        {REQUESTS.map((r, i) => (
          <motion.span key={r.label} initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }}>
            <Chip tone={r.tone}>{r.label}</Chip>
          </motion.span>
        ))}
      </div>
      <div className="flex items-center gap-3 rounded-2xl border border-line-2 bg-surface px-4 py-3 shadow-sm">
        <span className="font-mono text-[13px] font-semibold text-ink">SLI =</span>
        <span className="flex flex-col items-center font-mono text-[12px] leading-tight">
          <span className="border-b border-line-3 px-1 pb-1 text-ok">good requests</span>
          <span className="px-1 pt-1 text-ink-2">valid requests</span>
        </span>
        <span className="font-mono text-[13px] text-ink-3">=</span>
        <span className="tabular text-[22px] font-semibold tracking-[-0.02em] text-ink">99.95%</span>
      </div>
    </Col>
  );
}

function Slo() {
  return (
    <div className="w-full max-w-[520px]">
      <div className="mb-1 flex justify-center">
        <Chip tone="accent">measured over the last 30 days</Chip>
      </div>
      <Ruler
        min={99}
        max={100}
        ticks={[99, 99.5, 100]}
        format={(v) => `${v}%`}
        marks={[
          { key: 'slo', value: 99.9, label: 'SLO 99.9%', sub: 'the target', tone: 'accent', kind: 'line' },
          { key: 'sli', value: 99.95, label: 'SLI 99.95%', sub: 'measured: on target', tone: 'ok', kind: 'dot' },
        ]}
      />
    </div>
  );
}

function Budget() {
  const uses = [
    { icon: Rocket, label: 'releases' },
    { icon: FlaskConical, label: 'experiments' },
    { icon: Database, label: 'migrations' },
  ];
  return (
    <div className="w-full max-w-[520px]">
      <div className="mb-2.5 flex items-end justify-between gap-4">
        <div className="eyebrow text-ink-3">Error budget · 30 days</div>
        <div className="tabular leading-none">
          <span className="text-[30px] font-semibold tracking-[-0.03em] text-ok">35</span>
          <span className="ml-1.5 text-[13px] font-medium text-ink-3">of 43 min left</span>
        </div>
      </div>
      <BudgetBar
        total={43.2}
        spent={[
          { key: 'release', minutes: 5, label: 'release' },
          { key: 'migration', minutes: 3, label: '' },
        ]}
        height={36}
      />
      <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
        <span className="text-[12.5px] text-ink-3">Spend it on</span>
        {uses.map((u) => (
          <Chip key={u.label} icon={u.icon} tone="accent">
            {u.label}
          </Chip>
        ))}
      </div>
    </div>
  );
}

const BURN = [1, 0.8, 1.1, 0.9, 1.2, 1, 0.9, 1.1, 1, 16, 19, 18, 20, 18.5, 19.5];

function Alert() {
  return (
    <Row gap={6}>
      <div className="w-full max-w-[340px] rounded-2xl border border-line-2 bg-surface p-4 shadow-sm">
        <div className="mb-3 font-mono text-[11px] text-ink-3">burn rate, last hour</div>
        <LineChart
          height={130}
          series={[{ key: 'burn', points: BURN, tone: 'bad', area: true }]}
          yMax={24}
          yTicks={[0, 14.4]}
          yFormat={(v) => `${v}×`}
          threshold={{ value: 14.4, label: 'page', tone: 'bad' }}
          legend={false}
        />
      </div>
      <Arrow flow tone="bad" />
      <Node icon={BellRing} label="On-call" sub="paged in minutes" tone="bad" active slot={<Token tone="bad">page</Token>} />
    </Row>
  );
}

function Incident() {
  const roles = [
    { icon: Crown, label: 'Commander' },
    { icon: Wrench, label: 'Operations' },
    { icon: Megaphone, label: 'Comms' },
  ];
  return (
    <div className="w-full max-w-[560px]">
      <div className="mb-5 flex flex-wrap justify-center gap-2">
        {roles.map((r) => (
          <Chip key={r.label} icon={r.icon} tone="accent">
            {r.label}
          </Chip>
        ))}
      </div>
      <Waterfall
        total={60}
        unit=" min"
        ticks={3}
        labelWidth="36%"
        format={(v) => `${v} min`}
        spans={[
          { key: 'impact', label: 'Users affected', start: 0, end: 18, tone: 'bad' },
          { key: 'detect', label: 'Alert fires', start: 0, end: 4, tone: 'info' },
          { key: 'ack', label: 'Acknowledged', start: 4, end: 7, tone: 'info' },
          { key: 'mitigate', label: 'Roll back', start: 7, end: 18, tone: 'ok', state: 'active' },
          { key: 'fix', label: 'Root-cause fix', start: 18, end: 60, tone: 'neutral', state: 'ghost', note: 'later, calmly' },
        ]}
      />
    </div>
  );
}

const POSTMORTEM = `# Checkout outage (blameless)
Impact: 30% of checkouts, 18 min
Contributing factors:
  - config hit every server at once
  - no test for currency codes
Action items:
  [P1] canary config   owner: Lee
  [P1] currency test   owner: Ana`;

function Postmortem() {
  return (
    <Row gap={6}>
      <div className="w-full max-w-[380px]">
        <CodeCard title="postmortem.md" code={POSTMORTEM} highlight={[4, 5, 7, 8]} />
      </div>
      <Arrow label="fixes" flow active />
      <Node icon={Server} label="Your service" sub="harder to break" status="ok" active />
    </Row>
  );
}

export function Overview() {
  return (
    <Figure title="SRE in 60 seconds" steps={steps}>
      {(step) => (
        <div className="flex flex-col gap-8">
          <LoopStrip step={step} />
          <div className="flex min-h-[320px] items-center justify-center">
            {step === 0 ? (
              <NoHundred />
            ) : step === 1 ? (
              <Sli />
            ) : step === 2 ? (
              <Slo />
            ) : step === 3 ? (
              <Budget />
            ) : step === 4 ? (
              <Alert />
            ) : step === 5 ? (
              <Incident />
            ) : (
              <Postmortem />
            )}
          </div>
        </div>
      )}
    </Figure>
  );
}
