import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { AppWindow, Cloud, Globe, Laptop, ScrollText, SquareTerminal } from 'lucide-react';
import {
  Arrow,
  Chip,
  CodeCard,
  Controls,
  Figure,
  Group,
  InProduction,
  KV,
  Lead,
  Note,
  Quiz,
  Segmented,
  Table,
  Takeaways,
  Term,
  Toggle,
  Warning,
} from '../../../learn';

/* ------------------------------------------------------------------ */
/* Shared wire lines                                                   */
/* ------------------------------------------------------------------ */

const REQ_LINE =
  '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"get_weather","arguments":{"latitude":48.86,"longitude":2.35},"_meta":{"io.modelcontextprotocol/protocolVersion":"2026-07-28","io.modelcontextprotocol/clientCapabilities":{}}}}';
const RES_LINE =
  '{"jsonrpc":"2.0","id":1,"result":{"resultType":"complete","content":[{"type":"text","text":"9.1 °C, wind 22.3 km/h"}]}}';
const LOG_LINE = '[weather] GET api.open-meteo.com 200 in 182 ms';

type Channel = 'stdin' | 'stdout' | 'stderr' | 'note';

function WireLine({ channel, text, current }: { channel: Channel; text: string; current: boolean }) {
  const badge: Record<Channel, string> = {
    stdin: 'stdin →',
    stdout: '← stdout',
    stderr: 'stderr',
    note: '',
  };
  return (
    <motion.div
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: current ? 1 : 0.55, y: 0 }}
      className="ltr grid grid-cols-[64px_minmax(0,1fr)] items-start gap-2 py-1"
    >
      <span
        className={`pt-[1px] font-mono text-[10.5px] font-semibold ${current ? 'text-accent-ink' : 'text-ink-3'}`}
      >
        {badge[channel]}
      </span>
      <span className={`break-all font-mono text-[11.5px] leading-[1.55] ${channel === 'stderr' || channel === 'note' ? 'text-ink-3' : 'text-ink'}`}>
        {text}
        {channel !== 'note' && <span className="ms-1 rounded bg-surface-3 px-1 text-[10px] text-ink-3">\n</span>}
      </span>
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 1: stdio                                                     */
/* ------------------------------------------------------------------ */

const CONFIG = `"weather": {
  "command": "node",
  "args": ["/Users/you/weather/build/index.js"]
}`;

const stdioSteps = [
  <>
    The host reads its config and <b>starts the server</b> as a child process: <code>node …/build/index.js</code>. No
    network, no port.
  </>,
  <>
    The client writes a request to the server’s <b>stdin</b>: one JSON message per line, never split across lines.
  </>,
  <>
    The server writes its response to <b>stdout</b>, also one line. The matching <code>id</code> tells the client which
    request it answers.
  </>,
  <>
    Logs go to <b>stderr</b>. stdout is reserved for protocol messages, so a stray <code>console.log</code> there breaks
    the connection.
  </>,
  <>
    To stop, the host <b>closes stdin</b>. The server should exit on its own; if it doesn’t, the host sends{' '}
    <code>SIGTERM</code>, then <code>SIGKILL</code>.
  </>,
];

