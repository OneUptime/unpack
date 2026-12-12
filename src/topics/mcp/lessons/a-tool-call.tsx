import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  AppWindow,
  Calendar,
  Calculator,
  CloudSun,
  Server,
  ShieldCheck,
  Sparkles,
  Wrench,
  type LucideIcon,
} from 'lucide-react';
import {
  Button,
  CodeCard,
  CodeTabs,
  Controls,
  Deeper,
  Figure,
  InProduction,
  KV,
  Lead,
  Note,
  Quiz,
  Segmented,
  Sequence,
  Stat,
  Takeaways,
  Term,
  Toggle,
  type SeqActor,
  type SeqMessage,
} from '../../../learn';

/* ------------------------------------------------------------------ */
/* Figure 1: the journey of one call                                   */
/* ------------------------------------------------------------------ */

const ACTORS: SeqActor[] = [
  { key: 'model', label: 'Model', icon: Sparkles },
  { key: 'host', label: 'Host', sub: 'with client', icon: AppWindow },
  { key: 'server', label: 'Server', sub: 'weather', icon: Server },
];

const MESSAGES: SeqMessage[] = [
  { from: 'host', to: 'server', label: 'tools/list' },
  { from: 'server', to: 'host', label: '1 tool', reply: true },
  { from: 'host', to: 'host', label: 'you ask' },
  { from: 'host', to: 'model', label: 'question + tools' },
  { from: 'model', to: 'host', label: 'call get_weather', reply: true },
  { from: 'host', to: 'host', label: 'you allow it' },
  { from: 'host', to: 'server', label: 'tools/call' },
  { from: 'server', to: 'server', label: 'weather API' },
  { from: 'server', to: 'host', label: 'result', reply: true },
  { from: 'host', to: 'model', label: 'tool result' },
  { from: 'model', to: 'host', label: 'answer', reply: true },
];

const journeySteps = [
  <>
    At start-up, the host asks each server what it offers with <code>tools/list</code>. The weather server has one
    tool: <b>get_weather</b>.
  </>,
  <>
    You ask: “Do I need a jacket in Paris today?” The host sends your question to the model, along with every tool it
    collected, in the model’s own format.
  </>,
  <>
    The model doesn’t answer yet. It replies with a <b>tool call</b>: get_weather, with Paris’s coordinates. It can’t
    run anything itself.
  </>,
  <>
    Before anything runs, the host <b>checks with you</b>. Many hosts let you allow a tool once, always, or not at all.
  </>,
  <>
    The client sends a JSON-RPC <code>tools/call</code> to the weather server, which calls a real weather API.
  </>,
  <>
    The result comes back as <b>content blocks</b>. The host adds it to the conversation and sends everything back to
    the model.
  </>,
  <>
    With real data in front of it, the model writes the <b>answer</b>, and the host shows it to you.
  </>,
];

const SHOW_UNTIL = [1, 3, 4, 5, 7, 9, 10];

const J_LISTED = `{
  "jsonrpc": "2.0", "id": 1,
  "result": {
    "resultType": "complete",
    "tools": [{
      "name": "get_weather",
      "description": "Current temperature and wind for a location",
      "inputSchema": {
        "type": "object",
        "properties": {
          "latitude": { "type": "number" },
          "longitude": { "type": "number" }
        },
        "required": ["latitude", "longitude"]
      }
    }],
    "ttlMs": 3600000,
    "cacheScope": "public"
  }
}`;

const J_TO_MODEL = `{
  "messages": [
    { "role": "user", "content": "Do I need a jacket in Paris today?" }
  ],
  "tools": [{
    "name": "get_weather",
    "description": "Current temperature and wind for a location",
    "input_schema": {
      "type": "object",
      "properties": {
        "latitude": { "type": "number" },
        "longitude": { "type": "number" }
      },
      "required": ["latitude", "longitude"]
    }
  }]
}`;

