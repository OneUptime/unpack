import React from 'react';
import { motion } from 'framer-motion';
import {
  Bot,
  Calendar,
  Check,
  Cloud,
  Code2,
  Database,
  FileText,
  GitBranch,
  Laptop,
  MessageSquare,
  MessageSquareText,
  ShieldCheck,
  Siren,
  Sparkles,
  Wrench,
} from 'lucide-react';
import { Arrow, Chip, CodeCard, Figure, Group, KV, Node, SceneLabel, Stat } from '../../../learn';
import { ClientPlug, ServerLanes, type Lane } from './parts';

const steps = [
  <>
    Every AI app needs its own code to reach every tool. Three apps and four tools means <b>twelve custom
    integrations</b>, each built and maintained separately.
  </>,
  <>
    <b>MCP</b> is one open standard for that connection, published by Anthropic in November 2024. Each app learns it
    once, each tool gets one <b>MCP server</b>: <b>3 + 4 = 7</b> pieces, not 12.
  </>,
  <>
    The app you use is the <b>host</b>. For every server it runs one <b>client</b>, which holds a single connection to
    that server.
  </>,
  <>
    A server can run <b>locally</b>, started by the host and spoken to over <b>stdio</b>, or <b>remotely</b>, reached
    over <b>HTTP</b> like any web service.
  </>,
  <>
    A server offers three kinds of things: <b>tools</b> the model calls, <b>resources</b> the app reads and{' '}
    <b>prompts</b> you pick.
  </>,
  <>
    Every message is <b>JSON-RPC</b>: a request with a <code>method</code> and an <code>id</code>, and a response with
    the same <code>id</code>. Here the client calls a tool.
  </>,
  <>
    <b>You stay in control.</b> The host asks before a tool runs, and each server sees only the requests sent to it,
    never your whole conversation.
  </>,
];

/* ------------------------------------------------------------------ */
/* Scene 1: the M × N problem                                          */
/* ------------------------------------------------------------------ */

const APPS = [
  { key: 'chat', icon: MessageSquare, label: 'Chat' },
  { key: 'editor', icon: Code2, label: 'Editor' },
  { key: 'agent', icon: Bot, label: 'Agent' },
];

const TOOLS = [
  { key: 'code', icon: GitBranch, label: 'Code' },
  { key: 'db', icon: Database, label: 'Database' },
  { key: 'cal', icon: Calendar, label: 'Calendar' },
  { key: 'inc', icon: Siren, label: 'Incidents' },
];

