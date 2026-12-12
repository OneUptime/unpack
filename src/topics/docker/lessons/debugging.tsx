import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Activity, CircleCheck, Container, Eye, Gauge, Laptop, ScrollText, Search } from 'lucide-react';
import {
  Arrow,
  Brick,
  CodeBlock,
  CodeCard,
  Col,
  Deeper,
  Figure,
  Group,
  InProduction,
  Lead,
  Node,
  Quiz,
  SceneLabel,
  Table,
  Takeaways,
  Term,
  Terminal,
  Warning,
  type TermCommand,
} from '../../../learn';

/* ------------------------------------------------------------------ */
/* Figure 1: four questions, in order                                  */
/* ------------------------------------------------------------------ */

const QUESTIONS = [
  { icon: Activity, q: 'Is it running?', cmd: 'docker ps -a' },
  { icon: ScrollText, q: 'What did it say?', cmd: 'docker logs' },
  { icon: Eye, q: 'What does it see?', cmd: 'exec · inspect' },
  { icon: Gauge, q: 'What is it using?', cmd: 'docker stats' },
];

const ANSWERS: { code: string; highlight: number[]; finding: React.ReactNode }[] = [
  {
    code: `$ docker ps -a
STATUS                         NAMES
Up 3 minutes (healthy)         web
Restarting (1) 4 seconds ago   api
Up 3 minutes                   db
Exited (137) 2 minutes ago     worker`,
    highlight: [4],
    finding: (
      <>
        api is <b>crash-looping</b>, and exit code 1 means the app itself gave up. (worker was killed: 137 is a story for
        another day.)
      </>
    ),
  },
  {
    code: `$ docker logs --tail 4 api
Starting api 1.4.2
Connecting to postgres at localhost:5432
Error: connect ECONNREFUSED 127.0.0.1:5432
Exiting with code 1`,
    highlight: [4],
    finding: (
      <>
        It can’t reach Postgres at <b>127.0.0.1:5432</b>. Who is listening there?
      </>
    ),
  },
  {
    code: `$ docker exec api env
Error response from daemon: Container 3b9f2c7d1a6e is restarting, wait until the container is running
$ docker inspect --format '{{json .Config.Env}}' api
["DATABASE_URL=postgres://app:secret@localhost:5432/shop","NODE_ENV=production","PATH=…"]`,
    highlight: [4],
    finding: (
      <>
        <code>DATABASE_URL</code> says <b>localhost</b>, and inside a container that’s the container itself. The database
        is the <code>db</code> container.
      </>
    ),
  },
  {
    code: `$ docker stats --no-stream web db
NAME   CPU %   MEM USAGE / LIMIT   MEM %
web    0.4%    61MiB / 512MiB      11.9%
db     2.1%    498MiB / 512MiB     97.3%`,
    highlight: [4],
    finding: (
      <>
        Not today’s bug, but worth fixing next: db is at <b>97%</b> of its memory limit, one spike away from being
        killed.
      </>
    ),
  },
];

const questionSteps = [
  <>
    <b>Is it running?</b> <code>docker ps -a</code> lists every container, stopped ones included. The status says up,
    crash-looping or gone; the exit code says how it ended.
  </>,
  <>
    <b>What did it say?</b> <code>docker logs</code> replays what the main process printed, even after a crash. The last
    few lines usually name the problem.
  </>,
  <>
    <b>What does it see?</b> Check its environment, files and network from the inside. <code>exec</code> needs a running
    container; <code>inspect</code> shows the settings even when it isn’t.
  </>,
  <>
    <b>What is it using?</b> <code>docker stats</code> shows CPU and memory against each container’s limits. One close to
    its memory limit is about to be killed with 137.
  </>,
];

