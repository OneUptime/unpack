import React from 'react';
import { CreditCard, Globe, ShoppingCart } from 'lucide-react';
import { Arrow, Figure, Node, Row, Token, Waterfall, type WaterfallSpan } from '../../../learn';

const steps = [
  <>
    A request reaches <b>frontend</b>. OpenTelemetry starts a new <b>trace</b> and opens its first <b>span</b>: a timed
    record of one piece of work.
  </>,
  <>
    frontend calls <b>checkout</b> and passes the <b>trace ID</b> along in a header, so checkout’s span joins the same
    trace.
  </>,
  <>
    checkout calls <b>payments</b>. Every span remembers its parent, so together the spans form a tree.
  </>,
  <>
    The spans close and assemble into one <b>trace</b>: the whole request, end to end. Most of the time went to payments.
  </>,
];

const SERVICES = [
  { key: 'frontend', icon: Globe },
  { key: 'checkout', icon: ShoppingCart },
  { key: 'payments', icon: CreditCard },
];

/** Final timings in ms. Each span appears at the step its service is called. */
const SPANS = [
  { key: 'frontend', start: 0, end: 420, depth: 0, from: 0 },
  { key: 'checkout', start: 40, end: 380, depth: 1, from: 1 },
  { key: 'payments', start: 110, end: 330, depth: 2, from: 2 },
];

/** While the request is in flight, open spans stretch to “now”. */
const NOW = [70, 180, 300];
const LAST = 3;

function spansAt(step: number): WaterfallSpan[] {
  const done = step >= LAST;
  return SPANS.filter((s) => s.from <= step).map((s) => ({
    key: s.key,
    label: s.key,
    start: s.start,
    end: done ? s.end : NOW[step],
    depth: s.depth,
    state: done ? (s.key === 'payments' ? 'active' : 'normal') : s.from === step ? 'active' : 'normal',
    note: done ? undefined : 'running…',
  }));
}

export function Hero() {
  return (
    <Figure variant="hero" steps={steps} autoplay loop>
      {(step) => {
        const count = Math.min(step + 1, SPANS.length);
        return (
          <div className="mx-auto flex w-full max-w-[540px] flex-col gap-7 pt-3">
            <Row stack={false} gap={2}>
              {SERVICES.map((s, i) => (
                <React.Fragment key={s.key}>
                  {i > 0 && <Arrow flow={step === i} active={step >= i} />}
                  <Node
                    icon={s.icon}
                    label={s.key}
                    size="sm"
                    stacked
                    active={step === i || (step === LAST && s.key === 'payments')}
                    slot={step === i ? <Token layoutId="otel-hero-trace">trace 4bf9…</Token> : undefined}
                  />
                </React.Fragment>
              ))}
            </Row>

            <div className="rounded-2xl border border-line-2 bg-surface px-3 pb-2 pt-2.5 shadow-sm sm:px-4">
              <div className="mb-1 flex h-7 items-center gap-2">
                <span className="eyebrow !text-[10.5px] text-ink-3">Trace</span>
                {step === LAST ? (
                  <Token layoutId="otel-hero-trace">4bf92f35…0e4736</Token>
                ) : (
                  <span className="font-mono text-[11px] text-ink-4">recording…</span>
                )}
                <span className="tabular ml-auto font-mono text-[11px] text-ink-3">
                  {count} span{count === 1 ? '' : 's'}
                </span>
              </div>
              <div className="min-h-[120px]">
                <Waterfall spans={spansAt(step)} total={420} ticks={3} labelWidth="34%" />
              </div>
            </div>
          </div>
        );
      }}
    </Figure>
  );
}
