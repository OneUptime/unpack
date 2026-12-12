import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  AppWindow,
  FileText,
  MessageSquareText,
  Server,
  Sparkles,
  User,
  Wrench,
  type LucideIcon,
} from 'lucide-react';
import {
  Chip,
  CodeBlock,
  CodeCard,
  Figure,
  Lead,
  Note,
  Quiz,
  SceneLabel,
  Sequence,
  Table,
  Takeaways,
  Term,
  Warning,
  type SeqActor,
  type SeqMessage,
} from '../../../learn';

/* ------------------------------------------------------------------ */
/* Figure 1: who decides                                               */
/* ------------------------------------------------------------------ */

type PrimKey = 'tools' | 'resources' | 'prompts';

const PRIMS: { key: PrimKey; icon: LucideIcon; label: string; what: string; who: string; whoIcon: LucideIcon }[] = [
  { key: 'tools', icon: Wrench, label: 'Tools', what: 'actions', who: 'the model', whoIcon: Sparkles },
  { key: 'resources', icon: FileText, label: 'Resources', what: 'data to read', who: 'the app', whoIcon: AppWindow },
  { key: 'prompts', icon: MessageSquareText, label: 'Prompts', what: 'templates', who: 'you', whoIcon: User },
];

const TOOL_DEF = `{
  "name": "list_incidents",
  "description": "List incidents, newest first.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "status": { "type": "string", "enum": ["open", "resolved"] }
    }
  }
}`;

const RESOURCE_READ = `{
  "resultType": "complete",
  "contents": [{
    "uri": "incident://INC-142",
    "mimeType": "text/markdown",
    "text": "# INC-142: Checkout API slow\\nStarted 09:41 UTC …"
  }],
  "ttlMs": 60000,
  "cacheScope": "private"
}`;

const PROMPT_GET = `{
  "resultType": "complete",
  "description": "Draft a blameless postmortem",
  "messages": [{
    "role": "user",
    "content": {
      "type": "text",
      "text": "Write a blameless postmortem for INC-142 …"
    }
  }]
}`;

const whoSteps = [
  <>
    <b>Tools</b> are actions. The server lists each with a name, a description and an input schema, and the{' '}
    <b>model</b> decides when to call one.
  </>,
  <>
    <b>Resources</b> are data, each with a URI. The <b>app</b> decides what to read and when: a file you attached, a
    record you clicked.
  </>,
  <>
    <b>Prompts</b> are templates. <b>You</b> pick one, often as a slash command, and the server fills it in with your
    arguments.
  </>,
  <>
    One server, three doors. The difference isn’t the data behind them. It’s <b>who decides</b> when each one is used.
  </>,
];

const WHO_CODE: { title: string; code: string }[] = [
  { title: 'one entry from tools/list', code: TOOL_DEF },
  { title: 'result of resources/read', code: RESOURCE_READ },
  { title: 'result of prompts/get', code: PROMPT_GET },
];

