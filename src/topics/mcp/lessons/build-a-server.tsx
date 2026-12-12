import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  CodeBlock,
  CodeCard,
  CodeTabs,
  Figure,
  InProduction,
  KV,
  Lead,
  Note,
  Quiz,
  Takeaways,
  Term,
  Terminal,
  Warning,
  type TermCommand,
} from '../../../learn';

/* ------------------------------------------------------------------ */
/* The server, whole                                                   */
/* ------------------------------------------------------------------ */

const TS_SERVER = `import { McpServer } from "@modelcontextprotocol/server";
import { serveStdio } from "@modelcontextprotocol/server/stdio";
import { z } from "zod";

const API = "https://api.open-meteo.com/v1/forecast";

function createServer() {
  const server = new McpServer({
    name: "weather",
    version: "1.0.0",
  });

  server.registerTool(
    "get_weather",
    {
      description: "Current weather for a location",
      inputSchema: z.object({
        latitude: z.number().min(-90).max(90)
          .describe("Latitude, e.g. 48.86"),
        longitude: z.number().min(-180).max(180)
          .describe("Longitude, e.g. 2.35"),
      }),
    },
    async ({ latitude, longitude }) => {
      const res = await fetch(
        \`\${API}?latitude=\${latitude}&longitude=\${longitude}\` +
          "&current=temperature_2m,wind_speed_10m",
      );
      if (!res.ok) {
        const message = \`Weather API error: \${res.status}\`;
        return {
          content: [{ type: "text", text: message }],
          isError: true,
        };
      }
      const data = (await res.json()) as {
        current: { temperature_2m: number; wind_speed_10m: number };
      };
      const { temperature_2m, wind_speed_10m } = data.current;
      const text = \`\${temperature_2m} °C, wind \${wind_speed_10m} km/h\`;
      return { content: [{ type: "text", text }] };
    },
  );

  return server;
}

serveStdio(createServer);
console.error("weather server running on stdio");`;

const PY_SERVER = `import json
from urllib.request import urlopen

from mcp.server import MCPServer

API = "https://api.open-meteo.com/v1/forecast"

mcp = MCPServer("weather")


@mcp.tool()
def get_weather(latitude: float, longitude: float) -> str:
    """Current weather for a location.

    Args:
        latitude: Latitude, e.g. 48.86
        longitude: Longitude, e.g. 2.35
    """
    url = (
        f"{API}?latitude={latitude}&longitude={longitude}"
        "&current=temperature_2m,wind_speed_10m"
    )
    # If this raises, the SDK sends the error back with isError: true
    with urlopen(url, timeout=10) as res:
        current = json.load(res)["current"]
    return f"{current['temperature_2m']} °C, wind {current['wind_speed_10m']} km/h"


if __name__ == "__main__":
    mcp.run(transport="stdio")`;

/* ------------------------------------------------------------------ */
/* Figure 1: piece by piece                                            */
/* ------------------------------------------------------------------ */

const S_IMPORTS = `import { McpServer } from "@modelcontextprotocol/server";
import { serveStdio } from "@modelcontextprotocol/server/stdio";
import { z } from "zod";`;

const S_FACTORY = `function createServer() {
  const server = new McpServer({
    name: "weather",
    version: "1.0.0",
  });

  // server.registerTool(…): next step

  return server;
}`;

const S_TOOL = `server.registerTool(
  "get_weather",
  {
    description: "Current weather for a location",
    inputSchema: z.object({
      latitude: z.number().min(-90).max(90)
        .describe("Latitude, e.g. 48.86"),
      longitude: z.number().min(-180).max(180)
        .describe("Longitude, e.g. 2.35"),
    }),
  },
  async ({ latitude, longitude }) => { /* next step */ },
);`;

const S_HANDLER = `async ({ latitude, longitude }) => {
  const res = await fetch(
    \`\${API}?latitude=\${latitude}&longitude=\${longitude}\` +
      "&current=temperature_2m,wind_speed_10m",
  );
  // if (!res.ok) …: next step
  const data = (await res.json()) as {
    current: { temperature_2m: number; wind_speed_10m: number };
  };
  const { temperature_2m, wind_speed_10m } = data.current;
  const text = \`\${temperature_2m} °C, wind \${wind_speed_10m} km/h\`;
  return { content: [{ type: "text", text }] };
},`;