function Matrix({ mcp }: { mcp: boolean }) {
  return (
    <div className="flex w-full flex-col items-center gap-7 sm:flex-row sm:justify-center sm:gap-12">
      <div className="grid w-full max-w-[440px] grid-cols-[minmax(0,1.1fr)_repeat(4,minmax(0,1fr))] items-center gap-1.5 sm:gap-2">
        <span />
        {TOOLS.map((t) => (
          <div key={t.key} className="flex flex-col items-center gap-1 text-center">
            <span
              className={`grid size-8 place-items-center rounded-lg transition-colors duration-300 ${mcp ? 'bg-accent text-on-accent' : 'bg-surface-2 text-ink-2'}`}
            >
              <t.icon className="size-4" />
            </span>
            <span className="text-[10.5px] font-medium leading-tight text-ink-2 sm:text-[11.5px]">{t.label}</span>
            <span className={`font-mono text-[9.5px] leading-none text-accent-ink transition-opacity ${mcp ? '' : 'opacity-0'}`}>
              server
            </span>
          </div>
        ))}
        {APPS.map((a, r) => (
          <React.Fragment key={a.key}>
            <div className="flex flex-col items-center gap-1 text-center sm:flex-row sm:gap-2 sm:text-start">
              <span
                className={`grid size-8 shrink-0 place-items-center rounded-lg transition-colors duration-300 ${mcp ? 'bg-accent text-on-accent' : 'bg-surface-2 text-ink-2'}`}
              >
                <a.icon className="size-4" />
              </span>
              <span className="flex flex-col">
                <span className="text-[10.5px] font-medium leading-tight text-ink sm:text-[12px]">{a.label}</span>
                <span className={`font-mono text-[9.5px] leading-tight text-accent-ink ${mcp ? '' : 'opacity-0'}`}>client</span>
              </span>
            </div>
            {TOOLS.map((t, c) => (
              <motion.div
                key={t.key}
                initial={false}
                animate={{ scale: mcp ? 0.86 : 1 }}
                transition={{ type: 'spring', stiffness: 300, damping: 26, delay: (r * TOOLS.length + c) * 0.025 }}
                className={[
                  'grid h-9 place-items-center rounded-lg border transition-colors duration-300',
                  mcp ? 'border-line-2 bg-surface text-ink-3' : 'border-warn-line bg-warn-soft text-warn',
                ].join(' ')}
              >
                {mcp ? <Check className="size-3.5" /> : <Wrench className="size-3.5" />}
              </motion.div>
            ))}
          </React.Fragment>
        ))}
      </div>
      <motion.div
        key={mcp ? 'mcp' : 'custom'}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-[220px] text-center sm:text-start"
      >
        {mcp ? (
          <Stat size="lg" tone="accent" value="7" label={<>pieces to build: 3 MCP clients + 4 MCP servers. Every app reaches every tool.</>} />
        ) : (
          <Stat size="lg" tone="warn" value="12" label={<>custom integrations (3 apps × 4 tools), each with its own code.</>} />
        )}
      </motion.div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Scene 2: host, clients, servers                                     */
/* ------------------------------------------------------------------ */

const SERVERS = [
  { key: 'code', icon: GitBranch, label: 'Code', local: true },
  { key: 'db', icon: Database, label: 'Database', local: true },
  { key: 'inc', icon: Siren, label: 'Incidents', local: false },
];

function Architecture({ transports }: { transports: boolean }) {
  const lanes: Lane[] = SERVERS.map((s) => ({
    key: s.key,
    icon: s.icon,
    label: s.label,
    sub: transports ? (
      <span className="inline-flex items-center gap-1">
        {s.local ? <Laptop className="size-3" /> : <Cloud className="size-3" />}
        {s.local ? 'local process' : 'remote service'}
      </span>
    ) : (
      'MCP server'
    ),
    lit: transports,
    wire: transports ? (s.local ? 'stdio' : 'HTTP') : undefined,
    wireMobile: transports ? (s.local ? 'stdio' : 'HTTP') : undefined,
  }));
  return (
    <div className="ltr mx-auto flex w-full max-w-[640px] flex-col sm:flex-row sm:items-stretch">
      <Group label="Host · your AI app" icon={Bot} dashed={false} className="w-full bg-surface/70 sm:w-[46%] sm:shrink-0">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-1 sm:gap-3 sm:pe-6">
          <Node icon={Sparkles} label="Model" sub="reads and decides" size="sm" />
          <Node icon={MessageSquare} label="Conversation" sub="stays in the host" size="sm" />
        </div>
      </Group>
      <ServerLanes lanes={lanes} plug={() => <ClientPlug lit={!transports} />} className="sm:min-w-0 sm:flex-1" />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Scene 3: what a server offers                                       */
/* ------------------------------------------------------------------ */

const PRIMITIVES = [
  { key: 'tools', icon: Wrench, label: 'Tools', who: 'the model calls them', items: ['list_incidents', 'acknowledge'] },
  { key: 'resources', icon: FileText, label: 'Resources', who: 'the app reads them', items: ['INC-142 timeline', 'runbook.md'] },
  { key: 'prompts', icon: MessageSquareText, label: 'Prompts', who: 'you pick them', items: ['/postmortem'] },
];

function Primitives() {
  return (
    <Group label="Incidents · MCP server" icon={Siren} dashed={false} className="w-full max-w-[720px] bg-surface/70">
      <div className="grid gap-3 sm:grid-cols-3">
        {PRIMITIVES.map((p, i) => (
          <motion.div
            key={p.key}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 + i * 0.12 }}
            className="min-w-0"
          >
            <Node icon={p.icon} label={p.label} sub={p.who} size="md" className="h-full w-full items-start">
              <span className="flex flex-wrap gap-1">
                {p.items.map((it) => (
                  <Chip key={it} tone="accent">
                    {it}
                  </Chip>
                ))}
              </span>
            </Node>
          </motion.div>
        ))}
      </div>
    </Group>
  );
}

/* ------------------------------------------------------------------ */
/* Scene 4: one JSON-RPC exchange                                      */
/* ------------------------------------------------------------------ */

const REQUEST = `{
  "jsonrpc": "2.0",
  "id": 7,
  "method": "tools/call",
  "params": {
    "name": "list_incidents",
    "arguments": { "status": "open" }
  }
}`;

const RESPONSE = `{
  "jsonrpc": "2.0",
  "id": 7,
  "result": {
    "resultType": "complete",
    "content": [{
      "type": "text",
      "text": "INC-142: checkout API slow"
    }]
  }
}`;

function Messages() {
  return (
    <div className="w-full max-w-[760px]">
      <div className="grid items-center gap-3 sm:grid-cols-[minmax(0,1fr)_56px_minmax(0,1fr)] sm:gap-2">
        <div className="min-w-0">
          <div className="mb-1.5 font-mono text-[10.5px] uppercase tracking-[0.08em] text-ink-3">client → server</div>
          <CodeCard title="request" lang="json" code={REQUEST} highlight={[3, 4]} />
        </div>
        <div className="hidden h-full items-center sm:flex">
          <Arrow dir="right" flow />
        </div>
        <Arrow dir="down" flow className="mx-auto sm:hidden" />
        <div className="min-w-0">
          <div className="mb-1.5 font-mono text-[10.5px] uppercase tracking-[0.08em] text-ink-3">server → client</div>
          <CodeCard title="response" lang="json" code={RESPONSE} highlight={[3]} />
        </div>
      </div>
      <SceneLabel>
        Trimmed: real requests also carry the protocol version and the client’s capabilities in <code>_meta</code>.
      </SceneLabel>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Scene 5: the approval                                               */
/* ------------------------------------------------------------------ */

function Approval() {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.96, y: 8 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ type: 'spring', stiffness: 300, damping: 28 }}
      className="w-full max-w-[380px] overflow-hidden rounded-2xl border border-line-2 bg-surface shadow-lg"
    >
      <div className="flex items-center gap-2 border-b border-line px-4 py-3">
        <ShieldCheck className="size-4 text-accent-ink" />
        <span className="text-[14px] font-semibold text-ink">Allow this tool call?</span>
      </div>
      <div className="space-y-2.5 px-4 py-3.5 text-[13px] leading-snug text-ink-2">
        <p>
          The model wants to use <code className="font-mono text-[12px] text-ink">list_incidents</code> from the{' '}
          <b className="text-ink">Incidents</b> server.
        </p>
        <KV rows={[['status', '"open"']]} />
      </div>
      <div className="flex justify-end gap-2 border-t border-line bg-surface-2/60 px-4 py-3">
        <span className="inline-flex h-8 items-center rounded-full border border-line-2 bg-surface px-3 text-[12.5px] font-medium text-ink-2">
          Deny
        </span>
        <span className="inline-flex h-8 items-center rounded-full bg-accent px-3 text-[12.5px] font-medium text-on-accent shadow-sm">
          Allow once
        </span>
      </div>
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */

export function Overview() {
  return (
    <Figure title="MCP in 60 seconds" steps={steps}>
      {(step) => {
        const scene = step <= 1 ? 'matrix' : step <= 3 ? 'arch' : step === 4 ? 'prims' : step === 5 ? 'json' : 'ok';
        return (
          <div className="flex min-h-[340px] items-center justify-center">
            <motion.div
              key={scene}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.35 }}
              className="flex w-full justify-center"
            >
              {scene === 'matrix' && <Matrix mcp={step === 1} />}
              {scene === 'arch' && <Architecture transports={step === 3} />}
              {scene === 'prims' && <Primitives />}
              {scene === 'json' && <Messages />}
              {scene === 'ok' && <Approval />}
            </motion.div>
          </div>
        );
      }}
    </Figure>
  );
}