function WhoDecides() {
  return (
    <Figure title="Three primitives, three deciders" kind="compare" steps={whoSteps}>
      {(step) => (
        <div className="mx-auto flex max-w-[760px] flex-col gap-6">
          <div className="grid gap-3 sm:grid-cols-3">
            {PRIMS.map((p, i) => {
              const focus = step === i || step === 3;
              const WhoIcon = p.whoIcon;
              return (
                <motion.div
                  key={p.key}
                  initial={false}
                  animate={{ opacity: focus ? 1 : 0.38, scale: step === i ? 1.02 : 1 }}
                  transition={{ type: 'spring', stiffness: 300, damping: 28 }}
                  className={[
                    'rounded-2xl border bg-surface px-4 py-3.5 transition-[border-color,box-shadow] duration-300',
                    step === i ? 'border-accent-line shadow-[0_0_0_4px_var(--accent-soft)]' : 'border-line-2 shadow-sm',
                  ].join(' ')}
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`grid size-9 place-items-center rounded-xl transition-colors duration-300 ${step === i ? 'bg-accent text-on-accent' : 'bg-surface-2 text-ink-2'}`}
                    >
                      <p.icon className="size-[18px]" />
                    </span>
                    <span className="flex flex-col">
                      <span className="text-[15px] font-semibold leading-tight text-ink">{p.label}</span>
                      <span className="font-mono text-[11px] text-ink-3">{p.what}</span>
                    </span>
                  </div>
                  <div className="mt-3 flex items-center gap-2 border-t border-line pt-2.5 text-[12.5px] text-ink-3">
                    <WhoIcon className="size-3.5" />
                    decided by <b className="font-semibold text-ink">{p.who}</b>
                  </div>
                </motion.div>
              );
            })}
          </div>
          <div className="min-h-[250px]">
            {step < 3 ? (
              <motion.div key={step} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}>
                <CodeCard title={WHO_CODE[step].title} lang="json" code={WHO_CODE[step].code} className="mx-auto max-w-[640px]" />
              </motion.div>
            ) : (
              <motion.div
                key="summary"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                className="mx-auto grid max-w-[640px] gap-2 text-[13.5px] text-ink-2"
              >
                {[
                  ['tools/call', 'any time the model chooses, so hosts often ask you first'],
                  ['resources/read', 'only when the app puts it into the conversation'],
                  ['prompts/get', 'only when you pick it'],
                ].map(([m, t]) => (
                  <div key={m} className="flex flex-wrap items-baseline gap-x-3 gap-y-1 rounded-xl border border-line-2 bg-surface px-3.5 py-2.5">
                    <Chip tone="accent">{m}</Chip>
                    <span>runs {t}.</span>
                  </div>
                ))}
              </motion.div>
            )}
          </div>
        </div>
      )}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 2: explore a server                                          */
/* ------------------------------------------------------------------ */

interface Item {
  key: string;
  kind: PrimKey;
  label: string;
  who: string;
  note: React.ReactNode;
  request: string;
  response: string;
}

const ITEMS: Item[] = [
  {
    key: 'list',
    kind: 'tools',
    label: 'list_incidents',
    who: 'the model',
    note: <>The model calls this mid-answer when you ask about incidents. Reading only, so many hosts run it without asking.</>,
    request: `{
  "jsonrpc": "2.0", "id": 4,
  "method": "tools/call",
  "params": {
    "name": "list_incidents",
    "arguments": { "status": "open" }
  }
}`,
    response: `{
  "jsonrpc": "2.0", "id": 4,
  "result": {
    "resultType": "complete",
    "content": [{
      "type": "text",
      "text": "1 open: INC-142 checkout API slow (sev 2)"
    }],
    "isError": false
  }
}`,
  },
  {
    key: 'ack',
    kind: 'tools',
    label: 'acknowledge_incident',
    who: 'the model',
    note: <>This one changes something: it stops the paging. A careful host shows you the arguments and asks first.</>,
    request: `{
  "jsonrpc": "2.0", "id": 5,
  "method": "tools/call",
  "params": {
    "name": "acknowledge_incident",
    "arguments": { "id": "INC-142" }
  }
}`,
    response: `{
  "jsonrpc": "2.0", "id": 5,
  "result": {
    "resultType": "complete",
    "content": [{
      "type": "text",
      "text": "Acknowledged INC-142. Paging stopped."
    }]
  }
}`,
  },
  {
    key: 'inc',
    kind: 'resources',
    label: 'incident://INC-142',
    who: 'the app',
    note: <>The app reads this when you open or attach the incident, then decides how much of it the model gets to see.</>,
    request: `{
  "jsonrpc": "2.0", "id": 6,
  "method": "resources/read",
  "params": { "uri": "incident://INC-142" }
}`,
    response: `{
  "jsonrpc": "2.0", "id": 6,
  "result": {
    "resultType": "complete",
    "contents": [{
      "uri": "incident://INC-142",
      "mimeType": "text/markdown",
      "text": "# INC-142: Checkout API slow\\n09:41 alert …"
    }],
    "ttlMs": 60000,
    "cacheScope": "private"
  }
}`,
  },
  {
    key: 'runbook',
    kind: 'resources',
    label: 'runbook://checkout',
    who: 'the app',
    note: <>Any data with a URI can be a resource: files, database rows, logs, a runbook. The server picks the URI scheme.</>,
    request: `{
  "jsonrpc": "2.0", "id": 7,
  "method": "resources/read",
  "params": { "uri": "runbook://checkout" }
}`,
    response: `{
  "jsonrpc": "2.0", "id": 7,
  "result": {
    "resultType": "complete",
    "contents": [{
      "uri": "runbook://checkout",
      "mimeType": "text/markdown",
      "text": "1. Check the error rate dashboard …"
    }],
    "ttlMs": 3600000,
    "cacheScope": "public"
  }
}`,
  },
  {
    key: 'pm',
    kind: 'prompts',
    label: 'postmortem',
    who: 'you',
    note: <>Your app shows this as <code>/postmortem</code>. You pick it and fill in the argument; the server returns ready-made messages.</>,
    request: `{
  "jsonrpc": "2.0", "id": 8,
  "method": "prompts/get",
  "params": {
    "name": "postmortem",
    "arguments": { "incident": "INC-142" }
  }
}`,
    response: `{
  "jsonrpc": "2.0", "id": 8,
  "result": {
    "resultType": "complete",
    "description": "Draft a blameless postmortem",
    "messages": [{
      "role": "user",
      "content": {
        "type": "text",
        "text": "Write a blameless postmortem for INC-142 …"
      }
    }]
  }
}`,
  },
];