const S_ERROR = `const res = await fetch(/* … */);
if (!res.ok) {
  const message = \`Weather API error: \${res.status}\`;
  return {
    content: [{ type: "text", text: message }],
    isError: true,
  };
}`;

const S_SERVE = `serveStdio(createServer);
console.error("weather server running on stdio");`;

const DISCOVERED = `{
  "resultType": "complete",
  "supportedVersions": ["2026-07-28"],
  "capabilities": { "tools": {} },
  "_meta": {
    "io.modelcontextprotocol/serverInfo": {
      "name": "weather",
      "version": "1.0.0"
    }
  }
}`;

const LISTED = `{
  "name": "get_weather",
  "description": "Current weather for a location",
  "inputSchema": {
    "type": "object",
    "properties": {
      "latitude": {
        "type": "number",
        "minimum": -90,
        "maximum": 90,
        "description": "Latitude, e.g. 48.86"
      },
      "longitude": { … }
    },
    "required": ["latitude", "longitude"]
  }
}`;

const CALLED = `{
  "resultType": "complete",
  "content": [{
    "type": "text",
    "text": "9.1 °C, wind 22.3 km/h"
  }]
}`;

const FAILED = `{
  "resultType": "complete",
  "content": [{
    "type": "text",
    "text": "Weather API error: 503"
  }],
  "isError": true
}`;

const STARTED = `$ npm run build
$ node build/index.js
weather server running on stdio`;

const walkSteps = [
  <>
    Three imports: the server class, a helper that serves it over stdio, and <b>zod</b>, a library for describing the
    shape of data.
  </>,
  <>
    <code>createServer</code> builds a server with a <b>name</b> and a <b>version</b>, which clients see. The SDK calls
    it whenever it needs a server, so it returns a fresh one each time.
  </>,
  <>
    <code>registerTool</code> declares the tool: a name, a description for the model and a zod schema for the inputs.
    The SDK turns that schema into <b>JSON Schema</b>.
  </>,
  <>
    The handler gets arguments the SDK has already <b>checked</b> against the schema. It calls the weather API and
    returns <b>content</b>: here, one block of text.
  </>,
  <>
    If the API fails, the handler returns <code>isError: true</code> with a message. The model reads it and can explain
    the problem or try again.
  </>,
  <>
    <code>serveStdio</code> answers current clients and older ones that open with <code>initialize</code>. The log line
    goes to <b>stderr</b>, because stdout belongs to the protocol.
  </>,
];

const WALK: { where: string; code: string; hl: number[]; panel: React.ReactNode }[] = [
  {
    where: 'imports',
    code: S_IMPORTS,
    hl: [1, 2, 3],
    panel: <CodeCard title="you install" lang="bash" code="npm install @modelcontextprotocol/server zod" />,
  },
  {
    where: 'createServer',
    code: S_FACTORY,
    hl: [2, 3, 4, 5],
    panel: <CodeCard title="clients see · server/discover (abridged)" lang="json" code={DISCOVERED} highlight={[7, 8]} />,
  },
  {
    where: 'the tool',
    code: S_TOOL,
    hl: [2, 4, 6, 7, 8, 9],
    panel: (
      <CodeCard title="clients see · tools/list (abridged)" lang="json" code={LISTED} highlight={[2, 3, 8, 9, 10, 11, 15]} />
    ),
  },
  {
    where: 'the handler',
    code: S_HANDLER,
    hl: [1, 2, 12],
    panel: <CodeCard title="clients see · tools/call result" lang="json" code={CALLED} highlight={[3, 4, 5]} />,
  },
  {
    where: 'when the API fails',
    code: S_ERROR,
    hl: [2, 3, 5, 6],
    panel: <CodeCard title="clients see · a tool error" lang="json" code={FAILED} highlight={[5, 7]} />,
  },
  {
    where: 'the last two lines',
    code: S_SERVE,
    hl: [1, 2],
    panel: <CodeCard title="terminal" lang="bash" code={STARTED} highlight={[3]} />,
  },
];

