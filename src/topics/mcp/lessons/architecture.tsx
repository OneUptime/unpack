import React, { useState } from 'react';
import {
  Bot,
  Cloud,
  Database,
  EyeOff,
  GitBranch,
  Laptop,
  MessageSquare,
  Plug,
  Server,
  ShieldCheck,
  Siren,
  Sparkles,
} from 'lucide-react';
import {
  Chip,
  CodeCard,
  Controls,
  Deeper,
  Figure,
  Group,
  InProduction,
  Lead,
  Node,
  Note,
  Quiz,
  SceneLabel,
  Sequence,
  Takeaways,
  Term,
  Toggle,
  type SeqActor,
  type SeqMessage,
} from '../../../learn';
import { ClientPlug, ServerLanes, type Lane } from '../figures/parts';

/* ------------------------------------------------------------------ */
/* Figure 1: who's who                                                 */
/* ------------------------------------------------------------------ */

const roleSteps = [
  <>
    The <b>host</b> is the app you use: a chat app, an IDE, an agent. It holds the model and the whole conversation,
    and it makes the decisions.
  </>,
  <>
    <b>Servers</b> are small programs, each in front of one system: a code repository, a database, an incident
    tracker.
  </>,
  <>
    For every server, the host starts one <b>client</b>. Each client holds a single connection and speaks MCP on the
    host’s behalf.
  </>,
  <>
    Servers are <b>isolated</b>. Each sees only the requests sent to it, never the conversation and never the other
    servers.
  </>,
  <>
    A server can be a <b>local</b> process the host starts on your machine, or a <b>remote</b> service on the
    internet. The messages are the same.
  </>,
];

const SERVERS = [
  { key: 'code', icon: GitBranch, label: 'Code', local: true },
  { key: 'db', icon: Database, label: 'Database', local: true },
  { key: 'inc', icon: Siren, label: 'Incidents', local: false },
];