function ServerExplorer() {
  const [selected, setSelected] = useState('list');
  const item = ITEMS.find((i) => i.key === selected) ?? ITEMS[0];
  return (
    <Figure
      title="Explore an incidents server"
      kind="play"
      onReset={() => setSelected('list')}
      caption={
        <>
          An illustrative server. Requests also carry a <code>_meta</code> block with the protocol version and the
          client’s capabilities, left out here to save space.
        </>
      }
    >
      <div className="mx-auto grid max-w-[900px] items-start gap-5 md:grid-cols-[230px_minmax(0,1fr)]">
        <div className="overflow-hidden rounded-2xl border border-line-2 bg-surface shadow-sm">
          <div className="flex items-center gap-2 border-b border-line bg-surface-2/60 px-3.5 py-2.5 text-[13px] font-semibold text-ink">
            <Server className="size-4 text-ink-3" /> incidents
          </div>
          {PRIMS.map((p) => (
            <div key={p.key} className="border-b border-line px-2 py-2 last:border-b-0">
              <div className="flex items-center gap-1.5 px-1.5 pb-1 font-mono text-[10.5px] uppercase tracking-[0.06em] text-ink-3">
                <p.icon className="size-3" /> {p.label}
              </div>
              {ITEMS.filter((i) => i.kind === p.key).map((i) => (
                <button
                  key={i.key}
                  type="button"
                  aria-pressed={i.key === selected}
                  onClick={() => setSelected(i.key)}
                  className={[
                    'block w-full truncate rounded-lg px-2 py-1.5 text-start font-mono text-[12px] transition-colors',
                    i.key === selected ? 'bg-accent-soft text-accent-ink' : 'text-ink-2 hover:bg-surface-2 hover:text-ink',
                  ].join(' ')}
                >
                  {i.label}
                </button>
              ))}
            </div>
          ))}
        </div>
        <motion.div key={item.key} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="grid min-w-0 gap-3">
          <div className="flex flex-wrap items-center gap-2 text-[13.5px] leading-snug text-ink-2">
            <Chip tone="accent">used when {item.who} decides</Chip>
            <span className="min-w-0">{item.note}</span>
          </div>
          <div className="grid min-w-0 gap-3 xl:grid-cols-2">
            <CodeCard title="request" lang="json" code={item.request} />
            <CodeCard title="response" lang="json" code={item.response} />
          </div>
        </motion.div>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 3: a tool that needs your input                              */
/* ------------------------------------------------------------------ */

const ELICIT_ACTORS: SeqActor[] = [
  { key: 'you', label: 'You', icon: User },
  { key: 'host', label: 'Host', sub: 'client inside', icon: AppWindow },
  { key: 'server', label: 'Server', sub: 'incidents', icon: Server },
];

const ELICIT_MESSAGES: SeqMessage[] = [
  { from: 'host', to: 'server', label: 'tools/call' },
  { from: 'server', to: 'host', label: 'input_required', reply: true },
  { from: 'host', to: 'you', label: 'form' },
  { from: 'you', to: 'host', label: 'accept + note', reply: true },
  { from: 'host', to: 'server', label: 'tools/call again' },
  { from: 'server', to: 'host', label: 'result', reply: true },
];

const E_CALL = `{
  "jsonrpc": "2.0", "id": 9,
  "method": "tools/call",
  "params": {
    "name": "resolve_incident",
    "arguments": { "id": "INC-142" }
  }
}`;

const E_NEEDS = `{
  "jsonrpc": "2.0", "id": 9,
  "result": {
    "resultType": "input_required",
    "inputRequests": {
      "note": {
        "method": "elicitation/create",
        "params": {
          "mode": "form",
          "message": "Add a resolution note for INC-142",
          "requestedSchema": {
            "type": "object",
            "properties": { "note": { "type": "string" } },
            "required": ["note"]
          }
        }
      }
    },
    "requestState": "eyJpbmMiOiJJTkMtMTQyIn0…"
  }
}`;

const E_RETRY = `{
  "jsonrpc": "2.0", "id": 10,
  "method": "tools/call",
  "params": {
    "name": "resolve_incident",
    "arguments": { "id": "INC-142" },
    "inputResponses": {
      "note": {
        "action": "accept",
        "content": { "note": "Rolled back deploy 4f2a." }
      }
    },
    "requestState": "eyJpbmMiOiJJTkMtMTQyIn0…"
  }
}`;

const E_DONE = `{
  "jsonrpc": "2.0", "id": 10,
  "result": {
    "resultType": "complete",
    "content": [{
      "type": "text",
      "text": "INC-142 resolved: Rolled back deploy 4f2a."
    }]
  }
}`;

const elicitSteps = [
  <>
    The model calls <code>resolve_incident</code>. Before the server closes the incident, it needs one more thing from
    a human: a resolution note.
  </>,
  <>
    Servers don’t send requests of their own. The result says <b>input_required</b>: here is a question, and a{' '}
    <code>requestState</code> to hand back later.
  </>,
  <>
    The host turns the question into a small form. You can fill it in and <b>accept</b>, <b>decline</b>, or{' '}
    <b>cancel</b> by closing it.
  </>,
  <>
    The client sends the same call again, with a <b>new id</b>, your answer in <code>inputResponses</code> and the{' '}
    <code>requestState</code> echoed back.
  </>,
  <>
    Now the server has everything it needs. It closes the incident and returns a normal result.
  </>,
];

const ELICIT_UNTIL = [0, 1, 2, 4, 5];
const ELICIT_CODE: ({ title: string; code: string; hl: number[] } | null)[] = [
  { title: 'host → server', code: E_CALL, hl: [3, 5, 6] },
  { title: 'server → host', code: E_NEEDS, hl: [4, 7, 10, 19] },
  null,
  { title: 'host → server', code: E_RETRY, hl: [2, 7, 9, 10, 13] },
  { title: 'server → host', code: E_DONE, hl: [4, 7] },
];

function ElicitForm() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="mx-auto w-full max-w-[380px] overflow-hidden rounded-2xl border border-line-2 bg-surface shadow-lg"
    >
      <div className="border-b border-line px-4 py-3">
        <div className="font-mono text-[10.5px] uppercase tracking-[0.06em] text-ink-3">incidents server asks</div>
        <div className="mt-1 text-[14px] font-semibold text-ink">Add a resolution note for INC-142</div>
      </div>
      <div className="px-4 py-3.5">
        <div className="mb-1.5 text-[12.5px] font-medium text-ink-2">
          note <span className="text-ink-4">(required)</span>
        </div>
        <div className="rounded-lg border border-accent-line bg-surface px-3 py-2 text-[13px] text-ink shadow-[0_0_0_3px_var(--accent-soft)]">
          Rolled back deploy 4f2a.
        </div>
      </div>
      <div className="flex justify-end gap-2 border-t border-line bg-surface-2/60 px-4 py-3">
        <span className="inline-flex h-8 items-center rounded-full px-3 text-[12.5px] font-medium text-ink-3">Cancel</span>
        <span className="inline-flex h-8 items-center rounded-full border border-line-2 bg-surface px-3 text-[12.5px] font-medium text-ink-2">
          Decline
        </span>
        <span className="inline-flex h-8 items-center rounded-full bg-accent px-3 text-[12.5px] font-medium text-on-accent shadow-sm">
          Submit
        </span>
      </div>
    </motion.div>
  );
}

