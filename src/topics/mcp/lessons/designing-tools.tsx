import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { CircleCheck, CircleX, MessageSquare, Server, TriangleAlert } from 'lucide-react';
import {
  Chip,
  CodeBlock,
  CodeTabs,
  Controls,
  Deeper,
  Figure,
  InProduction,
  Lead,
  Meter,
  Quiz,
  SceneLabel,
  Segmented,
  Slider,
  Stat,
  Table,
  Takeaways,
  Term,
  Toggle,
  Warning,
  type Tone,
} from '../../../learn';

/** Token counts are estimates, so round them: hundreds above 1,000, tens above 100. */
const fmtTokens = (n: number) =>
  (n >= 1000 ? Math.round(n / 100) * 100 : n >= 100 ? Math.round(n / 10) * 10 : Math.round(n)).toLocaleString('en-US');

function Question({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto flex max-w-[460px] items-start gap-2.5 rounded-2xl border border-line-2 bg-surface px-3.5 py-2.5 shadow-sm">
      <MessageSquare className="mt-[3px] size-4 shrink-0 text-accent-ink" />
      <span className="text-[14px] leading-snug text-ink">{children}</span>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 1: one question, two tool sets                               */
/* ------------------------------------------------------------------ */

interface Hop {
  call: string;
  result: string;
  tokens: number;
}

const API_TOOLS = ['list_services', 'get_service', 'get_escalation_policy', 'get_schedule', 'get_user', 'list_users'];
const TASK_TOOLS = ['who_is_on_call', 'list_open_incidents', 'create_incident', 'acknowledge_incident'];

const API_HOPS: Hop[] = [
  { call: 'list_services()', result: '214 services, every field', tokens: 5400 },
  { call: 'get_service(id: "svc_8f2c")', result: 'escalation_policy_id: "pol_31"', tokens: 600 },
  { call: 'get_escalation_policy(id: "pol_31")', result: 'schedule_id: "sch_7a"', tokens: 450 },
  { call: 'get_schedule(id: "sch_7a")', result: 'on_call_user_id: "usr_442"', tokens: 900 },
  { call: 'get_user(id: "usr_442")', result: 'name: "Priya Shah", …', tokens: 250 },
];

const TASK_HOP: Hop = {
  call: 'who_is_on_call(service: "checkout")',
  result: '“Priya Shah is primary until Mon 10:00 UTC. Secondary: Sam Lee.”',
  tokens: 30,
};

const compareSteps = [
  <>
    Two servers in front of the same on-call system. <b>Server A</b> mirrors its REST API: 40 tools, one per endpoint.{' '}
    <b>Server B</b> has 8, one per task people ask for.
  </>,
  <>
    Server B has a tool that matches the question: one call, one line back. Server A starts by listing all 214 services,
    just to find checkout’s ID.
  </>,
  <>
    The service record doesn’t say who is on call. It points to an escalation policy, so the model needs another call, and
    another full turn.
  </>,
  <>
    The policy points to a schedule, and the schedule to a user ID. Each call needs the last result, so none of them can
    run in parallel.
  </>,
  <>
    Five calls and six model turns later, server A has the same answer and about <b>7,600 tokens</b> of results in
    context. Each hop risked a wrong ID.
  </>,
];

const API_SHOWN = [0, 1, 2, 4, 5];

function ServerPanel({
  name,
  sub,
  tools,
  more,
  hops,
  done,
  active,
}: {
  name: string;
  sub: string;
  tools: string[];
  more: number;
  hops: Hop[];
  done: boolean;
  active: boolean;
}) {
  const tokens = hops.reduce((t, h) => t + h.tokens, 0);
  const turns = hops.length + (done ? 1 : 0);
  return (
    <div
      className={[
        'flex min-w-0 flex-col gap-3 rounded-2xl border p-3.5 transition-colors duration-300',
        active ? 'border-accent-line bg-accent-soft/40' : 'border-line-2 bg-surface/70',
      ].join(' ')}
    >
      <div className="flex items-center gap-2">
        <Server className="size-4 shrink-0 text-ink-3" />
        <span className="text-[14px] font-semibold text-ink">{name}</span>
        <span className="min-w-0 text-[12px] text-ink-3">{sub}</span>
      </div>

      {hops.length === 0 ? (
        <div className="flex flex-wrap gap-1.5">
          {tools.map((t) => (
            <span key={t} className="rounded-md border border-line-2 bg-surface px-1.5 py-0.5 font-mono text-[11px] text-ink-2">
              {t}
            </span>
          ))}
          <span className="px-1 py-0.5 font-mono text-[11px] text-ink-4">+{more} more</span>
        </div>
      ) : (
        <div className="grid gap-1.5">
          {hops.map((h, i) => (
            <motion.div
              key={h.call}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i === hops.length - 1 ? 0.1 : 0 }}
              className="rounded-lg border border-line-2 bg-surface px-2.5 py-1.5"
            >
              <div className="font-mono text-[11.5px] text-ink [overflow-wrap:anywhere]">→ {h.call}</div>
              <div className="mt-0.5 flex items-baseline justify-between gap-3 text-[11.5px] text-ink-3">
                <span className="min-w-0 font-mono [overflow-wrap:anywhere]">← {h.result}</span>
                <span className="tabular shrink-0">≈{fmtTokens(h.tokens)} tokens</span>
              </div>
            </motion.div>
          ))}
          {done && (
            <Chip tone="ok" icon={CircleCheck} className="mt-1 justify-self-start">
              answered: Priya Shah
            </Chip>
          )}
        </div>
      )}

      <div className="mt-auto grid gap-3 border-t border-line pt-3">
        <Meter
          label="tool results in context"
          value={tokens}
          max={8000}
          thresholds={{ warn: 2000, bad: 6000 }}
          format={(v) => `${fmtTokens(v)} tokens`}
        />
        <div className="grid grid-cols-2 gap-3">
          <Stat value={hops.length} label="tool calls" size="sm" />
          <Stat value={turns} label="model turns" size="sm" />
        </div>
      </div>
    </div>
  );
}