function PieceByPiece() {
  return (
    <Figure title="A weather server, piece by piece" steps={walkSteps}>
      {(step) => {
        const w = WALK[step];
        return (
          <div className="mx-auto grid min-h-[500px] max-w-[1000px] content-center items-start gap-5 lg:min-h-[400px] lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
            <motion.div key={`code-${step}`} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="min-w-0">
              <CodeCard title={`you write · src/index.ts · ${w.where}`} lang="ts" code={w.code} highlight={w.hl} />
            </motion.div>
            <motion.div
              key={`panel-${step}`}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15 }}
              className="min-w-0"
            >
              {w.panel}
            </motion.div>
          </div>
        );
      }}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 2: talk to it over stdio                                     */
/* ------------------------------------------------------------------ */

type Outcome = 'result' | 'tool error' | 'protocol error';

interface Session {
  next: number;
  running: boolean;
  last?: { method: string; outcome: Outcome };
}

const START: Session = { next: 1, running: true };

function request(id: number, method: string, params = '') {
  return `→ {"jsonrpc":"2.0","id":${id},"method":"${method}","params":{${params ? `${params},` : ''}"_meta":{…}}}`;
}

function reply(id: number, body: string) {
  return `← {"jsonrpc":"2.0","id":${id},${body}}`;
}

const textResult = (text: string, isError = false) =>
  `"result":{"resultType":"complete","content":[{"type":"text","text":${JSON.stringify(text)}}]${isError ? ',"isError":true' : ''}}`;

/** Plausible, repeatable weather (the real server asks Open-Meteo). Paris matches the other lessons. */
function fakeWeather(lat: number, lon: number) {
  if (Math.abs(lat - 48.86) < 0.01 && Math.abs(lon - 2.35) < 0.01) return { t: 9.1, w: 22.3 };
  const t = Math.round((27 - Math.abs(lat) * 0.42 + (Math.abs(lon) % 5)) * 10) / 10;
  const w = Math.round((4 + (Math.abs(lat * 3 + lon) % 24)) * 10) / 10;
  return { t, w };
}

const exited = () => ({ out: 'write EPIPE: the server has exited. Press Reset to start it again.', error: true });

function callWeather(st: Session, input: string) {
  if (!st.running) return exited();
  const [, , a = '', b = ''] = input.split(' ');
  const lat = Number(a);
  const lon = Number(b);
  const latOk = a !== '' && Number.isFinite(lat);
  const lonOk = b !== '' && Number.isFinite(lon);
  const show = (raw: string, n: number, ok: boolean) => (ok ? String(n) : JSON.stringify(raw));
  const sent = request(
    st.next,
    'tools/call',
    `"name":"get_weather","arguments":{"latitude":${show(a, lat, latOk)},"longitude":${show(b, lon, lonOk)}}`,
  );
  const problem = !latOk
    ? 'latitude: Invalid input: expected number, received string'
    : !lonOk
      ? 'longitude: Invalid input: expected number, received string'
      : lat > 90
        ? 'latitude: Too big: expected number to be <=90'
        : lat < -90
          ? 'latitude: Too small: expected number to be >=-90'
          : lon > 180
            ? 'longitude: Too big: expected number to be <=180'
            : lon < -180
              ? 'longitude: Too small: expected number to be >=-180'
              : null;
  const method = 'tools/call get_weather';
  if (problem) {
    return {
      out: [sent, reply(st.next, textResult(`Input validation error: Invalid arguments for tool get_weather: ${problem}`, true))],
      state: { ...st, next: st.next + 1, last: { method, outcome: 'tool error' as const } },
    };
  }
  const { t, w } = fakeWeather(lat, lon);
  return {
    out: [sent, reply(st.next, textResult(`${t} °C, wind ${w} km/h`))],
    state: { ...st, next: st.next + 1, last: { method, outcome: 'result' as const } },
  };
}

