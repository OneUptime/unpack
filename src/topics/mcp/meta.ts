import type { TopicMeta } from '../../content/types.ts';

export const mcp: TopicMeta = {
  slug: 'mcp',
  headline: 'MCP, unpacked.',
  next: ['sre', 'observability'],
  lessons: [
    {
      id: 'what-is-mcp',
      title: 'What is MCP, and why does it exist?',
      short: 'Why MCP',
      summary:
        'MCP is one standard way for AI apps to connect to tools and data, so M apps and N tools need M + N integrations instead of M × N.',
      level: 'Beginner',
      minutes: 6,
      keywords: ['model context protocol', 'integrations', 'm x n', 'ai agents', 'usb-c for ai'],
    },
    {
      id: 'architecture',
      title: 'How do hosts, clients and servers fit together?',
      short: 'Architecture',
      summary:
        'A host app runs one client per server. They talk in JSON-RPC, and every request says which protocol version it speaks, so there is no handshake.',
      level: 'Beginner',
      minutes: 7,
      keywords: ['host', 'client', 'server', 'json-rpc', 'server/discover', 'capabilities', 'stateless'],
    },
    {
      id: 'tools-resources-prompts',
      title: 'What can an MCP server offer?',
      short: 'Tools, resources & prompts',
      summary:
        'Tools are actions the model can call, resources are data the app can read, and prompts are templates the user can choose.',
      level: 'Intermediate',
      minutes: 8,
      keywords: ['tools', 'resources', 'prompts', 'json schema', 'tools/list'],
    },
    {
      id: 'a-tool-call',
      title: 'What happens when an agent calls a tool?',
      short: 'A tool call',
      summary:
        'The model asks for a tool, the host checks with you, the client sends tools/call, and the server’s result flows back into the conversation.',
      level: 'Intermediate',
      minutes: 7,
      keywords: ['tools/call', 'function calling', 'agent loop', 'approval', 'result'],
    },
    {
      id: 'transports',
      title: 'How do MCP messages travel?',
      short: 'Transports',
      summary:
        'Local servers talk over stdin and stdout. Remote servers use Streamable HTTP: plain POST requests that can stream progress back and carry an access token.',
      level: 'Intermediate',
      minutes: 7,
      keywords: ['stdio', 'streamable http', 'server-sent events', 'stateless', 'oauth'],
    },
    {
      id: 'security',
      title: 'How do you use MCP safely?',
      short: 'Security',
      summary:
        'Treat every tool result as untrusted input, give servers the least access they need, and keep a human in the loop for actions that matter.',
      level: 'Advanced',
      minutes: 8,
      keywords: ['prompt injection', 'tool poisoning', 'least privilege', 'human in the loop', 'oauth 2.1'],
    },
    {
      id: 'designing-tools',
      title: 'How do you design tools a model can use well?',
      short: 'Tool design',
      summary:
        'A model sees only a tool’s name, description and schema, so shape tools around tasks, make wrong calls hard to write and keep results short.',
      level: 'Advanced',
      minutes: 8,
      keywords: ['tool design', 'tool descriptions', 'json schema', 'enum', 'pagination', 'context window', 'idempotent'],
    },
    {
      id: 'build-a-server',
      title: 'How do you build your own MCP server?',
      short: 'Build a server',
      summary:
        'An MCP server is a small program that declares a few tools with JSON Schema inputs and handles calls — around thirty lines with an SDK.',
      level: 'Advanced',
      minutes: 8,
      keywords: ['sdk', 'typescript', 'python', 'mcpserver', 'inspector', 'stdio'],
    },
  ],
  outcomes: [
    'Explain what MCP standardises, and why it lets M apps and N tools connect with M + N pieces instead of M × N.',
    'Tell the host, its clients and its servers apart, and explain why the model never talks to a server directly.',
    'Choose between a tool, a resource and a prompt by who decides when it is used, and write tool descriptions a model can follow.',
    'Trace a tool call from the model’s request through your approval to `tools/call` and back, and tell protocol errors from tool errors.',
    'Recognise prompt injection, tool poisoning and the lethal trifecta, and limit the damage with least access, sandboxing and human approval.',
    'Build a server with an official SDK, test it in the MCP Inspector, and connect it to an app over stdio or Streamable HTTP.',
  ],
  glossary: [
    {
      term: 'Tool calling',
      def: 'A model feature, also called function calling: the app describes the tools on offer, and when the model needs one it replies with a structured request instead of an answer. The app runs the tool.',
      lesson: 'what-is-mcp',
    },
    {
      term: 'Host',
      def: 'The AI app you use, such as a chat app, an IDE or your own agent. It owns the model and the conversation, and decides which servers to connect to and which tool calls need your approval.',
      lesson: 'architecture',
    },
    {
      term: 'MCP client',
      def: 'The part of a host that speaks MCP. The host creates one client for each server it connects to, so a server that crashes or misbehaves can’t disturb the others.',
      lesson: 'architecture',
    },
    {
      term: 'MCP server',
      def: 'A small program that offers tools, resources and prompts over MCP, usually in front of an API, a database or files you already have. It sees only the requests sent to it, never the whole conversation.',
      lesson: 'architecture',
    },
    {
      term: 'JSON-RPC',
      def: 'A small standard for remote calls written in JSON. A request has a method name, parameters and an id; the response carries the same id with either a result or an error.',
      lesson: 'architecture',
    },
    {
      term: 'Tool',
      def: 'An action a server offers, such as searching or creating a ticket, described by a name, a description and a JSON Schema for its inputs. The model decides when to call it.',
      lesson: 'tools-resources-prompts',
    },
    {
      term: 'Resource',
      def: 'Data a server offers for reading, such as a file, a record or a log, identified by a URI. The app, not the model, decides when to read it and add it to the conversation.',
      lesson: 'tools-resources-prompts',
    },
    {
      term: 'Prompt',
      def: 'A ready-made template a server offers, often shown as a slash command. You choose when to use it, and the server fills it in with your arguments.',
      lesson: 'tools-resources-prompts',
    },
    {
      term: 'Elicitation',
      def: 'A way for a server to ask you for input in the middle of a request, through a simple form the host shows. Servers must not use it to ask for passwords, API keys or payment details.',
      lesson: 'tools-resources-prompts',
    },
    {
      term: 'Agent',
      def: 'A model running in a loop: it calls a tool, reads the result and decides what to do next, until it can answer in plain text. MCP supplies the tools; the host runs the loop.',
      lesson: 'a-tool-call',
    },
    {
      term: 'stdio',
      def: 'The transport for local servers. The host starts the server as a child process, and they exchange one JSON-RPC message per line over its standard input and output; logs go to standard error.',
      lesson: 'transports',
    },
    {
      term: 'Streamable HTTP',
      def: 'The transport for remote servers. The client sends every message as an HTTP POST to one endpoint, and the server replies with plain JSON or, for slow calls, a stream of events.',
      lesson: 'transports',
    },
    {
      term: 'Prompt injection',
      def: 'Hiding instructions in text a model will read, such as an email, a web page or a tool result, so it follows them instead of the user. Hiding them in a tool’s description is called tool poisoning.',
      lesson: 'security',
    },
    {
      term: 'Lethal trifecta',
      def: 'Private data, untrusted content and a way to send data out, all within one agent’s reach. Together they let injected instructions leak your data; take away any one and the attack fails.',
      lesson: 'security',
    },
    {
      term: 'Input schema',
      def: 'The JSON Schema that describes a tool’s arguments. Clear names, enums, formats and ranges help the model fill them in right first time, and let the server reject a bad call with a useful error.',
      lesson: 'designing-tools',
    },
    {
      term: 'MCP Inspector',
      def: 'The official developer tool for MCP servers. It connects the way a host would, shows the tools, resources and prompts and every message on the wire, and lets you call tools by hand.',
      lesson: 'build-a-server',
    },
  ],
  faq: [
    {
      q: 'What is MCP, and what problem does it solve?',
      a: 'MCP, the Model Context Protocol, replaces one-off integrations between AI apps and tools with one open standard. Without it, every app connects to every tool its own way, so M apps and N tools need up to M × N integrations. With MCP, each app implements the protocol once and each tool gets one server, so M + N pieces are enough. It is only a protocol, though: not a model, an agent framework or a hosted service.',
    },
    {
      q: 'Is MCP the same as function calling?',
      a: 'No, they work together. Function calling is how a model asks for a tool: the app sends tool definitions, and the model replies with a structured call instead of an answer. MCP is how the app finds tools that live in other programs and calls them over a standard connection. The host lists its servers’ tools, hands them to the model as function definitions, and turns each call the model makes into a `tools/call` request.',
    },
    {
      q: 'What is the difference between an MCP server and an API?',
      a: 'An MCP server is usually a thin layer on top of an API, not a replacement for it. The API still does the work; the server describes the API’s operations as tools, with names, descriptions and input schemas a model can read, and offers them over one protocol that every MCP app understands. Build that layer once and the API is usable from any MCP app, with no glue code in each.',
    },
    {
      q: 'How do I build my own MCP server?',
      a: 'Start with an official SDK, such as the TypeScript or Python one. Give the server a name, register each tool with a clear description and a typed input schema, and return content from its handler, flagged `isError: true` when something fails. Serve it over stdio, test it with the MCP Inspector, then add the command that starts it, with absolute paths, to your app’s config.',
    },
    {
      q: 'Why does printing to the console break my MCP server?',
      a: 'In a stdio server, stdout carries the protocol, so every line there must be a JSON-RPC message. A stray `console.log` or `print()` puts plain text into the stream, and the host can’t parse it. Log to stderr instead, with `console.error` or Python’s `logging` module. If the app can’t start the server at all, check that its config uses absolute paths.',
    },
    {
      q: 'Are MCP servers safe to use?',
      a: 'They can be, if you assume the model can be fooled and limit what a fooled model can do. Any text it reads, including tool descriptions and results, can carry injected instructions, so don’t let one session combine private data, untrusted content and a way to send data out. Give each server the narrowest token that works, sandbox local servers you don’t fully trust, and approve every action that writes, sends or deletes.',
    },
  ],
  cheatsheet: {
    title: 'MCP messages and commands to know',
    items: [
      { cmd: 'npx @modelcontextprotocol/inspector', does: 'Open a UI to poke at any MCP server' },
      { cmd: '{"jsonrpc":"2.0","id":1,"method":"server/discover"}', does: 'Ask a server for its versions and capabilities' },
      { cmd: '{"jsonrpc":"2.0","id":2,"method":"tools/list"}', does: 'Ask a server which tools it offers' },
      { cmd: '{"jsonrpc":"2.0","id":3,"method":"tools/call","params":{"name":"get_incidents","arguments":{"status":"open"}}}', does: 'Call one tool with arguments' },
      { cmd: '{"jsonrpc":"2.0","id":4,"method":"resources/read","params":{"uri":"file:///runbook.md"}}', does: 'Read a resource by URI' },
      { cmd: '"enum": ["SEV1", "SEV2", "SEV3"]', does: 'Limit a tool argument to the values the server accepts' },
      { cmd: 'npm install @modelcontextprotocol/server', does: 'The official TypeScript SDK (v2) for servers' },
      { cmd: 'pip install "mcp[cli]"', does: 'The official Python SDK' },
      { cmd: 'claude mcp add --transport http my-server https://example.com/mcp', does: 'Connect a remote MCP server to Claude Code' },
    ],
  },
};
