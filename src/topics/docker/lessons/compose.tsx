import React, { useState } from 'react';
import { Boxes, Database, Globe, HardDrive, Laptop, Network, Server } from 'lucide-react';
import {
  Arrow,
  Brick,
  CodeBlock,
  CodeCard,
  CodeTabs,
  Col,
  Controls,
  Deeper,
  Figure,
  Group,
  InProduction,
  Insight,
  Lead,
  Node,
  Note,
  Quiz,
  SceneLabel,
  Segmented,
  Takeaways,
  Term,
  Terminal,
  Warning,
  Waterfall,
  type TermCommand,
  type WaterfallSpan,
} from '../../../learn';

/* ------------------------------------------------------------------ */
/* The example app                                                     */
/* ------------------------------------------------------------------ */

const COMPOSE_FILE = `services:
  web:
    build: ./web
    ports:
      - "8080:3000"
    environment:
      API_URL: http://api:4000
  api:
    build: ./api
    environment:
      DATABASE_URL: postgres://app:secret@db/shop
  db:
    image: postgres:16
    environment:
      POSTGRES_USER: app
      POSTGRES_PASSWORD: secret
      POSTGRES_DB: shop
    volumes:
      - db-data:/var/lib/postgresql/data

volumes:
  db-data:`;

const BY_HAND = `docker network create shop_default
docker volume create shop_db-data

docker run -d --name shop-db-1 --network shop_default --network-alias db \\
  -e POSTGRES_USER=app -e POSTGRES_PASSWORD=secret -e POSTGRES_DB=shop \\
  -v shop_db-data:/var/lib/postgresql/data postgres:16

docker build -t shop-api ./api
docker run -d --name shop-api-1 --network shop_default --network-alias api \\
  -e DATABASE_URL=postgres://app:secret@db/shop shop-api

docker build -t shop-web ./web
docker run -d --name shop-web-1 --network shop_default -p 8080:3000 \\
  -e API_URL=http://api:4000 shop-web`;

/* ------------------------------------------------------------------ */
/* Figure 1: what each part of compose.yaml turns into                 */
/* ------------------------------------------------------------------ */

/** Lines of COMPOSE_FILE to highlight at each step (1-based). */
const FILE_HIGHLIGHT = [[], [2, 3, 8, 9, 12, 13], [7, 11], [4, 5], [18, 19, 21, 22]];

/** On narrow screens the full file doesn't fit beside the picture, so each step shows its own excerpt. */
const EXCERPTS: { code: string; highlight: number[] }[] = [
  {
    code: `# shop/compose.yaml
services:
  web: …
  api: …
  db: …`,
    highlight: [1],
  },
  {
    code: `services:
  web:
    build: ./web
  api:
    build: ./api
  db:
    image: postgres:16`,
    highlight: [2, 3, 4, 5, 6, 7],
  },
  {
    code: `  web:
    environment:
      API_URL: http://api:4000
  api:
    environment:
      DATABASE_URL: postgres://app:secret@db/shop`,
    highlight: [3, 6],
  },
  {
    code: `  web:
    ports:
      - "8080:3000"   # host:container`,
    highlight: [2, 3],
  },
  {
    code: `  db:
    volumes:
      - db-data:/var/lib/postgresql/data

volumes:
  db-data:`,
    highlight: [2, 3, 5, 6],
  },
];

const mapSteps = [
  <>
    The file lives in a folder called <code>shop</code>, so that’s the <b>project name</b>. Compose labels everything it
    creates with it, which is how it later knows what to remove.
  </>,
  <>
    Each entry under <code>services</code> becomes a <b>container</b>. web and api are built from their folders; db runs
    the <code>postgres:16</code> image.
  </>,
  <>
    Compose creates one network, <b>shop_default</b>, and attaches every service. Each finds the others <b>by service
    name</b>: <code>api:4000</code>, <code>db</code>.
  </>,
  <>
    <code>ports</code> is the only door from your machine: <b>localhost:8080</b> reaches web on port 3000. Nothing outside
    can reach api or db.
  </>,
  <>
    The named volume <b>db-data</b> becomes <code>shop_db-data</code>, mounted where Postgres keeps its files. Remove the
    db container and the data stays.
  </>,
];

