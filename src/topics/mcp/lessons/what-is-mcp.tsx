import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  AppWindow,
  Bell,
  Bot,
  Calendar,
  Check,
  Cloud,
  CloudSun,
  Code2,
  Database,
  FileText,
  Folder,
  GitBranch,
  Globe,
  Laptop,
  Mail,
  MessageSquare,
  Monitor,
  Search,
  Siren,
  Smartphone,
  Sparkles,
  Terminal,
  Ticket,
  type LucideIcon,
} from 'lucide-react';
import {
  Analogy,
  Arrow,
  CodeBlock,
  Controls,
  Deeper,
  Figure,
  Group,
  Lead,
  Node,
  Quiz,
  Row,
  SceneLabel,
  Slider,
  Stat,
  Table,
  Takeaways,
  Term,
  Toggle,
} from '../../../learn';

/* ------------------------------------------------------------------ */
/* Figure 1: one round of tool calling                                 */
/* ------------------------------------------------------------------ */

const loopSteps = [
  <>
    A model only reads and writes text: its <b>context window</b>. Before you type anything, the app adds a list of{' '}
    <b>tools</b> the model may ask for.
  </>,
  <>
    You ask: “Do I need a jacket in Paris today?” The model can’t know today’s weather. Its training ended long before
    today.
  </>,
  <>
    So instead of guessing, the model writes a <b>tool request</b>: <code>get_weather</code>, city Paris. It can’t run
    anything itself.
  </>,
  <>
    The <b>app</b> does the work. It calls a weather service with the arguments the model chose.
  </>,
  <>
    The app pastes the <b>result</b> into the context window, right after the request.
  </>,
  <>
    Now the model has the facts and answers. Ask, run, read: that loop is <b>tool calling</b>. MCP standardises where
    the tools come from.
  </>,
];

type Who = 'app' | 'you' | 'model' | 'tool';

const WHO: Record<Who, string> = {
  app: 'from the app',
  you: 'from you',
  model: 'written by the model',
  tool: 'tool result',
};

const BLOCKS: { at: number; who: Who; text: React.ReactNode }[] = [
  {
    at: 0,
    who: 'app',
    text: (
      <>
        Tools you can ask for: <code>get_weather(city)</code> returns the current weather.
      </>
    ),
  },
  { at: 1, who: 'you', text: <>Do I need a jacket in Paris today?</> },
  {
    at: 2,
    who: 'model',
    text: (
      <>
        <span className="text-accent-ink">→ call</span> <code>get_weather</code> <code>{'{ "city": "Paris" }'}</code>
      </>
    ),
  },
  { at: 4, who: 'tool', text: <>9 °C, wind 22 km/h</> },
  { at: 5, who: 'model', text: <>Yes. It’s 9 °C with a 22 km/h wind, so take a jacket.</> },
];

function ContextBlock({ who, focus, children }: { who: Who; focus: boolean; children: React.ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: 'spring', stiffness: 320, damping: 30 }}
      className={[
        'rounded-xl border px-3 py-2 transition-colors duration-300',
        focus ? 'border-accent-line bg-accent-soft' : 'border-line-2 bg-surface',
      ].join(' ')}
    >
      <div className={`mb-0.5 font-mono text-[10px] uppercase tracking-[0.06em] ${focus ? 'text-accent-ink' : 'text-ink-3'}`}>
        {WHO[who]}
      </div>
      <div className="text-[13px] leading-snug text-ink [&_code]:font-mono [&_code]:text-[12px]">{children}</div>
    </motion.div>
  );
}

