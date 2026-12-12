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
  cheatsheet: {
    title: 'MCP messages and commands to know',
    items: [
      { cmd: 'npx @modelcontextprotocol/inspector', does: 'Open a UI to poke at any MCP server' },
      { cmd: '{"jsonrpc":"2.0","id":1,"method":"server/discover"}', does: 'Ask a server for its versions and capabilities' },
      { cmd: '{"jsonrpc":"2.0","id":2,"method":"tools/list"}', does: 'Ask a server which tools it offers' },
      { cmd: '{"jsonrpc":"2.0","id":3,"method":"tools/call","params":{"name":"get_incidents","arguments":{"status":"open"}}}', does: 'Call one tool with arguments' },
      { cmd: '{"jsonrpc":"2.0","id":4,"method":"resources/read","params":{"uri":"file:///runbook.md"}}', does: 'Read a resource by URI' },
      { cmd: 'npm install @modelcontextprotocol/server', does: 'The official TypeScript SDK (v2) for servers' },
      { cmd: 'pip install "mcp[cli]"', does: 'The official Python SDK' },
      { cmd: 'claude mcp add --transport http my-server https://example.com/mcp', does: 'Connect a remote MCP server to Claude Code' },
    ],
  },
};