function ProjectMap({ step }: { step: number }) {
  const focus = (...steps: number[]) => steps.includes(step);
  return (
    <Col gap={2} align="center" className="w-full">
      <Node icon={Laptop} label="your machine" sub="localhost:8080" size="sm" active={focus(3)} dim={!focus(0, 3)} />
      <Arrow dir="down" label="8080 → 3000" active={focus(3)} flow={focus(3)} length={36} />
      <Group label="project: shop" icon={Boxes} active={focus(0)} className="w-full max-w-[320px]">
        <div className="flex flex-col items-center gap-2">
          <Group label="network: shop_default" icon={Network} active={focus(2)} className="w-full">
            <Col gap={1} align="center">
              <Node icon={Globe} label="web" sub="shop-web-1" size="sm" active={focus(1)} dim={focus(4)} />
              <Arrow dir="down" label="api:4000" active={focus(2)} flow={focus(2)} length={30} />
              <Node icon={Server} label="api" sub="shop-api-1" size="sm" active={focus(1)} dim={focus(4)} />
              <Arrow dir="down" label="db:5432" active={focus(2)} flow={focus(2)} length={30} />
              <Node icon={Database} label="db" sub="shop-db-1" size="sm" active={focus(1, 4)} />
            </Col>
          </Group>
          <Arrow dir="down" label="mounted at /var/lib/…" dashed active={focus(4)} length={30} />
          <Brick
            icon={HardDrive}
            label="shop_db-data"
            meta="volume"
            state={focus(4) ? 'active' : 'normal'}
            size="sm"
            className="w-full max-w-[220px]"
          />
        </div>
      </Group>
    </Col>
  );
}

