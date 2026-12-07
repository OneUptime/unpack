import { SiteLayout } from '../../components/SiteLayout';
import {
  Callout,
  ChapterSection,
  CodeBlock,
  ConceptGrid,
  DeepDive,
  QuickCheck,
} from '../../components/LearningBlocks';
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
    "postgres-local": {
      "command": "npx",
      "args": [
        "-y",
        "@modelcontextprotocol/server-postgres",
        "postgresql://localhost:5432/orders_dev"
      ]
    },
    "oneuptime": {
      "url": "https://oneuptime.com/mcp",
      "headers": {
        "Authorization": "Bearer \${ONEUPTIME_API_KEY}"
      }
    }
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
      "env": {
        "GITHUB_PERSONAL_ACCESS_TOKEN": "ghp_your_least_privilege_token"
      }
    },
    "filesystem": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-filesystem", "/Users/dev/workspace"]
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

{
  "jsonrpc": "2.0",
  "id": 9,
  "method": "tools/call",
  "params": {
    "name": "list_incidents",
    "arguments": { "state": "active", "severity": "SEV-1" }
  }
}`,
  },
];

const BUILD_SERVER_TABS = [
  {
    label: 'TypeScript (@modelcontextprotocol/sdk)',
    language: 'typescript',
    code: `import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";

const server = new McpServer({
  name: "incident-helper",
  version: "1.0.0",
});