const sessionCommands: TermCommand<Session>[] = [
  {
    cmd: 'discover',
    match: (s) => s === 'discover' || s === 'server/discover',
    run: (st) =>
      !st.running
        ? exited()
        : {
            out: [
              request(st.next, 'server/discover'),
              reply(
                st.next,
                '"result":{"resultType":"complete","supportedVersions":["2026-07-28"],"capabilities":{"tools":{}},"_meta":{"io.modelcontextprotocol/serverInfo":{"name":"weather","version":"1.0.0"}}}',
              ),
            ],
            state: { ...st, next: st.next + 1, last: { method: 'server/discover', outcome: 'result' } },
          },
  },
  {
    cmd: 'list',
    match: (s) => s === 'list' || s === 'tools/list',
    run: (st) =>
      !st.running
        ? exited()
        : {
            out: [
              request(st.next, 'tools/list'),
              reply(
                st.next,
                '"result":{"resultType":"complete","tools":[{"name":"get_weather","description":"Current weather for a location","inputSchema":{"type":"object","properties":{…},"required":["latitude","longitude"]}}]}',
              ),
            ],
            state: { ...st, next: st.next + 1, last: { method: 'tools/list', outcome: 'result' } },
          },
  },
  {
    cmd: 'call get_weather 48.86 2.35',
    match: (s) => /^call get_weather( \S+){2}$/.test(s),
    run: callWeather,
  },
  { cmd: 'call get_weather 148.86 2.35', run: callWeather },
  {
    cmd: 'call get_forecast 48.86 2.35',
    match: (s) => /^call (?!get_weather )\S+/.test(s),
    run: (st, input) => {
      if (!st.running) return exited();
      const name = input.split(' ')[1];
      return {
        out: [
          request(st.next, 'tools/call', `"name":${JSON.stringify(name)},"arguments":{…}`),
          reply(st.next, `"error":{"code":-32602,"message":${JSON.stringify(`Tool ${name} not found`)}}`),
        ],
        state: { ...st, next: st.next + 1, last: { method: `tools/call ${name}`, outcome: 'protocol error' } },
      };
    },
  },
  {
    cmd: 'close',
    when: (st) => st.running,
    match: (s) => s === 'close' || s === 'exit' || s === 'quit',
    run: (st) =>
      !st.running
        ? exited()
        : {
            out: ['# the client closes stdin', '# the server reads end-of-file and exits with code 0'],
            state: { ...st, running: false },
          },
  },
];

const OUTCOME_LABEL: Record<Outcome, string> = {
  result: 'result',
  'tool error': 'result with isError: true',
  'protocol error': 'error -32602',
};

const OUTCOME_TEXT: Record<Outcome, React.ReactNode> = {
  result: (
    <>
      A normal result. The <code>id</code> tells the client which request it answers.
    </>
  ),
  'tool error': (
    <>
      The SDK checked the arguments against your schema and refused them. <code>isError: true</code> tells the model
      what went wrong, so it can fix the call and try again.
    </>
  ),
  'protocol error': (
    <>
      There is no tool by that name, so the request itself is wrong. That is a JSON-RPC <b>error</b>, not a result.
    </>
  ),
};

function SessionPanel({ state }: { state: Session }) {
  const { last, running } = state;
  return (
    <div className="flex flex-col gap-3">
      <KV
        rows={[
          ['process', running ? 'running · pid 41327' : 'exited · code 0'],
          ['requests sent', String(state.next - 1)],
          ['last request', last ? last.method : '—'],
          ['last reply', last ? OUTCOME_LABEL[last.outcome] : '—'],
          ['stderr', 'weather server running on stdio'],
        ]}
        highlight={!running ? [0] : last ? [2, 3] : []}
      />
      <p className="rich min-h-[4.2em] text-[13.5px] leading-snug text-ink-2">
        {!running ? (
          <>stdin is closed, so the server read end-of-file and exited. Press Reset to start it again.</>
        ) : last ? (
          OUTCOME_TEXT[last.outcome]
        ) : (
          <>The server is running and waiting for its first line on stdin.</>
        )}
      </p>
    </div>
  );
}