function ToolLoop() {
  return (
    <Figure title="One round of tool calling" steps={loopSteps}>
      {(step) => {
        const toModel = step === 0 || step === 1 || step === 4;
        const fromModel = step === 2 || step === 5;
        const label = ['tools', 'question', 'request', '', 'result', 'answer'][step];
        const newest = BLOCKS.filter((b) => b.at <= step).at(-1);
        return (
          <div className="ltr mx-auto flex max-w-[560px] flex-col gap-6">
            <Row stack={false} gap={1} justify="center">
              <Node icon={Sparkles} label="Model" size="sm" stacked active={step === 2 || step === 5} />
              <Arrow
                dir={fromModel ? 'right' : 'left'}
                both={!toModel && !fromModel}
                flow={toModel || fromModel}
                label={label || undefined}
              />
              <Node icon={AppWindow} label="App" size="sm" stacked active={step === 0 || step === 3 || step === 4} />
              <Arrow dir="right" both={step !== 3} flow={step === 3} label={step === 3 ? 'call' : undefined} />
              <Node icon={CloudSun} label="Weather" size="sm" stacked active={step === 3} />
            </Row>
            <Group label="Context window · what the model sees" dashed={false} className="bg-surface/60">
              <div className="flex min-h-[248px] flex-col gap-2">
                {BLOCKS.filter((b) => b.at <= step).map((b) => (
                  <ContextBlock key={b.at} who={b.who} focus={b === newest && b.at === step}>
                    {b.text}
                  </ContextBlock>
                ))}
                {step === 3 && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="rounded-xl border border-dashed border-line-3 px-3 py-2 font-mono text-[11.5px] text-ink-3"
                  >
                    waiting for the app to run get_weather…
                  </motion.div>
                )}
              </div>
            </Group>
          </div>
        );
      }}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 2: count the integrations                                    */
/* ------------------------------------------------------------------ */

const APP_ICONS: LucideIcon[] = [MessageSquare, Code2, Bot, Terminal, Smartphone, AppWindow, Monitor, Laptop];
const TOOL_ICONS: LucideIcon[] = [
  GitBranch,
  Database,
  Calendar,
  Siren,
  Mail,
  FileText,
  Globe,
  Ticket,
  Cloud,
  Bell,
  Search,
  Folder,
];

function Header({ icon: Icon, lit, size }: { icon: LucideIcon; lit: boolean; size: number }) {
  return (
    <span
      className={`grid place-items-center rounded-md transition-colors duration-300 ${lit ? 'bg-accent text-on-accent' : 'bg-surface-3 text-ink-2'}`}
      style={{ width: size, height: size }}
    >
      <Icon style={{ width: size * 0.55, height: size * 0.55 }} />
    </span>
  );
}

function IntegrationCount() {
  const [apps, setApps] = useState(3);
  const [tools, setTools] = useState(6);
  const [mcp, setMcp] = useState(false);
  const pieces = mcp ? apps + tools : apps * tools;
  const nextTool = mcp ? 1 : apps;
  const size = tools > 9 ? 19 : tools > 6 ? 23 : 28;

  return (
    <Figure
      title="Count the integrations"
      kind="play"
      onReset={() => {
        setApps(3);
        setTools(6);
        setMcp(false);
      }}
      controls={
        <Controls>
          <Slider label="AI apps" value={apps} min={1} max={8} onChange={setApps} />
          <Slider label="Tools and data sources" value={tools} min={1} max={12} onChange={setTools} />
          <Toggle label="Use MCP" checked={mcp} onChange={setMcp} />
        </Controls>
      }
    >
      <div className="ltr mx-auto grid max-w-[760px] items-center gap-8 md:grid-cols-[minmax(0,1fr)_230px]">
        <div className="flex justify-center">
          <div
            className="grid gap-1"
            style={{ gridTemplateColumns: `${size}px repeat(${tools}, ${size}px)` }}
            aria-label={`${apps} apps by ${tools} tools`}
          >
            <span />
            {TOOL_ICONS.slice(0, tools).map((icon, c) => (
              <Header key={`t${c}`} icon={icon} lit={mcp} size={size} />
            ))}
            {APP_ICONS.slice(0, apps).map((icon, r) => (
              <React.Fragment key={`r${r}`}>
                <Header icon={icon} lit={mcp} size={size} />
                {Array.from({ length: tools }).map((_, c) => (
                  <motion.span
                    key={c}
                    initial={{ opacity: 0, scale: 0.6 }}
                    animate={{ opacity: 1, scale: mcp ? 0.7 : 1 }}
                    transition={{ type: 'spring', stiffness: 320, damping: 26 }}
                    className={[
                      'grid place-items-center rounded-md border transition-colors duration-300',
                      mcp ? 'border-transparent text-ink-4' : 'border-warn-line bg-warn-soft',
                    ].join(' ')}
                    style={{ width: size, height: size }}
                  >
                    {mcp && <Check style={{ width: size * 0.5, height: size * 0.5 }} />}
                  </motion.span>
                ))}
              </React.Fragment>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-5 md:grid-cols-1">
          <motion.div key={`${mcp}-${pieces}`} initial={{ opacity: 0.4, y: 4 }} animate={{ opacity: 1, y: 0 }}>
            <Stat
              size="lg"
              tone={mcp ? 'accent' : 'warn'}
              value={pieces}
              label={mcp ? `pieces to build: ${apps} clients + ${tools} servers` : `integrations to build: ${apps} × ${tools}`}
            />
          </motion.div>
          <Stat
            size="md"
            tone={mcp ? 'accent' : 'warn'}
            value={`+${nextTool}`}
            label={mcp ? 'to add one more tool: its server' : `to add one more tool: one per app`}
          />
        </div>
      </div>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[12.5px] text-ink-3">
        <span className="inline-flex items-center gap-1.5">
          <span className="size-3 rounded-[4px] border border-warn-line bg-warn-soft" /> custom integration
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="size-3 rounded-[4px] bg-accent" /> MCP client (apps) or server (tools)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Check className="size-3.5 text-ink-4" /> works, nothing to build
        </span>
      </div>
      <SceneLabel className="!text-[14px]">
        {mcp ? (
          <>
            Each app speaks MCP once and each tool gets one server, so every app can use every tool. A new tool works in
            all {apps} apps the day its server exists.
          </>
        ) : (
          <>
            Every app–tool pair needs its own glue code, and each one breaks in its own way when an API changes. One new
            tool means <b>{apps}</b> more integrations.
          </>
        )}
      </SceneLabel>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* The lesson                                                          */
/* ------------------------------------------------------------------ */

const DESKTOP_CONFIG = `{
  "mcpServers": {
    "files": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-filesystem", "/Users/you/Documents"]
    },
    "git": {
      "command": "uvx",
      "args": ["mcp-server-git", "--repository", "/Users/you/code/shop"]
    }
  }
}`;

export default function WhatIsMcp() {
  return (
    <>
      <Lead>
        Large language models are brilliant with text and blind to everything else: your files, your database, today’s
        incidents. To be useful, an AI app has to fetch that context and run tools on the model’s behalf. The{' '}
        <b>Model Context Protocol</b>, MCP, is one open standard for that connection, so any AI app can plug into any
        tool that speaks it.
      </Lead>

      <h2>A model can only read and write text</h2>
      <p>
        A model turns text into more text. Everything it knows comes from its training data, which stops at some date,
        and from its{' '}
        <Term def="The text a model reads before it answers: the app’s instructions, the conversation so far and anything the app has added, such as file contents or tool results. It has a size limit.">
          context window
        </Term>
        . It can’t open a file, run a query or look out of the window to check the weather.
      </p>
      <p>
        Apps get around this with{' '}
        <Term def="A model feature, also called function calling. The app describes tools to the model; when the model needs one, it replies with a structured request instead of an answer, and the app runs it.">
          tool calling
        </Term>
        . The app tells the model which tools exist. When the model needs one, it writes a request instead of an answer.
        The app runs the tool, and the result goes back into the context. Step through one round.
      </p>

      <ToolLoop />

      <p>
        Notice who does what. The model only ever produces text, the tool request included. The app decides whether to
        run the tool, runs it, and controls what the model sees next. MCP doesn’t change that picture. It standardises
        the link on the right, between the app and its tools.
      </p>

      <h2>The M × N problem</h2>
      <p>
        Before MCP, every app wired up every tool by hand. A chat app that wanted GitHub, Postgres and Slack needed
        three integrations, each with its own sign-in, data formats and error handling. A code editor that wanted the
        same tools wrote them all again, its own way. With M apps and N tools, that is up to M × N integrations, and
        every one breaks a little each time an API changes.
      </p>
      <p>
        A standard turns that product into a sum. Each app implements the protocol once, as an{' '}
        <Term def="The part of an AI app that speaks MCP. The app runs one client for each server it connects to.">
          MCP client
        </Term>
        . Each tool gets one{' '}
        <Term def="A small program that offers tools and data over MCP. It usually wraps an API, a database or files you already have.">
          MCP server
        </Term>
        . Any client can talk to any server, so M apps and N tools need M + N pieces. Drag the sliders, then turn MCP
        on.
      </p>

      <IntegrationCount />

      <p>
        The second number matters even more than the first. Without a standard, a new tool costs one integration per
        app, so most tools only ever reach a few apps. With MCP it costs one server, and every MCP app can use it on day
        one.
      </p>

      <Analogy title="One port for everything">
        Before USB, every device had its own plug: one for the printer, another for the keyboard, a third for the
        camera. USB-C made one port that fits them all. MCP aims to be that port for AI apps. Build a server once, and
        it plugs into Claude, ChatGPT, VS Code, Cursor or your own agent.
      </Analogy>

      <h2>One protocol, many apps and servers</h2>
      <p>
        MCP is an open specification with free, official SDKs in several languages. Anthropic published it in November
        2024. Within a year it was supported by Claude, ChatGPT, Gemini, Microsoft Copilot, VS Code and Cursor, among
        many others, and in December 2025 Anthropic donated it to the Agentic AI Foundation, part of the Linux
        Foundation, to give it a neutral home.
      </p>
      <p>
        For you, plugging a server into an app is usually a few lines of configuration. Here is Claude Desktop’s config
        file with two servers that run on your own computer: one that works with a folder of files, and one that can
        read a git repository.
      </p>

      <CodeBlock title="claude_desktop_config.json" lang="json" code={DESKTOP_CONFIG} highlight={[3, 7]} />

      <p>
        Restart the app and the model can list and read those files and look through the repository’s history, with no
        change to the app’s code. Delete the lines and the tools are gone. The app starts each server itself, using the
        command you gave it.
      </p>

      <h2>What MCP is, and what it is not</h2>
      <p>MCP often gets credit for more than it does. It is worth being precise.</p>

      <Table
        head={['MCP is not…', 'What is actually true']}
        rows={[
          ['A model or an AI feature', 'It is a protocol: a set of JSON messages. It works with any model the app uses.'],
          [
            'An agent framework',
            'It doesn’t plan, loop or decide anything. The app and its model do that; MCP carries the messages.',
          ],
          [
            'A hosted service',
            'There is nothing to sign up for. It is an open specification with free SDKs, and servers run wherever you put them.',
          ],
          [
            'A replacement for APIs',
            'Most servers are thin wrappers around an API you already have, described so that a model can use it.',
          ],
          [
            'Secure by default',
            'It gives you the hooks for safety, such as approvals and sign-in, but you still have to use them well. Lesson 6 shows how.',
          ],
        ]}
      />

      <Deeper title="Isn’t this just function calling?">
        <p>
          Function calling is how a model API lets the model ask for a tool. You send tool definitions with your
          request, and the model replies with a structured call. It says nothing about where those tools live, how they
          run or how another app could reuse them.
        </p>
        <p>
          MCP is the other half: how an app discovers tools that live in separate programs and calls them over a
          standard connection. The two work together. The app lists the tools from its MCP servers, hands them to its
          model as function definitions, and turns the model’s function calls into MCP requests.
        </p>
      </Deeper>

      <Quiz
        question="A company has 4 AI apps and wants each of them to use 10 internal tools. With MCP, how many pieces does it need to build?"
        options={['40', '14', '10', '4']}
        answer={1}
        ordered
        explain="Each app implements MCP once (4 clients) and each tool gets one MCP server (10 servers): 4 + 10 = 14 pieces, instead of 4 × 10 = 40 custom integrations."
      />

      <Takeaways
        items={[
          <>
            A model only reads and writes text. To act, it <b>asks for a tool</b>; the app runs it and puts the result
            back into the context.
          </>,
          <>
            MCP is an <b>open standard</b> for connecting AI apps to tools and data: build a server once and every MCP
            app can use it, so M apps and N tools need <b>M + N</b> pieces, not M × N.
          </>,
          <>
            MCP is a <b>protocol</b>, not a model, a framework or a service. It defines the messages; servers do the
            work, and the app stays in charge.
          </>,
        ]}
      />
    </>
  );
}
