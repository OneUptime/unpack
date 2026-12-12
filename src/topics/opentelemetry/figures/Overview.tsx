import React from 'react';
import {
  Activity,
  Box,
  Cloud,
  Code2,
  CreditCard,
  Database,
  Globe,
  ScrollText,
  ShoppingCart,
  Waypoints,
  Workflow,
  Wrench,
} from 'lucide-react';
import { Arrow, Brick, Chip, Col, Figure, Group, Node, Row } from '../../../learn';

const steps = [
  <>
    To see inside production, each service runs a monitoring <b>agent</b>. Every vendor used to ship its own agent, for
    each language, sending data in its own format.
  </>,
  <>
    Want to switch vendors, or try a second one? You <b>rewrite the instrumentation in every service</b>. So most teams
    stayed locked in.
  </>,
  <>
    OpenTelemetry replaces all of that with <b>one open standard</b>. Your code calls its <b>API</b>, and the{' '}
    <b>SDK</b> for your language does the recording.
  </>,
  <>
    The SDK produces three kinds of telemetry, called <b>signals</b>, in one shared shape: <b>traces</b>,{' '}
    <b>metrics</b> and <b>logs</b>.
  </>,
  <>
    Every service sends them in one open wire format, <b>OTLP</b> (the OpenTelemetry Protocol), which most backends now
    accept directly.
  </>,
  <>
    An optional <b>Collector</b> sits in the middle. It receives the data, batches it, scrubs what shouldn’t leave, and
    forwards it.
  </>,
  <>
    Instrument once, <b>send anywhere</b>. Switching or adding a backend is a change to the Collector’s config, not to
    your code.
  </>,
];

const SERVICES = [
  { key: 'frontend', icon: Globe, lang: 'Node.js' },
  { key: 'checkout', icon: ShoppingCart, lang: 'Python' },
  { key: 'payments', icon: CreditCard, lang: 'Java' },
];

const SIGNALS = [
  { key: 'traces', icon: Waypoints, meta: 'a request’s path' },
  { key: 'metrics', icon: Activity, meta: 'numbers over time' },
  { key: 'logs', icon: ScrollText, meta: 'detailed events' },
];

/* Steps 1–2: one proprietary agent per vendor, per language */
function Before({ step }: { step: number }) {
  const switching = step === 1;
  return (
    <Row gap={4}>
      <Col gap={3} align="stretch" className="w-full max-w-[240px]">
        {SERVICES.map((s) => (
          <Node key={s.key} layoutId={`ov-${s.key}`} icon={s.icon} label={s.key} sub={s.lang} size="sm">
            {switching ? (
              <Chip tone="bad" icon={Wrench}>
                rewrite for Vendor B
              </Chip>
            ) : (
              <Chip>Vendor A agent</Chip>
            )}
          </Node>
        ))}
      </Col>
      <Arrow label="Vendor A’s format" flow={!switching} active={!switching} />
      <Col gap={4} align="stretch" className="w-full max-w-[220px]">
        <Node
          layoutId="ov-vendor-a"
          icon={Cloud}
          label="Vendor A"
          sub="your current tool"
          status="ok"
          active={!switching}
        />
        <Node
          layoutId="ov-vendor-b"
          icon={Cloud}
          label="Vendor B"
          sub={switching ? 'needs its own agents' : 'a better fit?'}
          tone={switching ? 'warn' : 'neutral'}
          active={switching}
          ghost={!switching}
        />
      </Col>
    </Row>
  );
}

/* Steps 3–4: inside one service */
function InsideService({ step }: { step: number }) {
  const signals = step >= 3;
  return (
    <Row gap={4}>
      <Group label="checkout service" icon={Box} dashed={false} className="w-full max-w-[290px]">
        <Col gap={1} align="stretch">
          <Brick icon={Code2} label="your code" meta="Python" />
          <Brick label="OpenTelemetry API" meta="interfaces" state={step === 2 ? 'active' : 'normal'} />
          <Brick label="OpenTelemetry SDK" meta="the engine" state={step === 2 ? 'active' : 'normal'} />
        </Col>
      </Group>
      <Arrow label="produces" flow={signals} active={signals} />
      <Col gap={2} align="stretch" className="w-full max-w-[250px]">
        {SIGNALS.map((s, i) => (
          <Brick
            key={s.key}
            icon={s.icon}
            label={s.key}
            meta={s.meta}
            state={signals ? 'active' : 'ghost'}
            delay={signals ? i * 0.12 : 0}
          />
        ))}
      </Col>
    </Row>
  );
}

/* Steps 5–7: OTLP, the Collector, any backend */
function Flow({ step }: { step: number }) {
  const collector = step >= 5;
  const fanout = step >= 6;
  return (
    <Row gap={3}>
      <Col gap={3} align="stretch" className="w-full max-w-[200px]">
        {SERVICES.map((s) => (
          <Node key={s.key} layoutId={`ov-${s.key}`} icon={s.icon} label={s.key} sub={s.lang} size="sm">
            <Chip tone="accent">OTel SDK</Chip>
          </Node>
        ))}
      </Col>
      <Arrow label="OTLP" flow active={step === 4} />
      {collector && (
        <>
          <Node layoutId="ov-collector" icon={Workflow} label="Collector" sub="optional" stacked active={step === 5} />
          <Arrow label="OTLP" flow active={fanout} />
        </>
      )}
      <Col gap={3} align="stretch" className="w-full max-w-[210px]">
        <Node
          layoutId="ov-vendor-a"
          icon={Cloud}
          label="Vendor A"
          sub="SaaS"
          status="ok"
          active={step === 4 || fanout}
        />
        <Node
          layoutId="ov-vendor-b"
          icon={Cloud}
          label="Vendor B"
          sub="SaaS"
          status={fanout ? 'ok' : undefined}
          active={fanout}
          dim={!fanout}
        />
        <Node
          icon={Database}
          label="Open source"
          sub="Jaeger, Prometheus"
          status={fanout ? 'ok' : undefined}
          active={fanout}
          dim={!fanout}
        />
      </Col>
    </Row>
  );
}

export function Overview() {
  return (
    <Figure title="OpenTelemetry in 60 seconds" steps={steps}>
      {(step) => (
        <div className="flex min-h-[360px] items-center justify-center">
          {step <= 1 ? <Before step={step} /> : step <= 3 ? <InsideService step={step} /> : <Flow step={step} />}
        </div>
      )}
    </Figure>
  );
}