const J_FROM_MODEL = `{
  "type": "tool_use",
  "name": "get_weather",
  "input": { "latitude": 48.86, "longitude": 2.35 }
}`;

const J_CALL = `{
  "jsonrpc": "2.0", "id": 3,
  "method": "tools/call",
  "params": {
    "name": "get_weather",
    "arguments": { "latitude": 48.86, "longitude": 2.35 },
    "_meta": {
      "io.modelcontextprotocol/protocolVersion": "2026-07-28",
      "io.modelcontextprotocol/clientCapabilities": {}
    }
  }
}`;

const J_RESULT = `{
  "jsonrpc": "2.0", "id": 3,
  "result": {
    "resultType": "complete",
    "content": [{
      "type": "text",
      "text": "9.1 °C, wind 22.3 km/h"
    }]
  }
}`;

function ApprovalCard() {
  return (
    <div className="mx-auto w-full max-w-[380px] overflow-hidden rounded-2xl border border-line-2 bg-surface shadow-lg">
      <div className="flex items-center gap-2 border-b border-line px-4 py-3">
        <ShieldCheck className="size-4 text-accent-ink" />
        <span className="text-[14px] font-semibold text-ink">Allow get_weather?</span>
      </div>
      <div className="space-y-2.5 px-4 py-3.5 text-[13px] leading-snug text-ink-2">
        <p>
          The model wants to call a tool from the <b className="text-ink">weather</b> server with these arguments:
        </p>
        <KV
          rows={[
            ['latitude', '48.86'],
            ['longitude', '2.35'],
          ]}
        />
      </div>
      <div className="flex flex-wrap justify-end gap-2 border-t border-line bg-surface-2/60 px-4 py-3">
        <span className="inline-flex h-8 items-center rounded-full px-3 text-[12.5px] font-medium text-ink-3">Deny</span>
        <span className="inline-flex h-8 items-center rounded-full border border-line-2 bg-surface px-3 text-[12.5px] font-medium text-ink-2">
          Always allow
        </span>
        <span className="inline-flex h-8 items-center rounded-full bg-accent px-3 text-[12.5px] font-medium text-on-accent shadow-sm">
          Allow once
        </span>
      </div>
    </div>
  );
}

function AnswerCard() {
  return (
    <div className="mx-auto flex w-full max-w-[400px] flex-col gap-2 rounded-2xl border border-line-2 bg-surface p-4 shadow-sm">
      <div className="max-w-[85%] self-end rounded-2xl rounded-br-md bg-ink px-3 py-1.5 text-[13px] text-paper">
        Do I need a jacket in Paris today?
      </div>
      <div className="inline-flex w-fit items-center gap-1.5 rounded-lg border border-line-2 px-2 py-1 font-mono text-[11px] text-ink-3">
        <Wrench className="size-3" /> get_weather · weather
      </div>
      <div className="max-w-[92%] self-start rounded-2xl rounded-bl-md border border-accent-line bg-accent-soft px-3 py-1.5 text-[13px] text-ink">
        Yes, take one. It’s about 9 °C in Paris right now, with a 22 km/h wind.
      </div>
    </div>
  );
}

const PANELS: React.ReactNode[] = [
  <CodeCard key="0" title="server → host · tools/list result" lang="json" code={J_LISTED} highlight={[6, 7, 8]} />,
  <CodeCard key="1" title="host → model (shape varies by provider)" lang="json" code={J_TO_MODEL} highlight={[3, 5, 6]} />,
  <CodeCard key="2" title="model → host (shape varies by provider)" lang="json" code={J_FROM_MODEL} highlight={[2, 3, 4]} />,
  <ApprovalCard key="3" />,
  <CodeCard key="4" title="client → server · tools/call" lang="json" code={J_CALL} highlight={[3, 5, 6]} />,
  <CodeCard key="5" title="server → client · result" lang="json" code={J_RESULT} highlight={[5, 6, 7]} />,
  <AnswerCard key="6" />,
];