function TwoToolSets() {
  return (
    <Figure title="One question, two tool sets" steps={compareSteps}>
      {(step) => {
        const apiHops = API_HOPS.slice(0, API_SHOWN[step]);
        return (
          <div className="mx-auto grid max-w-[860px] gap-5">
            <Question>Who is on call for checkout right now?</Question>
            <div className="grid gap-4 md:grid-cols-2">
              <ServerPanel
                name="Server A"
                sub="one tool per endpoint"
                tools={API_TOOLS}
                more={34}
                hops={apiHops}
                done={step === 4}
                active={step >= 2}
              />
              <ServerPanel
                name="Server B"
                sub="one tool per task"
                tools={TASK_TOOLS}
                more={4}
                hops={step >= 1 ? [TASK_HOP] : []}
                done={step >= 1}
                active={step === 1}
              />
            </div>
          </div>
        );
      }}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 2: tighten the input schema                                  */
/* ------------------------------------------------------------------ */

type FieldKey = 'service' | 'severity' | 'started' | 'impact';
type Verdict = 'ok' | 'warn' | 'bad';

interface Side {
  schema: string;
  sends: string;
  verdict: React.ReactNode;
  tone: Verdict;
}

interface FieldFix {
  key: FieldKey;
  toggle: string;
  loose: Side;
  tight: Side;
}

const FIELDS: FieldFix[] = [
  {
    key: 'service',
    toggle: 'Names, not IDs',
    loose: {
      schema: '"service_id": { "type": "string" }',
      sends: '"service_id": "checkout"',
      verdict: <>Rejected: “checkout” is a name, not an ID. The model needs another call to look the ID up.</>,
      tone: 'warn',
    },
    tight: {
      schema: '"service": {\n  "type": "string",\n  "description": "Name from the service catalog, e.g. search"\n}',
      sends: '"service": "checkout"',
      verdict: <>Accepted. The server looks up the ID itself.</>,
      tone: 'ok',
    },
  },
  {
    key: 'severity',
    toggle: 'An enum for severity',
    loose: {
      schema: '"severity": { "type": "string" }',
      sends: '"severity": "high"',
      verdict: <>Accepted, but no paging rule knows “high”, so nobody is paged.</>,
      tone: 'bad',
    },
    tight: {
      schema:
        '"severity": {\n  "enum": ["SEV1", "SEV2", "SEV3"],\n  "description": "SEV1: most users blocked. SEV2: some users blocked. SEV3: minor, with a workaround"\n}',
      sends: '"severity": "SEV2"',
      verdict: <>Accepted. One of three allowed values, chosen with the help of the description.</>,
      tone: 'ok',
    },
  },
  {
    key: 'started',
    toggle: 'A format and an example',
    loose: {
      schema: '"started": { "type": "string" }',
      sends: '"started": "09:41"',
      verdict: <>Rejected: which day, and which time zone? The model has to guess again.</>,
      tone: 'warn',
    },
    tight: {
      schema:
        '"started_at": {\n  "type": "string",\n  "format": "date-time",\n  "description": "In UTC, e.g. 2026-01-31T14:05:00Z"\n}',
      sends: '"started_at": "2026-03-12T09:41:00Z"',
      verdict: <>Accepted. A full date and time in UTC, in the shape of the example.</>,
      tone: 'ok',
    },
  },
  {
    key: 'impact',
    toggle: 'A unit and a range',
    loose: {
      schema: '"impact": { "type": "number" }',
      sends: '"impact": 0.05',
      verdict: <>Accepted, and shown as 0.05%: a hundred times too small. Nobody notices.</>,
      tone: 'bad',
    },
    tight: {
      schema: '"affected_percent": {\n  "type": "number",\n  "minimum": 0,\n  "maximum": 100\n}',
      sends: '"affected_percent": 5',
      verdict: <>Accepted. The name says the unit, and the range catches a count of users sent by mistake.</>,
      tone: 'ok',
    },
  },
];

const VERDICT: Record<Verdict, { label: string; icon: typeof CircleCheck; card: string }> = {
  ok: { label: 'right first time', icon: CircleCheck, card: 'border-ok-line' },
  warn: { label: 'rejected', icon: TriangleAlert, card: 'border-warn-line' },
  bad: { label: 'silently wrong', icon: CircleX, card: 'border-bad-line' },
};

const ALL_LOOSE: Record<FieldKey, boolean> = { service: false, severity: false, started: false, impact: false };

function SchemaLab() {
  const [tight, setTight] = useState<Record<FieldKey, boolean>>(ALL_LOOSE);
  const sides = FIELDS.map((f) => (tight[f.key] ? f.tight : f.loose));
  const count = (v: Verdict) => sides.filter((s) => s.tone === v).length;
  const ok = count('ok');
  const warn = count('warn');
  const bad = count('bad');

  return (
    <Figure
      title="Tighten the input schema"
      kind="play"
      onReset={() => setTight(ALL_LOOSE)}
      controls={
        <Controls>
          {FIELDS.map((f) => (
            <Toggle
              key={f.key}
              label={f.toggle}
              checked={tight[f.key]}
              onChange={(v) => setTight((t) => ({ ...t, [f.key]: v }))}
            />
          ))}
        </Controls>
      }
    >
      <div className="mx-auto grid max-w-[860px] gap-5">
        <Question>Since 09:41 UTC, about 5% of card payments at checkout have been failing. Open an incident.</Question>
        <div className="grid grid-cols-3 gap-3">
          <Stat value={`${ok} of 4`} label="fields right first time" tone={ok === 4 ? 'ok' : 'neutral'} size="sm" />
          <Stat value={warn} label="rejected: one more turn each" tone={warn > 0 ? 'warn' : 'neutral'} size="sm" />
          <Stat value={bad} label="wrong, and nobody knows" tone={bad > 0 ? 'bad' : 'neutral'} size="sm" />
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          {FIELDS.map((f, i) => {
            const s = sides[i];
            const v = VERDICT[s.tone];
            return (
              <div
                key={f.key}
                className={`flex min-w-0 flex-col gap-2 rounded-xl border bg-surface p-3 transition-colors duration-300 ${v.card}`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-[10.5px] uppercase tracking-[0.06em] text-ink-3">
                    {tight[f.key] ? 'tight' : 'loose'} schema
                  </span>
                  <Chip tone={s.tone as Tone} icon={v.icon}>
                    {v.label}
                  </Chip>
                </div>
                <pre className="ltr whitespace-pre-wrap rounded-lg bg-surface-2 px-2.5 py-2 font-mono text-[11.5px] leading-relaxed text-ink-2 [overflow-wrap:anywhere]">
                  {s.schema}
                </pre>
                <div className="text-[12px] text-ink-3">
                  The model sends{' '}
                  <code className="font-mono text-[11.5px] text-ink [overflow-wrap:anywhere]">{s.sends}</code>
                </div>
                <p className="text-[13px] leading-snug text-ink">{s.verdict}</p>
              </div>
            );
          })}
        </div>
        <p className="text-center text-[12px] text-ink-4">
          The model’s values are illustrative: with the loose schema, each is a fair reading of the request.
        </p>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 3: what one tool result costs                                */
/* ------------------------------------------------------------------ */

type Shape = 'raw' | 'trim';

const RAW_PER = 220;
const TRIM_PER = 30;
const PAGE = 20;
const WINDOW = 200_000;
/** System prompt, tool definitions and the conversation so far. */
const BEFORE = 20_000;

const RAW_ITEM = `{
  "id": "6f1c9a2e-4b7d-4e15-9a0c-2d8f3b7e1a54",
  "number": "INC-142",
  "title": "Checkout API slow",
  "status": { "id": "st_2", "name": "open" },
  "severity": { "id": "sev_2", "name": "SEV2", "rank": 2 },
  "service": { "id": "svc_8f2c", "name": "checkout", "tier": 1 },
  "created_by": { "id": "usr_442", "email": "priya@example.com" },
  "created_at": "2026-03-12T09:41:07.312Z",
  "updated_at": "2026-03-12T09:58:31.004Z",
  "custom_fields": {}, "labels": [], "attachments": [],
  "links": { "self": "/v2/incidents/6f1c9a2e-4b7d-…" }
},`;

const TRIM_ITEMS = `INC-142 · SEV2 · open · 12 Mar 09:41 UTC · Checkout API slow
INC-139 · SEV3 · resolved · 9 Mar 16:02–16:40 UTC · Wallet payments failing
INC-131 · SEV2 · resolved · 2 Mar 11:15–12:03 UTC · Payment timeouts`;

function ResultLab() {
  const [shape, setShape] = useState<Shape>('raw');
  const [n, setN] = useState(150);
  const [paged, setPaged] = useState(false);

  const per = shape === 'raw' ? RAW_PER : TRIM_PER;
  const shown = paged ? Math.min(PAGE, n) : n;
  const more = n - shown;
  const footer = more > 0 ? 25 : 0;
  const tokens = 10 + shown * per + footer;
  const share = tokens / WINDOW;
  const tone: Tone = share >= 0.25 ? 'bad' : share >= 0.05 ? 'warn' : 'ok';
  const pctText = share >= 0.1 ? `${Math.round(share * 100)}%` : share >= 0.01 ? `${(share * 100).toFixed(1)}%` : '< 1%';

  const head = `${paged && more > 0 ? `${shown} of ${n}` : n} incidents for checkout, newest first:`;
  const body =
    shape === 'raw' ? `${RAW_ITEM}\n… ${shown - 1} more records like this one` : `${TRIM_ITEMS}\n… ${shown - 3} more lines`;
  const tail = more > 0 ? `\nMore: call list_incidents again with cursor "c_${shown}".` : '';

  const story =
    tokens > 50_000 ? (
      <>
        One call takes a big bite of the window, and it stays in the conversation, so the model reads it again on every
        later turn. Some hosts cap a single result well below this and cut the rest off.
      </>
    ) : shape === 'raw' ? (
      paged ? (
        <>Paging caps the damage, but every full record still costs about {RAW_PER} tokens. Trim the fields as well.</>
      ) : (
        <>
          Thousands of tokens of IDs and fields the model must read, and keep reading, for a question that needed a few
          lines.
        </>
      )
    ) : paged && more > 0 ? (
      <>
        The model sees the newest {shown}, knows there are {more} more, and can ask for the next page only if it needs
        them.
      </>
    ) : tokens > 2_000 ? (
      <>
        A seventh of the tokens, but a long list is still long. Return a page at a time, or let the model narrow the
        search.
      </>
    ) : (
      <>A small result: the facts that matter, and nothing the model has to skip.</>
    );

  const SEG_BEFORE = (BEFORE / WINDOW) * 100;
  const segResult = Math.min(100 - SEG_BEFORE, share * 100);

  return (
    <Figure
      title="What one tool result costs"
      kind="play"
      onReset={() => {
        setShape('raw');
        setN(150);
        setPaged(false);
      }}
      controls={
        <Controls>
          <Segmented<Shape>
            label="Each incident"
            value={shape}
            onChange={setShape}
            options={[
              { value: 'raw', label: 'Full API record' },
              { value: 'trim', label: 'Only what matters' },
            ]}
          />
          <Slider label="Matching incidents" value={n} min={10} max={500} step={10} onChange={setN} />
          <Toggle label={`Return ${PAGE} at a time`} checked={paged} onChange={setPaged} />
        </Controls>
      }
    >
      <div className="mx-auto grid max-w-[860px] gap-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <Stat value={`≈${fmtTokens(tokens)}`} label="tokens in this one result" tone={tone} />
          <Stat value={pctText} label="of a 200,000-token context window" tone={tone} />
        </div>

        <div className="grid gap-2">
          <div className="flex h-4 w-full overflow-hidden rounded-full bg-surface-3">
            <div className="h-full bg-ink-4" style={{ width: `${SEG_BEFORE}%` }} />
            <div
              className={`h-full transition-[width] duration-500 ${tone === 'ok' ? 'bg-ok' : tone === 'warn' ? 'bg-warn' : 'bg-bad'}`}
              style={{ width: `${Math.max(0.4, segResult)}%` }}
            />
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-ink-3">
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-ink-4" /> instructions, tools and chat so far
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className={`size-2 rounded-full ${tone === 'ok' ? 'bg-ok' : tone === 'warn' ? 'bg-warn' : 'bg-bad'}`} />{' '}
              this result
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2 rounded-full border border-line-3" /> free
            </span>
          </div>
        </div>

        <div className="overflow-hidden rounded-xl border border-line-2 bg-surface">
          <div className="border-b border-line bg-surface-2/60 px-3 py-1.5 font-mono text-[11px] text-ink-3">
            list_incidents(service: "checkout")
          </div>
          <pre className="ltr max-h-[260px] overflow-y-auto whitespace-pre-wrap px-3 py-2.5 font-mono text-[11.5px] leading-relaxed text-ink-2 [overflow-wrap:anywhere]">
            <span className="text-ink">{head}</span>
            {'\n'}
            {body}
            {tail && <span className="text-accent-ink">{tail}</span>}
          </pre>
        </div>

        <SceneLabel className="!mt-0 min-h-[2.8em] !text-[14px]">{story}</SceneLabel>
        <p className="text-center text-[12px] text-ink-4">
          Token counts are rough: a token is about four characters of English, and IDs, timestamps and JSON punctuation
          cost more.
        </p>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* The lesson                                                          */
/* ------------------------------------------------------------------ */

const UNHELPFUL = `{
  "resultType": "complete",
  "content": [{
    "type": "text",
    "text": "Error 404"
  }],
  "isError": true
}`;

const HELPFUL = `{
  "resultType": "complete",
  "content": [{
    "type": "text",
    "text": "No service named \\"chekout\\". Did you mean \\"checkout\\"? Call list_services for every name."
  }],
  "isError": true
}`;

const PAGED = `{
  "resultType": "complete",
  "content": [{
    "type": "text",
    "text": "20 of 143 incidents for checkout, newest first:\\nINC-142 · SEV2 · open · 12 Mar 09:41 UTC · Checkout API slow\\n…\\nMore: call list_incidents again with cursor \\"c_20\\"."
  }]
}`;

export default function DesigningTools() {
  return (
    <>
      <Lead>
        A model meets your server through a few lines of text: each tool’s name, description and input schema. It can’t
        read your docs or ask what you meant, and everything a tool returns lands in its context window. Designing tools
        well means designing for that reader: which tools to offer, how to make them hard to misuse, and what to send back.
      </Lead>

      <h2>Tools for tasks, not endpoints</h2>
      <p>
        The quickest way to build a server is to wrap an API you already have, one tool per endpoint. It works, but it
        hands the model a puzzle. To answer an everyday question it has to find the right chain of calls, carry IDs from
        one result to the next, and read every field each endpoint returns. Watch the same question go to two servers.
      </p>

      <TwoToolSets />

      <p>
        As the lesson on tool calls showed, every call that depends on the last one costs a full model turn: the host
        sends the conversation back to the model, waits for it to choose the next call, then runs it. A tool shaped around
        the task does those joins on the server, where they are fast, cheap and can’t go wrong.
      </p>
      <p>
        Fewer, better tools help before the first call too. Many hosts send every tool definition to the model with every
        request, so 50 tools at a few hundred tokens each add 10,000 tokens or more to every turn, and models choose less
        reliably from long lists of similar names. Start from the jobs people bring, such as “who is on call”, “what
        changed before this alert” or “open an incident”, and give each one a tool with a plain, specific name:{' '}
        <code>who_is_on_call</code>, <code>list_recent_deploys</code>, <code>create_incident</code>.
      </p>

      <Deeper title="Why not one tool that does everything?">
        <p>
          It is tempting to offer one powerful tool, such as <code>run_sql(query)</code> or{' '}
          <code>call_api(method, path, body)</code>, and let the model work out the rest. It never needs updating, and it
          can do anything. That is the problem.
        </p>
        <p>
          Its schema can’t describe a good call, so nothing stops a bad one. Its annotations can’t be honest, because the
          same tool reads and deletes, so the host must either ask you every time or never. And the model has to know your
          API or database by heart. A general tool is fine for your own experiments. For everyone else, offer the handful of
          tasks they actually need.
        </p>
      </Deeper>

      <h2>Make wrong calls hard to write</h2>
      <p>
        Once the model has picked a tool, it fills in the arguments from whatever the user said. The input schema is where
        you make the right call easy and the wrong ones hard to send. Every rule you write down turns a guess into a
        check the server can make. Here is a request to open an incident, and four ways to tighten the tool’s schema.
      </p>

      <SchemaLab />

      <p>
        Each fix moves something from your head into the schema: the names people use, the values that are allowed, the
        format of a time, the unit of a number. Use an{' '}
        <Term def="A fixed list of allowed values for an argument. A schema with an enum rejects anything not on the list.">
          enum
        </Term>{' '}
        wherever the choices are known, mark the arguments the tool can’t work without as required, set limits on numbers
        and lengths, and give an example for anything with a format. Models are good at copying the shape of an example.
      </p>
      <p>
        Some mistakes will get through anyway, so the error message is part of the interface too. A tool error comes back
        as a normal result with <code>isError: true</code>, and the model reads it. Write it for that reader: say what was
        wrong and how to fix it, and the next call usually succeeds.
      </p>

      <CodeTabs
        tabs={[
          { label: 'Unhelpful error', lang: 'json', code: UNHELPFUL, highlight: [5] },
          { label: 'Helpful error', lang: 'json', code: HELPFUL, highlight: [5] },
        ]}
      />

      <h2>Results cost context</h2>
      <p>
        Everything a tool returns goes into the model’s context window, measured in{' '}
        <Term def="The unit models read text in. In English, one token is about four characters, or three quarters of a word.">
          tokens
        </Term>
        , and it stays there for the rest of the conversation. A bloated result is slow and expensive, pushes earlier
        instructions further back, and buries the one field that mattered. Try returning past incidents for a busy service.
      </p>

      <ResultLab />

      <p>
        Return what the model needs to answer, in the words people use: names rather than internal IDs, times with a time
        zone, numbers with units. Keep an ID only when the model will need it for a later call. For long lists, return a
        page and a{' '}
        <Term def="A marker for where one page of results ended. The model passes it back to get the next page.">
          cursor
        </Term>
        , and add arguments that narrow the search, such as a time range or a status, so the model rarely needs page two.
      </p>

      <CodeBlock title="a paged result" lang="json" code={PAGED} highlight={[5]} />

      <Warning title="Never cut a list short silently">
        If a tool returns the first 20 of 143 incidents without saying so, the model will tell you there were 20. Always
        say how many there are in total, that the list is incomplete, and exactly how to get the rest.
      </Warning>

      <h2>Make side effects obvious</h2>
      <p>
        Reading is safe to repeat and safe to run without asking. Changing things isn’t. Keep the two apart: a tool that
        reads should never change anything, and a tool that changes something should do one clear thing. That lets the
        host make good choices, such as running reads straight away and asking you before a write.
      </p>
      <p>
        Then say so in the annotations, as described in the lesson on what a server can offer. Leave them out and a careful
        host assumes the worst: the tool may change and destroy data, isn’t safe to repeat and talks to the outside world.
        Hosts treat hints as claims, trusted only as far as the server is, but honest ones let a host you trust ask you
        less often.
      </p>

      <Table
        head={['Tool', 'Annotations', 'A careful host might…']}
        rows={[
          [<code key="t">who_is_on_call</code>, <code key="a">readOnlyHint: true</code>, 'Run it without asking'],
          [
            <code key="t">create_incident</code>,
            <code key="a">destructiveHint: false</code>,
            'Ask first, showing you the arguments',
          ],
          [
            <code key="t">acknowledge_incident</code>,
            <span key="a">
              <code>destructiveHint: false</code>, <code>idempotentHint: true</code>
            </span>,
            'Ask first, and retry safely after a timeout',
          ],
          [<code key="t">delete_incident</code>, <code key="a">destructiveHint: true</code>, 'Ask every time, with a warning'],
        ]}
      />

      <p>
        Calls get retried. A request times out, the model or the host tries again, and a <code>create_incident</code>{' '}
        that isn’t safe to repeat opens two incidents and pages someone twice. Make writes{' '}
        <Term def="Safe to repeat: calling it twice with the same arguments has the same effect as calling it once.">
          idempotent
        </Term>{' '}
        where you can, for example by returning the incident that is already open for that service instead of opening a
        second one.
      </p>
      <p>
        For the few actions that are hard to undo, a description that says “always ask the user first” is a request to the
        model, not a control. Make the server ask instead: return <code>input_required</code>, so the person confirms in
        the host’s own dialog, or split the action into a preview tool and a separate tool that commits it.
      </p>

      <InProduction title="Test tools with a model, not just with unit tests">
        Unit tests prove a tool works when it is called correctly. They can’t tell you whether a model calls it correctly.
        Write a few dozen realistic tasks, run them through a real host, and read the transcripts: which tool did it pick,
        how many calls did it take, how many tokens came back, where did it go wrong? Most fixes are small, such as a
        clearer name, an example in a description or one missing enum. Run the tasks again after every change.
      </InProduction>

      <Quiz
        question="A server mirrors an on-call API with 40 tools. To answer “who is on call for checkout?” the model makes five calls and reads about 7,600 tokens of results. What helps most?"
        options={[
          'Add more detail to each of the 40 tool descriptions',
          'Add a who_is_on_call(service) tool that does the lookups on the server and returns one line',
          'Return the full JSON from every tool, so the model has all the data it might need',
          'Raise the host’s timeout, so the chain of calls has time to finish',
        ]}
        answer={1}
        explain="Better descriptions help the model find the chain, but it is still five turns and thousands of tokens. A task-shaped tool does the joins on the server, where they are fast and can’t go wrong."
      />

      <Takeaways
        items={[
          <>
            Design tools around <b>tasks</b>, not endpoints. The model sees only names, descriptions and schemas, so one
            tool per job beats a chain of lookups.
          </>,
          <>
            Make wrong calls <b>hard to write</b>: names people use, enums, formats with examples, units and ranges,
            required fields, and errors that say how to fix the call.
          </>,
          <>
            Results cost <b>context</b>: return only what matters and page long lists, saying so. Keep side effects in
            separate, honestly annotated tools that are safe to retry.
          </>,
        ]}
      />
    </>
  );
}
