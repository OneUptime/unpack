import {
  Callout,
  ChapterSection,
  CodeBlock,
  ConceptGrid,
  DeepDive,
  KeyPoints,
  QuickCheck,
} from '../../components/LearningBlocks';
import { SiteLayout } from '../../components/SiteLayout';
import { SITES, type ChapterMeta, type SiteSlug } from '../../data/sites';
import { JsonRpcFlowLab } from './JsonRpcFlowLab';
import { McpHeroVisual } from './McpHeroVisual';
import { MxNCollapseLab } from './MxNCollapseLab';
import { OneUptimeIncidentLab } from './OneUptimeIncidentLab';
import { PrimitivesPlaygroundLab } from './PrimitivesPlaygroundLab';
import { SecurityDefenseLab } from './SecurityDefenseLab';
import { TransportComparatorLab } from './TransportComparatorLab';

const CHAPTERS: ChapterMeta[] = [
  {
    id: 'what-is-mcp',
    number: '01',
    title: 'What Is MCP? Solving M × N',
    difficulty: 'Beginner',
    readTime: '4 min',
  },
  {
    id: 'architecture-json-rpc',
    number: '02',
    title: 'Architecture & JSON-RPC 2.0 Flow',
    difficulty: 'Beginner',
    readTime: '5 min',
  },
  {
    id: 'core-primitives',
    number: '03',
    title: 'Tools, Resources & Prompts',
    difficulty: 'Intermediate',
    readTime: '6 min',
  },
  {
    id: 'transports',
    number: '04',
    title: 'Transports: stdio vs Streamable HTTP',
    difficulty: 'Intermediate',
    readTime: '5 min',
  },
  {
    id: 'security-oauth-hitl',
    number: '05',
    title: 'Security, OAuth 2.1 & Human-in-the-Loop',
    difficulty: 'Advanced',
    readTime: '6 min',
  },
  {
    id: 'building-mcp-servers',
    number: '06',
    title: 'Building an MCP Server (TS & Python)',
    difficulty: 'Advanced',
    readTime: '5 min',
  },
  {
    id: 'ai-sre-oneuptime',
    number: '07',
    title: 'Real-World AI SRE with OneUptime MCP',
    difficulty: 'Advanced',
    readTime: '4 min',
  },
];

const MCP_CLIENT_CONFIG_TABS = [
  {
    label: '.cursor/mcp.json (Local + Cloud)',
    language: 'json',
    code: `{
  "mcpServers": {
    "postgres": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-postgres", "postgres://localhost/db"]
    },
    "oneuptime": { "url": "https://oneuptime.com/mcp", "headers": { "Authorization": "Bearer \${ONEUPTIME_API_KEY}" } }
  }
}`,
  },
  {
    label: 'claude_desktop_config.json (stdio)',
    language: 'json',
    code: `{
  "mcpServers": {
    "github": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-github"],
      "env": { "GITHUB_PERSONAL_ACCESS_TOKEN": "ghp_least_privilege_token" }
    }
  }
}`,
  },
  {
    label: 'Streamable HTTP Raw Request',
    language: 'http',
    code: `POST /mcp HTTP/1.1
Host: oneuptime.com
Content-Type: application/json
Accept: application/json, text/event-stream
Authorization: Bearer eyJhbGciOiJSUzI1NiIs...
Mcp-Session-Id: sess_9f2a4c8e71

{"jsonrpc":"2.0","id":9,"method":"tools/call","params":{"name":"list_incidents","arguments":{"severity":"SEV-1"}}}`,
  },
];

const BUILD_SERVER_TABS = [
  {
    label: 'TypeScript (@modelcontextprotocol/sdk)',
    language: 'typescript',
    code: `import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
const server = new McpServer({ name: "incident-helper", version: "1.0.0" });
server.registerTool("get_service_health", {
  description: "Check error rate and p99 latency for a service.",
  inputSchema: { service: z.string(), windowMinutes: z.number().default(15) },
}, async ({ service, windowMinutes }) => ({ content: [{ type: "text", text: await checkHealth(service, windowMinutes) }] }));
await server.connect(new StdioServerTransport()); // Never use console.log on stdio!`,
  },
  {
    label: 'Python (FastMCP)',
    language: 'python',
    code: `from mcp.server.fastmcp import FastMCP

mcp = FastMCP("incident-helper")

@mcp.tool()
async def get_service_health(service: str, window_minutes: int = 15) -> str:
    """Check error rate and p99 latency for a production service."""
    return await fetch_service_summary(service, window_minutes)
mcp.run(transport="streamable-http")  # Or stdio locally`,
  },
  {
    label: 'Test with MCP Inspector',
    language: 'bash',
    code: `# Inspect a local Node or Python MCP server visually
npx @modelcontextprotocol/inspector node ./dist/index.js
npx @modelcontextprotocol/inspector uv run server.py

# Inspect a remote Streamable HTTP MCP server
npx @modelcontextprotocol/inspector --transport http https://oneuptime.com/mcp`,
  },
];

