import React from 'react';
import { motion } from 'framer-motion';
import { CalendarDays, Rocket, Target, Wrench } from 'lucide-react';
import { Chip, Figure, Node, Token } from '../../../learn';
import { BudgetBar, budgetTone, type Spend } from '../shared';

const BUDGET = 43.2; // minutes: 0.1% of 30 days

const steps = [
  <>
    A <b>99.9% SLO</b> allows 0.1% failure: about <b>43 minutes</b> a month. That allowance is your <b>error budget</b>.
  </>,
  <>
    Day 6: a release ships with a bug and is rolled back. It cost <b>5 minutes</b>. Worth it: keep shipping.
  </>,
  <>
    Day 13: an outage burns <b>18 minutes</b>. Under half the budget is left, so the team ships more carefully.
  </>,
  <>
    Day 21: a bad deploy takes 16 more. With 4 minutes left, <b>releases pause</b> and reliability work comes first.
  </>,
  <>
    A new 30-day window, a full budget. The team <b>ships again</b>, on sturdier ground than before.
  </>,
];

const SPENDS: Spend[] = [
  { key: 'release', minutes: 5, label: '−5m' },
  { key: 'outage', minutes: 18, label: '−18m' },
  { key: 'deploy', minutes: 16, label: '−16m' },
];

const FRAMES = [
  { day: 1, spent: 0, release: 'v2.4' },
  { day: 6, spent: 1, release: 'v2.5' },
  { day: 13, spent: 2, release: 'v2.6' },
  { day: 21, spent: 3, release: null },
  { day: 1, spent: 0, release: 'v2.7' },
] as const;

const TEXT = { ok: 'text-ok', warn: 'text-warn', bad: 'text-bad' } as const;

export function Hero() {
  return (
    <Figure variant="hero" steps={steps} autoplay loop>
      {(step) => {
        const f = FRAMES[step];
        const spent = SPENDS.slice(0, f.spent);
        const left = BUDGET - spent.reduce((a, s) => a + s.minutes, 0);
        const tone = budgetTone(left / BUDGET);
        const shipping = f.release !== null;
        return (
          <div className="mx-auto flex w-full max-w-[540px] flex-col gap-6 sm:gap-7">
            <div className="flex flex-wrap items-center gap-2">
              <Chip tone="accent" icon={Target}>
                SLO 99.9%
              </Chip>
              <Chip icon={CalendarDays}>
                <motion.span key={`${step}-${f.day}`} initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }}>
                  day {f.day} of 30
                </motion.span>
              </Chip>
              {step === 4 && (
                <Chip tone="ok" solid>
                  new window
                </Chip>
              )}
            </div>

            <div>
              <div className="mb-2.5 flex items-end justify-between gap-4">
                <div className="eyebrow text-ink-3">Error budget</div>
                <div className="tabular text-right leading-none">
                  <span className={`text-[34px] font-semibold tracking-[-0.03em] transition-colors duration-500 sm:text-[40px] ${TEXT[tone]}`}>
                    {Math.round(left)}
                  </span>
                  <span className="ml-1.5 text-[14px] font-medium text-ink-3">of 43 min left</span>
                </div>
              </div>
              <BudgetBar total={BUDGET} spent={spent} height={40} showLabels />
            </div>

            <div className="grid grid-cols-2 gap-3 sm:gap-4">
              <Node
                icon={Rocket}
                label="Ship features"
                sub={!shipping ? 'paused' : tone === 'ok' ? 'shipping' : 'shipping carefully'}
                active={shipping}
                dim={!shipping}
                status={shipping ? (tone === 'ok' ? 'ok' : 'warn') : 'idle'}
                slot={
                  shipping ? (
                    <Token key={f.release} tone="accent">
                      {f.release}
                    </Token>
                  ) : undefined
                }
              />
              <Node
                icon={Wrench}
                label="Reliability work"
                sub={shipping ? 'as needed' : 'top priority'}
                tone={shipping ? 'neutral' : 'warn'}
                active={!shipping}
                dim={shipping}
                status={shipping ? 'idle' : 'warn'}
              />
            </div>
          </div>
        );
      }}
    </Figure>
  );
}