function NeedsInput() {
  return (
    <Figure title="When a tool needs your input" steps={elicitSteps}>
      {(step) => {
        const card = ELICIT_CODE[step];
        return (
          <div className="mx-auto grid max-w-[940px] items-start gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
            <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
              <div className="min-w-[340px]">
                <Sequence actors={ELICIT_ACTORS} messages={ELICIT_MESSAGES} step={ELICIT_UNTIL[step]} rowHeight={48} />
              </div>
            </div>
            {card ? (
              <CodeCard key={step} title={card.title} lang="json" code={card.code} highlight={card.hl} />
            ) : (
              <div className="flex min-h-[220px] items-center">
                <ElicitForm />
              </div>
            )}
          </div>
        );
      }}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* The lesson                                                          */
/* ------------------------------------------------------------------ */

const GOOD_TOOL = `{
  "name": "acknowledge_incident",
  "title": "Acknowledge incident",
  "description": "Acknowledge an open incident so on-call stops being paged. Use the incident id from list_incidents, e.g. INC-142.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "id": { "type": "string", "description": "Incident id, e.g. INC-142" },
      "note": { "type": "string", "description": "Optional note for the timeline" }
    },
    "required": ["id"]
  },
  "annotations": {
    "readOnlyHint": false,
    "destructiveHint": false,
    "idempotentHint": true
  }
}`;

export default function ToolsResourcesPrompts() {
  return (
    <>
      <Lead>
        An MCP server can offer three kinds of things. <b>Tools</b> are actions the model can take,{' '}
        <b>resources</b> are data the app can read, and <b>prompts</b> are templates you can pick. What separates them
        isn’t what they contain. It’s who decides when they are used.
      </Lead>

      <h2>Three primitives, three deciders</h2>
      <p>
        The specification calls these the server’s{' '}
        <Term def="The building blocks a server can offer. MCP has three: tools, resources and prompts.">primitives</Term>
        . Each comes with a list method, so a client can see what is on offer, and a method to use one item. Step
        through them with one incident-tracking server.
      </p>

      <WhoDecides />

      <p>
        The split decides where control sits. A tool can run at any moment the model chooses, which is why hosts often
        ask you before a risky one runs. A resource only reaches the model when the app puts it in the conversation,
        usually because you did something. A prompt runs only when you pick it.
      </p>

      <Table
        head={['', 'Tools', 'Resources', 'Prompts']}
        rows={[
          ['Decided by', 'the model', 'the app', 'you'],
          [
            'List them with',
            <code key="a">tools/list</code>,
            <code key="b">resources/list</code>,
            <code key="c">prompts/list</code>,
          ],
          [
            'Use one with',
            <code key="a">tools/call</code>,
            <code key="b">resources/read</code>,
            <code key="c">prompts/get</code>,
          ],
          ['Typical examples', 'search, create a ticket, send', 'files, records, logs', 'slash commands, workflows'],
        ]}
      />

      <h2>Explore a server</h2>
      <p>
        Here is an illustrative incident-management server, the kind a team might put in front of its on-call
        tooling. Click each item to see the request a client sends and the response that comes back.
      </p>

      <ServerExplorer />

      <p>
        Notice that a tool result is not a single value. <code>content</code> is a list of blocks, usually text, but
        it can also hold images, audio or links to resources. The model reads it like any other part of the
        conversation.
      </p>

      <h2>What makes a good tool</h2>
      <p>
        The model never sees your code. It sees the name, the description and the input schema, and that is all it has
        to decide whether and how to call the tool. Treat them as documentation written for a very literal reader.
      </p>

      <CodeBlock title="a tool definition, as tools/list returns it" lang="json" code={GOOD_TOOL} highlight={[4, 8, 11]} />

      <p>
        Say what the tool does and when to use it, give each input a description and an example, and mark the required
        ones. The{' '}
        <Term def="Optional hints about a tool’s behaviour: readOnlyHint, destructiveHint, idempotentHint and openWorldHint. Hosts may use them, for example to decide when to ask you first.">
          annotations
        </Term>{' '}
        describe behaviour: does it only read, can it destroy something, is it safe to repeat?
      </p>

      <Warning title="Annotations are claims, not guarantees">
        A host can use <code>readOnlyHint</code> to skip asking you before a call, but a malicious server can label
        anything read-only. The specification says clients must treat annotations as untrusted unless they come from a
        server you trust.
      </Warning>

      <h2>When a server needs something from you</h2>
      <p>
        Sometimes a server can’t finish without a human: a missing detail, a confirmation. MCP calls this{' '}
        <Term def="A way for a server to ask the user for input in the middle of a request, through a simple form the host shows.">
          elicitation
        </Term>
        . In the current protocol a server never sends requests of its own. It returns a result saying input is
        required, and the client asks you and tries again.
      </p>

      <NeedsInput />

      <p>
        The forms are kept simple on purpose: a flat list of text, number, yes-or-no and choice fields. Servers must
        not use them to ask for passwords, API keys or payment details. For sensitive steps, like signing in to
        another service, a URL mode sends you to that service’s own web page instead.
      </p>

      <Note title="Sampling and roots are on the way out">
        Earlier versions let servers borrow the host’s model (<b>sampling</b>) and ask which folders they may touch (
        <b>roots</b>). Both are deprecated as of <code>2026-07-28</code>: servers should call a model provider directly
        and take paths as tool arguments or configuration. You will still meet them in older servers.
      </Note>

      <Quiz
        question="You want the model to look up a customer’s order by itself, whenever it decides it needs to during a conversation. What should the server expose?"
        options={[
          'A resource, because an order is data',
          'A tool, because the model decides when to call it',
          'A prompt, because it adds text to the conversation',
          'An elicitation, because it asks for input',
        ]}
        answer={1}
        explain="Resources are data too, but the app decides when to read them. If the model should decide on its own, expose a tool, even if it only reads."
      />

      <Takeaways
        items={[
          <>
            <b>Tools</b> are actions the model chooses to call; <b>resources</b> are data the app chooses to read;{' '}
            <b>prompts</b> are templates you choose to run.
          </>,
          <>
            The model only sees a tool’s <b>name, description and schema</b>, so write them as documentation, and treat
            annotations from untrusted servers as claims.
          </>,
          <>
            A server that needs your input returns <b>input_required</b>; the client asks you with a simple form and
            retries the call with your answer.
          </>,
        ]}
      />
    </>
  );
}