function ComposeMap() {
  return (
    <Figure title="What each part of compose.yaml becomes" steps={mapSteps}>
      {(step) => (
        <div className="mx-auto grid w-full max-w-[900px] items-center gap-6 lg:grid-cols-2">
          <div className="hidden lg:block">
            <CodeCard
              title="shop/compose.yaml"
              lang="yaml"
              code={COMPOSE_FILE}
              highlight={FILE_HIGHLIGHT[step]}
            />
          </div>
          <ProjectMap step={step} />
          <div className="lg:hidden">
            <CodeCard title="compose.yaml" lang="yaml" code={EXCERPTS[step].code} highlight={EXCERPTS[step].highlight} />
          </div>
        </div>
      )}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 2: up, down and what survives                                */
/* ------------------------------------------------------------------ */

type Phase = 'none' | 'running' | 'stopped';
interface Project {
  phase: Phase;
  network: boolean;
  volume: boolean;
  orders: number;
  /** The last command deleted the volume. */
  wiped: boolean;
}

const PROJECT_START: Project = { phase: 'none', network: false, volume: false, orders: 0, wiped: false };

const CONTAINERS = ['shop-web-1', 'shop-api-1', 'shop-db-1'];

/** Compose's progress output: one aligned row per resource. */
function progress(verb: string, rows: [string, string, string][]): string[] {
  const w = Math.max(...rows.map((r) => r[0].length));
  return [
    `[+] ${verb} ${rows.length}/${rows.length}`,
    ...rows.map(([what, status, time]) => ` ✔ ${what.padEnd(w)}  ${status.padEnd(7)}  ${time}`),
  ];
}

const secs = (i: number, base: number) => `${(base + i * 0.1).toFixed(1)}s`;

const projectCommands: TermCommand<Project>[] = [
  {
    cmd: 'docker compose up -d',
    when: (s) => s.phase !== 'running',
    run: (s) => {
      if (s.phase === 'running') {
        return { out: progress('Running', CONTAINERS.map((c) => [`Container ${c}`, 'Running', '0.0s'])) };
      }
      const rows: [string, string, string][] = [];
      if (!s.network) rows.push(['Network shop_default', 'Created', '0.1s']);
      if (!s.volume) rows.push(['Volume "shop_db-data"', 'Created', '0.0s']);
      ['shop-db-1', 'shop-api-1', 'shop-web-1'].forEach((c, i) => rows.push([`Container ${c}`, 'Started', secs(i * 2, 0.5)]));
      return {
        out: progress('Running', rows),
        state: { phase: 'running', network: true, volume: true, orders: s.volume ? s.orders : 0, wiped: false },
      };
    },
  },
  {
    cmd: 'curl -X POST localhost:8080/api/orders',
    match: (i) => /^curl\b.*POST.*localhost:8080\/api\/orders/.test(i),
    when: (s) => s.phase === 'running',
    run: (s) =>
      s.phase === 'running'
        ? { out: `{"id":${s.orders + 1},"status":"created"}`, state: { ...s, orders: s.orders + 1 } }
        : { out: "curl: (7) Failed to connect to localhost port 8080 after 0 ms: Couldn't connect to server", error: true },
  },
  {
    cmd: 'docker compose exec db psql -U app -d shop -c "SELECT count(*) FROM orders;"',
    match: (i) => i.startsWith('docker compose exec db psql'),
    when: (s) => s.phase === 'running',
    run: (s) =>
      s.phase === 'running'
        ? { out: [' count ', '-------', String(s.orders).padStart(6), '(1 row)'] }
        : { out: 'service "db" is not running', error: true },
  },
  {
    cmd: 'docker compose ps',
    when: (s) => s.phase === 'running',
    run: (s) => {
      const head = 'NAME         SERVICE   STATUS          PORTS';
      if (s.phase !== 'running') return { out: [head] };
      return {
        out: [
          head,
          'shop-api-1   api       Up 12 seconds',
          'shop-db-1    db        Up 12 seconds   5432/tcp',
          'shop-web-1   web       Up 12 seconds   0.0.0.0:8080->3000/tcp',
        ],
      };
    },
  },
  {
    cmd: 'docker compose stop',
    when: (s) => s.phase === 'running',
    run: (s) => {
      if (s.phase !== 'running') return { out: [] };
      return {
        out: progress('Stopping', CONTAINERS.map((c, i) => [`Container ${c}`, 'Stopped', secs(i, 0.4)])),
        state: { ...s, phase: 'stopped' },
      };
    },
  },
  {
    cmd: 'docker compose down',
    when: (s) => s.phase !== 'none',
    run: (s) => {
      const rows: [string, string, string][] = [];
      if (s.phase !== 'none') CONTAINERS.forEach((c, i) => rows.push([`Container ${c}`, 'Removed', secs(i, 0.4)]));
      if (s.network) rows.push(['Network shop_default', 'Removed', '0.2s']);
      if (rows.length === 0) return { out: [] };
      return { out: progress('Running', rows), state: { ...s, phase: 'none', network: false, wiped: false } };
    },
  },
  {
    cmd: 'docker compose down -v',
    when: (s) => s.phase !== 'none' || s.volume,
    run: (s) => {
      const rows: [string, string, string][] = [];
      if (s.phase !== 'none') CONTAINERS.forEach((c, i) => rows.push([`Container ${c}`, 'Removed', secs(i, 0.4)]));
      if (s.network) rows.push(['Network shop_default', 'Removed', '0.2s']);
      if (s.volume) rows.push(['Volume shop_db-data', 'Removed', '0.1s']);
      if (rows.length === 0) return { out: [] };
      return {
        out: progress('Running', rows),
        state: { phase: 'none', network: false, volume: false, orders: 0, wiped: s.volume },
      };
    },
  },
  {
    cmd: 'docker volume ls',
    when: (s) => s.phase === 'none' && s.volume,
    run: (s) => ({ out: s.volume ? ['DRIVER    VOLUME NAME', 'local     shop_db-data'] : ['DRIVER    VOLUME NAME'] }),
  },
];

const SERVICE_ICON = { web: Globe, api: Server, db: Database } as const;

function projectNote(s: Project): React.ReactNode {
  const orders = `${s.orders} order${s.orders === 1 ? '' : 's'}`;
  if (s.phase === 'running')
    return (
      <>
        All three containers are running on <b>shop_default</b>. The {orders} live in the volume, not in the db
        container.
      </>
    );
  if (s.phase === 'stopped')
    return (
      <>
        <code>stop</code> keeps everything: containers, network and volume. <code>up -d</code> starts the same containers
        again.
      </>
    );
  if (s.volume)
    return (
      <>
        <code>down</code> removed the containers and the network, but the volume and its {orders} are still here. Bring
        the app back up and count again.
      </>
    );
  if (s.wiped)
    return (
      <>
        <code>down -v</code> deleted the volume too, and every order in it. The next <code>up</code> starts with an empty
        database.
      </>
    );
  return (
    <>
      Nothing exists yet. <code>docker compose up -d</code> creates the network, the volume and all three containers.
    </>
  );
}

function ProjectScene({ s }: { s: Project }) {
  const status = s.phase === 'running' ? 'ok' : s.phase === 'stopped' ? 'idle' : undefined;
  return (
    <div className="flex h-full flex-col justify-between gap-5 pt-3">
      <Group label="project: shop" icon={Boxes} dim={s.phase === 'none' && !s.volume}>
        <div className="flex flex-col gap-4">
          <Group label={s.network ? 'network: shop_default' : 'no network'} icon={Network} dim={!s.network}>
            <div className="grid grid-cols-3 gap-2">
              {(['web', 'api', 'db'] as const).map((svc) => (
                <Node
                  key={svc}
                  icon={SERVICE_ICON[svc]}
                  label={svc}
                  sub={s.phase === 'none' ? 'no container' : s.phase}
                  size="sm"
                  stacked
                  status={status}
                  ghost={s.phase === 'none'}
                  className="max-sm:!px-1"
                />
              ))}
            </div>
          </Group>
          {s.volume ? (
            <Brick
              icon={HardDrive}
              label="shop_db-data"
              meta={`${s.orders} order${s.orders === 1 ? '' : 's'}`}
              tone="accent"
              state="active"
              size="sm"
            />
          ) : (
            <Brick icon={HardDrive} label={s.wiped ? 'volume deleted' : 'no volume yet'} state="ghost" size="sm" />
          )}
        </div>
      </Group>
      <SceneLabel className="!mt-0 min-h-[3.2em]">{projectNote(s)}</SceneLabel>
    </div>
  );
}

function ProjectLab() {
  const [s, setS] = useState<Project>(PROJECT_START);
  const [session, setSession] = useState(0);
  return (
    <Figure
      title="Up, down and what survives"
      kind="live"
      onReset={() => {
        setS(PROJECT_START);
        setSession((n) => n + 1);
      }}
    >
      <div className="grid items-stretch gap-6 lg:grid-cols-[1.1fr_1fr]">
        <Terminal
          key={session}
          title="~/shop"
          commands={projectCommands}
          state={s}
          onState={setS}
          height={300}
          intro={[
            '# In the shop/ folder, next to compose.yaml. The images are already built.',
            '# Start the app, add a couple of orders, take it down, then bring it back.',
          ]}
        />
        <ProjectScene s={s} />
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 3: started isn't ready                                       */
/* ------------------------------------------------------------------ */

type Wait = 'started' | 'healthy';

const DB_SPANS: WaterfallSpan[] = [
  { key: 'db', label: 'db container', start: 0, end: 8, tone: 'info', note: 'running' },
  { key: 'init', label: 'Postgres starting', start: 0.1, end: 3.1, depth: 1, tone: 'warn', note: 'not ready yet' },
  { key: 'ready', label: 'accepting connections', start: 3.1, end: 8, depth: 1, tone: 'ok', note: 'ready' },
];

const WAIT: Record<
  Wait,
  { spans: WaterfallSpan[]; yaml: string; log: string; note: React.ReactNode }
> = {
  started: {
    spans: [
      ...DB_SPANS,
      { key: 'api', label: 'api container', start: 0.4, end: 0.9, tone: 'bad', state: 'active', note: 'connection refused · exit 1' },
    ],
    yaml: `  api:
    depends_on:
      - db`,
    log: `api-1  | Connecting to db:5432
api-1  | Error: connect ECONNREFUSED 172.18.0.2:5432
api-1 exited with code 1
db-1   | LOG:  database system is ready to accept connections`,
    note: (
      <>
        Compose starts db first, then api a moment later. But Postgres needs about three seconds before it accepts
        connections, so api’s first attempt is <b>refused</b> and it exits.
      </>
    ),
  },
  healthy: {
    spans: [
      ...DB_SPANS,
      { key: 'check', label: 'healthcheck', start: 1, end: 4, depth: 1, tone: 'neutral', note: 'healthy at 4 s' },
      { key: 'api', label: 'api container', start: 4.1, end: 8, tone: 'ok', state: 'active', note: 'connected' },
    ],
    yaml: `  api:
    depends_on:
      db:
        condition: service_healthy
  db:
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U app -d shop"]
      interval: 1s
      retries: 30`,
    log: `db-1   | LOG:  database system is ready to accept connections
api-1  | Connecting to db:5432
api-1  | Connected. Listening on :4000`,
    note: (
      <>
        Now Compose runs <code>pg_isready</code> inside db every second and starts api only once it passes. api waits four
        seconds and connects on the first try.
      </>
    ),
  },
};

function ReadinessFigure() {
  const [wait, setWait] = useState<Wait>('started');
  const w = WAIT[wait];
  return (
    <Figure
      title="Started isn’t ready"
      kind="compare"
      controls={
        <Controls>
          <Segmented
            label="api waits until db is…"
            value={wait}
            onChange={setWait}
            options={[
              { value: 'started', label: 'started' },
              { value: 'healthy', label: 'healthy' },
            ]}
          />
        </Controls>
      }
    >
      <div className="mx-auto flex w-full max-w-[860px] flex-col gap-6">
        <Waterfall spans={w.spans} total={8} ticks={4} format={(v) => `${v}s`} labelWidth="34%" />
        <div className="grid gap-4 md:grid-cols-2 md:items-start">
          <CodeCard title="compose.yaml" lang="yaml" code={w.yaml} />
          <CodeCard title="docker compose up" lang="text" code={w.log} />
        </div>
        <SceneLabel className="!mt-0 min-h-[3.2em]">{w.note}</SceneLabel>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* The lesson                                                          */
/* ------------------------------------------------------------------ */

export default function Compose() {
  return (
    <>
      <Lead>
        Real apps are rarely one container. A web front end, an API and a database mean three images, a network, a volume
        and a dozen flags to get right, every single time. Docker Compose writes all of it down in one file, so the whole
        app starts with one command and stops with another.
      </Lead>

      <h2>One file instead of ten commands</h2>
      <p>
        Here’s a small shop: a web front end, an API and a Postgres database. On the first tab is its Compose file; on the
        second, the commands it replaces.
      </p>

      <CodeTabs
        tabs={[
          { label: 'compose.yaml', lang: 'yaml', code: COMPOSE_FILE },
          { label: 'The same, by hand', lang: 'bash', code: BY_HAND },
        ]}
      />

      <p>
        The file is{' '}
        <Term def="Describing the result you want rather than the steps to get there. The tool compares what exists with what you described and does whatever is needed to match.">
          declarative
        </Term>
        : it says what should exist, not how to create it. <code>docker compose up</code> compares the file with what’s
        running and creates whatever is missing. Run it again after an edit and it recreates only the containers whose
        settings changed.
      </p>

      <ComposeMap />

      <p>
        Notice what Compose did for free: the project prefix on every name, a private network, and the service names{' '}
        <code>api</code> and <code>db</code> as hostnames. By hand you need <code>--network-alias</code> for that, as the
        second tab shows. The networking lesson explains why <code>localhost</code> would be wrong here.
      </p>

      <Note title="docker compose, not docker-compose">
        The original <code>docker-compose</code>, with a hyphen, was a separate Python tool and is no longer maintained.
        Compose is now part of the Docker CLI as <code>docker compose</code>. Old files still work; their top-level{' '}
        <code>version:</code> key is obsolete and can be deleted.
      </Note>

      <h2>Up, down and what survives</h2>
      <p>
        Compose commands act on the whole project at once. What matters is what each one keeps. Add a couple of orders,
        take the app down, and bring it back:
      </p>

      <ProjectLab />

      <p>
        <code>stop</code> keeps everything. <code>down</code> removes the containers and the network, which are cheap to
        recreate, but keeps named volumes, which hold your data. Only <code>down -v</code> deletes those. The commands
        you’ll use every day:
      </p>

      <CodeBlock
        lang="bash"
        code={`docker compose up -d             # create or update everything, in the background
docker compose up -d --build     # rebuild images after changing code
docker compose ps                # what’s running
docker compose logs -f api       # follow one service’s logs
docker compose exec db psql -U app shop   # run a command inside a service
docker compose down              # remove containers and network, keep volumes`}
      />

      <Warning title="down -v deletes your database">
        <code>docker compose down -v</code> removes the project’s named volumes along with the containers. There’s no
        prompt and no undo. That’s handy for resetting a test database, and painful when it’s data you meant to keep.
      </Warning>

      <h2>Started isn’t ready</h2>
      <p>
        <code>depends_on</code> controls start order: Compose starts db before api. But “started” only means the db
        container’s process is running, not that Postgres is ready to accept connections. On a fresh volume it first
        spends a few seconds creating its data files.
      </p>

      <ReadinessFigure />

      <p>
        The fix has two halves. Give db a{' '}
        <Term def="A command Docker runs inside a container at a regular interval. Exit code 0 marks the container healthy; several failures in a row mark it unhealthy.">
          healthcheck
        </Term>
        , and make api wait for <code>condition: service_healthy</code> instead of a plain start. This bug is easy to miss
        because it usually appears only on a fresh machine or in CI, when the database volume is empty.
      </p>

      <Insight title="Still make your app retry">
        Healthchecks fix the start-up race, but in production a database can restart at any moment. An app that retries
        its connection with a short backoff survives both cases, so build that in anyway.
      </Insight>

      <InProduction title="Where Compose fits">
        Compose is the standard way to run an app and its dependencies in development and CI: one file in the repository,
        and every developer gets the same database, queue and cache. It also runs small production apps on a single server
        well. It doesn’t spread containers across machines, replace a failed server or roll out updates gradually; that’s
        the job of an orchestrator such as Kubernetes.
      </InProduction>

      <Deeper title="Overrides, profiles and variables">
        <p>
          A <code>compose.override.yaml</code> next to <code>compose.yaml</code> is merged in automatically, which makes it a
          good home for development-only settings such as bind mounts. To choose files explicitly, pass them in order:{' '}
          <code>docker compose -f compose.yaml -f compose.prod.yaml up -d</code>.
        </p>
        <p>
          A service with <code>profiles: [debug]</code> stays out of a normal <code>up</code> until you ask for it with{' '}
          <code>docker compose --profile debug up</code>. That’s useful for admin tools and one-off jobs.
        </p>
        <p>
          <code>{'${TAG:-latest}'}</code> in the file is filled in from your shell or from a <code>.env</code> file next to
          it. That <code>.env</code> configures the file itself; <code>env_file:</code> on a service passes variables into
          the container. They’re easy to mix up. When in doubt, <code>docker compose config</code> prints the final file
          after merging and substitution.
        </p>
      </Deeper>

      <Quiz
        question={
          <>
            On the first <code>docker compose up</code>, api logs <code>ECONNREFUSED</code> for the database and exits. The
            second time, everything works. What happened?
          </>
        }
        options={[
          'The api image was still downloading the first time.',
          'The shop_default network is only created after the first run.',
          'depends_on started db first, but Postgres wasn’t ready to accept connections yet.',
          'Compose starts all containers in a random order.',
        ]}
        answer={2}
        explain="A plain depends_on waits for the db container to start, not for Postgres to be ready. The first run had to create the data files, which takes a few seconds; the second found them in the volume and started faster. Add a healthcheck with condition: service_healthy, and make the app retry."
      />

      <Takeaways
        items={[
          <>
            A <code>compose.yaml</code> describes services, networks and volumes; <code>docker compose up</code> creates
            them all under one project name.
          </>,
          <>
            Services reach each other by service name on the project’s network; only what you list under{' '}
            <code>ports</code> is reachable from your machine.
          </>,
          <>
            <code>down</code> keeps named volumes and <code>down -v</code> deletes them. And “started” isn’t “ready”: use a
            healthcheck with <code>service_healthy</code>.
          </>,
        ]}
      />
    </>
  );
}