function FourQuestions() {
  return (
    <Figure title="Four questions, in order" steps={questionSteps}>
      {(step) => {
        const a = ANSWERS[step];
        return (
          <div className="mx-auto flex w-full max-w-[860px] flex-col gap-5">
            <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
              {QUESTIONS.map((q, i) => {
                const Icon = q.icon;
                const state = i === step ? 'now' : i < step ? 'done' : 'next';
                return (
                  <motion.div
                    key={q.q}
                    initial={false}
                    animate={{ opacity: state === 'next' ? 0.5 : 1, scale: state === 'now' ? 1.02 : 1 }}
                    className={[
                      'flex min-w-0 items-start gap-2.5 rounded-xl border px-3 py-2.5 transition-colors duration-300',
                      state === 'now' ? 'border-accent-line bg-accent-soft shadow-sm' : 'border-line-2 bg-surface',
                    ].join(' ')}
                  >
                    <span
                      className={[
                        'mt-0.5 grid size-7 shrink-0 place-items-center rounded-lg',
                        state === 'now' ? 'bg-accent text-on-accent' : state === 'done' ? 'bg-ok-soft text-ok' : 'bg-surface-2 text-ink-3',
                      ].join(' ')}
                    >
                      {state === 'done' ? <CircleCheck className="size-4" /> : <Icon className="size-4" />}
                    </span>
                    <span className="min-w-0">
                      <span className={`block text-[13px] font-semibold leading-snug ${state === 'now' ? 'text-accent-ink' : 'text-ink'}`}>
                        {i + 1}. {q.q}
                      </span>
                      <span className="block truncate font-mono text-[11px] text-ink-3">{q.cmd}</span>
                    </span>
                  </motion.div>
                );
              })}
            </div>

            <div className="min-h-[170px]">
              <CodeCard title="bash" lang="bash" code={a.code} highlight={a.highlight} />
            </div>

            <div className="flex items-start gap-2.5 rounded-xl border border-line-2 bg-surface px-3.5 py-2.5 text-[13.5px] leading-relaxed text-ink-2">
              <Search className="mt-[3px] size-4 shrink-0 text-accent-ink" />
              <span>{a.finding}</span>
            </div>
          </div>
        );
      }}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 2: solve one yourself                                        */
/* ------------------------------------------------------------------ */

interface Case {
  container: 'broken' | 'none' | 'fixed';
  /** Clues found so far. */
  up: boolean;
  port: boolean;
  listens: boolean;
}

const CASE_START: Case = { container: 'broken', up: false, port: false, listens: false };
const RUN_ID = 'f3a91c0b7e2d84c5a6b9e0d1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1';
const NO_SUCH = { out: 'Error response from daemon: No such container: web', error: true } as const;
const CONFLICT = {
  out: 'docker: Error response from daemon: Conflict. The container name "/web" is already in use. Remove it first.',
  error: true,
} as const;

const caseCommands: TermCommand<Case>[] = [
  {
    cmd: 'curl localhost:8080',
    match: (i) => /^curl\b.*localhost:8080/.test(i),
    run: (s) =>
      s.container === 'fixed'
        ? { out: ['<!doctype html>', '<html lang="en"><head><title>Shop</title>…'] }
        : s.container === 'none'
          ? { out: "curl: (7) Failed to connect to localhost port 8080 after 0 ms: Couldn't connect to server", error: true }
          : { out: 'curl: (56) Recv failure: Connection reset by peer', error: true },
  },
  {
    cmd: 'docker ps',
    run: (s) => {
      const head = 'STATUS          PORTS                    NAMES';
      if (s.container === 'none') return { out: [head] };
      const row =
        s.container === 'fixed'
          ? 'Up 6 seconds    0.0.0.0:8080->3000/tcp   web'
          : 'Up 3 minutes    0.0.0.0:8080->80/tcp     web';
      return { out: [head, row], state: { ...s, up: true, port: true } };
    },
  },
  {
    cmd: 'docker logs web',
    when: (s) => s.container !== 'none',
    run: (s) =>
      s.container === 'none'
        ? NO_SUCH
        : {
            out: ['> shop-web@2.0.0 start', '> node server.js', '', 'Shop web listening on http://0.0.0.0:3000'],
            state: { ...s, listens: true },
          },
  },
  {
    cmd: 'docker exec web netstat -tln',
    when: (s) => s.container !== 'none' && s.up && !s.listens,
    run: (s) =>
      s.container === 'none'
        ? NO_SUCH
        : {
            out: [
              'Active Internet connections (only servers)',
              'Proto Recv-Q Send-Q Local Address           Foreign Address         State',
              'tcp        0      0 0.0.0.0:3000            0.0.0.0:*               LISTEN',
            ],
            state: { ...s, listens: true },
          },
  },
  {
    cmd: 'docker port web',
    hidden: true,
    run: (s) =>
      s.container === 'none'
        ? NO_SUCH
        : { out: `${s.container === 'fixed' ? 3000 : 80}/tcp -> 0.0.0.0:8080`, state: { ...s, port: true } },
  },
  {
    cmd: "docker inspect --format '{{.Config.ExposedPorts}}' web",
    match: (i) => i.startsWith('docker inspect') && i.includes('ExposedPorts'),
    hidden: true,
    run: (s) => (s.container === 'none' ? NO_SUCH : { out: 'map[3000/tcp:{}]', state: { ...s, listens: true } }),
  },
  {
    cmd: 'docker rm -f web',
    when: (s) => s.listens && s.container === 'broken',
    run: (s) => (s.container === 'none' ? NO_SUCH : { out: 'web', state: { ...s, container: 'none' } }),
  },
  {
    cmd: 'docker run -d --name web -p 8080:3000 acme/shop-web:2.0',
    when: (s) => s.container === 'none',
    run: (s) => (s.container === 'none' ? { out: RUN_ID, state: { ...s, container: 'fixed', up: true, port: true } } : CONFLICT),
  },
  {
    cmd: 'docker run -d --name web -p 8080:80 acme/shop-web:2.0',
    hidden: true,
    run: (s) => (s.container === 'none' ? { out: RUN_ID, state: { ...s, container: 'broken' } } : CONFLICT),
  },
];

function caseHint(s: Case): React.ReactNode {
  if (s.container === 'fixed')
    return (
      <>
        <b>Solved.</b> 8080 now reaches the app on 3000. Notice what you changed: the run command, not the image and not
        anything inside the container.
      </>
    );
  if (s.container === 'none')
    return (
      <>
        Gone. Start it again with the container side of <code>-p</code> pointing at the app’s real port.
      </>
    );
  if (s.listens && s.port)
    return (
      <>
        Found it: the app listens on <b>3000</b>, but Docker forwards to <b>80</b>, where nothing listens. A container’s
        ports can’t be changed, so replace it: <code>docker rm -f web</code>.
      </>
    );
  if (s.listens)
    return (
      <>
        The app says it listens on 3000. Now check where Docker sends the traffic: <code>docker ps</code>.
      </>
    );
  if (s.up)
    return (
      <>
        It’s up, and 8080 is published to port 80 inside. So what’s listening on 80? Ask the app:{' '}
        <code>docker logs web</code>.
      </>
    );
  return (
    <>
      The page won’t load. Don’t change anything yet: gather clues, starting with <code>curl</code> and{' '}
      <code>docker ps</code>.
    </>
  );
}

function CaseScene({ s }: { s: Case }) {
  const target = s.container === 'fixed' ? '3000' : s.port ? '80' : '?';
  const clues = [
    { q: 'Is it running?', a: 'Yes: Up 3 minutes', found: s.up },
    { q: 'Where does 8080 go?', a: s.container === 'fixed' ? 'To 3000 inside' : 'To port 80 inside', found: s.port },
    { q: 'Where does the app listen?', a: 'On port 3000', found: s.listens },
  ];
  return (
    <div className="flex h-full flex-col gap-5">
      <Col gap={1} align="center">
        <Node icon={Laptop} label="curl" sub="localhost:8080" size="sm" />
        <Arrow
          dir="down"
          label={`8080 → ${target}`}
          length={34}
          tone={s.container === 'fixed' ? 'ok' : s.listens && s.port ? 'bad' : undefined}
          flow={s.container === 'fixed'}
        />
        <Group label="container: web" icon={Container} dim={s.container === 'none'} className="w-full max-w-[280px]">
          <div className="flex flex-col gap-1.5">
            {s.container === 'none' ? (
              <Brick label="removed" state="ghost" size="sm" />
            ) : (
              <>
                {s.port && s.container !== 'fixed' && (
                  <Brick
                    label="port 80"
                    meta={s.listens ? 'nothing listening' : 'traffic arrives'}
                    tone={s.listens ? 'bad' : 'neutral'}
                    state="active"
                    size="sm"
                  />
                )}
                {s.listens || s.container === 'fixed' ? (
                  <Brick
                    label="port 3000"
                    meta="app listening"
                    tone="ok"
                    state={s.container === 'fixed' ? 'active' : 'normal'}
                    size="sm"
                  />
                ) : (
                  <Brick label="the app: port unknown" state="ghost" size="sm" />
                )}
              </>
            )}
          </div>
        </Group>
      </Col>

      <ul className="flex flex-col gap-1.5">
        {clues.map((c) => (
          <li key={c.q} className="flex items-center gap-2 text-[13px]">
            {c.found ? (
              <CircleCheck className="size-4 shrink-0 text-ok" />
            ) : (
              <span className="size-4 shrink-0 rounded-full border-[1.5px] border-dashed border-line-3" />
            )}
            <span className={c.found ? 'text-ink' : 'text-ink-3'}>{c.q}</span>
            {c.found && <span className="ml-auto text-right font-mono text-[11.5px] text-ink-2">{c.a}</span>}
          </li>
        ))}
      </ul>

      <SceneLabel className="!mt-auto min-h-[3.2em]">{caseHint(s)}</SceneLabel>
    </div>
  );
}

function CaseLab() {
  const [s, setS] = useState<Case>(CASE_START);
  const [session, setSession] = useState(0);
  return (
    <Figure
      title="The page that won’t load"
      kind="live"
      onReset={() => {
        setS(CASE_START);
        setSession((n) => n + 1);
      }}
    >
      <div className="grid items-stretch gap-6 lg:grid-cols-[1.1fr_1fr]">
        <Terminal
          key={session}
          title="bash"
          commands={caseCommands}
          state={s}
          onState={setS}
          height={300}
          intro={[
            '# Started with: docker run -d --name web -p 8080:80 acme/shop-web:2.0',
            '# It works on a teammate’s machine. Find out why it doesn’t here.',
          ]}
        />
        <CaseScene s={s} />
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* The lesson                                                          */
/* ------------------------------------------------------------------ */

const fmt = (s: string) => <code>{s}</code>;

export default function Debugging() {
  return (
    <>
      <Lead>
        When a container misbehaves, the tempting move is to rebuild the image and hope. That rarely works, and it throws
        away the evidence. Four questions, asked in order, find almost every problem, and each one has a command that
        answers it.
      </Lead>

      <h2>Four questions, in order</h2>
      <p>
        Containers go wrong in a few predictable ways: they don’t start, they crash, they can’t reach something, or they
        run out of something. Docker keeps the evidence for you: the status and exit code of every container, and
        everything its main process wrote to{' '}
        <Term def="Standard output and standard error: the two streams a program writes its text to. Docker captures both for every container’s main process.">
          stdout and stderr
        </Term>
        . Here the api service of a small shop keeps restarting:
      </p>

      <FourQuestions />

      <p>
        The fix is one line of configuration: point <code>DATABASE_URL</code> at <code>db</code>, the service name, and
        recreate the container. No rebuild and no guessing. The order matters because each answer narrows the next
        question: there’s no point reading logs of a container that never started, or checking memory before you know it
        crashed.
      </p>

      <h2>Solve one yourself</h2>
      <p>
        A teammate started the shop’s web container with the command from its README. It’s running, the port is
        published, and the page still won’t load. Find out why before you change anything:
      </p>

      <CaseLab />

      <p>
        In <code>-p 8080:3000</code>, the first number is the port on your machine and the second is the port inside the
        container, which must be the one the app really listens on. Docker doesn’t check. It forwards to whatever port
        you name, listening or not, and the connection is simply reset.
      </p>

      <Warning title="An app listening on 127.0.0.1 can’t be reached">
        If the app binds to <code>127.0.0.1</code>, it accepts connections only from inside its own container. Published
        ports deliver traffic to the container’s network interface, not to its loopback, so you get the same reset as
        above. Make the app listen on <code>0.0.0.0</code>, all interfaces.
      </Warning>

      <h2>From symptom to first command</h2>
      <p>With a little practice, the status alone tells you where to look first:</p>

      <Table
        head={['What you see', 'What it usually means', 'Run first']}
        rows={[
          [
            fmt('Exited (0)'),
            'The main command finished, so the container did too',
            <code key="c">docker inspect -f '{'{{.Config.Cmd}}'}' api</code>,
          ],
          [fmt('Exited (1)'), 'The app hit an error and quit', fmt('docker logs api')],
          [
            fmt('Exited (137)'),
            'Killed: out of memory, or too slow to stop',
            <code key="c">docker inspect -f '{'{{.State.OOMKilled}}'}' api</code>,
          ],
          [fmt('Restarting (1)'), 'Crashing in a loop under a restart policy', fmt('docker logs --tail 50 api')],
          [
            fmt('Up (unhealthy)'),
            'Running, but its healthcheck fails',
            <code key="c">docker inspect -f '{'{{json .State.Health}}'}' api</code>,
          ],
          [fmt('Created'), 'Never started, often because the port is taken', fmt('docker start -a api')],
        ]}
      />

      <p>
        When a container dies too quickly to look inside, start a throwaway copy with a shell instead of its normal
        command: <code>docker run -it --rm --entrypoint sh acme/api:1.4</code>. You get the same files and environment,
        and can run the start command by hand to watch it fail.
      </p>

      <Warning title="Investigate inside, fix outside">
        It’s tempting to <code>docker exec</code> in and edit a config file or install a package. That works until the
        container is recreated; then the change is gone, and nobody knows it ever existed. Use exec to look. Make the fix
        in the Dockerfile, the Compose file or the run command, then recreate the container.
      </Warning>

      <InProduction title="Logs have to leave the machine">
        <code>docker logs</code> reads files on the host, and they’re deleted along with the container. The default{' '}
        <code>json-file</code> driver doesn’t rotate them either, so a chatty container can fill the disk: set{' '}
        <code>max-size</code> and <code>max-file</code>, or use the <code>local</code> driver. In production, ship logs,
        metrics and traces somewhere central, for example with an OpenTelemetry Collector sending to a backend such as
        OneUptime, so you can still investigate after the container is gone.
      </InProduction>

      <Deeper title="When the image has no shell">
        <p>
          Minimal images, such as distroless ones or images built <code>FROM scratch</code>, have no <code>sh</code>, so{' '}
          <code>docker exec -it api sh</code> fails with <code>executable file not found</code>. You can still get in:
        </p>
        <CodeBlock
          lang="bash"
          code={`# Borrow a toolbox: join the container's network and process namespaces
docker run -it --rm --network container:api --pid container:api nicolaka/netshoot

# Copy a file out, even from a stopped container
docker cp api:/app/config.json .

# Watch starts, crashes and out-of-memory kills as they happen
docker events --filter container=api`}
        />
        <p>
          The toolbox container sees the same network interfaces and processes as <code>api</code>, which the namespaces
          lesson explains, and comes with tools such as <code>curl</code>, <code>dig</code> and <code>tcpdump</code>{' '}
          already installed.
        </p>
      </Deeper>

      <Quiz
        question={
          <>
            A container shows <code>Restarting (1) 3 seconds ago</code>, and <code>docker exec</code> refuses to connect.
            What should you run first?
          </>
        }
        options={[
          'docker logs --tail 50 api',
          'docker exec -it api sh, again and again until it works',
          'docker stats api',
          'docker build --no-cache, then redeploy',
        ]}
        answer={0}
        explain="Exit code 1 means the app reported an error, and its last words are in the logs, which survive every restart. Stats shows usage, not errors, and rebuilding without knowing the cause changes nothing while throwing away the evidence."
      />

      <Takeaways
        items={[
          <>
            Ask four questions in order: is it running (<code>docker ps -a</code>), what did it say (
            <code>docker logs</code>), what does it see (<code>exec</code>, <code>inspect</code>), what is it using (
            <code>docker stats</code>).
          </>,
          <>
            The status and exit code narrow it down fast: 1 is the app’s own error, 137 is a kill (check{' '}
            <code>OOMKilled</code>), and <code>Created</code> means it never started.
          </>,
          <>
            Investigate inside, fix outside: change the image or the run configuration and recreate the container, because
            edits made inside it disappear.
          </>,
        ]}
      />
    </>
  );
}