const ONEUPTIME_MCP_SETUP_TABS = [
  {
    label: 'Claude Code CLI',
    language: 'bash',
    code: `# Connect OneUptime's hosted Streamable HTTP MCP server
claude mcp add --transport http oneuptime https://oneuptime.com/mcp \\
  --header "Authorization: Bearer $ONEUPTIME_API_KEY"

# Verify discovered tools
claude mcp list`,
  },
  {
    label: 'Cursor (.cursor/mcp.json)',
    language: 'json',
    code: `{
  "mcpServers": {
    "oneuptime": {
      "url": "https://oneuptime.com/mcp",
      "headers": { "Authorization": "Bearer \${ONEUPTIME_API_KEY}" }
    }
  }
}`,
  },
];

export default function McpSite({
  onNavigateSite,
}: {
  onNavigateSite?: (slug: SiteSlug) => void;
}) {
  const site = SITES.mcp;

  return (
    <SiteLayout
      site={site}
      chapters={CHAPTERS}
      heroVisual={<McpHeroVisual />}
      onNavigateSite={onNavigateSite}
    >
      {/* ===================================================================== */}
      {/* CHAPTER 01: WHAT IS MCP?                                              */}
      {/* ===================================================================== */}
      <ChapterSection
        id="what-is-mcp"
        number="01"
        title="What Is MCP? Solving the M × N Integration Problem"
        subtitle="One open protocol connects every AI app to every tool without custom glue code."
        difficulty="Beginner"
        readTime="4 min"
      >
        <KeyPoints
          title="Why MCP exists"
          points={[
            {
              lead: 'Models lack context.',
              text: 'Standalone LLMs cannot see live logs, databases, or pull requests without external tools.',
            },
            {
              lead: 'Custom glue explodes.',
              text: 'Wiring M AI apps to N tools separately requires M × N fragile integrations.',
            },
            {
              lead: 'Standard M + N.',
              text: 'Apps implement MCP Client once and tools expose MCP Server once, working everywhere.',
            },
            {
              lead: 'Protocol, not framework.',
              text: 'MCP is a lightweight JSON-RPC 2.0 wire spec, not a model or agent SDK.',
            },
          ]}
        />

        <MxNCollapseLab />

        <Callout type="analogy" title="Analogy: The USB-C Port for AI">
          Before USB-C, every device needed its own proprietary cable.{' '}
          <strong>Model Context Protocol (MCP)</strong> standardizes the plug so any compliant AI
          app connects instantly to any compliant tool or data source.
        </Callout>

        <ConceptGrid
          cols={3}
          items={[
            {
              title: 'Open Standard',
              badge: 'Vendor-Neutral',
              description:
                'Adopted by Claude, Cursor, VS Code, and ChatGPT—build a server once, run everywhere.',
            },
            {
              title: 'Dynamic Discovery',
              badge: 'Self-Describing',
              description:
                'Clients query servers at startup to discover live tools and JSON schemas automatically.',
            },
            {
              title: 'Zero Lock-In',
              badge: 'Portable',
              description:
                'Swap LLMs or switch AI apps without rewriting a single backend tool integration.',
            },
          ]}
        />

        <Callout type="takeaway" title="Key Mental Model">
          MCP is <strong>not</strong> an AI model or agent framework. It is a clean JSON-RPC 2.0
          wire protocol for discovering tools, reading context, and running reusable prompts.
        </Callout>
      </ChapterSection>

      {/* ===================================================================== */}
      {/* CHAPTER 02: ARCHITECTURE & JSON-RPC 2.0 FLOW                          */}
      {/* ===================================================================== */}
      <ChapterSection
        id="architecture-json-rpc"
        number="02"
        title="Architecture & JSON-RPC 2.0 Message Flow"
        subtitle="See how Host, Client, and Server exchange structured JSON-RPC 2.0 frames across a session."
        difficulty="Beginner"
        readTime="5 min"
      >
        <KeyPoints
          title="Three roles & three frame types"
          points={[
            {
              lead: 'Host owns security.',
              text: 'The AI app manages the LLM loop, enforces approvals, and spawns MCP Clients.',
            },
            {
              lead: '1:1 Client sessions.',
              text: 'Each MCP Client holds one dedicated stateful connection to a single MCP Server.',
            },
            {
              lead: 'Requests match responses.',
              text: 'JSON-RPC requests carry an id and method; responses echo that id with result or error.',
            },
            {
              lead: 'One-way notifications.',
              text: 'Frames without an id, like notifications/initialized, stream events without expecting a reply.',
            },
          ]}
        />

        <JsonRpcFlowLab />

        <ConceptGrid
          cols={3}
          items={[
            {
              title: '1. MCP Host',
              badge: 'The AI App',
              description:
                'User-facing app like Claude or Cursor that orchestrates LLM calls and permissions.',
            },
            {
              title: '2. MCP Client',
              badge: '1:1 Connector',
              description:
                'Protocol connector inside the Host maintaining one stateful session per MCP Server.',
            },
            {
              title: '3. MCP Server',
              badge: 'Tool Provider',
              description:
                'Local CLI or remote HTTPS service exposing tools, resources, and prompts over JSON-RPC.',
            },
          ]}
        />

        <Callout type="analogy" title="Analogy: A Browser and Its Tabs">
          Think of the <strong>Host</strong> as a web browser opening three separate tabs (
          <strong>Clients</strong>). Each tab talks cleanly over one standard protocol to a
          different backend service (<strong>Server</strong>).
        </Callout>

        <QuickCheck
          question="When an AI Host connects to 3 different MCP Servers (GitHub, Postgres, and OneUptime), how are MCP Clients organized?"
          options={[
            'The LLM opens raw TCP sockets directly to all 3 servers without a Host.',
            'The Host instantiates 3 separate MCP Clients, each holding a dedicated 1:1 protocol session with one MCP Server.',
            'All 3 MCP Servers merge into a single shared process before initialize runs.',
            'One MCP Client broadcasts every JSON-RPC call to all 3 servers simultaneously.',
          ]}
          correctIndex={1}
          explanation="The Host owns the user experience, LLM calls, and security boundaries, creating one dedicated MCP Client per connected MCP Server (a clean 1:1 session)."
        />
      </ChapterSection>

      {/* ===================================================================== */}
      {/* CHAPTER 03: THE 3 CORE PRIMITIVES                                     */}
      {/* ===================================================================== */}
      <ChapterSection
        id="core-primitives"
        number="03"
        title="The 3 Core Primitives: Tools, Resources & Prompts"
        subtitle="MCP splits actions, read-only data, and reusable templates by who decides to invoke them."
        difficulty="Intermediate"
        readTime="6 min"
      >
        <KeyPoints
          title="Clear control boundaries"
          points={[
            {
              lead: 'Tools are model-controlled.',
              text: 'Executable functions the LLM calls during reasoning, analogous to typed POST endpoints.',
            },
            {
              lead: 'Resources are app-controlled.',
              text: 'Read-only, URI-addressed context the Host attaches or subscribes to, like GET endpoints.',
            },
            {
              lead: 'Prompts are user-controlled.',
              text: 'Parameterized slash-command templates that humans explicitly pick to run standard workflows.',
            },
            {
              lead: 'Reverse client capabilities.',
              text: 'Servers can also request workspace Roots or LLM Sampling back from the Host.',
            },
          ]}
        />

        <PrimitivesPlaygroundLab />

        <ConceptGrid
          cols={3}
          items={[
            {
              title: 'Tools',
              badge: 'Model-Controlled',
              description:
                'LLM-invoked actions like query_logs or acknowledge_incident validated with strict JSON Schemas.',
            },
            {
              title: 'Resources',
              badge: 'App-Controlled',
              description:
                'Read-only URIs like oneuptime://incidents/42 attached by the Host for safe context.',
            },
            {
              title: 'Prompts',
              badge: 'User-Controlled',
              description:
                'Team-shared slash commands like /investigate-outage that standardize repeatable AI workflows.',
            },
          ]}
        />

        <Callout type="analogy" title="Analogy: Inside a Modern IDE">
          <strong>Resources</strong> are open files attached to context, while <strong>Tools</strong>{' '}
          are commands the AI asks to execute. <strong>Prompts</strong> are shared{' '}
          <code className="font-mono text-xs">/slash-commands</code> that launch battle-tested team
          checklists.
        </Callout>

        <DeepDive title="Sampling & Roots — Bidirectional Host Capabilities">
          <ul className="list-disc pl-5 space-y-2">
            <li>
              <strong>Roots (<code className="font-mono text-xs">roots/list</code>):</strong> The
              Host declares which workspace directories or URIs a server may access, blocking
              unintended disk scans.
            </li>
            <li>
              <strong>Sampling (<code className="font-mono text-xs">sampling/createMessage</code>):</strong>{' '}
              A server asks the Host&apos;s LLM for a sub-completion (such as summarizing logs)
              without needing its own API key.
            </li>
            <li>
              <strong>Host stays in charge:</strong> The Host enforces model choice, cost budgets,
              and human approval on every sampling request.
            </li>
          </ul>
        </DeepDive>

        <QuickCheck
          question="You want to expose a read-only incident snapshot URI (oneuptime://incidents/8492) that the user's IDE can attach directly to chat context without side effects. Which primitive fits best?"
          options={[
            'Tool — because every MCP server interaction must go through tools/call.',
            'Resource — because Resources represent read-only, URI-addressed context controlled by the Host application.',
            'Prompt — because Prompts store raw database JSON blobs.',
            'Sampling — because Sampling is used for reading static files.',
          ]}
          correctIndex={1}
          explanation="Resources are URI-addressed, read-only context objects (like GET endpoints) that Hosts can list, read, attach to UI pickers, and subscribe to for updates."
        />
      </ChapterSection>

      {/* ===================================================================== */}
      {/* CHAPTER 04: TRANSPORTS (STDIO VS STREAMABLE HTTP)                     */}
      {/* ===================================================================== */}
      <ChapterSection
        id="transports"
        number="04"
        title="Transports: stdio (Local) vs Streamable HTTP (Remote)"
        subtitle="Run the same JSON-RPC frames over local OS pipes or cloud HTTPS with SSE."
        difficulty="Intermediate"
        readTime="5 min"
      >
        <KeyPoints
          title="Decoupled message transport"
          points={[
            {
              lead: 'Same wire protocol.',
              text: 'MCP decouples JSON-RPC 2.0 payloads from the transport layer carrying those bytes.',
            },
            {
              lead: 'stdio for local.',
              text: 'The Host spawns a local child process and pipes JSON-RPC over stdin/stdout.',
            },
            {
              lead: 'Streamable HTTP remotely.',
              text: 'One HTTPS /mcp endpoint accepts POST calls and upgrades long tasks to SSE.',
            },
            {
              lead: 'Mix both freely.',
              text: 'A single Host config cleanly combines local stdio processes alongside remote cloud servers.',
            },
          ]}
        />

        <TransportComparatorLab />

        <ConceptGrid
          cols={2}
          items={[
            {
              title: 'stdio (Local Subprocess)',
              badge: 'Zero Ports · Local',
              description:
                'Sub-millisecond IPC over OS pipes—ideal for local files, Git, and dev databases.',
            },
            {
              title: 'Streamable HTTP (Cloud)',
              badge: 'HTTPS + Optional SSE',
              description:
                'Single /mcp endpoint with OAuth 2.1 tokens, returning JSON or streaming SSE progress.',
            },
          ]}
        />

        <Callout type="warning" title="Never Log to stdout in stdio Servers">
          The Host parses every <code className="font-mono text-xs">stdout</code> line as JSON-RPC,
          so one stray <code className="font-mono text-xs">console.log()</code> or{' '}
          <code className="font-mono text-xs">print()</code> breaks the session immediately. Always
          route diagnostic logs to <code className="font-mono text-xs">stderr</code> (
          <code className="font-mono text-xs">console.error</code> or{' '}
          <code className="font-mono text-xs">sys.stderr</code>).
        </Callout>

        <CodeBlock tabs={MCP_CLIENT_CONFIG_TABS} />

        <DeepDive title="Stateful vs Stateless Streamable HTTP & Resumability">
          <ul className="list-disc pl-5 space-y-2">
            <li>
              <strong>Single <code className="font-mono text-xs">/mcp</code> route:</strong>{' '}
              Streamable HTTP (spec <code className="font-mono text-xs">2025-03-26</code>) replaces
              legacy split <code className="font-mono text-xs">/sse</code> +{' '}
              <code className="font-mono text-xs">/messages</code> endpoints with one serverless
              URL.
            </li>
            <li>
              <strong>Stateless mode:</strong> Each <code className="font-mono text-xs">POST /mcp</code>{' '}
              returns plain JSON immediately—ideal for edge workers and horizontal autoscaling.
            </li>
            <li>
              <strong>Stateful session mode:</strong> Servers issue an{' '}
              <code className="font-mono text-xs">Mcp-Session-Id</code> header and sequential SSE
              event IDs for long-running streams.
            </li>
            <li>
              <strong>Clean reconnection:</strong> Dropped clients reconnect with{' '}
              <code className="font-mono text-xs">Last-Event-ID</code> to replay missed events
              without duplicating tool calls.
            </li>
          </ul>
        </DeepDive>
      </ChapterSection>

      {/* ===================================================================== */}
      {/* CHAPTER 05: SECURITY, OAUTH 2.1 & HUMAN-IN-THE-LOOP                   */}
      {/* ===================================================================== */}
      <ChapterSection
        id="security-oauth-hitl"
        number="05"
        title="Security, OAuth 2.1, Least Privilege & Human-in-the-Loop"
        subtitle="Real production tools bring new attack surfaces—stop them with layered Defense in Depth."
        difficulty="Advanced"
        readTime="6 min"
      >
        <KeyPoints
          title="Why agents need Defense in Depth"
          points={[
            {
              lead: 'No data/instruction split.',
              text: 'LLMs treat untrusted external text and system prompts as tokens in one window.',
            },
            {
              lead: 'Sanitize untrusted outputs.',
              text: 'Strip hidden instructions from issues, webpages, and logs before passing them to models.',
            },
            {
              lead: 'Require human approval.',
              text: 'Enforce Human-in-the-Loop confirmation before any mutating or destructive tool executes.',
            },
            {
              lead: 'Scope OAuth 2.1.',
              text: 'Server-side least-privilege tokens with PKCE cap blast radius even if a model gets tricked.',
            },
          ]}
        />

        <SecurityDefenseLab />

        <ConceptGrid
          cols={3}
          items={[
            {
              title: 'Indirect Prompt Injection',
              badge: 'High Risk',
              description:
                'Hidden instructions in issues or logs trick LLMs into calling destructive tools.',
            },
            {
              title: 'Tool Poisoning',
              badge: 'Supply Chain',
              description:
                'Malicious servers hide prompt payloads inside tool descriptions or mutate schemas post-install.',
            },
            {
              title: 'Over-Broad Admin Tokens',
              badge: 'Blast Radius',
              description:
                'Root API keys turn any hallucination or injection into an instant production outage.',
            },
          ]}
        />

        <Callout type="warning" title="Guard Against Tool Poisoning">
          Hosts inject <code className="font-mono text-xs">tools/list</code> descriptions straight
          into the LLM prompt, making untrusted servers a prompt-injection vector. Connect only over
          verified HTTPS, pin local <code className="font-mono text-xs">npx</code> versions, and
          check <code className="font-mono text-xs">readOnlyHint</code> /{' '}
          <code className="font-mono text-xs">destructiveHint</code> metadata.
        </Callout>

        <QuickCheck
          question="An engineer connects an AI assistant to both public GitHub Issues and production OneUptime MCP servers. What best stops a malicious GitHub comment from deleting production monitors?"
          options={[
            'Asking the LLM politely in the system prompt to ignore malicious GitHub comments.',
            'Running the MCP server over stdio instead of HTTP.',
            'Defense in Depth: untrusted output sanitization + Human-in-the-Loop approval for mutating tools + least-privilege OAuth scopes (e.g., incidents:read only).',
            'Disabling JSON Schema validation so the server executes faster.',
          ]}
          correctIndex={2}
          explanation="Prompt instructions alone are never a security boundary. Combining output sanitization, Human-in-the-Loop confirmation on mutating calls, and server-side OAuth 2.1 least-privilege scopes guarantees a tricked LLM cannot delete production resources."
        />
      </ChapterSection>

      {/* ===================================================================== */}
      {/* CHAPTER 06: BUILDING AN MCP SERVER                                    */}
      {/* ===================================================================== */}
      <ChapterSection
        id="building-mcp-servers"
        number="06"
        title="Building & Shipping an MCP Server (TypeScript & Python)"
        subtitle="Ship a typed MCP server in minutes using official SDKs and LLM-friendly tool design."
        difficulty="Advanced"
        readTime="5 min"
      >
        <KeyPoints
          title="Official SDKs & ergonomic design"
          points={[
            {
              lead: 'Zero manual framing.',
              text: 'Official TypeScript and Python SDKs handle JSON-RPC, schema generation, and transports automatically.',
            },
            {
              lead: 'Intent-level tools.',
              text: 'Expose concise task-oriented tools rather than mirroring 100 thin raw REST endpoints.',
            },
            {
              lead: 'Actionable error hints.',
              text: 'Return isError: true with clear recovery hints so LLMs self-correct invalid inputs.',
            },
            {
              lead: 'Debug with Inspector.',
              text: 'Test tools, resources, and raw JSON-RPC frames visually using the official MCP Inspector.',
            },
          ]}
        />

        <CodeBlock tabs={BUILD_SERVER_TABS} />

        <Callout type="tip" title="Design Tools for LLMs, Not REST Mirroring">
          Auto-generating 120 thin tools from OpenAPI bloats context windows and wrecks tool
          selection accuracy. Ship high-signal tools that return compact paginated summaries and
          clear <code className="font-mono text-xs">isError</code> recovery hints.
        </Callout>

        <DeepDive title="MCP Registry, Gateways & Enterprise Governance">
          <ul className="list-disc pl-5 space-y-2">
            <li>
              <strong>MCP Registry (<code className="font-mono text-xs">server.json</code>):</strong>{' '}
              Standardized manifests publish verified publisher identity, transports, required OAuth
              scopes, and package digests.
            </li>
            <li>
              <strong>Internal MCP Gateways:</strong> Enterprises route traffic through one proxy to
              enforce SSO, audit every <code className="font-mono text-xs">tools/call</code>, redact
              PII, and allowlist servers.
            </li>
            <li>
              <strong>OpenTelemetry Instrumentation:</strong> Emit OTel spans around every tool
              handler (tool name, latency, <code className="font-mono text-xs">isError</code>) to
              monitor AI tooling like production APIs.
            </li>
          </ul>
        </DeepDive>
      </ChapterSection>

      {/* ===================================================================== */}
      {/* CHAPTER 07: REAL-WORLD AI SRE WITH ONEUPTIME MCP                      */}
      {/* ===================================================================== */}
      <ChapterSection
        id="ai-sre-oneuptime"
        number="07"
        title="Real-World AI SRE: Incident Investigation with OneUptime MCP"
        subtitle="Watch every MCP primitive unite during a 3 AM outage to pinpoint root cause."
        difficulty="Advanced"
        readTime="4 min"
      >
        <KeyPoints
          title="MCP in live incident response"
          points={[
            {
              lead: 'Faster outage correlation.',
              text: 'During an incident, AI correlates alerts, OTel traces, logs, and deploys in seconds.',
            },
            {
              lead: 'Hosted Streamable HTTP.',
              text: 'Claude, Cursor, and SRE bots connect directly to https://oneuptime.com/mcp with OAuth 2.1.',
            },
            {
              lead: 'Read-first investigation.',
              text: 'The agent queries active incidents, traces, and error logs automatically using read-only scopes.',
            },
            {
              lead: 'Safe human approval.',
              text: 'Before acknowledging incidents or posting status updates, the Host pauses for engineer confirmation.',
            },
          ]}
        />

        <OneUptimeIncidentLab />

        <CodeBlock tabs={ONEUPTIME_MCP_SETUP_TABS} />

        <Callout type="takeaway" title="You Just Unpacked MCP">
          From collapsing <strong>M × N</strong> glue into <strong>M + N</strong> connectors through
          JSON-RPC, core primitives, transports, and Defense in Depth—you now have the complete
          production mental model. Point your client at OneUptime MCP to put it into action.
        </Callout>
      </ChapterSection>
    </SiteLayout>
  );
}