function Roles() {
  return (
    <Figure title="Who’s who in an MCP setup" steps={roleSteps}>
      {(step) => {
        const lanes: Lane[] = SERVERS.map((s) => ({
          key: s.key,
          icon: s.icon,
          label: s.label,
          sub:
            step === 3 ? (
              <span className="inline-flex items-center gap-1">
                <EyeOff className="size-3" /> no chat history
              </span>
            ) : step === 4 ? (
              <span className="inline-flex items-center gap-1">
                {s.local ? <Laptop className="size-3" /> : <Cloud className="size-3" />}
                {s.local ? 'local process' : 'remote service'}
              </span>
            ) : (
              'MCP server'
            ),
          active: step === 1,
          dim: step === 0,
          lit: step === 2 || step === 4,
          wire: step === 4 ? (s.local ? 'stdio' : 'HTTP') : undefined,
          wireMobile: step === 4 ? (s.local ? 'stdio' : 'HTTP') : undefined,
        }));
        return (
          <div className="ltr mx-auto flex w-full max-w-[680px] flex-col sm:flex-row sm:items-stretch">
            <Group
              label="Host · your AI app"
              icon={Bot}
              dashed={false}
              active={step === 0}
              className="w-full bg-surface/70 sm:w-[46%] sm:shrink-0"
            >
              <div className="grid gap-2 sm:gap-3 sm:pe-6">
                <Node icon={Sparkles} label="Model" sub="reads, decides" size="sm" />
                <Node
                  icon={MessageSquare}
                  label="Conversation"
                  sub="never leaves the host"
                  size="sm"
                  active={step === 3}
                />
                <Node icon={ShieldCheck} label="Your approvals" sub="asks before tools run" size="sm" />
              </div>
            </Group>
            <ServerLanes
              lanes={lanes}
              plug={() => <ClientPlug lit={step === 2} />}
              className="sm:min-w-0 sm:flex-1"
            />
          </div>
        );
      }}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 2: a client meets a server                                   */
/* ------------------------------------------------------------------ */

const ACTORS: SeqActor[] = [
  { key: 'client', label: 'Client', sub: 'in the host', icon: Plug },
  { key: 'server', label: 'Server', sub: 'incidents', icon: Server },
];

const MESSAGES: SeqMessage[] = [
  { from: 'client', to: 'server', label: 'server/discover' },
  { from: 'server', to: 'client', label: 'capabilities', reply: true },
  { from: 'client', to: 'server', label: 'tools/list' },
  { from: 'server', to: 'client', label: 'tools', reply: true },
  { from: 'client', to: 'server', label: 'tools/call' },
  { from: 'server', to: 'client', label: 'result', reply: true },
];

const DISCOVER = `{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "server/discover",
  "params": {
    "_meta": {
      "io.modelcontextprotocol/protocolVersion": "2026-07-28",
      "io.modelcontextprotocol/clientCapabilities": {},
      "io.modelcontextprotocol/clientInfo": {
        "name": "my-ide", "version": "4.2.0"
      }
    }
  }
}`;

const DISCOVERED = `{
  "jsonrpc": "2.0",
  "id": 1,
  "result": {
    "resultType": "complete",
    "supportedVersions": ["2026-07-28"],
    "capabilities": {
      "tools": {},
      "resources": {}
    },
    "_meta": {
      "io.modelcontextprotocol/serverInfo": {
        "name": "incidents", "version": "1.3.0"
      }
    },
    "ttlMs": 3600000,
    "cacheScope": "public"
  }
}`;

const LIST = `{
  "jsonrpc": "2.0",
  "id": 2,
  "method": "tools/list",
  "params": {
    "_meta": {
      "io.modelcontextprotocol/protocolVersion": "2026-07-28",
      "io.modelcontextprotocol/clientCapabilities": {
        "elicitation": {}
      },
      "io.modelcontextprotocol/clientInfo": {
        "name": "my-ide", "version": "4.2.0"
      }
    }
  }
}`;

const LISTED = `{
  "jsonrpc": "2.0",
  "id": 2,
  "result": {
    "resultType": "complete",
    "tools": [{
      "name": "list_incidents",
      "description": "List incidents, newest first.",
      "inputSchema": {
        "type": "object",
        "properties": {
          "status": { "type": "string", "enum": ["open", "resolved"] }
        }
      }
    }],
    "ttlMs": 300000,
    "cacheScope": "public"
  }
}`;

const CALL = `{
  "jsonrpc": "2.0",
  "id": 3,
  "method": "tools/call",
  "params": {
    "name": "list_incidents",
    "arguments": { "status": "open" },
    "_meta": {
      "io.modelcontextprotocol/protocolVersion": "2026-07-28",
      "io.modelcontextprotocol/clientCapabilities": {
        "elicitation": {}
      }
    }
  }
}`;

const meetSteps = [
  <>
    A client can start by asking the server to describe itself with <code>server/discover</code>. It’s optional, but
    cheap. Note the <code>_meta</code> block: every request carries one.
  </>,
  <>
    The server answers with the protocol <b>versions</b> it supports, its <b>capabilities</b> (here: tools and
    resources) and its name. The client may cache this for an hour.
  </>,
  <>
    Next, <code>tools/list</code>. Like every request, it says which protocol version the client speaks and what it can
    do. This client can ask you questions: <code>elicitation</code>.
  </>,
  <>
    The server returns its tools: a <b>name</b>, a <b>description</b> for the model and a <b>JSON Schema</b> for the
    inputs.
  </>,
  <>
    Calls work the same way. No session was ever opened, so <b>any copy</b> of this server could have answered any of
    these requests.
  </>,
];

const MEET_CODE = [
  { title: 'client → server', code: DISCOVER, hl: [4, 6, 7, 8] },
  { title: 'server → client', code: DISCOVERED, hl: [6, 7, 8, 9, 10, 16] },
  { title: 'client → server', code: LIST, hl: [4, 7, 8, 9] },
  { title: 'server → client', code: LISTED, hl: [7, 8, 9] },
  { title: 'client → server', code: CALL, hl: [4, 6, 7, 8] },
];

const MEET_UNTIL = [0, 1, 2, 3, 5];

function FirstContact() {
  return (
    <Figure title="A client meets a server" steps={meetSteps}>
      {(step) => (
        <div className="mx-auto grid max-w-[900px] items-start gap-6 lg:grid-cols-[minmax(0,0.75fr)_minmax(0,1.25fr)]">
          <Sequence actors={ACTORS} messages={MESSAGES} step={MEET_UNTIL[step]} rowHeight={50} />
          <CodeCard title={MEET_CODE[step].title} lang="json" code={MEET_CODE[step].code} highlight={MEET_CODE[step].hl} />
        </div>
      )}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 3: capabilities decide what works                            */
/* ------------------------------------------------------------------ */

interface Caps {
  tools: boolean;
  resources: boolean;
  prompts: boolean;
  elicitation: boolean;
}

const DEFAULT_CAPS: Caps = { tools: true, resources: true, prompts: false, elicitation: false };

type Outcome = 'ok' | 'no-method' | 'no-client-cap';

const REQUESTS: { method: string; detail?: string; outcome: (c: Caps) => Outcome }[] = [
  { method: 'tools/list', outcome: (c) => (c.tools ? 'ok' : 'no-method') },
  { method: 'tools/call', detail: 'list_incidents', outcome: (c) => (c.tools ? 'ok' : 'no-method') },
  {
    method: 'tools/call',
    detail: 'resolve_incident · asks you for a note',
    outcome: (c) => (!c.tools ? 'no-method' : c.elicitation ? 'ok' : 'no-client-cap'),
  },
  { method: 'resources/read', detail: 'incident://INC-142', outcome: (c) => (c.resources ? 'ok' : 'no-method') },
  { method: 'prompts/get', detail: 'postmortem', outcome: (c) => (c.prompts ? 'ok' : 'no-method') },
];

function serverCapsJson(c: Caps) {
  const keys = (['tools', 'resources', 'prompts'] as const).filter((k) => c[k]);
  if (keys.length === 0) return '"capabilities": {}';
  return ['"capabilities": {', ...keys.map((k, i) => `  "${k}": {}${i < keys.length - 1 ? ',' : ''}`), '}'].join('\n');
}

function clientCapsJson(c: Caps) {
  return c.elicitation ? '"clientCapabilities": {\n  "elicitation": {}\n}' : '"clientCapabilities": {}';
}

function CapabilityLab() {
  const [caps, setCaps] = useState<Caps>(DEFAULT_CAPS);
  const set = (k: keyof Caps) => (v: boolean) => setCaps((c) => ({ ...c, [k]: v }));
  return (
    <Figure
      title="Capabilities decide what works"
      kind="play"
      onReset={() => setCaps(DEFAULT_CAPS)}
      controls={
        <Controls>
          <div className="flex flex-col gap-2.5">
            <span className="text-[13px] font-medium text-ink-2">The server offers</span>
            <div className="flex flex-wrap gap-x-5 gap-y-2">
              <Toggle label="tools" checked={caps.tools} onChange={set('tools')} />
              <Toggle label="resources" checked={caps.resources} onChange={set('resources')} />
              <Toggle label="prompts" checked={caps.prompts} onChange={set('prompts')} />
            </div>
          </div>
          <div className="flex flex-col gap-2.5">
            <span className="text-[13px] font-medium text-ink-2">The client can</span>
            <Toggle label="ask you questions (elicitation)" checked={caps.elicitation} onChange={set('elicitation')} />
          </div>
        </Controls>
      }
    >
      <div className="mx-auto grid max-w-[860px] items-start gap-6 md:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
        <div className="grid gap-3">
          <CodeCard title="server/discover result" lang="json" code={serverCapsJson(caps)} />
          <CodeCard title="_meta of every request" lang="json" code={clientCapsJson(caps)} />
        </div>
        <div className="overflow-hidden rounded-2xl border border-line-2 bg-surface shadow-sm">
          <div className="border-b border-line bg-surface-2/60 px-3.5 py-2 font-mono text-[11px] text-ink-3">
            what happens when the client sends…
          </div>
          {REQUESTS.map((r, i) => {
            const o = r.outcome(caps);
            return (
              <div
                key={i}
                className={`flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 px-3.5 py-2.5 ${i > 0 ? 'border-t border-line' : ''}`}
              >
                <span className="min-w-0 font-mono text-[12px] text-ink">
                  {r.method}
                  {r.detail && <span className="text-ink-3"> {r.detail}</span>}
                </span>
                {o === 'ok' ? (
                  <Chip tone="accent">answered</Chip>
                ) : o === 'no-method' ? (
                  <Chip tone="warn">-32601 method not found</Chip>
                ) : (
                  <Chip tone="warn">-32021 client can’t ask you</Chip>
                )}
              </div>
            );
          })}
        </div>
      </div>
      <SceneLabel className="!text-[14px]">
        {caps.tools && !caps.elicitation ? (
          <>
            <code>resolve_incident</code> needs to ask you for a note, but this client never said it can ask questions,
            so the server refuses rather than guess.
          </>
        ) : (
          <>Each side uses only what the other declared. Anything else fails fast with a clear error, not a surprise.</>
        )}
      </SceneLabel>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* The lesson                                                          */
/* ------------------------------------------------------------------ */

export default function Architecture() {
  return (
    <>
      <Lead>
        Every MCP setup has the same three roles. The <b>host</b> is the AI app you use. Inside it, a <b>client</b>{' '}
        holds the connection to one <b>server</b>, a small program that offers tools and data. Get these three straight
        and the rest of MCP falls into place.
      </Lead>

      <h2>Three roles: host, client and server</h2>
      <p>
        The host is the application: Claude Desktop, an IDE, an agent you wrote yourself. It owns the model, the
        conversation and the decisions: which servers to connect to, which tool calls need your approval and what the
        model gets to see.
      </p>
      <p>
        For each server, the host creates a client, and each client talks to exactly one server. The split looks
        fussy, but it keeps every connection separate: one server can crash, hang or misbehave without touching the
        others.
      </p>

      <Roles />

      <p>
        Isolation is a design rule, not an accident. The specification says servers should not be able to read the
        whole conversation or see into other servers. A server only ever sees what the host chooses to send it,
        usually a single request with a few arguments.
      </p>

      <Note title="The model never talks to servers">
        The model has no connection of its own. When it wants a tool, it writes a request in its reply, and the host
        decides whether to pass it to the right client. Everything flows through the host.
      </Note>

      <h2>Every request stands on its own</h2>
      <p>
        Client and server exchange{' '}
        <Term def="A tiny standard for remote calls written in JSON. A request has a method name, parameters and an id; the response carries the same id with either a result or an error.">
          JSON-RPC
        </Term>{' '}
        messages: a request with a <code>method</code> and an <code>id</code>, and a response with the same{' '}
        <code>id</code>. In the current version of MCP, <code>2026-07-28</code>, there is no setup phase. Every request
        carries a <code>_meta</code> block that says which protocol version the client speaks and what it can do, so
        the server can answer it with no memory of earlier messages.
      </p>

      <FirstContact />

      <p>
        Because nothing depends on a previous message, a remote server can sit behind a load balancer and a request can
        land on any copy of it. A crashed local server can be restarted mid-conversation. The client simply sends the
        next request.
      </p>

      <Deeper title="Meeting an older server: the initialize handshake">
        <p>
          Versions up to <code>2025-11-25</code> began every connection with a handshake. The client sent{' '}
          <code>initialize</code> with its version and capabilities, the server replied with its own, and the client
          confirmed with <code>notifications/initialized</code>. Everything after relied on that agreement, and over
          HTTP the server issued a session ID to tie requests together.
        </p>
        <p>
          Plenty of servers still work that way. Current clients usually try <code>server/discover</code> first and
          fall back to <code>initialize</code> if the server doesn’t understand it, and the official SDKs can serve
          both styles from the same code.
        </p>
      </Deeper>

      <h2>Capabilities: who can do what</h2>
      <p>
        <Term def="A declaration of the optional features one side supports, such as tools, resources or prompts for a server, or elicitation for a client.">
          Capabilities
        </Term>{' '}
        are how both sides avoid surprises. A server declares what it offers: <code>tools</code>,{' '}
        <code>resources</code>, <code>prompts</code>. A client declares what it can handle, such as{' '}
        <code>elicitation</code>, which lets a server ask you a question in the middle of a tool call. Neither side
        uses a feature the other didn’t declare. Switch them on and off and watch what still works.
      </p>

      <CapabilityLab />

      <InProduction title="Cache what the server tells you">
        Results of <code>server/discover</code> and the list methods come with <code>ttlMs</code>, how long they stay
        fresh, and <code>cacheScope</code>, whether they may be shared between users. A busy host reuses them instead
        of asking again on every turn, which keeps both the host and the server fast.
      </InProduction>

      <Quiz
        question="An IDE connects to five MCP servers: three run on your laptop and two are remote. How many MCP clients does it run?"
        options={[
          'One, shared by all five servers',
          'Two: one for local servers, one for remote',
          'Five: one per server',
          'Three: remote servers don’t need a client',
        ]}
        answer={2}
        explain="A client holds exactly one connection to one server, whatever the transport. Five servers means five clients, all inside the one host."
      />

      <Takeaways
        items={[
          <>
            The <b>host</b> is the app you use. It owns the model, the conversation and your approvals, and runs{' '}
            <b>one client per server</b>.
          </>,
          <>
            <b>Servers</b> are small, isolated programs. Each sees only the requests sent to it, never the conversation
            or the other servers.
          </>,
          <>
            Every request carries its <b>protocol version</b> and the client’s <b>capabilities</b>, so there’s no
            handshake to keep; servers describe themselves with <code>server/discover</code>.
          </>,
        ]}
      />
    </>
  );
}