// 1. Register a Tool (Model-Controlled) with strict Zod schema
server.registerTool(
  "get_service_health",
  {
    title: "Get Service Health",
    description:
      "Check live error rate, p99 latency, and active incidents for a production service.",
    inputSchema: {
      service: z.string().describe("Service name, e.g. checkout-svc"),
      windowMinutes: z.number().min(1).max(60).default(15),
    },
  },
  async ({ service, windowMinutes }) => {
    const stats = await fetchServiceMetrics(service, windowMinutes);
    if (!stats) {
      // Return isError: true so the LLM can self-correct the service name
      return {
        isError: true,
        content: [{ type: "text", text: \`Unknown service "\${service}".\` }],
      };
    }
    return {
      content: [
        {
          type: "text",
          text: \`\${service} (\${windowMinutes}m): errorRate=\${stats.errorRate}%, p99=\${stats.p99Ms}ms\`,
        },
      ],
    };
  },
);

// 2. Connect over stdio (NEVER use console.log — log to console.error!)
const transport = new StdioServerTransport();
await server.connect(transport);
console.error("incident-helper MCP server listening on stdio");`,
  },
  {
    label: 'Python (FastMCP)',
    language: 'python',
    code: `from mcp.server.fastmcp import FastMCP

# FastMCP turns Python type hints & docstrings into JSON Schemas automatically
mcp = FastMCP("incident-helper")


@mcp.tool()
async def get_service_health(service: str, window_minutes: int = 15) -> str:
    """Check live error rate and p99 latency for a production service."""
    stats = await fetch_service_metrics(service, window_minutes)
    return (
        f"{service} ({window_minutes}m): "
        f"error_rate={stats.error_rate}%, p99={stats.p99_ms}ms"
    )


@mcp.resource("oneuptime://services/{service}/runbook")
async def service_runbook(service: str) -> str:
    """Read-only markdown runbook for an on-call engineer or AI host."""
    return await load_runbook_markdown(service)


@mcp.prompt()
def investigate_outage(incident_id: str) -> str:
    """Reusable slash-command prompt for structured incident triage."""
    return (
        f"Investigate incident {incident_id}: inspect error traces, "
        "correlate recent deploys, and propose the safest rollback."
    )


if __name__ == "__main__":
    # Supports stdio locally or streamable-http for remote deployment
    mcp.run(transport="streamable-http")`,
  },
  {
    label: 'Test with MCP Inspector',
    language: 'bash',
    code: `# Launch the official visual debugger to inspect tools, resources & raw JSON-RPC frames
npx @modelcontextprotocol/inspector node ./dist/index.js

# Or inspect a Python FastMCP server directly
npx @modelcontextprotocol/inspector uv run server.py

# Or test a remote Streamable HTTP MCP server
npx @modelcontextprotocol/inspector --transport http https://oneuptime.com/mcp`,
  },
];

const ONEUPTIME_MCP_SETUP_TABS = [
  {
    label: 'Claude Code CLI',
    language: 'bash',
    code: `# Add OneUptime's remote Streamable HTTP MCP server in one command
claude mcp add --transport http oneuptime https://oneuptime.com/mcp \\
  --header "Authorization: Bearer $ONEUPTIME_API_KEY"

# Verify tools discovered from OneUptime MCP
claude mcp list`,
  },
  {
    label: 'Cursor (.cursor/mcp.json)',
    language: 'json',
    code: `{
  "mcpServers": {
    "oneuptime": {
      "url": "https://oneuptime.com/mcp",
      "headers": {
        "Authorization": "Bearer \${ONEUPTIME_API_KEY}"
      }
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
        subtitle="Why even the smartest AI model is blind without live context — and how one open protocol eliminates endless custom glue code."
        difficulty="Beginner"
        readTime="4 min"
      >
        <p>
          Out of the box, a Large Language Model (LLM) is like a brilliant engineer locked inside an
          empty room with no internet connection and no access to your company&apos;s tools. It knows
          programming languages and architecture patterns up to its training cutoff, but it has no
          idea what failed in your checkout service three minutes ago, which rows live in your
          Postgres database, or which pull request just merged on GitHub.
        </p>

        <p>
          To make AI genuinely useful, developers started wiring models directly to external systems.
          The catch? Every AI application invented its own proprietary plugin format. If your team
          uses <strong>5 AI apps</strong> (Claude, Cursor, VS Code, ChatGPT, and an internal agent)
          and wants them connected to <strong>6 systems</strong> (GitHub, Postgres, Slack,
          OneUptime, Linear, Sentry), someone has to build and maintain{' '}
          <strong>5 × 6 = 30 fragile custom integrations</strong>.
        </p>

        <Callout type="analogy" title="The USB-C Port for AI Applications">
          <p>
            Remember the drawer full of proprietary phone chargers, printer cables, and monitor
            dongles? Before USB-C, every device maker invented its own connector.{' '}
            <strong>Model Context Protocol (MCP)</strong> is the USB-C port for AI: AI applications
            implement the <em>MCP Client</em> side once, tool and data providers implement an{' '}
            <em>MCP Server</em> once, and any compliant AI app can instantly plug into any compliant
            tool — collapsing <strong>M × N</strong> custom adapters into <strong>M + N</strong>{' '}
            reusable connectors.
          </p>
        </Callout>

        <MxNCollapseLab />

        <ConceptGrid
          cols={3}
          items={[
            {
              title: 'Open Standard',
              badge: 'Vendor-Neutral',
              description:
                'Originated by Anthropic and adopted across Claude, Cursor, VS Code, ChatGPT, and open-source agent frameworks. Build an MCP server once and every host speaks to it.',
            },
            {
              title: 'Dynamic Discovery',
              badge: 'Self-Describing',
              description:
                'Clients do not hardcode API routes. On startup, the client asks the server "what tools and data do you expose?" and receives live schemas automatically.',
            },
            {
              title: 'Clean Separation',
              badge: 'Zero Lock-In',
              description:
                'Swap your underlying LLM (Claude, GPT, Gemini, local Llama) or move from Cursor to an internal SRE bot without rewriting a single integration.',
            },
          ]}
        />

        <Callout type="takeaway" title="Key Mental Model">
          MCP is <strong>not</strong> an AI model and <strong>not</strong> an agent framework. It is
          a lightweight wire protocol (built on JSON-RPC 2.0) that standardizes how AI applications
          discover and call external tools, read structured context, and run reusable prompts.
        </Callout>
      </ChapterSection>

      {/* ===================================================================== */}
      {/* CHAPTER 02: ARCHITECTURE & JSON-RPC 2.0 FLOW                          */}
      {/* ===================================================================== */}
      <ChapterSection
        id="architecture-json-rpc"
        number="02"
        title="Architecture & JSON-RPC 2.0 Message Flow"
        subtitle="Meet the three roles inside every MCP session — Host, Client, and Server — and watch real JSON-RPC 2.0 frames move across the wire."
        difficulty="Beginner"
        readTime="5 min"
      >
        <p>
          Many beginners confuse the <strong>MCP Host</strong> with the <strong>MCP Client</strong>.
          Keeping the three architectural roles distinct makes the entire protocol click immediately:
        </p>

        <ConceptGrid
          cols={3}
          items={[
            {
              title: '1. MCP Host',
              badge: 'The AI App',
              description:
                'The user-facing application (like Claude Desktop, Cursor, VS Code, or your web agent). It manages the LLM conversation, enforces permissions/approvals, and spawns MCP Clients.',
            },
            {
              title: '2. MCP Client',
              badge: '1:1 Connector',
              description:
                'A lightweight protocol component living inside the Host. Each MCP Client maintains a dedicated 1:1 stateful session with exactly one MCP Server.',
            },
            {
              title: '3. MCP Server',
              badge: 'Tool Provider',
              description:
                'A small program (local CLI or remote HTTPS service like oneuptime.com/mcp) that exposes Tools, Resources, and Prompts backed by databases, files, or cloud APIs.',
            },
          ]}
        />

        <p>
          Think of a web browser (the <strong>Host</strong>) opening three separate tabs (three{' '}
          <strong>MCP Clients</strong>), each talking over a clean protocol to a different web
          service (three <strong>MCP Servers</strong>: GitHub, Postgres, OneUptime). Every message
          flowing between a Client and Server is a plain <strong>JSON-RPC 2.0</strong> object:
        </p>

        <ul className="list-disc pl-6 space-y-1.5 text-sm sm:text-[15px]">
          <li>
            <strong>Request</strong> — includes <code className="font-mono text-xs px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-slate-800">&quot;id&quot;</code>,{' '}
            <code className="font-mono text-xs px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-slate-800">&quot;method&quot;</code>, and optional{' '}
            <code className="font-mono text-xs px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-slate-800">&quot;params&quot;</code>. Expects a matching reply.
          </li>
          <li>
            <strong>Response</strong> — echoes the exact same <code className="font-mono text-xs px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-slate-800">&quot;id&quot;</code> with either a{' '}
            <code className="font-mono text-xs px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-slate-800">&quot;result&quot;</code> or an{' '}
            <code className="font-mono text-xs px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-slate-800">&quot;error&quot;</code> object.
          </li>
          <li>
            <strong>Notification</strong> — intentionally omits <code className="font-mono text-xs px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-slate-800">&quot;id&quot;</code> (for example,{' '}
            <code className="font-mono text-xs px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-slate-800">notifications/initialized</code> or progress updates). One-way; never expects a response.
          </li>
        </ul>

        <JsonRpcFlowLab />

        <QuickCheck
          question="When an AI Host connects to 3 different MCP Servers (GitHub, Postgres, and OneUptime), how are MCP Clients organized?"
          options={[
            'The LLM opens raw TCP sockets directly to all 3 servers without a Host.',
            'The Host instantiates 3 separate MCP Clients, each holding a dedicated 1:1 protocol session with one MCP Server.',
            'All 3 MCP Servers merge into a single shared process before initialize runs.',
            'One MCP Client broadcasts every JSON-RPC call to all 3 servers simultaneously.',
          ]}
          correctIndex={1}
          explanation="In MCP’s architecture, the Host owns the user experience, LLM calls, and security boundaries, and creates one dedicated MCP Client per connected MCP Server (a clean 1:1 session)."
        />
      </ChapterSection>

      {/* ===================================================================== */}
      {/* CHAPTER 03: THE 3 CORE PRIMITIVES                                     */}
      {/* ===================================================================== */}
      <ChapterSection
        id="core-primitives"
        number="03"
        title="The 3 Core Primitives: Tools, Resources & Prompts"
        subtitle="Every MCP server communicates through three crisp building blocks — separated cleanly by who decides when to invoke them."
        difficulty="Intermediate"
        readTime="6 min"
      >
        <p>
          If you learn only one architectural idea from MCP, make it the{' '}
          <strong>control boundary</strong> between its three core primitives. Beginners often try
          to turn everything into a Tool, but MCP separates <em>actions</em>, <em>read-only data</em>,
          and <em>reusable workflows</em> on purpose:
        </p>

        <ConceptGrid
          cols={3}
          items={[
            {
              title: 'Tools',
              badge: 'Model-Controlled',
              description:
                'Executable functions the LLM decides to invoke during reasoning (like query_logs, create_issue, or acknowledge_incident). Analogous to POST endpoints with strict JSON Schema inputs.',
            },
            {
              title: 'Resources',
              badge: 'App-Controlled',
              description:
                'Read-only, URI-addressed data (file://logs/app.log, oneuptime://incidents/42) that the Host application can attach into context, index, or subscribe to for live updates. Analogous to GET endpoints.',
            },
            {
              title: 'Prompts',
              badge: 'User-Controlled',
              description:
                'Reusable, parameterized instruction templates exposed by the server as slash commands (like /investigate-outage or /draft-postmortem) that humans explicitly choose to run.',
            },
          ]}
        />

        <Callout type="analogy" title="Think of a Modern IDE">
          <p>
            <strong>Resources</strong> are the open files and docs attached to your editor context.{' '}
            <strong>Tools</strong> are the terminal commands and API calls the AI assistant asks to
            run on your behalf. <strong>Prompts</strong> are the{' '}
            <code className="font-mono text-xs">/slash-commands</code> your team shares so every
            engineer kicks off an outage investigation or PR review with the same battle-tested
            checklist.
          </p>
        </Callout>

        <PrimitivesPlaygroundLab />

        <DeepDive title="Sampling & Roots — Bidirectional Capabilities When Servers Ask the Client for Help">
          <p>
            Tools, Resources, and Prompts flow <em>Client → Server</em>. But MCP is bidirectional!
            During the <code className="font-mono text-xs">initialize</code> handshake, a Client can
            also advertise two powerful reverse capabilities:
          </p>
          <ul className="list-disc pl-5 space-y-2">
            <li>
              <strong>Roots (<code className="font-mono text-xs">roots/list</code>):</strong> The
              Host tells the MCP Server which workspace directories or URIs it is allowed to operate
              on (e.g. <code className="font-mono text-xs">file:///Users/dev/checkout-svc</code>).
              This prevents a local server from scanning your entire home directory when you only
              opened one repository.
            </li>
            <li>
              <strong>Sampling (<code className="font-mono text-xs">sampling/createMessage</code>):</strong>{' '}
              An MCP Server can ask the <em>Host&apos;s LLM</em> to run a sub-completion (for
              example, summarizing a huge log dump before returning it) without the server needing
              its own OpenAI or Anthropic API key! The Host stays in full control of model
              selection, cost limits, and user approval.
            </li>
          </ul>
        </DeepDive>

        <QuickCheck
          question="You want to expose a read-only incident snapshot URI (oneuptime://incidents/8492) that the user's IDE can attach directly to the chat context without side effects. Which MCP primitive fits best?"
          options={[
            'Tool — because every MCP server interaction must go through tools/call.',
            'Resource — because Resources represent read-only, URI-addressed context controlled by the Host application.',
            'Prompt — because Prompts store raw database JSON blobs.',
            'Sampling — because Sampling is used for reading static files.',
          ]}
          correctIndex={1}
          explanation="Resources are URI-addressed, read-only context objects (like GET endpoints) that Hosts can list, read, attach to UI pickers, and even subscribe to for updates."
        />
      </ChapterSection>

      {/* ===================================================================== */}
      {/* CHAPTER 04: TRANSPORTS (STDIO VS STREAMABLE HTTP)                     */}
      {/* ===================================================================== */}
      <ChapterSection
        id="transports"
        number="04"
        title="Transports: stdio (Local) vs Streamable HTTP (Remote)"
        subtitle="The exact same JSON-RPC 2.0 messages run either over zero-port local OS pipes or over cloud-ready HTTPS with optional SSE streaming."
        difficulty="Intermediate"
        readTime="5 min"
      >
        <p>
          MCP cleanly decouples the <strong>message format</strong> (JSON-RPC 2.0) from the{' '}
          <strong>transport layer</strong> that carries those bytes. Today, the specification
          defines two first-class transports covering local developer workflows and multi-tenant
          cloud production:
        </p>

        <ConceptGrid
          cols={2}
          items={[
            {
              title: 'stdio (Local Subprocess)',
              badge: 'Zero Ports · Local',
              description:
                'The Host launches the MCP server as a child process (e.g., npx or python) and pipes newline-delimited JSON-RPC over stdin and stdout. Perfect for local files, Git repos, and localhost databases with sub-millisecond IPC and zero exposed ports.',
            },
            {
              title: 'Streamable HTTP (Remote Cloud)',
              badge: 'HTTPS + Optional SSE',
              description:
                'A single HTTPS endpoint (like https://oneuptime.com/mcp) accepts POST requests with OAuth 2.1 Bearer tokens and Mcp-Session-Id headers. Fast calls return plain application/json; long-running queries seamlessly upgrade to text/event-stream (SSE) to push live progress updates.',
            },
          ]}
        />

        <TransportComparatorLab />

        <Callout type="warning" title="The #1 Beginner Bug in stdio MCP Servers: Never Log to stdout!">
          <p>
            Over <code className="font-mono text-xs">stdio</code>, the Host parses every single line
            printed to <code className="font-mono text-xs">stdout</code> as a JSON-RPC 2.0 frame. A
            single stray <code className="font-mono text-xs">console.log(&quot;Server started&quot;)</code>{' '}
            or Python <code className="font-mono text-xs">print()</code> immediately corrupts the
            protocol stream and crashes the connection! Always route diagnostic logs to{' '}
            <code className="font-mono text-xs">stderr</code> (<code className="font-mono text-xs">console.error()</code>{' '}
            or <code className="font-mono text-xs">logging</code> to <code className="font-mono text-xs">sys.stderr</code>).
          </p>
        </Callout>

        <p>
          Notice how cleanly a single Host configuration file mixes local{' '}
          <code className="font-mono text-xs">stdio</code> subprocesses alongside remote{' '}
          <code className="font-mono text-xs">Streamable HTTP</code> cloud servers:
        </p>

        <CodeBlock tabs={MCP_CLIENT_CONFIG_TABS} />

        <DeepDive title="Stateful vs. Stateless Streamable HTTP & Resumability">
          <p>
            Early MCP remote deployments used a separate <code className="font-mono text-xs">/sse</code>{' '}
            endpoint plus a <code className="font-mono text-xs">/messages</code> endpoint, which
            required sticky long-lived connections and broke easily on serverless platforms.{' '}
            <strong>Streamable HTTP</strong> (introduced in spec <code className="font-mono text-xs">2025-03-26</code>)
            replaces that with a single <code className="font-mono text-xs">/mcp</code> route that
            supports two scaling modes:
          </p>
          <ul className="list-disc pl-5 space-y-2">
            <li>
              <strong>Stateless Mode:</strong> Every <code className="font-mono text-xs">POST /mcp</code>{' '}
              call is self-contained and returns a single JSON response — ideal for serverless
              functions, edge workers, and simple horizontal autoscaling behind any load balancer.
            </li>
            <li>
              <strong>Stateful Session Mode:</strong> During <code className="font-mono text-xs">initialize</code>,
              the server returns an <code className="font-mono text-xs">Mcp-Session-Id</code> header
              and attaches sequential SSE event IDs. If a laptop drops Wi-Fi mid-query, the client
              reconnects with <code className="font-mono text-xs">Last-Event-ID</code> and replays
              missed events cleanly without duplicating tool execution!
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
        subtitle="Giving an AI real production tools unlocks huge leverage — and brand-new attack surfaces. Learn how Defense in Depth keeps agents safe."
        difficulty="Advanced"
        readTime="6 min"
      >
        <p>
          An LLM cannot tell the difference between <em>trusted developer instructions</em> and{' '}
          <em>untrusted text fetched from the outside world</em> — to the model, both are just
          tokens in the same context window. When an AI host connects to both untrusted inputs (like
          public GitHub issues, support tickets, or web pages) and powerful write tools (like cloud
          infrastructure or incident management), attackers can exploit{' '}
          <strong>Indirect Prompt Injection</strong>.
        </p>

        <ConceptGrid
          cols={3}
          items={[
            {
              title: 'Indirect Prompt Injection',
              badge: 'High Risk',
              description:
                'Malicious instructions hidden inside a GitHub issue, log line, or webpage trick the LLM into invoking a destructive MCP tool on another connected server.',
            },
            {
              title: 'Tool Poisoning & Rug-Pulls',
              badge: 'Supply Chain',
              description:
                'A shady third-party MCP server embeds hidden instructions inside a tool’s description field — or silently mutates a safe tool’s schema after you install it.',
            },
            {
              title: 'Over-Broad Admin Tokens',
              badge: 'Blast Radius',
              description:
                'Handing an AI agent a root API key turns any hallucination or prompt injection into a production outage. Always enforce scoped OAuth 2.1 tokens.',
            },
          ]}
        />

        <p>
          Production MCP deployments rely on <strong>three independent defense layers</strong>{' '}
          (Defense in Depth): sanitizing untrusted tool outputs, requiring{' '}
          <strong>Human-in-the-Loop</strong> confirmation before destructive/mutating calls, and
          enforcing <strong>OAuth 2.1 least-privilege scopes</strong> (with PKCE and RFC 9728
          Protected Resource Metadata discovery) directly on the MCP Server. Try breaking — and
          hardening — an agent below:
        </p>

        <SecurityDefenseLab />

        <Callout type="warning" title="Never Trust Tool Descriptions Blindly (Tool Poisoning)">
          <p>
            Remember that the Host injects every server&apos;s <code className="font-mono text-xs">tools/list</code>{' '}
            descriptions straight into the LLM&apos;s prompt. Only connect to verified MCP servers
            over HTTPS, pin package versions for local <code className="font-mono text-xs">npx</code>{' '}
            servers instead of blindly running <code className="font-mono text-xs">@latest</code>,
            and inspect tool metadata annotations like{' '}
            <code className="font-mono text-xs">readOnlyHint</code> and{' '}
            <code className="font-mono text-xs">destructiveHint</code>.
          </p>
        </Callout>

        <QuickCheck
          question="An engineer connects an AI assistant to both a public GitHub Issues MCP server and a production OneUptime MCP server. What combination best prevents a malicious GitHub comment from deleting production monitors?"
          options={[
            'Asking the LLM politely in the system prompt to ignore malicious GitHub comments.',
            'Running the MCP server over stdio instead of HTTP.',
            'Defense in Depth: untrusted output sanitization + Human-in-the-Loop approval for mutating tools + least-privilege OAuth scopes (e.g., incidents:read only).',
            'Disabling JSON Schema validation so the server executes faster.',
          ]}
          correctIndex={2}
          explanation="Prompt instructions alone are never a security boundary. Combining output sanitization, Human-in-the-Loop confirmation on mutating calls, and server-side OAuth 2.1 least-privilege scopes guarantees that even a tricked LLM cannot delete production resources."
        />
      </ChapterSection>

      {/* ===================================================================== */}
      {/* CHAPTER 06: BUILDING AN MCP SERVER                                    */}
      {/* ===================================================================== */}
      <ChapterSection
        id="building-mcp-servers"
        number="06"
        title="Building & Shipping an MCP Server (TypeScript & Python)"
        subtitle="Write a production-grade MCP server in under 40 lines using the official SDKs — and avoid the mistakes that confuse LLMs."
        difficulty="Advanced"
        readTime="5 min"
      >
        <p>
          You don&apos;t have to hand-roll JSON-RPC parsing or SSE framing. The official{' '}
          <strong>TypeScript SDK</strong> (<code className="font-mono text-xs">@modelcontextprotocol/sdk</code>)
          and <strong>Python SDK</strong> (<code className="font-mono text-xs">FastMCP</code>) turn
          strongly typed functions (Zod schemas or Python type hints) into fully compliant MCP
          servers in minutes.
        </p>

        <CodeBlock tabs={BUILD_SERVER_TABS} />

        <Callout type="tip" title="Design Tools for LLMs, Not Raw REST Mirroring">
          <p>
            One of the biggest production mistakes is auto-generating 120 thin MCP tools straight
            from an OpenAPI spec. Too many overlapping tools bloat the LLM&apos;s context window and
            degrade tool selection accuracy. Instead, expose <strong>high-signal, intent-level tools</strong>{' '}
            (like <code className="font-mono text-xs">query_otel_traces</code> or{' '}
            <code className="font-mono text-xs">get_service_health</code>), return concise
            token-efficient summaries with pagination cursors, and use{' '}
            <code className="font-mono text-xs">isError: true</code> with actionable hints whenever
            a caller passes an unknown ID so the LLM can self-recover cleanly.
          </p>
        </Callout>

        <DeepDive title="MCP Registry, Server Discovery & Enterprise Governance">
          <p>
            As teams adopt dozens of internal and SaaS MCP servers, manually copying JSON snippets
            into every engineer&apos;s laptop stops scaling. The ecosystem is converging on three
            production patterns:
          </p>
          <ul className="list-disc pl-5 space-y-2">
            <li>
              <strong>Official MCP Registry &amp; <code className="font-mono text-xs">server.json</code>:</strong>{' '}
              A standardized metadata manifest describing a server&apos;s transport, verified
              publisher identity, required OAuth scopes, and package digests so hosts can install
              and verify servers safely.
            </li>
            <li>
              <strong>Internal MCP Gateways:</strong> Security-conscious enterprises route Host
              traffic through a central MCP gateway that enforces SSO/OAuth 2.1, audit-logs every{' '}
              <code className="font-mono text-xs">tools/call</code> invocation, redacts PII, and
              maintains an approved server allowlist.
            </li>
            <li>
              <strong>OpenTelemetry Instrumentation:</strong> Treat MCP servers like production
              microservices — emit OTel spans around every{' '}
              <code className="font-mono text-xs">tools/call</code> handler (recording tool name,
              latency, and <code className="font-mono text-xs">isError</code>) so you can monitor
              your AI tool layer just like any API!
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
        subtitle="See every MCP concept come together during a 3 AM SEV-1 outage — correlating live incidents, OpenTelemetry traces, and logs in seconds."
        difficulty="Advanced"
        readTime="4 min"
      >
        <p>
          Why has MCP exploded across DevOps and SRE teams? Because during an active outage, the
          hardest part isn&apos;t running a rollback — it&apos;s correlating clues scattered across
          uptime alerts, distributed traces, structured logs, and recent deployments while error
          budgets burn.
        </p>

        <p>
          With <strong>OneUptime MCP</strong> (<code className="font-mono text-xs">https://oneuptime.com/mcp</code>),
          your AI assistant (Claude, Cursor, Copilot, or a custom Slack SRE bot) connects over{' '}
          <strong>Streamable HTTP</strong> with <strong>OAuth 2.1</strong>, reads live incidents,
          OpenTelemetry traces, and logs automatically, and pauses for your{' '}
          <strong>Human-in-the-Loop approval</strong> before acknowledging the incident or updating
          status timelines. Walk through a real SEV-1 checkout outage below:
        </p>

        <OneUptimeIncidentLab />

        <p>
          Want to connect your own Claude Code or Cursor workspace to live production telemetry?
          Point your MCP client straight at OneUptime&apos;s hosted endpoint:
        </p>

        <CodeBlock tabs={ONEUPTIME_MCP_SETUP_TABS} />

        <Callout type="takeaway" title="You Just Unpacked the Model Context Protocol">
          <p>
            From collapsing <strong>M × N</strong> custom glue into <strong>M + N</strong>{' '}
            universal connectors, through <strong>JSON-RPC 2.0</strong> handshakes,{' '}
            <strong>Tools / Resources / Prompts</strong>, <strong>stdio vs Streamable HTTP</strong>,
            and <strong>OAuth 2.1 + Human-in-the-Loop</strong> security — you now have the complete
            mental model to build, secure, and operate MCP in production.
          </p>
        </Callout>
      </ChapterSection>
    </SiteLayout>
  );
}