function TalkToIt() {
  const [state, setState] = useState<Session>(START);
  const [session, setSession] = useState(0);
  return (
    <Figure
      title="Talk to your server over stdio"
      kind="live"
      onReset={() => {
        setState(START);
        setSession((n) => n + 1);
      }}
    >
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <Terminal
          key={session}
          title="stdio · node build/index.js"
          prompt="client>"
          commands={sessionCommands}
          state={state}
          onState={setState}
          height={300}
          intro={[
            '# You are the client. Each command sends one JSON-RPC line',
            '# to the server’s stdin (→); the reply comes back on stdout (←).',
            '# {…} marks parts left out to keep lines short.',
          ]}
        />
        <SessionPanel state={state} />
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* The lesson                                                          */
/* ------------------------------------------------------------------ */

const SETUP_TS = `mkdir weather && cd weather
npm init -y
npm pkg set type=module scripts.build=tsc
npm install @modelcontextprotocol/server zod
npm install -D typescript @types/node
mkdir src`;

const TSCONFIG = `{
  "compilerOptions": {
    "target": "ES2022",
    "module": "Node16",
    "moduleResolution": "Node16",
    "types": ["node"],
    "outDir": "./build",
    "rootDir": "./src",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true
  },
  "include": ["src/**/*"]
}`;

const INSPECT = `# Open the Inspector in your browser and click around
npx @modelcontextprotocol/inspector node build/index.js

# Or script it from the command line
npx @modelcontextprotocol/inspector --cli node build/index.js \\
  --protocol-era modern --method tools/list

npx @modelcontextprotocol/inspector --cli node build/index.js \\
  --protocol-era modern --method tools/call --tool-name get_weather \\
  --tool-arg latitude=48.86 --tool-arg longitude=2.35`;

const DESKTOP = `{
  "mcpServers": {
    "weather": {
      "command": "node",
      "args": ["/ABSOLUTE/PATH/TO/weather/build/index.js"]
    }
  }
}`;

const DESKTOP_PY = `{
  "mcpServers": {
    "weather": {
      "command": "uv",
      "args": ["--directory", "/ABSOLUTE/PATH/TO/weather", "run", "weather.py"]
    }
  }
}`;

const CLAUDE_CODE = `claude mcp add --transport stdio weather -- node /ABSOLUTE/PATH/TO/weather/build/index.js
claude mcp list`;

export default function BuildAServer() {
  return (
    <>
      <Lead>
        An MCP server is a small program. You give it a name, declare tools with typed inputs, and let an SDK handle
        the protocol. In this lesson you build a weather server in one short file, test it, and plug it into an app.
      </Lead>

      <h2>Anatomy of a server</h2>
      <p>
        We’ll use the official TypeScript{' '}
        <Term def="Software development kit: a library that implements the protocol for you, so your code only deals with tools, resources and prompts.">
          SDK
        </Term>{' '}
        and Open-Meteo, a free weather API that needs no key. The server offers one tool, <code>get_weather</code>:
        give it a latitude and a longitude, and it returns the current temperature and wind. Each step pairs a piece of
        code with what a client sees because of it.
      </p>

      <PieceByPiece />

      <p>
        Notice what you didn’t write: no JSON parsing, no request routing, no version negotiation, no schema by hand.
        The SDK reads each request, checks the arguments against your schema before your code runs, and wraps your
        return value in a response. Your job is the part only you can do: what the tool means and what it does.
      </p>

      <h2>Build it yourself</h2>
      <p>
        You need Node.js 20 or newer. Create a project, install the SDK and zod, and add a <code>tsconfig.json</code>{' '}
        that compiles <code>src</code> into <code>build</code>.
      </p>

      <CodeTabs
        tabs={[
          { label: 'Terminal', lang: 'bash', code: SETUP_TS },
          { label: 'tsconfig.json', lang: 'json', code: TSCONFIG },
        ]}
      />

      <p>
        Then put the whole server in <code>src/index.ts</code> and run <code>npm run build</code>. Prefer Python? Set
        up with <code>uv init weather</code> and <code>uv add "mcp[cli]"</code>. The same server is one decorated
        function: its type hints become the schema, and its docstring becomes the description.
      </p>

      <CodeTabs
        tabs={[
          { label: 'src/index.ts', lang: 'ts', code: TS_SERVER },
          { label: 'weather.py', lang: 'python', code: PY_SERVER },
        ]}
      />

      <Warning title="Never write to stdout">
        This server talks over stdio, so stdout carries the protocol. Log with <code>console.error</code> in TypeScript
        and the <code>logging</code> module in Python. One stray <code>console.log</code> or <code>print()</code>{' '}
        corrupts the stream, and the host drops the connection.
      </Warning>

      <h2>Talk to it</h2>
      <p>
        Before you connect a real app, talk to the server directly. Below is a simulated session in which you play the
        client: each command writes one JSON-RPC line to the server’s stdin. Try good coordinates, a latitude that
        can’t exist and a tool that doesn’t.
      </p>

      <TalkToIt />

      <p>
        For the real thing, use the{' '}
        <Term def="The official developer tool for MCP servers. It connects to a server the way a host would and shows its tools, resources and prompts, and every message on the wire.">
          MCP Inspector
        </Term>
        . It starts your server, lists its tools and lets you call them by hand, in the browser or from the command
        line.
      </p>

      <CodeBlock title="test with the MCP Inspector" lang="bash" code={INSPECT} />

      <Note title="Two handshakes, one server">
        The Inspector starts in its <code>legacy</code> mode, which opens with the older <code>initialize</code>{' '}
        handshake; <code>--protocol-era modern</code> makes it speak the current protocol. Try both: <code>serveStdio</code>{' '}
        answers either. In Python, <code>uv run mcp dev weather.py</code> opens the Inspector for you.
      </Note>

      <h2>Connect it to an app</h2>
      <p>
        A host only needs to know how to start your server. In Claude Desktop, add it to{' '}
        <code>claude_desktop_config.json</code> (on a Mac, in <code>~/Library/Application Support/Claude/</code>; on
        Windows, in <code>%APPDATA%\Claude\</code>) and restart the app. In Claude Code, one command does it.
      </p>

      <CodeTabs
        tabs={[
          { label: 'Claude Desktop', lang: 'json', code: DESKTOP },
          { label: 'Claude Desktop (Python)', lang: 'json', code: DESKTOP_PY },
          { label: 'Claude Code', lang: 'bash', code: CLAUDE_CODE },
        ]}
      />

      <p>
        Use <b>absolute paths</b>. The host starts your server from its own working directory, not your project’s, so a
        relative path like <code>build/index.js</code> points at nothing. If the app can’t find <code>node</code> or{' '}
        <code>uv</code>, give the full path to that too. Then ask whether you need a jacket today, and approve the call.
      </p>

      <InProduction title="Going remote">
        To share a server with your team, serve it over Streamable HTTP instead of stdio, and put sign-in in front of
        it. In Python, <code>uv run mcp run weather.py --transport streamable-http</code> is enough to try it locally;
        the TypeScript SDK has small adapter packages for Node’s HTTP server, Express, Fastify and Hono. People then add
        your server by URL, for example with{' '}
        <code>claude mcp add --transport http weather https://weather.example.com/mcp</code>. Many products already work
        this way; OneUptime, for example, runs a remote MCP server for incident and observability data.
      </InProduction>

      <Note title="Reading an older tutorial?">
        This lesson uses version 2 of the official SDKs: <code>@modelcontextprotocol/server</code> for TypeScript and{' '}
        <code>mcp</code> 2.x for Python. Older guides import from <code>@modelcontextprotocol/sdk</code> and call{' '}
        <code>server.connect(new StdioServerTransport())</code>, which serves only clients that use the older
        handshake. Older Python guides use <code>FastMCP</code>, which v2 renamed <code>MCPServer</code>.
      </Note>

      <Quiz
        question="Where does the model learn that get_weather needs a latitude and a longitude?"
        options={[
          'From the zod schema, which the SDK turns into JSON Schema in the tools/list response',
          'From the names of the handler’s parameters, read at run time',
          'From the host’s config file',
          'It guesses from the tool’s name',
        ]}
        answer={0}
        explain="The host fetches tools/list and gives each tool’s name, description and input schema to the model. Your zod schema, or your Python type hints, is where that schema comes from."
      />

      <Takeaways
        items={[
          <>
            A server is a <b>factory</b> that builds an <code>McpServer</code> and registers tools. The SDK turns your
            input types into <b>JSON Schema</b> and handles every protocol message.
          </>,
          <>
            Return <b>content</b> for results and <code>isError: true</code> for failures, and log to <b>stderr</b>,
            never stdout.
          </>,
          <>
            Test with the <b>MCP Inspector</b>, then connect the server by adding its command, with an{' '}
            <b>absolute path</b>, to the host’s config.
          </>,
        ]}
      />
    </>
  );
}
