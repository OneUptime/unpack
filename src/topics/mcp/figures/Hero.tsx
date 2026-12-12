import React from 'react';
import { motion } from 'framer-motion';
import { Bot, Check, Database, GitBranch, Siren, Wrench } from 'lucide-react';
import { Figure, Group, Token } from '../../../learn';
import { ServerLanes, type Lane } from './parts';

const steps = [
  <>
    An AI app, the <b>host</b>, plugs into small <b>MCP servers</b>. Each one offers tools: search code, query data,
    list incidents.
  </>,
  <>
    You ask a question. The model reads the tools on offer and picks <b>list_incidents</b>.
  </>,
  <>
    The host sends a <code>tools/call</code> request to the incidents server. Every server understands the same
    messages.
  </>,
  <>
    The server runs the tool and sends back the <b>result</b>. The model reads it and answers you.
  </>,
];

const SERVERS = [
  { key: 'code', icon: GitBranch, label: 'Code', tool: 'search_code' },
  { key: 'db', icon: Database, label: 'Database', tool: 'run_query' },
  { key: 'inc', icon: Siren, label: 'Incidents', tool: 'list_incidents' },
];

const appear = {
  initial: { opacity: 0, y: 6 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.3 },
};

function Chat({ step }: { step: number }) {
  const done = step >= 3;
  return (
    <div className="flex min-h-[176px] flex-col gap-2 text-[12.5px] leading-snug">
      <div className="font-mono text-[10.5px] text-ink-3">3 servers connected · 3 tools</div>
      <div className="flex flex-1 flex-col justify-end gap-2">
        {step >= 1 && (
          <motion.div {...appear} className="max-w-[88%] self-end rounded-2xl rounded-br-md bg-ink px-3 py-1.5 text-paper">
            Any open incidents?
          </motion.div>
        )}
        {step >= 1 && (
          <motion.div
            {...appear}
            className={[
              'inline-flex w-fit items-center gap-1.5 rounded-lg border px-2 py-1 font-mono text-[11px] transition-colors duration-300',
              done ? 'border-line-2 text-ink-3' : 'border-accent-line bg-accent-soft text-accent-ink',
            ].join(' ')}
          >
            <Wrench className="size-3" />
            list_incidents
            {done ? <Check className="size-3" /> : <span>…</span>}
          </motion.div>
        )}
        {done && (
          <motion.div
            {...appear}
            className="max-w-[94%] self-start rounded-2xl rounded-bl-md border border-accent-line bg-accent-soft px-3 py-1.5 text-ink-2"
          >
            Yes, one: <b className="text-ink">the checkout API is slow</b> (INC-142).
          </motion.div>
        )}
        <div className="mt-1 rounded-full border border-line-2 bg-surface-2 px-3 py-1.5 text-[12px] text-ink-4">
          Ask anything…
        </div>
      </div>
    </div>
  );
}

export function Hero() {
  return (
    <Figure variant="hero" steps={steps} autoplay loop>
      {(step) => {
        const lanes: Lane[] = SERVERS.map((s) => {
          const picked = s.key === 'inc' && step >= 1;
          const traffic = s.key === 'inc' ? (step === 2 ? 'out' : step === 3 ? 'back' : undefined) : undefined;
          const token =
            traffic === 'out' ? (
              <Token key="call">tools/call</Token>
            ) : traffic === 'back' ? (
              <Token key="result">result</Token>
            ) : undefined;
          return {
            key: s.key,
            icon: s.icon,
            label: s.label,
            sub: s.tool,
            active: picked,
            lit: step === 0,
            traffic,
            wire: token ?? 'MCP',
            token,
          };
        });
        return (
          <div className="ltr mx-auto flex w-full max-w-[600px] flex-col pt-2 sm:flex-row sm:items-stretch sm:pt-4">
            <Group label="AI app · host" icon={Bot} dashed={false} className="w-full bg-surface/70 sm:w-[52%] sm:shrink-0">
              <Chat step={step} />
            </Group>
            <ServerLanes lanes={lanes} className="sm:min-w-0 sm:flex-1" />
          </div>
        );
      }}
    </Figure>
  );
}