function Journey() {
  return (
    <Figure title="Follow one tool call" steps={journeySteps}>
      {(step) => (
        <div className="mx-auto grid max-w-[980px] items-start gap-6 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
          <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
            <div className="min-w-[380px]">
              <Sequence actors={ACTORS} messages={MESSAGES} step={SHOW_UNTIL[step]} rowHeight={42} />
            </div>
          </div>
          <motion.div
            key={step}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex min-w-0 items-center lg:min-h-[420px]"
          >
            <div className="w-full">{PANELS[step]}</div>
          </motion.div>
        </div>
      )}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 2: the agent loop                                            */
/* ------------------------------------------------------------------ */

type ScenarioKey = 'jacket' | 'meeting' | 'math';

interface ToolStep {
  id: string;
  server: string;
  tool: string;
  args: string;
  result: string;
  /** What the model says if you deny this call. */
  denied: string;
}

const SCENARIOS: Record<ScenarioKey, { question: string; calls: ToolStep[]; answer: string }> = {
  jacket: {
    question: 'Do I need a jacket in Paris today?',
    calls: [
      {
        id: 'w',
        server: 'weather',
        tool: 'get_weather',
        args: '{ "latitude": 48.86, "longitude": 2.35 }',
        result: '9.1 °C, wind 22.3 km/h',
        denied: 'I couldn’t check the weather, so I can’t say for sure. If it’s cold or windy where you are, take one.',
      },
    ],
    answer: 'Yes, take one. It’s about 9 °C in Paris, with a 22 km/h wind.',
  },
  meeting: {
    question: 'What’s the weather where my next meeting is?',
    calls: [
      {
        id: 'c',
        server: 'calendar',
        tool: 'next_event',
        args: '{}',
        result: '14:00 Design review, Lyon office (45.76, 4.84)',
        denied: 'I can’t see your calendar, so I don’t know where the meeting is. Tell me the city and I’ll check.',
      },
      {
        id: 'w',
        server: 'weather',
        tool: 'get_weather',
        args: '{ "latitude": 45.76, "longitude": 4.84 }',
        result: '17.4 °C, wind 6.1 km/h',
        denied: 'Your next meeting is the 14:00 design review in Lyon. I couldn’t check the weather there.',
      },
    ],
    answer: 'Your 14:00 design review is in Lyon, where it’s about 17 °C with a light wind.',
  },
  math: {
    question: 'What’s 17 × 23?',
    calls: [],
    answer: '17 × 23 = 391. No tool needed for that.',
  },
};

type Ev =
  | { kind: 'user'; text: string }
  | { kind: 'call'; step: ToolStep }
  | { kind: 'ask'; step: ToolStep }
  | { kind: 'result'; step: ToolStep; denied: boolean }
  | { kind: 'answer'; text: string };

type Decision = 'allow' | 'deny';

function buildEvents(key: ScenarioKey, ask: boolean, decisions: Record<string, Decision>): Ev[] {
  const sc = SCENARIOS[key];
  const out: Ev[] = [{ kind: 'user', text: sc.question }];
  for (const step of sc.calls) {
    out.push({ kind: 'call', step });
    if (ask) {
      out.push({ kind: 'ask', step });
      const d = decisions[step.id];
      if (!d) return out;
      if (d === 'deny') {
        out.push({ kind: 'result', step, denied: true });
        out.push({ kind: 'answer', text: step.denied });
        return out;
      }
    }
    out.push({ kind: 'result', step, denied: false });
  }
  out.push({ kind: 'answer', text: sc.answer });
  return out;
}

const SCENARIO_OPTIONS: { value: ScenarioKey; label: string; icon: LucideIcon }[] = [
  { value: 'jacket', label: 'Jacket?', icon: CloudSun },
  { value: 'meeting', label: 'Next meeting', icon: Calendar },
  { value: 'math', label: '17 × 23', icon: Calculator },
];

function phaseText(last: Ev | undefined, pending: boolean, ask: boolean): React.ReactNode {
  if (!last) return <>Press <b>Next</b> to send the question.</>;
  if (pending) return <>Waiting for you. The server hasn’t been contacted yet.</>;
  switch (last.kind) {
    case 'user':
      return <>The host sends your question and the list of tools to the model.</>;
    case 'call':
      return ask ? (
        <>The model asked for a tool. It can’t run it, so the host asks you first.</>
      ) : (
        <>The model asked for a tool. Approval is off, so the host sends it straight to the server.</>
      );
    case 'ask':
      return <>You decided. The host acts on your answer.</>;
    case 'result':
      return last.denied ? (
        <>The host tells the model you declined. The model has to manage without the data.</>
      ) : (
        <>The result goes back to the model, which decides: answer now, or call another tool?</>
      );
    case 'answer':
      return <>Done. The model answered instead of asking for another tool, so the loop ends.</>;
  }
}

function AgentLoop() {
  const [scenario, setScenario] = useState<ScenarioKey>('meeting');
  const [ask, setAsk] = useState(true);
  const [decisions, setDecisions] = useState<Record<string, Decision>>({});
  const [shown, setShown] = useState(0);

  const events = buildEvents(scenario, ask, decisions);
  const visible = events.slice(0, shown);
  const last = visible[visible.length - 1];
  const pending = last?.kind === 'ask' && !decisions[last.step.id];
  const done = last?.kind === 'answer';
  const modelTurns = visible.filter((e) => e.kind === 'call' || e.kind === 'answer').length;
  const toolCalls = visible.filter((e) => e.kind === 'result' && !e.denied).length;

  const restart = (next?: { scenario?: ScenarioKey; ask?: boolean }) => {
    if (next?.scenario) setScenario(next.scenario);
    if (next?.ask !== undefined) setAsk(next.ask);
    setDecisions({});
    setShown(0);
  };
  const decide = (id: string, d: Decision) => {
    setDecisions((m) => ({ ...m, [id]: d }));
    setShown((n) => n + 1);
  };

  return (
    <Figure
      title="The agent loop"
      kind="sim"
      onReset={() => restart({ scenario: 'meeting', ask: true })}
      controls={
        <Controls>
          <Segmented
            label="Ask the assistant"
            options={SCENARIO_OPTIONS}
            value={scenario}
            onChange={(v) => restart({ scenario: v })}
            size="sm"
          />
          <Toggle label="Ask me before each tool call" checked={ask} onChange={(v) => restart({ ask: v })} />
          <div className="flex gap-2">
            <Button
              variant="primary"
              onClick={() => setShown((n) => Math.min(n + 1, events.length))}
              disabled={pending || done}
            >
              Next
            </Button>
            <Button variant="ghost" onClick={() => restart()} disabled={shown === 0}>
              Start over
            </Button>
          </div>
        </Controls>
      }
    >
      <div className="mx-auto grid max-w-[860px] items-start gap-6 md:grid-cols-[minmax(0,1fr)_200px]">
        <div className="flex min-h-[300px] flex-col gap-2 rounded-2xl border border-line-2 bg-surface p-3.5 shadow-sm sm:p-4">
          {visible.length === 0 && (
            <div className="m-auto text-center text-[13px] text-ink-4">
              “{SCENARIOS[scenario].question}”
              <br />
              is ready to send.
            </div>
          )}
          {visible.map((e, i) => {
            const current = i === visible.length - 1;
            const enter = { initial: { opacity: 0, y: 6 }, animate: { opacity: 1, y: 0 } };
            if (e.kind === 'user')
              return (
                <motion.div key={i} {...enter} className="max-w-[85%] self-end rounded-2xl rounded-br-md bg-ink px-3 py-1.5 text-[13px] text-paper">
                  {e.text}
                </motion.div>
              );
            if (e.kind === 'call')
              return (
                <motion.div
                  key={i}
                  {...enter}
                  className={[
                    'flex w-fit max-w-full flex-wrap items-center gap-1.5 rounded-lg border px-2 py-1 font-mono text-[11.5px]',
                    current ? 'border-accent-line bg-accent-soft text-accent-ink' : 'border-line-2 text-ink-3',
                  ].join(' ')}
                >
                  <Wrench className="size-3 shrink-0" />
                  <span>
                    {e.step.server} · {e.step.tool}
                  </span>
                  <span className="break-all text-ink-3">{e.step.args}</span>
                </motion.div>
              );
            if (e.kind === 'ask') {
              const d = decisions[e.step.id];
              return (
                <motion.div
                  key={i}
                  {...enter}
                  className={[
                    'flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2 text-[12.5px]',
                    d ? 'border-line-2 text-ink-3' : 'border-accent-line bg-accent-soft text-ink',
                  ].join(' ')}
                >
                  <span className="inline-flex items-center gap-1.5">
                    <ShieldCheck className="size-3.5 shrink-0" /> Allow <b>{e.step.tool}</b>?
                  </span>
                  {d ? (
                    <span className="font-mono text-[11px]">{d === 'allow' ? 'you allowed it' : 'you denied it'}</span>
                  ) : (
                    <span className="flex gap-1.5">
                      <Button size="sm" variant="secondary" onClick={() => decide(e.step.id, 'deny')}>
                        Deny
                      </Button>
                      <Button size="sm" variant="accent" onClick={() => decide(e.step.id, 'allow')}>
                        Allow
                      </Button>
                    </span>
                  )}
                </motion.div>
              );
            }
            if (e.kind === 'result')
              return (
                <motion.div
                  key={i}
                  {...enter}
                  className={`rounded-lg border-l-2 px-2.5 py-1 font-mono text-[11.5px] ${e.denied ? 'border-warn text-warn' : 'border-line-3 text-ink-2'}`}
                >
                  ← {e.denied ? 'The user declined this tool call.' : e.step.result}
                </motion.div>
              );
            return (
              <motion.div
                key={i}
                {...enter}
                className="max-w-[92%] self-start rounded-2xl rounded-bl-md border border-accent-line bg-accent-soft px-3 py-1.5 text-[13px] text-ink"
              >
                {e.text}
              </motion.div>
            );
          })}
        </div>
        <div className="grid grid-cols-2 gap-5 md:grid-cols-1">
          <Stat value={modelTurns} label="times the model ran" tone={modelTurns > 1 ? 'accent' : 'neutral'} />
          <Stat value={toolCalls} label="tool calls that ran" tone={toolCalls > 0 ? 'accent' : 'neutral'} />
          <p className="col-span-2 text-[13px] leading-snug text-ink-3 md:col-span-1">{phaseText(last, pending, ask)}</p>
        </div>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* The lesson                                                          */
/* ------------------------------------------------------------------ */

const PROTOCOL_ERROR = `{
  "jsonrpc": "2.0",
  "id": 12,
  "error": {
    "code": -32602,
    "message": "Unknown tool: get_wether"
  }
}`;

const TOOL_ERROR = `{
  "jsonrpc": "2.0",
  "id": 13,
  "result": {
    "resultType": "complete",
    "content": [{
      "type": "text",
      "text": "latitude must be between -90 and 90, got 148.86"
    }],
    "isError": true
  }
}`;

export default function AToolCall() {
  return (
    <>
      <Lead>
        You type a question, and a few seconds later the answer contains live data from a server. In between, the
        model, the host and an MCP server pass about a dozen messages. Follow one call from start to finish, then watch
        the loop that turns tool calls into an agent.
      </Lead>

      <h2>Follow one call</h2>
      <p>
        The setup: a host with one MCP server connected, a weather server with a single tool, <code>get_weather</code>,
        that takes a latitude and a longitude. It is the same server you will build in the last lesson. You ask
        whether you need a jacket in Paris.
      </p>

      <Journey />

      <p>
        Only two of those exchanges are MCP: <code>tools/list</code> at the start and <code>tools/call</code> in the
        middle. Everything between the host and the model uses the model provider’s own API, which is why the host
        translates MCP tool definitions into the model’s format and back. The model never learns that MCP was involved.
      </p>

      <Note title="Where the approval lives">
        Asking you first is the host’s job, not the protocol’s. The specification says there should always be a human
        in the loop able to deny a tool call, and that hosts should show the inputs before calling the server, so
        nothing leaves without your knowledge. How strict to be, every call or only risky ones, is up to the app and to
        you.
      </Note>

      <h2>The loop that makes an agent</h2>
      <p>
        After a tool result, the model gets another turn, and it can ask for another tool. The host keeps going until
        the model answers in plain text. That loop is all an{' '}
        <Term def="A model running in a loop: it picks a tool, reads the result and decides what to do next, until the task is done.">
          agent
        </Term>{' '}
        is. Try three questions: one needs a single tool, one needs two tools from two servers, and one needs none.
      </p>

      <AgentLoop />

      <p>
        Notice that the model chained the calendar and weather servers on its own. Neither server knows about the
        other; the model connected them by reading one result and choosing the next call. Deny a call and the loop
        still finishes: the model gets told you declined and does what it can without the data.
      </p>

      <h2>When something goes wrong</h2>
      <p>
        MCP separates two kinds of failure. A <b>protocol error</b> means the request itself was wrong, such as a tool
        that doesn’t exist. It comes back as a JSON-RPC <code>error</code>, and the host deals with it. A{' '}
        <b>tool error</b> means the tool ran into a problem, including bad arguments. It comes back as a normal result
        with <code>isError: true</code>, so the model can read the message and try again.
      </p>

      <CodeTabs
        tabs={[
          { label: 'Protocol error', lang: 'json', code: PROTOCOL_ERROR, highlight: [4, 5, 6] },
          { label: 'Tool error', lang: 'json', code: TOOL_ERROR, highlight: [8, 10] },
        ]}
      />

      <p>
        The second kind is the useful one. A clear message such as “latitude must be between -90 and 90” lets the model
        fix its own mistake on the next turn, often without you noticing.
      </p>

      <InProduction title="Slow tools">
        Some tools take a while: a report, a deployment, a big query. Hosts set a timeout on every call, servers can
        send progress updates while they work, and the client can cancel a call it no longer needs. Each extra call
        also costs another full model turn, so an agent that makes ten calls waits on the model ten more times than one
        that answers straight away.
      </InProduction>

      <Deeper title="Two servers, one tool name">
        <p>
          Nothing stops two servers from both offering a tool called <code>search</code>. The host sees every tool
          from every server, so before handing them to the model it has to keep them apart, often by prefixing each
          name with its server’s name. When the model calls <code>github_search</code>, the host strips the prefix and
          sends <code>tools/call</code> with name <code>search</code> to the right client.
        </p>
      </Deeper>

      <Quiz
        question="In an MCP tool call, who decides to call the tool, and who actually runs it?"
        options={[
          'The server decides, and the model runs it',
          'The model decides, the host sends it, and the server runs it',
          'The host decides, and the model runs it',
          'The model decides and runs it itself',
        ]}
        answer={1}
        explain="The model only writes a request. The host checks it with you and sends tools/call through its client, and the server does the actual work."
      />

      <Takeaways
        items={[
          <>
            The model only <b>asks</b> for a tool. The host checks with you, the client sends <code>tools/call</code>,
            and the <b>server does the work</b>.
          </>,
          <>
            The result goes back into the conversation and the model may call more tools before it answers. That{' '}
            <b>loop</b> is what makes an agent.
          </>,
          <>
            Unknown tools are <b>protocol errors</b>; problems inside a tool, bad arguments included, are results with{' '}
            <code>isError: true</code> so the model can recover.
          </>,
        ]}
      />
    </>
  );
}