function StdioPipes() {
  return (
    <Figure title="Talking over stdin and stdout" steps={stdioSteps}>
      {(step) => {
        const stdinOn = step === 1;
        const stdoutOn = step === 2;
        const stderrOn = step === 3;
        const closed = step === 4;
        const lines: { channel: Channel; text: string; at: number }[] = [
          { channel: 'stdin', text: REQ_LINE, at: 1 },
          { channel: 'stdout', text: RES_LINE, at: 2 },
          { channel: 'stderr', text: LOG_LINE, at: 3 },
        ];
        return (
          <div className="ltr mx-auto flex max-w-[860px] flex-col gap-6">
            <div className="grid items-stretch gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(110px,0.7fr)_minmax(0,1fr)] sm:gap-0">
              <Group label="Host" icon={AppWindow} dashed={false} active={step === 0} className="bg-surface/70">
                <CodeCard title="its config" lang="json" code={CONFIG} highlight={step === 0 ? [2, 3] : []} />
              </Group>

              <div className="hidden flex-col justify-center gap-4 px-1 sm:flex">
                <Arrow dir="right" label="stdin" flow={stdinOn} active={stdinOn} dashed={closed} />
                <Arrow dir="left" label="stdout" flow={stdoutOn} active={stdoutOn} dashed={closed} />
              </div>
              <div className="flex justify-center gap-16 sm:hidden">
                <Arrow dir="down" label="stdin" length={44} flow={stdinOn} active={stdinOn} dashed={closed} />
                <Arrow dir="up" label="stdout" length={44} flow={stdoutOn} active={stdoutOn} dashed={closed} />
              </div>

              <div className="flex flex-col">
                <Group
                  label="weather server · child process"
                  icon={SquareTerminal}
                  dashed={closed}
                  active={step === 0}
                  dim={closed}
                  className="bg-surface/70"
                >
                  <KV
                    rows={[
                      ['command', 'node …/build/index.js'],
                      ['pid', '41327'],
                      ['state', closed ? 'exited (code 0)' : 'running'],
                    ]}
                    highlight={step === 0 ? [0] : closed ? [2] : []}
                  />
                </Group>
                <div className="flex justify-center">
                  <Arrow dir="down" label="stderr" length={30} flow={stderrOn} active={stderrOn} />
                </div>
                <div
                  className={`flex items-center gap-2 rounded-xl border px-3 py-2 font-mono text-[11px] transition-colors duration-300 ${stderrOn ? 'border-accent-line bg-accent-soft text-ink' : 'border-line-2 bg-surface text-ink-3'}`}
                >
                  <ScrollText className="size-3.5 shrink-0" /> host’s log file
                </div>
              </div>
            </div>

            <div className="min-h-[150px] rounded-2xl border border-line-2 bg-surface px-3.5 py-2.5 shadow-sm">
              <div className="mb-1 font-mono text-[10.5px] uppercase tracking-[0.06em] text-ink-3">what travels on the pipes</div>
              {step === 0 && (
                <WireLine channel="note" text="$ node /Users/you/weather/build/index.js   (started by the host)" current />
              )}
              {lines
                .filter((l) => l.at <= step)
                .map((l) => (
                  <WireLine key={l.at} channel={l.channel} text={l.text} current={l.at === step} />
                ))}
              {closed && <WireLine channel="note" text="stdin closed → server reads end-of-file and exits" current />}
            </div>
          </div>
        );
      }}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 2: the same call on both transports                          */
/* ------------------------------------------------------------------ */

type Transport = 'stdio' | 'http';

const SLOW_REQ_LINE =
  '{"jsonrpc":"2.0","id":2,"method":"tools/call","params":{"name":"build_report","arguments":{"days":7},"_meta":{"progressToken":"r2","io.modelcontextprotocol/protocolVersion":"2026-07-28","io.modelcontextprotocol/clientCapabilities":{}}}}';
const progressLine = (n: number, msg: string) =>
  `{"jsonrpc":"2.0","method":"notifications/progress","params":{"progressToken":"r2","progress":${n},"total":3,"message":"${msg}"}}`;
const PROGRESS = [progressLine(1, 'Querying incidents'), progressLine(2, 'Querying deploys'), progressLine(3, 'Writing summary')];
const SLOW_RES_LINE =
  '{"jsonrpc":"2.0","id":2,"result":{"resultType":"complete","content":[{"type":"text","text":"7 days: 3 incidents, 41 deploys, 99.95% uptime"}]}}';

function httpRequest(slow: boolean, token: boolean) {
  return [
    'POST /mcp HTTP/1.1',
    'Host: mcp.example.com',
    'Content-Type: application/json',
    'Accept: application/json, text/event-stream',
    ...(token ? ['Authorization: Bearer eyJhbGciOiJSUzI1NiJ9…'] : []),
    'MCP-Protocol-Version: 2026-07-28',
    'Mcp-Method: tools/call',
    `Mcp-Name: ${slow ? 'build_report' : 'get_weather'}`,
    '',
    slow
      ? '{"jsonrpc":"2.0","id":2,"method":"tools/call","params":{"name":"build_report",…}}'
      : '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"get_weather",…}}',
  ].join('\n');
}

function httpResponse(slow: boolean, token: boolean) {
  if (!token)
    return [
      'HTTP/1.1 401 Unauthorized',
      'WWW-Authenticate: Bearer resource_metadata="https://mcp.example.com/.well-known/oauth-protected-resource"',
    ].join('\n');
  if (!slow)
    return ['HTTP/1.1 200 OK', 'Content-Type: application/json', '', RES_LINE].join('\n');
  return [
    'HTTP/1.1 200 OK',
    'Content-Type: text/event-stream',
    '',
    `data: ${PROGRESS[0]}`,
    '',
    `data: ${PROGRESS[1]}`,
    '',
    `data: ${PROGRESS[2]}`,
    '',
    `data: ${SLOW_RES_LINE}`,
  ].join('\n');
}

function SameCall() {
  const [transport, setTransport] = useState<Transport>('stdio');
  const [slow, setSlow] = useState(false);
  const [token, setToken] = useState(true);
  const http = transport === 'http';

  const stdioLines: { channel: Channel; text: string }[] = slow
    ? [
        { channel: 'stdin', text: SLOW_REQ_LINE },
        ...PROGRESS.map((p) => ({ channel: 'stdout' as const, text: p })),
        { channel: 'stdout', text: SLOW_RES_LINE },
      ]
    : [
        { channel: 'stdin', text: REQ_LINE },
        { channel: 'stdout', text: RES_LINE },
      ];

  const facts = http
    ? ['over the network', 'one POST per message', 'one endpoint: /mcp', token ? 'bearer token' : 'no token']
    : ['same machine', 'started by the host', 'one line per message', 'no network'];

  return (
    <Figure
      title="The same call, two transports"
      kind="play"
      onReset={() => {
        setTransport('stdio');
        setSlow(false);
        setToken(true);
      }}
      controls={
        <Controls>
          <Segmented
            label="Transport"
            value={transport}
            onChange={setTransport}
            options={[
              { value: 'stdio', label: 'stdio', icon: Laptop },
              { value: 'http', label: 'Streamable HTTP', icon: Globe },
            ]}
          />
          <Toggle label="A slow tool that reports progress" checked={slow} onChange={setSlow} />
          {http && <Toggle label="Send a valid access token" checked={token} onChange={setToken} />}
        </Controls>
      }
    >
      <div className="mx-auto flex max-w-[860px] flex-col gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-ink">
            {http ? <Cloud className="size-4 text-ink-3" /> : <Laptop className="size-4 text-ink-3" />}
            {http ? 'Remote server' : 'Local server'}
          </span>
          {facts.map((f) => (
            <Chip key={f} tone={f === 'no token' ? 'warn' : 'neutral'}>
              {f}
            </Chip>
          ))}
        </div>

        {http ? (
          <motion.div key={`http-${slow}-${token}`} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="grid min-w-0 gap-3 lg:grid-cols-2">
            <CodeCard title="client → server" lang="http" code={httpRequest(slow, token)} highlight={token ? [5, 6, 7, 8] : [5, 6, 7]} />
            <CodeCard
              title="server → client"
              lang="http"
              code={httpResponse(slow, token)}
              highlight={!token ? [1, 2] : slow ? [2] : [1, 2]}
            />
          </motion.div>
        ) : (
          <motion.div
            key={`stdio-${slow}`}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-2xl border border-line-2 bg-surface px-3.5 py-2.5 shadow-sm"
          >
            {stdioLines.map((l, i) => (
              <WireLine key={i} channel={l.channel} text={l.text} current />
            ))}
          </motion.div>
        )}

        <p className="text-center text-[13.5px] leading-snug text-ink-3">
          {!http &&
            (slow ? (
              <>Progress updates are just more lines on stdout, matched to the call by its <code>progressToken</code>.</>
            ) : (
              <>Two lines and done. The JSON is exactly what a remote server would get in an HTTP body.</>
            ))}
          {http &&
            (!token ? (
              <>No token, no answer. The 401 tells the client where to learn how to sign in (lesson 6).</>
            ) : slow ? (
              <>
                The server answers with an <b>event stream</b>: progress first, the result last, then it closes. Closing
                it early cancels the call.
              </>
            ) : (
              <>A quick call gets a plain JSON reply. The headers repeat the method and tool name so gateways can route without parsing the body.</>
            ))}
        </p>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* The lesson                                                          */
/* ------------------------------------------------------------------ */

export default function Transports() {
  return (
    <>
      <Lead>
        MCP messages are plain JSON. A <b>transport</b> is how that JSON travels between client and server, and MCP
        defines two. Local servers use <b>stdio</b>: the host starts the server and they talk through its standard input
        and output. Remote servers use <b>Streamable HTTP</b>: every message is an HTTP POST to a single address.
      </Lead>

      <h2>stdio: a server as a child process</h2>
      <p>
        A local server is a program on your machine, like any command-line tool. The host starts it itself, with the
        command from its config, and keeps it running as a{' '}
        <Term def="A program started by another program. The parent can write to its input, read its output and stop it.">
          child process
        </Term>
        . Every program gets three{' '}
        <Term def="stdin, stdout and stderr: the input, output and error channels every program starts with. In a terminal they are your keyboard and your screen.">
          standard streams
        </Term>
        , and MCP turns them into a private, two-way pipe.
      </p>

      <StdioPipes />

      <p>
        That is the whole transport: no ports, no network, no sign-in. The server can only be reached by the process
        that started it, and it runs with your user’s permissions, which is both why it is simple and why you should
        only run local servers you trust.
      </p>

      <Warning title="Never print to stdout">
        In a stdio server, stdout belongs to the protocol. A debug <code>console.log</code> or <code>print()</code> puts
        a line there that isn’t JSON, and the host fails to parse it. Log with <code>console.error</code>, Python’s{' '}
        <code>logging</code> module, or anything else that writes to stderr.
      </Warning>

      <h2>Streamable HTTP: one address for everything</h2>
      <p>
        A remote server is a web service with one URL, its MCP endpoint, such as{' '}
        <code>https://mcp.example.com/mcp</code>. The client sends every message as its own HTTP POST to that address.
        Alongside the JSON body, a few headers repeat the protocol version, the method and the tool name, so proxies
        and gateways can route or block a request without reading it.
      </p>
      <p>
        The server picks how to reply. A quick answer comes back as a single JSON body. A slow one can come back as a{' '}
        <Term def="Server-Sent Events: a long HTTP response that delivers a series of small messages, each starting with data:. It only flows from server to client.">
          stream of events
        </Term>
        , with progress updates first and the result last. Compare the same calls on both transports.
      </p>

      <SameCall />

      <p>
        Notice what didn’t change: the JSON-RPC message inside. A transport only moves messages, so a server written
        with an SDK can often offer both transports from the same code.
      </p>

      <Table
        head={['', 'stdio', 'Streamable HTTP']}
        rows={[
          ['Where the server runs', 'On your machine, started by the host', 'Anywhere on the network, always running'],
          ['How messages travel', 'One JSON message per line on stdin and stdout', 'One HTTP POST per message, to one endpoint'],
          ['Slow calls', 'Progress lines on stdout', 'An event stream in the response'],
          ['Cancelling', <code key="c">notifications/cancelled</code>, 'Close the response stream'],
          ['Clients per server', 'One: the host that started it', 'Many, from many users'],
          ['Signing in', 'Credentials from environment variables', 'OAuth 2.1 access tokens'],
        ]}
      />

      <Note title="What happened to SSE and sessions?">
        Remote MCP first used a transport called HTTP+SSE: one long-lived stream for the server’s messages and a
        second URL for the client’s. Streamable HTTP replaced it in March 2025, and it is now deprecated. Until{' '}
        <code>2026-07-28</code>, Streamable HTTP also had sessions, tied together with an <code>Mcp-Session-Id</code>{' '}
        header. The current version dropped them, so you will only meet both in older servers.
      </Note>

      <InProduction title="Remote servers scale like web apps">
        With no sessions, every POST stands alone, so a load balancer can send each request to a different copy of the
        server, and a deploy or a crash loses nothing but in-flight calls. The usual web hygiene applies: require
        authentication, check the <code>Origin</code> header so web pages can’t reach a server running on someone’s
        laptop, and bind local HTTP servers to <code>127.0.0.1</code>, not every network interface.
      </InProduction>

      <Quiz
        question="Your stdio server prints “Server started!” with console.log, and the host immediately reports a parse error. Why?"
        options={[
          'stdio servers must not produce any output at all',
          'stdout carries the protocol, so a line that isn’t JSON corrupts it; log to stderr instead',
          'The host expected the server to use HTTP',
          'console.log is too slow for MCP',
        ]}
        answer={1}
        explain="In stdio, every line on stdout must be a JSON-RPC message. Logs belong on stderr, which the host may record but never parses as protocol."
      />

      <Takeaways
        items={[
          <>
            A transport only moves <b>JSON-RPC messages</b>; the messages are the same on both.
          </>,
          <>
            <b>stdio</b>: the host starts the server as a child process and they swap one JSON message per line on
            stdin and stdout. Logs go to stderr.
          </>,
          <>
            <b>Streamable HTTP</b>: one POST per message to a single endpoint, answered with JSON or an event stream.
            No sessions, so remote servers scale like any web service.
          </>,
        ]}
      />
    </>
  );
}
