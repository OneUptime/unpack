import React from 'react';
import { Cog, HardDrive, ListTree, MemoryStick, Route } from 'lucide-react';
import { Arrow, Cells, Chip, CodeCard, Col, Figure, Group, KV, Node, Token } from '../../../learn';

const SQL = `SELECT name
FROM users
WHERE id = 42;`;

const steps = [
  <>
    Your query arrives as plain text. The <b>parser</b> checks the grammar and turns it into a tree Postgres understands.
  </>,
  <>
    The <b>planner</b> weighs the ways to run it, like reading every row or using an index, and picks the cheapest.
  </>,
  <>
    The <b>executor</b> runs the plan and asks <b>shared buffers</b>, Postgres’s page cache in memory, for each page it needs.
  </>,
  <>
    A page that isn’t cached must come from <b>disk</b> first, roughly a hundred times slower than a cache hit.
  </>,
  <>
    The matching <b>row</b> goes back to your app. That page now stays cached, so next time it’s all memory.
  </>,
];

/** Pages held in shared buffers. The query needs page 1 (cached) and page 3 (not cached yet). */
function bufferCells(step: number) {
  return Array.from({ length: 8 }, (_, i) => {
    const cachedFromStart = i !== 3 && i !== 5 && i !== 7;
    if (i === 1 && step === 2) return { key: `b${i}`, active: true };
    if (i === 3) {
      if (step === 3) return { key: `b${i}`, active: true };
      if (step === 4) return { key: `b${i}` };
      return { key: `b${i}`, empty: true };
    }
    return cachedFromStart ? { key: `b${i}` } : { key: `b${i}`, empty: true };
  });
}

export function Hero() {
  return (
    <Figure variant="hero" steps={steps} autoplay loop>
      {(step) => {
        const back = step === 4;
        return (
          <div className="grid items-center gap-3 sm:grid-cols-[minmax(0,1fr)_40px_minmax(0,1fr)_40px_minmax(0,1fr)] sm:gap-2">
            {/* The client: a query goes out, a row comes back */}
            <div className="min-w-0">
              <CodeCard
                title="your app"
                lang="sql"
                code={SQL}
                highlight={step === 0 ? [1, 2, 3] : []}
                dim={back ? [1, 2, 3] : []}
              />
              <div className="relative mt-3">
                {back && (
                  <span className="pointer-events-none absolute -top-1 left-1/2 z-10 -translate-x-1/2 -translate-y-1/2">
                    <Token layoutId="pg-hero-token">1 row</Token>
                  </span>
                )}
                {back ? (
                  <KV rows={[['name', 'Ada']]} highlight={[0]} />
                ) : (
                  <div className="rounded-xl border border-dashed border-line-2 px-3 py-1.5 font-mono text-[12px] text-ink-4">
                    result
                  </div>
                )}
              </div>
            </div>

            <div className="hidden h-full sm:flex">
              <Arrow dir={back ? 'left' : 'right'} label={back ? 'row' : 'SQL'} flow={step === 0 || back} active />
            </div>
            <Arrow dir={back ? 'up' : 'down'} label={back ? 'row' : 'SQL'} flow={step === 0 || back} active className="mx-auto sm:hidden" />

            {/* Inside the backend process: three stages */}
            <Col gap={1} align="stretch">
              <Node
                icon={ListTree}
                label="Parser"
                sub="text → tree"
                size="sm"
                active={step === 0}
                slot={step === 0 ? <Token layoutId="pg-hero-token">SQL</Token> : undefined}
              />
              <Arrow length={18} active={step >= 1} flow={step === 1} />
              <Node
                icon={Route}
                label="Planner"
                sub="picks a plan"
                size="sm"
                active={step === 1}
                slot={step === 1 ? <Token layoutId="pg-hero-token">tree</Token> : undefined}
              />
              <Arrow length={18} active={step >= 2} flow={step === 2} />
              <Node
                icon={Cog}
                label="Executor"
                sub="runs the plan"
                size="sm"
                active={step === 2 || step === 3}
                slot={step === 2 || step === 3 ? <Token layoutId="pg-hero-token">plan</Token> : undefined}
              />
            </Col>

            <div className="hidden h-full sm:flex">
              <Arrow dir="right" label="pages" flow={step === 2 || step === 3} active={step >= 2 && step <= 3} />
            </div>
            <Arrow dir="down" label="pages" flow={step === 2 || step === 3} active={step >= 2 && step <= 3} className="mx-auto sm:hidden" />

            {/* Where pages come from: memory first, disk on a miss */}
            <Col gap={1} align="stretch">
              <Group label="shared buffers" icon={MemoryStick} dashed={false} active={step === 2}>
                <div className="flex flex-col items-center gap-2">
                  <Cells cols={4} size={20} items={bufferCells(step)} />
                  <div className="h-[18px]">
                    {step === 2 && <Chip tone="ok">cache hit</Chip>}
                    {step === 3 && <Chip tone="warn">cache miss</Chip>}
                    {step !== 2 && step !== 3 && <Chip>8 KB pages</Chip>}
                  </div>
                </div>
              </Group>
              <Arrow dir="up" length={22} flow={step === 3} active={step === 3} />
              <Node icon={HardDrive} label="Disk" sub="data files" size="sm" active={step === 3} />
            </Col>
          </div>
        );
      }}
    </Figure>
  );
}
